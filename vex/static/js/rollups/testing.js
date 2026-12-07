class TestingRollup {
    static TAIL_INTERVAL = 10000;
    static POLL_INTERVAL = 30000;
    static SWEEP_MS = 900;
    static ACTIVE_WINDOW = 5 * 60000;
    static SESSION_WINDOW = 60 * 60000;
    static REPORT_ROOT = 'assessment';
    static REPORT_FILE = 'sessions.md';
    static STREAM_MS = 700;
    static SOURCE_IMG = 'static/img/source';
    static CATEGORIES = [
        { source: 'nuclei', label: 'Vulnerability scans' },
        { source: 'chrome', label: 'Penetration tests' },
        { source: 'vex',    label: 'Red team' },
    ];
    static CLOCK = new Intl.DateTimeFormat(undefined, {
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    });

    constructor(state) {
        this.api = state.api;
        this.sessions = [];
        this.selected = null;
        this.lastLog = null;
        this.events = 0;
        this.token = 0;
        this.tailTimer = null;
        this.pollTimer = null;
        this.clockTimer = null;
        this.screen = document.getElementById('testing-screen');
        this.list = document.getElementById('testing-sessions');
        this.listCount = document.getElementById('testing-session-count');
        this.stats = document.getElementById('testing-stats');
        this.lines = document.getElementById('testing-lines');
        this.termId = document.getElementById('testing-term-id');
        this.termCount = document.getElementById('testing-term-count');
        this.jump = document.getElementById('testing-jump');
        this.pane = document.getElementById('testing-report');
        this.body = document.getElementById('testing-report-body');
        this.status = document.getElementById('testing-report-status');
        this.meta = document.getElementById('testing-report-meta');
        this.refresh = document.getElementById('testing-refresh');

        this.listen();
    }

    async reset() {
        this.stop();
        this.token++;
        this.sessions = [];
        this.selected = null;
        this.list.innerHTML = '';
        this.stats.innerHTML = '';
        this.lines.innerHTML = '';
        this.body.innerHTML = '';
        this.termId.textContent = '';
        this.termCount.textContent = '';
        this.status.textContent = '';
        this.meta.textContent = '';
        this.jump.hidden = true;
    }

    async reload() {
        await Promise.all([this.loadSessions(), this.loadReport()]);
        if (this.sessions.length) await this.select(this.sessions[0].id);
        this.start();
    }

    // ── live ───────────────────────────────────────────────────────

    start() {
        clearInterval(this.pollTimer);
        clearInterval(this.clockTimer);

        this.pollTimer = setInterval(() => this.poll(), TestingRollup.POLL_INTERVAL);
        this.clockTimer = setInterval(() => this.tick(), 1000);
        this.countdown();
        this.tick();
    }

    stop() {
        this.stopTail();
        clearInterval(this.pollTimer);
        clearInterval(this.clockTimer);
        this.pollTimer = this.clockTimer = null;
        this.refresh.classList.remove('run');
    }

    async poll() {
        this.pane.classList.add('refreshing');
        await Promise.all([
            this.loadSessions(true),
            new Promise(done => setTimeout(done, TestingRollup.SWEEP_MS)),
        ]);
        this.pane.classList.remove('refreshing');

        if (!this.selected && this.sessions.length) this.select(this.sessions[0].id);
        this.countdown();
    }

    countdown() {
        this.refresh.style.setProperty('--interval', `${TestingRollup.POLL_INTERVAL}ms`);
        this.refresh.classList.remove('run');
        void this.refresh.offsetWidth;
        this.refresh.classList.add('run');
    }

    tick() {
        this.status.textContent = 'Live';

        const latest = this.sessions[0];
        if (latest) this.meta.textContent = `Rewritten as sessions complete · ${this.sessions.length} session${this.sessions.length === 1 ? '' : 's'}`;

        this.list.querySelectorAll('time[data-created]').forEach(el => {
            el.textContent = this.started(el.dataset.created);
        });
    }

    // ── sessions ───────────────────────────────────────────────────

    async loadSessions(flash = false) {
        const leases = await this.api.audit.sessions() ?? [];
        const known = new Set(this.sessions.map(s => s.id));
        const fresh = new Set(flash ? leases.filter(l => !known.has(l.id)).map(l => l.id) : []);

        this.sessions = leases;
        this.renderSessions(fresh);
    }

    renderSessions(fresh) {
        this.screen.classList.toggle('empty', !this.sessions.length);
        this.listCount.textContent = this.sessions.length || '';
        this.renderStats();

        const focused = this.list.contains(document.activeElement) ? document.activeElement.dataset.id : null;
        this.list.innerHTML = this.sessions.map(lease => this.session(lease, fresh.has(lease.id))).join('');
        if (focused) this.item(focused)?.focus();
    }

    async select(id) {
        const lease = this.sessions.find(s => s.id === id);
        if (!lease) return;

        const token = ++this.token;
        this.stopTail();
        this.selected = id;
        this.lastLog = null;
        this.events = 0;

        [...this.list.children].forEach(li => li.setAttribute('aria-selected', li.dataset.id === id));
        this.termId.textContent = id;
        this.termCount.textContent = '';
        this.jump.hidden = true;
        this.note(`${SiteSpinner.inline} Attaching to session`);

        const started = Workspace.time(lease.created);
        const logs = await this.logs(lease, new Date(started), new Date(started + TestingRollup.SESSION_WINDOW));
        if (token !== this.token) return;

        this.lines.innerHTML = '<li class="testing-cursor"></li>';
        this.cursor = this.lines.firstElementChild;

        this.stream(logs, token).then(() => {
            if (token !== this.token) return;
            this.active(lease) ? this.startTail(token) : this.end();
        });
    }

    // ── terminal ───────────────────────────────────────────────────

    async logs(lease, start, end) {
        const logs = await this.api.audit.search(lease.id, start.toISOString(), end.toISOString()) ?? [];
        return logs
            .filter(log => log.session === lease.id)
            .sort((a, b) => Workspace.time(a.timestamp) - Workspace.time(b.timestamp));
    }

    stream(logs, token) {
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        const step = still ? logs.length : Math.max(1, Math.ceil(logs.length / (TestingRollup.STREAM_MS / 16)));
        let i = 0;

        return new Promise(done => {
            const frame = () => {
                if (token !== this.token) return done();
                this.append(logs.slice(i, i += step), false);
                i < logs.length ? requestAnimationFrame(frame) : done();
            };
            frame();
        });
    }

    append(logs, flash) {
        if (!logs.length) return;

        const pinned = this.pinned();
        this.cursor.insertAdjacentHTML('beforebegin',
            logs.map(log => `<li${flash ? ' class="tail-new"' : ''}>${this.line(log)}</li>`).join(''));

        this.lastLog = logs.at(-1).timestamp;
        this.events += logs.length;
        this.termCount.textContent = `${this.events} event${this.events === 1 ? '' : 's'}`;

        if (pinned) this.lines.scrollTop = this.lines.scrollHeight;
        else if (flash) this.jump.hidden = false;
    }

    startTail(token) {
        this.screen.classList.add('tailing');
        this.cursor.innerHTML = '<span class="testing-caret"></span>Listening for new events';
        this.tailTimer = setInterval(() => this.pollTail(token), TestingRollup.TAIL_INTERVAL);
    }

    stopTail() {
        clearInterval(this.tailTimer);
        this.tailTimer = null;
        this.screen.classList.remove('tailing');
    }

    async pollTail(token) {
        const lease = this.sessions.find(s => s.id === this.selected);
        if (!lease) return;

        const after = this.lastLog ? Workspace.time(this.lastLog) : -Infinity;
        const since = new Date(Number.isFinite(after) ? after : Date.now() - TestingRollup.TAIL_INTERVAL);
        const logs = (await this.logs(lease, since, new Date()))
            .filter(log => Workspace.time(log.timestamp) > after);

        if (token !== this.token) return;
        this.append(logs, true);

        if (!this.active(lease)) {
            this.stopTail();
            this.end();
        }
    }

    end() {
        this.cursor.textContent = this.events
            ? `End of session · ${this.events} event${this.events === 1 ? '' : 's'}`
            : 'No events recorded for this session';
    }

    pinned() {
        const { scrollHeight, scrollTop, clientHeight } = this.lines;
        return scrollHeight - scrollTop - clientHeight < 32;
    }

    // ── report ─────────────────────────────────────────────────────

    async loadReport() {
        const md = await this.fetch(TestingRollup.REPORT_FILE) ?? '';
        this.tick();

        this.body.innerHTML = md
            ? Markdown.parse(md)
            : '<p class="testing-report-none">No findings yet</p>';
    }

    async fetch(name) {
        this.api.file.root = `${TestingRollup.REPORT_ROOT}/`;
        const redirect = await this.api.file.call('GET', `file/${TestingRollup.REPORT_ROOT}?name=${encodeURIComponent(name)}`);
        if (!redirect) return null;

        const response = await fetch(redirect.url);
        return response.ok ? response.text() : null;
    }

    // ── render ─────────────────────────────────────────────────────

    renderStats() {
        const counts = {};
        for (const { source } of this.sessions) counts[source] = (counts[source] ?? 0) + 1;

        this.stats.innerHTML = TestingRollup.CATEGORIES
            .map(({ source, label }) => `<span class="stat">`
                + `<img class="testing-stat-logo" src="${this.logo(source)}" alt="">`
                + `<b>${(counts[source] ?? 0).toLocaleString()}</b>${label}</span>`)
            .join('<span class="stat-divider"></span>');
    }

    logo(source) {
        return `${TestingRollup.SOURCE_IMG}/${encodeURIComponent(source)}.png`;
    }

    session(lease, fresh) {
        const esc = Workspace.esc;
        return `<li role="option" tabindex="0" data-id="${esc(lease.id)}" aria-selected="${lease.id === this.selected}"${fresh ? ' class="fresh"' : ''}>`
            + `<img class="testing-source" src="${esc(this.logo(lease.source))}" alt="" onerror="this.classList.add('missing')">`
            + `<span class="testing-session-main">`
            + `<span class="testing-session-top">`
            + `<time data-created="${esc(lease.created)}" datetime="${esc(lease.created)}">${this.started(lease.created)}</time>`
            + `</span>`
            + `<span class="testing-session-meta">${esc(lease.source)} · ${Workspace.date(lease.created, true)}</span>`
            + `<span class="testing-session-id">${esc(lease.id)}</span>`
            + `</span></li>`;
    }

    line(log) {
        const time = TestingRollup.CLOCK.format(new Date(Workspace.time(log.timestamp)));
        return `<time datetime="${Workspace.esc(log.timestamp)}">${time}</time>`
            + `<span class="testing-group">${Workspace.esc(log.group)}</span>`
            + `<span class="testing-message">${Workspace.esc(log.message)}</span>`;
    }

    note(text) {
        this.lines.innerHTML = `<li class="testing-note">${text}</li>`;
    }

    item(id) {
        return [...this.list.children].find(li => li.dataset.id === id);
    }

    started(ts) {
        return `Started ${this.ago(Workspace.time(ts))}`;
    }

    active(lease) {
        return Date.now() - Workspace.time(lease.created) < TestingRollup.ACTIVE_WINDOW;
    }

    ago(ms) {
        const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
        if (s < 10) return 'just now';
        if (s < 60) return `${s}s ago`;
        if (s < 3600) return `${Math.floor(s / 60)}m ago`;
        if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
        return `${Math.floor(s / 86400)}d ago`;
    }

    listen() {
        this.list.onclick = (e) => {
            const li = e.target.closest('li[data-id]');
            if (li && li.dataset.id !== this.selected) this.select(li.dataset.id);
        };

        this.list.onkeydown = (e) => {
            const li = e.target.closest('li[data-id]');
            if (!li) return;

            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (li.dataset.id !== this.selected) this.select(li.dataset.id);
            }

            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                const next = e.key === 'ArrowDown' ? li.nextElementSibling : li.previousElementSibling;
                if (!next?.dataset.id) return;
                next.focus();
                this.select(next.dataset.id);
            }
        };

        this.lines.onclick = (e) => {
            if (getSelection().toString()) return;
            e.target.closest('li:not(.testing-note):not(.testing-cursor)')?.classList.toggle('expanded');
        };

        this.lines.onscroll = () => {
            if (this.pinned()) this.jump.hidden = true;
        };

        this.jump.onclick = () => {
            this.lines.scrollTo({ top: this.lines.scrollHeight, behavior: 'smooth' });
            this.jump.hidden = true;
        };

        new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) this.stop();
        }).observe(this.screen);
    }
}