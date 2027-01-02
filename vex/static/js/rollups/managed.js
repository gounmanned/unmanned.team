/* The landing screen after login, and the account switcher behind the account name in the header.
   Every account appears once, grouped by what it needs, most urgent first.
   Signal statuses used here: OR incident, OB advisory. */
class ManagedRollup {
    static ROWS = '[data-domain], [data-create]';

    static blank = width => `<i class="blank" style="width:${width}px"></i>`;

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
        this.assets = new Map();      // domain -> identity names
        this.incoming = new Map();    // the same, for the load in progress
        this.elements = new Map();    // domain -> row
        this.stats = new Map();       // domain -> counts
        this.last = null;             // counts from the last complete load, and its time
        this.managing = null;         // domain whose admins are open in the panel
        this.rejected = null;         // last name the backend refused to create

        // Still waiting for accounts, signals and assets. A failed request leaves its flag on, so nothing shows as clear
        this.loading = true;
        this.scanning = true;
        this.counting = true;

        const group = name => `<section class="acct-group" data-group="${name}" hidden><h2></h2><ol></ol></section>`;
        this.list.innerHTML = `<div></div>${['incident', 'review', 'setup', 'clear'].map(group).join('')}`;
        [this.notice, this.incident, this.review, this.setup, this.clear] = this.list.children;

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

            // Batched, so the list isn't reordered for every signal in a scan
            this.batch ??= setTimeout(() => {
                this.batch = null;
                this.schedule();
            }, 300);
        });

        // An identity can have several assets, and is counted once
        document.addEventListener('managed:asset', ({ asset: { account, asset } }) => {
            const names = this.incoming.get(account) ?? new Set();
            names.add(asset.toLowerCase());
            this.incoming.set(account, names);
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
            const found = this.find(query);
            const match = found.find(domain => domain.startsWith(query)) ?? found[0];
            if (match) this.enter(match);
            else if (!this.loading) this.create(query);
        }
    }

    listKeydown(e) {
        const row = e.target.closest(ManagedRollup.ROWS);
        if (!row) return;

        const { rows } = this;
        const step = { ArrowRight: 1, j: 1, ArrowLeft: -1, k: -1 }[e.key];
        const line = { ArrowDown: 1, ArrowUp: -1 }[e.key];

        if (step || line) {
            e.preventDefault();
            const next = step ? rows[rows.indexOf(row) + step] : this.neighbour(row, line);
            (next ?? ((step ?? line) < 0 ? this.search : null))?.focus();
        }
        if (e.key === 'Enter' && e.target === row) row.click();
    }

    neighbour(row, direction) {
        const from = row.getBoundingClientRect();
        const [next] = this.rows
            .map(other => {
                const to = other.getBoundingClientRect();
                return { other, down: (to.top - from.top) * direction, across: Math.abs(to.left - from.left) };
            })
            .filter(({ down }) => down > 0)
            .sort((a, b) => a.down - b.down || a.across - b.across);
        return next?.other;
    }

    find(query) {
        return [...this.members.keys()].filter(domain => domain.includes(query)).sort((a, b) => a.localeCompare(b));
    }

    reset() {
        this.scanning = this.counting = true;
        this.list.scrollTop = 0;
        this.schedule();
    }

    async reload() {
        this.scanning = this.counting = true;
        this.restore();
        this.render();

        // Not awaited: the list is usable while these stream in
        this.loadSignals().catch(console.error);
        this.loadAssets().catch(console.error);

        this.members = new Map(Object.entries(await this.api.managed.grants()));
        this.loading = false;
        if (!this.members.has(this.managing)) this.managing = null;
        this.render();
    }

    async loadSignals() {
        await this.api.managed.signals(new CustomEvent('signal:managed'));
        this.scanning = false;
        this.schedule();
    }

    async loadAssets() {
        this.incoming = new Map();
        await this.api.managed.assets(new CustomEvent('managed:asset'));
        this.assets = this.incoming;
        this.counting = false;
        this.schedule();
    }

    save() {
        this.last = { at: Date.now(), stats: this.stats };
        try {
            sessionStorage.setItem(`managed:${this.me}`, JSON.stringify({
                at: this.last.at, stats: [...this.stats], members: [...this.members],
            }));
        } catch (error) {
            console.warn(error);
        }
    }

    restore() {
        if (this.members.size || !this.state.user) return;
        const saved = sessionStorage.getItem(`managed:${this.me}`);
        if (!saved) return;

        const { at, stats, members } = JSON.parse(saved);
        this.last = { at, stats: new Map(stats) };
        this.members = new Map(members);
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
        this.render();
    }

    enter(domain) {
        this.state.delegate = domain;
        document.dispatchEvent(new CustomEvent('page:reset'));
        document.querySelector('site-overlay').click();
    }

    // During a scan the higher of the old and new counts wins, so it never understates. Identities are null until known
    count(domain) {
        const last = this.last?.stats.get(domain);
        const signals = Object.values(this.state.signals[domain] ?? {});
        const open = status => signals.filter(s => s.status === status).length;
        const atLeast = (n, before) => this.scanning ? Math.max(n, before ?? 0) : n;

        return {
            incidents: atLeast(open('OR'), last?.incidents),
            advisories: atLeast(open('OB'), last?.advisories),
            identities: this.counting ? last?.identities ?? null : this.assets.get(domain)?.size ?? 0,
        };
    }

    schedule() {
        this.frame ??= requestAnimationFrame(() => {
            this.frame = null;
            this.render();
        });
    }

    render() {
        this.stats = new Map([...this.members.keys()].map(domain => [domain, this.count(domain)]));
        if (!this.loading && !this.scanning && !this.counting) this.save();

        this.renderHead();
        this.renderList();
        this.renderPanel();
    }

    draw(element, html) {
        if (element.drawn !== html) element.innerHTML = element.drawn = html;
    }

    renderHead() {
        const { last, loading, scanning, counting } = this;
        const stats = [...this.stats.values()];
        const sum = key => stats.reduce((n, s) => n + s[key], 0);
        const total = (n, busy, label) =>
            `<span><b>${busy && !last ? ManagedRollup.blank(18) : n.toLocaleString()}</b>${label}</span>`;

        const asOf = last && (loading || scanning || counting)
            ? `<span>As of ${new Date(last.at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>` : '';

        this.head.dataset.mode = Workspace.mode(sum('incidents') > 0);
        this.draw(this.totals, [
            asOf,
            total(this.members.size, loading, 'accounts'),
            total(sum('identities'), counting, 'identities'),
            total(sum('advisories'), scanning, 'advisories'),
        ].join(''));
    }

    renderList() {
        const { query, members, stats } = this;
        this.search.closest('.managed-search').hidden = !this.loading && !members.size;

        const found = this.find(query);
        const { incident = [], review = [], setup = [], clear = [] } = Object.groupBy(found, domain => this.need(domain));
        const worst = (a, b) => stats.get(b).advisories - stats.get(a).advisories;

        this.draw(this.notice, this.noticeHtml(query, !found.length));
        found.forEach(domain => this.update(domain));

        this.fill(this.incident, 'War room open', incident.sort(worst));
        this.fill(this.review, 'Needs review', review.sort(worst));
        this.fill(this.setup, 'Finish setup', setup);
        this.fill(this.clear, this.scanning ? 'Checking' : 'Clear', clear);
    }

    // An account with no identities was provisioned but never set up
    need(domain) {
        const { incidents, advisories, identities } = this.stats.get(domain);
        return incidents ? 'incident' : advisories ? 'review' : identities === 0 ? 'setup' : 'clear';
    }

    noticeHtml(query, solo) {
        if (this.loading) return this.members.size ? '' : this.skeleton();
        if (!this.members.size) return this.empty();
        return query && !this.members.has(query) ? `<ol class="acct-new">${this.createRow(query, solo)}</ol>` : '';
    }

    fill(group, title, domains) {
        const [head, list] = group.children;
        this.draw(head, `${title} <b>${domains.length.toLocaleString()}</b>`);
        group.hidden = !domains.length;

        const order = domains.join(' ');
        if (group.order === order) return;
        group.order = order;

        const focused = this.list.contains(document.activeElement) ? document.activeElement : null;
        list.replaceChildren(...domains.map(domain => this.elements.get(domain)));
        focused?.focus({ preventScroll: true });
    }

    renderPanel() {
        this.panel.hidden = !this.managing;
        this.draw(this.panel, this.managing ? this.adminPanel(this.managing) : '');
    }

    update(domain) {
        if (!this.elements.has(domain)) this.elements.set(domain, this.row(domain));
        const row = this.elements.get(domain);
        const { incidents, advisories, identities } = this.stats.get(domain);

        row.classList.toggle('is-incident', incidents > 0);
        row.classList.toggle('is-current', domain === this.state.delegate);
        row.setAttribute('aria-selected', domain === this.managing);
        row.title = identities === null ? domain : `${domain}, ${identities.toLocaleString()} ${identities === 1 ? 'identity' : 'identities'}`;
        this.draw(row.querySelector('.acct-status'), advisories
            ? `<b>${advisories.toLocaleString()}</b> ${advisories === 1 ? 'advisory' : 'advisories'}`
            : this.need(domain) === 'setup' ? 'Set up' : '');
    }

    row(domain) {
        const name = Workspace.esc(domain);
        const row = document.createElement('li');
        row.className = 'acct';
        row.tabIndex = 0;
        row.dataset.domain = domain;
        row.innerHTML = `
            ${this.mark(domain)}
            <span class="acct-name">${name}</span>
            <span class="acct-status"></span>
            <button type="button" class="icon-button" data-manage title="Manage admins" aria-label="Manage admins for ${name}">
                <span class="material-symbols-outlined">group</span>
            </button>`;
        return row;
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

    skeleton() {
        const ghosts = Array.from({ length: 24 }, (_, i) => `
            <li class="acct acct-ghost" style="opacity:${1 - i * 0.035}" aria-hidden="true">
                <span class="mark"></span>
                <span class="acct-name">${ManagedRollup.blank(90 + i * 37 % 60)}</span>
            </li>`).join('');

        return `<section class="acct-group" aria-busy="true" aria-label="Loading accounts"><h2></h2><ol>${ghosts}</ol></section>`;
    }

    empty() {
        const { rejected } = this;

        return `
            <div class="managed-empty">
                <h3>Create your workspace</h3>
                <p>Your workspace brings together the devices, identities, and services you want to protect.</p>

                <form class="managed-start ${rejected ? 'is-rejected' : ''}">
                    <input name="workspace" value="${Workspace.esc(rejected ?? '')}" placeholder="acme.com" aria-label="Workspace name"
                           required pattern="\\S+" autocomplete="off" spellcheck="false">
                    <button type="submit">Create</button>
                </form>

                <p>${rejected ? this.taken(rejected) : "One word, no spaces. Your company's domain works well."}</p>
            </div>`;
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
                    <li class="admin">
                        <span class="admin-email" title="${esc(email)}">${esc(email)}</span>
                        ${email === this.me ? '<span class="admin-you">You</span>' : ''}
                        <button type="button" class="admin-remove" data-remove="${esc(email)}" title="Remove access">
                            <b>Remove</b>
                            <span class="material-symbols-outlined">close</span>
                        </button>
                    </li>`).join('')}
            </ul>

            <form class="admin-invite">
                <input name="email" type="email" placeholder="Add admin by email" autocomplete="off" required>
                <button type="submit">Add</button>
            </form>`;
    }
}