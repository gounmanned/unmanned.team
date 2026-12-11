const APP = Object.freeze({
    name: "Unmanned",
    logo: "https://cdn.unmanned.team/img/unmanned.png",
    client: "2314edi18c3o3t8sroh2u2hucf",
    theme: Object.freeze({
        "surface": "#ffffff",
        "surface-alt": "#f2f2f2",
        "line": "#cbd4e1",
        "text-body": "#0b0c0d",
        "text-faint": "#c4c4c4",
        "font-sans": "'Inter', system-ui, sans-serif",
        "brand": "#e01280",
        "accent": "rgba(224,18,128,0.45)"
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
        el.href = APP.logo;
    });
});