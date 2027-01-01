class SignalSidebar {
    static WORKING = { R1: "Investigating", R2: "Patching" };
    static INCIDENT = "OR";
    static POLL = 5000;

    static emit = (name) => document.dispatchEvent(new CustomEvent(name));
    static close = () => document.querySelector("site-overlay").click();
    static isData = (value) => value !== null && typeof value === "object" && Object.keys(value).length > 0;

    constructor(state) {
        this.state = state;
        this.api = state.api;
        this.version = 0;

        const find = (id) => document.getElementById(id);
        this.sidebar = find("signal-sidebar");
        this.label = find("signal-label");
        this.calc = find("signal-calc");
        this.elapsed = find("war-elapsed");
        this.thread = find("signal-thread");
        this.list = find("updates");
        this.status = find("signal-status");
        this.form = find("reply-form");
        this.response = find("response");
        this.commands = find("commands");
        this.more = find("commands-more");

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
        this.commands.addEventListener("click", ({ target }) => {
            const { status, delete: remove } = target.closest("button")?.dataset ?? {};
            if (status) this.decide(status);
            if (remove) this.delete();
        });
        this.sidebar.addEventListener("click", ({ target }) => {
            if (!target.closest("summary")) this.more.open = false;
        });
        setInterval(() => this.tick(), 1000);
    }

    async open({ account, id }) {
        await SiteSpinner.withLoading(async () => {
            const log = await this.fetch(id);

            this.version++;
            this.signal = this.state.signals[account][id];
            this.log = [];
            this.incident = false;
            this.more.open = false;
            this.form.reset();
            this.render();
            this.renderThread(log);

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
            if (!this.form.checkVisibility({ visibilityProperty: true })) return;
            try {
                await this.refresh();
            } finally {
                this.poll();
            }
        }, SignalSidebar.POLL);
    }

    // Every local change raises this.version, so a response requested before the change is dropped.
    // Mid-save the server may still have the old status, so sync() is given no version to match.
    async refresh() {
        const { id } = this.signal;
        const { version } = this;
        this.polled = this.saving ? null : version;

        const today = new Date().toISOString().slice(0, 10);
        await this.api.signals.list(`date=${today}`, new CustomEvent("signal:latest"));
        const log = await this.fetch(id);

        if (version === this.version) this.renderThread(log);
    }

    sync(signal) {
        const current = signal.id === this.signal?.id;
        if (current && this.polled !== this.version) return;

        if (current && signal.status !== this.signal.status) this.apply(signal);
        else this.state.track(signal);
    }

    apply(signal) {
        this.state.track(signal);
        this.signal = signal;
        this.render();
        SignalSidebar.emit("page:reload");
    }

    render() {
        this.label.textContent = this.label.title = this.signal.name || "Signal";
        this.renderStatus();
        this.renderRisk();
        this.tick();
    }

    renderStatus() {
        const { WORKING, INCIDENT } = SignalSidebar;
        const { status } = this.signal;

        this.incident = status === INCIDENT || (this.incident && status.startsWith("R"));
        this.sidebar.classList.toggle("is-incident", this.incident);
        this.sidebar.dataset.status = status;
        this.status.textContent = WORKING[status] ?? "";

        for (const button of this.commands.querySelectorAll("[data-on], [data-off]")) {
            const { on, off } = button.dataset;
            button.hidden = on ? !on.includes(status) : off.includes(status);
        }
    }

    renderRisk() {
        const calc = Workspace.risk(this.signal);
        this.calc.hidden = !calc;

        for (const name in calc) {
            const factor = document.getElementById(`signal-${name}`);
            factor.querySelector(".calc-value").textContent = calc[name].text;
            factor.dataset.level = calc[name].level;
        }
    }

    // Appends only what's new, so polling never disturbs the reader's selection or place
    renderThread(log) {
        const { scrollHeight, scrollTop, clientHeight } = this.thread;
        const following = scrollTop === this.shownAt || scrollHeight - scrollTop - clientHeight < 40;

        const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
        const kept = this.log.every((update, i) => same(update, log[i])) ? this.log.length : 0;
        if (kept && kept === log.length) return;
        if (!kept) this.list.replaceChildren();

        this.log = log;
        this.list.append(...log.slice(kept).map((update) => this.renderUpdate(update)));
        if (following) this.showLatest();
    }

    renderUpdate({ source, value, updated }) {
        const li = document.createElement("li");
        li.innerHTML = `
            <img class="avatar" alt="">
            <div class="meta"><span class="sender"></span><time class="timestamp"></time></div>
            <div class="body markdown"></div>`;

        const [avatar, sender, time, body] = li.querySelectorAll(".avatar, .sender, .timestamp, .body");
        avatar.onerror = () => Workspace.agent(avatar);
        avatar.src = Workspace.avatar(source);
        sender.textContent = source === APP.investigator ? "Investigator" : source;
        time.dateTime = updated ?? "";
        time.textContent = Workspace.date(updated, true);

        const data = SignalSidebar.parse(value);
        if (data) body.append(SignalSidebar.renderData(data));
        else body.innerHTML = Markdown.parse(value ?? "");

        for (const pre of body.querySelectorAll("pre")) {
            const quoted = SignalSidebar.parse(pre.textContent);
            if (quoted) pre.replaceWith(SignalSidebar.renderData(quoted));
        }
        return li;
    }

    static renderData(data) {
        const list = document.createElement("dl");
        list.className = "signal-data";

        for (const [key, value] of Object.entries(data)) {
            const nested = SignalSidebar.isData(value);
            const dt = list.appendChild(document.createElement("dt"));
            const dd = list.appendChild(document.createElement("dd"));

            dt.textContent = key;
            dd.classList.toggle("is-nested", nested);
            if (nested) dd.append(SignalSidebar.renderData(value));
            else dd.textContent = typeof value === "string" && value ? value : JSON.stringify(value);
        }
        return list;
    }

    static parse(text) {
        try {
            const value = JSON.parse(text);
            return SignalSidebar.isData(value) ? value : null;
        } catch {
            return null;
        }
    }

    showLatest() {
        const latest = this.list.lastElementChild;
        if (!latest) return;

        const top = (el) => el.getBoundingClientRect().top;
        this.thread.scrollTop += top(latest) - top(this.thread);
        this.shownAt = this.thread.scrollTop;
    }

    tick() {
        if (this.incident) this.elapsed.textContent = SignalSidebar.duration(this.signal.created);
    }

    static duration(since) {
        const elapsed = Math.max(0, Date.now() - new Date(since)) || 0;
        const days = Math.floor(elapsed / 86400000);
        const clock = new Date(elapsed).toISOString().slice(11, 19);
        return days ? `${days}d ${clock}` : clock;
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
                this.status.textContent = "Not saved";
            }
            throw error;
        }
        if (this.signal.id !== id) return;

        this.version++;
        this.renderStatus();
        this.renderThread([...this.log, update]);
        this.showLatest();
    }

    async decide(status) {
        const saved = await this.save(status);
        if (saved && status.startsWith("C")) SignalSidebar.close();
    }

    // Shows the new status at once and reverts if it fails. Returns false if a newer change replaced it
    async save(status) {
        const previous = this.signal;
        const next = { ...previous, status };
        this.signal = this.saving = next;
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
                this.render();
                this.status.textContent = "Not saved";
            }
            throw error;
        } finally {
            if (this.saving === next) this.saving = null;
        }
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