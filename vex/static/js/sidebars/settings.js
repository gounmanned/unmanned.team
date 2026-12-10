class SettingsSidebar {
    constructor(state) {
        this.api = state.api;

        document.getElementById('settings-toggles').addEventListener('change', ({ target }) => {
            const save = target.checked ? this.api.settings.enable : this.api.settings.disable;
            save.call(this.api.settings, target.name).catch(() => target.checked = !target.checked);
        });
    }

    reset() {}

    async reload() {
        const off = new Set((await this.api.settings.list() ?? []).map(s => s.name));

        for (const input of document.querySelectorAll('#settings-toggles input[name]')) {
            input.checked = !off.has(input.name);
        }
    }    
}