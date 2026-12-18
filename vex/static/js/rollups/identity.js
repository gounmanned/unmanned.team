class IdentityRollup {
    static RUN_STATUS = {
        T0: { tone: 'ok', label: 'Success', icon: 'check' },
        PENDING: { tone: 'pending', label: 'Pending', icon: 'pending' },
        FAILED: { tone: 'bad', label: 'Failed', icon: 'close' },
    };

    static STATE_RANK = { live: 0, idle: 1, none: 2 };

    static runStatus(status) {
        return IdentityRollup.RUN_STATUS[status] ?? IdentityRollup.RUN_STATUS.FAILED;
    }

    static isActive(ts) {
        return Date.now() - Workspace.time(ts) < 15 * 60000;
    }

    static isLocked(asset) {
        return Number(asset.status) === 1;
    }

    static later(a, b) {
        return !b || Workspace.time(a) > Workspace.time(b) ? a : b;
    }

    static byState = (a, b) => IdentityRollup.STATE_RANK[a.state] - IdentityRollup.STATE_RANK[b.state];

    static byDot = (a, b) => IdentityRollup.byState(a, b) || a.name.localeCompare(b.name);

    constructor(state) {
        this.api = state.api;

        this.screen = document.getElementById('identity-screen');
        this.body = document.getElementById('identity-body');
        this.search = document.getElementById('identity-search');
        this.stats = document.getElementById('identity-stats');
        this.drawer = document.getElementById('identity-drawer');
        this.count = document.getElementById('identity-count');
        this.toast = document.createElement('div');
        this.toast.className = 'identity-toast';
        this.screen.append(this.toast);

        this.sources = [];
        this.items = new Map();
        this.loaded = false;

        this.open = null;
        this.runs = null;
        this.expanded = null;
        this.outputs = new Map();

        this.listen();
        setInterval(() => this.loaded && this.screen.checkVisibility() && this._tick(), 60000);
    }

    // ── lifecycle ──────────────────────────────────────────────────

    reset() {
        this.loaded = false;
        this.sources = [];
        this.items = new Map();
        this.search.value = '';
        this._close();
        this._render();
    }

    async reload() {
        await this._load();
        this._render();
        this._loadSeen();
    }

    async refresh() {
        await this._tick();
        if (!this.open) return;
        this._device() ? this._loadRuns() : this._close();
    }

    async _tick() {
        await this._load();
        this._render();
        await this._loadSeen();
    }

    async _load() {
        const [sources, assets] = await Promise.all([this.api.sources.list(), this.api.inventory.list()]);

        this.sources = sources.map(SourceSidebar.parse);
        this.items = this._merge(assets, sources);
        this.loaded = true;
    }

    async _loadSeen() {
        await Promise.all(this._devices().filter(d => d.runtime).map(async device => {
            const runs = await this.api.inventory.get(device.key) ?? [];
            runs.forEach(r => this._see(device, r.created));
        }));
        this._render();
    }

    _see(device, ts) {
        device.seen = IdentityRollup.later(ts, device.seen);
        device.state = IdentityRollup.isActive(device.seen) ? 'live' : 'idle';
    }

    // ── model ──────────────────────────────────────────────────────

    _merge(assets, sources) {
        const groups = Map.groupBy(assets, a => a.asset.toLowerCase());

        return new Map([...groups].map(([key, members]) => {
            const sourceOf = a => a.source && sources.find(s => s.includes(a.source));
            const found = members.find(sourceOf);
            const previous = this.items.get(key)?.devices ?? [];

            const devices = members.map(asset => {
                const device = { key: asset.key, id: asset.key.slice(asset.key.lastIndexOf(':') + 1), asset, runtime: asset.metadata.runtime, state: 'none' };
                const seen = previous.find(d => d.key === asset.key)?.seen;
                if (device.runtime) this._see(device, IdentityRollup.later(asset.updated, seen));
                return device;
            });

            return [key, {
                key,
                name: (found ?? members[0]).asset,
                ref: found && SourceSidebar.parse(sourceOf(found)).ref,
                origin: members[0].source,
                devices,
                get top() { return [...this.devices].sort(IdentityRollup.byState)[0]; },
                get state() { return this.top.state; },
                get seen() { return this.devices.reduce((latest, d) => d.seen ? IdentityRollup.later(d.seen, latest) : latest, undefined); },
                get locked() { return this.devices.every(d => IdentityRollup.isLocked(d.asset)); },
                get score() {
                    const scores = this.devices.map(d => d.asset.metadata.score).filter(s => s != null);
                    return scores.length ? Math.min(...scores) : undefined;
                },
            }];
        }));
    }

    _devices() {
        return [...this.items.values()].flatMap(p => p.devices);
    }

    _device() {
        return this.items.get(this.open.key)?.devices.find(d => d.key === this.open.device);
    }

    // ── render ─────────────────────────────────────────────────────

    _render() {
        this._renderCount();
        this._renderStats();
        this._renderBody();
    }

    _renderCount() {
        if (this.loaded) this.count.textContent = this.items.size.toLocaleString();
    }

    _renderStats() {
        const identities = this.items.size;
        const dots = this._devices().filter(d => d.runtime).length;
        const n = value => this.loaded ? value.toLocaleString() : '—';

        this.stats.innerHTML = [
            `<span class="stat"><b>${n(identities)}</b>${identities === 1 ? 'identity' : 'identities'}</span>`,
            `<span class="stat"><b>${n(dots)}</b>${dots === 1 ? 'dot' : 'dots'}</span>`,
        ].join('<span class="stat-divider"></span>');
    }

    _renderBody() {
        if (!this.loaded) return this.body.innerHTML = '';

        if (!this.items.size) {
            return this.body.innerHTML = `
                <div class="identity-empty">
                    <span class="material-symbols-outlined">fingerprint</span>
                    <h4>No identities</h4>
                    <p>Connect your identity provider</p>
                </div>`;
        }

        const items = [...this.items.values()].sort(IdentityRollup.byDot);

        this.body.innerHTML = `
            <div class="identity-row identity-row-head">
                <span></span><span>Identity</span><span class="identity-col-source">Source</span><span class="identity-score">Score</span><span class="identity-col-extra">Runtime</span><span class="identity-col-extra identity-seen">Last seen</span><span></span><span></span>
            </div>
            ${items.map(i => this._row(i)).join('')}
            <p class="identity-no-match">No match</p>`;

        this._filter();
    }

    _row(person) {
        const selected = this.open?.key === person.key;
        const count = person.devices.length;
        const runtimes = [...new Set(person.devices.map(d => d.runtime).filter(Boolean))].join(', ');

        return `
            <div class="identity-row is-${person.state}${selected ? ' is-selected' : ''}" data-item="${Workspace.esc(person.key)}">
                <span class="identity-dot"></span>
                <span class="identity-name">${Workspace.esc(person.name)}${count > 1 ? `<small>${count} devices</small>` : ''}</span>
                <span class="identity-col-source">${this._sourceCell(person)}</span>
                ${this._scoreCell(person.score)}
                <span class="identity-col-extra">${Workspace.esc(runtimes)}</span>
                <span class="identity-col-extra identity-seen">${person.seen ? this._ago(person.seen) : ''}</span>
                ${this._lockBtn(person)}
                <span class="material-symbols-outlined identity-go">chevron_right</span>
            </div>`;
    }

    _lockBtn(person) {
        const { locked } = person;
        const title = `${locked ? 'Unlock' : 'Lock'} ${Workspace.esc(person.name)}`;
        return `<button type="button" class="identity-icon-btn identity-lock${locked ? ' is-locked' : ''}" data-lock title="${title}" aria-label="${title}"><span class="material-symbols-outlined">${locked ? 'lock' : 'lock_open'}</span></button>`;
    }

    _scoreCell(score) {
        if (score == null) return '<span class="identity-score">—</span>';
        const tone = score >= 80 ? ' is-ok' : score <= 25 ? ' is-bad' : '';
        return `<span class="identity-score${tone}">${score}%</span>`;
    }

    _sourceCell(person) {
        const source = this.sources.find(c => c.ref === person.ref) ?? (person.origin && { vendor: person.origin });
        if (!source) return '—';
        return `${SourceSidebar.logo(source.vendor, 'identity-chip-logo')}${Workspace.esc(SourceSidebar.name(source, this.sources))}`;
    }

    _filter() {
        const query = this.search.value.trim().toLowerCase();
        for (const row of this.body.querySelectorAll('.identity-row[data-item]')) {
            const assets = this.items.get(row.dataset.item).devices.map(d => d.asset);
            row.hidden = !(JSON.stringify(assets) + row.textContent).toLowerCase().includes(query);
        }
        this.body.classList.toggle('no-match', !!query && !this.body.querySelector('.identity-row[data-item]:not([hidden])'));
    }

    // ── drawer ─────────────────────────────────────────────────────

    _openDrawer(key, device) {
        this.open = { key, device: device ?? this.items.get(key).top.key };
        this.runs = null;
        this.expanded = null;
        this.outputs = new Map();

        this.screen.classList.add('drawer-open');
        this._renderDrawer();
        this._markSelected();

        if (this._device().runtime) this._loadRuns();
    }

    _close() {
        this.open = null;
        this.screen.classList.remove('drawer-open');
        this.drawer.hidden = true;
        this._markSelected();
    }

    _markSelected() {
        const key = this.open?.key;
        this.body.querySelectorAll('.identity-row').forEach(row => row.classList.toggle('is-selected', row.dataset.item === key));
    }

    _renderDrawer() {
        this.drawer.hidden = false;
        this.drawer.innerHTML = this._assetView(this.items.get(this.open.key));
    }

    _drawerHead(title, actions) {
        return `
            <header class="identity-drawer-head">
                <div class="identity-drawer-title">
                    <h3>${title}</h3>
                </div>
                ${actions}
                ${this._iconBtn('close', 'close', 'Close (Esc)')}
            </header>`;
    }

    _iconBtn(act, icon, title, cls = '') {
        return `<button type="button" class="identity-icon-btn ${cls}" data-act="${act}" title="${title}"><span class="material-symbols-outlined">${icon}</span></button>`;
    }

    _assetView(person) {
        const device = this._device();
        const actions = `
            ${this._iconBtn('key', 'key', 'Copy dot key for this device')}
            ${this._iconBtn('delete', 'delete', person.devices.length > 1 ? 'Delete this device' : 'Delete', 'is-danger')}
            <span class="identity-head-divider"></span>`;

        return `
            ${this._drawerHead(Workspace.esc(person.name), actions)}
            ${this._deviceTabs(person)}
            <div class="identity-drawer-body${device.runtime ? '' : ' is-centered'}">
                ${device.runtime ? this._runsView() : this._install()}
            </div>`;
    }

    _deviceTabs(person) {
        const tabs = person.devices.map(d => `
            <button type="button" class="identity-device is-${d.state}" data-device="${Workspace.esc(d.key)}" aria-pressed="${d.key === this.open.device}" title="${Workspace.esc(d.key)}">
                <span class="identity-dot"></span><code>${Workspace.esc(d.id)}</code>${d.runtime ? `<small>${Workspace.esc(d.runtime)}</small>` : ''}
            </button>`).join('');

        return `
            <nav class="identity-devices" aria-label="Devices">
                ${tabs}
                <button type="button" class="identity-device identity-device-add" data-act="add-device" title="Add another computer for ${Workspace.esc(person.name)}">
                    <span class="material-symbols-outlined">add</span>Add device
                </button>
            </nav>`;
    }

    _install() {
        return `
            <div class="identity-install">
                <span class="identity-install-mark"></span>
                <h4>No dot on this device</h4>
                <p>Install a dot on this computer to keep it hardened.</p>
                <button type="button" class="identity-primary" data-act="invite"><span class="material-symbols-outlined">mail</span>Invite</button>
            </div>`;
    }

    async _loadRuns() {
        const { device } = this.open;
        const runs = await this.api.inventory.get(device) ?? [];
        if (this.open?.device !== device) return;

        this.runs = runs.sort((a, b) => Workspace.time(b.created) - Workspace.time(a.created));
        this.runs.forEach(r => this._see(this._device(), r.created));
        this._renderDrawer();
        this._render();
        if (this.expanded) this._loadOutput(this.expanded);
    }

    _runsView() {
        if (!this.runs) return '';
        if (!this.runs.length) return '<p class="identity-quiet">No runs yet.</p>';

        const ok = Math.round(this.runs.filter(r => r.status === 'T0').length / this.runs.length * 100);

        return `
            <h4 class="identity-runs-head">Runs <span>${this.runs.length.toLocaleString()} · ${ok}% ok</span></h4>
            <ul class="identity-runs">${this.runs.map(r => this._run(r)).join('')}</ul>`;
    }

    _run(run) {
        const { tone, label, icon } = IdentityRollup.runStatus(run.status);
        const open = this.expanded === run.key;

        return `
            <li class="identity-run${open ? ' is-open' : ''}">
                <div class="identity-run-head" data-expand="${run.key}">
                    <span class="material-symbols-outlined identity-run-status is-${tone}" title="${label}">${icon}</span>
                    <span class="identity-run-name">${Workspace.esc(run.name)}</span>
                    <time class="identity-run-time">${this._clock(run.created)}</time>
                    <button type="button" class="identity-icon-btn" data-rerun="${run.key}" title="Run again"><span class="material-symbols-outlined">replay</span></button>
                </div>
                ${open ? this._runOutput(run) : ''}
            </li>`;
    }

    _runOutput(run) {
        const text = run.status === 'PENDING' ? 'Still running…' : this.outputs.get(run.key)?.text ?? 'Loading…';
        return `<pre class="identity-output">${Workspace.esc(text)}</pre>`;
    }

    async _toggleRun(key, li) {
        this.drawer.querySelector('.identity-run.is-open')?.classList.remove('is-open');
        this.drawer.querySelector('.identity-output')?.remove();
        this.expanded = this.expanded === key ? null : key;
        if (!this.expanded) return;

        li.classList.add('is-open');
        li.insertAdjacentHTML('beforeend', this._runOutput(this.runs.find(r => r.key === key)));
        await this._loadOutput(key);
    }

    static OUTPUT_TTL = 60000;

    async _loadOutput(key) {
        const run = this.runs?.find(r => r.key === key);
        if (!run || run.status === 'PENDING') return;

        const hit = this.outputs.get(key);
        if (hit && hit.stamp === run.updated && Date.now() - hit.at < IdentityRollup.OUTPUT_TTL) return;

        const { device } = this.open;
        let text;
        try {
            const [action] = await this.api.inventory.getAction(device, key) ?? [];
            text = this._decode(action?.value) || 'No output.';
            if (action) this.outputs.set(key, { text, stamp: run.updated, at: Date.now() });
        } catch {
            text = 'Failed to load output.';
        }

        // The user may have collapsed this run or switched devices while we waited.
        if (this.open?.device !== device || this.expanded !== key) return;
        const pre = this.drawer.querySelector('.identity-output');
        if (pre) pre.textContent = text;
    }

    // ── actions ────────────────────────────────────────────────────

    async _rerun(key) {
        const { id, name } = this.runs.find(r => r.key === key);
        await SiteSpinner.withLoading(() => this.api.inventory.run(this.open.device, { id, name }));
        this._toast(`${name} queued`);
        await this.refresh();
    }

    async _toggleLock(key) {
        const person = this.items.get(key);
        const lock = !person.locked;
        const devices = person.devices.filter(d => IdentityRollup.isLocked(d.asset) !== lock);

        await SiteSpinner.withLoading(async () => {
            await Promise.all(devices.map(d => this.api.inventory.update(d.key, lock ? 1 : 0)));
            await this._load();
        });
        this._render();
        this._toast(`${person.name} ${lock ? 'locked' : 'unlocked'}`);
    }

    _copyKey() {
        navigator.clipboard.writeText(this._device().asset.token).then(() => this._toast('Dot key copied'));
    }

    async _invite() {
        const person = this.items.get(this.open.key);
        await SiteSpinner.withLoading(() => this.api.inventory.invite(this._device().asset));
        this._toast(`Install invite sent to ${person.name}`);
    }

    async _addDevice() {
        const person = this.items.get(this.open.key);
        const before = new Set(person.devices.map(d => d.key));

        await SiteSpinner.withLoading(() => this.api.inventory.create({ asset: this._device().asset.asset, source: APP.name }));
        await this._load();
        this._render();

        const added = this.items.get(person.key).devices.find(d => !before.has(d.key));
        this._openDrawer(person.key, added.key);
        this._toast(`Device added for ${person.name}`);
    }

    async _deleteDevice() {
        const person = this.items.get(this.open.key);
        const device = this._device();
        await SiteSpinner.withLoading(() => this.api.inventory.delete(device.key));

        person.devices = person.devices.filter(d => d !== device);
        if (person.devices.length) {
            this._openDrawer(person.key);
        } else {
            this.items.delete(person.key);
            this._close();
        }
        this._render();
    }

    async _submitFile(file) {
        await SiteSpinner.withLoading(async () => {
            const id = await this._hashId(file);
            const dot = file.name.lastIndexOf('.');
            const name = dot > 0 ? file.name.slice(0, dot) : file.name;
            const ext = dot > 0 ? file.name.slice(dot) : '';

            this.api.file.root = 'actions';
            await this.api.file.add(new File([file], `${id}${ext}`, { type: file.type }));
            await this.api.inventory.run(this.open.device, { id, name });
        });
        await this.refresh();
    }

    async _hashId(file) {
        const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
        const hash = [...new Uint8Array(digest)].reduce((n, byte) => (n << 8n) | BigInt(byte), 0n);
        return Number(hash % 10n ** 13n);
    }

    _toast(message) {
        this.toast.textContent = message;
        this.toast.classList.add('is-shown');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => this.toast.classList.remove('is-shown'), 2000);
    }

    // ── helpers ────────────────────────────────────────────────────

    _decode(value) {
        return value ? new TextDecoder().decode(Uint8Array.from(value, c => c.charCodeAt(0))).trim() : '';
    }

    _ago(ts) {
        const minutes = Math.round((Date.now() - Workspace.time(ts)) / 60000);
        if (minutes < 1) return 'just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`;
        return `${Math.round(minutes / 1440)}d ago`;
    }

    _clock(ts) {
        return new Date(Workspace.time(ts)).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    }

    // ── events ─────────────────────────────────────────────────────

    listen() {
        this.search.addEventListener('input', () => this._filter());
        this.body.addEventListener('click', (e) => {
            const item = e.target.closest('[data-item]')?.dataset.item;
            if (item && e.target.closest('[data-lock]')) return this._toggleLock(item);
            if (item) this.open?.key === item ? this._close() : this._openDrawer(item);
        });

        const acts = {
            close: () => this._close(),
            invite: () => this._invite(),
            key: () => this._copyKey(),
            'add-device': () => this._addDevice(),
            delete: () => this._deleteDevice(),
        };

        this.drawer.addEventListener('click', (e) => {
            const target = e.target.closest('[data-act], [data-device], [data-expand], [data-rerun]');
            if (!target) return;
            const { act, device, expand, rerun } = target.dataset;

            if (rerun) return this._rerun(rerun);
            if (device) return this._openDrawer(this.open.key, device);
            if (act) return acts[act]();
            if (expand) this._toggleRun(expand, target.closest('.identity-run'));
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.open && this.screen.checkVisibility()) this._close();
        });

        const droppable = () => this.open && this._device().runtime;

        this.drawer.addEventListener('dragover', (e) => {
            if (!droppable()) return;
            e.preventDefault();
            this.drawer.classList.add('is-dropping');
        });
        this.drawer.addEventListener('dragleave', (e) => {
            if (!this.drawer.contains(e.relatedTarget)) this.drawer.classList.remove('is-dropping');
        });
        this.drawer.addEventListener('drop', (e) => {
            e.preventDefault();
            this.drawer.classList.remove('is-dropping');
            const file = e.dataTransfer.files[0];
            if (file && droppable()) this._submitFile(file);
        });
    }
}