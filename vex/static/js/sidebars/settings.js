class SettingsSidebar {
    constructor(state) {
        this.api = state.api;

        document.getElementById('settings-toggles').addEventListener('change', ({ target }) => {
            const save = target.checked ? this.api.settings.enable : this.api.settings.disable;
            save.call(this.api.settings, target.name).catch(() => target.checked = !target.checked);
        });
    }

    reset() {}
    async reload() {}
}