class AppState {
    constructor(user) {
        this.user = user;
        this.signals = {};
        this.api = new Api(this);
        this.notifications = new Notifications();
    }

    account(){
        return this.delegate;
    }

    reset() {
        this.signals = {};
        this.api.reset();
        this.notifications.clear();
    }

    toast(title, detail) {
        this.notifications.show(title, detail);
    }

    track(signal) {
        this.signals[signal.account] ??= {};
        this.signals[signal.account][signal.id] = signal;
    }
}

class Api {
    constructor(state) {
        this.state = state;
        this.signals = new SignalApi(state);
        this.inventory = new InventoryApi(state);
        this.managed = new ManagedApi(state);
        this.audit = new AuditApi(state);
        this.file = new FileApi(state);
        this.connection = new ConnectionApi(state);
        this.settings = new SettingsApi(state);
    }

    reset() {
        const { state, ...clients } = this;
        Object.values(clients).forEach(client => client.set('account', state.account()));
    }
}

class Notifications {
    constructor() {
        this.list = document.createElement('ol');
        this.list.className = 'toasts';
        this.list.ariaLive = 'polite';
        this.list.popover = 'manual';
        document.body.append(this.list);
        this.list.showPopover();
    }

    show(title, detail = '') {
        const toast = document.createElement('li');
        toast.innerHTML = `
            <img src="${Workspace.esc(APP.logo)}" alt="">
            <div><b>${Workspace.esc(title)}</b><p>${Workspace.esc(detail)}</p></div>
            <button type="button" class="material-symbols-outlined" aria-label="Dismiss">close</button>`;
        toast.querySelector('button').addEventListener('click', () => toast.remove());
        this.list.prepend(toast);
        this.expire(toast);
    }

    expire(toast) {
        setTimeout(() => {
            if (document.hidden || this.list.matches(':hover, :focus-within')) this.expire(toast);
            else toast.remove();
        }, 6000);
    }

    clear() {
        this.list.replaceChildren();
    }
}

class Workspace {
    static #instance;

    async render(code) {
        Workspace.#instance = this;

        Auth.init(code)
            .then(user => {
                const state = new AppState(user);

                this.core = {
                    signal: new SignalSidebar(state),
                    tenant: new TenantScreen(state),
                };

                this.rollups = {
                    managed: new ManagedRollup(state),
                    audit: new AuditRollup(state),
                };

                this.sidebars = {
                    sensor: new SensorSidebar(state),
                };

                this.listen();
                this.open('managed');
                this.reveal();

                document.addEventListener('page:reload', () => this.reload());
                document.addEventListener('page:reset', () => this.reset(state));
            })
            .catch(err => {
                console.error(err);
            });
    }

    reveal() {
        document.getElementById('auth-gate').remove();
        document.documentElement.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, easing: 'ease-out' });
    }

    open(name) {
        const rollup = this.rollups[name];
        const run = async () => {
            document.getElementById(`${name}-screen`).show();
            await rollup.reset();
            await rollup.reload();
        };

        return rollup.quiet ? run() : SiteSpinner.withLoading(run);
    }

    listen() {
        Object.keys(this.rollups).forEach(name => {
            document.getElementById(`open-${name}-rollup`).addEventListener("click", () => this.open(name));
        });

        Object.keys(this.sidebars).forEach(name => {
            document.getElementById(`open-${name}-sidebar`).addEventListener("click", () => {
                SiteSpinner.withLoading(async () => {
                    document.getElementById(`${name}-sidebar`).show();
                    const sidebar = this.sidebars[name];
                    await sidebar.reset();
                    await sidebar.reload();
                });
            });
        });
    }

    async reload() {
        await this.core.tenant.reload();
    }

    async reset(state) {
        state.reset();
        document.querySelector('site-header').setAccount(state.account(), `https://www.google.com/s2/favicons?domain=${state.account()}&sz=64`);
        await this.core.tenant.refresh();
    }

    static mode(incident) {
        return incident ? 'warroom' : 'normal';
    }

    static avatar(s) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return `static/img/source/${s}.png`;

        const [first, last] = s.split('@')[0].match(/[\p{L}\p{N}]+/gu) ?? ['?'];
        const initials = (last ? first[0] + last[0] : first.slice(0, 2)).toUpperCase();
        const hue = [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 0);

        return `data:image/svg+xml,${encodeURIComponent(`
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                <rect width="24" height="24" fill="hsl(${hue} 40% 32%)"/>
                <text x="12" y="16" text-anchor="middle" font-family="system-ui" font-size="11" fill="#fff">${initials}</text>
            </svg>`)}`;
    }

    static agent(img) {
        if (!img.src.includes("static/img/source/")) return;
        img.classList.add("is-agent");
        img.src = APP.logo;
    }

    static time(v) {
        return Date.parse(/[zZ]|[+-]\d\d:?\d\d$/.test(v) ? v : `${v}Z`);
    }

    static date(iso, time = false) {
        if (!iso) return '';

        const d = new Date(Workspace.time(iso));
        return time
            ? d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
            : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    }

    static esc(s) {
        return String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
    }

    static encode(s) {
        return Array.from(s).map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
    }

    static risk(signal) {
        const impact = parseFloat(signal?.metadata?.impact);
        const probability = parseFloat(signal?.metadata?.probability);
        if (Number.isNaN(impact) && Number.isNaN(probability)) return null;

        const grade = (value, [medium, high]) => {
            if (Number.isNaN(value)) return { value: null, text: '–', level: 'none' };

            const pct = Math.round(value * 100);
            return {
                value,
                text: value > 0 && !pct ? '<1%' : `${pct}%`,
                level: value >= high ? 'high' : value >= medium ? 'medium' : 'low',
            };
        };

        return {
            impact: grade(impact, [1 / 3, 2 / 3]),
            probability: grade(probability, [1 / 3, 2 / 3]),
            risk: grade(impact * probability, [1 / 9, 4 / 9]),
        };
    }

    static get sidebars() {
        document.querySelector('site-overlay').click();
        return Workspace.#instance?.sidebars;
    }
}