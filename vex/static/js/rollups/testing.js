class TestingRollup {
    static RANGE_DAYS = 30;
    static SESSION_WINDOW = 60 * 60000;   // logs are searched from session.created to +60 minutes
    static POLL_INTERVAL = 10 * 1000;     // how often a running test is checked for new steps
    static WATCH_WINDOW = 15 * 60000;     // stop checking a test after this long
    static IDLE = 60 * 1000;              // no new steps for this long means the test is over
    static DONE = /\b(scan (is )?(complete|completed|finished)|(completed|finished) [\w ]*\bscan|session (closed|ended))\b/i;
    static TICK = 7;                      // px between bars in the activity strip
    static SOURCE_IMG = 'static/img/source';
    static CATEGORIES = [
        { source: 'chrome', kind: 'Pentest',  icon: 'bug_report' },
        { source: 'vex',    kind: 'Red team', icon: 'swords' },
    ];

    static DAY_FMT = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
    static HOUR_FMT = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
    static DATE_FMT = new Intl.DateTimeFormat(undefined, {
        month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
    });
    static TIME_FMT = new Intl.DateTimeFormat(undefined, {
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    });

    constructor(state) {
        this.state = state;
        this.api = state.api;
        this.token = 0;
        this.tests = new Map();     // session id -> test (see newTest)
        this.selected = null;
        this.clock = null;

        this.form = document.getElementById('testing-form');
        this.input = document.getElementById('testing-target');
        this.run = document.getElementById('testing-run');
        this.runLabel = this.run.textContent;
        this.error = document.getElementById('testing-error');
        this.range = document.getElementById('testing-range');
        this.list = document.getElementById('testing-sessions');
        this.intro = document.getElementById('testing-intro');
        this.detail = document.getElementById('testing-detail');
        this.title = document.getElementById('testing-title');
        this.facts = document.getElementById('testing-facts');
        this.elapsed = document.getElementById('testing-elapsed');
        this.count = document.getElementById('testing-count');
        this.scope = document.getElementById('testing-scope');
        this.trace = document.getElementById('testing-trace');
        this.steps = document.getElementById('testing-steps');
        this.tailText = document.getElementById('testing-tail-text');

        this.raf = null;
        this.scopeUntil = 0;        // keep animating the strip until then, even if nothing is running
        this.pulseAt = -Infinity;   // when the launch pulse was fired
        this.openedAt = -Infinity;  // when the strip was last opened
        this.hovered = null;        // bar under the pointer
        this.still = matchMedia('(prefers-reduced-motion: reduce)');

        this.listen();
    }

    listen() {
        this.form.addEventListener('submit', e => {
            e.preventDefault();
            this.launch();
        });
        this.input.addEventListener('input', () => this.setError(''));
        this.scope.addEventListener('pointermove', e => this.hover(this.barAt(e)?.index ?? null));
        this.scope.addEventListener('pointerleave', () => this.hover(null));
        this.scope.addEventListener('click', e => this.locate(this.barAt(e)));
        new ResizeObserver(() => this.animateScope()).observe(this.scope);
    }

    // ── lifecycle ──────────────────────────────────────────────────

    reset() {
        this.token++;
        clearInterval(this.clock);
        this.clock = null;
        this.tests.clear();
        this.input.value = '';
        this.setError('');
        this.list.replaceChildren();
        this.steps.replaceChildren();
        this.deselect();
    }

    async reload() {
        this.renderRange();
        await this.loadSessions();
    }

    // ── sessions ───────────────────────────────────────────────────

    static countToday(sessions) {
        const since = Date.now() - 24 * 60 * 60000;
        return sessions.filter(s => this.category(s) && Workspace.time(s.created) >= since).length;
    }

    static category(session) {
        return this.CATEGORIES.find(c => c.source === session.source);
    }

    // A test launched here has no source until /audit/session lists it; those are pentests.
    static type(session) {
        return this.category(session) ?? this.CATEGORIES[0];
    }

    newTest(session, extra = {}) {
        return {
            session,
            target: null,       // what was typed, for tests launched from this screen
            listed: true,       // false until /audit/session returns it
            steps: new Map(),   // log key -> { time, el }
            list: this.el('ol', 'testing-steps-list'),
            loaded: false,
            loading: false,
            failed: false,
            starting: false,    // launch request sent, no session id yet
            enteredAt: null,    // when its row was added to the sidebar by a launch
            watch: null,        // { since, last } while polling
            ended: null,        // why polling stopped: done | idle | window
            polled: 0,
            ...extra,
        };
    }

    async loadSessions() {
        const token = this.token;
        if (!this.tests.size) this.list.replaceChildren(this.el('li', 'testing-none', 'Loading tests…'));

        let sessions;
        try {
            sessions = await this.api.audit.sessions() ?? [];
        } catch (err) {
            console.error('testing sessions failed', err);
            if (token === this.token && !this.tests.size) {
                this.list.replaceChildren(this.el('li', 'testing-none', 'Tests could not be loaded. Close this screen and open it again to retry.'));
            }
            return;
        }
        if (token !== this.token) return;

        // Known test types, plus anything launched from here whatever its source.
        const previous = this.tests;
        this.tests = new Map();
        for (const session of sessions) {
            const test = previous.get(session.id);
            if (!TestingRollup.category(session) && !test?.target) continue;
            if (test) Object.assign(test, { session, listed: true });
            this.tests.set(session.id, test ?? this.newTest(session));
        }
        for (const [id, test] of previous) {
            if (test.target && !this.tests.has(id)) this.tests.set(id, test);
        }

        this.renderList();
        if (this.selected) this.renderHead();
    }

    // ── run a test ─────────────────────────────────────────────────

    async launch() {
        if (this.run.disabled) return;

        const target = TestingRollup.target(this.input.value);
        if (!target) return this.setError('Enter a full domain, like example.com.');

        // Show the test right away; the session id arrives when the launch request returns.
        const token = this.token;
        const previous = this.selected;
        const test = this.newTest({ id: null, created: new Date().toISOString() }, { target, listed: false, starting: true });
        this.setLaunching(true);
        this.setError('');
        this.select(test);
        this.pulse();
        this.decode(this.title, target);

        try {
            const inventory = this.api.inventory ?? new InventoryApi();
            const res = await inventory.scan(target);
            if (token !== this.token) return;

            const session = TestingRollup.session(res);
            if (!session) throw new Error(res?.message || res?.error || 'the API returned no session id');

            test.session = { ...session, created: session.created ?? test.session.created };
            test.starting = false;
            test.enteredAt = performance.now();
            this.tests.set(session.id, test);
            this.input.value = '';
            this.watch(test);
            if (this.selected === test) {
                this.renderHead();
                this.list.scrollTop = 0;
            }
            this.loadSessions();
        } catch (err) {
            console.error(`test against ${target} failed to start`, err);
            if (token !== this.token) return;
            this.setError(`The test against ${target} didn’t start: ${err?.message || err}`);
            if (this.selected === test) previous && !previous.starting ? this.select(previous) : this.deselect();
        } finally {
            this.setLaunching(false);
        }
    }

    setLaunching(on) {
        this.form.classList.toggle('is-launching', on);
        this.input.readOnly = on;
        this.run.disabled = on;
        this.run.textContent = on ? 'Starting…' : this.runLabel;
    }

    setError(text) {
        this.error.textContent = text;
        this.input.setAttribute('aria-invalid', String(!!text));
    }

    // Pull a scannable host or email address out of whatever was typed or pasted, or null.
    static target(raw) {
        const s = String(raw ?? '')
            .normalize('NFKC')
            .replace(/[\u200B-\u200D\uFEFF\s]/g, '')
            .replace(/[\u3002\uFF0E\uFF61]/g, '.')
            .replace(/^<(.*)>$/, '$1');
        if (!s) return null;

        const isHost = host => /^[a-z0-9_-]+(\.[a-z0-9_-]+)*\.[a-z0-9-]{2,}$/.test(host);
        const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(s);

        if (/^mailto:/i.test(s) || (s.includes('@') && !hasScheme)) {
            const address = s.replace(/^mailto:/i, '').split('?')[0];
            const at = address.lastIndexOf('@');
            const local = address.slice(0, Math.max(at, 0));
            const host = address.slice(at + 1).toLowerCase().replace(/\.$/, '');
            const localOk = local.length > 0 && local.length <= 64
                && /^[a-z0-9!#$%&'*+/=?^_`{|}~.-]+$/i.test(local)
                && !/^\.|\.$|\.\./.test(local);
            return localOk && isHost(host) ? `${local}@${host}` : null;
        }

        let host;
        try {
            host = new URL(hasScheme ? s : `http://${s}`).hostname;
        } catch {
            return null;
        }
        host = host.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
        return isHost(host) ? host : null;
    }

    // Accept whatever shape the gateway hands back: object, JSON string, array, or a wrapper.
    static session(res) {
        if (typeof res === 'string') {
            try { res = JSON.parse(res); } catch { return null; }
        }
        if (Array.isArray(res)) res = res[0];
        if (!res || typeof res !== 'object') return null;
        if (res.id) return res;
        for (const key of ['session', 'data', 'body', 'result']) {
            const inner = this.session(res[key]);
            if (inner) return inner;
        }
        return null;
    }

    // ── selection ──────────────────────────────────────────────────

    select(test) {
        this.selected = test;
        this.intro.hidden = true;
        this.detail.hidden = false;
        this.steps.replaceChildren(test.list);
        this.trace.scrollTop = 0;
        this.hovered = null;
        this.markSelected();
        this.renderHead();
        this.openedAt = performance.now();
        this.animateScope(900);
        if (test.starting) return this.renderStatus(test);

        // Anything started recently may still be running, so keep checking it.
        const age = Date.now() - Workspace.time(test.session.created);
        const recent = test.target || age < TestingRollup.WATCH_WINDOW;
        if (recent && !test.watch && !test.ended) this.watch(test);
        else this.load(test);
    }

    deselect() {
        this.selected = null;
        this.detail.hidden = true;
        this.intro.hidden = false;
        this.markSelected();
    }

    // ── steps ──────────────────────────────────────────────────────

    watch(test) {
        const now = Date.now();
        const last = test.target ? now : Workspace.time(test.session.created);
        test.watch = { since: now, last };
        test.ended = null;
        this.clock ??= setInterval(() => this.tick(), 1000);
        this.renderList();
        this.load(test);
    }

    unwatch(test, reason) {
        test.watch = null;
        test.ended = reason;
        this.renderList();
        this.renderStatus(test);
    }

    tick() {
        const now = Date.now();
        const live = [...this.tests.values()].filter(t => t.watch);
        if (!live.length) {
            clearInterval(this.clock);
            this.clock = null;
            return;
        }

        let due = false;
        for (const test of live) {
            if (now - test.watch.since >= TestingRollup.WATCH_WINDOW) {
                this.unwatch(test, 'window');
            } else if ((test.loaded || test.target) && now - test.watch.last >= TestingRollup.IDLE) {
                this.unwatch(test, 'idle');
            } else if (now - test.polled >= TestingRollup.POLL_INTERVAL) {
                this.load(test);
                due ||= !test.listed;
            }
        }
        if (due) this.loadSessions();   // a new test isn't in /audit/session yet, so ask again
        if (this.selected?.watch) this.renderStatus(this.selected);
    }

    async load(test) {
        if (test.loading) return;
        const token = this.token;
        test.loading = true;
        test.polled = Date.now();
        this.renderStatus(test);

        try {
            const logs = await this.logs(test.session);
            if (token !== this.token) return;
            test.failed = false;
            this.merge(test, logs);
            test.loaded = true;
        } catch (err) {
            console.error(`logs for ${test.session.id} failed`, err);
            test.failed = true;
        } finally {
            test.loading = false;
        }
        if (token === this.token) this.renderStatus(test);
    }

    async logs(session) {
        const start = Workspace.time(session.created);
        const logs = await this.api.audit.search(
            session.id,
            new Date(start).toISOString(),
            new Date(start + TestingRollup.SESSION_WINDOW).toISOString(),
        ) ?? [];
        return logs.filter(log => log.session === session.id);
    }

    merge(test, logs) {
        const repeats = new Map();
        const fresh = [];
        const arriving = test.watch && (test.loaded || test.target);   // animate steps that turn up while watching
        for (const log of logs) {
            let key = log.id;
            if (key == null) {
                const base = `${log.timestamp}|${log.group}|${log.message}`;
                const n = (repeats.get(base) ?? 0) + 1;
                repeats.set(base, n);
                key = `${base}|${n}`;
            }
            if (test.steps.has(key)) continue;
            test.steps.set(key, {
                time: Workspace.time(log.timestamp),
                tone: TestingRollup.tone(String(log.message ?? '')),
                born: arriving ? performance.now() : -Infinity,
                el: this.step(log),
            });
            fresh.push(log);
        }
        if (!fresh.length) return;

        const onScreen = test === this.selected;
        const { scrollHeight, scrollTop, clientHeight } = this.trace;
        const follow = onScreen && test.watch && scrollHeight - scrollTop - clientHeight < 80;

        const ordered = [...test.steps.values()].sort((a, b) => a.time - b.time);
        ordered.forEach(({ el }, i) => {
            if (test.list.children[i] !== el) test.list.insertBefore(el, test.list.children[i] ?? null);
        });
        if (arriving) {
            const added = ordered.filter(s => !s.shown);
            added.forEach(({ el }, i) => {
                el.style.setProperty('--delay', `${Math.min(i * 70, 900)}ms`);
                el.classList.add('is-new');
            });
            this.animateScope(1200);
        }
        for (const s of ordered) s.shown = true;
        if (follow) this.trace.scrollTop = this.trace.scrollHeight;

        if (test.watch) {
            test.watch.last = arriving ? Date.now() : Math.max(...fresh.map(log => Workspace.time(log.timestamp)).filter(Number.isFinite), test.watch.last);
            if (fresh.some(log => !TestingRollup.isAction(log.message) && TestingRollup.DONE.test(log.message))) this.unwatch(test, 'done');
        }
    }

    static isAction(message) {
        return /^\s*Step #\d+:/i.test(message);
    }

    static tone(message) {
        if (this.isAction(message)) return '';
        if (/\b(no|0|zero) (issues|vulnerabilit\w+|findings|errors)\b/i.test(message)) return 'ok';
        if (/\b(error|fail(ed|ure)?|critical|high severity|vulnerable|exploit(ed|able)|vulnerabilit(y|ies) (found|detected|confirmed))\b/i.test(message)) return 'bad';
        if (/\b(warn(ing)?|medium severity|open port|outdated|deprecated)\b/i.test(message)) return 'warn';
        if (/\b(complete(d)?|finished|success|passed)\b/i.test(message)) return 'ok';
        return '';
    }

    step(log) {
        const message = String(log.message ?? '');
        const li = this.el('li', `testing-step ${TestingRollup.tone(message)}`);
        li.addEventListener('animationend', e => {
            if (e.animationName === 'testing-ping') li.classList.remove('is-new');
            if (e.animationName === 'testing-locate') li.classList.remove('is-located');
        });

        const time = Workspace.time(log.timestamp);
        const when = this.el('time', 'testing-step-time',
            Number.isFinite(time) ? TestingRollup.TIME_FMT.format(time) : String(log.timestamp ?? ''));
        if (Number.isFinite(time)) when.dateTime = new Date(time).toISOString();
        when.title = String(log.timestamp ?? '');

        const group = this.el('span', 'testing-step-group', log.group ?? '');
        group.title = log.group ?? '';

        li.append(when, this.el('span', 'testing-node'), this.el('p', 'testing-step-message', message), group);
        return li;
    }

    // ── launch effects ─────────────────────────────────────────────

    pulse() {
        this.pulseAt = performance.now();
        this.animateScope(1400);
    }

    decode(node, text) {
        if (this.still.matches) return;
        const glyphs = 'abcdefghijklmnopqrstuvwxyz0123456789';
        const began = performance.now();
        node.setAttribute('aria-label', text);
        const frame = now => {
            const done = Math.floor((now - began) / 750 * text.length);
            if (done >= text.length || this.selected?.target !== text) {
                node.removeAttribute('aria-label');
                if (this.selected) this.renderHead();
                return;
            }
            node.textContent = [...text].map((c, i) =>
                i < done || /[.@-]/.test(c) ? c : glyphs[Math.floor(Math.random() * glyphs.length)]).join('');
            requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
    }

    // ── activity strip: steps over time, with a sweep while running ─

    animateScope(ms = 0) {
        this.scopeUntil = Math.max(this.scopeUntil, performance.now() + ms);
        this.raf ??= requestAnimationFrame(now => this.scopeFrame(now));
    }

    scopeFrame(now) {
        this.raf = null;
        const test = this.selected;
        if (!test || !this.scope.clientWidth) return;

        const live = !!test.watch || test.starting;
        const css = getComputedStyle(this.scope);
        if (css.visibility !== 'hidden') this.drawScope(test, live, now, css);
        if (!this.still.matches && (live || now < this.scopeUntil)) this.animateScope();
    }

    bars(test) {
        const live = !!test.watch || test.starting;
        const start = Workspace.time(test.session.created);
        const elapsed = Math.max(0, Date.now() - start);
        const end = live ? Math.max(60000, elapsed * 1.15) : TestingRollup.took(test);
        const n = Math.floor(this.scope.clientWidth / TestingRollup.TICK);
        const rank = ['', 'ok', 'warn', 'bad'];
        const bins = new Map();
        for (const step of test.steps.values()) {
            if (!Number.isFinite(step.time)) continue;
            const at = Math.min(Math.max((step.time - start) / (end || 1), 0), 1);
            const index = Math.round(at * (n - 1));
            const bin = bins.get(index) ?? { index, count: 0, tone: '', born: -Infinity, steps: [] };
            bin.count++;
            bin.steps.push(step);
            if (rank.indexOf(step.tone) > rank.indexOf(bin.tone)) bin.tone = step.tone;
            bin.born = Math.max(bin.born, step.born);
            bins.set(index, bin);
        }
        return { bins, n, elapsed, end };
    }

    barAt(event) {
        if (!this.selected) return null;
        const x = (event.clientX - this.scope.getBoundingClientRect().left) / TestingRollup.TICK - 0.5;
        let nearest = null;
        for (const bin of this.bars(this.selected).bins.values()) {
            if (!nearest || Math.abs(bin.index - x) < Math.abs(nearest.index - x)) nearest = bin;
        }
        return nearest;
    }

    hover(index) {
        this.scope.style.cursor = index === null ? '' : 'pointer';
        if (index === this.hovered) return;
        this.hovered = index;
        this.animateScope();
    }

    locate(bin) {
        if (!bin) return;
        const rows = bin.steps.slice().sort((a, b) => a.time - b.time).map(s => s.el);
        const top = rows[0].getBoundingClientRect().top - this.trace.getBoundingClientRect().top + this.trace.scrollTop;
        const to = Math.max(0, top - this.trace.clientHeight * 0.25);
        const near = Math.abs(to - this.trace.scrollTop) < this.trace.clientHeight * 2;
        this.trace.scrollTo({ top: to, behavior: near && !this.still.matches ? 'smooth' : 'instant' });

        for (const row of this.steps.querySelectorAll('.is-located')) row.classList.remove('is-located');
        void this.trace.offsetWidth;   // restart the highlight when the same bar is clicked again
        for (const row of rows) {
            row.classList.remove('is-new');
            row.classList.add('is-located');
        }
    }

    drawScope(test, live, now, css) {
        const still = this.still.matches;
        const { TICK } = TestingRollup;
        const w = this.scope.clientWidth;
        const h = this.scope.clientHeight;
        const dpr = window.devicePixelRatio || 1;
        if (this.scope.width !== Math.round(w * dpr) || this.scope.height !== Math.round(h * dpr)) {
            this.scope.width = Math.round(w * dpr);
            this.scope.height = Math.round(h * dpr);
        }
        const color = name => css.getPropertyValue(name).trim();
        const tones = { bad: color('--bad'), warn: color('--warn'), ok: color('--ok'), '': color('--ink') };
        const idle = color('--tick');
        const past = color('--tick-past');
        const lit = color('--testing-live');

        const { bins, n, elapsed, end } = this.bars(test);
        const most = Math.max(1, ...[...bins.values()].map(b => b.count));

        const ctx = this.scope.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const mid = h / 2;
        const ease = t => 1 - (1 - Math.min(Math.max(t, 0), 1)) ** 3;
        const head = (now / 2600 % 1) * (w + 260);
        const ping = (now - this.pulseAt) / 1100;

        for (let i = 0; i < n; i++) {
            const x = (i + 0.5) * TICK;
            const bin = bins.get(i);
            let half = 3;
            let glow = 0;

            if (live && !still) {
                const behind = head - x;
                if (behind >= 0 && behind < 260) {
                    glow = (1 - behind / 260) ** 2;
                    half += glow * 9 * (0.6 + 0.4 * Math.sin(i * 12.9898));
                }
            }
            if (ping < 1 && !still) {
                const wave = Math.exp(-(((Math.abs(x - w / 2) - ping * w * 0.62) / 34) ** 2)) * (1 - ping);
                half += wave * (mid - 4);
                glow = Math.max(glow, wave);
            }

            ctx.fillStyle = live && x / w <= elapsed / end ? past : idle;
            if (bin) {
                const wipe = still ? 1 : ease((now - this.openedAt - i / n * 350) / 400);
                const grow = still ? 1 : ease((now - bin.born) / 600);
                half += (mid - 6) * (0.4 + 0.6 * Math.log1p(bin.count) / Math.log1p(most)) * wipe * grow;
                ctx.fillStyle = tones[bin.tone];
                glow = 0;
            }
            half = Math.min(half, mid);
            if (bin && i === this.hovered) ctx.fillRect(x - 2, 0, 4, h);
            else ctx.fillRect(x - 1, mid - half, 2, half * 2);
            if (glow > 0.02) {
                ctx.globalAlpha = Math.min(1, glow);
                ctx.fillStyle = lit;
                ctx.fillRect(x - 1, mid - half, 2, half * 2);
                ctx.globalAlpha = 1;
            }
        }
    }

    static took(test) {
        const times = [...test.steps.values()].map(s => s.time).filter(Number.isFinite);
        return times.length ? Math.max(0, times.reduce((a, b) => Math.max(a, b)) - Workspace.time(test.session.created)) : 0;
    }

    // ── render: sidebar ────────────────────────────────────────────

    renderRange() {
        const end = new Date();
        const start = new Date(end);
        start.setDate(start.getDate() - TestingRollup.RANGE_DAYS);

        const fmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        this.range.textContent = fmt.formatRange?.(start, end) ?? `${fmt.format(start)} – ${fmt.format(end)}`;
        this.range.title = `Rolling ${TestingRollup.RANGE_DAYS} days`;
    }

    renderList() {
        const created = test => Workspace.time(test.session.created);
        const shown = [...this.tests.values()]
            .sort((a, b) => created(b) - created(a));

        if (!shown.length) {
            return this.list.replaceChildren(this.el('li', 'testing-none', `No tests in the last ${TestingRollup.RANGE_DAYS} days.`));
        }

        const focused = this.list.contains(document.activeElement) ? document.activeElement.dataset.id : null;
        this.list.replaceChildren(...shown.map(t => this.row(t)));
        this.markSelected();
        if (focused) this.list.querySelector(`[data-id="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
    }

    row(test) {
        const { session, target } = test;
        const created = Workspace.time(session.created);

        const button = this.el('button', 'testing-session');
        button.type = 'button';
        button.dataset.id = session.id;
        button.title = session.id;
        button.classList.toggle('is-live', !!test.watch);
        button.addEventListener('click', () => this.select(test));

        const when = test.watch
            ? this.el('span', '', 'Running')
            : this.el('time', '', `${TestingRollup.day(created)}, ${TestingRollup.HOUR_FMT.format(created)}`);
        if (!test.watch) when.dateTime = new Date(created).toISOString();

        const name = this.el('span', 'testing-session-name');
        name.append(this.el('b', '', target ?? TestingRollup.type(session).kind), when);
        button.append(this.icon(session), name);

        const li = document.createElement('li');
        li.append(button);

        // The list is rebuilt on every refresh, so resume the entrance where it left off.
        const age = performance.now() - (test.enteredAt ?? -Infinity);
        if (age < 1600) {
            li.className = 'is-entering';
            li.style.setProperty('--age', `${-age}ms`);
        }
        return li;
    }

    markSelected() {
        for (const row of this.list.querySelectorAll('.testing-session')) {
            if (row.dataset.id === this.selected?.session.id) row.setAttribute('aria-current', 'true');
            else row.removeAttribute('aria-current');
        }
    }

    static day(time) {
        const midnight = new Date().setHours(0, 0, 0, 0);
        if (time >= midnight) return 'Today';
        if (time >= new Date(midnight).setDate(new Date(midnight).getDate() - 1)) return 'Yesterday';
        return this.DAY_FMT.format(time);
    }

    // ── render: main ───────────────────────────────────────────────

    renderHead() {
        const { session, target } = this.selected;
        const kind = TestingRollup.type(session).kind;

        if (!this.title.hasAttribute('aria-label')) this.title.textContent = target ?? kind;   // else decode() is writing it
        this.facts.replaceChildren(...[
            target && kind,
            TestingRollup.DATE_FMT.format(Workspace.time(session.created)),
        ].filter(Boolean).map(text => this.el('span', '', text)));
        if (session.id) this.facts.append(this.el('span', 'testing-id', session.id));
    }

    renderStatus(test) {
        if (test !== this.selected) return;
        const R = TestingRollup;
        const now = Date.now();
        const n = test.steps.size;
        const live = !!test.watch || test.starting;

        this.detail.classList.toggle('is-live', live);
        const ms = live ? now - Workspace.time(test.session.created) : R.took(test);
        const steps = `${n.toLocaleString()} ${n === 1 ? 'step' : 'steps'}`;
        this.elapsed.textContent = live || n ? R.duration(ms) : '';
        this.count.textContent = test.starting ? 'Starting' : test.watch ? `${steps}, running` : n ? steps : '';

        let text = '';
        if (test.starting) text = 'Starting the test';
        else if (test.watch) text = test.failed ? 'The last check failed, trying again' : n ? 'Waiting for the next step' : 'Waiting for the first step';
        else if (!test.loaded && !test.failed) text = 'Loading steps…';
        else if (test.failed) text = 'Steps could not be loaded. Select the test again to retry.';
        else if (!n) text = 'This test recorded no steps.';
        else if (test.ended === 'done' || test.ended === 'idle') text = 'Test finished.';
        else if (test.ended === 'window') text = `Checking stopped after ${R.WATCH_WINDOW / 60000} minutes.`;

        const tail = this.tailText.parentElement;
        tail.hidden = !text;
        tail.style.setProperty('--wait', test.watch ? Math.min(1, (now - test.polled + 1000) / R.POLL_INTERVAL) : 0);
        this.tailText.textContent = text;
        this.animateScope();
    }

    static duration(ms) {
        const s = Math.max(0, Math.round(ms / 1000));
        const pad = n => String(n).padStart(2, '0');
        const h = Math.floor(s / 3600);
        const m = Math.floor(s / 60) % 60;
        return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
    }

    // ── helpers ────────────────────────────────────────────────────

    el(tag, className = '', text = '') {
        return Object.assign(document.createElement(tag), { className, textContent: text });
    }

    icon(session) {
        const type = TestingRollup.type(session);
        const source = session.source ?? type.source;   // not known yet for a test that was just launched

        const icon = this.el('span', 'testing-icon');
        icon.setAttribute('aria-hidden', 'true');

        const img = this.el('img');
        img.alt = '';
        img.decoding = 'sync';   // the list is rebuilt on refresh; don't let cached logos blink
        img.onerror = () => {
            icon.classList.add('material-symbols-outlined');
            icon.textContent = type.icon;
        };
        img.src = `${TestingRollup.SOURCE_IMG}/${encodeURIComponent(source)}.png`;
        icon.append(img);
        return icon;
    }
}