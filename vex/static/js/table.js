class Table {
    static OUTCOMES = {
        CV: { label: 'Autoclosed', icon: 'bolt' },
        CH: { label: 'By human', icon: 'person' },
        CR: { label: 'Accepted risk', icon: 'shield' },
    };

    static SCOPES = {
        threats: s => s.status === 'OR',
        recs: s => s.status === 'OB',
        readyToClose: s => Table.SCOPES.recs(s) && Table.stale(s),
        preventative: s => Table.SCOPES.recs(s) && !Table.stale(s),
    };

    static HISTORY_LIMIT = 200;

    static due = s => s.due ? Workspace.time(s.due) : Infinity;
    static ended = s => Workspace.time(s.updated);
    static urgency = (a, b) =>
        Table.due(a) - Table.due(b) ||
        (b.metadata?.threat ?? 0) - (a.metadata?.threat ?? 0) ||
        Workspace.time(a.created) - Workspace.time(b.created);

    static recency = (a, b) => Table.ended(b) - Table.ended(a);
    static oldest = (a, b) => Table.ended(a) - Table.ended(b);

    static STALE_AFTER = 72 * 3600000;
    static stale = s => Date.now() - Table.ended(s) > Table.STALE_AFTER;

    constructor({ queue, readyToClose, recs, history, open, move }) {
        this.queue = queue;
        this.readyToClose = readyToClose;
        this.recs = recs;
        this.history = history;
        this.open = open;
        this.move = move;
        this.signals = new Map();

        this.listen();
        setInterval(() => this.tick(), 1000);
    }

    // ── render ─────────────────────────────────────────────────────

    render({ threats, readyToClose, recs, closed }) {
        this.signals = new Map([...threats, ...readyToClose, ...recs, ...closed].map(s => [String(s.id), s]));

        this.keepFocus(this.queue, () => {
            this.queue.innerHTML = threats.length
                ? threats.toSorted(Table.urgency).map(s => this.item(s)).join('')
                : this.empty(recs.length);
        });

        this.keepFocus(this.readyToClose, () => {
            this.readyToClose.innerHTML = readyToClose.length
                ? readyToClose.toSorted(Table.oldest).map(s => this.item(s)).join('')
                : `<li class="queue-none">Nothing ready to close.</li>`;
        });

        this.keepFocus(this.recs, () => {
            this.recs.innerHTML = recs.length
                ? recs.toSorted(Table.oldest).map(s => this.item(s)).join('')
                : `<li class="queue-none">No preventative recommendations.</li>`;
        });

        const sorted = closed.toSorted(Table.recency);
        const shown = sorted.slice(0, Table.HISTORY_LIMIT);
        const more = sorted.length > shown.length
            ? `<li class="history-more">Showing ${shown.length} of ${sorted.length.toLocaleString()}</li>`
            : '';

        this.keepFocus(this.history, () => {
            this.history.innerHTML = shown.length
                ? shown.map(s => this.historyItem(s)).join('') + more
                : `<li class="history-more">Nothing closed in this period.</li>`;
        });
    }

    keepFocus(list, draw) {
        const id = list.contains(document.activeElement) && document.activeElement.closest('li[data-id]')?.dataset.id;
        draw();
        if (id) list.querySelector(`li[data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true });
    }

    empty(recs) {
        return `
            <li class="queue-empty">
                <span class="material-symbols-outlined">verified_user</span>
                <h3>SOC queue is clear.</h3>
                <p>${recs.toLocaleString()} recommendations are waiting on your team.</p>
            </li>`;
    }

    item(signal) {
        const esc = Workspace.esc;
        const threat = Table.SCOPES.threats(signal);
        const stale = Table.SCOPES.readyToClose(signal);

        return `
            <li class="q-item${threat ? '' : ' rec'}${stale ? ' stale' : ''}" data-id="${esc(signal.id)}" tabindex="0">
                <img class="q-avatar" src="${esc(Workspace.avatar(signal.source))}" alt="">
                <div class="q-main">
                    <div class="q-name" title="${esc(signal.name)}">${esc(signal.name)}</div>
                    ${this.sub(signal)}
                </div>
                ${threat ? this.threat(signal.metadata.threat) + this.countdown(signal) : this.lastSeen(signal)}
                ${threat ? this.actions() : stale ? this.retest() : this.recActions()}
            </li>`;
    }

    historyItem(signal) {
        const esc = Workspace.esc;
        const missed = signal.due && Table.ended(signal) > Workspace.time(signal.due);
        const took = Table.span(Table.ended(signal) - Workspace.time(signal.created));
        const outcome = Table.OUTCOMES[signal.status];

        return `
            <li class="h-item" data-id="${esc(signal.id)}" tabindex="0">
                <span class="h-outcome material-symbols-outlined" data-status="${esc(signal.status)}"
                      title="${outcome?.label ?? ''}">${outcome?.icon ?? 'done'}</span>
                <div class="h-main">
                    <div class="h-name" title="${esc(signal.name)}">${esc(signal.name)}</div>
                    <div class="h-sub">Signal · ${esc(signal.asset)} · took ${took}${missed ? ' · <em>SLA missed</em>' : ''}</div>
                </div>
                <time>${Workspace.date(signal.updated)}</time>
            </li>`;
    }

    sub(signal) {
        const esc = Workspace.esc;

        return `
            <div class="q-sub">
                <span>${esc(signal.asset)}</span>
                <span>${esc(signal.source)}</span>
                ${Table.SCOPES.recs(signal) ? '' : `<span title="${Workspace.date(signal.created, true)}">${Table.ago(signal.created)}</span>`}
            </div>`;
    }

    static ago(v) {
        const ms = Date.now() - Workspace.time(v);
        return ms < 60000 ? 'just now' : `${Table.span(ms)} ago`;
    }

    actions() {
        return `
            <div class="q-actions">
                <button type="button" data-move="CR" title="Accept risk"><span class="material-symbols-outlined">shield</span></button>
                <button type="button" data-move="CH" title="Close"><span class="material-symbols-outlined">check</span></button>
            </div>`;
    }

    recActions() {
        const button = (status, kind, icon, label) => `
            <button type="button" class="boxed ${kind}" data-move="${status}" title="${label}" aria-label="${label}">
                <span class="material-symbols-outlined">${icon}</span>
            </button>`;

        return `
            <div class="q-actions">
                ${button('CR', 'accept', 'shield', 'Accept risk')}
                ${button('CH', 'resolve', 'check', 'Issue resolved')}
            </div>`;
    }

    retest() {
        const tip = "We haven't seen this signal in a while. Click to close and retest it.";
        return `
            <div class="q-actions q-retest">
                <button type="button" class="boxed resolve" data-move="CH" title="${tip}" aria-label="${tip}">
                    <span class="material-symbols-outlined">check</span>
                </button>
            </div>`;
    }

    threat(threat) {
        const risk = Workspace.risk(threat);
        return risk
            ? `<span class="threat-chip" data-risk="${risk.level}" title="${risk.label}">${risk.pct}%</span>`
            : `<span class="threat-chip empty"></span>`;
    }

    countdown(signal) {
        if (!signal.due) return `<span class="q-due none">No SLA</span>`;

        const left = Workspace.time(signal.due) - Date.now();
        const state = left < 0 ? 'overdue' : left < 3600000 ? 'soon' : '';
        const label = left < 0 ? `${Table.span(-left)} over SLA` : `due in ${Table.span(left)}`;

        return `<span class="q-due ${state}" data-due title="Due ${Workspace.date(signal.due, true)}">${label}</span>`;
    }

    // Hours while we're still detecting it, days once it's ready to close
    lastSeen(signal) {
        const hours = Math.max(0, Math.floor((Date.now() - Table.ended(signal)) / 3600000));
        const plural = (n, unit) => `${n} ${unit}${n === 1 ? '' : 's'} ago`;
        const seen = Table.SCOPES.readyToClose(signal) ? plural(Math.floor(hours / 24), 'day')
            : hours < 1 ? 'less than an hour ago'
            : plural(hours, 'hour');

        return `<span class="q-seen" title="Last seen ${Workspace.date(signal.updated, true)}">Last seen ${seen}</span>`;
    }

    static span(ms) {
        const m = Math.max(0, Math.round(ms / 60000));
        if (m < 60) return `${m}m`;
        if (m < 1440) return `${Math.floor(m / 60)}h ${m % 60}m`;
        return `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`;
    }

    tick() {
        this.queue.querySelectorAll('.q-due[data-due]').forEach(el => {
            el.outerHTML = this.countdown(this.signals.get(el.closest('li').dataset.id));
        });
    }

    // ── interaction ────────────────────────────────────────────────

    listen() {
        for (const list of [this.queue, this.readyToClose, this.recs, this.history]) {
            list.addEventListener('click', (e) => {
                const li = e.target.closest('li[data-id]');
                if (!li) return;
                e.stopPropagation();

                const signal = this.signals.get(li.dataset.id);
                const action = e.target.closest('[data-move]');

                if (action) {
                    this.move(signal, action.dataset.move);
                } else {
                    this.open(signal);
                }
            });

            list.addEventListener('keydown', (e) => {
                const li = e.target.closest('li[data-id]');
                if (!li) return;

                const step = { ArrowDown: 1, j: 1, ArrowUp: -1, k: -1 }[e.key];
                if (step) {
                    e.preventDefault();
                    (step > 0 ? li.nextElementSibling : li.previousElementSibling)?.focus();
                }
                if (e.key === 'Enter' && e.target === li) this.open(this.signals.get(li.dataset.id));
            });
        }
    }
}