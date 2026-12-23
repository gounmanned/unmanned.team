/* The dashboard for one account: header counts, the console (EKG) and the signal table.
   Other screens open from buttons that workspace.js binds by id (open-*-rollup, open-*-sidebar). */
class TenantScreen {
    static COUNTS = '.setup-chip-count, #identity-count, #compliance-count, #events-count';

    constructor(state) {
        this.state = state;
        this.api = state.api;
        this.run = 0;
        this.screen = document.getElementById('tenant-screen');
        this.onboarding = new Onboarding();
        this.table = new Table(state, document.getElementById('signal-section'), open => this.alarm(open));
        this.ekg = new Ekg(this.api, () => this.reload(), ok => this.health(ok ? 'live' : 'stale'));
    }

    health(status) {
        document.getElementById('overview').dataset.health = status;
    }

    // tenant.css turns the header and console red
    alarm(on) {
        this.screen.classList.toggle('is-incident', on);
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
        this.health('connecting');
        this.alarm(false);
        document.querySelector('.setup-seg').dataset.state = 'loading';
        document.querySelectorAll(TenantScreen.COUNTS).forEach(el => el.classList.add('is-pending'));
        this.table.reset();
        this.onboarding.reset();
    }

    async reload() {
        if (!this.state.account()) return;
        if (!this.ekg.running) this.ekg.start();

        this.inventory = this.api.inventory.list();

        await Promise.all([
            this.table.reload(),
            // chip() writes the count itself; this only clears the shimmer
            this.count('.setup-chip-count', this.api.sources.list(), sources => void SourceSidebar.chip(SourceSidebar.count(sources))),
            this.count('#identity-count', this.inventory, assets => {
                this.onboarding.update(assets);
                return assets && new Set(assets.map(a => a.asset.toLowerCase())).size;
            }),
            // Must match the compliance sidebar's score rule and rounding
            this.count('#compliance-count', this.api.compliance.get(ComplianceSidebar.FRAMEWORK).catch(() => []), rows => {
                const met = rows.filter(row => ComplianceSidebar.met(row)).length;
                return rows.length ? `${Math.floor(met / rows.length * 100)}%` : '–';
            }),
        ]);
    }

    // A null tally keeps the count pending; undefined leaves its text alone
    async count(selector, request, tally) {
        const run = this.run;
        const result = await request;
        if (run !== this.run) return;

        const value = tally(result);
        const el = document.querySelector(selector);
        el.classList.toggle('is-pending', value === null);
        if (value != null) el.textContent = value.toLocaleString();
    }
}

/* The heartbeat: audit events per second over the last minute, played back one minute behind,
   so each poll's results arrive before they scroll into view. Also writes the events count beside it. */
class Ekg {
    static WINDOW = 60;
    static POLL = 60000;
    static PAD = { t: 8, b: 16, r: 22 };   // r: room for the dot's pulse. b: .ekg-link in tenant.css aligns to it
    static LABEL_INSET = 14;                 // keeps the right-hand minute clear of the dot
    static MINUTE = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

    constructor(api, onMinute, onHealth) {
        this.api = api;
        this.onMinute = onMinute;
        this.onHealth = onHealth;
        this.run = 0;
        this.timer = null;
        this.slots = new Map();
        this.size = { W: 0, base: 0 };
        this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;

        this.counter = document.getElementById('events-count');
        this.noun = document.getElementById('events-noun');
        this.svg = document.getElementById('ekg-svg');
        this.svg.innerHTML = `
            <g class="ekg-axis">
                <text text-anchor="start"/>
                <text text-anchor="end"/>
            </g>
            <path class="ekg-trace"/>
            <circle class="ekg-halo" r="5.5"/>
            <circle class="ekg-head" r="5.5"/>`;

        this.trace = this.svg.querySelector('.ekg-trace');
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
            const logs = await this.api.audit.search('', new Date(start).toISOString(), new Date(end).toISOString()) ?? [];
            if (run !== this.run) return;

            const slots = new Map();
            for (const log of logs) {
                const t = Date.parse(log.timestamp);
                if (!(t >= start && t < end)) continue;
                const second = Math.floor(t / 1000);
                slots.set(second, (slots.get(second) ?? 0) + 1);
            }

            // Once primed, seconds already on screen are kept, so the trace doesn't rewrite itself
            const cursor = Math.floor((Date.now() - Ekg.POLL) / 1000);
            for (let t = start / 1000; t < end / 1000; t++) {
                if (!this.primed || t >= cursor || !this.slots.has(t)) this.slots.set(t, slots.get(t) ?? 0);
            }
            for (const t of this.slots.keys()) {
                if (t < cursor - Ekg.WINDOW - 2) this.slots.delete(t);
            }

            if (!this.primed) {
                this.primed = true;
                this.counter.classList.remove('is-pending');
            }

            this.render();
            this.onHealth(true);
        } catch (err) {
            if (run !== this.run) return;
            console.error('audit polling failed', err);
            this.onHealth(false);
        }
    }

    resize() {
        const W = this.svg.clientWidth;
        const H = this.svg.clientHeight;
        const base = H - Ekg.PAD.b;
        const right = Math.max(0, W - Ekg.PAD.r);

        this.size = { W: right, base };
        this.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);

        this.labels.forEach((label, i) => {
            label.setAttribute('x', i ? right - Ekg.LABEL_INSET : 0);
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
        for (let t = Math.floor(start); t < Math.floor(cursor); t++) count += this.slots.get(t) ?? 0;

        if (count !== this.count) {
            this.count = count;
            this.counter.textContent = count.toLocaleString();
            this.noun.textContent = count === 1 ? 'event' : 'events';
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
            d += ` L${pt(x + w * .3, base)} L${pt(x + w * .45, base - h)}`
               + ` L${pt(x + w * .6, base + Math.min(h * .4, 5))} L${pt(x + w * .75, base)}`;
        }

        this.trace.setAttribute('d', `${d} L${pt(W, base)}`);
    }
}

/* For an account with no identities yet, which sync once an IdP is connected.
   tenant.css hides the table while .onboard is in the page. */
class Onboarding {
    reset() {
        this.section?.remove();
        this.section = null;
    }

    update(assets) {
        if (assets?.length) this.reset();
        if (!assets || assets.length || this.section) return;

        const template = document.getElementById('onboard-template');
        this.section = template.content.firstElementChild.cloneNode(true);
        this.section.querySelectorAll('[data-opens]').forEach(button =>
            button.addEventListener('click', () => document.getElementById(button.dataset.opens).click()));
        template.after(this.section);
    }
}