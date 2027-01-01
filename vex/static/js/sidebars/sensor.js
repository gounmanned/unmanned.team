// Connections, and the identities they found. Picking a row opens a bar of its controls
class SensorSidebar {
    static POLL = 30000;
    static LIVE = 15 * 60000;   // a sensor quiet for longer turns yellow
    static ONLINE = 5 * 60000;
    static SNAPSHOT = { id: 54895247018430, name: 'Snapshot forensic data' };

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
        this.search = document.getElementById('sensor-search');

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
        this.invited = new Set();
        this.expanded = false;
        this.filter = null;   // the pick of the connection the identities are narrowed to
        this.search.value = '';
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
            .map(source => source.split('/').slice(2))
            .filter(([, id]) => id !== '0' && id !== '1');

        return apps
            .map(([vendor, id]) => ({
                key: `${vendor}/${id}`,
                vendor,
                name: (APPS[vendor] ?? vendor) + (apps.filter(([other]) => other === vendor).length > 1 ? ` · ${id}` : ''),
                found: this.foundBy(vendor).length,
            }))
            .sort((a, b) => a.name.localeCompare(b.name));
    }

    foundBy(vendor) {
        return this.people.filter(p => p.assets.some(a => a.metadata?.[vendor] != null));
    }

    filterApp() {
        return this.apps.find(a => `app:${a.key}` === this.filter);
    }

    matches(...texts) {
        const query = this.search.value.trim().toLowerCase();
        return texts.some(text => text.toLowerCase().includes(query));
    }

    sensorName(key) {
        return key.split(':').pop();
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

    // An asset is status 2 while it runs an action. One running sensor is enough
    running(sensors) {
        return sensors.some(a => Number(a.status) === 2);
    }

    live(seen) {
        return Date.now() - seen < SensorSidebar.LIVE;
    }

    dot(sensors) {
        const seen = this.latest(sensors);
        const [color, label] = this.running(sensors) ? ['running', 'Running an action']
            : !seen ? ['none', 'No sensor']
            : this.live(seen) ? ['green', 'Online'] : ['yellow', 'Quiet'];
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

        const searching = !!this.search.value.trim();
        const app = this.filterApp();
        const apps = this.apps.filter(a => a === app || this.matches(a.name));
        const connections = apps.map(a => this.row(`app:${a.key}`, this.logo(a.vendor), a.name, [this.plural(a.found, 'identity', 'identities')]));
        if (this.apps.length && !searching) connections.push(this.toggle());
        if (this.expanded || !this.apps.length) connections.push(...this.available());

        const people = (app ? this.foundBy(app.vendor) : this.people)
            .filter(p => this.matches(p.name, ...p.sensors.map(a => this.sensorName(a.key))));
        const title = app ? `Identities in ${Workspace.esc(app.name)}` : 'Identities';
        this.list.innerHTML = this.section('Connections', this.plural(apps.length, 'connection'), connections)
            + this.section(`${title} (${people.length.toLocaleString()})`, this.plural(people.flatMap(p => p.sensors).length, 'sensor'), this.ranked(people).map(p => this.personRow(p)), this.filter || searching);
    }

    toggle() {
        return `<button type="button" class="sensor-toggle" data-act="expand" aria-expanded="${this.expanded}">${this.expanded ? 'Hide' : 'Add'}</button>`;
    }

    available() {
        const { APPS, EMAIL_LOGO } = SensorSidebar;
        const email = this.matches('Email') ? [this.row('email:', EMAIL_LOGO, 'Email')] : [];
        const vendors = Object.keys(APPS)
            .filter(vendor => !this.apps.some(a => a.vendor === vendor) && this.matches(APPS[vendor]))
            .sort((a, b) => APPS[a].localeCompare(APPS[b]));
        return [...email, ...vendors.map(vendor => this.row(`new:${vendor}`, this.logo(vendor), APPS[vendor]))];
    }

    // Unfiltered, the identities' sensor count matches the one in the header.
    // A filter or search that matches nobody keeps its heading, so the list doesn't just vanish
    section(title, count, rows, keep = false) {
        if (!rows.length && !keep) return '';
        return `<section><h3>${title}<span>${count}</span></h3>${rows.join('')}</section>`;
    }

    row(pick, mark, name, info = [], locked = false) {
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
        const info = sensors.length ? [this.plural(sensors.length, 'sensor'), this.seen(sensors), this.secure(sensors)]
            : this.invited.has(key) ? ['Invited'] : [];
        return this.row(`person:${key}`, this.dot(sensors), name, info, locked);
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
        const newest = sensors.toSorted((a, b) => this.lastSeen(b) - this.lastSeen(a));
        return `
            ${this.head(this.dot(sensors), name, locked ? `${note}, locked` : note, `
                <button type="button" data-act="lock">${locked ? 'Unlock account' : 'Lock account'}</button>
                <button type="button" class="is-primary" data-act="invite">Add sensor</button>`)}
            ${newest.length ? `<ul>${newest.map(asset => this.sensorRow(asset)).join('')}</ul>` : ''}`;
    }

    sensorRow(asset) {
        const { key } = asset;
        return `
            <li>
                <span class="sensor-mark">${this.dot([asset])}</span>
                <span class="sensor-name">${Workspace.esc(this.sensorName(key))}</span>
                <span>${[this.seen([asset], 'Seen '), this.secure([asset])].filter(Boolean).join(' · ')}</span>
                ${this.icon('upload', 'upload', 'Execute script', key)}
                ${this.icon('download', 'download', 'Download logs', key)}
                ${this.icon('snapshot', 'photo_camera', SensorSidebar.SNAPSHOT.name, key)}
                ${this.icon('delete', 'delete', 'Delete', key)}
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

    icon(act, icon, label, key = '') {
        return `
            <button type="button" class="is-icon" data-act="${act}" data-key="${Workspace.esc(key)}" aria-label="${label}" title="${label}">
                <span class="material-symbols-outlined" aria-hidden="true">${icon}</span>
            </button>`;
    }

    plural(count, one, many = `${one}s`) {
        return `${count.toLocaleString()} ${count === 1 ? one : many}`;
    }

    logo(vendor) {
        return `<img src="${Workspace.esc(Workspace.avatar(vendor))}" alt="" onerror="Workspace.agent(this)">`;
    }

    // Running is status 2, idle is a green sensor at status 0. Any other goes by when it was last seen
    seen(sensors, prefix = '') {
        if (this.running(sensors)) return 'Running';
        if (sensors.some(a => Number(a.status) === 0 && this.live(this.lastSeen(a)))) return 'Idle';
        const time = this.latest(sensors);
        return Date.now() - time <= SensorSidebar.ONLINE ? 'Online' : prefix + this.ago(time);
    }

    ago(time) {
        const minutes = Math.round((Date.now() - time) / 60000);
        if (minutes < 60) return `${minutes}m ago`;
        if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`;
        return `${Math.round(minutes / 1440)}d ago`;
    }

    // ── actions ────────────────────────────────────────────────────

    invite({ key, assets }) {
        return this.work(async () => {
            await this.api.inventory.invite(assets.find(a => !a.metadata?.runtime) ?? assets[0]);
            this.invited.add(key);
            this.state.toast('Invite sent', `${assets[0].asset} will get an email with setup steps.`);
        });
    }

    lock({ assets, locked }) {
        return this.work(async () => {
            await Promise.all(assets.map(a => this.api.inventory.update(a.key, locked ? 0 : 1)));
            this.state.toast(locked ? 'Account unlocked' : 'Account locked', assets[0].asset);
            await this.load();
        });
    }

    async connect({ vendor }) {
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
        document.dispatchEvent(new CustomEvent('page:reload'));
    }

    disconnect({ key }) {
        return this.remove(() => this.api.connection.disconnect(key));
    }

    delete(key) {
        return this.remove(async () => {
            await this.api.inventory.delete(key);
            this.state.toast('Sensor deleted', this.sensorName(key));
        });
    }

    async remove(task) {
        const ok = await this.work(async () => {
            await task();
            await this.load();
        });
        if (ok) document.dispatchEvent(new CustomEvent('page:reload'));
    }

    async download(key) {
        let actions;
        const ok = await this.work(async () => {
            actions = await this.api.inventory.get(key);
        });
        if (!ok || !actions?.length) return;

        const text = actions
            .toSorted((a, b) => Workspace.time(b.created) - Workspace.time(a.created))
            .map(a => `${a.created} | ${a.name} | ${a.status}\n${a.value ?? ''}`)
            .join('\n\n');
        const link = document.createElement('a');
        link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
        link.download = `${this.sensorName(key)}.txt`;
        link.click();
        this.state.toast('Logs downloaded', this.sensorName(key));
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    }

    upload(key) {
        const input = document.createElement('input');
        input.type = 'file';
        input.addEventListener('change', () => this.submit(key, input.files[0]));
        input.click();
    }

    snapshot(key) {
        return this.work(async () => {
            await this.api.inventory.run(key, SensorSidebar.SNAPSHOT);
            this.state.toast('Snapshot queued', "You will receive an email when it finishes.");
        });
    }

    // Uploads the file as an action named by its hash, then queues it
    submit(key, file) {
        const [, name, ext = ''] = /^(.+?)(\.[^.]*)?$/s.exec(file.name);
        return this.work(async () => {
            const id = await this.hashId(file);
            this.api.file.root = 'actions';
            await this.api.file.add(new File([file], `${id}${ext}`, { type: file.type }));
            await this.api.inventory.run(key, { id, name });
            this.state.toast('Script queued', `${file.name} will execute on next check-in.`);
        });
    }

    // SHA-256 reduced to 13 digits, which a Number holds exactly
    async hashId(file) {
        const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
        const hash = new Uint8Array(digest).reduce((n, byte) => (n << 8n) | BigInt(byte), 0n);
        return Number(hash % 10n ** 13n);
    }

    copy({ address }) {
        return navigator.clipboard.writeText(address);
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
        this.update();
        return ok;
    }

    // ── events ─────────────────────────────────────────────────────

    listen() {
        const acts = {
            invite: person => this.invite(person),
            lock: person => this.lock(person),
            upload: (person, key) => this.upload(key),
            download: (person, key) => this.download(key),
            snapshot: (person, key) => this.snapshot(key),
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
            if (document.activeElement === document.body) this.list.querySelector(`[data-pick="${CSS.escape(pick)}"]`)?.focus();
        });

        this.search.addEventListener('input', () => this.renderList());
        this.bar.addEventListener('input', ({ target }) => this.draft = target.value);
        this.bar.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' || !e.target.matches('textarea')) return;
            e.preventDefault();
            this.connect(this.resolve().item);
        });
    }
}