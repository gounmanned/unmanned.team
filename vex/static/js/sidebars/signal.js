/* The signal sidebar: one signal's thread of updates, then what to do next.
   Opens itself on 'signal:open' (detail: { account, id }), or blank from "Import signal", where workspace.js calls reload().
   Status codes are listed at the top of table.js. */
class SignalSidebar {
    static NEXT = { R1: "Investigate", R2: "Patch" };   // handed to the agent; signal.css makes the first primary
    static CLOSE = { CH: "Resolve", CR: "Accept risk" };
    static CLOSED_AS = { CH: "resolved", CR: "accepted risk", CV: "auto-closed" };
    static INCIDENT = "OR";
    static POLL = 3750;

    static isOpen = (status) => !status.startsWith("C");
    static emit = (name) => document.dispatchEvent(new CustomEvent(name));
    static close = () => document.querySelector("site-overlay").click();

    constructor(state) {
        this.state = state;
        this.api = state.api;

        const find = (id) => document.getElementById(id);
        this.sidebar = find("signal-sidebar");
        this.label = find("signal-label");
        this.calc = find("signal-calc");
        this.factors = { impact: find("signal-impact"), probability: find("signal-probability"), risk: find("signal-risk") };
        this.elapsed = find("war-elapsed");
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

        document.addEventListener("signal:open", ({ detail }) => this.open(detail));
        document.addEventListener("signal:latest", ({ signal }) => this.sync(signal));
        find("signal-save").addEventListener("click", () => (this.signal.id ? this.note() : this.create()));
        this.turn.addEventListener("click", ({ target }) => {
            const { status, delete: remove } = target.closest("button")?.dataset ?? {};
            if (status) this.decide(status);
            if (remove) this.delete();
        });
    }

    reset() {
        this.incident = false;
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

    render() {
        const isNew = !this.signal.id;

        this.sidebar.classList.toggle("is-new", isNew);
        this.label.textContent = this.label.title = isNew ? "New signal" : this.signal.name || "Signal";
        this.response.placeholder = isNew ? "What happened, where, and what needs to be done?" : "Add context";
        this.renderWarRoom();
        this.renderRisk();
        this.renderTurn();
    }

    // An incident handed to the agent moves to R*, but it's still an incident: stay in the war room until it leaves R*
    renderWarRoom() {
        const { status, created } = this.signal;
        this.incident = status === SignalSidebar.INCIDENT || (this.incident && status.startsWith("R"));
        this.sidebar.classList.toggle("is-incident", this.incident);

        clearInterval(this.clock);
        if (!this.incident) return;

        const tick = () => (this.elapsed.textContent = SignalSidebar.duration(Date.now() - new Date(created)));
        this.clock = setInterval(tick, 1000);
        tick();
    }

    static duration(ms) {
        const elapsed = Math.max(0, ms) || 0;   // 0 if created is missing or in the future
        const days = Math.floor(elapsed / 86400000);
        const clock = new Date(elapsed).toISOString().slice(11, 19);
        return days ? `${days}d ${clock}` : clock;
    }

    renderRisk() {
        const calc = Workspace.risk(this.signal);
        this.calc.hidden = !calc;

        for (const name in calc) {
            const { value, text, level } = calc[name];
            const factor = this.factors[name];
            factor.querySelector(".calc-value").textContent = text;
            factor.style.setProperty("--fill", `${(value ?? 0) * 100}%`);
            factor.dataset.level = level;
        }
    }

    renderTurn() {
        const { status } = this.signal;
        const { NEXT, CLOSE, CLOSED_AS } = SignalSidebar;
        const open = SignalSidebar.isOpen(status);

        const button = (label, data, className = "") => {
            const el = Object.assign(document.createElement("button"), { type: "button", className, textContent: label });
            Object.assign(el.dataset, data);
            return el;
        };
        const buttons = (labels, className) => Object.entries(labels).map(([code, label]) => button(label, { status: code }, className));

        this.prompt.textContent = !open ? `This has been ${CLOSED_AS[status]}.`
            : status === "OB" ? "How do you want to handle this?" : "What's next?";

        this.choices.replaceChildren(...(open ? buttons(NEXT, "choice") : []));

        const links = [...buttons(open ? CLOSE : { OB: "Reopen" }), button("Delete", { delete: true }, "is-danger")];
        this.closes.replaceChildren(...links.flatMap((link, i) => (i ? [" · ", link] : [link])));
    }

    message(avatar, sender) {
        const li = document.createElement("li");
        li.innerHTML = `
            <img class="avatar" alt="">
            <div class="message">
                <div class="meta"><span class="sender"></span></div>
                <div class="body"></div>
            </div>`;

        const img = li.querySelector(".avatar");
        img.onerror = () => Workspace.agent(img);
        img.src = avatar;
        li.querySelector(".sender").textContent = sender;

        this.updates.append(li);
        return li;
    }

    add({ source, value, updated }, when = updated) {
        const li = this.message(Workspace.avatar(source), source);

        const time = Object.assign(document.createElement("time"), { className: "timestamp", dateTime: when ?? "", textContent: Workspace.date(when, true) });
        li.querySelector(".meta").append(time);

        const body = li.querySelector(".body");
        body.classList.add("markdown");
        const json = SignalSidebar.json(value);
        if (json) body.append(Object.assign(document.createElement("pre"), { textContent: json }));
        else body.innerHTML = Markdown.parse(value ?? "");

        li.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

    static json(text) {
        try {
            const value = JSON.parse(text);
            return typeof value === "object" && value ? JSON.stringify(value, null, 2) : null;
        } catch {
            return null;
        }
    }

    // While this is in the thread, signal.css hides the next turn
    thinking() {
        const li = this.message(APP.logo, APP.name);
        const body = li.querySelector(".body");
        body.classList.add("thinking");
        body.innerHTML = `${SiteSpinner.inline} Working...`;
        li.scrollIntoView({ block: "nearest" });
        return li;
    }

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
        await this.note();   // text left in the composer is saved as context first
        if (status.startsWith("R")) return this.ask(status);

        await SiteSpinner.withLoading(async () => this.apply(await this.api.signals.patch(this.signal.id, { status })));
        if (!SignalSidebar.isOpen(status)) SignalSidebar.close();
    }

    apply(signal) {
        this.state.track(signal);
        this.signal = signal;
        this.render();
        SignalSidebar.emit("page:reload");
    }

    sync(signal) {
        const changed = signal.id === this.signal?.id && signal.status !== this.signal.status;
        if (changed) this.apply(signal);
        else this.state.track(signal);
    }

    // Hands the signal to the agent, then polls until the backend moves it out of R*.
    // Opening another signal clears the thread, which disconnects `thinking`: check it after every await, or this writes to the wrong thread
    async ask(status) {
        const { id } = this.signal;
        const thinking = this.thinking();

        try {
            let seen = (await this.api.signals.get(id)).length;
            const signal = await this.api.signals.patch(id, { status });
            if (!thinking.isConnected) return this.state.track(signal);
            this.apply(signal);

            while (this.signal.status.startsWith("R")) {
                await new Promise((resolve) => setTimeout(resolve, SignalSidebar.POLL));

                // Status before updates, so a reply posted just before the status moves isn't missed.
                // Today's list always includes a signal the agent is working on; signal:latest brings it to sync()
                const today = new Date().toISOString().slice(0, 10);
                await this.api.signals.list(`date=${today}`, new CustomEvent("signal:latest"));
                const updates = await this.api.signals.get(id);
                if (!thinking.isConnected) return;

                updates.slice(seen).forEach((update) => this.add(update));
                seen = updates.length;
                this.updates.append(thinking);   // back to the end
            }
        } finally {
            if (thinking.isConnected) {
                thinking.remove();
                this.turn.scrollIntoView({ behavior: "smooth", block: "end" });
            }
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
}