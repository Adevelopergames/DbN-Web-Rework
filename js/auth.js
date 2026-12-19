// Script de JavaScript hecho por @Adeveloper_games //
// Sesión del usuario y panel de la cabecera (botón de Discord / tarjeta de usuario con menú).
(function () {
    const DBN = window.DBN;
    const { h } = DBN.ui;

    DBN.user = null;

    const MESSAGES = {
        error: {
            login_required: "Please sign in with Discord first.",
            discord_failed: "Discord sign-in failed. Please try again.",
            discord_unavailable: "Discord sign-in isn't available right now.",
            roblox_failed: "We couldn't link your Roblox account. Please try again.",
            roblox_unavailable: "Roblox linking isn't available right now.",
            roblox_taken: "That Roblox account is already linked to another user."
        },
        linked: { roblox: "Roblox account linked successfully!" }
    };

    // Muestra avisos que el backend deja en la URL (?error=... / ?linked=...) y la limpia.
    function showUrlMessages() {
        if (DBN.single) return;
        const params = new URLSearchParams(location.search);
        const error = MESSAGES.error[params.get("error")];
        const linked = MESSAGES.linked[params.get("linked")];

        if (error) DBN.ui.toast(error, "error", 7000);
        if (linked) DBN.ui.toast(linked, "success");

        if (params.has("error") || params.has("linked")) {
            params.delete("error");
            params.delete("linked");
            const query = params.toString();
            history.replaceState(null, "", location.pathname + (query ? `?${query}` : "") + location.hash);
        }
    }

    function showDemoRibbon() {
        if (!DBN.config.DEMO || document.getElementById("demo-ribbon")) return;

        const reset = h("button", {
            type: "button",
            text: "Reset demo data",
            onclick: async () => {
                const sure = await DBN.ui.confirm({ title: "Reset demo data?", text: "This clears the demo account, votes and progress stored in this browser.", confirmLabel: "Reset", danger: true });
                if (!sure) return;
                DBN.mock.reset();
                location.reload();
            }
        });

        const exit = !DBN.single && !DBN.isFile
            ? h("button", { type: "button", text: "Exit demo", onclick: () => { location.href = location.pathname + "?demo=0"; } })
            : null;

        document.body.prepend(
            h("div", { class: "demo-ribbon", id: "demo-ribbon" },
                "🧪 Demo mode: no server, no real accounts. Everything is stored only in this browser.",
                reset,
                exit)
        );
    }

    // Inicia sesión con Discord (en demo pide un nombre de prueba).
    DBN.login = async function (next) {
        const target = next || DBN.currentView();

        if (DBN.config.DEMO) {
            const name = await DBN.ui.prompt({
                title: "Demo sign-in",
                text: "Pick any name. In the real site this step happens on Discord.",
                placeholder: "Your demo name",
                defaultValue: "Survivor",
                confirmLabel: "Sign in"
            });
            if (!name) return;
            DBN.mock.login(name);
            location.reload();
            return;
        }

        location.href = `${DBN.config.API_URL}/auth/discord?next=${encodeURIComponent(target)}`;
    };

    // Para acciones que exigen sesión estando deslogueado: avisa y resalta el botón.
    DBN.promptLogin = function (message) {
        DBN.ui.toast(message || "Sign in with Discord to continue.", "info");
        const button = document.getElementById("discord-login");
        if (button) {
            button.classList.remove("pulse");
            void button.offsetWidth; // reinicia la animación
            button.classList.add("pulse");
            button.focus({ preventScroll: false });
        }
    };

    DBN.logout = async function () {
        try {
            await DBN.api.logout();
        } catch (error) {
            console.error(error);
        }
        if (DBN.single) {
            location.hash = "#/home";
            location.reload();
        } else {
            location.assign(DBN.href("home"));
        }
    };

    DBN.robloxLinkUrl = () => `${DBN.config.API_URL}/auth/roblox`;

    function renderLoginButton(panel) {
        const button = document.getElementById("discord-login");
        if (!button) return;
        button.hidden = false;
        button.onclick = () => DBN.login();
        panel.querySelector(".user-card")?.remove();
        panel.querySelector(".user-menu")?.remove();
    }

    function renderUser(panel, user) {
        const discord = user.discord;
        const name = discord.displayName || discord.username || "Player";

        document.getElementById("discord-login")?.setAttribute("hidden", "");

        const card = h("button", { class: "user-card", id: "user-card", type: "button", "aria-haspopup": "true", "aria-expanded": "false" },
            h("img", { src: DBN.ui.avatar(discord.avatarURL, name), alt: "" }),
            h("div", { class: "user-info" },
                h("div", { class: "user-name", text: name }),
                h("div", { class: "user-status", text: "🟢 Connected with Discord" })),
            h("div", { class: "user-arrow", "aria-hidden": "true", text: "▼" }));

        const item = (label, action, id) => h("button", { type: "button", id, text: label, onclick: action });

        const menu = h("div", { class: "user-menu", id: "user-menu" },
            item("👤 Dashboard", () => DBN.go("dashboard"), "dashboard-button"),
            item("🎮 Roblox Profile", () => DBN.go("dashboard", "roblox")),
            item("🏆 Achievements", () => DBN.go("dashboard", "achievements")),
            item("⚙ Settings", () => DBN.go("dashboard", "settings")),
            h("hr"),
            item("🚪 Logout", () => DBN.logout(), "logout-button"));

        const setOpen = (open) => {
            menu.classList.toggle("show", open);
            card.classList.toggle("open", open);
            card.setAttribute("aria-expanded", String(open));
        };

        card.addEventListener("click", (event) => {
            event.stopPropagation();
            setOpen(!menu.classList.contains("show"));
        });
        menu.addEventListener("click", (event) => event.stopPropagation());
        document.addEventListener("click", () => setOpen(false));
        document.addEventListener("keydown", (event) => { if (event.key === "Escape") setOpen(false); });

        panel.append(card, menu);
    }

    // Se ejecuta una vez por carga de página.
    DBN.initAuth = async function () {
        const panel = document.getElementById("user-panel");
        if (!panel) return;

        showDemoRibbon();

        try {
            const data = await DBN.api.user();
            DBN.user = data.logged ? data.user : null;
        } catch (error) {
            console.error("No se pudo comprobar la sesión:", error);
            DBN.user = null;
        }

        if (DBN.user) renderUser(panel, DBN.user);
        else renderLoginButton(panel);

        showUrlMessages();
    };

    // Arranque estándar de una página: sesión y después el contenido de su vista.
    DBN.boot = async function (view) {
        DBN.applyNav();
        await DBN.initAuth();
        if (DBN.pages[view]) await DBN.pages[view]();
    };
})();
