/* The signal sidebar: one signal's thread of updates, with next steps (investigate, fix, close).
   Self-contained: it opens itself for a 'signal:open' event (detail: { account, id }), and opens blank
   from "Import signal" (workspace.js calls reload()) to create one. */
class SignalSidebar {
    static NEXT = { R2: "Investigate", R3: "Fix" };   // agent actions while open; the first is primary
    static CLOSE = { CH: "Resolve", CR: "Accept risk" };
    static CLOSED_AS = { CH: "resolved", CR: "accepted risk", CV: "auto-closed" };

    static POLL = 3750;

    // Where medium and high start. Risk is a product, so its cutoffs are the factors' squared:
    // medium x medium reads as medium, high x high as high
    static FACTOR_LEVELS = [1 / 3, 2 / 3];
    static RISK_LEVELS = [1 / 9, 4 / 9];

    static isOpen = (status) => !status.startsWith("C");
    static wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    static emit = (name) => document.dispatchEvent(new CustomEvent(name));
    static close = () => document.querySelector("site-overlay").click();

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
        this.calc = find("signal-calc");
        this.impact = find("signal-impact");
        this.probability = find("signal-probability");
        this.risk = find("signal-risk");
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

        this.sidebar.classList.toggle("is-new", isNew);

        this.label.textContent = this.label.title = isNew ? "New signal" : this.signal.name || "Signal";

        this.response.placeholder = isNew ? "What happened, where, and what needs to be done?" : "Add context";
        this.renderRisk();
        this.renderTurn();
    }

    // The header's calculation: impact x probability = risk. Hidden when the signal has neither;
    // when it has only one, the missing factor and the risk show a dash
    renderRisk() {
        const impact = parseFloat(this.signal.metadata?.impact);
        const probability = parseFloat(this.signal.metadata?.probability);
        const { FACTOR_LEVELS, RISK_LEVELS } = SignalSidebar;

        const show = (el, value, [medium, high]) => {
            const known = !Number.isNaN(value);
            const pct = Math.round(value * 100);
            el.querySelector(".calc-value").textContent = !known ? "–" : value > 0 && !pct ? "<1%" : `${pct}%`;
            el.style.setProperty("--fill", known ? `${value * 100}%` : "0%");
            el.dataset.level = !known ? "none" : value >= high ? "high" : value >= medium ? "medium" : "low";
        };

        this.calc.hidden = Number.isNaN(impact) && Number.isNaN(probability);
        show(this.impact, impact, FACTOR_LEVELS);
        show(this.probability, probability, FACTOR_LEVELS);
        show(this.risk, impact * probability, RISK_LEVELS);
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

    // Tracks a newer copy of a signal, and re-renders the sidebar when the open one changes status
    sync(signal) {
        const isOpen = signal.id === this.signal?.id && signal.status !== this.signal.status;
        if (isOpen) this.apply(signal);
        else this.state.track(signal);
    }

    // Lists today's signals (they always include one the agent is working on); signal:latest syncs the open one
    refresh() {
        const today = new Date().toISOString().slice(0, 10);
        return this.api.signals.list(`date=${today}`, new CustomEvent("signal:latest"));
    }

    // Hands the signal to the agent (R2/R3) and polls until the backend moves it out of R*,
    // adding the agent's updates to the thread as they arrive
    async ask(status) {
        const { id } = this.signal;
        const thinking = this.thinking();
        this.sidebar.classList.add("is-busy");

        try {
            let seen = (await this.api.signals.get(id)).length;
            this.apply(await this.api.signals.patch(id, { status }));

            // Ends once sync() sees the backend move the signal out of R2/R3, or another signal is opened
            while (thinking.isConnected && this.signal.id === id && this.signal.status.startsWith("R")) {
                await SignalSidebar.wait(SignalSidebar.POLL);
                await this.refresh();   // status first, so a reply posted just before it moves is still fetched below

                const updates = await this.api.signals.get(id);
                if (updates.length > seen) {
                    updates.slice(seen).forEach((update) => this.add(update));
                    seen = updates.length;
                    this.updates.append(thinking);   // move the spinner back to the end
                }
            }
        } finally {
            thinking.remove();
            this.sidebar.classList.remove("is-busy");
            this.turn.scrollIntoView({ behavior: "smooth", block: "end" });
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
        document.addEventListener("signal:latest", ({ signal }) => this.sync(signal));

        this.save.addEventListener("click", () => (this.signal.id ? this.note() : this.create()));

        this.turn.addEventListener("click", (e) => {
            const button = e.target.closest("button");
            if (!button) return;
            if ("delete" in button.dataset) return this.delete();
            if (button.dataset.status) this.decide(button.dataset.status);
        });
    }
}