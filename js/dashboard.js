// Script de JavaScript hecho por @Adeveloper_games //
// Dashboard del jugador: perfil de Discord, Roblox, servidor de Discord, logros, progreso y ajustes.
(function () {
    const DBN = window.DBN;
    const { h } = DBN.ui;
    const $ = (id) => document.getElementById(id);

    const unavailable = (text) => h("p", { class: "error-line", text });

    // ---------- Perfil de Discord ----------
    function renderProfile(user) {
        const discord = user.discord;
        const name = discord.displayName || discord.username || "Player";

        $("welcome-name").textContent = name;
        $("discord-name").textContent = name;
        $("discord-username").textContent = `@${discord.username || "unknown"}`;
        $("discord-id").textContent = DBN.config.DEMO ? "Demo account" : discord.id || "Unavailable";

        const avatar = $("discord-avatar");
        avatar.src = DBN.ui.avatar(discord.avatarURL, name);
    }

    // ---------- Roblox ----------
    async function renderRoblox(user) {
        const box = $("roblox-content");
        const roblox = user.roblox;

        if (roblox) {
            box.replaceChildren(
                h("div", { class: "linked-account" },
                    h("img", { src: DBN.ui.avatar(roblox.avatarURL, roblox.displayName), alt: "" }),
                    h("div", {},
                        h("strong", { text: roblox.displayName || roblox.username }),
                        h("span", { text: `@${roblox.username} · linked ${DBN.ui.formatDate(roblox.linkedAt)}` }))),
                h("p", { text: "Your in-game progress is synced to this account." }),
                h("div", { class: "card-actions" },
                    h("button", { class: "btn danger small", type: "button", text: "Unlink account", onclick: unlinkRoblox }))
            );
            return;
        }

        let available = false;
        try {
            available = (await DBN.api.robloxStatus()).available;
        } catch (error) {
            console.error(error);
        }

        box.replaceChildren(
            h("p", { text: "Your Roblox account has not been linked yet. Link it to track your progress and unlock in-game achievements." }),
            h("div", { class: "card-actions" },
                h("button", {
                    class: "btn small", type: "button", disabled: !available,
                    text: available ? "Link Roblox account" : "Not available yet",
                    onclick: linkRoblox
                }))
        );
    }

    async function linkRoblox() {
        if (!DBN.config.DEMO) {
            location.href = DBN.robloxLinkUrl();
            return;
        }

        const name = await DBN.ui.prompt({
            title: "Demo: link Roblox",
            text: "Type any Roblox username. In the real site you'd authorize on Roblox.",
            placeholder: "Roblox username",
            defaultValue: "NightlightFan",
            confirmLabel: "Link",
            maxLength: 20
        });
        if (!name) return;
        DBN.mock.linkRoblox(name);
        DBN.ui.toast("Roblox account linked successfully!");
        await refresh();
    }

    async function unlinkRoblox() {
        const sure = await DBN.ui.confirm({
            title: "Unlink Roblox?",
            text: "Your in-game progress stays saved and will show again if you re-link this account.",
            confirmLabel: "Unlink",
            danger: true
        });
        if (!sure) return;

        try {
            await DBN.api.unlinkRoblox();
            DBN.ui.toast("Roblox account unlinked.", "info");
            await refresh();
        } catch (error) {
            console.error(error);
            DBN.ui.toast("Couldn't unlink the account. Please try again.", "error");
        }
    }

    // ---------- Servidor de Discord ----------
    async function renderDiscord() {
        const box = $("discord-content");

        let status;
        try {
            status = await DBN.api.discordStatus();
        } catch (error) {
            console.error(error);
            box.replaceChildren(unavailable("Couldn't load your Discord server status."));
            return;
        }

        const join = h("a", { class: "btn small", href: status.inviteUrl, target: "_blank", rel: "noopener noreferrer", text: "Join the server",
            onclick: () => { if (DBN.config.DEMO) DBN.mock.joinDiscord(); } });
        const check = h("button", { class: "btn secondary small", type: "button", text: "I've joined: check again", onclick: async (event) => {
            event.target.disabled = true;
            await renderDiscord();
            await renderAchievements();
        } });

        if (!status.configured) {
            box.replaceChildren(
                h("p", { text: "Join our community server for updates, events and support." }),
                h("div", { class: "card-actions" }, join));
        } else if (status.error) {
            box.replaceChildren(
                h("p", { text: "We couldn't verify your membership right now." }),
                h("div", { class: "card-actions" }, join, check));
        } else if (status.member) {
            box.replaceChildren(
                h("span", { class: "status-badge", text: "✓ You're in the server" }),
                h("p", { text: "Thanks for being part of the community!", style: "margin-top:12px" }));
        } else {
            box.replaceChildren(
                h("p", { text: "You haven't joined the official server yet. Join to unlock the “Part of the Family” achievement." }),
                h("div", { class: "card-actions" }, join, check));
        }
    }

    // ---------- Logros ----------
    async function renderAchievements() {
        const box = $("achievements-content");

        let summary;
        try {
            summary = await DBN.api.achievements();
        } catch (error) {
            console.error(error);
            box.replaceChildren(unavailable("Couldn't load your achievements."));
            return;
        }

        box.replaceChildren(
            h("div", { class: "ach-header" },
                h("p", { style: "margin:0" }, `Unlocked ${summary.unlocked} of ${summary.total} (${summary.percent}%)`),
                summary.last ? h("span", { class: "muted-line", text: `Latest: ${summary.last.icon} ${summary.last.name}` }) : null),
            h("div", { class: "bar", "aria-hidden": "true" }, h("i", { style: `width:${Number(summary.percent) || 0}%` })),
            h("ul", { class: "ach-list" },
                summary.items.map((item) =>
                    h("li", { class: `ach-item${item.unlocked ? "" : " locked"}` },
                        h("div", { class: "ach-icon", "aria-hidden": "true", text: item.icon }),
                        h("div", {},
                            h("strong", { text: item.name }),
                            h("small", { text: item.description }),
                            item.unlocked
                                ? h("small", { class: "ach-date", text: `Unlocked ${DBN.ui.formatDate(item.unlockedAt)}` })
                                : h("small", { text: item.source === "game" ? "Earned in the game" : "Locked" })))))
        );
    }

    // ---------- Estadísticas / progreso de Roblox ----------
    async function renderStats() {
        const box = $("stats-content");

        let progress;
        try {
            progress = await DBN.api.progress();
        } catch (error) {
            console.error(error);
            box.replaceChildren(unavailable("Couldn't load your statistics."));
            return;
        }

        if (!progress.linked) {
            box.replaceChildren(h("p", { text: "Link your Roblox account to see your Dead By NightLight statistics here." }));
            return;
        }

        if (!progress.hasData) {
            box.replaceChildren(h("p", { text: "No game data yet. Play a match and your progress will show up here." }));
            return;
        }

        const stat = (value, label) => h("div", { class: "stat" }, h("strong", { text: value }), h("span", { text: label }));
        const s = progress.stats;

        box.replaceChildren(
            h("div", { class: "stats-grid" },
                stat(String(s.matches), "Matches"),
                stat(String(s.wins), "Wins"),
                stat(String(s.escapes), "Escapes"),
                stat(String(s.kills), "Kills"),
                stat(DBN.ui.formatMinutes(s.playtimeMinutes), "Playtime")),
            h("p", { class: "muted-line", style: "margin-top:12px", text: `Last synced: ${DBN.ui.formatDate(progress.updatedAt)}` })
        );
    }

    // ---------- Ajustes ----------
    function renderSettings() {
        $("settings-content").replaceChildren(
            h("p", { text: "Manage your session and your data." }),
            h("div", { class: "card-actions" },
                h("button", { class: "btn secondary small", type: "button", text: "Log out", onclick: () => DBN.logout() }),
                h("button", { class: "btn danger small", type: "button", text: "Delete my account", onclick: deleteAccount })),
            h("p", { class: "muted-line", style: "margin-top:12px", text: "Deleting your account removes your profile, your vote and your Roblox link from our servers. Game progress already saved in the game isn't affected." })
        );
    }

    async function deleteAccount() {
        const sure = await DBN.ui.confirm({
            title: "Delete your account?",
            text: "This permanently removes your profile, your recommendation vote and your Roblox link. This can't be undone.",
            confirmLabel: "Delete account",
            danger: true
        });
        if (!sure) return;

        try {
            await DBN.api.deleteAccount();
            if (DBN.single) {
                location.hash = "#/home";
                location.reload();
            } else {
                location.assign(DBN.href("home"));
            }
        } catch (error) {
            console.error(error);
            DBN.ui.toast("Couldn't delete the account. Please try again.", "error");
        }
    }

    // ---------- Caja de pruebas (solo modo demo) ----------
    function renderDemoBox() {
        const box = $("demo-box");
        if (!box) return;
        box.hidden = !DBN.config.DEMO;
        if (!DBN.config.DEMO) return;

        const simulate = $("demo-simulate");
        simulate.onclick = async () => {
            if (!DBN.mock.simulateGameSession()) {
                DBN.ui.toast("Link a Roblox account first.", "info");
                return;
            }
            DBN.ui.toast("Simulated game session synced.");
            await Promise.all([renderStats(), renderAchievements()]);
        };
    }

    // ---------- Orquestación ----------
    async function refresh() {
        const data = await DBN.api.user();
        if (!data.logged) return leave();
        DBN.user = data.user;

        renderProfile(data.user);
        await Promise.all([renderRoblox(data.user), renderDiscord(), renderAchievements(), renderStats()]);
    }

    function leave() {
        if (DBN.single) location.hash = "#/home";
        else location.replace(DBN.href("home"));
    }

    function scrollToSection() {
        const section = DBN.currentSection();
        const target = section && document.getElementById(section);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    DBN.pages.dashboard = async function () {
        const errorBox = $("dashboard-error");
        errorBox.hidden = true;

        if (!DBN.user) return leave();

        try {
            renderSettings();
            renderDemoBox();
            await refresh();
            scrollToSection();
        } catch (error) {
            console.error("Error al cargar el Dashboard:", error);
            errorBox.textContent = "We couldn't load your dashboard. Check your connection and try again.";
            errorBox.hidden = false;
        }
    };
})();
