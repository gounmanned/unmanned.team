/* The sensors sidebar: connections, and the identities they found. Picking a row opens a bar of its controls.
   Picking a connection also filters the identities to its own. */
class SensorSidebar {
    static POLL = 60000;
    static LIVE = 15 * 60000;   // a sensor quiet for longer turns yellow

    static APPS = {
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
        jumpcloud: 'Jump Cloud',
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
    };

    static EMAIL_LOGO = `<img src="${APP.logo}" alt="">`;

    constructor(state) {
        this.state = state;
        this.api = state.api;
        this.sidebar = document.getElementById('sensor-sidebar');
        this.list = document.getElementById('sensor-list');
        this.bar = document.getElementById('sensor-bar');
        this.toast = document.getElementById('sensor-toast');

        this.run = 0;   // bumped on reset, so late replies for the last account are dropped
        this.listen();
        setInterval(() => this.loaded && this.visible() && this.reload(), SensorSidebar.POLL);
    }

    // A closed sidebar may be off screen rather than hidden
    visible() {
        return this.list.checkVisibility() && this.list.getBoundingClientRect().left < innerWidth;
    }

    // ── data ───────────────────────────────────────────────────────

    reset() {
        this.run++;
        this.loaded = false;
        this.apps = [];
        this.people = [];
        this.invited = new Set();   // keys of people
        this.expanded = false;      // whether the connections left to connect are showing
        this.filter = null;         // the pick of the connection the identities are narrowed to
        this.list.scrollTop = 0;
        this.pick(null);
    }

    async reload() {
        const { run } = this;
        await this.load();
        if (run === this.run) this.update();
    }

    async load() {
        const { run } = this;
        const [sources, assets] = await Promise.all([this.api.connection.list(), this.api.inventory.list()]);
        if (run !== this.run) return;

        this.people = [...Map.groupBy(assets ?? [], a => a.asset.toLowerCase())]
            .map(([key, assets]) => ({
                key,
                name: assets[0].asset,
                assets,
                sensors: assets.filter(a => a.metadata?.runtime),
                locked: assets.every(a => Number(a.status) === 1),
            }));
        this.apps = this.parse(sources);
        this.loaded = true;
    }

    // Sources arrive as "/account/vendor/id". Ids 0 and 1 aren't the customer's to manage
    parse(sources) {
        const { APPS } = SensorSidebar;
        const apps = sources
            .map(source => {
                const [, , vendor, id] = source.split('/');
                return { vendor, id };
            })
            .filter(({ id }) => id !== '0' && id !== '1');

        return apps
            .map(({ vendor, id }) => ({
                key: `${vendor}/${id}`,
                vendor,
                name: (APPS[vendor] ?? vendor) + (apps.filter(a => a.vendor === vendor).length > 1 ? ` · ${id}` : ''),
                found: this.foundBy(vendor).length,
            }))
            .sort((a, b) => a.name.localeCompare(b.name));
    }

    // The people with an asset carrying metadata from this vendor
    foundBy(vendor) {
        return this.people.filter(p => p.assets.some(a => a.metadata?.[vendor] != null));
    }

    // The connection the identities are narrowed to, if any
    filterApp() {
        return this.apps.find(a => `app:${a.key}` === this.filter);
    }

    lastSeen(asset) {
        return Workspace.time(asset.updated) || 0;
    }

    latest(sensors) {
        return Math.max(0, ...sensors.map(a => this.lastSeen(a)));
    }

    // Most recently seen first, then those without a sensor by name
    ranked(people) {
        return people.toSorted((a, b) =>
            !!b.sensors.length - !!a.sensors.length
            || this.latest(b.sensors) - this.latest(a.sensors)
            || a.name.localeCompare(b.name));
    }

    // How secure the sensors are, averaged. Blank without any scores
    secure(sensors) {
        const scores = sensors.map(a => a.metadata.score).filter(s => s != null).map(Number);
        return scores.length ? `${Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)}% secure` : '';
    }

    dot(seen) {
        const [color, label] = !seen ? ['none', 'No sensor'] : Date.now() - seen < SensorSidebar.LIVE ? ['green', 'Active'] : ['yellow', 'Quiet'];
        return `<i class="sensor-dot is-${color}" role="img" aria-label="${label}" title="${label}"></i>`;
    }

    // ── picking ────────────────────────────────────────────────────

    // A pick is "app:<key>", "person:<key>", "new:<vendor>" or "email:"
    resolve() {
        const [, kind, key] = /^(\w+):(.*)$/s.exec(this.picked ?? '') ?? [];
        const item = kind === 'app' ? this.apps.find(a => a.key === key)
            : kind === 'person' ? this.people.find(p => p.key === key)
            : kind === 'new' ? { vendor: key, name: SensorSidebar.APPS[key] }
            : kind === 'email' ? { address: `${Workspace.encode(this.state.account())}@vex.unmanned.team` }
            : null;
        return { kind, item };
    }

    // The filter follows the picked connection, and outlasts opening and closing the people in it
    pick(pick) {
        if (pick?.startsWith('app:')) this.filter = pick;
        else if (!(pick ?? this.picked)?.startsWith('person:')) this.filter = null;

        this.picked = pick;
        this.draft = '';
        this.error = '';
        this.renderList();
        this.renderBar();
        if (pick) this.list.querySelector(`[data-pick="${CSS.escape(pick)}"]`)?.scrollIntoView({ block: 'nearest' });
        this.bar.querySelector('textarea')?.focus();
    }

    // After new data. Leaves an open credentials form alone, since someone may be typing in it
    update() {
        if (!this.resolve().item) this.picked = null;
        if (!this.filterApp()) this.filter = null;
        this.renderList();
        if (!this.picked?.startsWith('new:')) this.renderBar();
    }

    // ── list ───────────────────────────────────────────────────────

    renderList() {
        if (!this.loaded) return this.list.innerHTML = '';

        const { APPS } = SensorSidebar;
        const taken = new Set(this.apps.map(a => a.vendor));
        const available = Object.keys(APPS).filter(vendor => !taken.has(vendor)).sort((a, b) => APPS[a].localeCompare(APPS[b]));

        const connections = [
            ...this.apps.map(a => this.row(`app:${a.key}`, this.logo(a.vendor), a.name, { info: [this.plural(a.found, 'identity', 'identities')] })),
            this.apps.length ? `<button type="button" class="sensor-toggle" data-act="expand" aria-expanded="${this.expanded}">${this.expanded ? 'Hide' : 'Add'}</button>` : '',
            ...(this.expanded || !this.apps.length ? [
                this.row('email:', SensorSidebar.EMAIL_LOGO, 'Email'),
                ...available.map(vendor => this.row(`new:${vendor}`, this.logo(vendor), APPS[vendor])),
            ] : []),
        ];

        const app = this.filterApp();
        const people = app ? this.foundBy(app.vendor) : this.people;
        const title = app ? `Identities in ${Workspace.esc(app.name)}` : 'Identities';
        this.list.innerHTML = this.section('Connections', this.apps.length, connections)
            + this.section(`${title} (${people.length.toLocaleString()})`, people.flatMap(p => p.sensors).length, this.ranked(people).map(p => this.personRow(p)));
    }

    // Unfiltered, the sensors of both sections add up to the count in the header.
    // A filter that matches nobody keeps its heading, so the list doesn't just vanish
    section(title, sensors, rows) {
        return rows.length || this.filter ? `<section><h3>${title}<span>${this.plural(sensors, 'sensor')}</span></h3>${rows.join('')}</section>` : '';
    }

    row(pick, mark, name, { info = [], locked = false } = {}) {
        const esc = Workspace.esc;
        return `
            <button type="button" class="sensor-row" data-pick="${esc(pick)}" aria-pressed="${pick === this.picked || pick === this.filter}">
                <span class="sensor-mark">${mark}</span>
                <span class="sensor-name" title="${esc(name)}">
                    ${esc(name)}${locked ? '<span class="material-symbols-outlined" role="img" aria-label="Locked" title="Locked">lock</span>' : ''}
                </span>
                ${info.map(text => `<span class="sensor-info">${text}</span>`).join('')}
            </button>`;
    }

    personRow({ key, name, sensors, locked }) {
        const seen = this.latest(sensors);
        return this.row(`person:${key}`, this.dot(seen), name, {
            locked,
            info: sensors.length ? [this.plural(sensors.length, 'sensor'), this.ago(seen), this.secure(sensors)] : this.invited.has(key) ? ['Invited'] : [],
        });
    }

    // ── bar ────────────────────────────────────────────────────────

    renderBar() {
        const { kind, item } = this.resolve();
        this.bar.hidden = !item;
        if (!item) return;

        const bars = { person: this.personBar, app: this.appBar, new: this.connectBar, email: this.emailBar };
        this.bar.innerHTML = bars[kind].call(this, item);
    }

    head(mark, title, note, actions = '') {
        return `
            <header>
                <span class="sensor-mark">${mark}</span>
                <div class="sensor-title"><h3>${Workspace.esc(title)}</h3><p>${note}</p></div>
                ${actions}
                ${this.icon('close', 'close', 'Close')}
            </header>`;
    }

    personBar({ name, sensors, locked, key }) {
        const note = sensors.length ? this.plural(sensors.length, 'sensor') : this.invited.has(key) ? 'Invited' : 'No sensor';
        return `
            ${this.head(this.dot(this.latest(sensors)), name, locked ? `${note}, locked` : note, `
                ${locked ? this.icon('lock', 'lock', 'Unlock', 'is-on') : this.icon('lock', 'lock_open', 'Lock')}
                <button type="button" class="is-primary" data-act="invite">Invite</button>`)}
            ${sensors.length ? `<ul>${sensors.toSorted((a, b) => this.lastSeen(b) - this.lastSeen(a)).map(asset => this.device(asset)).join('')}</ul>` : ''}`;
    }

    device(asset) {
        const { key, source } = asset;
        const vendor = source?.split('/').find(part => part in SensorSidebar.APPS) ?? source;   // a name, or a path holding one
        return `
            <li>
                <span class="sensor-mark">${this.logo(vendor)}</span>
                <span class="sensor-name">${Workspace.esc(key.split(':').pop())}</span>
                <span>${[`Seen ${this.ago(this.lastSeen(asset))}`, this.secure([asset])].filter(Boolean).join(' · ')}</span>
                ${this.icon('upload', 'upload', 'Run a file', '', key)}
                ${this.icon('download', 'download', 'Download logs', '', key)}
                ${this.icon('delete', 'delete', 'Delete', '', key)}
            </li>`;
    }

    appBar({ vendor, name, found }) {
        return this.head(this.logo(vendor), name, found ? `Connected, ${this.plural(found, 'identity', 'identities')}` : 'Connected',
            '<button type="button" data-act="disconnect">Disconnect</button>');
    }

    emailBar({ address }) {
        return this.head(SensorSidebar.EMAIL_LOGO, 'Send more telemetry by email', address,
            '<button type="button" class="is-primary" data-act="copy">Copy</button>');
    }

    connectBar({ vendor, name }) {
        const disabled = this.busy ? 'disabled' : '';
        return `
            ${this.head(this.logo(vendor), `Connect ${name}`, `Paste the credentials from the <a href="https://unmanned.team/docs/${vendor}" target="_blank" rel="noopener">setup guide</a>`)}
            <textarea rows="3" spellcheck="false" aria-label="Credentials" placeholder="{ }" ${disabled}>${Workspace.esc(this.draft)}</textarea>
            ${this.error && `<p class="sensor-error" role="alert">${this.error}</p>`}
            <button type="button" class="is-primary is-wide" data-act="connect" ${disabled}>${this.busy ? 'Connecting…' : 'Connect'}</button>`;
    }

    icon(act, icon, label, cls = '', key = '') {
        return `
            <button type="button" class="is-icon ${cls}" data-act="${act}" data-key="${Workspace.esc(key)}" aria-label="${label}" title="${label}">
                <span class="material-symbols-outlined" aria-hidden="true">${icon}</span>
            </button>`;
    }

    plural(count, one, many = `${one}s`) {
        return `${count.toLocaleString()} ${count === 1 ? one : many}`;
    }

    logo(vendor) {
        return `<img src="${Workspace.esc(Workspace.avatar(vendor))}" alt="" onerror="Workspace.agent(this)">`;
    }

    ago(time) {
        const minutes = Math.round((Date.now() - time) / 60000);
        if (minutes < 1) return 'just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`;
        return `${Math.round(minutes / 1440)}d ago`;
    }

    // ── actions ────────────────────────────────────────────────────

    async invite({ key, name, assets }) {
        const ok = await this.work(async () => {
            await this.api.inventory.invite(assets.find(a => !a.metadata?.runtime) ?? assets[0]);
            this.invited.add(key);
        });
        if (ok) this.notify(`${name} invited`);
    }

    lock({ assets, locked }) {
        return this.work(async () => {
            await Promise.all(assets.map(a => this.api.inventory.update(a.key, locked ? 0 : 1)));
            await this.load();
        });
    }

    async connect({ vendor, name }) {
        const { run } = this;
        const value = this.draft.trim();
        const before = this.apps.map(a => a.key);
        this.error = value ? '' : 'Credentials required.';
        this.busy = !!value;
        this.renderBar();
        if (!value) return;

        try {
            await this.api.connection.connect(vendor, value);
        } catch {
            this.error = 'Not accepted. Check for curly quotes in the JSON.';
        }
        this.busy = false;
        if (run !== this.run) return;
        if (this.error) return this.renderBar();

        await this.load().catch(console.error);   // it did connect, even if the list can't refresh yet
        if (run !== this.run) return;
        const added = this.apps.find(a => !before.includes(a.key));
        this.expanded = false;
        this.pick(added ? `app:${added.key}` : null);
        this.notify(`${name} connected`);
        document.dispatchEvent(new CustomEvent('page:reload'));
    }

    disconnect({ key, name }) {
        return this.remove(`${name} disconnected`, () => this.api.connection.disconnect(key));
    }

    delete(key) {
        return this.remove('Sensor deleted', () => this.api.inventory.delete(key));
    }

    async remove(message, task) {
        const ok = await this.work(async () => {
            await task();
            await this.load();
        });
        if (!ok) return;
        this.notify(message);
        document.dispatchEvent(new CustomEvent('page:reload'));
    }

    // Everything a sensor has reported, newest first
    async download(key) {
        let actions;
        const ok = await this.work(async () => {
            actions = await this.api.inventory.get(key);
        });
        if (!ok) return;
        if (!actions?.length) return this.notify('No results yet');

        const text = actions
            .toSorted((a, b) => Workspace.time(b.created) - Workspace.time(a.created))
            .map(a => `${a.created} | ${a.name} | ${a.status}\n${a.value ?? ''}`)
            .join('\n\n');
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
        link.download = `${key.split(':').pop()}.txt`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }

    // Asks for a file, then runs it on the sensor
    upload(key) {
        const input = document.createElement('input');
        input.type = 'file';
        input.addEventListener('change', () => this.submit(key, input.files[0]));
        input.click();
    }

    // Uploads the file as an action named by its hash, then queues it
    async submit(key, file) {
        const [, name, ext = ''] = /^(.+?)(\.[^.]*)?$/s.exec(file.name);
        const ok = await this.work(async () => {
            const id = await this.hashId(file);
            this.api.file.root = 'actions';
            await this.api.file.add(new File([file], `${id}${ext}`, { type: file.type }));
            await this.api.inventory.run(key, { id, name });
        });
        if (ok) this.notify(`${name} queued`);
    }

    // SHA-256 reduced to 13 digits, which a Number holds exactly
    async hashId(file) {
        const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
        const hash = new Uint8Array(digest).reduce((n, byte) => (n << 8n) | BigInt(byte), 0n);
        return Number(hash % 10n ** 13n);
    }

    async copy({ address }) {
        await navigator.clipboard.writeText(address);
        this.notify('Address copied');
    }

    // Runs a task behind the spinner, then redraws. Resolves to whether it worked
    async work(task) {
        const { run } = this;
        let ok = false;
        await SiteSpinner.withLoading(async () => {
            try {
                await task();
                ok = true;
            } catch (err) {
                console.error(err);
            }
        });
        if (run !== this.run) return false;
        if (!ok) this.notify('Failed. Try again.');
        this.update();
        return ok;
    }

    notify(message) {
        this.toast.textContent = message;
        this.toast.classList.add('is-shown');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => this.toast.classList.remove('is-shown'), 3000);
    }

    // ── events ─────────────────────────────────────────────────────

    listen() {
        const acts = {
            invite: person => this.invite(person),
            lock: person => this.lock(person),
            upload: (person, key) => this.upload(key),
            download: (person, key) => this.download(key),
            delete: (person, key) => this.delete(key),
            disconnect: app => this.disconnect(app),
            connect: app => this.connect(app),
            copy: email => this.copy(email),
            close: () => this.pick(null),
            expand: () => {
                this.expanded = !this.expanded;
                this.renderList();
            },
        };

        this.sidebar.addEventListener('click', ({ target }) => {
            if (this.busy) return;
            const { pick, act, key } = target.closest('[data-pick], [data-act]')?.dataset ?? {};
            if (act) return acts[act](this.resolve().item, key);
            if (!pick) return;

            const on = pick === this.picked || pick === this.filter;
            if (pick === this.filter) this.filter = null;
            this.pick(on ? null : pick);
            if (document.activeElement === document.body) this.list.querySelector(`[data-pick="${CSS.escape(pick)}"]`).focus();
        });

        this.bar.addEventListener('input', ({ target }) => this.draft = target.value);
        this.bar.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' || !e.target.matches('textarea')) return;
            e.preventDefault();
            this.connect(this.resolve().item);
        });
    }
}