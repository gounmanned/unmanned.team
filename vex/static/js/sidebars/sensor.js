/* The sensors sidebar: connected sensors, then the ones available to set up. An available one opens its setup form;
   a connected one opens the identities it brought in. An identity is every inventory asset sharing a name, and an
   asset with a runtime is a sensor running on one of that identity's devices.
   Source keys arrive as "/account/vendor/id"; id 0 is SOC-managed. */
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

class SensorSidebar {
    static POLL = 60000;

    static parse(raw) {
        const [, , vendor, id] = raw.split('/');
        return { raw, vendor, id, ref: `${vendor}/${id}`, system: id === '0' };
    }

    static name({ vendor, id }, conns = []) {
        const shared = conns.filter(c => c.vendor === vendor).length > 1;
        return (SOURCE_NAMES[vendor] ?? vendor) + (shared && id !== '0' ? ` · ${id}` : '');
    }

    static logo(vendor, cls) {
        return `<img class="${cls}" src="static/img/source/${vendor}.png" alt="">`;
    }

    static count(sources) {
        return sources.map(SensorSidebar.parse).filter(c => c.vendor in CONNECTABLE && !c.system).length;
    }

    static chip(count) {
        const seg = document.querySelector('#open-sensor-sidebar .setup-seg');
        seg.dataset.state = count ? 'ok' : 'empty';
        seg.querySelector('.setup-chip-count').textContent = count.toLocaleString();
    }

    // asset.source may be a vendor, "vendor/id" or the full key. Only whole segments match
    static feeds(conn, asset) {
        const source = asset.source?.replace(/^\/+|\/+$/g, '');
        return !!source && `${conn.raw}/`.includes(`/${source}/`);
    }

    static plural(count, one, many) {
        return `${count.toLocaleString()} ${count === 1 ? one : many}`;
    }

    constructor(state) {
        this.api = state.api;

        this.sidebar = document.getElementById('sensor-sidebar');
        this.banner = document.getElementById('sensor-banner');
        this.wrap = document.getElementById('sensor-wrap');
        this.toast = document.createElement('div');
        this.toast.className = 'sensor-toast';
        this.toast.setAttribute('role', 'status');
        this.sidebar.append(this.toast);

        this.run = 0;   // bumped on reset, so late replies for the last account are dropped
        this.view = { kind: 'list' };
        this.clear();
        this.listen();

        setInterval(() => this.loaded && !this.connecting && this.visible() && this.reload(), SensorSidebar.POLL);
    }

    // A closed sidebar may be off screen rather than hidden
    visible() {
        return this.wrap.checkVisibility() && this.wrap.getBoundingClientRect().left < innerWidth;
    }

    // ── data ───────────────────────────────────────────────────────

    clear() {
        this.loaded = false;
        this.conns = [];
        this.identities = [];
        this.lastRun = new Map();   // asset key → time of its latest run
        this.invited = new Set();   // asset keys invited since the page loaded
        this.connecting = false;
        this.listTop = 0;
    }

    reset() {
        this.run++;
        this.clear();
        this.show('list');
    }

    async reload() {
        const run = this.run;
        await this.load();
        if (run !== this.run) return;
        this.update();
        await this.loadLastRuns();
    }

    async load() {
        const run = this.run;
        const [sources, assets] = await Promise.all([this.api.sensors.list(), this.api.inventory.list()]);
        if (run !== this.run) return;

        this.conns = sources
            .map(SensorSidebar.parse)
            .filter(c => c.vendor in CONNECTABLE)
            .sort((a, b) => CONNECTABLE[a.vendor].localeCompare(CONNECTABLE[b.vendor]) || a.id.localeCompare(b.id));
        this.identities = [...Map.groupBy(assets ?? [], a => a.asset.toLowerCase())]
            .map(([key, members]) => this.identity(key, members));
        this.loaded = true;
        SensorSidebar.chip(this.conns.filter(c => !c.system).length);
    }

    // Runs are fresher than an asset's own updated time. One request per sensor, so only for the identities on screen
    async loadLastRuns() {
        const { kind, ref } = this.view;
        if (kind !== 'sensor') return;

        const run = this.run;
        const active = this.shown().flatMap(p => p.active);
        await Promise.all(active.map(async asset => {
            const runs = await Promise.resolve(this.api.inventory.get(asset.key)).catch(() => null) ?? [];
            const latest = Math.max(...runs.map(r => Number(Workspace.time(r.created))));
            if (run === this.run && runs.length) this.lastRun.set(asset.key, latest);
        }));
        if (run === this.run && this.view.ref === ref) this.renderIdentities();
    }

    identity(key, members) {
        const active = members.filter(a => a.metadata?.runtime);
        const scores = members.map(a => a.metadata?.score).filter(s => s != null);

        return {
            key,
            name: members[0].asset,
            members,
            active,
            waiting: members.filter(a => !a.metadata?.runtime),
            locked: members.every(a => Number(a.status) === 1),
            score: scores.length ? Math.min(...scores) : null,
        };
    }

    // ── model ──────────────────────────────────────────────────────

    conn() {
        return this.conns.find(c => c.ref === this.view.ref);
    }

    // Every device of an identity counts, whichever one the sensor brought in
    identitiesOf(conn) {
        return this.identities.filter(p => p.members.some(asset => SensorSidebar.feeds(conn, asset)));
    }

    // The open sensor's identities: those without a sensor first, then by name
    shown() {
        const conn = this.conn();
        return conn ? this.identitiesOf(conn).sort((a, b) => !!a.active.length - !!b.active.length || a.name.localeCompare(b.name)) : [];
    }

    person(key) {
        return this.identities.find(p => p.key === key);
    }

    owner(assetKey) {
        return this.identities.find(p => p.members.some(a => a.key === assetKey));
    }

    asset(key) {
        return this.owner(key)?.members.find(a => a.key === key);
    }

    seen(asset) {
        const updated = asset.updated ? Number(Workspace.time(asset.updated)) : 0;
        return Math.max(updated, this.lastRun.get(asset.key) ?? 0);
    }

    // ── render ─────────────────────────────────────────────────────

    // id is the vendor for 'connect' and the ref for 'sensor'
    show(kind, id) {
        if (this.view.kind === 'list') this.listTop = this.wrap.scrollTop;

        this.view = { kind, [kind === 'connect' ? 'vendor' : 'ref']: id };
        this.draft = '';
        this.error = null;
        this.query = '';
        this.opened = null;       // key of the identity showing its sensors
        this.menu = null;         // key of the asset whose menu is open
        this.confirming = null;   // what a second click would delete or disconnect

        this.render();
        this.wrap.scrollTop = kind === 'list' ? this.listTop : 0;
        if (kind === 'connect') this.wrap.querySelector('[data-cred]').focus();
        if (kind === 'sensor') this.loadLastRuns();
    }

    render() {
        const { kind } = this.view;
        this.renderBanner();
        this.wrap.innerHTML = kind === 'connect' ? this.connectView()
            : kind === 'sensor' ? this.sensorView()
            : this.listView();
        if (kind === 'sensor') this.renderIdentities();
    }

    // After new data. Leaves the setup form and the search box alone, since someone may be typing in them
    update() {
        const { kind } = this.view;
        if (kind === 'list') return this.render();
        if (kind !== 'sensor') return;
        if (!this.conn()) return this.show('list');   // disconnected elsewhere
        this.renderBanner();
        this.renderIdentities();
    }

    renderBanner() {
        const { kind, vendor } = this.view;
        if (kind === 'list') {
            this.banner.innerHTML = '<h2>Sensors</h2>';
            return;
        }

        const conn = this.conn();
        const title = kind === 'connect' ? `Set up ${CONNECTABLE[vendor]}` : SensorSidebar.name(conn, this.conns);
        const sure = conn && this.confirming === conn.ref;

        this.banner.innerHTML = `
            ${this.iconBtn('back', '', 'arrow_back', 'All sensors')}
            ${SensorSidebar.logo(vendor ?? conn.vendor, 'sensor-logo')}
            <h2>${Workspace.esc(title)}</h2>
            ${conn && !conn.system ? `
                <button type="button" class="sensor-quiet${sure ? ' is-sure' : ''}" data-act="disconnect" data-key="${Workspace.esc(conn.ref)}">${sure ? 'Disconnect?' : 'Disconnect'}</button>` : ''}`;
    }

    iconBtn(act, key, icon, title, cls = '') {
        const esc = Workspace.esc;
        return `
            <button type="button" class="sensor-icon-btn ${cls}" data-act="${act}" data-key="${esc(key)}" title="${esc(title)}" aria-label="${esc(title)}">
                <span class="material-symbols-outlined" aria-hidden="true">${icon}</span>
            </button>`;
    }

    // ── sensors ────────────────────────────────────────────────────

    listView() {
        if (!this.loaded) return '';

        const connected = new Set(this.conns.filter(c => !c.system).map(c => c.vendor));
        const available = Object.keys(CONNECTABLE)
            .filter(v => !connected.has(v))
            .sort((a, b) => CONNECTABLE[a].localeCompare(CONNECTABLE[b]));

        const connectedRows = this.conns.map(c => this.sensorRow('open', c.ref, c.vendor, SensorSidebar.name(c, this.conns),
            SensorSidebar.plural(this.identitiesOf(c).length, 'identity', 'identities')));
        const availableRows = available.map(v => this.sensorRow('setup', v, v, CONNECTABLE[v]));

        return this.section('Connected', connectedRows) + this.section('Available', availableRows);
    }

    section(title, rows) {
        return rows.length ? `
            <section class="sensor-section">
                <h3>${title}</h3>
                <ul>${rows.join('')}</ul>
            </section>` : '';
    }

    sensorRow(act, key, vendor, name, note = '') {
        return `
            <li>
                <button type="button" class="sensor-row" data-act="${act}" data-key="${Workspace.esc(key)}">
                    ${SensorSidebar.logo(vendor, 'sensor-logo')}
                    <span class="sensor-row-name">${Workspace.esc(name)}</span>
                    <span class="sensor-row-note">${note}</span>
                    <span class="material-symbols-outlined sensor-go" aria-hidden="true">chevron_right</span>
                </button>
            </li>`;
    }

    // ── setup ──────────────────────────────────────────────────────

    connectView() {
        const { vendor } = this.view;
        const disabled = this.connecting ? 'disabled' : '';

        return `
            <div class="sensor-field-head">
                <label for="sensor-cred">Credentials</label>
                <a href="https://unmanned.team/docs/${vendor}" target="_blank" rel="noopener">Setup guide<span class="material-symbols-outlined" aria-hidden="true">arrow_outward</span></a>
            </div>
            <textarea class="sensor-cred" id="sensor-cred" data-cred rows="6" spellcheck="false" aria-describedby="sensor-cred-hint" ${disabled}
                      placeholder="Paste the JSON from the setup guide">${Workspace.esc(this.draft)}</textarea>
            <p class="sensor-hint${this.error ? ' is-error' : ''}" id="sensor-cred-hint">${this.error ?? "You won't be able to view this again after connecting."}</p>
            <button type="button" class="sensor-primary" data-act="submit" ${disabled}>${this.connecting ? 'Connecting…' : 'Connect'}</button>`;
    }

    // ── identities ─────────────────────────────────────────────────

    sensorView() {
        return `
            <label class="sensor-search" hidden>
                <span class="material-symbols-outlined" aria-hidden="true">search</span>
                <input type="text" data-search placeholder="Search identities" aria-label="Search identities" spellcheck="false" autocomplete="off">
            </label>
            <div class="sensor-identities"></div>`;
    }

    renderIdentities() {
        const all = this.shown();
        const query = this.query.trim().toLowerCase();
        // Matches anything in the raw assets, like an email or a device ID
        const people = all.filter(p => !query || JSON.stringify(p.members).toLowerCase().includes(query));

        this.wrap.querySelector('.sensor-search').hidden = !all.length;
        this.wrap.querySelector('.sensor-identities').innerHTML = people.length ? `<ul>${people.map(p => this.identityRow(p)).join('')}</ul>`
            : `<p class="sensor-empty">${all.length ? 'No match.' : 'No identities yet. New ones can take up to an hour to appear.'}</p>`;
    }

    identityRow(person) {
        const { key, name, active, waiting, locked } = person;
        const esc = Workspace.esc;
        const open = this.opened === key && active.length > 0;
        const invited = waiting.some(a => this.invited.has(a.key));

        return `
            <li class="sensor-identity${open ? ' is-open' : ''}">
                <div class="sensor-identity-head">
                    <div class="sensor-identity-text">
                        ${active.length
                            ? `<button type="button" class="sensor-identity-name" data-act="toggle" data-key="${esc(key)}" aria-expanded="${open}"><span>${esc(name)}</span></button>`
                            : `<div class="sensor-identity-name"><span>${esc(name)}</span></div>`}
                        <p>${locked ? '<b>Locked</b> · ' : ''}${this.status(person, invited)}</p>
                    </div>
                    ${active.length || invited ? '' : `<button type="button" class="sensor-invite" data-act="invite" data-key="${esc(waiting[0].key)}" aria-label="Invite ${esc(name)}">Invite</button>`}
                    ${this.iconBtn('lock', key, locked ? 'lock' : 'lock_open', `${locked ? 'Unlock' : 'Lock'} ${name}`, locked ? 'is-locked' : '')}
                    <span class="material-symbols-outlined sensor-go" aria-hidden="true">${active.length ? (open ? 'expand_less' : 'expand_more') : ''}</span>
                </div>
                ${open ? this.devices(person) : ''}
            </li>`;
    }

    status({ active, score }, invited) {
        if (!active.length) return invited ? 'Invite sent' : 'No sensor';
        return [
            SensorSidebar.plural(active.length, 'sensor', 'sensors'),
            this.checkedIn(Math.max(...active.map(a => this.seen(a)))),
            score == null ? '' : `Score ${Workspace.esc(score)}%`,
        ].filter(Boolean).join(' · ');
    }

    devices({ key, active, waiting }) {
        return `
            <div class="sensor-devices">
                <ul>${[...active, ...waiting].map(asset => this.device(asset)).join('')}</ul>
                <button type="button" class="sensor-another" data-act="another" data-key="${Workspace.esc(key)}">
                    <span class="material-symbols-outlined" aria-hidden="true">add</span>Invite another sensor
                </button>
            </div>`;
    }

    device(asset) {
        const esc = Workspace.esc;
        const runtime = asset.metadata?.runtime;
        const id = asset.key.slice(asset.key.lastIndexOf(':') + 1);
        const invited = this.invited.has(asset.key);

        return `
            <li class="sensor-device">
                <span class="sensor-device-name">${esc(runtime || 'New sensor')}</span>
                <code title="${esc(asset.key)}">${esc(id)}</code>
                <span class="sensor-device-note">${runtime ? this.checkedIn(this.seen(asset)) : invited ? 'Invite sent' : 'Not installed'}</span>
                ${runtime || invited ? '' : `<button type="button" class="sensor-invite" data-act="invite" data-key="${esc(asset.key)}">Invite</button>`}
                ${this.iconBtn('menu', asset.key, 'more_horiz', `Options for ${id}`)}
                ${this.menu === asset.key ? this.menuView(asset) : ''}
            </li>`;
    }

    // Deleting an identity's only asset removes the identity as well, so the second click says so
    menuView(asset) {
        const only = this.owner(asset.key).members.length === 1;
        const sure = this.confirming === asset.key;
        const item = (act, label, cls = '') => `<button type="button" class="${cls}" data-act="${act}" data-key="${Workspace.esc(asset.key)}">${label}</button>`;

        return `
            <div class="sensor-menu">
                ${item('copy', 'Copy key')}
                ${item('delete', sure ? (only ? 'Delete sensor and identity?' : 'Delete for good?') : 'Delete sensor', 'is-danger')}
            </div>`;
    }

    checkedIn(time) {
        if (!time) return '';
        const minutes = Math.round((Date.now() - time) / 60000);
        const ago = minutes < 1 ? 'just now'
            : minutes < 60 ? `${minutes}m ago`
            : minutes < 1440 ? `${Math.round(minutes / 60)}h ago`
            : `${Math.round(minutes / 1440)}d ago`;
        return `Checked in ${ago}`;
    }

    // ── sensor actions ─────────────────────────────────────────────

    submit() {
        if (this.connecting) return;
        if (!this.draft.trim()) {
            this.error = 'Paste your credentials first.';
            return this.render();
        }
        this.connect(this.view.vendor, this.draft.trim());
    }

    async connect(vendor, value) {
        const run = this.run;
        const before = new Set(this.conns.map(c => c.ref));
        this.connecting = true;
        this.error = null;
        this.render();

        try {
            await this.api.sensors.connect(vendor, value);
        } catch {
            if (run !== this.run) return;
            this.connecting = false;
            this.error = "Those credentials weren't accepted. If they're JSON, check that every quote is a straight double quote.";
            return this.render();
        }

        await this.load().catch(err => console.error('sensor reload failed', err));
        if (run !== this.run) return;
        this.connecting = false;

        const added = this.conns.find(c => c.vendor === vendor && !before.has(c.ref));
        added ? this.show('sensor', added.ref) : this.show('list');
        this.notify(`${CONNECTABLE[vendor]} connected`);
        document.dispatchEvent(new CustomEvent('page:reset'));
    }

    async disconnect(ref) {
        const name = SensorSidebar.name(this.conn(), this.conns);
        if (!await this.work(() => this.api.sensors.disconnect(ref))) return;

        this.conns = this.conns.filter(c => c.ref !== ref);
        SensorSidebar.chip(this.conns.filter(c => !c.system).length);
        this.show('list');
        this.notify(`${name} disconnected`);
    }

    // ── identity actions ───────────────────────────────────────────

    async toggleLock(key) {
        const { name, locked, members } = this.person(key);
        const status = locked ? 0 : 1;
        const changing = members.filter(a => (Number(a.status) === 1) === locked);

        const ok = await this.work(() => Promise.all(changing.map(a => this.api.inventory.update(a.key, status))), true);
        if (ok) this.notify(`${name} ${locked ? 'unlocked' : 'locked'}`);
    }

    async invite(assetKey) {
        const { name } = this.owner(assetKey);
        const ok = await this.work(async () => {
            await this.api.inventory.invite(this.asset(assetKey));
            this.invited.add(assetKey);
        });
        if (ok) this.notify(`Invite sent to ${name}`);
    }

    // The new asset is found by reloading, then invited like any other
    async inviteAnother(key) {
        const { name, members } = this.person(key);
        const before = new Set(members.map(a => a.key));

        const ok = await this.work(async () => {
            await this.api.inventory.create({ asset: name, source: APP.name });
            await this.load();
            const added = this.person(key).members.find(a => !before.has(a.key));
            await this.api.inventory.invite(added);
            this.invited.add(added.key);
        });
        if (ok) this.notify(`Invite sent to ${name}`);
    }

    async deleteDevice(assetKey) {
        if (await this.work(() => this.api.inventory.delete(assetKey), true)) this.notify('Sensor deleted');
    }

    async copyKey(assetKey) {
        try {
            await navigator.clipboard.writeText(this.asset(assetKey).token);
            this.notify('Key copied');
        } catch {
            this.notify("The key couldn't be copied");
        }
    }

    // Runs a task behind the spinner, then redraws. Resolves to whether it worked
    async work(task, reload = false) {
        const run = this.run;
        let ok = false;
        try {
            await SiteSpinner.withLoading(async () => {
                await task();
                ok = true;
                if (reload) await this.load();
            });
        } catch (err) {
            console.error('sensor action failed', err);
        }
        if (run !== this.run) return false;

        this.update();
        if (!ok) this.notify("That didn't work. Try again.");
        return ok;
    }

    notify(message) {
        this.toast.textContent = message;
        this.toast.classList.add('is-shown');
        clearTimeout(this.toastTimer);
        this.toastTimer = setTimeout(() => this.toast.classList.remove('is-shown'), 2000);
    }

    // ── events ─────────────────────────────────────────────────────

    // The first click asks, the second one acts
    confirm(key, confirming, action) {
        if (confirming === key) return action();
        this.confirming = key;
        this.update();
    }

    listen() {
        const acts = {
            open: ref => this.show('sensor', ref),
            setup: vendor => this.show('connect', vendor),
            back: () => !this.connecting && this.show('list'),
            submit: () => this.submit(),
            disconnect: (ref, was) => this.confirm(ref, was.confirming, () => this.disconnect(ref)),
            toggle: key => { this.opened = this.opened === key ? null : key; this.renderIdentities(); },
            lock: key => this.toggleLock(key),
            invite: key => this.invite(key),
            another: key => this.inviteAnother(key),
            menu: (key, was) => { this.menu = was.menu === key ? null : key; this.renderIdentities(); },
            copy: key => this.copyKey(key),
            delete: (key, was) => {
                if (was.confirming !== key) this.menu = key;   // stays open for the second click
                this.confirm(key, was.confirming, () => this.deleteDevice(key));
            },
        };

        // Any click closes an open menu and drops a pending confirmation
        this.sidebar.addEventListener('click', (e) => {
            const { act, key } = e.target.closest('[data-act]')?.dataset ?? {};
            const was = { menu: this.menu, confirming: this.confirming };
            this.menu = null;
            this.confirming = null;
            if (was.menu || was.confirming) this.update();
            if (!act) return;

            acts[act](key, was);
            // A redraw replaces the button, so hand keyboard focus to its successor
            if (document.activeElement === document.body) {
                this.sidebar.querySelector(`[data-act="${act}"][data-key="${CSS.escape(key ?? '')}"]`)?.focus();
            }
        });

        this.wrap.addEventListener('input', (e) => {
            if (e.target.matches('[data-cred]')) this.draft = e.target.value;
            if (e.target.matches('[data-search]')) {
                this.query = e.target.value;
                this.renderIdentities();
            }
        });

        this.wrap.addEventListener('keydown', (e) => {
            if (e.target.matches('[data-cred]') && e.key === 'Enter') {
                e.preventDefault();
                this.submit();
            }
        });
    }
}