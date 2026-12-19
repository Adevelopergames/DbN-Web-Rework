// Script de JavaScript hecho por @Adeveloper_games //
// Cliente de la API. En modo demo habla con DBN.mock; si no, con el backend real.
(function () {
    const DBN = window.DBN;

    async function request(method, path, body) {
        let status;
        let data;

        if (DBN.config.DEMO) {
            ({ status, data } = await DBN.mock.request(method, path, body));
        } else {
            const options = {
                method,
                credentials: "include",
                headers: { Accept: "application/json" }
            };
            if (body !== undefined) {
                options.headers["Content-Type"] = "application/json";
                options.body = JSON.stringify(body);
            }
            const response = await fetch(DBN.config.API_URL + path, options);
            status = response.status;
            data = await response.json().catch(() => ({}));
        }

        if (status < 200 || status >= 300) {
            const error = new Error((data && data.error) || `HTTP ${status}`);
            error.status = status;
            throw error;
        }
        return data;
    }

    DBN.api = {
        user: () => request("GET", "/api/user"),
        recommendation: () => request("GET", "/api/recommendation"),
        vote: (vote) => request("POST", "/api/recommendation", { vote }),
        achievements: () => request("GET", "/api/achievements"),
        discordStatus: () => request("GET", "/api/discord/status"),
        robloxStatus: () => request("GET", "/api/roblox/status"),
        unlinkRoblox: () => request("POST", "/api/roblox/unlink", {}),
        progress: () => request("GET", "/api/progress"),
        deleteAccount: () => request("DELETE", "/api/account"),
        logout: () => request("POST", "/auth/logout", {})
    };
})();
