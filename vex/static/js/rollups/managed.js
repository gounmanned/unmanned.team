/* The account switcher: every account the user can manage, opened on login and from the header's
   account name. Entering an account sets state.delegate and resets the dashboard (TenantScreen). */
class ManagedRollup {
    static ROWS = '[data-domain], [data-create]';

    static span(ms) {
        const m = Math.max(0, Math.round(ms / 60000));
        if (m < 60) return `${m}m`;
        if (m < 1440) return `${Math.floor(m / 60)}h ${m % 60}m`;
        return `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`;
    }

    static ago(v) {
        const ms = Date.now() - Workspace.time(v);
        return ms < 60000 ? 'just now' : `${ManagedRollup.span(ms)} ago`;
    }

    static noun = (n, one, many = `${one}s`) => n === 1 ? one : many;
    static plural = (n, one, many) => `${n.toLocaleString()} ${ManagedRollup.noun(n, one, many)}`;
    static pending = width => `<i class="shimmer" style="width:${width}px"></i>`;

    constructor(state) {
        this.state = state;
        this.api = state.api;
        this.list = document.getElementById('managed-accounts');
        this.search = document.getElementById('managed-search');
        this.incidents = document.getElementById('managed-signals');
        this.panel = document.getElementById('managed-detail');

        this.members = new Map();    // domain -> admin emails
        this.assets = new Map();     // domain -> { names: identity -> has a dot, dots }
        this.threats = new Set();    // signal keys seen as OR, so they stay threats while re-investigated
        this.rejected = null;
        this.managing = null;
        this.loading = true;
        this.scanning = true;
        this.counting = true;

        this.listen();
        setInterval(() => this.list.checkVisibility() && this.schedule(), 30000);   // keeps "started … ago" fresh
    }

    get me() {
        return this.state.user.email;
    }

    reset() {
        this.scanning = true;
        this.counting = true;
        this.list.scrollTop = 0;
        this.schedule();
    }

    async reload() {
        await this.load();
        this.loadSignals();
        this.loadAssets();
    }

    async load() {
        const grants = await this.api.managed.grants();
        this.members = new Map(Object.entries(grants));
        this.loading = false;
        if (!this.members.has(this.managing)) this.managing = null;
        this.render();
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

    // ── data ────────────────────────────────────────────────────────────────

    // A threat leaves OR for a few minutes while it's investigated again
    isThreat(signal) {
        const key = `${signal.account}:${signal.id}`;
        if (signal.status === 'OR') this.threats.add(key);
        return signal.status === 'OR' || (signal.status.startsWith('R') && this.threats.has(key));
    }

    stats(domain) {
        const all = Object.values(this.state.signals[domain] ?? {});
        const threats = all.filter(s => this.isThreat(s));
        const { dots = 0, names = new Map() } = this.assets.get(domain) ?? {};

        return {
            threats: threats.length,
            peak: Math.max(0, ...threats.map(s => Number(s.metadata?.threat ?? 0))),
            advisories: all.filter(s => s.status === 'OB').length,
            identities: names.size,
            covered: [...names.values()].filter(Boolean).length,
            dots,
        };
    }

    signals() {
        return [...this.members.keys()]
            .flatMap(account => Object.values(this.state.signals[account] ?? {})
                .filter(s => this.isThreat(s))
                .map(signal => ({ account, signal })))
            .sort(({ signal: a }, { signal: b }) =>
                (b.metadata?.threat ?? 0) - (a.metadata?.threat ?? 0) || Workspace.time(a.created) - Workspace.time(b.created));
    }

    get query() {
        return this.search.value.trim().toLowerCase();
    }

    accounts() {
        return [...this.members.keys()]
            .filter(domain => domain.includes(this.query))
            .map(domain => [domain, this.stats(domain)])
            .sort(([a, x], [b, y]) =>
                !!y.threats - !!x.threats || y.peak - x.peak || y.advisories - x.advisories || a.localeCompare(b));
    }

    // ── render ──────────────────────────────────────────────────────────────

    schedule() {
        this.frame ??= requestAnimationFrame(() => {
            this.frame = null;
            this.renderTotals();
            this.renderList();
        });
    }

    render() {
        this.renderTotals();
        this.renderList();
        this.renderPanel();
    }

    renderTotals() {
        const { noun, pending } = ManagedRollup;
        const assets = [...this.assets.values()];
        const sum = pick => assets.reduce((n, a) => n + pick(a), 0);
        const advisories = [...this.members.keys()].reduce((n, domain) => n + this.stats(domain).advisories, 0);
        const total = (n, busy, one, many) => `<span class="total"><b>${busy ? pending(18) : n.toLocaleString()}</b>${noun(n, one, many)}</span>`;

        document.getElementById('managed-totals').innerHTML = [
            total(this.members.size, this.loading, 'account'),
            total(sum(a => a.names.size), this.counting, 'identity', 'identities'),
            total(sum(a => a.dots), this.counting, 'dot'),
            total(advisories, this.scanning, 'advisory', 'advisories'),
        ].join('<span class="total-divider"></span>');
    }

    renderList() {
        this.search.closest('.managed-search').hidden = !this.loading && !this.members.size;

        if (this.loading) return this.draw(this.skeleton());
        if (!this.members.size) return this.draw(this.empty());

        const { query } = this;
        const accounts = this.accounts();
        const create = query && !this.members.has(query) ? this.createRow(query, !accounts.length) : '';

        this.draw(`<ol class="acct-list">${create}${accounts.map(([domain, stats]) => this.row(domain, stats)).join('')}</ol>`);
    }

    renderSignals() {
        const signals = this.loading || this.scanning ? [] : this.signals();
        const html = signals.map(s => this.signal(s)).join('');
        if (html === this.drawnSignals) return;

        this.drawnSignals = html;
        this.incidents.hidden = !signals.length;
        this.incidents.innerHTML = html;
    }

    // Redraws only on change, keeps focus, and slides rows to their new places
    draw(html) {
        if (html === this.drawn) return this.renderSignals();
        this.drawn = html;

        const key = row => row?.dataset.domain ?? row?.dataset.create;
        const rows = () => [...this.list.querySelectorAll(ManagedRollup.ROWS)];
        const focused = this.list.contains(document.activeElement) && key(document.activeElement.closest(ManagedRollup.ROWS));
        const before = new Map(rows().map(row => [key(row), row.getBoundingClientRect()]));

        this.renderSignals();   // can resize the list, so after measuring
        this.list.innerHTML = html;
        if (focused) rows().find(row => key(row) === focused)?.focus({ preventScroll: true });
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        rows().forEach((row, i) => {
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

    // ── templates ───────────────────────────────────────────────────────────

    signal({ account, signal }) {
        const esc = Workspace.esc;
        const risk = Workspace.risk(signal.metadata?.threat);

        return `
            <button type="button" class="sig" data-account="${esc(account)}">
                <span class="sig-account">${this.mark(account)}${esc(account)}</span>
                <span class="sig-name">${esc(signal.name)}</span>
                ${risk ? `<span class="sig-risk" data-risk="${risk.level}" title="${risk.label}">${risk.pct}% likely malicious</span>` : ''}
                <span class="sig-sub">${esc(signal.asset)}</span>
                <span class="sig-sub">${esc(signal.source)}, started ${ManagedRollup.ago(signal.created)}</span>
                <span class="sig-go">Investigate<span class="material-symbols-outlined">arrow_forward</span></span>
            </button>`;
    }

    row(domain, { threats, advisories, identities, covered, dots }) {
        const esc = Workspace.esc;
        const { plural, pending } = ManagedRollup;
        const share = this.counting || !identities ? 0 : covered / identities * 100;
        const pct = share > 0 && share < 0.5 ? '<1%' : share >= 99.5 && share < 100 ? '>99%' : `${Math.round(share)}%`;

        const sub = this.counting ? pending(120) : [
            threats && `<b>${threats.toLocaleString()} active</b>`,
            plural(identities, 'identity', 'identities'),
            identities && !threats && `${esc(pct)} dots`,
        ].filter(Boolean).join(' · ');

        const status = advisories ? `<span class="acct-recs"><b>${advisories.toLocaleString()}</b>advisories</span>`
            : threats ? '<span></span>'
            : this.scanning ? pending(20)   // not all clear until the scan says so
            : '<span class="material-symbols-outlined acct-clear" role="img" aria-label="All clear" title="No threats or advisories">check_circle</span>';

        return `
            <li class="acct" data-domain="${esc(domain)}" tabindex="0" aria-selected="${domain === this.managing}">
                <span class="acct-ring" style="--covered:${share}%"
                      title="${identities ? `${covered.toLocaleString()} of ${plural(identities, 'identity', 'identities')} dots · ${plural(dots, 'dot')}` : ''}">${this.mark(domain)}</span>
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

    createRow(name, solo) {
        const esc = Workspace.esc;

        if (name === this.rejected) return `
            <li class="acct acct-create is-taken">
                <span class="mark"><span class="material-symbols-outlined">block</span></span>
                <span class="acct-name">Sorry, <b>${esc(name)}</b> isn't available. Try a different name.</span>
            </li>`;

        return `
            <li class="acct acct-create" data-create="${esc(name)}" tabindex="0">
                <span class="mark"><span class="material-symbols-outlined">add</span></span>
                <span class="acct-name">Create account <b>${esc(name)}</b></span>
                ${solo ? '<kbd>enter</kbd>' : ''}
            </li>`;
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
        const esc = Workspace.esc;

        return `
            <ol class="acct-list">
                ${this.ghost(132, 1)}${this.ghost(104, 0.6)}${this.ghost(150, 0.3)}

                <li class="managed-empty">
                    <h3>Create your workspace</h3>
                    <p>Your workspace brings together the devices, identities, and services you want to protect.</p>

                    <form class="managed-start ${rejected ? 'is-rejected' : ''}">
                        <input name="workspace" value="${esc(rejected ?? '')}" placeholder="acme.com" aria-label="Workspace name"
                               required pattern="\\S+" autocomplete="off" spellcheck="false">
                        <button type="submit">Create <span class="material-symbols-outlined">arrow_forward</span></button>
                    </form>

                    <p class="managed-start-note">
                        ${rejected
                            ? `Sorry, <b>${esc(rejected)}</b> isn't available. Try a different name.`
                            : 'One word, no spaces. Your company\'s domain works well.'}
                    </p>
                </li>
            </ol>`;
    }

    mark(domain) {
        const logo = domain.includes('.') ? `
            <img src="https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64" alt="" loading="lazy"
                 onload="this.naturalWidth <= 16 && this.remove()" onerror="this.remove()">` : '';

        return `<span class="mark">${Workspace.esc(domain.slice(0, 2).toUpperCase())}${logo}</span>`;
    }

    // ── admin panel ─────────────────────────────────────────────────────────

    renderPanel() {
        this.panel.hidden = this.loading || !this.managing;
        this.panel.innerHTML = this.managing ? this.adminPanel(this.managing) : '';
    }

    adminPanel(domain) {
        const esc = Workspace.esc;
        const admins = [...this.members.get(domain)]
            .sort((a, b) => (b === this.me) - (a === this.me) || a.localeCompare(b));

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
                    </li>
                `).join('')}
            </ul>

            <form class="admin-invite">
                <span class="material-symbols-outlined">person_add</span>
                <input name="email" type="email" placeholder="Add admin by email" autocomplete="off" required>
                <button type="submit">Add</button>
            </form>`;
    }

    // ── actions ─────────────────────────────────────────────────────────────

    manage(domain) {
        this.managing = domain;
        this.list.querySelectorAll('[data-domain]').forEach(row => {
            row.setAttribute('aria-selected', row.dataset.domain === domain);
        });
        this.renderPanel();
    }

    async create(account) {
        const created = await SiteSpinner.withLoading(() => this.api.managed.assign(account, this.me));
        if (!created) {
            this.rejected = account;
            this.renderList();
            return this.list.querySelector('.managed-start input')?.focus();
        }

        this.members.set(account, [this.me]);
        this.search.value = '';
        this.managing = account;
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
            this.members.set(domain, this.members.get(domain).filter(m => m !== email));
        }
        this.render();
    }

    enter(domain) {
        this.state.delegate = domain;
        document.dispatchEvent(new CustomEvent('page:reset'));
        document.querySelector('site-overlay').click();
    }

    // ── events ──────────────────────────────────────────────────────────────

    listen() {
        document.addEventListener('signal:managed', (ev) => {
            this.state.track(ev.signal);
            if (!this.scanning) return this.schedule();
            this.shuffling ??= setTimeout(() => { this.shuffling = null; this.schedule(); }, 600);   // lets each slide land
        });

        // An identity counts as covered once any of its assets runs a dot
        document.addEventListener('managed:asset', ({ asset }) => {
            const counts = this.assets.get(asset.account) ?? { dots: 0, names: new Map() };
            const dot = !!asset.metadata?.runtime;
            const key = asset.asset.toLowerCase();
            counts.names.set(key, counts.names.get(key) || dot);
            if (dot) counts.dots++;
            this.assets.set(asset.account, counts);
        });

        document.addEventListener('keydown', (e) => {
            if (e.key !== '/' || e.target.closest('input, textarea') || !this.search.checkVisibility()) return;
            e.preventDefault();
            this.search.focus();
        });

        this.search.addEventListener('input', () => this.renderList());

        this.search.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.search.value = '';
                return this.renderList();
            }

            if (e.key === 'ArrowDown') {
                e.preventDefault();
                return this.list.querySelector(ManagedRollup.ROWS)?.focus();
            }

            const { query } = this;
            if (e.key !== 'Enter' || !query) return;

            const first = this.list.querySelector('[data-domain]')?.dataset.domain;
            this.members.has(query) ? this.enter(query) : first ? this.enter(first) : this.create(query);
        });

        this.incidents.addEventListener('click', (e) => {
            const signal = e.target.closest('[data-account]');
            if (signal) this.enter(signal.dataset.account);
        });

        this.list.addEventListener('click', (e) => {
            const row = e.target.closest(ManagedRollup.ROWS);
            if (row?.dataset.create) return this.create(row.dataset.create);
            if (!row?.dataset.domain) return;

            e.target.closest('[data-manage]') ? this.manage(row.dataset.domain) : this.enter(row.dataset.domain);
        });

        this.list.addEventListener('keydown', (e) => {
            const row = e.target.closest(ManagedRollup.ROWS);
            if (!row) return;

            const rows = [...this.list.querySelectorAll(ManagedRollup.ROWS)];
            const columns = getComputedStyle(row.parentElement).gridTemplateColumns.split(' ').length;
            const step = { ArrowRight: 1, j: 1, ArrowLeft: -1, k: -1, ArrowDown: columns, ArrowUp: -columns }[e.key];

            if (step) {
                e.preventDefault();
                const next = rows[rows.indexOf(row) + step];
                next ? next.focus() : step < 0 && this.search.focus();
            }

            if (e.key === 'Enter' && e.target === row) row.click();
        });

        this.list.addEventListener('submit', (e) => {
            e.preventDefault();
            this.create(new FormData(e.target).get('workspace').trim().toLowerCase());
        });

        this.panel.addEventListener('click', (e) => {
            const remove = e.target.closest('[data-remove]');
            if (remove?.dataset.armed) return this.unassign(remove.dataset.remove);

            this.panel.querySelectorAll('[data-armed]').forEach(button => delete button.dataset.armed);
            if (remove) return remove.dataset.armed = 'true';

            if (e.target.closest('[data-close]')) return this.manage(null);
        });

        this.panel.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = new FormData(e.target).get('email').trim().toLowerCase();
            if (email && !this.members.get(this.managing).includes(email)) this.assign(email);
        });
    }
}