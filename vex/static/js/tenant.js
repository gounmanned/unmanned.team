/* The dashboard for one account: the header (response team, sensor count, autopilot), the console (event counts, EKG) and the signal table.
   Other screens open from buttons that workspace.js binds by id (open-*-rollup, open-*-sidebar). */
class TenantScreen {
    static COUNTS = '#sensor-count, #month-count, #day-count';

    constructor(state) {
        this.state = state;
        this.api = state.api;
        this.run = 0;   // bumped on reset, so late replies for the last account are dropped

        this.screen = document.getElementById('tenant-screen');
        this.overview = document.getElementById('overview');

        this.team = new ResponseTeam(this.api);
        this.onboarding = new Onboarding();
        this.table = new Table(state, document.getElementById('signal-section'), incident => this.alarm(incident));
        this.autopilot = new Autopilot(this.api, text => this.table.say(text));
        this.ekg = new Ekg(this.api, () => this.reload(), status => this.health(status));
    }

    async refresh() {
        const account = this.state.account();
        this.reset();
        this.screen.classList.toggle('is-settling', !!account);
        if (!account) return;

        const run = this.run;
        const loaded = Promise.all([this.reload(), this.team.load(account)]);

        await SiteSpinner.withLoading(() => Promise.allSettled([this.sources, this.inventory]));
        if (run === this.run) this.screen.classList.remove('is-settling');

        await loaded;
    }

    reset() {
        this.run++;
        this.pastUntil = null;
        this.api.reset();

        this.ekg.stop();
        this.team.reset();
        this.table.reset();
        this.autopilot.reset();
        this.onboarding.reset();

        this.health('connecting');
        this.alarm(false);
        document.querySelectorAll(TenantScreen.COUNTS).forEach(el => el.classList.add('is-pending'));
    }

    async reload() {
        if (!this.state.account()) return;
        if (!this.ekg.running) this.ekg.start();

        const midnight = new Date();
        midnight.setHours(0, 0, 0, 0);
        const today = this.estimate(midnight);
        this.sources = this.api.sensors.list().catch(() => null);
        this.inventory = this.api.inventory.list();

        await Promise.all([
            this.table.reload(),
            this.autopilot.load(),
            this.count('#month-count', this.month(midnight, today)),
            this.count('#day-count', today),
            this.count('#sensor-count', Promise.all([this.sources, this.inventory]), ([sources, assets]) => {
                this.onboarding.update(assets);
                return sources && assets && this.sensors(sources, assets);
            }),
        ]);
    }

    health(status) {
        this.overview.dataset.health = status;
    }

    alarm(incident) {
        this.screen.dataset.mode = Workspace.mode(incident);
    }

    // Connected applications, except ids 0 and 1, which aren't the customer's, plus devices with a sensor installed
    sensors(sources, assets) {
        return sources.filter(source => !/\/[01]$/.test(source)).length + assets.filter(a => a.metadata?.runtime).length;
    }

    // A null tally keeps the count pending
    async count(selector, request, tally = total => total ?? null) {
        const run = this.run;
        const result = await request;
        if (run !== this.run) return;

        const value = tally(result);
        const el = document.querySelector(selector);
        el.classList.toggle('is-pending', value === null);
        if (value != null) el.textContent = value.toLocaleString();
    }

    // The days before today are fetched once a day: too big a range to estimate every minute
    async month(midnight, today) {
        if (this.pastUntil !== midnight.getTime()) {
            const first = new Date(midnight);
            first.setDate(1);
            this.pastUntil = midnight.getTime();
            this.past = first < midnight ? this.estimate(first, midnight) : 0;
        }

        const [past, now] = await Promise.all([this.past, today]);
        if (past == null) this.pastUntil = null;
        return past == null || now == null ? null : past + now;
    }

    // Events from the first date to the second, or to now; null if the request fails
    estimate(...dates) {
        return this.api.audit.estimate(...dates.map(date => date.toISOString())).catch(() => null);
    }
}

/* The account's admins: faces in the header, emails on hover. */
class ResponseTeam {
    static DOMAIN = '@unmanned.team';
    static FACES = 5;

    constructor(api) {
        this.api = api;
        this.run = 0;

        this.faces = document.getElementById('team-faces');
        this.list = document.getElementById('team-list');
    }

    reset() {
        this.run++;
        this.render([]);
    }

    async load(account) {
        const run = this.run;
        const grants = await this.api.managed.grants().catch(() => null);
        if (run === this.run) this.render(grants?.[account] ?? []);
    }

    render(admins) {
        const sorted = [...admins].sort();
        const responders = sorted.filter(email => email.endsWith(ResponseTeam.DOMAIN));
        const customers = sorted.filter(email => !email.endsWith(ResponseTeam.DOMAIN));
        const shown = [...responders, ...customers].slice(0, ResponseTeam.FACES);
        const more = sorted.length - shown.length;

        this.faces.innerHTML = shown.map(ResponseTeam.face).join('') + (more ? `<b>+${more}</b>` : '');
        this.list.innerHTML = ResponseTeam.group('Response team', responders) + ResponseTeam.group('Security operations', customers);
    }

    static face(email) {
        return `<img src="${Workspace.esc(Workspace.avatar(email))}" alt="">`;
    }

    static group(title, emails) {
        if (!emails.length) return '';
        const rows = emails.map(email => `<li>${ResponseTeam.face(email)}${Workspace.esc(email)}</li>`);
        return `<h3>${title}</h3><ul>${rows.join('')}</ul>`;
    }
}

/* The switch for auto patching. A settings row turns it off, so no row means on. */
class Autopilot {
    static SETTING = 'E1';

    constructor(api, say) {
        this.api = api;
        this.say = say;
        this.run = 0;   // bumped on reset and on each change, so a list from before it is dropped

        this.button = document.getElementById('autopilot');
        this.sides = this.button.querySelectorAll('b');   // Off, On

        // Clicking the side that's already lit does nothing
        this.button.addEventListener('click', (e) => {
            if (e.target !== this.sides[Number(this.on)]) this.toggle();
        });
    }

    // Until the setting is known, the switch is disabled and shows neither state
    reset() {
        this.run++;
        this.saving = false;
        this.button.disabled = true;
        this.button.removeAttribute('aria-checked');
        this.button.title = '';
    }

    async load() {
        if (this.saving) return;

        const run = this.run;
        try {
            const settings = await this.api.settings.list() ?? [];
            if (run === this.run) this.render(!settings.some(s => s.status === Autopilot.SETTING));
        } catch (err) {
            console.error('settings failed to load', err);
        }
    }

    render(on) {
        this.on = on;
        this.button.disabled = false;
        this.button.setAttribute('aria-checked', on);
        this.button.title = on ? 'Auto patching is enabled' : 'Auto patching is disabled';
    }

    // Shows the new state at once, and puts it back if the change fails
    async toggle() {
        if (this.saving) return;

        const run = ++this.run;
        const on = !this.on;
        this.saving = true;
        this.say('');
        this.render(on);

        try {
            await (on ? this.api.settings.enable(Autopilot.SETTING) : this.api.settings.disable(Autopilot.SETTING));
        } catch (err) {
            console.error('autopilot update failed', err);
            if (run !== this.run) return;
            this.render(!on);
            this.say(`Couldn't turn autopilot ${on ? 'on' : 'off'}. Try again.`);
        }
        if (run === this.run) this.saving = false;
    }
}

/* One beat per second that had audit events, over the last minute, scaled to the busiest second. It plays back behind
   real time, so each poll's results arrive before their beats are due. Also writes the line's start time and event count. */
class Ekg {
    // All in seconds
    static WINDOW = 60;
    static POLL = 60;
    static DELAY = 65;                      // more than POLL, with time to spare for the request
    static RISE = 0.2;
    static POP = 0.9;                       // over the CSS animations, under the 1s between beats

    static PEAK = 3;                        // a busiest second below this doesn't reach full height
    static PAD = { t: 4, b: 14, r: 8 };     // r: the dot. b: half the height of the text beside it, in tenant.css
    static LEAD = 11;                       // a new beat lands this far left of the dot's center, clear of it
    static CLOCK = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

    constructor(api, onMinute, onHealth) {
        this.api = api;
        this.onMinute = onMinute;
        this.onHealth = onHealth;
        this.run = 0;
        this.timer = null;
        this.perSecond = new Map();
        this.size = { right: 0, base: 0 };
        this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;

        this.counter = document.getElementById('events-count');
        this.clock = document.getElementById('ekg-start');
        this.svg = document.getElementById('ekg-svg');
        this.svg.innerHTML = '<path class="ekg-trace"/><circle class="ekg-ring" r="7"/><circle class="ekg-dot" r="7"/>';
        [this.trace, ...this.dots] = this.svg.children;

        new ResizeObserver(() => this.resize()).observe(this.svg);
    }

    get running() {
        return this.timer !== null;
    }

    start() {
        this.stop();
        this.timer = setInterval(() => this.poll(), Ekg.POLL * 1000);
        this.poll();
        this.loop();
    }

    stop() {
        this.run++;
        clearInterval(this.timer);
        cancelAnimationFrame(this.frame);
        this.timer = null;
        this.loaded = null;   // when the first poll answered, in seconds
        this.pollFrom = 0;
        this.minute = null;
        this.count = null;
        this.perSecond.clear();
        this.trace.removeAttribute('d');
        this.clock.textContent = '';
        this.counter.classList.add('is-pending');
    }

    loop = () => {
        this.render();
        this.frame = requestAnimationFrame(this.loop);
    };

    async poll() {
        const run = this.run;
        const now = Date.now();
        const end = Math.floor(now / 1000);
        const oldest = end - Ekg.WINDOW - Ekg.DELAY - 1;
        const start = Math.max(this.pollFrom, oldest);

        try {
            const logs = await this.api.audit.search('', new Date(start * 1000).toISOString(), new Date(now).toISOString()) ?? [];
            if (run !== this.run) return;

            for (const second of this.perSecond.keys()) {
                if (second >= start || second < oldest) this.perSecond.delete(second);
            }
            for (const log of logs) {
                const second = Math.floor(Date.parse(log.timestamp) / 1000);
                this.perSecond.set(second, (this.perSecond.get(second) ?? 0) + 1);
            }

            // Back to the first second the next poll will find undrawn, to catch late events
            this.pollFrom = end + Ekg.POLL - Ekg.DELAY + 1;
            this.loaded ??= Date.now() / 1000;
            this.counter.classList.remove('is-pending');
            this.render();
            this.onHealth('live');
        } catch (err) {
            if (run !== this.run) return;
            console.error('audit polling failed', err);
            this.onHealth('stale');
        }
    }

    resize() {
        const right = this.svg.clientWidth - Ekg.PAD.r;
        const base = this.svg.clientHeight - Ekg.PAD.b;

        this.size = { right, base };
        this.dots.forEach(dot => {
            dot.setAttribute('cx', right);
            dot.setAttribute('cy', base);
        });
        this.render();
    }

    render() {
        if (!this.running) return;

        const now = Date.now();
        this.tick(Math.floor(now / 60000));

        const { right, base } = this.size;
        const playback = now / 1000 - Ekg.DELAY;
        const cursor = this.still ? Math.floor(playback) : playback;
        const start = cursor - Ekg.WINDOW;
        const peak = Math.max(Ekg.PEAK, ...this.perSecond.values());
        const w = (right - Ekg.LEAD) / Ekg.WINDOW;
        const pt = (x, y) => `${x.toFixed(2)},${y.toFixed(2)}`;

        let d = `M${pt(-w, base)}`;
        let count = 0;
        let newest = Infinity;

        for (let t = Math.floor(start); t < cursor; t++) {
            const events = this.perSecond.get(t);
            const age = cursor - (t + .75);   // a beat ends three quarters into its second, and is drawn from then on
            if (!events || age < 0 || age >= Ekg.WINDOW) continue;

            count += events;
            newest = age;

            const x = (t - start) * w;
            const shown = Math.min(age, now / 1000 - this.loaded);   // the first poll's beats all rise together
            const h = (base - Ekg.PAD.t) * Math.max(.3, events / peak) * (this.still ? 1 : Math.min(shown / Ekg.RISE, 1));
            d += ` L${pt(x + w * .3, base)} L${pt(x + w * .45, base - h)}`
               + ` L${pt(x + w * .6, base + Math.min(h * .4, 5))} L${pt(x + w * .75, base)}`;
        }

        this.trace.setAttribute('d', `${d} L${pt(right, base)}`);
        this.svg.classList.toggle('is-beat', newest < Ekg.POP);

        if (count !== this.count) {
            this.count = count;
            this.counter.textContent = count.toLocaleString();
        }
    }

    // The line starts WINDOW + DELAY back: about two minutes
    tick(minute) {
        if (minute === this.minute) return;
        const first = this.minute === null;
        this.minute = minute;
        this.clock.textContent = Ekg.CLOCK.format((minute - 2) * 60000);
        if (!first) this.onMinute();
    }
}

/* For an account with no identities yet, which sync once an IdP is connected.
   tenant.css hides the table while .onboard is in the page. */
class Onboarding {
    reset() {
        this.section?.remove();
        this.section = null;
    }

    update(assets) {
        if (assets?.length) this.reset();
        if (!assets || assets.length || this.section) return;

        const template = document.getElementById('onboard-template');
        this.section = template.content.firstElementChild.cloneNode(true);
        this.section.querySelectorAll('[data-opens]').forEach(button =>
            button.addEventListener('click', () => document.getElementById(button.dataset.opens).click()));
        template.after(this.section);
    }
}