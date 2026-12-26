/* The sensors sidebar: connected applications, and the people they found. The sentence at the top describes the picked
   row and holds its actions. With nothing picked, it's the next person without a sensor. */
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

    constructor(state) {
        this.api = state.api;
        this.sidebar = document.getElementById('sensor-sidebar');
        this.focus = document.getElementById('sensor-focus');
        this.list = document.getElementById('sensor-list');
        this.search = document.getElementById('sensor-search');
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
        this.seen = new Map();      // asset key -> its latest run
        this.invited = new Set();   // keys of people, as is skipped
        this.skipped = new Set();
        this.search.value = '';
        this.list.scrollTop = 0;
        this.pick(null);
    }

    async reload() {
        const { run } = this;
        await this.load();
        if (run !== this.run) return;
        this.update();
        this.loadSeen();   // one request per sensor, so nothing waits on it
    }

    async load() {
        const { run } = this;
        const [sources, assets] = await Promise.all([this.api.sensors.list(), this.api.inventory.list()]);
        if (run !== this.run) return;

        this.people = [...Map.groupBy(assets ?? [], a => a.asset.toLowerCase())]
            .map(([key, assets]) => ({
                key,
                name: assets[0].asset,
                assets,
                sensors: assets.filter(a => a.metadata?.runtime),
                locked: assets.every(a => Number(a.status) === 1),
            }))
            .sort((a, b) => !!a.sensors.length - !!b.sensors.length || a.name.localeCompare(b.name));
        this.apps = this.parse(sources);
        this.loaded = true;
    }

    // Sources arrive as "/account/vendor/id"; id 0 is managed by the SOC
    parse(sources) {
        const { APPS } = SensorSidebar;
        const apps = sources
            .map(source => ({ source, vendor: source.split('/')[2], id: source.split('/')[3] }))
            .filter(({ vendor }) => vendor in APPS);

        return apps
            .map(({ source, vendor, id }) => ({
                key: `${vendor}/${id}`,
                vendor,
                name: APPS[vendor] + (id !== '0' && apps.filter(a => a.vendor === vendor).length > 1 ? ` · ${id}` : ''),
                managed: id === '0',
                found: this.people.filter(p => p.assets.some(a => a.source && `${source}/`.includes(`/${a.source.replace(/^\/|\/$/g, '')}/`))).length,
            }))
            .sort((a, b) => a.name.localeCompare(b.name));
    }

    // Runs are fresher than an asset's own updated time
    async loadSeen() {
        const { run } = this;
        await Promise.allSettled(this.people.flatMap(p => p.sensors).map(async ({ key }) => {
            const runs = await this.api.inventory.get(key) ?? [];
            if (run === this.run && runs.length) this.seen.set(key, Math.max(...runs.map(r => Workspace.time(r.created))));
        }));
        if (run === this.run) this.update();
    }

    lastSeen(asset) {
        return Math.max(Workspace.time(asset.updated) || 0, this.seen.get(asset.key) ?? 0);
    }

    // How secure the sensors are, averaged
    score(sensors) {
        const scores = sensors.map(a => a.metadata.score).filter(s => s != null).map(Number);
        return scores.length ? `${Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)}%` : '';
    }

    // ── picking ────────────────────────────────────────────────────

    get empty() {
        return !this.apps.length && !this.people.length;
    }

    // Whether the list shows the applications left to connect
    get adding() {
        return this.browsing || this.empty;
    }

    // A pick is "app:<key>", "person:<key>" or "new:<vendor>"
    get current() {
        if (this.picked || this.adding) return this.picked;
        const next = this.people.find(p => !p.sensors.length && !this.invited.has(p.key) && !this.skipped.has(p.key));
        return next ? `person:${next.key}` : null;
    }

    resolve(pick) {
        const [, kind, key] = /^(\w+):(.*)$/s.exec(pick ?? '') ?? [];
        const item = kind === 'app' ? this.apps.find(a => a.key === key)
            : kind === 'person' ? this.people.find(p => p.key === key)
            : kind === 'new' ? { vendor: key, name: SensorSidebar.APPS[key] }
            : null;
        return { kind, item };
    }

    pick(pick, adding = false) {
        this.picked = pick;
        this.browsing = adding;
        this.draft = '';
        this.error = '';
        this.sure = false;
        this.render();
        this.list.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest' });
        this.focus.querySelector('textarea')?.focus();
    }

    // ── render ─────────────────────────────────────────────────────

    render() {
        this.renderFocus();
        this.renderList();
    }

    // After new data. Leaves the credentials form alone, since someone may be typing in it
    update() {
        if (this.picked && !this.resolve(this.picked).item) this.picked = null;
        if (!this.focus.querySelector('textarea')) this.renderFocus();
        this.renderList();
    }

    renderFocus() {
        const { line, sub = '', body = '', actions = [] } = this.loaded ? this.describe() : { line: '' };
        this.focus.innerHTML = `
            <h2>${line}</h2>
            ${sub && `<p>${sub}</p>`}
            ${body}
            <div class="sensor-actions">${actions.map(([act, label, cls = '']) =>
                `<button type="button" class="${cls}" data-act="${act}" ${this.busy ? 'disabled' : ''}>${label}</button>`).join('')}</div>`;
    }

    describe() {
        const { kind, item } = this.resolve(this.current);
        const name = Workspace.esc(item?.name);

        if (kind === 'person') {
            const lock = ['lock', item.locked ? 'Unlock' : 'Lock'];
            if (item.sensors.length) return {
                line: `${name} has ${this.plural(item.sensors.length, 'sensor')}.`,
                body: this.sensors(item),
                actions: [['invite', 'Invite another'], lock],
            };
            return this.invited.has(item.key)
                ? { line: `${name} has been invited.`, actions: [['invite', 'Invite again'], lock] }
                : { line: `${name} doesn't have a sensor.`, actions: [['invite', 'Invite', 'is-primary'], ['skip', 'Skip'], lock] };
        }

        if (kind === 'app') return {
            line: `${name} is connected.`,
            sub: item.found ? `It found ${this.plural(item.found, 'person', 'people')}.` : 'No people yet. New ones can take up to an hour to appear.',
            actions: item.managed ? [] : [['disconnect', this.sure ? 'Disconnect for good?' : 'Disconnect', this.sure ? 'is-danger' : '']],
        };

        if (kind === 'new') return {
            line: `Connect ${name}`,
            body: `
                <textarea rows="4" spellcheck="false" aria-label="Credentials" placeholder="Paste the JSON from the setup guide" ${this.busy ? 'disabled' : ''}>${Workspace.esc(this.draft)}</textarea>
                <p class="${this.error && 'is-error'}">${this.error || `See the <a href="https://unmanned.team/docs/${item.vendor}" target="_blank" rel="noopener">setup guide</a>. You won't be able to view this again.`}</p>`,
            actions: [['connect', this.busy ? 'Connecting…' : 'Connect', 'is-primary'], ['add', 'Cancel']],
        };

        if (!this.adding) return { line: 'No one left to invite.' };
        return this.empty
            ? { line: 'What do you want to connect first?', sub: 'Start with where your people sign in.' }
            : { line: 'What do you want to connect?', actions: [['cancel', 'Cancel']] };
    }

    sensors(person) {
        const esc = Workspace.esc;
        return `<ul>${person.sensors.map(asset => `
            <li>
                ${esc(asset.metadata.runtime)}
                <code>${esc(asset.key.split(':').pop())}</code>
                <span class="sensor-note">Checked in ${this.ago(this.lastSeen(asset))}</span>
                <b>${this.score([asset])}</b>
            </li>`).join('')}</ul>`;
    }

    renderList() {
        const { APPS } = SensorSidebar;
        const taken = new Set(this.apps.filter(a => !a.managed).map(a => a.vendor));
        const available = Object.keys(APPS).filter(v => !taken.has(v)).sort((a, b) => APPS[a].localeCompare(APPS[b]));

        const groups = !this.loaded ? []
            : this.adding ? [['Available', available.map(vendor => ({ pick: `new:${vendor}`, name: APPS[vendor], mark: this.logo(vendor) }))]]
            : [
                ['Applications', this.apps.map(a => ({ pick: `app:${a.key}`, name: a.name, mark: this.logo(a.vendor), note: this.plural(a.found, 'person', 'people') })), true],
                ['People', this.people.map(p => ({ pick: `person:${p.key}`, name: p.name, ...this.status(p) }))],
            ];

        const query = this.search.value.trim().toLowerCase();
        const html = groups.map(([title, rows, addable]) => {
            const shown = rows.filter(r => r.name.toLowerCase().includes(query));
            if (!shown.length && (query || !addable)) return '';
            return `
                <section>
                    <h3>${title}</h3>
                    ${shown.map(row => this.row(row)).join('')}
                    ${addable && !query ? '<button type="button" class="sensor-add" data-act="add">Connect another</button>' : ''}
                </section>`;
        }).join('');

        this.list.innerHTML = html || (query ? '<p>No match.</p>' : '');
    }

    row({ pick, name, mark, note = '' }) {
        const esc = Workspace.esc;
        return `
            <button type="button" class="sensor-row" data-pick="${esc(pick)}" aria-pressed="${pick === this.current}">
                <span class="sensor-mark">${mark}</span>
                <span class="sensor-name">${esc(name)}</span>
                <span class="sensor-note">${note}</span>
            </button>`;
    }

    status(person) {
        const lock = person.locked ? 'Locked · ' : '';
        if (!person.sensors.length) return { mark: '<i class="is-red"></i>', note: lock + (this.invited.has(person.key) ? 'Invited' : 'No sensor') };

        const seen = Math.max(...person.sensors.map(a => this.lastSeen(a)));
        return {
            mark: `<i class="${Date.now() - seen < SensorSidebar.LIVE ? 'is-green' : 'is-yellow'}"></i>`,
            note: lock + [this.plural(person.sensors.length, 'sensor'), this.ago(seen), this.score(person.sensors)].filter(Boolean).join(' · '),
        };
    }

    logo(vendor) {
        return `<img src="static/img/source/${vendor}.png" alt="">`;
    }

    plural(count, one, many = `${one}s`) {
        return `${count.toLocaleString()} ${count === 1 ? one : many}`;
    }

    ago(time) {
        const minutes = Math.round((Date.now() - time) / 60000);
        if (minutes < 1) return 'just now';
        if (minutes < 60) return `${minutes}m ago`;
        if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`;
        return `${Math.round(minutes / 1440)}d ago`;
    }

    // ── actions ────────────────────────────────────────────────────

    async invite(person) {
        const ok = await this.work(async () => {
            await this.api.inventory.invite(person.assets.find(a => !a.metadata?.runtime) ?? await this.addAsset(person));
            this.invited.add(person.key);
        });
        if (!ok) return;
        this.notify(`Invite sent to ${person.name}`);
        if (!person.sensors.length) this.pick(null);
    }

    // Another device for someone whose assets all have a sensor. The new asset is found by reloading
    async addAsset({ key, name, assets }) {
        await this.api.inventory.create({ asset: name, source: APP.name });
        await this.load();
        return this.people.find(p => p.key === key).assets.find(a => !assets.some(old => old.key === a.key));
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
        this.error = value ? '' : 'Paste your credentials first.';
        this.busy = !!value;
        this.renderFocus();
        if (!value) return;

        try {
            await this.api.sensors.connect(vendor, value);
        } catch {
            this.error = "Those credentials weren't accepted. If they're JSON, check that every quote is a straight double quote.";
        }
        this.busy = false;
        if (run !== this.run) return;
        if (this.error) return this.renderFocus();

        await this.load();
        if (run !== this.run) return;
        const added = this.apps.find(a => !before.includes(a.key));
        this.pick(added ? `app:${added.key}` : null);
        this.notify(`${name} connected`);
        document.dispatchEvent(new CustomEvent('page:reload'));
    }

    async disconnect({ key, name }) {
        if (!this.sure) {
            this.sure = true;
            return this.renderFocus();
        }
        const ok = await this.work(async () => {
            await this.api.sensors.disconnect(key);
            await this.load();
        });
        if (!ok) return;
        this.pick(null);
        this.notify(`${name} disconnected`);
        document.dispatchEvent(new CustomEvent('page:reload'));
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
        if (!ok) this.notify("That didn't work. Try again.");
        this.update();
        return ok;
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
            invite: person => this.invite(person),
            lock: person => this.lock(person),
            disconnect: app => this.disconnect(app),
            connect: app => this.connect(app),
            add: () => this.pick(null, true),
            cancel: () => this.pick(null),
            skip: person => {
                this.skipped.add(person.key);
                this.pick(null);
            },
        };

        this.sidebar.addEventListener('click', ({ target }) => {
            if (this.busy) return;
            const { pick, act } = target.closest('[data-pick], [data-act]')?.dataset ?? {};
            if (act) return acts[act](this.resolve(this.current).item);
            if (!pick) return;

            this.pick(pick, pick.startsWith('new:'));
            if (document.activeElement === document.body) this.list.querySelector('[aria-pressed="true"]').focus();
        });

        this.search.addEventListener('input', () => this.renderList());
        this.focus.addEventListener('input', ({ target }) => this.draft = target.value);
        this.focus.addEventListener('keydown', (e) => {
            if (e.key !== 'Enter' || !e.target.matches('textarea')) return;
            e.preventDefault();
            this.connect(this.resolve(this.current).item);
        });
    }
}