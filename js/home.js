// Script de JavaScript hecho por @Adeveloper_games //
// Página principal: música de fondo, recomendación del juego y resumen de logros.
(function () {
    const DBN = window.DBN;
    const $ = (id) => document.getElementById(id);
    const { h } = DBN.ui;

    // ---------- Música ----------
    let audioReady = false;

    function setupAudio() {
        if (audioReady) return;
        const audio = $("bg-audio");
        const button = $("audioToggle");
        if (!audio || !button) return;
        audioReady = true;

        const sync = () => {
            button.textContent = audio.paused ? "🔊 Play Music" : "🔈 Pause Music";
        };

        audio.addEventListener("play", sync);
        audio.addEventListener("pause", sync);

        // Los navegadores suelen bloquear el autoplay: si falla, queda el botón.
        audio.play().catch(() => {});
        sync();

        button.addEventListener("click", () => {
            if (audio.paused) audio.play().catch(() => {});
            else audio.pause();
        });
    }

    // ---------- Logros (panel lateral) ----------
    let lastAchievementIds = null;

    async function renderAchievements() {
        const text = $("ach-text");
        const bar = $("ach-bar");
        const last = $("ach-last");
        if (!text) return;

        if (!DBN.user) {
            text.textContent = "Sign in with Discord to track your achievements.";
            bar.style.width = "0%";
            last.hidden = true;
            return;
        }

        try {
            const summary = await DBN.api.achievements();
            text.replaceChildren(
                "You have unlocked ",
                h("strong", { text: `${summary.unlocked}/${summary.total}` }),
                ` (${summary.percent}%)`
            );
            bar.style.width = `${summary.percent}%`;
            last.hidden = false;
            last.replaceChildren(
                "Last achievement: ",
                h("strong", { text: summary.last ? `${summary.last.icon} ${summary.last.name}` : "None yet" })
            );

            const ids = summary.items.filter((item) => item.unlocked).map((item) => item.id);
            if (lastAchievementIds) {
                summary.items
                    .filter((item) => item.unlocked && !lastAchievementIds.includes(item.id))
                    .forEach((item) => DBN.ui.toast(`🏆 Achievement unlocked: ${item.name}`));
            }
            lastAchievementIds = ids;
        } catch (error) {
            console.error(error);
            text.textContent = "Achievements are unavailable right now.";
            bar.style.width = "0%";
            last.hidden = true;
        }
    }

    // ---------- Recomendación ----------
    function paintRecommendation(summary) {
        const yes = $("rec-yes");
        const no = $("rec-no");
        const result = $("rec-result");

        yes.classList.toggle("selected", summary.myVote === "yes");
        no.classList.toggle("selected", summary.myVote === "no");
        yes.setAttribute("aria-pressed", String(summary.myVote === "yes"));
        no.setAttribute("aria-pressed", String(summary.myVote === "no"));

        if (!summary.total) {
            result.replaceChildren("No votes yet. Be the first!");
            return;
        }

        const bar = h("div", { class: "bar", "aria-hidden": "true" }, h("i", { style: `width:${Number(summary.percentYes) || 0}%` }));
        const note = summary.myVote ? " Thanks for voting! You can change your answer any time." : "";
        result.replaceChildren(
            h("strong", { text: `${summary.percentYes}%` }),
            ` of players recommend it (${summary.total} ${summary.total === 1 ? "vote" : "votes"}).${note}`,
            bar
        );
    }

    async function loadRecommendation() {
        try {
            paintRecommendation(await DBN.api.recommendation());
        } catch (error) {
            console.error(error);
            $("rec-result").textContent = "Votes are unavailable right now.";
        }
    }

    async function vote(choice) {
        if (!DBN.user) {
            DBN.promptLogin("Sign in with Discord to vote. One vote per account.");
            return;
        }

        const buttons = [$("rec-yes"), $("rec-no")];
        buttons.forEach((button) => (button.disabled = true));

        try {
            paintRecommendation(await DBN.api.vote(choice));
            DBN.ui.toast("Thanks! Your vote was saved.");
            await renderAchievements();
        } catch (error) {
            console.error(error);
            DBN.ui.toast(error.status === 429 ? "Too many requests. Please wait a moment." : "Your vote couldn't be saved. Please try again.", "error");
        } finally {
            buttons.forEach((button) => (button.disabled = false));
        }
    }

    let recommendationBound = false;

    DBN.pages.home = async function () {
        setupAudio();

        if (!recommendationBound && $("rec-yes")) {
            recommendationBound = true;
            $("rec-yes").addEventListener("click", () => vote("yes"));
            $("rec-no").addEventListener("click", () => vote("no"));
        }

        await Promise.all([loadRecommendation(), renderAchievements()]);
    };
})();
