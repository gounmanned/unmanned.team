/* The dashboard for one account: header counts, the console (day counts and EKG) and the signal table.
   Other screens open from buttons that workspace.js binds by id (open-*-rollup, open-*-sidebar). */
class TenantScreen {
    static COUNTS = '.setup-chip-count, #identity-count, #day-count, #signals-count';
    static DAY = 24 * 60 * 60 * 1000;

    constructor(state) {
        this.state = state;
        this.api = state.api;
        this.run = 0;
        this.screen = document.getElementById('tenant-screen');
        this.onboarding = new Onboarding();
        this.table = new Table(state, document.getElementById('signal-section'), open => this.alarm(open));
        this.ekg = new Ekg(this.api, () => this.reload(), status => this.health(status));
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
            // Defaults to the last 24 hours
            this.count('#day-count', this.api.audit.estimate().catch(() => null), total => total ?? null),
            // The table's reload is what fills state.signals
            this.count('#signals-count', this.table.reload(), () => this.signals()),
            // chip() writes the count itself; this only clears the shimmer
            this.count('.setup-chip-count', this.api.sources.list(), sources => void SourceSidebar.chip(SourceSidebar.count(sources))),
            this.count('#identity-count', this.inventory, assets => {
                this.onboarding.update(assets);
                return assets && new Set(assets.map(a => a.asset.toLowerCase())).size;
            }),
        ]);
    }

    // Signals raised in the last 24 hours
    signals() {
        const since = Date.now() - TenantScreen.DAY;
        const signals = Object.values(this.state.signals[this.state.account()] ?? {});
        const total = signals.filter(signal => Workspace.time(signal.created) >= since).length;

        document.getElementById('signals-noun').textContent = total === 1 ? 'became a signal' : 'became signals';
        return total;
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

/* The heartbeat: one beat per second that had audit events, taller for more, over the last minute. It plays back one
   minute behind, so each poll's results arrive before they're due. As a beat springs up, the dot beside it pops.
   Also writes the time the line starts at, and the last-minute count: always the events in the beats on the line. */
class Ekg {
    static WINDOW = 60;                     // seconds on the line
    static POLL = 60000;
    static PAD = { t: 8, b: 14, r: 8 };     // r: the dot. b: half the height of the text beside it, in tenant.css
    static LEAD = 11;                       // a new beat lands this far left of the dot's center, clear of it
    static SPRING = 0.4;                    // seconds a beat takes to spring up
    static POP = 0.9;                       // seconds .is-beat stays on: over the CSS animations, under the 1s between beats
    static CLOCK = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

    constructor(api, onMinute, onHealth) {
        this.api = api;
        this.onMinute = onMinute;
        this.onHealth = onHealth;
        this.run = 0;
        this.timer = null;
        this.slots = new Map();   // second: events
        this.size = { right: 0, base: 0 };
        this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;

        this.counter = document.getElementById('events-count');
        this.clock = document.getElementById('ekg-start');
        this.svg = document.getElementById('ekg-svg');
        this.svg.innerHTML = `
            <path class="ekg-trace"/>
            <circle class="ekg-halo" r="7"/>
            <circle class="ekg-head" r="7"/>`;

        this.trace = this.svg.querySelector('.ekg-trace');
        this.dots = this.svg.querySelectorAll('circle');

        new ResizeObserver(() => this.resize()).observe(this.svg);
    }

    get running() {
        return this.timer !== null;
    }

    start() {
        this.stop();
        this.timer = setInterval(() => this.poll(), Ekg.POLL);
        this.poll();
        this.loop();
    }

    stop() {
        this.run++;
        clearInterval(this.timer);
        cancelAnimationFrame(this.frame);
        this.timer = null;
        this.primed = false;   // true once a poll has answered
        this.minute = null;
        this.count = null;
        this.slots.clear();
        this.trace.removeAttribute('d');
        this.clock.textContent = '';
        this.counter.classList.add('is-pending');
    }

    loop = () => {
        this.render();
        this.frame = requestAnimationFrame(this.loop);
    };

    async poll() {
        const run = this.run;
        const end = Math.floor(Date.now() / 1000);
        const start = end - Ekg.WINDOW * 2;
        const iso = second => new Date(second * 1000).toISOString();

        try {
            const logs = await this.api.audit.search('', iso(start), iso(end)) ?? [];
            if (run !== this.run) return;

            const seconds = new Map();
            for (const log of logs) {
                const t = Math.floor(Date.parse(log.timestamp) / 1000);
                seconds.set(t, (seconds.get(t) ?? 0) + 1);
            }

            // Seconds already on the line are kept, so it doesn't rewrite itself
            const cursor = Math.floor((Date.now() - Ekg.POLL) / 1000);
            for (let t = start; t < end; t++) {
                if (t >= cursor || !this.slots.has(t)) this.slots.set(t, seconds.get(t) ?? 0);
            }
            for (const t of this.slots.keys()) {
                if (t < cursor - Ekg.WINDOW) this.slots.delete(t);
            }

            this.primed = true;
            this.counter.classList.remove('is-pending');
            this.render();
            this.onHealth('live');
        } catch (err) {
            if (run !== this.run) return;
            console.error('audit polling failed', err);
            this.onHealth('stale');
        }
    }

    resize() {
        const right = this.svg.clientWidth - Ekg.PAD.r;
        const base = this.svg.clientHeight - Ekg.PAD.b;

        this.size = { right, base };
        this.dots.forEach(dot => {
            dot.setAttribute('cx', right);
            dot.setAttribute('cy', base);
        });
        this.render();
    }

    render() {
        if (!this.primed) return;

        const now = Date.now();
        this.tick(Math.floor(now / 60000));

        const { right, base } = this.size;
        const playback = (now - Ekg.POLL) / 1000;
        const cursor = this.still ? Math.floor(playback) : playback;
        const start = cursor - Ekg.WINDOW;
        const w = (right - Ekg.LEAD) / Ekg.WINDOW;
        const pt = (x, y) => `${x.toFixed(2)},${y.toFixed(2)}`;

        let d = `M${pt(-w, base)}`;
        let count = 0;
        let newest = Infinity;   // seconds since the newest beat

        for (let t = Math.floor(start); t < cursor; t++) {
            const events = this.slots.get(t);
            const age = cursor - (t + .75);   // a beat ends three quarters into its second, and is drawn from then on
            if (!events || age < 0 || age >= Ekg.WINDOW) continue;

            count += events;
            newest = age;

            const x = (t - start) * w;
            const h = (base - Ekg.PAD.t) * Math.max(.3, Math.min(1, events / 3)) * (this.still ? 1 : Ekg.spring(age));
            d += ` L${pt(x + w * .3, base)} L${pt(x + w * .45, base - h)}`
               + ` L${pt(x + w * .6, base + Math.min(h * .4, 5))} L${pt(x + w * .75, base)}`;
        }

        this.trace.setAttribute('d', `${d} L${pt(right, base)}`);
        this.svg.classList.toggle('is-beat', newest < Ekg.POP);

        if (count !== this.count) {
            this.count = count;
            this.counter.textContent = count.toLocaleString();
        }
    }

    // On each new minute, moves the start time (always two whole minutes back) and reports it, except the first
    tick(minute) {
        if (minute === this.minute) return;
        const first = this.minute === null;
        this.minute = minute;
        this.clock.textContent = Ekg.CLOCK.format((minute - 2) * 60000);
        if (!first) this.onMinute();
    }

    // A beat's height at a given age: 0 to 1, overshooting by about a sixth on the way
    static spring(age) {
        const t = Math.min(age / Ekg.SPRING, 1) - 1;
        return 1 + 3.4 * t ** 3 + 2.4 * t ** 2;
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