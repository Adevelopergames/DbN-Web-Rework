// Script de JavaScript hecho por @Adeveloper_games //
// Configuración global y navegación. Es el primer script que se carga.
(function () {
    const DBN = (window.DBN = window.DBN || {});
    DBN.pages = {};

    const params = new URLSearchParams(location.search);
    const isLocalHost = ["localhost", "127.0.0.1"].includes(location.hostname);
    const isFile = location.protocol === "file:";

    // Modo demo: sin backend, los datos viven solo en este navegador (localStorage).
    //   ?demo=1 lo activa, ?demo=0 lo desactiva. Abrir los archivos con file:// también lo activa.
    let demo = false;
    try {
        if (params.get("demo") === "1") localStorage.setItem("dbn_demo", "1");
        if (params.get("demo") === "0") localStorage.removeItem("dbn_demo");
        demo = localStorage.getItem("dbn_demo") === "1";
    } catch (error) {
        demo = params.get("demo") === "1";
    }

    DBN.config = Object.assign(
        {
            API_URL: isLocalHost ? "http://localhost:3000" : "https://dbn-web-backend.onrender.com",
            DEMO: demo || isFile
        },
        window.DBN_CONFIG_OVERRIDE || {}
    );

    // true en la versión de un solo archivo HTML (navegación por #/vista)
    DBN.single = Boolean(window.DBN_SINGLE);
    DBN.isFile = isFile;

    // URL de una vista del sitio ("home" | "dashboard") y, opcionalmente, una sección del dashboard.
    DBN.href = function (view, section) {
        if (DBN.single) return `#/${view}${section ? `/${section}` : ""}`;

        const root = document.body.dataset.root || "";
        const index = isFile ? "index.html" : "";
        const path = view === "dashboard" ? `${root}dashboard/${index}` : (root + index || "./");
        return section ? `${path}#${section}` : path;
    };

    DBN.go = function (view, section) {
        const target = DBN.href(view, section);
        if (DBN.single) {
            location.hash = target;
        } else {
            location.assign(target);
        }
    };

    // Ajusta los enlaces internos marcados con data-nav (necesario con file:// y en la versión de un solo archivo).
    DBN.applyNav = function () {
        document.querySelectorAll("[data-nav]").forEach((link) => {
            link.setAttribute("href", DBN.href(link.dataset.nav, link.dataset.section));
        });
    };

    DBN.currentSection = function () {
        if (DBN.single) return (location.hash.split("/")[2] || "");
        return location.hash.replace(/^#/, "");
    };

    DBN.currentView = function () {
        if (DBN.single) return location.hash.split("/")[1] || "home";
        return document.body.dataset.page || "home";
    };
})();
