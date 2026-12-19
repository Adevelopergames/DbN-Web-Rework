// Script de JavaScript hecho por @Adeveloper_games //
// Backend falso para el MODO DEMO: reproduce el contrato de la API real usando localStorage.
// Sirve para probar la web sin servidor ni cuentas. Los datos solo existen en este navegador.
(function () {
    const DBN = window.DBN;
    const KEY = "dbn_mock_v1";
    const INVITE_URL = "https://discord.gg/Fk9uX8AvxY";

    // Misma lista que config/achievements.js del backend.
    const ACHIEVEMENTS = [
        { id: "welcome", name: "Welcome to the Lab", description: "Sign in to the website with Discord.", icon: "🧪", source: "web" },
        { id: "linked", name: "Linked Up", description: "Link your Roblox account.", icon: "🔗", source: "web" },
        { id: "voice", name: "Voice of the Survivors", description: "Tell us whether you recommend the game.", icon: "📣", source: "web" },
        { id: "family", name: "Part of the Family", description: "Join the official Discord server.", icon: "💬", source: "web" },
        { id: "escapee", name: "First Escape", description: "Escape alive from a match (needs a linked Roblox account).", icon: "🏃", source: "game" }
    ];

    const EMPTY_STATS = { matches: 0, wins: 0, escapes: 0, kills: 0, playtimeMinutes: 0 };

    // ---------- Persistencia (con respaldo en memoria si localStorage no está disponible) ----------
    let fallback = null;
    function load() {
        try {
            const parsed = JSON.parse(localStorage.getItem(KEY));
            if (parsed && parsed.users) return parsed;
        } catch (error) { /* se usa el respaldo */ }
        return fallback || { session: null, users: {}, votes: {} };
    }
    function save(data) {
        fallback = data;
        try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (error) { /* solo en memoria */ }
    }

    const slug = (name) => String(name).toLowerCase().replace(/[^a-z0-9]/g, "") || "player";

    function currentUser(data) {
        return data.session ? data.users[data.session] || null : null;
    }

    // ---------- Lógica equivalente a services/achievementService.js ----------
    function unlock(user, id) {
        if (!user.achievements[id]) user.achievements[id] = new Date().toISOString();
    }

    function evaluate(data, user) {
        unlock(user, "welcome");
        if (user.roblox) {
            unlock(user, "linked");
            if (user.stats.escapes >= 1) unlock(user, "escapee");
        }
        if (data.votes[user.id]) unlock(user, "voice");
        if (user.inDiscord) unlock(user, "family");
    }

    function achievementSummary(user) {
        const items = ACHIEVEMENTS.map((a) => ({ ...a, unlocked: Boolean(user.achievements[a.id]), unlockedAt: user.achievements[a.id] || null }));
        const unlocked = items.filter((i) => i.unlocked);
        const last = unlocked.slice().sort((a, b) => b.unlockedAt.localeCompare(a.unlockedAt))[0] || null;
        return {
            total: items.length,
            unlocked: unlocked.length,
            percent: Math.round((unlocked.length / items.length) * 100),
            last: last ? { id: last.id, name: last.name, icon: last.icon, unlockedAt: last.unlockedAt } : null,
            items
        };
    }

    function recommendation(data, user) {
        let yes = 0;
        let no = 0;
        Object.values(data.votes).forEach((v) => (v.vote === "yes" ? yes++ : no++));
        const total = yes + no;
        return {
            yes, no, total,
            percentYes: total ? Math.round((yes / total) * 100) : null,
            myVote: user && data.votes[user.id] ? data.votes[user.id].vote : null
        };
    }

    const publicUser = (user) => ({
        discord: { id: user.id, username: user.username, displayName: user.displayName, avatarURL: null },
        roblox: user.roblox,
        createdAt: user.createdAt
    });

    // ---------- Rutas (mismo contrato que el backend) ----------
    const ok = (data, status = 200) => ({ status, data });
    const unauthorized = () => ({ status: 401, data: { error: "not_authenticated" } });

    const routes = {
        "GET /api/user"(data, user) {
            return ok(user ? { logged: true, user: publicUser(user) } : { logged: false });
        },
        "GET /api/recommendation"(data, user) {
            return ok(recommendation(data, user));
        },
        "POST /api/recommendation"(data, user, body) {
            if (!user) return unauthorized();
            if (!body || (body.vote !== "yes" && body.vote !== "no")) return ok({ error: "invalid_vote" }, 400);
            data.votes[user.id] = { vote: body.vote, at: new Date().toISOString() };
            evaluate(data, user);
            return ok(recommendation(data, user));
        },
        "GET /api/achievements"(data, user) {
            if (!user) return unauthorized();
            evaluate(data, user);
            return ok(achievementSummary(user));
        },
        "GET /api/discord/status"(data, user) {
            if (!user) return unauthorized();
            evaluate(data, user);
            return ok({ configured: true, member: Boolean(user.inDiscord), error: null, inviteUrl: INVITE_URL });
        },
        "GET /api/roblox/status"(data, user) {
            return user ? ok({ available: true }) : unauthorized();
        },
        "POST /api/roblox/unlink"(data, user) {
            if (!user) return unauthorized();
            user.roblox = null;
            return ok({ ok: true });
        },
        "GET /api/progress"(data, user) {
            if (!user) return unauthorized();
            if (!user.roblox) return ok({ linked: false, hasData: false, stats: EMPTY_STATS, updatedAt: null });
            const hasData = Boolean(user.statsUpdatedAt);
            return ok({ linked: true, hasData, stats: { ...EMPTY_STATS, ...user.stats }, updatedAt: user.statsUpdatedAt || null });
        },
        "DELETE /api/account"(data, user) {
            if (!user) return unauthorized();
            delete data.votes[user.id];
            delete data.users[user.id];
            data.session = null;
            return ok({ ok: true });
        },
        "POST /auth/logout"(data) {
            data.session = null;
            return ok({ ok: true });
        }
    };

    const mock = (DBN.mock = {
        INVITE_URL,

        // Equivalente a GET/POST/DELETE contra la API real.
        request(method, path, body) {
            const route = routes[`${method} ${path}`];
            return new Promise((resolve) => {
                setTimeout(() => {
                    if (!route) return resolve({ status: 404, data: { error: "not_found" } });
                    const data = load();
                    const result = route(data, currentUser(data), body);
                    save(data);
                    resolve(result);
                }, 60);
            });
        },

        // ---- Acciones que en la web real ocurren en Discord/Roblox/el juego ----
        login(name) {
            const data = load();
            const id = `demo_${slug(name)}`;
            if (!data.users[id]) {
                data.users[id] = {
                    id, username: slug(name), displayName: name, roblox: null, inDiscord: false,
                    achievements: {}, stats: { ...EMPTY_STATS }, statsUpdatedAt: null,
                    createdAt: new Date().toISOString()
                };
            }
            data.session = id;
            evaluate(data, data.users[id]);
            save(data);
        },

        linkRoblox(name) {
            const data = load();
            const user = currentUser(data);
            if (!user) return false;
            const id = String(100000000 + [...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0));
            user.roblox = { id, username: name, displayName: name, avatarURL: null, linkedAt: new Date().toISOString() };
            evaluate(data, user);
            save(data);
            return true;
        },

        joinDiscord() {
            const data = load();
            const user = currentUser(data);
            if (!user) return;
            user.inDiscord = true;
            evaluate(data, user);
            save(data);
        },

        // Simula lo que haría el servidor del juego con POST /api/game/progress
        simulateGameSession() {
            const data = load();
            const user = currentUser(data);
            if (!user || !user.roblox) return false;
            const roll = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
            const won = Math.random() < 0.5;
            user.stats.matches += 1;
            user.stats.wins += won ? 1 : 0;
            user.stats.escapes += roll(0, 1);
            user.stats.kills += roll(0, 3);
            user.stats.playtimeMinutes += roll(8, 25);
            user.statsUpdatedAt = new Date().toISOString();
            evaluate(data, user);
            save(data);
            return true;
        },

        reset() {
            fallback = null;
            try { localStorage.removeItem(KEY); } catch (error) { /* nada */ }
        }
    });
})();
