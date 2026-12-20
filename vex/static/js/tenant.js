class TenantScreen {
    static COUNTS = '#kpi-autoclosed, .setup-chip-count, #identity-count, #events-count';

    constructor(state) {
        this.state = state;
        this.api = state.api;
        this.run = 0;
        this.screen = document.getElementById('tenant-screen');
        this.onboarding = new Onboarding();
        this.offense = new Offense(this.api);
        this.ekg = new Ekg(this.api, () => this.reload());
        this.table = new Table(state, document.getElementById('signal-section'), autoclosed => this.fill('#kpi-autoclosed', autoclosed));
        this.listen();
    }

    get loading() {
        return !!document.querySelector('.header-stats .is-pending, #tenant-screen .is-pending');
    }

    async refresh() {
        const account = this.state.account();
        this.reset();
        this.screen.classList.toggle('is-settling', !!account);
        if (!account) return;

        const run = this.run;
        const loaded = this.reload();

        await SiteSpinner.withLoading(() => Promise.allSettled([this.inventory]));
        if (run === this.run) this.screen.classList.remove('is-settling');

        await loaded;
    }

    reset() {
        this.run++;
        this.api.reset();
        this.ekg.stop();
        document.querySelector('.setup-seg').dataset.state = 'loading';
        document.querySelectorAll(TenantScreen.COUNTS).forEach(el => el.classList.add('is-pending'));
        this.table.reset();
        this.onboarding.reset();
        this.offense.reset();
    }

    async reload() {
        if (!this.state.account()) return;
        if (!this.ekg.running) this.ekg.start();

        this.inventory = this.api.inventory.list();

        await Promise.all([
            this.table.reload(),
            this.offense.load(),
            this.count('.setup-chip-count', this.api.sources.list(), sources => void SourceSidebar.chip(SourceSidebar.count(sources))),
            this.count('#identity-count', this.inventory, assets => {
                this.onboarding.update(assets);
                return assets && new Set(assets.map(a => a.asset.toLowerCase())).size;
            }),
        ]);
    }

    async count(selector, request, tally) {
        const run = this.run;
        const result = await request;
        if (run === this.run) this.fill(selector, tally(result)?.toLocaleString());
    }

    fill(selector, text) {
        const el = document.querySelector(selector);
        el.classList.toggle('is-pending', text === null);
        if (text != null) el.textContent = text;
    }

    listen() {
        const now = new Date();
        const period = document.getElementById('period');
        period.children[0].textContent = now.toLocaleString(undefined, { month: 'long' });
        period.children[1].textContent = now.getFullYear();

        period.addEventListener('click', (e) => {
            const button = e.target.closest('button');
            if (!button) return;

            [...period.children].forEach(b => b.setAttribute('aria-pressed', b === button));
            this.table.setPeriod(button.dataset.period);
        });
    }
}

class Offense {
    static SETTING = 'E7';
    static NAME = 'Continuous offensive testing';

    constructor(api) {
        this.api = api;
        this.run = 0;
        this.header = document.getElementById('open-testing-rollup');
        this.bar = document.getElementById('aof-bar');
        this.text = document.getElementById('aof-text');
        this.action = document.getElementById('aof-action');

        this.action.addEventListener('click', () => this.flip());
        this.reset();
    }

    reset() {
        this.run++;
        this.enabled = null;
        this.saving = null;
        this.draw();
    }

    // The API only lists settings that are off. Everything else is on.
    async load() {
        const run = ++this.run;
        let enabled = null;

        try {
            const off = await this.api.settings.list() ?? [];
            enabled = !off.some(s => s.name === Offense.SETTING);
        } catch (err) {
            console.error('offensive testing status failed', err);
        }

        if (run !== this.run) return;
        this.enabled = enabled;
        this.draw();
    }

    async flip() {
        if (this.saving) return;

        const { settings } = this.api;
        const enabled = !this.enabled;
        let failed = false;
        this.saving = enabled ? 'on' : 'off';
        this.draw();

        try {
            await (enabled ? settings.enable(Offense.SETTING) : settings.disable(Offense.SETTING));
        } catch (err) {
            console.error('offensive testing update failed', err);
            failed = !!this.saving;
        }

        await this.load();
        this.saving = null;
        this.draw(failed);
    }

    draw(failed = false) {
        const { NAME } = Offense;
        const { enabled } = this;
        const known = enabled !== null;
        const state = known ? (enabled ? 'on' : 'off') : 'unknown';

        let text = `${NAME} is ${state}`;
        if (!known) text = `${NAME} status is unavailable`;
        else if (this.saving) text = `Turning ${this.saving}…`;
        else if (failed) text = `That didn’t save. ${NAME} is still ${state}`;

        this.header.dataset.state = this.bar.dataset.state = state;
        this.header.title = text;
        if (this.text.textContent !== text) this.text.textContent = text;
        this.action.textContent = enabled ? 'Turn off' : 'Turn on';
        this.action.hidden = !known;
        this.action.setAttribute('aria-disabled', !!this.saving);
    }
}

class Ekg {
    static WINDOW = 60;
    static POLL = 60000;
    static PAD = { t: 8, b: 16 };
    static MINUTE = new Intl.DateTimeFormat(undefined, {
        hour: 'numeric',
        minute: '2-digit',
    });

    constructor(api, onMinute) {
        this.api = api;
        this.onMinute = onMinute;
        this.run = 0;
        this.timer = null;
        this.slots = new Map();
        this.size = { W: 0, base: 0 };
        this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;

        this.counter = document.getElementById('events-count');
        this.svg = document.getElementById('ekg-svg');
        this.svg.innerHTML = `
            <defs>
                <linearGradient id="ekg-gradient" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stop-color="var(--brand)" stop-opacity=".2"/>
                    <stop offset="35%" stop-color="var(--brand)" stop-opacity=".7"/>
                    <stop offset="100%" stop-color="var(--brand)"/>
                </linearGradient>
            </defs>
            <g class="ekg-axis">
                <text text-anchor="start"/>
                <text text-anchor="end"/>
            </g>
            <path class="ekg-trace"/>
            <circle class="ekg-halo" r="4.5"/>
            <circle class="ekg-head" r="4.5"/>
        `;

        this.trace = this.svg.querySelector('.ekg-trace');
        this.gradient = this.svg.querySelector('#ekg-gradient');
        this.labels = this.svg.querySelectorAll('.ekg-axis text');
        this.dots = this.svg.querySelectorAll('circle');

        new ResizeObserver(() => this.resize()).observe(this.svg);
    }

    start() {
        this.stop();
        this.primed = false;
        this.minute = null;
        this.count = null;
        this.slots.clear();

        this.trace.removeAttribute('d');
        this.counter.classList.add('is-pending');

        this.timer = setInterval(() => this.poll(), Ekg.POLL);
        this.poll();
        this.loop();
    }

    stop() {
        this.run++;
        clearInterval(this.timer);
        cancelAnimationFrame(this.frame);
        this.timer = null;
    }

    get running() {
        return this.timer !== null;
    }

    loop = () => {
        if (!this.running) return;

        this.render();
        this.frame = requestAnimationFrame(this.loop);
    };

    async poll() {
        const run = this.run;
        const end = Math.floor(Date.now() / 1000) * 1000;
        const start = end - Ekg.POLL * 2;

        try {
            const logs = await this.api.audit.search(
                '',
                new Date(start).toISOString(),
                new Date(end).toISOString(),
            ) ?? [];

            if (run !== this.run) return;

            const slots = new Map();

            for (const log of logs) {
                const t = Date.parse(log.timestamp);
                if (!Number.isFinite(t) || t < start || t >= end) continue;

                const second = Math.floor(t / 1000);
                slots.set(second, (slots.get(second) ?? 0) + 1);
            }

            const cursor = Math.floor((Date.now() - Ekg.POLL) / 1000);

            for (let t = start / 1000; t < end / 1000; t++) {
                if (!this.primed || t >= cursor || !this.slots.has(t)) {
                    this.slots.set(t, slots.get(t) ?? 0);
                }
            }

            for (const t of this.slots.keys()) {
                if (t < cursor - Ekg.WINDOW - 2) {
                    this.slots.delete(t);
                }
            }

            if (!this.primed) {
                this.primed = true;
                this.counter.classList.remove('is-pending');
            }

            this.render();
        } catch (err) {
            if (run === this.run) {
                console.error('audit polling failed', err);
            }
        }
    }

    resize() {
        const W = this.svg.clientWidth;
        const H = this.svg.clientHeight;
        const base = H - Ekg.PAD.b;
        const right = Math.max(0, W - 14);

        this.size = { W: right, base };
        this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

        this.gradient.setAttribute('x1', 0);
        this.gradient.setAttribute('x2', right);

        this.labels.forEach((label, i) => {
            label.setAttribute('x', i ? right : 0);
            label.setAttribute('y', H - 3);
        });

        this.dots.forEach(dot => {
            dot.setAttribute('cx', right);
            dot.setAttribute('cy', base);
        });

        this.render();
    }

    render(now = Date.now()) {
        if (!this.primed) return;

        const { WINDOW, POLL, PAD, MINUTE } = Ekg;
        const { W, base } = this.size;

        const playback = (now - POLL) / 1000;
        const cursor = this.still ? Math.floor(playback) : playback;
        const start = cursor - WINDOW;
        const minute = Math.floor(now / POLL) * POLL;

        if (minute !== this.minute) {
            const previous = this.minute;
            this.minute = minute;

            this.labels[0].textContent = MINUTE.format(minute - POLL);
            this.labels[1].textContent = MINUTE.format(minute);

            if (previous !== null) this.onMinute();
        }

        let count = 0;

        for (let t = Math.floor(start); t < Math.floor(cursor); t++) {
            count += this.slots.get(t) ?? 0;
        }

        if (count !== this.count) {
            this.count = count;
            this.counter.textContent = count.toLocaleString();
        }

        if (!W) return;

        const w = W / WINDOW;
        const amp = Math.max(0, base - PAD.t);
        const pt = (x, y) => `${x.toFixed(2)},${y.toFixed(2)}`;

        let d = `M${pt(-w * 2, base)}`;

        for (let t = Math.floor(start) - 1; t <= Math.floor(cursor); t++) {
            const c = this.slots.get(t) ?? 0;
            if (!c || t + .75 > cursor) continue;

            const x = (t - start) * w;
            const h = amp * Math.max(.3, Math.min(1, c / 3));

            d += ` L${pt(x + w * .3, base)}`
                + ` L${pt(x + w * .45, base - h)}`
                + ` L${pt(x + w * .6, base + Math.min(h * .4, 5))}`
                + ` L${pt(x + w * .75, base)}`;
        }

        this.trace.setAttribute('d', `${d} L${pt(W, base)}`);
    }
}

class Onboarding {
    static LOCKED = '#tenant-screen > :not(.onboard), site-header > :not([slot])';

    reset() {
        this.section?.remove();
        this.section = null;
        this.lock(false);
    }

    update(assets) {
        if (!assets) return;

        if (assets.length) return this.reset();

        this.show();
        this.lock(true);
    }

    show() {
        if (this.section) return;

        const template = document.getElementById('onboard-template');
        this.section = template.content.firstElementChild.cloneNode(true);

        this.section.querySelector('.onboard-connect').addEventListener('click', () => document.getElementById('open-source-sidebar').click());
        template.after(this.section);
    }

    lock(locked) {
        document.querySelectorAll(Onboarding.LOCKED).forEach(el => el.inert = locked);
    }
}