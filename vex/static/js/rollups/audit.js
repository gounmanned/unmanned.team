/* The real-time events rollup: tails the account's audit log every 10 seconds, newest first,
   or searches it (the API returns the last 250 matches). Tailing stops whenever the screen is hidden. */
class AuditRollup {
    static TAIL_INTERVAL = 10000;
    static TAIL_LOOKBACK = 120000;
    static TAIL_LIMIT = 1000;
    static CLOCK = new Intl.DateTimeFormat(undefined, {
        month: 'short', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
    });

    constructor(state) {
        this.api = state.api;
        this.query = '';
        this.tailTimer = null;

        this.screen = document.getElementById('audit-screen');
        this.input = document.getElementById('audit-search-input');
        this.results = document.getElementById('audit-results');
        this.status = document.getElementById('audit-status');

        this.listen();
    }

    reset() {
        this.stopTail();
        this.input.value = '';
        this.query = '';
    }

    reload() {
        this.startTail();
    }

    // ── tail ───────────────────────────────────────────────────────

    startTail() {
        this.stopTail();
        this.empty(`${SiteSpinner.inline} Loading the last two minutes`);
        this.status.textContent = 'Live';

        this.tailFrom = new Date(Date.now() - AuditRollup.TAIL_LOOKBACK);
        this.tailTimer = setInterval(() => this.pollTail(), AuditRollup.TAIL_INTERVAL);
        this.screen.classList.add('tailing');
        this.pollTail(false);
    }

    stopTail() {
        clearInterval(this.tailTimer);
        this.tailTimer = null;
        this.screen.classList.remove('tailing');
    }

    async pollTail(flash = true) {
        const timer = this.tailTimer;
        const start = this.tailFrom;
        const end = this.tailFrom = new Date();

        const logs = await this.api.audit.search('', start.toISOString(), end.toISOString()) ?? [];
        if (timer !== this.tailTimer) return;
        if (!logs.length) {
            if (!flash) this.empty('No events in the last two minutes. New ones appear here as they arrive.');
            return;
        }

        this.results.querySelector('.audit-empty')?.remove();
        this.results.insertAdjacentHTML('afterbegin', logs.slice(0, AuditRollup.TAIL_LIMIT)
            .map(log => `<li${flash ? ' class="tail-new"' : ''}>${this.line(log)}</li>`).join(''));

        while (this.results.children.length > AuditRollup.TAIL_LIMIT) this.results.lastElementChild.remove();
    }

    // ── search ─────────────────────────────────────────────────────

    async search() {
        const query = this.query = this.input.value.trim();
        if (!query) return this.startTail();

        this.stopTail();
        this.results.innerHTML = '';
        this.status.textContent = '';

        const logs = await SiteSpinner.withLoading(() => this.api.audit.search(query)) ?? [];
        if (query !== this.query) return;

        this.status.textContent = `${logs.length.toLocaleString()} ${logs.length === 1 ? 'result' : 'results'}`;
        if (!logs.length) return this.empty(`No events match “${Workspace.esc(query)}”`);

        const pattern = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        const highlight = text => String(text ?? '').split(pattern)
            .map((part, i) => i % 2 ? `<mark>${Workspace.esc(part)}</mark>` : Workspace.esc(part))
            .join('');

        this.results.innerHTML = logs.map(log => `<li>${this.line(log, highlight)}</li>`).join('');
    }

    // ── render ─────────────────────────────────────────────────────

    line(log, mark = Workspace.esc) {
        return `<time datetime="${Workspace.esc(log.timestamp)}">${AuditRollup.CLOCK.format(new Date(log.timestamp))}</time>`
            + `<span class="audit-session">${mark(log.session)}</span>`
            + `<span class="audit-group">${mark(log.group)}</span>`
            + `<span class="audit-message">${mark(log.message)}</span>`;
    }

    empty(html) {
        this.results.innerHTML = `<li class="audit-empty">${html}</li>`;
    }

    // ── events ─────────────────────────────────────────────────────

    listen() {
        document.getElementById('audit-search').addEventListener('submit', (e) => {
            e.preventDefault();
            this.search();
        });

        this.input.addEventListener('keydown', (e) => {
            if (e.key !== 'Escape' || !this.input.value) return;
            this.input.value = '';
            this.search();
        });

        // Click a row to see its full message; ignored while selecting text to copy
        this.results.addEventListener('click', (e) => {
            if (getSelection().toString()) return;
            e.target.closest('li:not(.audit-empty)')?.classList.toggle('expanded');
        });

        new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) this.stopTail();
        }).observe(this.results);
    }
}