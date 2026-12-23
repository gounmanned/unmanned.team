/* The signal table: incidents pinned on top, everything else in tabs. Built inside #signal-section.
   Signal statuses, set by the backend or by PATCH:
     OR incident    OB advisory    R1 agent investigating    R2 agent fixing
     CH closed by a human    CV auto-closed    CR risk accepted
   The backend moves a signal out of R* when the agent finishes. */
class Table {
    static TABS = {
        advisories: { label: 'Advisories', empty: 'No advisories' },
        accepted: { label: 'Accepted risk', empty: 'No risks accepted this month' },
        resolved: { label: 'Resolved', empty: 'No issues resolved this month' },
    };

    static OUTCOMES = {
        CV: { label: 'Autoclosed', icon: 'bolt' },
        CH: { label: 'Closed by human', icon: 'person' },
        CR: { label: 'Accepted', icon: 'shield' },
    };

    static HOUR = 3600000;
    static AUTOCLOSE = 96;   // hours unseen before the backend closes an advisory
    static FINDING_TTL = 60000;
    static TOOLTIP_ROOM = 34;

    static key = signal => `${signal.account}:${signal.id}`;

    constructor(state, root, onIncident) {
        this.state = state;
        this.api = state.api;
        this.root = root;
        this.onIncident = onIncident;   // told on every render whether an incident is open

        this.run = 0;               // bumped by reset(), so loads for the previous account are dropped
        this.pending = new Set();   // lanes still loading
        this.signals = new Map();
        this.incidents = new Set();
        this.findings = new Map();
        this.moves = new Map();
        this.drawn = {};

        this.mount();
        this.listen();
        this.reset();
    }

    mount() {
        const tools = this.root.querySelector('.lane-tools');
        const tabs = Object.entries(Table.TABS);

        this.root.innerHTML = `
            <div class="lane-scroll">
                <section class="incidents" aria-label="Incidents"><ol></ol></section>
                <header class="lane-head">
                    <div class="lane-bar">
                        <p class="lane-calm" hidden>
                            <span class="material-symbols-outlined" aria-hidden="true">check_circle</span>No incidents
                        </p>
                        <div class="lane-tabs" role="tablist" aria-label="Signals">
                            ${tabs.map(([lane, { label }]) => `
                                <button type="button" role="tab" id="tab-${lane}" data-lane="${lane}" aria-controls="lane-${lane}">
                                    ${label} <span class="lane-count">0</span>
                                </button>`).join('')}
                        </div>
                    </div>
                    <p class="lane-notice" role="status"></p>
                </header>
                ${tabs.map(([lane]) => `
                    <section class="lane" id="lane-${lane}" role="tabpanel" aria-labelledby="tab-${lane}"><ol></ol></section>`).join('')}
            </div>`;

        const find = selector => this.root.querySelector(selector);
        find('.lane-bar').append(tools);   // moved, not re-rendered: workspace.js has already bound its buttons

        this.scroller = find('.lane-scroll');
        this.pinned = find('.incidents');
        this.head = find('.lane-head');
        this.calm = find('.lane-calm');
        this.notice = find('.lane-notice');

        this.tabs = {};
        this.lists = { incidents: find('.incidents ol') };
        for (const lane in Table.TABS) {
            this.tabs[lane] = find(`#tab-${lane}`);
            this.lists[lane] = find(`#lane-${lane} ol`);
        }
    }

    listen() {
        document.addEventListener('signal:account', ({ signal }) => this.track(signal));
        setInterval(() => this.tick(), 30000);

        this.scroller.addEventListener('scroll', () => {
            this.root.classList.toggle('is-scrolled', this.scroller.scrollTop > this.pinned.offsetHeight);
        }, { passive: true });

        this.root.addEventListener('click', (e) => this.click(e));
        this.root.addEventListener('keydown', (e) => this.keydown(e));
        this.root.addEventListener('pointerover', (e) => this.placeTooltip(e));
        this.root.addEventListener('focusin', (e) => this.placeTooltip(e));
    }

    click(e) {
        const tab = e.target.closest('[data-lane]');
        if (tab) return this.choose(tab.dataset.lane);

        const row = e.target.closest('[data-id]');
        if (!row || e.target.closest('a')) return;
        e.stopPropagation();

        const signal = this.signals.get(row.dataset.id);
        const button = e.target.closest('button');

        if (button?.dataset.status) {
            this.say('');
            this.move(signal, button.dataset.status);
        } else if (button || !row.matches('.incident')) {
            this.open(signal);
        }
    }

    keydown(e) {
        if (e.target.matches('[role="tab"]')) {
            const lanes = Object.keys(Table.TABS);
            const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (step) this.choose(lanes.at((lanes.indexOf(this.lane) + step) % lanes.length));
            return;
        }

        const row = e.target.closest('[data-id]');
        if (!row) return;

        const sibling = { ArrowDown: 'nextElementSibling', j: 'nextElementSibling', ArrowUp: 'previousElementSibling', k: 'previousElementSibling' }[e.key];
        if (sibling) {
            e.preventDefault();
            row[sibling]?.focus();
        }
        if (e.key === 'Enter' && e.target === row) this.open(this.signals.get(row.dataset.id));
    }

    // Tooltips open upward, where the sticky tabs would cover the top row's
    placeTooltip(e) {
        const button = e.target.closest('.row-actions button');
        if (!button) return;

        const room = button.getBoundingClientRect().top - this.head.getBoundingClientRect().bottom;
        button.classList.toggle('is-tip-below', room < Table.TOOLTIP_ROOM);
    }

    show(lane) {
        this.lane = lane;
        for (const name in Table.TABS) {
            this.tabs[name].setAttribute('aria-selected', name === lane);
            this.tabs[name].tabIndex = name === lane ? 0 : -1;
            this.lists[name].parentElement.hidden = name !== lane;
        }
    }

    choose(lane) {
        this.say('');
        this.show(lane);
        this.tabs[lane].focus({ preventScroll: true });

        // To the top of the list, but not back up to the incidents
        this.scroller.scrollTop = Math.min(this.scroller.scrollTop, this.pinned.offsetHeight);
    }

    say(text) {
        this.notice.textContent = text;
    }

    // Handled by the signal sidebar, which loads and shows itself
    open({ account, id }) {
        document.dispatchEvent(new CustomEvent('signal:open', { detail: { account, id } }));
    }

    // Called from outside: reset() when the account changes, reload() after that and every minute
    reset() {
        this.run++;
        this.incidents.clear();
        this.findings.clear();
        this.drawn = {};
        this.revealed = false;

        const ghosts = [280, 240, 300, 220].map((width, i) => `
            <li class="row is-ghost" style="opacity:${1 - i * 0.25}" aria-hidden="true">
                <span class="avatar"></span><i style="width:${width}px"></i>
            </li>`).join('');

        for (const lane in this.lists) {
            this.pending.add(lane);
            this.lists[lane].innerHTML = lane === 'incidents' ? '' : ghosts;
        }

        this.say('');
        this.show('advisories');
        this.scroller.scrollTop = 0;
        this.schedule();
    }

    async reload() {
        const now = new Date();
        const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

        await Promise.all([
            this.load('status=O', ['incidents', 'advisories']),
            this.load(`date=${month}`, ['accepted', 'resolved']),
        ]);
    }

    async load(filter, lanes) {
        const run = this.run;
        await this.api.signals.list(filter, new CustomEvent('signal:account'));   // fires once per signal
        if (run !== this.run) return;

        lanes.forEach(lane => this.pending.delete(lane));
        this.schedule();
    }

    track(signal) {
        this.state.track(signal);
        this.schedule();
    }

    // Shows the new status at once. Moves of the same signal are sent in order, and only the last one's result is kept
    async move(signal, status) {
        const key = Table.key(signal);
        const request = Promise.allSettled([this.moves.get(key)]).then(() => this.api.signals.patch(signal.id, { status }));

        this.moves.set(key, request);
        this.track({ ...signal, status, updated: new Date().toISOString() });

        const [{ value, reason }] = await Promise.allSettled([request]);
        if (reason) console.error('status update failed', reason);
        if (this.moves.get(key) !== request) return;

        this.moves.delete(key);
        this.track(reason ? signal : value);
        if (reason && signal.account === this.state.account()) this.say(`Couldn't update “${signal.asset || signal.name}”. Try again.`);
    }

    // The agent's latest finding: not a person's note, the source's own update, or the backend's status log
    async loadFinding(signal) {
        const key = Table.key(signal);
        const last = this.findings.get(key);
        if (last?.updated === signal.updated && Date.now() - last.at < Table.FINDING_TTL) return;

        const entry = { updated: signal.updated, at: Date.now(), text: last?.text };
        this.findings.set(key, entry);

        try {
            const updates = await this.api.signals.get(signal.id) ?? [];   // oldest first
            entry.text = updates.findLast(({ source, value }) =>
                !source?.includes('@') && source !== signal.source && !/^\s*updated status to:\s*\w+\W*$/i.test(value ?? ''))?.value;
            this.schedule();
        } catch (err) {
            console.error('finding failed to load', err);
        }
    }

    // An incident leaves OR while the agent works on it, but stays pinned until the backend settles it
    isIncident(signal) {
        const key = Table.key(signal);
        const pinned = signal.status === 'OR' || (signal.status.startsWith('R') && this.incidents.has(key));

        this.incidents[pinned ? 'add' : 'delete'](key);
        return pinned;
    }

    static isThisMonth(signal) {
        const now = new Date();
        const date = new Date(Workspace.time(signal.updated));
        return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
    }

    schedule() {
        this.frame ??= requestAnimationFrame(() => {
            this.frame = null;
            this.render();
        });
    }

    render() {
        const lanes = this.sort(Object.values(this.state.signals[this.state.account()] ?? {}));
        this.signals = new Map(Object.values(lanes).flat().map(s => [String(s.id), s]));

        for (const lane in lanes) {
            const loading = this.pending.has(lane);
            const count = this.tabs[lane]?.lastElementChild;

            count?.classList.toggle('is-pending', loading);
            if (loading) continue;
            if (count) count.textContent = lanes[lane].length.toLocaleString();
            this.draw(lane, this.rows(lane, lanes[lane]));
        }

        const loading = this.pending.has('incidents');
        this.calm.hidden = loading || lanes.incidents.length > 0;
        if (loading) return;

        this.onIncident(lanes.incidents.length > 0);
        lanes.incidents.forEach(s => this.loadFinding(s));
        this.reveal();
    }

    sort(signals) {
        const risk = s => Workspace.risk(s)?.risk.value ?? -1;
        const newest = (a, b) => Workspace.time(b.updated) - Workspace.time(a.updated);

        const incidents = signals.filter(s => this.isIncident(s));
        const advisories = signals.filter(s => /^(OB|R)/.test(s.status) && !incidents.includes(s));
        const closed = signals.filter(s => s.status.startsWith('C') && Table.isThisMonth(s)).sort(newest);

        return {
            incidents: incidents.sort((a, b) => risk(b) - risk(a) || Workspace.time(a.created) - Workspace.time(b.created)),
            advisories: advisories.sort((a, b) => risk(b) - risk(a) || newest(a, b)),
            accepted: closed.filter(s => s.status === 'CR'),
            resolved: closed.filter(s => s.status !== 'CR'),
        };
    }

    rows(lane, signals) {
        if (lane === 'incidents') return signals.map((s, i) => this.incident(s, i, signals.length)).join('');
        if (signals.length) return signals.map(s => lane === 'advisories' ? this.advisory(s) : this.closed(s)).join('');

        return `
            <li class="empty">
                <span class="material-symbols-outlined" aria-hidden="true">verified_user</span>
                <h3>${Table.TABS[lane].empty}</h3>
            </li>`;
    }

    // Replaces a list only when its HTML changed, then restores focus: same button, else same row, else the row now in its place
    draw(lane, html) {
        if (html === this.drawn[lane]) return;
        this.drawn[lane] = html;

        const list = this.lists[lane];
        const focused = list.contains(document.activeElement) ? document.activeElement : null;
        const row = focused?.closest('[data-id]');
        const index = [...list.children].indexOf(row);
        const button = row ? [...row.querySelectorAll('button')].indexOf(focused) : -1;

        list.innerHTML = html;
        if (lane === 'incidents') this.tick();
        if (!row) return;

        const same = [...list.children].find(li => li.dataset.id === row.dataset.id);
        const target = same?.querySelectorAll('button')[button] ?? same ?? list.children[Math.min(index, list.children.length - 1)];
        target?.focus({ preventScroll: !!same });
    }

    // Kept out of the row HTML, or every passing minute would count as a change in draw()
    tick() {
        this.lists.incidents.querySelectorAll('[data-ago]').forEach(el => {
            const ms = Date.now() - Workspace.time(el.dataset.ago);
            el.textContent = ms < 60000 ? 'just now' : `${Table.span(ms)} ago`;
        });
    }

    reveal() {
        if (this.revealed || this.pending.has('advisories')) return;
        this.revealed = true;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const shown = [...this.lists.incidents.children, ...this.lists[this.lane].children];
        shown.slice(0, 14).forEach((li, i) => li.animate(
            [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
            { duration: 280, delay: i * 28, easing: 'ease-out', fill: 'backwards' },
        ));
    }

    static span(ms) {
        const m = Math.max(0, Math.round(ms / 60000));
        if (m < 60) return `${m}m`;
        if (m < 1440) return `${Math.floor(m / 60)}h ${m % 60}m`;
        return `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`;
    }

    // Plain text from an update or signal: JSON's description, or the first paragraph of markdown
    static brief(value) {
        try {
            const json = JSON.parse(value);
            if (json && typeof json === 'object') return json.description ?? '';
        } catch {
            // not JSON
        }

        const { content } = Object.assign(document.createElement('template'), { innerHTML: Markdown.parse(value ?? '') });
        return (content.querySelector('p') ?? content).textContent.trim();
    }

    static avatar(source) {
        const esc = Workspace.esc;
        return `<img class="avatar" src="${esc(Workspace.avatar(source))}" alt="${esc(source)}" title="${esc(source)}" onerror="Workspace.agent(this)">`;
    }

    static mitre(signal) {
        const code = String(signal.metadata?.mitre ?? '').trim().toUpperCase();
        if (!/^T\d{4}(\.\d{3})?$/.test(code)) return '';

        const url = `https://attack.mitre.org/techniques/${code.replace('.', '/')}/`;
        return `<a href="${url}" target="_blank" rel="noopener" title="How this could be exploited, on MITRE ATT&amp;CK">${code}</a>`;
    }

    static calculation(signal) {
        const calc = Workspace.risk(signal);
        if (!calc) return '';

        const { impact, probability, risk } = calc;
        const esc = Workspace.esc;
        return `
            <span class="risk-calc">
                Impact <b>${esc(impact.text)}</b> × Probability <b>${esc(probability.text)}</b> =
                <span class="risk" data-risk="${risk.level}">Risk ${esc(risk.text)}</span>
            </span>`;
    }

    // The tooltip is drawn by table.css from aria-label
    static action(status, icon, label) {
        return `
            <button type="button" data-status="${status}" aria-label="${label}">
                <span class="material-symbols-outlined">${icon}</span>
            </button>`;
    }

    incident(signal, index, total) {
        const esc = Workspace.esc;
        const working = { R1: 'Investigating…', R2: 'Fixing…' }[signal.status];
        const brief = Table.brief(this.findings.get(Table.key(signal))?.text) || Table.brief(signal.value);

        return `
            <li class="incident" data-id="${esc(signal.id)}" tabindex="0">
                <p class="inc-tag">Active incident${total > 1 ? ` <span>${index + 1} of ${total}</span>` : ''}</p>
                <header class="inc-head">
                    ${Table.avatar(signal.source)}
                    <div class="inc-title">
                        <h3>${esc(signal.name)}</h3>
                        <p>
                            ${Table.calculation(signal)}
                            ${signal.asset ? `<span>${esc(signal.asset)}</span>` : ''}
                            <span>started <span data-ago="${esc(signal.created)}" title="${Workspace.date(signal.created, true)}"></span></span>
                            ${Table.mitre(signal)}
                            ${working ? `<span class="inc-working">${working}</span>` : ''}
                        </p>
                    </div>
                </header>
                ${brief ? `<p class="inc-brief">${esc(brief)}</p>` : ''}
                <div class="inc-actions">
                    <button type="button" class="is-primary">Review incident</button>
                    <button type="button" data-status="CR" ${working ? 'disabled' : ''}>Accept risk</button>
                    <button type="button" data-status="CH" ${working ? 'disabled' : ''}>Issue resolved</button>
                </div>
            </li>`;
    }

    row(signal, sub, end, working = false) {
        const esc = Workspace.esc;
        const risk = Workspace.risk(signal)?.risk;

        return `
            <li class="row ${working ? 'is-working' : ''}" data-id="${esc(signal.id)}" tabindex="0" aria-busy="${working}">
                ${Table.avatar(signal.source)}
                <div class="row-main">
                    <span class="row-name" title="${esc(signal.name)}">${esc(signal.name)}</span>
                    <span class="row-sub">${esc(sub)}</span>
                </div>
                <span class="row-risk" data-risk="${risk?.level}">${risk?.value != null ? `${esc(risk.text)} risk` : ''}</span>
                <div class="row-end">${end}</div>
            </li>`;
    }

    advisory(signal) {
        const sub = signal.asset?.toLowerCase() === signal.source?.toLowerCase() ? '' : signal.asset;
        const when = Workspace.date(signal.updated, true);

        if (signal.status.startsWith('R')) {
            return this.row(signal, sub, `<span class="row-working" title="Started ${when}">Working…</span>`, true);
        }

        const hours = (Date.now() - Workspace.time(signal.updated)) / Table.HOUR;
        const left = Math.ceil(Table.AUTOCLOSE - hours);
        const seen = hours < 24 ? 'Detected today' : left > 0 ? `Auto close in ${left}h` : 'Auto closing soon';

        return this.row(signal, sub, `
            <span class="row-note" title="Last detected ${when}">${seen}</span>
            <div class="row-actions">
                ${Table.action('CR', 'shield', 'Accept risk')}
                ${Table.action('CH', 'check', 'Issue resolved')}
                ${Table.action('R2', 'medical_services', 'Fix')}
            </div>`);
    }

    closed(signal) {
        const { label, icon } = Table.OUTCOMES[signal.status] ?? { label: 'Closed', icon: 'done' };
        const took = Table.span(Workspace.time(signal.updated) - Workspace.time(signal.created));

        return this.row(signal, signal.status === 'CR' ? signal.asset : `${signal.asset} · took ${took}`, `
            <span class="row-outcome" data-outcome="${Workspace.esc(signal.status)}"><span class="material-symbols-outlined">${icon}</span>${label}</span>
            <time class="row-note">${Workspace.date(signal.updated)}</time>
            <div class="row-actions">${Table.action('OB', 'replay', 'Reopen')}</div>`);
    }
}