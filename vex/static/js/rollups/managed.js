/* The account switcher: every account the user administers. Opens on login and from the account name in the header.
   Status codes are listed at the top of table.js. */
class ManagedRollup {
    static ROWS = '[data-domain], [data-create]';

    static plural = (n, one, many = `${one}s`) => n === 1 ? one : many;
    static count = (n, one, many) => `${n.toLocaleString()} ${ManagedRollup.plural(n, one, many)}`;
    static shimmer = width => `<i class="shimmer" style="width:${width}px"></i>`;

    constructor(state) {
        this.state = state;
        this.api = state.api;

        const find = id => document.getElementById(id);
        this.head = document.querySelector('.managed-head');
        this.totals = find('managed-totals');
        this.search = find('managed-search');
        this.list = find('managed-accounts');
        this.panel = find('managed-detail');

        this.members = new Map();     // domain -> admin emails
        this.assets = new Map();      // domain -> { dots, names: identity -> has a dot }
        this.incidents = new Set();   // signal keys
        this.managing = null;         // domain whose admins are open in the panel
        this.rejected = null;         // last name the backend refused to create

        // Still waiting for accounts, signals and assets
        this.loading = true;
        this.scanning = true;
        this.counting = true;

        this.listen();
    }

    get me() {
        return this.state.user.email;
    }

    get query() {
        return this.search.value.trim().toLowerCase();
    }

    get rows() {
        return [...this.list.querySelectorAll(ManagedRollup.ROWS)];
    }

    listen() {
        document.addEventListener('signal:managed', ({ signal }) => {
            this.state.track(signal);
            if (!this.scanning) return this.schedule();

            // Signals stream in during a scan; batched so each reordering's slide can finish
            this.batch ??= setTimeout(() => {
                this.batch = null;
                this.schedule();
            }, 600);
        });

        // An identity can have several assets, and is covered once any of them runs a dot
        document.addEventListener('managed:asset', ({ asset: { account, asset, metadata } }) => {
            const counts = this.assets.get(account) ?? { dots: 0, names: new Map() };
            const dot = !!metadata?.runtime;
            const name = asset.toLowerCase();

            counts.names.set(name, counts.names.get(name) || dot);
            if (dot) counts.dots++;
            this.assets.set(account, counts);
        });

        document.addEventListener('keydown', (e) => {
            if (e.key !== '/' || e.target.closest('input, textarea') || !this.search.checkVisibility()) return;
            e.preventDefault();
            this.search.focus();
        });

        this.search.addEventListener('input', () => this.renderList());
        this.search.addEventListener('keydown', (e) => this.searchKeydown(e));

        this.list.addEventListener('click', ({ target }) => {
            const { domain, create } = target.closest(ManagedRollup.ROWS)?.dataset ?? {};
            if (create) this.create(create);
            else if (domain) target.closest('[data-manage]') ? this.manage(domain) : this.enter(domain);
        });
        this.list.addEventListener('keydown', (e) => this.listKeydown(e));
        this.list.addEventListener('submit', (e) => {
            e.preventDefault();
            this.create(new FormData(e.target).get('workspace').trim().toLowerCase());
        });

        this.panel.addEventListener('click', ({ target }) => {
            if (target.closest('[data-close]')) return this.manage(null);

            // The first click arms the button, the second removes the admin
            const remove = target.closest('[data-remove]');
            if (remove?.dataset.armed) return this.unassign(remove.dataset.remove);
            this.panel.querySelectorAll('[data-armed]').forEach(button => delete button.dataset.armed);
            if (remove) remove.dataset.armed = true;
        });
        this.panel.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = new FormData(e.target).get('email').trim().toLowerCase();
            if (email && !this.members.get(this.managing).includes(email)) this.assign(email);
        });
    }

    searchKeydown(e) {
        if (e.key === 'Escape') {
            this.search.value = '';
            this.renderList();
        }

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            this.rows[0]?.focus();
        }

        const { query } = this;
        if (e.key === 'Enter' && query) {
            const match = this.members.has(query) ? query : this.list.querySelector('[data-domain]')?.dataset.domain;
            match ? this.enter(match) : this.create(query);
        }
    }

    listKeydown(e) {
        const row = e.target.closest(ManagedRollup.ROWS);
        if (!row) return;

        const columns = getComputedStyle(row.parentElement).gridTemplateColumns.split(' ').length;
        const step = { ArrowRight: 1, j: 1, ArrowLeft: -1, k: -1, ArrowDown: columns, ArrowUp: -columns }[e.key];

        if (step) {
            e.preventDefault();
            const next = this.rows[this.rows.indexOf(row) + step] ?? (step < 0 ? this.search : null);
            next?.focus();
        }
        if (e.key === 'Enter' && e.target === row) row.click();
    }

    reset() {
        this.scanning = true;
        this.counting = true;
        this.list.scrollTop = 0;
        this.schedule();
    }

    async reload() {
        this.members = new Map(Object.entries(await this.api.managed.grants()));
        this.loading = false;
        if (!this.members.has(this.managing)) this.managing = null;
        this.render();

        // Not awaited: the list is usable while these stream in
        this.loadSignals();
        this.loadAssets();
    }

    async loadSignals() {
        await this.api.managed.signals(new CustomEvent('signal:managed')).catch(console.error);
        this.scanning = false;
        this.schedule();
    }

    async loadAssets() {
        this.assets = new Map();
        await this.api.managed.assets(new CustomEvent('managed:asset'));
        this.counting = false;
        this.schedule();
    }

    async create(domain) {
        const created = await SiteSpinner.withLoading(() => this.api.managed.assign(domain, this.me));
        if (!created) {
            this.rejected = domain;
            this.renderList();
            this.list.querySelector('.managed-start input')?.focus();
            return;
        }

        this.members.set(domain, [this.me]);
        this.search.value = '';
        this.managing = domain;
        this.render();
    }

    async assign(email) {
        const domain = this.managing;
        await SiteSpinner.withLoading(() => this.api.managed.assign(domain, email));
        this.members.get(domain).push(email);
        this.render();
    }

    async unassign(email) {
        const domain = this.managing;
        await SiteSpinner.withLoading(() => this.api.managed.unassign(domain, email));

        if (email === this.me) {
            this.members.delete(domain);
            this.managing = null;
        } else {
            this.members.set(domain, this.members.get(domain).filter(admin => admin !== email));
        }
        this.render();
    }

    manage(domain) {
        this.managing = domain;
        this.list.querySelectorAll('[data-domain]').forEach(row => row.setAttribute('aria-selected', row.dataset.domain === domain));
        this.renderPanel();
    }

    enter(domain) {
        this.state.delegate = domain;
        document.dispatchEvent(new CustomEvent('page:reset'));
        document.querySelector('site-overlay').click();
    }

    // An incident leaves OR while the agent works on it, but still counts until the backend settles it
    isIncident(signal) {
        const key = `${signal.account}:${signal.id}`;
        if (signal.status === 'OR') this.incidents.add(key);
        return signal.status === 'OR' || (signal.status.startsWith('R') && this.incidents.has(key));
    }

    stats(domain) {
        const signals = Object.values(this.state.signals[domain] ?? {});
        const { dots = 0, names = new Map() } = this.assets.get(domain) ?? {};

        return {
            incidents: signals.filter(s => this.isIncident(s)).length,
            advisories: signals.filter(s => s.status === 'OB').length,
            identities: names.size,
            covered: [...names.values()].filter(Boolean).length,
            dots,
        };
    }

    schedule() {
        this.frame ??= requestAnimationFrame(() => {
            this.frame = null;
            this.renderHead();
            this.renderList();
        });
    }

    render() {
        this.renderHead();
        this.renderList();
        this.renderPanel();
    }

    renderHead() {
        const { plural, shimmer } = ManagedRollup;
        const stats = [...this.members.keys()].map(domain => this.stats(domain));
        const sum = key => stats.reduce((n, s) => n + s[key], 0);
        const total = (n, busy, one, many) =>
            `<span class="total"><b>${busy ? shimmer(18) : n.toLocaleString()}</b>${plural(n, one, many)}</span>`;

        this.head.classList.toggle('is-incident', sum('incidents') > 0);
        this.totals.innerHTML = [
            total(this.members.size, this.loading, 'account'),
            total(sum('identities'), this.counting, 'identity', 'identities'),
            total(sum('dots'), this.counting, 'dot'),
            total(sum('advisories'), this.scanning, 'advisory', 'advisories'),
        ].join('<span class="total-divider"></span>');
    }

    renderList() {
        const { query } = this;
        this.search.closest('.managed-search').hidden = !this.loading && !this.members.size;

        if (this.loading) return this.draw(this.skeleton());
        if (!this.members.size) return this.draw(this.empty());

        const accounts = [...this.members.keys()]
            .filter(domain => domain.includes(query))
            .map(domain => [domain, this.stats(domain)])
            .sort(([a, x], [b, y]) => !!y.incidents - !!x.incidents || y.advisories - x.advisories || a.localeCompare(b));
        const create = query && !this.members.has(query) ? this.createRow(query, !accounts.length) : '';

        this.draw(`<ol class="acct-list">${create}${accounts.map(([domain, stats]) => this.row(domain, stats)).join('')}</ol>`);
    }

    // Replaces the list only when its HTML changed, keeps focus, and slides rows to their new places
    draw(html) {
        if (html === this.drawn) return;
        this.drawn = html;

        const key = row => row?.dataset.domain ?? row?.dataset.create;
        const focused = this.list.contains(document.activeElement) && key(document.activeElement.closest(ManagedRollup.ROWS));
        const before = new Map(this.rows.map(row => [key(row), row.getBoundingClientRect()]));

        this.list.innerHTML = html;
        if (focused) this.rows.find(row => key(row) === focused)?.focus({ preventScroll: true });
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        this.rows.forEach((row, i) => {
            const from = before.get(key(row));
            if (!from) return row.animate(
                [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
                { duration: 280, delay: before.size ? 0 : Math.min(i, 12) * 28, easing: 'ease-out', fill: 'backwards' },
            );

            const to = row.getBoundingClientRect();
            if (from.top === to.top && from.left === to.left) return;
            row.animate(
                [{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }],
                { duration: 520, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
            );
        });
    }

    renderPanel() {
        this.panel.hidden = !this.managing;
        this.panel.innerHTML = this.managing ? this.adminPanel(this.managing) : '';
    }

    row(domain, { incidents, advisories, identities, covered, dots }) {
        const esc = Workspace.esc;
        const { count, shimmer } = ManagedRollup;

        // Rounded, but never to 0% or 100% unless it's exact
        const share = this.counting || !identities ? 0 : covered / identities * 100;
        const pct = share > 0 && share < 0.5 ? '&lt;1%' : share >= 99.5 && share < 100 ? '&gt;99%' : `${Math.round(share)}%`;
        const people = count(identities, 'identity', 'identities');

        const sub = this.counting ? shimmer(120) : [
            incidents && `<b>${incidents.toLocaleString()} active</b>`,
            people,
            identities && !incidents && `${pct} dots`,
        ].filter(Boolean).join(' · ');

        const status = advisories ? `<span class="acct-recs"><b>${advisories.toLocaleString()}</b>advisories</span>`
            : incidents ? '<span></span>'
            : this.scanning ? shimmer(20)   // not all clear until the scan says so
            : '<span class="material-symbols-outlined acct-clear" role="img" aria-label="All clear" title="No threats or advisories">check_circle</span>';

        return `
            <li class="acct" data-domain="${esc(domain)}" tabindex="0" aria-selected="${domain === this.managing}">
                <span class="acct-ring" style="--covered:${share}%"
                      title="${identities ? `${covered.toLocaleString()} of ${people} dots · ${count(dots, 'dot')}` : ''}">${this.mark(domain)}</span>
                <div class="acct-main">
                    <span class="acct-name" title="${esc(domain)}">${esc(domain)}</span>
                    <span class="acct-sub">${sub}</span>
                </div>
                ${status}
                <button type="button" class="icon-button" data-manage title="Manage admins" aria-label="Manage admins for ${esc(domain)}">
                    <span class="material-symbols-outlined">group</span>
                </button>
            </li>`;
    }

    createRow(domain, solo) {
        const name = Workspace.esc(domain);

        if (domain === this.rejected) return `
            <li class="acct acct-create is-taken">
                <span class="mark"><span class="material-symbols-outlined">block</span></span>
                <span class="acct-name">${this.taken(domain)}</span>
            </li>`;

        return `
            <li class="acct acct-create" data-create="${name}" tabindex="0">
                <span class="mark"><span class="material-symbols-outlined">add</span></span>
                <span class="acct-name">Create account <b>${name}</b></span>
                ${solo ? '<kbd>enter</kbd>' : ''}
            </li>`;
    }

    taken(domain) {
        return `Sorry, <b>${Workspace.esc(domain)}</b> isn't available. Try a different name.`;
    }

    ghost(width, opacity) {
        return `
            <li class="acct acct-ghost" style="opacity:${opacity}" aria-hidden="true">
                <span class="mark"></span>
                <span class="acct-main"><i style="width:${width}px"></i><i style="width:${width * 0.7}px"></i></span>
            </li>`;
    }

    skeleton() {
        return `
            <ol class="acct-list acct-skeleton" aria-busy="true" aria-label="Loading accounts">
                ${Array.from({ length: 12 }, (_, i) => this.ghost(100 + i * 37 % 70, 1 - i * 0.07)).join('')}
            </ol>`;
    }

    empty() {
        const { rejected } = this;

        return `
            <ol class="acct-list">
                ${this.ghost(132, 1)}${this.ghost(104, 0.6)}${this.ghost(150, 0.3)}

                <li class="managed-empty">
                    <h3>Create your workspace</h3>
                    <p>Your workspace brings together the devices, identities, and services you want to protect.</p>

                    <form class="managed-start ${rejected ? 'is-rejected' : ''}">
                        <input name="workspace" value="${Workspace.esc(rejected ?? '')}" placeholder="acme.com" aria-label="Workspace name"
                               required pattern="\\S+" autocomplete="off" spellcheck="false">
                        <button type="submit">Create <span class="material-symbols-outlined">arrow_forward</span></button>
                    </form>

                    <p class="managed-start-note">${rejected ? this.taken(rejected) : "One word, no spaces. Your company's domain works well."}</p>
                </li>
            </ol>`;
    }

    // The initials show through until the logo loads. Google answers with a 16px globe when a site has none
    mark(domain) {
        const logo = domain.includes('.') ? `
            <img src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64" alt="" loading="lazy"
                 onload="this.naturalWidth <= 16 && this.remove()" onerror="this.remove()">` : '';

        return `<span class="mark">${Workspace.esc(domain.slice(0, 2).toUpperCase())}${logo}</span>`;
    }

    adminPanel(domain) {
        const esc = Workspace.esc;
        const admins = [...this.members.get(domain)].sort((a, b) => (b === this.me) - (a === this.me) || a.localeCompare(b));

        return `
            <header class="panel-head">
                ${this.mark(domain)}
                <div class="panel-title">
                    <span>Administrators</span>
                    <h3 title="${esc(domain)}">${esc(domain)}</h3>
                </div>
                <button type="button" class="icon-button" data-close title="Close" aria-label="Close">
                    <span class="material-symbols-outlined">close</span>
                </button>
            </header>

            <ul class="admin-list">
                ${admins.map(email => `
                    <li class="admin ${email === this.me ? 'is-me' : ''}">
                        <span class="admin-initial">${esc(email[0].toUpperCase())}</span>
                        <span class="admin-email" title="${esc(email)}">${esc(email)}</span>
                        ${email === this.me ? '<span class="admin-you">You</span>' : ''}
                        <button type="button" class="admin-remove" data-remove="${esc(email)}" title="Remove access">
                            <b>Remove</b>
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </li>`).join('')}
            </ul>

            <form class="admin-invite">
                <span class="material-symbols-outlined">person_add</span>
                <input name="email" type="email" placeholder="Add admin by email" autocomplete="off" required>
                <button type="submit">Add</button>
            </form>`;
    }
}