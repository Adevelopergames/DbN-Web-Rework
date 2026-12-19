// Script de JavaScript hecho por @Adeveloper_games //
// Utilidades de interfaz: creación segura de DOM, avatares, toasts y diálogos.
(function () {
    const DBN = window.DBN;
    const ui = (DBN.ui = {});

    // Crea elementos sin innerHTML: todo texto dinámico pasa por textContent (anti-XSS).
    ui.h = function (tag, attrs, ...children) {
        const el = document.createElement(tag);
        for (const [key, value] of Object.entries(attrs || {})) {
            if (value === null || value === undefined || value === false) continue;
            if (key === "class") el.className = value;
            else if (key === "text") el.textContent = value;
            else if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2).toLowerCase(), value);
            else el.setAttribute(key, value === true ? "" : value);
        }
        for (const child of children.flat()) {
            if (child === null || child === undefined || child === false) continue;
            el.append(child instanceof Node ? child : document.createTextNode(String(child)));
        }
        return el;
    };

    const escapeXml = (text) =>
        String(text).replace(/[<>&"']/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" }[c]));

    // Solo https (y imágenes data: generadas aquí) para avatares.
    ui.safeUrl = function (url) {
        return typeof url === "string" && /^(https:\/\/|data:image\/)/.test(url) ? url : null;
    };

    // Avatar de la cuenta o, si no hay, un círculo con la inicial.
    ui.avatar = function (url, name) {
        const safe = ui.safeUrl(url);
        if (safe) return safe;

        const letter = (String(name || "?").trim().charAt(0) || "?").toUpperCase();
        const svg =
            '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96">' +
            '<rect width="96" height="96" fill="#24100f"/>' +
            '<text x="48" y="62" font-family="Arial, sans-serif" font-size="44" font-weight="700" fill="#f44336" text-anchor="middle">' +
            escapeXml(letter) +
            "</text></svg>";
        return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    };

    ui.formatDate = function (iso) {
        const date = new Date(iso);
        return Number.isNaN(date.getTime())
            ? ""
            : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
    };

    ui.formatMinutes = function (minutes) {
        const total = Math.max(0, Math.round(minutes || 0));
        const hours = Math.floor(total / 60);
        return hours ? `${hours}h ${total % 60}m` : `${total}m`;
    };

    // ---------- Toasts ----------
    ui.toast = function (message, type = "success", duration = 5000) {
        let box = document.getElementById("toasts");
        if (!box) {
            box = ui.h("div", { id: "toasts", role: "status", "aria-live": "polite" });
            document.body.append(box);
        }
        const toast = ui.h("div", { class: `toast ${type}`, text: message });
        box.append(toast);
        setTimeout(() => toast.remove(), duration);
    };

    // ---------- Diálogos ----------
    // Devuelve una promesa con el valor del botón pulsado (o null si se cancela).
    ui.modal = function ({ title, text, content, actions }) {
        return new Promise((resolve) => {
            const previousFocus = document.activeElement;
            const backdrop = ui.h("div", { class: "modal-backdrop" });

            const close = (value) => {
                document.removeEventListener("keydown", onKey);
                backdrop.remove();
                if (previousFocus && previousFocus.focus) previousFocus.focus();
                resolve(value);
            };

            const onKey = (event) => {
                if (event.key === "Escape") close(null);
                if (event.key === "Enter" && event.target.tagName === "INPUT") buttons[buttons.length - 1].click();
            };

            const buttons = actions.map((action) =>
                ui.h("button", {
                    type: "button",
                    class: `btn ${action.class || ""}`.trim(),
                    text: action.label,
                    onclick: () => close(action.value)
                })
            );

            const modal = ui.h(
                "div",
                { class: "modal", role: "dialog", "aria-modal": "true", "aria-label": title },
                ui.h("h3", { text: title }),
                text ? ui.h("p", { text }) : null,
                content || null,
                ui.h("div", { class: "modal-actions" }, buttons)
            );

            backdrop.addEventListener("mousedown", (event) => {
                if (event.target === backdrop) close(null);
            });
            document.addEventListener("keydown", onKey);
            backdrop.append(modal);
            document.body.append(backdrop);

            const focusTarget = modal.querySelector("input") || buttons[buttons.length - 1];
            focusTarget.focus();
        });
    };

    ui.confirm = async function ({ title, text, confirmLabel = "Confirm", danger = false }) {
        const result = await ui.modal({
            title,
            text,
            actions: [
                { label: "Cancel", class: "secondary", value: false },
                { label: confirmLabel, class: danger ? "danger" : "", value: true }
            ]
        });
        return result === true;
    };

    ui.prompt = async function ({ title, text, placeholder = "", defaultValue = "", confirmLabel = "Continue", maxLength = 32 }) {
        const input = ui.h("input", { type: "text", placeholder, maxlength: String(maxLength), value: defaultValue, "aria-label": title });
        const result = await ui.modal({
            title,
            text,
            content: input,
            actions: [
                { label: "Cancel", class: "secondary", value: null },
                { label: confirmLabel, value: "ok" }
            ]
        });
        if (result !== "ok") return null;
        return input.value.trim() || null;
    };
})();
