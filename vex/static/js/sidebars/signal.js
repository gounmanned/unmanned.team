/* The signal sidebar: one signal's thread of updates, with next steps (investigate, fix, close).
   Self-contained: it opens itself for a 'signal:open' event (detail: { account, id }), and opens blank
   from "Import signal" (workspace.js calls reload()) to create one. */
class SignalSidebar {
    static NEXT = { R2: "Run investigation", R3: "Fix" };   // agent actions while open; the first is primary
    static CLOSE = { CH: "Resolve", CR: "Accept risk" };
    static CLOSED_AS = { CH: "resolved", CR: "accepted risk", CV: "auto-closed" };

    static POLL = 3750;
    static SETTLE_TRIES = 8;   // about 30s for the backend to move the signal out of R2/R3

    static isOpen = (status) => !status.startsWith("C");
    static wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    static emit = (name) => document.dispatchEvent(new CustomEvent(name));
    static close = () => document.querySelector("site-overlay").click();

    static technique(signal) {
        const code = String(signal.metadata?.mitre ?? "").trim().toUpperCase();
        return /^T\d{4}(\.\d{3})?$/.test(code) ? code : null;
    }

    static attack(code) {
        return `https://attack.mitre.org/techniques/${code.replace(".", "/")}/`;
    }

    static json(text) {
        try {
            const value = JSON.parse(text);
            return typeof value === "object" && value ? JSON.stringify(value, null, 2) : null;
        } catch {
            return null;
        }
    }

    static button(label, data, className = "") {
        const button = Object.assign(document.createElement("button"), { type: "button", className, textContent: label });
        Object.assign(button.dataset, data);
        return button;
    }

    constructor(state) {
        this.state = state;
        this.api = state.api;

        const find = (id) => document.getElementById(id);
        this.sidebar = find("signal-sidebar");
        this.label = find("signal-label");
        this.mitre = find("signal-mitre");
        this.threat = find("signal-threat");
        this.updates = find("updates");
        this.turn = find("next-turn");
        this.prompt = find("next-turn-prompt");
        this.choices = find("next-turn-choices");
        this.closes = find("next-turn-closes");
        this.form = find("reply-form");
        this.response = find("response");
        this.asset = find("signal-asset");
        this.source = find("signal-source");
        this.due = find("signal-due");
        this.save = find("signal-save");

        this.listen();
    }

    reset() {
        this.updates.replaceChildren();
        this.form.reset();
    }

    reload() {
        this.reset();
        this.signal = { id: null, status: "OB" };
        this.render();
    }

    async open({ account, id }) {
        await SiteSpinner.withLoading(async () => {
            const updates = await this.api.signals.get(id);
            this.reset();
            this.signal = this.state.signals[account][id];
            this.render();
            this.add(this.signal, this.signal.created);
            updates.sort((a, b) => new Date(a.updated) - new Date(b.updated)).forEach((update) => this.add(update));

            this.sidebar.show();
            this.turn.scrollIntoView({ block: "end" });
        });
        SignalSidebar.emit("page:reload");
    }

    // ── render ─────────────────────────────────────────────────────

    render() {
        const isNew = !this.signal.id;
        const risk = isNew ? null : Workspace.risk(this.signal.metadata?.threat);
        const code = isNew ? null : SignalSidebar.technique(this.signal);

        this.sidebar.classList.toggle("is-new", isNew);
        if (risk) this.sidebar.dataset.risk = risk.level;
        else delete this.sidebar.dataset.risk;

        this.label.textContent = this.label.title = isNew ? "New signal" : this.signal.name || "Signal";

        this.threat.hidden = !risk;
        if (risk) Object.assign(this.threat, { textContent: `${risk.pct}% likely malicious`, title: risk.label });

        this.mitre.hidden = !code;
        if (code) Object.assign(this.mitre, { textContent: code, href: SignalSidebar.attack(code), title: "How this could be exploited, on MITRE ATT&CK" });

        this.response.placeholder = isNew ? "What happened, where, and what needs to be done?" : "Add context";
        this.renderTurn();
    }

    // The assistant's turn at the end of the thread: a prompt, agent actions, then close links and Delete
    renderTurn() {
        const { status } = this.signal;
        const open = SignalSidebar.isOpen(status);
        const { button } = SignalSidebar;

        this.prompt.textContent = !open ? `This has been ${SignalSidebar.CLOSED_AS[status]}.`
            : status === "OB" ? "How do you want to handle this?" : "What's next?";

        const next = open ? Object.entries(SignalSidebar.NEXT) : [];
        this.choices.replaceChildren(...next.map(([code, label], i) => button(label, { status: code }, i ? "choice" : "choice is-primary")));

        const closes = open ? Object.entries(SignalSidebar.CLOSE) : [["OB", "Reopen"]];
        const links = [...closes.map(([code, label]) => button(label, { status: code })), button("Delete", { delete: "" }, "is-danger")];
        this.closes.replaceChildren(...links.flatMap((link, i) => (i ? [" · ", link] : [link])));
    }

    add(update, when = update.updated) {
        const li = document.createElement("li");
        li.innerHTML = `
            <img class="avatar" alt="">
            <div class="message">
                <div class="meta">
                    <span class="sender"></span>
                    <time class="timestamp"></time>
                </div>
                <div class="body markdown"></div>
            </div>`;

        const avatar = li.querySelector(".avatar");
        avatar.onerror = () => Workspace.agent(avatar);
        avatar.src = Workspace.avatar(update.source);

        li.querySelector(".sender").textContent = update.source;
        Object.assign(li.querySelector(".timestamp"), { textContent: Workspace.date(when, true), dateTime: when ?? "" });

        const body = li.querySelector(".body");
        const json = SignalSidebar.json(update.value);
        if (json) body.replaceChildren(Object.assign(document.createElement("pre"), { textContent: json }));
        else body.innerHTML = Markdown.parse(update.value ?? "");

        this.updates.append(li);
        li.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    thinking() {
        const li = document.createElement("li");
        li.innerHTML = `
            <img class="avatar" alt="">
            <div class="message">
                <div class="meta"><span class="sender"></span></div>
                <div class="body thinking">${SiteSpinner.inline} Working...</div>
            </div>`;

        li.querySelector(".avatar").src = APP.logo;
        li.querySelector(".sender").textContent = APP.name;
        this.updates.append(li);
        li.scrollIntoView({ block: "nearest" });
        return li;
    }

    // ── actions ────────────────────────────────────────────────────

    async note() {
        const value = this.response.value.trim();
        if (!value) return;

        await SiteSpinner.withLoading(async () => {
            this.add(await this.api.signals.update(this.signal.id, value));
            this.response.value = "";
        });
    }

    async create() {
        if (!this.asset.reportValidity()) return;
        const due = this.due.value;

        await SiteSpinner.withLoading(async () => {
            await this.api.signals.create({
                status: this.signal.status,
                asset: this.asset.value.trim(),
                source: this.source.value.trim(),
                value: this.response.value.trim(),
                ...(due && { due: new Date(due).toISOString() }),
            });
            SignalSidebar.emit("page:reload");
            SignalSidebar.close();
        });
    }

    async decide(status) {
        await this.note();
        if (status.startsWith("R")) return this.ask(status);

        await SiteSpinner.withLoading(async () => this.apply(await this.api.signals.patch(this.signal.id, { status })));
        if (!SignalSidebar.isOpen(status)) SignalSidebar.close();
    }

    // Takes a newer copy of the signal into app state, the sidebar and the dashboard
    apply(signal) {
        this.state.track(signal);
        this.signal = signal;
        this.render();
        SignalSidebar.emit("page:reload");
    }

    // Hands the signal to the agent (R2/R3), polls until its reply lands, then picks up the new status
    async ask(status) {
        const { id } = this.signal;
        const thinking = this.thinking();
        this.sidebar.classList.add("is-busy");

        let seen = (await this.api.signals.get(id)).length;
        await this.api.signals.patch(id, { status });
        this.signal.status = status;
        this.renderTurn();

        while (thinking.isConnected) {
            await SignalSidebar.wait(SignalSidebar.POLL);
            const updates = await this.api.signals.get(id);
            if (!thinking.isConnected) break;   // the sidebar was reset while we were fetching
            if (updates.length <= seen) continue;

            const fresh = updates.slice(seen);
            seen = updates.length;
            fresh.forEach((update) => this.add(update));

            // "Updated status to: R..." is only progress: keep waiting, with "Working..." below it
            if (fresh.every((update) => update.value?.startsWith("Updated status to: R"))) {
                this.updates.append(thinking);
                thinking.scrollIntoView({ block: "nearest" });
            } else {
                thinking.remove();
            }
        }

        const latest = await this.settle(this.signal);
        if (latest?.id === this.signal.id) this.apply(latest);

        this.sidebar.classList.remove("is-busy");
        this.turn.scrollIntoView({ behavior: "smooth", block: "end" });
    }

    // After the agent replies, the backend restores the signal's status or closes it (CV, CH, CR).
    // Today's signals always include it, so list them into app state until it leaves R2/R3.
    async settle({ account, id }) {
        const today = new Date().toISOString().slice(0, 10);

        for (let i = 0; i < SignalSidebar.SETTLE_TRIES && this.signal.id === id; i++) {
            await this.api.signals.list(`date=${today}`, new CustomEvent("signal:latest"));
            const latest = this.state.signals[account]?.[id];
            if (latest && !latest.status.startsWith("R")) return latest;
            await SignalSidebar.wait(SignalSidebar.POLL);
        }
    }

    async delete() {
        const { id, account } = this.signal;

        await SiteSpinner.withLoading(async () => {
            await this.api.signals.delete(id);
            delete this.state.signals[account][id];
            SignalSidebar.emit("page:reset");
            SignalSidebar.close();
        });
    }

    listen() {
        document.addEventListener("signal:open", ({ detail }) => this.open(detail));
        document.addEventListener("signal:latest", ({ signal }) => this.state.track(signal));

        this.save.addEventListener("click", () => (this.signal.id ? this.note() : this.create()));

        this.turn.addEventListener("click", (e) => {
            const button = e.target.closest("button");
            if (!button) return;
            if ("delete" in button.dataset) return this.delete();
            if (button.dataset.status) this.decide(button.dataset.status);
        });
    }
}