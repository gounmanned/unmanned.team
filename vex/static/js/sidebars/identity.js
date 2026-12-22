/* The identities sidebar: a list of everyone (and every service) the SOC monitors, swapped for a detail
   view of one identity's devices and the dot runs on each. An identity is every inventory asset sharing
   a name; each asset is one device, and a device with a runtime has a dot installed. */
class IdentitySidebar {
    static RUN_STATUS = {
        T0: { tone: 'ok', label: 'Success', icon: 'check' },
        PENDING: { tone: 'pending', label: 'Pending', icon: 'pending' },
        FAILED: { tone: 'bad', label: 'Failed', icon: 'close' },
    };

    static STATE_RANK = { live: 0, idle: 1, none: 2 };
    static LIVE_WINDOW = 15 * 60000;
    static POLL = 60000;

    static byState = (a, b) => IdentitySidebar.STATE_RANK[a.state] - IdentitySidebar.STATE_RANK[b.state];
    static byLatest = (a, b) => Workspace.time(b) - Workspace.time(a);

    constructor(state) {
        this.api = state.api;

        this.sidebar = document.getElementById('identity-sidebar');
        this.wrap = document.getElementById('identity-wrap');
        this.list = document.getElementById('identity-list');
        this.search = document.getElementById('identity-search');
        this.body = document.getElementById('identity-body');
        this.detail = document.getElementById('identity-detail');
        this.stats = document.getElementById('identity-stats');
        this.count = document.getElementById('identity-count');   // in the page header
        this.toast = document.createElement('div');
        this.toast.className = 'identity-toast';
        this.sidebar.append(this.toast);

        this.loaded = false;
        this.sources = [];
        this.items = new Map();

        this.open = null;       // { key, device } in the detail view; null while the list shows
        this.runs = null;       // null until loaded
        this.expanded = null;   // key of the run showing its output

        this.listen();
        setInterval(() => this.loaded && this.visible() && this.reload(), IdentitySidebar.POLL);
    }

    // A closed sidebar may be off screen rather than hidden
    visible() {
        return this.wrap.checkVisibility() && this.wrap.getBoundingClientRect().left < innerWidth;
    }

    // ── data ───────────────────────────────────────────────────────

    reset() {
        this.loaded = false;
        this.sources = [];
        this.items = new Map();
        this.search.value = '';
        this.back();
        this.wrap.scrollTop = 0;
        this.render();
    }

    async reload() {
        await this.load();
        this.render();
        this.loadSeen();   // one request per dot, so nothing waits on it
    }

    async refresh() {
        await this.reload();
        if (this.open) await this.loadRuns();
    }

    async load() {
        const [sources, assets] = await Promise.all([this.api.sources.list(), this.api.inventory.list()]);

        this.sources = sources.map(SourceSidebar.parse);
        this.items = this.group(assets, sources);
        this.loaded = true;
    }

    // Runs are fresher than the asset's own updated time
    async loadSeen() {
        await Promise.all(this.devices().filter(d => d.runtime).map(async device => {
            const runs = await this.api.inventory.get(device.key) ?? [];
            runs.forEach(run => this.see(device, run.created));
        }));
        this.render();
    }

    async loadRuns() {
        const { device } = this.open;
        const runs = await this.api.inventory.get(device) ?? [];
        if (this.open?.device !== device) return;

        this.runs = runs.sort((a, b) => IdentitySidebar.byLatest(a.created, b.created));
        this.runs.forEach(run => this.see(this.device(), run.created));
        this.renderDetail();
        this.render();
    }

    see(device, ts) {
        if (!device.seen || Workspace.time(ts) > Workspace.time(device.seen)) device.seen = ts;
        device.state = Date.now() - Workspace.time(device.seen) < IdentitySidebar.LIVE_WINDOW ? 'live' : 'idle';
    }

    // ── model ──────────────────────────────────────────────────────

    group(assets, sources) {
        const groups = Map.groupBy(assets, asset => asset.asset.toLowerCase());
        return new Map([...groups].map(([key, members]) => [key, this.identity(key, members, sources)]));
    }

    identity(key, members, sources) {
        const sourceOf = asset => asset.source && sources.find(s => s.includes(asset.source));
        const linked = members.find(sourceOf);
        const origin = members[0].source;

        return {
            key,
            name: (linked ?? members[0]).asset,
            source: linked ? SourceSidebar.parse(sourceOf(linked)) : origin && { vendor: origin },
            devices: members.map(asset => this.toDevice(asset, this.items.get(key))),

            // Getters, because see() updates devices in place
            get state() { return this.devices.toSorted(IdentitySidebar.byState)[0].state; },
            get seen() { return this.devices.map(d => d.seen).filter(Boolean).sort(IdentitySidebar.byLatest)[0]; },
            get locked() { return this.devices.every(d => d.locked); },
            get score() {
                const scores = this.devices.map(d => d.asset.metadata.score).filter(s => s != null);
                return scores.length ? Math.min(...scores) : null;
            },
        };
    }

    toDevice(asset, previous) {
        const device = {
            key: asset.key,
            id: asset.key.slice(asset.key.lastIndexOf(':') + 1),
            asset,
            runtime: asset.metadata.runtime,
            locked: Number(asset.status) === 1,
            state: 'none',
            seen: previous?.devices.find(d => d.key === asset.key)?.seen,   // kept so a reload doesn't flash stale times
        };
        if (device.runtime) this.see(device, asset.updated);
        return device;
    }

    devices() {
        return [...this.items.values()].flatMap(person => person.devices);
    }

    person() {
        return this.items.get(this.open.key);
    }

    device() {
        return this.person()?.devices.find(d => d.key === this.open.device);
    }

    // ── list ───────────────────────────────────────────────────────

    // Leaves the detail view alone, so a poll can't reset the scroll of an output being read
    render() {
        if (this.open && !this.device()) this.back();   // deleted elsewhere

        if (this.loaded) this.count.textContent = this.items.size.toLocaleString();
        this.stats.innerHTML = this.statsView();
        this.body.innerHTML = this.loaded ? this.listView() : '';
        this.filter();
    }

    statsView() {
        const stat = (count, one, many) =>
            `<span class="identity-stat"><b>${this.loaded ? count.toLocaleString() : '—'}</b>${count === 1 ? one : many}</span>`;

        return `
            ${stat(this.items.size, 'identity', 'identities')}
            <span class="identity-stat-divider"></span>
            ${stat(this.devices().filter(d => d.runtime).length, 'dot', 'dots')}`;
    }

    listView() {
        if (!this.items.size) return `
            <div class="identity-empty">
                <span class="material-symbols-outlined">fingerprint</span>
                <h4>No identities</h4>
                <p>Connect your identity provider</p>
            </div>`;

        const people = [...this.items.values()]
            .sort((a, b) => IdentitySidebar.byState(a, b) || a.name.localeCompare(b.name));

        return `
            <div class="identity-row identity-row-head">
                <span></span>
                <span>Identity</span>
                <span class="identity-source">Source</span>
                <span class="identity-score">Score</span>
                <span class="identity-runtime">Runtime</span>
                <span class="identity-seen">Last seen</span>
            </div>
            ${people.map(person => this.row(person)).join('')}
            <p class="identity-no-match">No match</p>`;
    }

    row(person) {
        const esc = Workspace.esc;
        const count = person.devices.length;
        const runtimes = [...new Set(person.devices.map(d => d.runtime).filter(Boolean))].join(', ');

        return `
            <div class="identity-row is-${person.state}" data-item="${esc(person.key)}">
                <span class="identity-dot"></span>
                <span class="identity-name">${esc(person.name)}${count > 1 ? `<small>${count} devices</small>` : ''}</span>
                <span class="identity-source">${this.source(person)}</span>
                ${this.score(person)}
                <span class="identity-runtime">${esc(runtimes)}</span>
                <span class="identity-seen">${person.seen ? this.ago(person.seen) : ''}</span>
                ${this.button('lock', { ...this.lock(person), label: '' })}
                <span class="material-symbols-outlined identity-go">chevron_right</span>
            </div>`;
    }

    // Matches anything in the raw assets as well as what the row shows
    filter() {
        const query = this.search.value.trim().toLowerCase();
        const rows = [...this.body.querySelectorAll('[data-item]')];

        rows.forEach(row => {
            const assets = this.items.get(row.dataset.item).devices.map(d => d.asset);
            row.hidden = !(JSON.stringify(assets) + row.textContent).toLowerCase().includes(query);
        });
        this.body.classList.toggle('no-match', rows.length > 0 && rows.every(row => row.hidden));
    }

    // ── detail ─────────────────────────────────────────────────────

    openDetail(key, device = this.items.get(key).devices.toSorted(IdentitySidebar.byState)[0].key) {
        if (!this.open) this.listTop = this.wrap.scrollTop;

        this.open = { key, device };
        this.runs = null;
        this.expanded = null;

        this.renderDetail();
        this.flip();
        this.wrap.scrollTop = 0;

        if (this.device().runtime) this.loadRuns();
    }

    back() {
        if (!this.open) return;
        this.open = null;
        this.flip();
        this.wrap.scrollTop = this.listTop;
    }

    flip() {
        this.list.hidden = !!this.open;
        this.detail.hidden = !this.open;
    }

    renderDetail() {
        const person = this.person();
        const device = this.device();

        this.detail.innerHTML = `
            ${this.identityHead(person)}
            ${this.deviceTabs(person)}
            <section class="identity-runs">
                ${this.runsHead(person)}
                ${device.runtime ? this.runsList() : this.install()}
            </section>`;
    }

    // Actions here apply to the whole identity; runsHead's apply to the selected device only
    identityHead(person) {
        return `
            <header class="identity-detail-head">
                ${this.button('back', { icon: 'arrow_back', title: 'All identities' })}
                <div class="identity-detail-title">
                    <h3>${Workspace.esc(person.name)}</h3>
                    <p>${this.source(person)}${person.score == null ? '' : `<span class="identity-score-label">Score</span>${this.score(person)}`}</p>
                </div>
                ${this.button('lock', this.lock(person))}
            </header>`;
    }

    deviceTabs(person) {
        const esc = Workspace.esc;

        return `
            <nav class="identity-devices" aria-label="Devices">
                ${person.devices.map(d => `
                    <button type="button" class="identity-device is-${d.state}" data-device="${esc(d.key)}" aria-pressed="${d.key === this.open.device}" title="${esc(d.key)}">
                        <span class="identity-dot"></span><code>${esc(d.id)}</code>${d.runtime ? `<small>${esc(d.runtime)}</small>` : ''}
                    </button>`).join('')}
                <button type="button" class="identity-device identity-device-add" data-act="add" title="Add another computer for ${esc(person.name)}">
                    <span class="material-symbols-outlined">add</span>Add device
                </button>
            </nav>`;
    }

    runsHead(person) {
        const ok = this.runs?.filter(r => r.status === 'T0').length;
        const summary = this.runs?.length ? `${this.runs.length.toLocaleString()} · ${Math.round(ok / this.runs.length * 100)}% ok` : '';
        const removal = person.devices.length > 1 ? 'Delete this device'
            : 'Delete this device. It is the only one, so the identity is removed too.';

        return `
            <header class="identity-runs-head">
                <h4>Runs <span>${summary}</span></h4>
                ${this.button('key', { icon: 'key', label: 'Copy key', title: 'Copy the dot key for this device' })}
                ${this.button('delete', { icon: 'delete', label: 'Delete device', title: removal, cls: 'is-danger' })}
            </header>`;
    }

    install() {
        return `
            <div class="identity-install">
                <span class="identity-install-mark"></span>
                <h4>No dot on this device</h4>
                <p>Install a dot on this computer to keep it hardened.</p>
                <button type="button" class="identity-primary" data-act="invite"><span class="material-symbols-outlined">mail</span>Invite</button>
            </div>`;
    }

    runsList() {
        if (!this.runs) return '';
        if (!this.runs.length) return '<p class="identity-quiet">No runs yet.</p>';
        return `<ul>${this.runs.map(run => this.runRow(run)).join('')}</ul>`;
    }

    runRow(run) {
        const { tone, label, icon } = IdentitySidebar.RUN_STATUS[run.status] ?? IdentitySidebar.RUN_STATUS.FAILED;
        const open = this.expanded === run.key;

        return `
            <li class="identity-run${open ? ' is-open' : ''}">
                <div class="identity-run-head" data-expand="${run.key}">
                    <span class="material-symbols-outlined identity-run-status is-${tone}" title="${label}">${icon}</span>
                    <span class="identity-run-name">${Workspace.esc(run.name)}</span>
                    <time class="identity-run-time">${this.clock(run.created)}</time>
                    <button type="button" class="identity-btn" data-rerun="${run.key}" title="Run again" aria-label="Run again"><span class="material-symbols-outlined">replay</span></button>
                </div>
                ${open ? this.output(run) : ''}
            </li>`;
    }

    // run.value is UTF-8 bytes held in a string, one character per byte
    output(run) {
        const bytes = Uint8Array.from(run.value ?? '', c => c.charCodeAt(0));
        const text = new TextDecoder().decode(bytes).trim() || 'No output.';
        return `<pre class="identity-output">${run.status === 'PENDING' ? 'Still running…' : Workspace.esc(text)}</pre>`;
    }

    // Edits the two rows in place, since a device can have thousands of runs
    toggleRun(key, li) {
        this.detail.querySelector('.identity-run.is-open')?.classList.remove('is-open');
        this.detail.querySelector('.identity-output')?.remove();
        this.expanded = this.expanded === key ? null : key;
        if (!this.expanded) return;

        li.classList.add('is-open');
        li.insertAdjacentHTML('beforeend', this.output(this.runs.find(r => r.key === key)));
    }

    // ── shared templates ───────────────────────────────────────────

    // Without a label it's a square icon button, named by its title
    button(act, { icon, label = '', title, cls = '' }) {
        return `
            <button type="button" class="identity-btn ${cls}" data-act="${act}" title="${title}" ${label ? '' : `aria-label="${title}"`}>
                <span class="material-symbols-outlined" aria-hidden="true">${icon}</span>${label}
            </button>`;
    }

    lock({ locked }) {
        const verb = locked ? 'Unlock' : 'Lock';
        return {
            icon: locked ? 'lock' : 'lock_open',
            label: `${verb} identity`,
            title: `${verb} every device for this identity`,
            cls: locked ? 'is-locked' : '',
        };
    }

    score({ score }) {
        if (score == null) return '<span class="identity-score">—</span>';
        const tone = score >= 80 ? 'is-ok' : score <= 25 ? 'is-bad' : '';
        return `<span class="identity-score ${tone}">${score}%</span>`;
    }

    source({ source }) {
        if (!source) return '—';
        return SourceSidebar.logo(source.vendor, 'identity-source-logo') + Workspace.esc(SourceSidebar.name(source, this.sources));
    }

    ago(ts) {
        const minutes = Math.round((Date.now() - Workspace.time(ts)) / 60000);
        if (minutes < 1) return 'just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`;
        return `${Math.round(minutes / 1440)}d ago`;
    }

    clock(ts) {
        return new Date(Workspace.time(ts)).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }

    // ── actions ────────────────────────────────────────────────────

    async toggleLock(key) {
        const person = this.items.get(key);
        const lock = !person.locked;
        const devices = person.devices.filter(d => d.locked !== lock);

        await SiteSpinner.withLoading(async () => {
            await Promise.all(devices.map(d => this.api.inventory.update(d.key, lock ? 1 : 0)));
            await this.load();
        });
        this.render();
        if (this.open) this.renderDetail();
        this.notify(`${person.name} ${lock ? 'locked' : 'unlocked'}`);
    }

    async addDevice() {
        const person = this.person();
        const before = new Set(person.devices.map(d => d.key));

        await SiteSpinner.withLoading(() => this.api.inventory.create({ asset: this.device().asset.asset, source: APP.name }));
        await this.load();
        this.render();

        const added = this.items.get(person.key).devices.find(d => !before.has(d.key));
        this.openDetail(person.key, added.key);
        this.notify(`Device added for ${person.name}`);
    }

    async deleteDevice() {
        const person = this.person();
        const device = this.device();
        await SiteSpinner.withLoading(() => this.api.inventory.delete(device.key));

        person.devices = person.devices.filter(d => d !== device);
        if (person.devices.length) this.openDetail(person.key);
        else this.items.delete(person.key);
        this.render();
    }

    async copyKey() {
        await navigator.clipboard.writeText(this.device().asset.token);
        this.notify('Dot key copied');
    }

    async invite() {
        const { name } = this.person();
        await SiteSpinner.withLoading(() => this.api.inventory.invite(this.device().asset));
        this.notify(`Install invite sent to ${name}`);
    }

    async rerun(key) {
        const { id, name } = this.runs.find(r => r.key === key);
        await SiteSpinner.withLoading(() => this.api.inventory.run(this.open.device, { id, name }));
        this.notify(`${name} queued`);
        await this.refresh();
    }

    // Uploads the file as an action named by its hash, then runs it on the open device
    async submitFile(file) {
        const { device } = this.open;
        const [, name, ext] = /^(.+?)(\.[^.]*)?$/s.exec(file.name);

        await SiteSpinner.withLoading(async () => {
            const id = await this.hashId(file);
            this.api.file.root = 'actions';
            await this.api.file.add(new File([file], `${id}${ext ?? ''}`, { type: file.type }));
            await this.api.inventory.run(device, { id, name });
        });
        await this.refresh();
    }

    // SHA-256 reduced to 13 digits, which a Number holds exactly
    async hashId(file) {
        const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
        const hash = new Uint8Array(digest).reduce((n, byte) => (n << 8n) | BigInt(byte), 0n);
        return Number(hash % 10n ** 13n);
    }

    notify(message) {
        this.toast.textContent = message;
        this.toast.classList.add('is-shown');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => this.toast.classList.remove('is-shown'), 2000);
    }

    // ── events ─────────────────────────────────────────────────────

    listen() {
        this.search.addEventListener('input', () => this.filter());

        this.body.addEventListener('click', (e) => {
            const item = e.target.closest('[data-item]')?.dataset.item;
            if (!item) return;
            e.target.closest('[data-act="lock"]') ? this.toggleLock(item) : this.openDetail(item);
        });

        const acts = {
            back: () => this.back(),
            lock: () => this.toggleLock(this.open.key),
            add: () => this.addDevice(),
            key: () => this.copyKey(),
            delete: () => this.deleteDevice(),
            invite: () => this.invite(),
        };

        this.detail.addEventListener('click', (e) => {
            const target = e.target.closest('[data-act], [data-device], [data-expand], [data-rerun]');
            if (!target) return;
            const { act, device, expand, rerun } = target.dataset;

            if (act) acts[act]();
            if (device) this.openDetail(this.open.key, device);
            if (expand) this.toggleRun(expand, target.closest('.identity-run'));
            if (rerun) this.rerun(rerun);
        });

        const dropping = on => this.detail.classList.toggle('is-dropping', on);

        this.detail.addEventListener('dragover', (e) => {
            if (!this.device().runtime) return;
            e.preventDefault();
            dropping(true);
        });
        this.detail.addEventListener('dragleave', (e) => {
            if (!this.detail.contains(e.relatedTarget)) dropping(false);
        });
        this.detail.addEventListener('drop', (e) => {
            e.preventDefault();
            dropping(false);
            const [file] = e.dataTransfer.files;
            if (file) this.submitFile(file);
        });
    }
}