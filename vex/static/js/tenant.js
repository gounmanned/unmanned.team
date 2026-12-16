class TenantScreen {
    static PENDING = {
        queue: '#queue-count, #ready-to-close-count, #recs-count, #queue-summary',
        history: '#kpi-autoclosed, #kpi-sla, #resolved-count',
        sources: '.setup-chip-count',
        identities: '#identity-count',
        events: '#events-count',
        attacks: '#attacks-today',
    };

    constructor(state) {
        this.state = state;
        this.api = state.api;
        this.monthly = true;
        this.outcome = 'all';
        this.run = 0;
        this.pending = new Set(Object.keys(TenantScreen.PENDING));
        this.revealed = false;
        this.counts = { sources: 0, identities: 0, attacks: 0 };
        this.ekg = new Ekg(this.api, () => this.reload());
        this.screen = document.getElementById('tenant-screen');
        this.period = document.getElementById('period');

        const now = new Date();
        this.period.children[0].textContent = now.toLocaleString(undefined, { month: 'long' });
        this.period.children[1].textContent = now.getFullYear();

        this.table = new Table({
            queue: document.getElementById('queue-list'),
            readyToClose: document.getElementById('ready-to-close-list'),
            recs: document.getElementById('recs-list'),
            history: document.getElementById('history'),
            open: signal => this.open(signal),
            move: (signal, status) => this.move(signal, status),
            remove: signal => this.remove(signal),
        });

        this.listen();
    }

    // ── data ───────────────────────────────────────────────────────

    get loading() {
        return this.pending.size > 0;
    }

    async reload() {
        if (!this.state.account()) return;

        if (!this.ekg.running) this.ekg.start(this.settle('events'));
        await Promise.all([
            this.api.signals.list('status=O', new CustomEvent('signal:account')).then(this.settle('queue')),
            this.loadHistory().then(this.settle('history')),
            this.countSources().then(this.settle('sources', n => this.counts.sources = n)),
            this.countIdentities().then(this.settle('identities', n => this.counts.identities = n)),
            this.countAttacks().then(this.settle('attacks', n => this.counts.attacks = n)),
        ]);
    }

    loadHistory() {
        const filter = this.monthly ? `date=${TenantScreen.yyyymm(new Date())}` : '';
        return this.api.signals.list(filter, new CustomEvent('signal:account'));
    }

    settle(part, apply) {
        const run = this.run;
        return value => {
            if (run !== this.run) return;
            apply?.(value);
            this.pending.delete(part);
            this.schedule();
        };
    }

    reset() {
        this.api.reset();
        this.ekg.stop();
        this.run++;
        this.pending = new Set(Object.keys(TenantScreen.PENDING));
        this.revealed = false;

        this.screen.classList.remove('critical', 'scrolled');
        document.getElementById('signal-section').scrollTop = 0;
        document.getElementById('queue-summary').textContent = 'Loading signals for this account';
        document.querySelector('.setup-seg').dataset.state = 'loading';
        this.skeleton();
        this.mark();
        this.schedule();
    }

    async refresh() {
        this.reset();
        await this.reload();
    }

    signals() {
        return Object.values(this.state.signals?.[this.state.account()] ?? {});
    }

    async open(signal) {
        await SiteSpinner.withLoading(async () => {
            Workspace.sidebars.signal.reset();
            Workspace.sidebars.signal.inject(signal, await this.api.signals.get(signal.id));
            document.getElementById('signal-sidebar').show();
        });
    }

    async move(signal, status) {
        this.state.track({ ...signal, status, updated: new Date().toISOString() });
        this.schedule();

        try {
            this.state.track(await this.api.signals.patch(signal.id, { status }));
        } catch (err) {
            console.error('status update failed', err);
            this.state.track(signal);
        }
        this.schedule();
    }

    async remove(signal) {
        const account = this.state.account();

        try {
            await this.api.signals.delete(signal.id);

            const stored = this.state.signals?.[account];
            if (stored) delete stored[signal.id];

            this.schedule();
        } catch (err) {
            console.error('signal deletion failed', err);
        }
    }

    static yyyymm(d) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    }

    inPeriod(signal) {
        const d = new Date(Workspace.time(signal.updated));
        const now = new Date();
        return d.getFullYear() === now.getFullYear() && (!this.monthly || d.getMonth() === now.getMonth());
    }

    // ── render ─────────────────────────────────────────────────────

    schedule() {
        this.frame ??= requestAnimationFrame(() => {
            this.frame = null;

            const all = this.signals();
            const closed = all.filter(s => s.status.startsWith('C') && this.inPeriod(s));
            const threats = all.filter(Table.SCOPES.threats);
            const readyToClose = all.filter(Table.SCOPES.readyToClose);
            const recs = all.filter(Table.SCOPES.preventative);
            const shown = this.outcome === 'all' ? closed : closed.filter(s => s.status === this.outcome);
            const ready = part => !this.pending.has(part);

            if (ready('queue')) {
                this.table.render({ threats, readyToClose, recs, closed: ready('history') ? shown : [] });
                this.renderLanes(threats, readyToClose, recs);
                this.screen.classList.toggle('critical', threats.some(s => s.metadata.threat));
            }

            if (ready('history')) {
                this.renderKpis(closed);
                this.renderOutcomes(closed);
            }

            if (ready('sources')) SourceSidebar.chip(this.counts.sources);
            if (ready('identities')) this.renderIdentities(this.counts.identities);
            if (ready('attacks')) this.renderAttacks(this.counts.attacks);

            this.mark();
            this.reveal();
        });
    }

    mark() {
        Object.entries(TenantScreen.PENDING).forEach(([part, selector]) => {
            document.querySelectorAll(selector).forEach(el => el.classList.toggle('is-pending', this.pending.has(part)));
        });
    }

    skeleton() {
        const row = (name, sub, opacity) => `
            <li class="q-item q-ghost" style="opacity:${opacity}" aria-hidden="true">
                <span class="q-avatar shimmer"></span>
                <span class="q-main"><i class="shimmer" style="width:${name}px"></i><i class="shimmer" style="width:${sub}px"></i></span>
            </li>`;
        const rows = list => list.map(r => row(...r)).join('');

        document.getElementById('queue-list').innerHTML = rows([[184, 96, 1], [148, 120, 0.75], [204, 80, 0.5], [132, 104, 0.25]]);
        ['ready-to-close-list', 'recs-list'].forEach(id => {
            document.getElementById(id).innerHTML = rows([[164, 88, 0.6], [140, 112, 0.3]]);
        });
        document.getElementById('history').innerHTML = '';
    }

    reveal() {
        if (this.revealed || this.pending.has('queue')) return;
        this.revealed = true;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        ['queue-list', 'ready-to-close-list', 'recs-list'].forEach(id => {
            [...document.getElementById(id).children].slice(0, 14).forEach((li, i) => li.animate(
                [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
                { duration: 280, delay: i * 28, easing: 'ease-out', fill: 'backwards' },
            ));
        });
    }

    renderLanes(threats, readyToClose, recs) {
        const now = Date.now();
        const overdue = threats.filter(s => Table.due(s) < now).length;
        const next = Math.min(...threats.map(Table.due).filter(t => t > now));

        const summary = [
            overdue ? `<span class="alert">${overdue} past SLA</span>` : threats.length ? 'All within SLA' : '',
            Number.isFinite(next) ? `next due in ${Table.span(next - now)}` : '',
        ].filter(Boolean).join(' · ');

        document.getElementById('queue-count').textContent = threats.length.toLocaleString();
        document.getElementById('ready-to-close-count').textContent = readyToClose.length.toLocaleString();
        document.getElementById('recs-count').textContent = recs.length.toLocaleString();
        document.getElementById('queue-summary').innerHTML = summary || 'Signals the SOC is currently working on.';
    }

    renderKpis(closed) {
        const withDue = closed.filter(s => s.due);
        const pct = (n, of, none = '—') => of ? `${Math.round(n / of * 100)}%` : none;
        const set = (id, text) => document.getElementById(id).textContent = text;

        set('kpi-autoclosed', pct(closed.filter(s => s.status === 'CV').length, closed.length));
        set('kpi-sla', pct(withDue.filter(s => Table.ended(s) <= Workspace.time(s.due)).length, withDue.length, '100%'));
        set('resolved-count', closed.length.toLocaleString());
    }

    renderOutcomes(closed) {
        const chips = [['all', 'All'], ...Object.entries(Table.OUTCOMES).map(([key, o]) => [key, o.label])];
        document.getElementById('outcomes').innerHTML = chips.map(([key, label]) => {
            const n = key === 'all' ? closed.length : closed.filter(s => s.status === key).length;
            return `<button type="button" data-outcome="${key}" aria-pressed="${key === this.outcome}">${label}<span class="n">${n.toLocaleString()}</span></button>`;
        }).join('');
    }

    // ── setup ──────────────────────────────────────────────────────

    async countSources() {
        return SourceSidebar.count(await this.api.sources.list());
    }

    async countIdentities() {
        const assets = await this.api.inventory.list();
        return new Set(assets.map(a => a.asset.toLowerCase())).size;
    }

    async countAttacks() {
        return TestingSidebar.countToday(await this.api.audit.sessions() ?? []);
    }

    renderIdentities(count) {
        document.getElementById('identity-count').textContent = count.toLocaleString();
    }

    renderAttacks(count) {
        document.getElementById('attacks-today').textContent = count.toLocaleString();
    }

    // ── events ─────────────────────────────────────────────────────

    listen() {
        document.addEventListener('signal:account', ({ signal }) => {
            this.state.track(signal);
            this.schedule();
        });

        this.period.addEventListener('click', async (e) => {
            const tab = e.target.closest('[data-period]');
            if (!tab || tab.getAttribute('aria-pressed') === 'true') return;

            this.period.querySelectorAll('[data-period]').forEach(b => b.setAttribute('aria-pressed', b === tab));
            this.monthly = tab.dataset.period === 'month';
            this.pending.add('history');
            this.schedule();

            await this.loadHistory().then(this.settle('history'));
        });

        const work = document.getElementById('signal-section');
        work.addEventListener('scroll', () => {
            this.screen.classList.toggle('scrolled', work.scrollTop > 0);
        }, { passive: true });

        document.getElementById('outcomes').addEventListener('click', (e) => {
            const chip = e.target.closest('[data-outcome]');
            if (!chip) return;

            this.outcome = chip.dataset.outcome;
            this.schedule();
        });
    }
}

// ── ekg ────────────────────────────────────────────────────────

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
        this.size = { W: 0, H: 0 };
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

    start(ready) {
        this.stop();
        this.ready = ready;
        this.primed = false;
        this.minute = null;
        this.count = null;
        this.slots.clear();

        this.trace.removeAttribute('d');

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
                this.ready?.();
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

        this.size = { W: right, H, base };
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