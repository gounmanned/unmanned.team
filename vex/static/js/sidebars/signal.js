/* The signal sidebar: one signal's thread of updates, with next steps (investigate, fix, close).
   Opened by Table.open() via inject(); opened empty by "Import signal" to create one. */
const isOpen = (status) => !status.startsWith("C");

class SignalSidebar {
    static RECOMMEND = [
        { status: "R2", label: "Run investigation", when: isOpen, primary: true },
        { status: "R3", label: "Fix", when: isOpen },
    ];

    static CLOSES = [
        { status: "CH", label: "Resolve", when: isOpen },
        { status: "CR", label: "Accept risk", when: isOpen },
        { status: "OB", label: "Reopen", when: (s) => !isOpen(s) },
    ];

    static CLOSED_AS = { CH: "resolved", CR: "accepted risk", CV: "auto-closed" };

    constructor(state) {
        this.state = state;
        this.api = state.api;
        this.listen();
    }

    reset() {
        document.getElementById("updates").replaceChildren();
        document.getElementById("reply-form").reset();
    }

    reload() {
        this.reset();
        this.signal = { id: null, status: "OB" };
        this.render();
    }

    inject(signal, updates) {
        this.signal = this.state.signals[signal.account][signal.id];
        this.render();
        this.add(this.signal, this.signal.created);

        updates.sort((a, b) => new Date(a.updated) - new Date(b.updated)).forEach((update) => this.add(update));
        document.getElementById("next-turn").scrollIntoView({ block: "end" });
        document.dispatchEvent(new CustomEvent("page:reload"));
    }

    render() {
        const isNew = !this.signal.id;
        const risk = isNew ? null : Workspace.risk(this.signal.metadata?.threat);

        const sidebar = document.getElementById("signal-sidebar");
        sidebar.classList.toggle("is-new", isNew);
        if (risk) sidebar.dataset.risk = risk.level;
        else delete sidebar.dataset.risk;

        const label = document.getElementById("signal-label");
        label.textContent = isNew ? "New signal" : this.signal.name || "Signal";
        label.title = label.textContent;

        const threat = document.getElementById("signal-threat");
        threat.hidden = !risk;
        if (risk) {
            threat.textContent = `${risk.pct}% likely malicious`;
            threat.title = risk.label;
        }

        document.getElementById("response").placeholder = isNew ? "What happened, where, and what needs to be done?" : "Add context";
        this.renderMeta(isNew);
        this.renderTurn();
    }

    renderMeta(isNew) {
        const code = isNew ? null : SignalSidebar.technique(this.signal);
        const mitre = document.getElementById("signal-mitre");
        mitre.hidden = !code;
        if (!code) return;

        mitre.href = SignalSidebar.attack(code);
        mitre.title = "How this could be exploited, on MITRE ATT&CK";
        mitre.textContent = code;
    }

    renderTurn() {
        const { status } = this.signal;
        const open = isOpen(status);

        document.getElementById("next-turn-prompt").textContent = !open
            ? `This one's closed as ${SignalSidebar.CLOSED_AS[status]}.`
            : status === "OB" ? "How do you want to handle this?" : "What's next?";

        const choices = SignalSidebar.RECOMMEND.filter((c) => c.when(status)).map((c) => {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "choice";
            button.classList.toggle("is-primary", !!c.primary);
            button.dataset.status = c.status;
            button.textContent = c.label;
            return button;
        });

        document.getElementById("next-turn-choices").replaceChildren(...choices);

        const closes = SignalSidebar.CLOSES.filter((c) => c.when(status)).flatMap((c, i) => {
            const button = document.createElement("button");
            button.type = "button";
            button.dataset.status = c.status;
            button.textContent = c.label;
            return i ? [" · ", button] : [button];
        });

        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "is-danger";
        remove.dataset.delete = "";
        remove.textContent = "Delete";

        document.getElementById("next-turn-closes").replaceChildren(...closes, " · ", remove);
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

        const timestamp = li.querySelector(".timestamp");
        timestamp.textContent = Workspace.date(when, true);
        timestamp.dateTime = when ?? "";

        li.querySelector(".sender").textContent = update.source;

        const body = li.querySelector(".body");
        const json = SignalSidebar.json(update.value);
        if (json) body.replaceChildren(Object.assign(document.createElement("pre"), { textContent: json }));
        else body.innerHTML = Markdown.parse(update.value ?? "");

        document.getElementById("updates").append(li);
        document.getElementById("response").value = "";
        li.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }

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

    async note() {
        const value = document.getElementById("response").value.trim();
        if (!value) return;
        await SiteSpinner.withLoading(async () => {
            this.add(await this.api.signals.update(this.signal.id, value));
        });
    }

    async create() {
        const asset = document.getElementById("signal-asset");
        if (!asset.reportValidity()) return;

        const due = document.getElementById("signal-due").value;

        await SiteSpinner.withLoading(async () => {
            await this.api.signals.create({
                status: this.signal.status,
                asset: asset.value.trim(),
                source: document.getElementById("signal-source").value.trim(),
                value: document.getElementById("response").value.trim(),
                ...(due && { due: new Date(due).toISOString() }),
            });
            document.dispatchEvent(new CustomEvent("page:reload"));
            document.querySelector("site-overlay").click();
        });
    }

    async decide(status) {
        await this.note();
        if (status.startsWith("R")) return this.ask(status);

        await SiteSpinner.withLoading(async () => {
            const signal = await this.api.signals.patch(this.signal.id, { status });
            this.state.signals[signal.account][signal.id] = signal;
            this.signal = signal;
            this.render();
            document.dispatchEvent(new CustomEvent("page:reload"));
        });
        if (!isOpen(status)) document.querySelector("site-overlay").click();
    }

    // Hands the signal to the agent (R2/R3) and polls until its reply lands
    async ask(status) {
        const sidebar = document.getElementById("signal-sidebar");
        sidebar.classList.add("is-busy");

        const thinking = document.createElement("li");
        thinking.innerHTML = `
            <img class="avatar" alt="">
            <div class="message">
                <div class="meta"><span class="sender"></span></div>
                <div class="body thinking">${SiteSpinner.inline} Working...</div>
            </div>`;

        thinking.querySelector(".avatar").src = APP.logo;
        thinking.querySelector(".sender").textContent = APP.name;
        document.getElementById("updates").append(thinking);
        thinking.scrollIntoView({ block: "nearest" });

        const seen = (await this.api.signals.get(this.signal.id)).length;
        await this.api.signals.patch(this.signal.id, { status });
        this.signal.status = status;
        this.renderTurn();

        while (thinking.isConnected) {
            await new Promise((r) => setTimeout(r, 3750));
            const updates = await this.api.signals.get(this.signal.id);
            if (updates.length > seen) {
                thinking.remove();
                updates.slice(seen).forEach((u) => this.add(u));
            }
        }

        sidebar.classList.remove("is-busy");
        document.getElementById("next-turn").scrollIntoView({ behavior: "smooth", block: "end" });
    }

    async delete() {
        const { id, account } = this.signal;
        await SiteSpinner.withLoading(async () => {
            await this.api.signals.delete(id);
            delete this.state.signals[account][id];
            document.dispatchEvent(new CustomEvent("page:reset"));
            document.querySelector("site-overlay").click();
        });
    }

    listen() {
        document.getElementById("signal-save").addEventListener("click", () => {
            this.signal.id ? this.note() : this.create();
        });

        document.getElementById("next-turn").addEventListener("click", (ev) => {
            if (ev.target.closest("button[data-delete]")) return this.delete();

            const button = ev.target.closest("button[data-status]");
            if (button) this.decide(button.dataset.status);
        });
    }
}