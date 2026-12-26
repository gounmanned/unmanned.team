/* The data sources sidebar: connected integrations, the ones available to set up, a connect form
   per vendor and the account's SOC mailbox. Source keys arrive as "/account/vendor/id"; id 0 is SOC-managed. */
const NOTIFICATION_SOURCES = new Set(['teams', 'slack', 'jira', 'rapid7']);

const CONNECTABLE = {
    aws: 'AWS',
    azure: 'Azure',
    cloudflare: 'Cloudflare',
    constantcontact: 'Constant Contact',
    datto: 'Datto',
    github: 'GitHub',
    godaddy: 'GoDaddy',
    google: 'Google Workspace',
    hubspot: 'HubSpot',
    jira: 'Jira',
    level: 'Level',
    microsoft: 'Microsoft 365',
    okta: 'Okta',
    orca: 'Orca',
    ramp: 'Ramp',
    rapid7: 'Rapid7',
    shopify: 'Shopify',
    slack: 'Slack',
    square: 'Square',
    teams: 'Microsoft Teams',
    jumpcloud: 'Jump Cloud',
};

const SOURCE_NAMES = {
    ...CONNECTABLE,
    stripe: 'Stripe',
};

class SourceSidebar {
    static CAPABILITIES = [
        ['shield', 'Security alerts', 'Every 5 min'],
        ['receipt_long', 'Event logs', 'Every 10 min'],
        ['monitor_heart', 'Service outages', 'Every 15 min'],
        ['group', 'Identities', 'Hourly'],
        ['policy', 'Policy infringements', 'Hourly'],
        ['database', 'File backups', 'Daily'],
        ['public', 'Public exposures', 'Daily'],
    ];

    static parse(raw) {
        const [, , vendor, id] = raw.split('/');
        return { vendor, id, ref: `${vendor}/${id}`, system: id === '0' };
    }

    static name({ vendor, id }, conns = []) {
        const shared = conns.filter(c => c.vendor === vendor).length > 1;
        return (SOURCE_NAMES[vendor] ?? vendor) + (shared && id !== '0' ? ` · ${id}` : '');
    }

    static logo(vendor, cls) {
        return `<img class="${cls}" src="static/img/source/${vendor}.png" alt="">`;
    }

    static count(sources) {
        return sources.map(SourceSidebar.parse).filter(c => c.vendor in CONNECTABLE && !c.system).length;
    }

    static chip(count) {
        const seg = document.querySelector('#open-source-sidebar .setup-seg');
        seg.dataset.state = count ? 'ok' : 'empty';
        seg.querySelector('.setup-chip-count').textContent = count.toLocaleString();
    }

    constructor(state) {
        this.state = state;
        this.api = state.api;

        this.sidebar = document.getElementById('source-sidebar');
        this.wrap = document.getElementById('source-wrap');
        this.toast = document.createElement('div');
        this.toast.className = 'source-toast';
        this.sidebar.append(this.toast);

        this.conns = [];
        this.loaded = false;

        this.view = null;
        this.confirming = null;
        this.draft = '';
        this.error = null;
        this.connecting = false;

        this.listen();
    }

    // ── lifecycle ──────────────────────────────────────────────────

    reset() {
        this.loaded = false;
        this.conns = [];
        this.show('list');
    }

    async reload() {
        await this.load();
        this.render();
    }

    async load() {
        const sources = await this.api.sensors.list();

        this.conns = sources
            .map(SourceSidebar.parse)
            .filter(c => c.vendor in CONNECTABLE)
            .sort((a, b) => b.system - a.system || CONNECTABLE[a.vendor].localeCompare(CONNECTABLE[b.vendor]));
        this.loaded = true;
    }

    // ── render ─────────────────────────────────────────────────────

    show(kind, vendor) {
        this.view = { kind, vendor };
        this.error = null;
        this.confirming = null;
        if (kind !== 'connect') this.draft = '';

        this.render();
        if (kind === 'connect') this.wrap.querySelector('[data-cred]').focus();
    }

    render() {
        if (this.loaded) SourceSidebar.chip(this.conns.filter(c => !c.system).length);

        const { kind, vendor } = this.view;
        this.wrap.innerHTML = kind === 'connect' ? this.connectView(vendor)
            : kind === 'mailbox' ? this.mailboxView()
            : this.listView();
    }

    detailHead(title, { logo = '', sub = '' } = {}) {
        return `
            <header class="source-detail-head">
                ${this.iconBtn('back', 'arrow_back', 'All integrations')}
                ${logo}
                <div class="source-detail-title">
                    <h3>${title}</h3>
                    ${sub ? `<p>${sub}</p>` : ''}
                </div>
            </header>`;
    }

    iconBtn(act, icon, title) {
        return `<button type="button" class="source-icon-btn" data-act="${act}" title="${title}"><span class="material-symbols-outlined">${icon}</span></button>`;
    }

    // ── views ──────────────────────────────────────────────────────

    listView() {
        if (!this.loaded) return '';

        const connected = new Set(this.conns.filter(c => !c.system).map(c => c.vendor));
        const available = Object.keys(CONNECTABLE)
            .filter(v => !connected.has(v))
            .sort((a, b) => CONNECTABLE[a].localeCompare(CONNECTABLE[b]));

        return `
            <section>
                <h3 class="source-section-head">Connected <span>${this.conns.length + 1}</span></h3>
                <ul class="source-list">
                    <li class="source-item is-link" data-act="mailbox">
                        <span class="material-symbols-outlined source-item-logo">alternate_email</span>
                        <span class="source-item-name">SOC mailbox</span>
                        <span class="source-item-meta">Managed by your SOC</span>
                        <span class="material-symbols-outlined source-conn-end">lock</span>
                    </li>
                    ${this.conns.map(c => this.connected(c)).join('')}
                </ul>
            </section>

            ${available.length ? `
                <section>
                    <h3 class="source-section-head">Available <span>${available.length}</span></h3>
                    <ul class="source-list">${available.map(v => this.available(v)).join('')}</ul>
                </section>` : ''}`;
    }

    available(vendor) {
        return `
            <li class="source-item is-link" data-connect="${vendor}">
                ${SourceSidebar.logo(vendor, 'source-item-logo')}
                <span class="source-item-name">${CONNECTABLE[vendor]}</span>
                <span class="source-item-go">Set up<span class="material-symbols-outlined">chevron_right</span></span>
            </li>`;
    }

    connected(conn) {
        const end = conn.system
            ? '<span class="material-symbols-outlined source-conn-end" title="Managed by your SOC">lock</span>'
            : this.confirming === conn.ref
                ? `<button type="button" class="source-confirm" data-disconnect="${conn.ref}">Disconnect?</button>`
                : `<button type="button" class="source-icon-btn source-conn-action" data-disconnect="${conn.ref}" title="Disconnect"><span class="material-symbols-outlined">link_off</span></button>`;

        return `
            <li class="source-item" data-ref="${conn.ref}">
                ${SourceSidebar.logo(conn.vendor, 'source-item-logo')}
                <span class="source-item-name">${Workspace.esc(SourceSidebar.name(conn, this.conns))}</span>
                <span class="source-item-meta">${conn.system ? 'Managed by your SOC' : ''}</span>
                ${end}
            </li>`;
    }

    connectView(vendor) {
        const name = CONNECTABLE[vendor];
        const disabled = this.connecting ? 'disabled' : '';

        return `
            ${this.detailHead(`Connect ${name}`, { logo: SourceSidebar.logo(vendor, 'source-detail-logo') })}
            <div class="source-field">
                <div class="source-field-head">
                    <label for="source-cred">Credentials</label>
                    <a href="https://unmanned.team/docs/${vendor}" target="_blank" rel="noopener">Setup guide<span class="material-symbols-outlined">arrow_outward</span></a>
                </div>
                <textarea id="source-cred" data-cred rows="4" spellcheck="false" ${disabled}
                          placeholder="Paste the JSON from the setup guide">${Workspace.esc(this.draft)}</textarea>
                <p class="source-field-hint${this.error ? ' is-error' : ''}">${this.error ?? "You won't be able to view it again after connecting."}</p>
            </div>
            ${this.capabilities(vendor)}
            <footer class="source-connect-footer">
                ${NOTIFICATION_SOURCES.has(vendor) ? '' : `
                    <p class="source-collection-note">
                        <span class="material-symbols-outlined" aria-hidden="true">schedule</span>
                        Telemetry may take up to an hour to appear after connecting.
                    </p>`}
                <button type="button" class="source-primary" data-act="submit" ${disabled}>${this.connecting ? 'Connecting…' : `Connect ${name}`}</button>
            </footer>`;
    }

    capabilities(vendor) {
        if (NOTIFICATION_SOURCES.has(vendor)) return `
            <section class="source-capabilities">
                <h4>Notification capabilities</h4>
                <p>Send new signals and updates on existing signals to your configured channel.</p>
                <ul>
                    <li><span class="material-symbols-outlined" aria-hidden="true">notifications</span>New signals</li>
                    <li><span class="material-symbols-outlined" aria-hidden="true">sync</span>Updates to existing signals</li>
                </ul>
            </section>`;

        return `
            <section class="source-capabilities">
                <h4>Collection capabilities</h4>
                <p>Attempted where supported by this source and its permissions.</p>
                <ul>
                    ${SourceSidebar.CAPABILITIES.map(([icon, label, frequency]) => `
                        <li>
                            <span class="material-symbols-outlined" aria-hidden="true">${icon}</span>
                            <span>${label}</span>
                            <small>${frequency}</small>
                        </li>`).join('')}
                </ul>
            </section>`;
    }

    mailbox() {
        return `${Workspace.encode(this.state.account())}@vex.unmanned.team`;
    }

    mailboxView() {
        return `
            ${this.detailHead('SOC mailbox', {
                logo: '<span class="material-symbols-outlined source-detail-logo">alternate_email</span>',
                sub: 'Collect signals from tools that can only send email.',
            })}
            <div class="source-mailbox">
                <p>Every alert sent to this address becomes a signal for this account. Use it wherever a tool can email you but can't be connected directly.</p>

                <button type="button" class="source-address" data-act="copy" title="Click to copy">
                    <code>${this.mailbox()}</code>
                    <span><span class="material-symbols-outlined">content_copy</span>Copy</span>
                </button>

                <h4>Works well for</h4>
                <ul>
                    <li><span class="material-symbols-outlined">security</span>Firewall and VPN appliance alerts</li>
                    <li><span class="material-symbols-outlined">router</span>ISP and network dashboard notifications</li>
                    <li><span class="material-symbols-outlined">mark_email_read</span>DMARC aggregate reports (set it as your <code>rua</code> address)</li>
                    <li><span class="material-symbols-outlined">notifications</span>Any service that emails security notices</li>
                </ul>
            </div>`;
    }

    // ── actions ────────────────────────────────────────────────────

    submit() {
        if (!this.draft.trim()) {
            this.error = 'Paste your credentials first.';
            return this.render();
        }
        this.connect(this.view.vendor, this.draft.trim());
    }

    async connect(vendor, value) {
        this.connecting = true;
        this.error = null;
        this.render();

        try {
            await this.api.sensors.connect(vendor, value);
        } catch {
            this.connecting = false;
            this.error = "Those credentials weren't accepted. If they're JSON, check that every quote is a straight double quote.";
            return this.render();
        }
        this.connecting = false;

        const before = this.conns.map(c => c.ref);
        await this.load();
        const added = this.conns.map(c => c.ref).find(ref => !before.includes(ref));

        this.show('list');
        this.wrap.querySelector(`[data-ref="${added}"]`)?.classList.add('is-fresh');
        this.notify(`${CONNECTABLE[vendor]} connected`);
        document.dispatchEvent(new CustomEvent('page:reset'));
    }

    disconnect(ref) {
        const name = SourceSidebar.name(this.conns.find(c => c.ref === ref), this.conns);
        this.api.sensors.disconnect(ref);
        this.conns = this.conns.filter(c => c.ref !== ref);
        this.confirming = null;
        this.render();
        this.notify(`${name} disconnected`);
    }

    async copyMailbox() {
        await navigator.clipboard.writeText(this.mailbox());
        this.notify('Mailbox address copied');
    }

    notify(message) {
        this.toast.textContent = message;
        this.toast.classList.add('is-shown');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => this.toast.classList.remove('is-shown'), 2000);
    }

    // ── events ─────────────────────────────────────────────────────

    listen() {
        const acts = {
            back: () => !this.connecting && this.show('list'),
            mailbox: () => this.show('mailbox'),
            copy: () => this.copyMailbox(),
            submit: () => !this.connecting && this.submit(),
        };

        this.wrap.addEventListener('click', (e) => {
            const disconnect = e.target.closest('[data-disconnect]')?.dataset.disconnect;
            if (disconnect) {
                if (this.confirming === disconnect) return this.disconnect(disconnect);
                this.confirming = disconnect;
                return this.render();
            }
            if (this.confirming) {
                this.confirming = null;
                this.render();
            }

            const target = e.target.closest('[data-act], [data-connect]');
            if (!target) return;
            const { act, connect } = target.dataset;

            if (act) return acts[act]();
            if (connect) this.show('connect', connect);
        });

        this.wrap.addEventListener('input', (e) => {
            if (e.target.matches('[data-cred]')) this.draft = e.target.value;
        });

        this.wrap.addEventListener('keydown', (e) => {
            if (e.target.matches('[data-cred]') && e.key === 'Enter') {
                e.preventDefault();
                acts.submit();
            }
        });
    }
}