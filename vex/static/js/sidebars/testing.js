class TestingSidebar {
    static POLL_INTERVAL = 30000;
    static RANGE_DAYS = 30;
    static SESSION_WINDOW = 60 * 60000;
    static SOURCE_IMG = 'static/img/source';
    static CATEGORIES = [
        { source: 'nuclei', label: 'scans' },
        { source: 'chrome', label: 'pentests' },
        { source: 'vex',    label: 'red team' },
    ];

    static DATE_FMT = new Intl.DateTimeFormat(undefined, {
        month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit',
    });
    static TIME_FMT = new Intl.DateTimeFormat(undefined, {
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
    });

    constructor(state) {
        this.state = state;
        this.api = state.api;
        this.sessions = [];
        this.rows = new Map();
        this.token = 0;
        this.visible = false;
        this.pollTimer = null;

        this.root = document.getElementById('testing-sidebar');
        this.range = document.getElementById('testing-range');
        this.stats = document.getElementById('testing-stats');
        this.list = document.getElementById('testing-sessions');

        this.watch();
        this.renderRange();
    }

    // ── lifecycle ──────────────────────────────────────────────────

    reset() {
        this.stop();
        this.token++;
        this.sessions = [];
        this.rows.clear();
        this.stats.replaceChildren();
        this.list.replaceChildren();
    }

    async reload() {
        await this.loadSessions();
        if (this.visible) this.start();
    }

    start() {
        clearInterval(this.pollTimer);
        this.pollTimer = setInterval(() => this.poll(), TestingSidebar.POLL_INTERVAL);
    }

    stop() {
        clearInterval(this.pollTimer);
        this.pollTimer = null;
    }

    async poll() {
        this.renderRange();
        try {
            await this.loadSessions();
        } catch (err) {
            console.error('testing poll failed', err);
        }
    }

    // ── open / close ───────────────────────────────────────────────

    watch() {
        const panel = this.root.shadowRoot?.querySelector('.sidebar');
        if (!panel) return console.warn('testing-sidebar: panel not found; is components.js loaded?');

        new MutationObserver(() => this.toggle(panel.classList.contains('open')))
            .observe(panel, { attributes: true, attributeFilter: ['class'] });
    }

    toggle(open) {
        if (open === this.visible) return;
        this.visible = open;

        if (open) {
            this.renderRange();
            this.start();
            this.poll();
        } else {
            this.stop();
        }
    }

    // ── date range ─────────────────────────────────────────────────

    renderRange() {
        const end = new Date();
        const start = new Date(end);
        start.setDate(start.getDate() - TestingSidebar.RANGE_DAYS);

        const fmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        const text = fmt.formatRange?.(start, end) ?? `${fmt.format(start)} – ${fmt.format(end)}`;

        this.range.textContent = text;
        this.range.title = `Rolling ${TestingSidebar.RANGE_DAYS} days`;
    }

    // ── sessions ───────────────────────────────────────────────────

    async loadSessions() {
        const token = this.token;
        const leases = await this.api.audit.sessions() ?? [];
        if (token !== this.token) return;

        this.sessions = leases;
        this.renderStats();
        this.renderList();
    }

    renderStats() {
        const counts = {};
        for (const { source } of this.sessions) counts[source] = (counts[source] ?? 0) + 1;

        this.stats.replaceChildren(...TestingSidebar.CATEGORIES.map(({ source, label }) => {
            const stat = Object.assign(document.createElement('span'), { className: 'testing-stat' });
            const count = Object.assign(document.createElement('b'), {
                textContent: (counts[source] ?? 0).toLocaleString(),
            });
            const name = Object.assign(document.createElement('span'), {
                className: 'testing-stat-label',
                textContent: label,
            });
            stat.append(this.logoImg(source), count, name);
            return stat;
        }));
    }

    renderList() {
        const sessions = [...this.sessions]
            .sort((a, b) => Workspace.time(b.created) - Workspace.time(a.created));

        if (!sessions.length) {
            this.rows.clear();
            const empty = Object.assign(document.createElement('li'), {
                className: 'testing-none',
                textContent: 'No sessions in this window',
            });
            return this.list.replaceChildren(empty);
        }

        const rows = new Map();
        for (const session of sessions) {
            rows.set(session.id, this.rows.get(session.id) ?? this.row(session));
        }
        this.rows = rows;
        this.list.replaceChildren(...rows.values());
    }

    row(session) {
        const li = Object.assign(document.createElement('li'), { className: 'testing-session' });
        const details = document.createElement('details');
        const summary = document.createElement('summary');

        const created = Workspace.time(session.created);
        const when = Object.assign(document.createElement('time'), {
            className: 'testing-session-time',
            dateTime: new Date(created).toISOString(),
            textContent: TestingSidebar.DATE_FMT.format(created),
        });
        const id = Object.assign(document.createElement('span'), {
            className: 'testing-session-id',
            textContent: session.id,
            title: session.id,
        });
        const meta = Object.assign(document.createElement('span'), { className: 'testing-session-meta' });
        meta.append(when, id);

        const chevron = Object.assign(document.createElement('span'), {
            className: 'material-symbols-outlined testing-session-chevron',
            textContent: 'expand_more',
        });
        chevron.setAttribute('aria-hidden', 'true');

        const logo = this.logoImg(session.source);
        logo.alt = session.source ?? '';
        logo.title = session.source ?? '';

        summary.append(logo, meta, chevron);

        const body = Object.assign(document.createElement('div'), { className: 'testing-session-logs' });
        body.setAttribute('aria-live', 'polite');

        details.append(summary, body);
        details.addEventListener('toggle', () => {
            if (details.open) this.openSession(session, body);
        });

        li.append(details);
        return li;
    }

    // ── logs ───────────────────────────────────────────────────────

    async openSession(session, body) {
        if (body.loading) return body.loading;

        const token = this.token;
        if (body.dataset.state !== 'ready') this.bodyState(body, 'loading', 'Loading logs…');

        body.loading = this.logs(session)
            .then(logs => {
                if (token === this.token) this.renderLogs(body, logs);
            })
            .catch(err => {
                console.error(`logs for ${session.id} failed`, err);
                if (token === this.token && body.dataset.state !== 'ready') {
                    this.bodyState(body, 'error', 'Logs could not be loaded');
                }
            })
            .finally(() => { body.loading = null; });

        return body.loading;
    }

    async logs(session) {
        const start = Workspace.time(session.created);
        const end = start + TestingSidebar.SESSION_WINDOW;
        const logs = await this.api.audit.search(
            session.id,
            new Date(start).toISOString(),
            new Date(end).toISOString(),
        ) ?? [];

        return logs
            .filter(log => log.session === session.id)
            .sort((a, b) => Workspace.time(a.timestamp) - Workspace.time(b.timestamp));
    }

    renderLogs(body, logs) {
        if (!logs.length) return this.bodyState(body, 'empty', 'No events recorded');

        const list = Object.assign(document.createElement('ol'), { className: 'testing-log' });
        for (const log of logs) {
            const item = document.createElement('li');

            const time = Workspace.time(log.timestamp);
            const when = Object.assign(document.createElement('time'), {
                className: 'testing-log-time',
                textContent: Number.isFinite(time) ? TestingSidebar.TIME_FMT.format(time) : String(log.timestamp ?? ''),
                title: String(log.timestamp ?? ''),
            });
            if (Number.isFinite(time)) when.dateTime = new Date(time).toISOString();

            const meta = Object.assign(document.createElement('div'), { className: 'testing-log-meta' });
            meta.append(when);
            if (log.group) {
                meta.append(Object.assign(document.createElement('span'), {
                    className: 'testing-log-group',
                    textContent: log.group,
                }));
            }

            const message = Object.assign(document.createElement('p'), {
                className: 'testing-log-message',
                textContent: String(log.message ?? ''),
            });

            item.append(meta, message);
            list.append(item);
        }

        body.dataset.state = 'ready';
        body.replaceChildren(list);
    }

    bodyState(body, state, text) {
        body.dataset.state = state;
        body.replaceChildren(
            Object.assign(document.createElement('p'), { className: 'testing-none', textContent: text }),
        );
    }

    // ── helpers ────────────────────────────────────────────────────

    logo(source) {
        return `${TestingSidebar.SOURCE_IMG}/${encodeURIComponent(source ?? '')}.png`;
    }

    logoImg(source) {
        const img = Object.assign(document.createElement('img'), { src: this.logo(source), alt: '' });
        img.onerror = () => img.classList.add('missing');
        return img;
    }
}