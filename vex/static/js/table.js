/* The signal table under the console: four lanes as tabs, built inside #signal-section. */
class Table {
    static LANES = {
        active: {
            label: 'Incidents', empty: 'No incidents', icon: 'crisis_alert',
            about: 'Likely active threats. Each needs a decision: investigate, then resolve it or accept the risk.',
        },
        advisories: {
            label: 'Advisories', empty: 'No advisories', icon: 'lightbulb',
            about: "Weaknesses and suspicious activity that aren't active threats. Anything unseen for 4 days closes on its own.",
        },
        accepted: {
            label: 'Accepted risk', empty: 'No accepted risks', icon: 'shield',
            about: 'Signals your team reviewed this month and chose to live with.',
        },
        resolved: {
            label: 'Resolved', empty: 'No issues resolved', icon: 'task_alt',
            about: 'Closed this month, by your team or automatically once we could no longer reproduce them.',
        },
    };

    static OUTCOMES = {
        CV: { label: 'Autoclosed', icon: 'bolt' },
        CH: { label: 'Closed by human', icon: 'person' },
        CR: { label: 'Accepted', icon: 'shield' },
    };

    static EVENTS = {
        OR: 'Marked as an active threat',
        OB: 'Moved to advisories',
        CH: 'Resolved',
        CR: 'Risk accepted',
        CV: 'Auto-closed',
        R2: 'Investigation started',
        R3: 'Patch started',
    };

    static HOUR = 3600000;
    static AUTOCLOSE = 96;   // hours unseen before the backend closes an advisory
    static DETAIL_TTL = 60000;
    static INVESTIGATE = 'R2';
    static INVESTIGATE_POLL = 10000;
    static INVESTIGATE_LIMIT = 6 * 60000;

    constructor(state, root) {
        this.state = state;
        this.api = state.api;
        this.root = root;

        this.run = 0;
        this.pending = new Set(Object.keys(Table.LANES));
        this.signals = new Map();
        this.threats = [];
        this.details = new Map();
        this.jobs = new Map();
        this.drawn = {};
        this.expanded = new Map();
        this.unfolded = new Set();
        this.drafts = new Map();

        this.mount();
        this.listen();
        this.show('active');
    }

    mount() {
        const tools = this.root.querySelector('.lane-tools');
        const lanes = Object.entries(Table.LANES);

        this.root.innerHTML = `
            <header class="lane-bar">
                <div class="lane-tabs" role="tablist" aria-label="Signals">
                    ${lanes.map(([lane, { label }]) => `
                        <button type="button" role="tab" id="tab-${lane}" data-lane="${lane}" aria-controls="lane-${lane}" aria-describedby="about-${lane}">
                            ${label} <span class="lane-count">0</span>
                        </button>`).join('')}
                </div>
            </header>
            <div class="lane-scroll">
                <p class="lane-notice" role="status"></p>
                ${lanes.map(([lane, { label, icon, about }]) => `
                    <section id="lane-${lane}" role="tabpanel" aria-labelledby="tab-${lane}">
                        <p class="lane-about" id="about-${lane}" data-lane-tone="${lane}">
                            <span class="material-symbols-outlined" aria-hidden="true">${icon}</span>
                            <span><b>${label}</b>${about}</span>
                        </p>
                        <ol></ol>
                    </section>`).join('')}
            </div>`;

        const find = id => this.root.querySelector(id);
        const each = fn => Object.fromEntries(lanes.map(([lane]) => [lane, fn(lane)]));

        find('.lane-bar').append(tools);   // moved, not redrawn, so Import signal's click listener survives
        this.scroller = find('.lane-scroll');
        this.notice = find('.lane-notice');
        this.tabs = each(lane => find(`#tab-${lane}`));
        this.lists = each(lane => find(`#lane-${lane} ol`));
    }

    // ── lanes ──────────────────────────────────────────────────────

    show(lane) {
        this.lane = lane;

        for (const name in Table.LANES) {
            this.tabs[name].setAttribute('aria-selected', name === lane);
            this.tabs[name].tabIndex = name === lane ? 0 : -1;
            this.lists[name].parentElement.hidden = name !== lane;
        }
        this.notice.hidden = lane !== 'active';
        this.scroller.scrollTop = 0;
    }

    choose(lane) {
        this.revealed = true;   // a lane picked while loading sticks
        this.show(lane);
        this.tabs[lane].focus();
    }

    // ── data ───────────────────────────────────────────────────────

    reset() {
        this.run++;
        this.threats = [];
        this.details.clear();
        this.revealed = false;
        this.notice.replaceChildren();
        this.show('active');
        this.wait(Object.keys(Table.LANES));
    }

    // Open signals fill Incidents and Advisories; this month's signals fill Accepted risk and Resolved
    async reload() {
        const now = new Date();
        const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

        await Promise.all([
            this.load('status=O', ['active', 'advisories']),
            this.load(`date=${month}`, ['accepted', 'resolved']),
        ]);
    }

    async load(filter, lanes) {
        const run = this.run;
        await this.api.signals.list(filter, new CustomEvent('signal:account'));
        if (run !== this.run) return;

        lanes.forEach(lane => this.pending.delete(lane));
        this.schedule();
    }

    static thisMonth(signal) {
        const now = new Date();
        const date = new Date(Workspace.time(signal.updated));
        return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
    }

    // The signal sidebar is self-contained: it takes the signal's key and loads and shows itself
    open({ account, id }) {
        document.dispatchEvent(new CustomEvent('signal:open', { detail: { account, id } }));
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

    // ── incidents ──────────────────────────────────────────────────

    static key = signal => `${signal.account}:${signal.id}`;

    // The backend logs each status change as an update
    static statusOf = update => /^\s*updated status to:\s*(\w+)\W*$/i.exec(update.value ?? '')?.[1].toUpperCase();

    static isFinding = (signal, update) =>
        !Table.statusOf(update) && !update.source?.includes('@') && update.source !== signal.source;

    static results = updates => updates.filter(u => !Table.statusOf(u)?.startsWith('R')).length;

    async updates(id) {
        return (await this.api.signals.get(id) ?? []).sort((a, b) => Workspace.time(a.updated) - Workspace.time(b.updated));
    }

    patch(key, change) {
        this.details.set(key, { ...this.details.get(key), ...change });
        this.schedule();
    }

    async loadDetail(signal) {
        const key = Table.key(signal);
        const { busy, stamp, at } = this.details.get(key) ?? {};
        if (busy || (stamp === signal.updated && Date.now() - at < Table.DETAIL_TTL)) return;

        const run = this.run;
        const done = { busy: false, stamp: signal.updated, at: Date.now(), error: null };
        this.patch(key, { busy: true });

        try {
            done.updates = await this.updates(signal.id);
        } catch (err) {
            console.error('activity failed to load', err);
            done.error = "Couldn't load the latest activity. Retrying shortly.";
        }
        if (run === this.run) this.patch(key, done);
    }

    async note(signal) {
        const id = String(signal.id);
        const key = Table.key(signal);
        const text = this.drafts.get(id)?.trim();
        if (!text || this.details.get(key)?.sending) return;

        this.patch(key, { sending: true, error: null });
        try {
            const update = await this.api.signals.update(signal.id, text);
            this.drafts.delete(id);
            this.patch(key, { sending: false, updates: [...this.details.get(key)?.updates ?? [], update] });
        } catch (err) {
            console.error('update failed', err);
            this.patch(key, { sending: false, error: "Couldn't add that. Try again." });
        }
    }

    async investigate(signal) {
        const key = Table.key(signal);
        const job = { late: false };
        this.jobs.set(key, job);
        this.patch(key, { error: null });

        try {
            const seen = Table.results(await this.updates(signal.id));
            this.state.track(await this.api.signals.patch(signal.id, { status: Table.INVESTIGATE }));
            this.watch(signal, job, seen);
        } catch (err) {
            console.error('investigation failed to start', err);
            this.jobs.delete(key);
            this.patch(key, { error: "Couldn't start the investigation. Try again." });
        }
    }

    // Finished once there's a new result and the backend has restored the status
    async watch(signal, job, seen) {
        const key = Table.key(signal);
        const here = () => signal.account === this.state.account();
        const stop = Date.now() + Table.INVESTIGATE_LIMIT;

        while (Date.now() < stop) {
            await new Promise(resolve => setTimeout(resolve, Table.INVESTIGATE_POLL));
            if (this.jobs.get(key) !== job) return;
            if (!here()) continue;

            try {
                const updates = await this.updates(signal.id);
                if (Table.results(updates) <= seen) continue;

                this.patch(key, { updates });
                await this.reload();
            } catch (err) {
                console.error('investigation check failed', err);
                continue;
            }

            const current = this.state.signals[signal.account]?.[signal.id];
            if (here() && !current?.status.startsWith('R')) return this.finish(key, current);
        }

        job.late = true;
        this.schedule();
    }

    finish(key, signal) {
        this.jobs.delete(key);
        this.schedule();

        const [text, lane] = signal?.status === 'OB' ? ['moved to advisories', 'advisories']
            : signal?.status === 'CR' ? ['was accepted as a risk', 'accepted']
            : signal?.status.startsWith('C') ? ['was closed', 'resolved']
            : [];
        if (!lane) return;

        const link = Object.assign(document.createElement('button'), { type: 'button', textContent: 'View' });
        link.dataset.lane = lane;
        this.notice.replaceChildren(`Investigated again: “${signal.name}” ${text}. `, link);
    }

    // A threat leaves OR while it's investigated, whether that started here or elsewhere
    isThreat(signal) {
        const key = Table.key(signal);
        const running = signal.status.startsWith('R');

        if (running && !this.jobs.has(key) && this.threats.some(s => Table.key(s) === key)) {
            const job = { late: false };
            this.jobs.set(key, job);
            this.watch(signal, job, Table.results(this.details.get(key)?.updates ?? []));
        }
        if (!running && this.jobs.get(key)?.late) this.finish(key, signal);

        return signal.status === 'OR' || (running && this.jobs.has(key));
    }

    // ── render ─────────────────────────────────────────────────────

    schedule() {
        this.frame ??= requestAnimationFrame(() => {
            this.frame = null;
            this.render();
        });
    }

    render() {
        const all = Object.values(this.state.signals?.[this.state.account()] ?? {});
        const closed = all.filter(s => s.status.startsWith('C') && Table.thisMonth(s));
        const ended = s => Workspace.time(s.updated);

        const active = all.filter(s => this.isThreat(s));
        // Investigated or patched from Advisories: stays here, working, until the list reports its new status
        const working = s => s.status.startsWith('R') && !active.includes(s);

        const lanes = {
            active: active.sort((a, b) =>
                (b.metadata?.threat ?? 0) - (a.metadata?.threat ?? 0) || Workspace.time(a.created) - Workspace.time(b.created)),
            advisories: all.filter(s => s.status === 'OB' || working(s)).sort((a, b) => ended(b) - ended(a)),
            accepted: closed.filter(s => s.status === 'CR').sort((a, b) => ended(b) - ended(a)),
            resolved: closed.filter(s => s.status !== 'CR').sort((a, b) => ended(b) - ended(a)),
        };
        this.signals = new Map(Object.values(lanes).flat().map(s => [String(s.id), s]));

        if (!this.pending.has('active')) {
            this.threats = lanes.active;
            this.threats.forEach(s => this.loadDetail(s));
        }

        for (const lane in lanes) {
            if (this.pending.has(lane)) continue;
            this.tabs[lane].lastElementChild.textContent = lanes[lane].length.toLocaleString();
            this.draw(lane, this.rows(lane, lanes[lane]));
        }

        this.mark();
        this.reveal(lanes);
    }

    mark() {
        for (const lane in this.tabs) {
            this.tabs[lane].lastElementChild.classList.toggle('is-pending', this.pending.has(lane));
        }
    }

    wait(lanes) {
        const ghost = (width, i) => `
            <li class="row is-ghost" style="opacity:${1 - i * 0.25}" aria-hidden="true">
                <span class="avatar"></span><i style="width:${width}px"></i>
            </li>`;

        lanes.forEach(lane => {
            this.pending.add(lane);
            this.drawn[lane] = null;
            this.lists[lane].innerHTML = [280, 240, 300, 220].map(ghost).join('');
        });
        this.mark();
        this.schedule();
    }

    reveal(lanes) {
        if (this.revealed) return;

        const lane = Object.keys(Table.LANES).find(name => this.pending.has(name) || lanes[name].length) ?? 'active';
        if (this.pending.has(lane)) return;
        this.revealed = true;

        if (lane !== this.lane) this.show(lane);
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        [...this.lists[this.lane].children].slice(0, 14).forEach((li, i) => li.animate(
            [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
            { duration: 280, delay: i * 28, easing: 'ease-out', fill: 'backwards' },
        ));
    }

    rows(lane, signals) {
        if (!signals.length) {
            return `
                <li class="empty">
                    <span class="material-symbols-outlined">verified_user</span>
                    <h3>${Table.LANES[lane].empty}</h3>
                </li>`;
        }

        if (lane === 'active') {
            const ids = signals.map(s => String(s.id));
            if (!ids.some(id => this.expanded.has(id))) this.expanded.set(ids[0], true);
            return signals.map(s => this.incident(s)).join('');
        }

        if (lane === 'advisories') return signals.map(s => this.row(s, this.advisories(s))).join('');

        return signals.map(s => this.row(s, this.outcome(s))).join('');
    }

    // Redraws only on change, then puts focus and drafts back
    draw(lane, html) {
        if (html === this.drawn[lane]) return;
        this.drawn[lane] = html;

        const list = this.lists[lane];
        const focused = list.contains(document.activeElement) ? document.activeElement : null;
        const row = focused?.closest('[data-id]');
        const index = [...list.children].indexOf(row);
        const caret = [focused?.selectionStart, focused?.selectionEnd];

        list.innerHTML = html;
        list.querySelectorAll('textarea').forEach(el => el.value = this.drafts.get(el.closest('[data-id]').dataset.id) ?? '');

        if (lane === 'active') {
            this.tick();
            this.measure();
        }
        if (!row) return;

        const rows = [...list.querySelectorAll('[data-id]')];
        const same = rows.find(li => li.dataset.id === row.dataset.id);
        const control = [...same?.querySelectorAll('[data-do]') ?? []]
            .find(el => el.dataset.do === focused.dataset.do && el.dataset.arg === focused.dataset.arg);

        (control ?? same ?? rows[Math.min(index, rows.length - 1)])?.focus({ preventScroll: !!same });
        if (control?.matches('textarea')) control.setSelectionRange(...caret);
    }

    // Ages are filled in here so they don't count as a change in draw()
    tick() {
        this.lists.active.querySelectorAll('[data-ago]').forEach(el => {
            const ms = Date.now() - Workspace.time(el.dataset.ago);
            el.textContent = ms < 60000 ? 'just now' : `${Table.span(ms)} ago`;
        });
    }

    measure() {
        this.lists.active.querySelectorAll('.fold:not(.is-open)').forEach(text => {
            if (!text.clientHeight) return;
            const cut = text.scrollHeight > text.clientHeight + 1;
            text.classList.toggle('is-cut', cut);
            text.nextElementSibling.hidden = !cut;
        });
    }

    // ── templates ──────────────────────────────────────────────────

    static span(ms) {
        const m = Math.max(0, Math.round(ms / 60000));
        if (m < 60) return `${m}m`;
        if (m < 1440) return `${Math.floor(m / 60)}h ${m % 60}m`;
        return `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`;
    }

    static stamp(v) {
        const date = new Date(Workspace.time(v));
        const year = date.getFullYear() === new Date().getFullYear() ? undefined : 'numeric';
        return date.toLocaleString(undefined, { year, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    }

    static technique(signal) {
        const code = String(signal.metadata?.mitre ?? '').trim().toUpperCase();
        return /^T\d{4}(\.\d{3})?$/.test(code) ? code : null;
    }

    static attack(code) {
        return `https://attack.mitre.org/techniques/${code.replace('.', '/')}/`;
    }

    static json(text) {
        try {
            const value = JSON.parse(text);
            return typeof value === 'object' && value ? JSON.stringify(value, null, 2) : null;
        } catch {
            return null;
        }
    }

    static avatar(source) {
        const esc = Workspace.esc;
        return `<img class="avatar" src="${esc(Workspace.avatar(source))}" alt="${esc(source)}" title="${esc(source)}" onerror="Workspace.agent(this)">`;
    }

    row(signal, { sub = signal.asset, end, working = false }) {
        const esc = Workspace.esc;

        return `
            <li class="row ${working ? 'is-working' : ''}" data-id="${esc(signal.id)}" tabindex="0" ${working ? 'aria-busy="true"' : ''}>
                ${Table.avatar(signal.source)}
                <div class="row-main">
                    <span class="row-name" title="${esc(signal.name)}">${esc(signal.name)}</span>
                    <span class="row-sub">${esc(sub)}</span>
                </div>
                ${end}
            </li>`;
    }

    advisories(signal) {
        const sub = signal.asset?.toLowerCase() === signal.source?.toLowerCase() ? '' : signal.asset;

        // Investigate and Patch don't close the signal: it works until the list reports a new status
        if (signal.status.startsWith('R')) {
            return {
                sub,
                working: true,
                end: `
                    <span class="row-working" title="Started ${Workspace.date(signal.updated, true)}">
                        <span class="row-spinner" aria-hidden="true"></span>Working…
                    </span>`,
            };
        }

        const hours = (Date.now() - Workspace.time(signal.updated)) / Table.HOUR;
        const left = Math.ceil(Table.AUTOCLOSE - hours);
        const seen = hours < 24 ? 'Last seen today' : left > 0 ? `Auto close in ${left}h` : 'Auto closing soon';

        // Tooltips come from aria-label in CSS (no title, so they don't double up with the browser's)
        const button = (status, icon, label) => `
            <button type="button" data-do="move" data-arg="${status}" aria-label="${label}">
                <span class="material-symbols-outlined">${icon}</span>
            </button>`;

        return {
            sub,
            end: `
                <span class="row-note" title="Last seen ${Workspace.date(signal.updated, true)}">${seen}</span>
                <div class="row-actions">
                    ${button('CR', 'shield', 'Accept risk')}${button('CH', 'check', 'Issue resolved')}
                </div>`,
        };
    }

    outcome(signal) {
        const { label, icon } = Table.OUTCOMES[signal.status] ?? { label: 'Closed', icon: 'done' };
        const took = Table.span(Workspace.time(signal.updated) - Workspace.time(signal.created));

        return {
            sub: signal.status === 'CR' ? signal.asset : `${signal.asset} · took ${took}`,
            end: `
                <span class="row-outcome" data-status="${Workspace.esc(signal.status)}"><span class="material-symbols-outlined">${icon}</span>${label}</span>
                <time class="row-note">${Workspace.date(signal.updated)}</time>`,
        };
    }

    incident(signal) {
        const esc = Workspace.esc;
        const id = String(signal.id);
        const job = this.jobs.get(Table.key(signal));
        const detail = { ...this.details.get(Table.key(signal)), running: job && !job.late, late: job?.late };
        const many = this.threats.length > 1;
        const open = !many || this.expanded.get(id);
        const off = detail.running ? 'disabled' : '';
        const risk = Workspace.risk(signal.metadata?.threat);
        const mitre = Table.technique(signal);

        return `
            <li class="incident ${open ? 'is-open' : ''}" data-id="${esc(id)}" tabindex="0">
                <header class="inc-head" ${many ? 'data-do="expand"' : ''}>
                    ${Table.avatar(signal.source)}
                    <div class="inc-title">
                        <h3>${esc(signal.name)}</h3>
                        <p>
                            ${risk ? `<span class="risk" data-risk="${risk.level}" title="${risk.label}">${risk.pct}% likely malicious</span>` : ''}
                            <span>${esc(signal.asset)}</span>
                            <span>started <span data-ago="${esc(signal.created)}" title="${Workspace.date(signal.created, true)}"></span></span>
                            ${mitre ? `<a href="${Table.attack(mitre)}" target="_blank" rel="noopener" title="How this could be exploited, on MITRE ATT&amp;CK">${mitre}</a>` : ''}
                        </p>
                    </div>
                    ${open ? `
                        <div class="inc-actions">
                            <button type="button" class="is-quiet" data-do="investigate" ${off}>
                                <span class="material-symbols-outlined">refresh</span>${detail.updates?.length ? 'Re-run' : 'Run'} investigation
                            </button>
                            <button type="button" data-do="move" data-arg="CR" ${off}>Accept risk</button>
                            <button type="button" class="is-primary" data-do="move" data-arg="CH" ${off}>Issue resolved</button>
                        </div>` : ''}
                    ${many ? `
                        <button type="button" class="inc-chevron" data-do="expand" aria-expanded="${!!open}" aria-label="${open ? 'Collapse' : 'Expand'}">
                            <span class="material-symbols-outlined">expand_more</span>
                        </button>` : ''}
                </header>
                ${open ? `
                    <div class="inc-body">
                        <div class="inc-main">
                            ${this.finding(signal, detail)}
                            ${this.original(signal)}
                        </div>
                        ${this.timeline(signal, detail)}
                    </div>` : ''}
            </li>`;
    }

    fold(key, html, kind = 'markdown') {
        const open = this.unfolded.has(key);

        return `
            <div class="fold ${kind} ${open ? 'is-open' : ''}">${html}</div>
            <button type="button" class="fold-more" data-do="unfold" data-arg="${Workspace.esc(key)}" ${open ? '' : 'hidden'}>${open ? 'Show less' : 'Show more'}</button>`;
    }

    text(key, value) {
        const json = Table.json(value);
        if (!json) return this.fold(key, Markdown.parse(value ?? ''));

        const esc = Workspace.esc;
        const lines = json.split('\n').map(line => {
            const [, indent, name, rest] = /^(\s*)("(?:[^"\\]|\\.)*":)(.*)$/.exec(line) ?? [];
            return name ? `${indent}<i>${esc(name)}</i>${esc(rest)}` : esc(line);
        });
        return this.fold(key, lines.join('\n'), 'is-json');
    }

    finding(signal, { updates, error, running, late }) {
        const esc = Workspace.esc;
        const index = updates?.findLastIndex(u => Table.isFinding(signal, u)) ?? -1;
        const latest = updates?.[index];
        const problem = error ?? (late && 'This investigation is taking longer than usual.');
        const none = !updates ? 'Loading…'
            : running ? 'Investigating now. The finding will appear here, usually in under 5 minutes.'
            : 'No finding yet. Run an investigation to find out what happened.';

        return `
            <section class="inc-finding">
                <h4>Latest update ${latest ? `<span>${esc(latest.source)}, ${Table.stamp(latest.updated)}</span>` : ''}</h4>
                ${problem ? `<p class="inc-error" role="alert">${esc(problem)}</p>` : ''}
                ${latest ? this.text(`${signal.id}:${index}`, latest.value) : problem ? '' : `<p class="inc-none">${none}</p>`}
            </section>`;
    }

    original(signal) {
        return signal.value ? `
            <section class="inc-original">
                <h4>Original signal <span>${Workspace.esc(signal.source)}</span></h4>
                ${this.text(`${signal.id}:original`, signal.value)}
            </section>` : '';
    }

    timeline(signal, { updates = [], running, sending }) {
        const last = updates.findLastIndex(u => Table.isFinding(signal, u));
        let started;

        const steps = updates.map((update, i) => {
            const at = update.updated;
            const status = Table.statusOf(update);
            if (status) {
                if (status.startsWith('R')) started = at;
                return this.step({ at, kind: 'event', title: Table.EVENTS[status] ?? `Status changed to ${status}` });
            }

            const body = i === last ? '' : this.text(`${signal.id}:${i}`, update.value);
            if (!Table.isFinding(signal, update)) {
                return this.step({ at, kind: 'note', title: update.source, mark: Table.avatar(update.source), body });
            }

            const took = started && `took ${Table.span(Workspace.time(at) - Workspace.time(started))}`;
            started = null;
            return this.step({ at, kind: 'finding', title: 'Investigation finished', by: [update.source, took].filter(Boolean).join(', '), body });
        });

        const off = sending ? 'disabled' : '';
        return `
            <section class="inc-timeline">
                <h4>Timeline</h4>
                <ol>
                    ${this.step({ at: signal.created, kind: 'start', title: 'Signal detected', by: signal.source })}
                    ${steps.join('')}
                    ${running ? this.step({ kind: 'live', title: 'Investigating…', by: 'usually under 5 minutes' }) : ''}
                    <li class="step" data-kind="new">
                        <time></time>
                        <span class="step-mark"></span>
                        <form>
                            <textarea rows="1" data-do="note" placeholder="Add update" aria-label="Add update" ${off}></textarea>
                            <button type="submit" ${off}>${sending ? 'Adding…' : 'Add'}</button>
                        </form>
                    </li>
                </ol>
            </section>`;
    }

    step({ at, kind, title, by = '', mark = '', body = '' }) {
        const esc = Workspace.esc;

        return `
            <li class="step" data-kind="${kind}">
                <time ${at ? `title="${Workspace.date(at, true)}"` : ''}>${at ? Table.stamp(at) : ''}</time>
                <span class="step-mark">${mark}</span>
                <div>
                    <p><b>${esc(title)}</b> <span>${esc(by)}</span></p>
                    ${body}
                </div>
            </li>`;
    }

    // ── events ─────────────────────────────────────────────────────

    listen() {
        document.addEventListener('signal:account', ({ signal }) => {
            this.state.track(signal);
            this.schedule();
        });

        setInterval(() => this.tick(), 30000);
        new ResizeObserver(() => this.measure()).observe(this.lists.active);

        this.scroller.addEventListener('scroll', () => {
            this.root.classList.toggle('is-scrolled', this.scroller.scrollTop > 0);
        }, { passive: true });

        this.scroller.addEventListener('input', (e) => this.drafts.set(e.target.closest('[data-id]').dataset.id, e.target.value));

        this.scroller.addEventListener('submit', (e) => {
            e.preventDefault();
            this.note(this.signals.get(e.target.closest('[data-id]').dataset.id));
        });

        this.root.addEventListener('click', (e) => this.click(e));
        this.root.addEventListener('keydown', (e) => this.keydown(e));
    }

    click(e) {
        const tab = e.target.closest('[data-lane]');
        if (tab) return this.choose(tab.dataset.lane);

        const row = e.target.closest('[data-id]');
        if (!row || e.target.closest('a')) return;
        e.stopPropagation();

        const signal = this.signals.get(row.dataset.id);
        const control = e.target.closest('[data-do]');
        if (control) return this.act(control.dataset.do, signal, control.dataset.arg);
        if (this.lane !== 'active') this.open(signal);
    }

    act(action, signal, arg) {
        const id = String(signal.id);

        if (action === 'move') this.move(signal, arg);
        if (action === 'investigate') this.investigate(signal);
        if (action === 'expand' && this.threats.length > 1) this.expanded.set(id, !this.expanded.get(id));
        if (action === 'unfold') this.unfolded.has(arg) ? this.unfolded.delete(arg) : this.unfolded.add(arg);
        this.schedule();
    }

    keydown(e) {
        if (e.target.matches('[role="tab"]')) {
            const lanes = Object.keys(Table.LANES);
            const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
            if (step) this.choose(lanes.at((lanes.indexOf(this.lane) + step) % lanes.length));
            return;
        }

        const row = e.target.closest('[data-id]');
        if (!row) return;

        const signal = this.signals.get(row.dataset.id);
        if (e.target.matches('textarea')) {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) this.note(signal);
            return;
        }

        const step = { ArrowDown: 'nextElementSibling', j: 'nextElementSibling', ArrowUp: 'previousElementSibling', k: 'previousElementSibling' }[e.key];
        if (step) {
            e.preventDefault();
            row[step]?.focus();
        }
        if (e.key === 'Enter' && e.target === row) this.lane === 'active' ? this.act('expand', signal) : this.open(signal);
    }
}