/* The account dashboard: header counts, the black console (job clocks + EKG) and the signal table.
   Secondary screens open from buttons workspace.js binds by id (open-*-rollup, open-*-sidebar). */
class TenantScreen {
    static COUNTS = '.setup-chip-count, #identity-count, #compliance-count, #events-count';

    constructor(state) {
        this.state = state;
        this.api = state.api;
        this.run = 0;
        this.screen = document.getElementById('tenant-screen');
        this.onboarding = new Onboarding();
        this.table = new Table(state, document.getElementById('signal-section'));
        this.ekg = new Ekg(this.api, () => this.reload(), ok => this.console.health(ok));
        this.console = new Console(document.getElementById('overview'), {
            incidents: () => this.table.pending.has('active') ? null : this.table.threats,
            events: () => this.ekg.primed ? this.ekg.count : null,
            paused: () => !!this.onboarding.section,
        });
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
        this.console.reset();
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
            // SourceSidebar.chip writes the count itself, so this only clears the shimmer
            this.count('.setup-chip-count', this.api.sources.list(), sources => void SourceSidebar.chip(SourceSidebar.count(sources))),
            this.count('#identity-count', this.inventory, assets => {
                this.onboarding.update(assets);
                return assets && new Set(assets.map(a => a.asset.toLowerCase())).size;
            }),
            // Same rule and rounding as the compliance sidebar's score; an account without objectives shows a dash
            this.count('#compliance-count', this.api.compliance.get(ComplianceSidebar.FRAMEWORK).catch(() => []), rows => {
                const met = rows.filter(row => ComplianceSidebar.met(row)).length;
                return rows.length ? `${Math.floor(met / rows.length * 100)}%` : '–';
            }),
        ]);
    }

    // Fills one header count once its request answers. A null tally keeps it pending.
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

/* One scheduled backend job, read from its cron (UTC). */
class Job {
    static MIN = 60000;
    static HOUR = 3600000;

    constructor({ name, about, every, hours, monthly, opens }) {
        Object.assign(this, { name, about, every, hours, monthly, opens });
    }

    // [previous run, next run] around now, as epoch ms
    around(now) {
        if (this.every) {
            const p = this.every * Job.MIN;
            const next = Math.floor(now / p) * p + p;
            return [next - p, next];
        }

        if (this.hours) {
            const top = Math.floor(now / Job.HOUR) * Job.HOUR;
            const fits = t => this.hours.includes(new Date(t).getUTCHours());
            let next = top + Job.HOUR, prev = top;
            while (!fits(next)) next += Job.HOUR;
            while (!fits(prev)) prev -= Job.HOUR;
            return [prev, next];
        }

        const d = new Date(now);
        const at = (y, m) => Date.UTC(y, m, this.monthly.day, this.monthly.hour);
        let next = at(d.getUTCFullYear(), d.getUTCMonth());
        if (next <= now) next = at(d.getUTCFullYear(), d.getUTCMonth() + 1);
        const n = new Date(next);
        return [at(n.getUTCFullYear(), n.getUTCMonth() - 1), next];
    }
}

/* The black console: a wall of job clocks, plus the state (quiet/active/alert) and health that
   tenant.css restyles from data-state and data-health on the console. Ticks once a second. */
class Console {
    // Mirrors the backend's cron schedule (UTC). `opens` makes the clock a button with that id,
    // which workspace.js binds like any other open-*-rollup button.
    static JOBS = [
        { name: 'Alerts',    about: 'Ingest alerts from all data sources',                       every: 5 },
        { name: 'Events',    about: 'Ingest event logs from all data sources',                   every: 10 },
        { name: 'Hunt',      about: 'Proprietary log sweep using our detection engine',          every: 30 },
        { name: 'Posture',   about: 'Analyze your data sources against best practices',          hours: [0, 12] },
        { name: 'Identity',  about: 'Sync your human, AI and service accounts',                  hours: [17] },
        { name: 'Pentest',   about: 'Run an adversarial test against your exposed surface areas', hours: [21], opens: 'open-testing-rollup' },
        { name: 'Files',     about: 'Scan your cloud file stores for malware',                   hours: [22] },
        { name: 'Retest',    about: 'Autoclose signals we can no longer reproduce',              hours: [4] },
        { name: 'Report',    about: 'Send a monthly breakdown of incidents, advisories, and risks', monthly: { day: 1, hour: 22 } },
    ].map(job => new Job(job));

    static ACTIVE = 10;       // events in the last minute that turn quiet into active
    static RUNNING = 60000;   // how long after its start a job reads as running

    // Fits inside a ring: 4:59, 47m, 6h, 11d
    static left(ms) {
        const s = Math.ceil(ms / 1000);
        if (s < 600) return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
        if (s < 3600) return `${Math.floor(s / 60)}m`;
        if (s < 86400) return `${Math.floor(s / 3600)}h`;
        return `${Math.floor(s / 86400)}d`;
    }

    constructor(root, { incidents, events, paused }) {
        this.root = root;
        this.incidents = incidents;
        this.events = events;
        this.paused = paused;
        this.clocks = Console.JOBS.map(job => this.clock(job));

        this.tick();
        setInterval(() => this.tick(), 1000);
    }

    clock(job) {
        const li = document.createElement('li');
        li.className = 'clock';

        const face = li.appendChild(document.createElement(job.opens ? 'button' : 'span'));
        face.className = 'clock-face';
        if (job.opens) Object.assign(face, { type: 'button', id: job.opens });
        face.innerHTML = '<span class="clock-ring"><span class="clock-left"></span></span><span class="clock-name"></span>';
        face.lastElementChild.textContent = job.name;

        document.getElementById('console-clocks').append(li);
        return { job, li, ring: face.firstElementChild, left: face.querySelector('.clock-left') };
    }

    mark(key, value) {
        if (this.root.dataset[key] !== value) this.root.dataset[key] = value;
    }

    reset() {
        this.mark('health', 'connecting');
        this.tick();
    }

    health(ok) {
        this.mark('health', ok ? 'live' : 'stale');
        this.tick();
    }

    tick() {
        const now = Date.now();
        this.paintState();
        this.paintClocks(now);
    }

    paintState() {
        const threats = this.incidents();
        const events = this.events();

        this.mark('state', threats?.length ? 'alert'
            : threats == null || events == null ? 'pending'
            : events >= Console.ACTIVE ? 'active' : 'quiet');
    }

    // While onboarding there's nothing to run against: every clock stops at a dash
    paintClocks(now) {
        const paused = this.paused();
        if (this.root.dataset.paused !== String(paused)) this.root.dataset.paused = paused;

        for (const { job, li, ring, left } of this.clocks) {
            if (paused) {
                li.classList.remove('is-running');
                ring.style.setProperty('--done', 0);
                Console.set(left, '–');
                li.title = `${job.name}: ${job.about}. Paused until your identities arrive.`;
                continue;
            }

            const [prev, next] = job.around(now);
            const running = now - prev < Console.RUNNING;

            li.classList.toggle('is-running', running);
            ring.style.setProperty('--done', ((now - prev) / (next - prev)).toFixed(4));
            Console.set(left, running ? 'now' : Console.left(next - now));

            const title = `${job.name}: ${job.about}.${running ? ' Running now.' : ''}`;
            if (li.title !== title) li.title = title;
        }
    }

    static set(el, text) {
        if (el.textContent !== text) el.textContent = text;
    }
}

/* The heartbeat: audit events per second over the last minute, played back one minute behind
   so each poll's results arrive before they scroll into view. Also owns the header's events count. */
class Ekg {
    static WINDOW = 60;
    static POLL = 60000;
    static PAD = { t: 8, b: 16, r: 22 };   // r: room for the leading dot's pulse (tenant.css .ekg-link aligns to b)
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
            <circle class="ekg-head" r="5.5"/>
        `;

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

            // Once primed, keep seconds already on screen so the trace doesn't rewrite itself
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

/* An account with no identities yet: one instruction takes the table's place (tenant.css hides
   #signal-section while .onboard is in the page). Identities sync once an IdP source is connected. */
class Onboarding {
    reset() {
        this.section?.remove();
        this.section = null;
    }

    update(assets) {
        if (!assets) return;
        if (assets.length) return this.reset();
        this.show();
    }

    show() {
        if (this.section) return;

        const template = document.getElementById('onboard-template');
        this.section = template.content.firstElementChild.cloneNode(true);
        this.section.querySelector('.onboard-connect').addEventListener('click', () => document.getElementById('open-source-sidebar').click());
        template.after(this.section);
    }
}