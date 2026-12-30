/* The signal sidebar: one signal's thread, and the commands that act on it.
   Opens on 'signal:open' (detail: { account, id }). Status codes are listed at the top of table.js. */
class SignalSidebar {
    static WORKING = { R1: "investigating", R2: "patching" };   // other statuses show no word
    static INCIDENT = "OR";
    static POLL = 5000;

    static emit = (name) => document.dispatchEvent(new CustomEvent(name));
    static close = () => document.querySelector("site-overlay").click();
    static isData = (value) => value !== null && typeof value === "object" && Object.keys(value).length > 0;

    constructor(state) {
        this.state = state;
        this.api = state.api;

        const find = (id) => document.getElementById(id);
        this.sidebar = find("signal-sidebar");
        this.label = find("signal-label");
        this.calc = find("signal-calc");
        this.factors = { impact: find("signal-impact"), probability: find("signal-probability"), risk: find("signal-risk") };
        this.elapsed = find("war-elapsed");
        this.thread = this.sidebar.querySelector(".thread");
        this.updates = find("updates");
        this.commands = find("commands");
        this.more = find("commands-more");
        this.status = find("signal-status");
        this.time = find("signal-time");
        this.form = find("reply-form");
        this.response = find("response");
        this.version = 0;   // goes up with every local change, so older responses can be dropped

        document.addEventListener("signal:open", ({ detail }) => this.open(detail));
        document.addEventListener("signal:latest", ({ signal }) => this.sync(signal));
        this.form.addEventListener("submit", (e) => {
            e.preventDefault();
            this.note();
        });
        this.response.addEventListener("keydown", (e) => {
            if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
            e.preventDefault();
            this.note();
        });
        this.sidebar.addEventListener("click", ({ target }) => {
            if (!target.closest("summary")) this.more.open = false;
        });
        this.commands.addEventListener("click", ({ target }) => {
            const { status, delete: remove } = target.closest("button")?.dataset ?? {};
            if (status) this.decide(status);
            if (remove) this.delete();
        });
        setInterval(() => this.tick(), 1000);
    }

    async open({ account, id }) {
        await SiteSpinner.withLoading(async () => {
            const log = await this.fetch(id);

            this.version++;
            this.signal = this.state.signals[account][id];
            this.log = log;
            this.incident = false;
            this.workStarted = null;
            delete this.sidebar.dataset.status;
            this.more.open = false;
            this.form.reset();
            this.render();
            this.renderThread();

            this.sidebar.show();
            this.showLatest();
            this.poll();
        });
        SignalSidebar.emit("page:reload");
    }

    async fetch(id) {
        const updates = await this.api.signals.get(id);
        return updates.sort((a, b) => new Date(a.updated) - new Date(b.updated));
    }

    poll() {
        clearTimeout(this.timer);
        this.timer = setTimeout(async () => {
            if (!this.form.checkVisibility({ visibilityProperty: true })) return;   // closed
            try {
                await this.refresh();
            } finally {
                this.poll();
            }
        }, SignalSidebar.POLL);
    }

    async refresh() {
        const { id } = this.signal;
        const version = (this.polled = this.saving ? null : this.version);   // mid-save, the server may have the old status

        // Today's list includes any signal being worked on; signal:latest hands each one to sync()
        const today = new Date().toISOString().slice(0, 10);
        await this.api.signals.list(`date=${today}`, new CustomEvent("signal:latest"));
        const log = await this.fetch(id);

        if (version !== this.version || JSON.stringify(log) === JSON.stringify(this.log)) return;
        this.log = log;
        this.renderThread();
    }

    render() {
        this.label.textContent = this.label.title = this.signal.name || "Signal";
        this.renderStatus();
        this.renderRisk();
        this.tick();
    }

    // signal.css styles the dock from data-status. Work is timed only if it started while the sidebar was open
    renderStatus() {
        const { WORKING, INCIDENT } = SignalSidebar;
        const { status } = this.signal;
        const previous = this.sidebar.dataset.status;
        const working = status.startsWith("R");

        // An incident stays one while it's being worked on
        this.incident = status === INCIDENT || (this.incident && working);
        this.sidebar.classList.toggle("is-incident", this.incident);

        if (status === previous) return;
        this.time.textContent = this.workStarted ? `${WORKING[previous] ?? previous} took ${this.worked()}` : "";
        this.status.textContent = WORKING[status] ?? "";
        this.sidebar.dataset.status = status;
        this.workStarted = previous && working ? Date.now() : null;
    }

    tick() {
        if (this.incident) this.elapsed.textContent = SignalSidebar.duration(this.signal.created);
        if (this.workStarted) this.time.textContent = this.worked();
        this.time.title = this.time.textContent;
    }

    worked() {
        return SignalSidebar.duration(this.workStarted).replace(/^00:/, "");
    }

    static duration(since) {
        const elapsed = Math.max(0, Date.now() - new Date(since)) || 0;
        const days = Math.floor(elapsed / 86400000);
        const clock = new Date(elapsed).toISOString().slice(11, 19);
        return days ? `${days}d ${clock}` : clock;
    }

    renderRisk() {
        const calc = Workspace.risk(this.signal);
        this.calc.hidden = !calc;

        for (const name in calc) {
            const factor = this.factors[name];
            factor.querySelector(".calc-value").textContent = calc[name].text;
            factor.dataset.level = calc[name].level;
        }
    }

    // Follows new messages unless the reader has scrolled away
    renderThread() {
        const { scrollHeight, scrollTop, clientHeight } = this.thread;
        const following = scrollTop === this.shownAt || scrollHeight - scrollTop - clientHeight < 40;

        const count = this.log.length;
        const divider = Object.assign(document.createElement("li"), { className: "replies", textContent: count === 1 ? "1 reply" : `${count} replies` });
        this.updates.replaceChildren(this.message(this.signal, this.signal.created));
        if (count) this.updates.append(divider, ...this.log.map((update) => this.message(update)));
        if (following) this.showLatest();
    }

    // A long message shows from its start; a short one lands at the end of the thread
    showLatest() {
        const top = (el) => el.getBoundingClientRect().top;
        this.thread.scrollTop += top(this.updates.lastElementChild) - top(this.thread);
        this.shownAt = this.thread.scrollTop;
    }

    message({ source, value, updated }, when = updated) {
        const li = document.createElement("li");
        li.innerHTML = `
            <img class="avatar" alt="">
            <div class="message">
                <div class="meta"><span class="sender"></span><time class="timestamp"></time></div>
                <div class="body markdown"></div>
            </div>`;

        const img = li.querySelector(".avatar");
        img.onerror = () => Workspace.agent(img);
        img.src = Workspace.avatar(source);
        li.querySelector(".sender").textContent = source === APP.investigator ? "Investigator" : source;
        Object.assign(li.querySelector("time"), { dateTime: when ?? "", textContent: Workspace.date(when, true) });

        const body = li.querySelector(".body");
        const data = SignalSidebar.json(value);
        if (data) body.append(SignalSidebar.data(data));
        else body.innerHTML = Markdown.parse(value ?? "");

        for (const pre of body.querySelectorAll("pre")) {
            const quoted = SignalSidebar.json(pre.textContent);
            if (quoted) pre.replaceWith(SignalSidebar.data(quoted));
        }
        return li;
    }

    static json(text) {
        try {
            const value = JSON.parse(text);
            return SignalSidebar.isData(value) ? value : null;
        } catch {
            return null;
        }
    }

    // JSON as rows of key and value, with nested data indented under its key
    static data(object) {
        const list = Object.assign(document.createElement("dl"), { className: "signal-data" });

        for (const [key, value] of Object.entries(object)) {
            const nested = SignalSidebar.isData(value);
            const dt = Object.assign(document.createElement("dt"), { textContent: key });
            const dd = Object.assign(document.createElement("dd"), { className: nested ? "is-nested" : `is-${typeof value}` });

            if (nested) dd.append(SignalSidebar.data(value));
            else dd.textContent = typeof value === "string" && value ? value : JSON.stringify(value);
            list.append(dt, dd);
        }
        return list;
    }

    async note() {
        const value = this.response.value.trim();
        if (!value) return;

        const { id } = this.signal;
        this.response.value = "";

        let update;
        try {
            update = await this.api.signals.update(id, value);
        } catch (error) {
            if (this.signal.id === id) {
                this.response.value ||= value;
                this.time.textContent = "not saved";
            }
            throw error;
        }

        if (this.signal.id !== id) return;   // another signal was opened meanwhile

        this.version++;
        this.time.textContent = "";
        this.log = [...this.log, update];
        this.renderThread();
        this.showLatest();
    }

    async decide(status) {
        const saved = await this.save(status);
        if (saved && status.startsWith("C")) SignalSidebar.close();
    }

    // Shows the new status at once, and reverts if it can't be saved. False if something newer replaced it meanwhile
    async save(status) {
        const previous = this.signal;
        const next = (this.signal = this.saving = { ...previous, status });
        this.version++;
        this.render();

        try {
            const signal = await this.api.signals.patch(previous.id, { status });
            if (this.signal !== next) {
                this.state.track(signal);
                return false;
            }
            this.version++;
            this.apply(signal);
            return true;
        } catch (error) {
            if (this.signal === next) {
                this.version++;
                this.signal = previous;
                this.workStarted = null;
                this.render();
                this.time.textContent = "not saved";
            }
            throw error;
        } finally {
            if (this.saving === next) this.saving = null;
        }
    }

    apply(signal) {
        this.state.track(signal);
        this.signal = signal;
        this.render();
        SignalSidebar.emit("page:reload");
    }

    sync(signal) {
        const current = signal.id === this.signal?.id;
        if (current && this.polled !== this.version) return;   // older than what's on screen

        if (current && signal.status !== this.signal.status) this.apply(signal);
        else this.state.track(signal);
    }

    async delete() {
        const { id, account } = this.signal;

        await SiteSpinner.withLoading(async () => {
            await this.api.signals.delete(id);
            this.version++;
            delete this.state.signals[account][id];
            SignalSidebar.emit("page:reset");
            SignalSidebar.close();
        });
    }
}