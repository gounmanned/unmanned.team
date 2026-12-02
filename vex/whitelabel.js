const APP = Object.freeze({
    name: "Habit",
    logo: "https://cycurion.com/logo-square.png",
    favicon: "https://cycurion.com/logo-square.png",
    theme: Object.freeze({
        "surface": "#ffffff",
        "surface-alt": "#f2f2f2",
        "line": "#cbd4e1",
        "text-body": "#0b0c0d",
        "text-faint": "#c4c4c4",
        "font-sans": "'Inter', system-ui, sans-serif",
        "brand": "#1F6FD6",
        "accent": "rgba(31, 111, 214, 0.45)",
    })
});

for (const [key, value] of Object.entries(APP.theme)) {
    document.documentElement.style.setProperty(`--${key}`, value);
}

document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-brand-name]").forEach(el => {
        el.textContent = APP.name;
    });
    document.querySelectorAll("[data-brand-logo]").forEach(el => {
        el.src = APP.logo;
        el.alt = APP.name;
    });
    document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach(el => {
        el.href = APP.favicon;
    });
});