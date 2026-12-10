class TestingSidebar {
    static RANGE_DAYS = 30;
    static SESSION_WINDOW = 60 * 60000;
    static SOURCE_IMG = 'static/img/source';
    static CATEGORIES = [
        { source: 'nuclei', kind: 'Vulnerability', label: 'Vulns',
          desc: 'Scans of your internet-facing assets for known CVEs, misconfigurations and exposed services. Each finding maps to a specific, documented weakness.' },
        { source: 'chrome', kind: 'Pentest',       label: 'Pentests',
          desc: 'Hands-on testing of your web apps in a real browser, working through logins, forms and workflows the way an attacker would. It catches logic flaws that passive scans miss.' },
        { source: 'vex',    kind: 'Red team',      label: 'Red team',
          desc: 'Ongoing internal engagements run from your dots, acting like an attacker who already has a foothold. They test whether lateral movement and privilege escalation get caught.' },
        { source: null,     kind: 'Posture',       label: 'Posture',
          desc: 'Configuration checks across your connected data sources, such as missing MFA or overly broad sharing. They close preventable gaps before anyone can use them.' },
    ];
    static POSTURE = this.CATEGORIES.find(c => !c.source);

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
        this.filter = null;
        this.statEls = new Map();

        this.range = document.getElementById('testing-range');
        this.stats = document.getElementById('testing-stats');
        this.desc = document.getElementById('testing-desc');
        this.list = document.getElementById('testing-sessions');
        this.today = document.getElementById('attacks-today');
    }

    // ── lifecycle ──────────────────────────────────────────────────

    reset() {
        this.token++;
        this.sessions = [];
        this.rows.clear();
        this.statEls.clear();
        this.filter = null;
        this.renderDesc(null);
        this.stats.replaceChildren();
        this.list.replaceChildren();
        this.today.textContent = '—';
    }

    async reload() {
        this.renderRange();
        await this.loadSessions();
    }

    // ── date range ─────────────────────────────────────────────────

    renderRange() {
        const end = new Date();
        const start = new Date(end);
        start.setDate(start.getDate() - TestingSidebar.RANGE_DAYS);

        const fmt = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
        const text = fmt.formatRange?.(start, end) ?? `${fmt.format(start)} – ${fmt.format(end)}`;

        this.range.textContent = `Attacks executed · ${text}`;
        this.range.title = `Rolling ${TestingSidebar.RANGE_DAYS} days`;
    }

    // ── sessions ───────────────────────────────────────────────────

    async loadSessions() {
        const token = this.token;
        const leases = await this.api.audit.sessions() ?? [];
        if (token !== this.token) return;

        // Newest first, for the list.
        this.sessions = [...leases]
            .sort((a, b) => Workspace.time(b.created) - Workspace.time(a.created));
        this.renderToday();
        this.renderStats();
        this.renderList();
    }

    renderToday() {
        const today = new Date().toDateString();
        const n = this.sessions.filter(s => new Date(Workspace.time(s.created)).toDateString() === today).length;
        this.today.textContent = n.toLocaleString();
    }

    category(session) {
        return TestingSidebar.CATEGORIES.find(c => c.source && c.source === session.source)
            ?? TestingSidebar.POSTURE;
    }

    // ── stats / filter ─────────────────────────────────────────────

    // Click a stat to filter by its type; click it again to clear.
    setFilter(cat) {
        this.filter = cat;
        for (const [c, stat] of this.statEls) stat.setAttribute('aria-pressed', String(c === cat));
        this.renderDesc(cat);
        this.renderList();
    }

    renderDesc(cat) {
        this.desc.hidden = !cat;
        this.desc.replaceChildren();
        if (!cat) return;

        // Posture has no single source (rows show each vendor's logo), so no logo here.
        if (cat.source) this.desc.append(this.logoImg(cat.source));
        this.desc.append(Object.assign(document.createElement('p'), { textContent: cat.desc }));
    }

    buildStats() {
        for (const cat of TestingSidebar.CATEGORIES) {
            const stat = Object.assign(document.createElement('button'), { type: 'button', className: 'testing-stat' });
            stat.setAttribute('aria-pressed', 'false');
            stat.setAttribute('aria-controls', 'testing-sessions testing-desc');
            stat.append(
                document.createElement('b'),
                Object.assign(document.createElement('span'), { className: 'testing-stat-label', textContent: cat.label }),
            );
            stat.addEventListener('click', () => this.setFilter(this.filter === cat ? null : cat));
            this.statEls.set(cat, stat);
        }
        this.stats.replaceChildren(...this.statEls.values());
    }

    renderStats() {
        if (!this.statEls.size) this.buildStats();

        for (const [cat, stat] of this.statEls) {
            const n = this.sessions.filter(s => this.category(s) === cat).length;
            stat.classList.toggle('is-zero', !n);
            stat.querySelector('b').textContent = n.toLocaleString();
        }
    }

    renderList() {
        // Cache a row for every session so open/loaded rows survive a filter change.
        this.rows = new Map(this.sessions.map(s => [s.id, this.rows.get(s.id) ?? this.row(s)]));

        const shown = this.filter
            ? this.sessions.filter(s => this.category(s) === this.filter)
            : this.sessions;

        if (!shown.length) {
            const what = this.filter ? `${this.filter.label.toLowerCase()} sessions` : 'sessions';
            const empty = Object.assign(document.createElement('li'), {
                className: 'testing-none',
                textContent: `No ${what} in this window`,
            });
            return this.list.replaceChildren(empty);
        }

        this.list.replaceChildren(...shown.map(s => this.rows.get(s.id)));
    }

    row(session) {
        const li = Object.assign(document.createElement('li'), { className: 'testing-session' });
        const details = document.createElement('details');
        const summary = document.createElement('summary');
        const cat = this.category(session);

        const created = Workspace.time(session.created);
        const when = Object.assign(document.createElement('time'), {
            className: 'testing-session-time',
            dateTime: new Date(created).toISOString(),
            textContent: TestingSidebar.DATE_FMT.format(created),
        });

        // The logo alone is ambiguous for posture rows (it's the vendor's),
        // so name the scan type next to the id.
        const kind = Object.assign(document.createElement('span'), {
            className: 'testing-session-kind',
            textContent: cat.kind,
        });
        const id = Object.assign(document.createElement('span'), {
            className: 'testing-session-id',
            textContent: session.id,
            title: session.id,
        });
        const sub = Object.assign(document.createElement('span'), { className: 'testing-session-sub' });
        sub.append(kind, id);

        const meta = Object.assign(document.createElement('span'), { className: 'testing-session-meta' });
        meta.append(when, sub);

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