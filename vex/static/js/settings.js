class Settings {
    constructor(api) {
        this.api = api;
        this.listeners = [];
        this.run = 0;
        this.reset();
    }

    get(name) {
        return this.off && !this.off.includes(name);
    }

    async set(name, enabled) {
        try {
            await (enabled ? this.api.enable(name) : this.api.disable(name));
        } finally {
            await this.load();
        }
    }

    onChange(fn) {
        this.listeners.push(fn);
    }

    // settings returned by the API are disabled
    async load() {
        const run = ++this.run;
        let off = null;

        try {
            off = (await this.api.list() ?? []).map(s => s.name);
        } catch (err) {
            console.error('settings failed to load', err);
        }

        if (run === this.run) this.update(off);
    }

    reset() {
        this.run++;
        this.update(null);
    }

    update(off) {
        this.off = off;
        this.listeners.forEach(fn => fn());
    }
}