// Script de JavaScript hecho por @Adeveloper_games //
// Genera UN SOLO archivo HTML con toda la web (home + dashboard) para probarla en local, en modo demo.
// Uso:  node tools/build-local.mjs [--out dist/dbn-local-test.html] [--assets-dir carpeta-optimizada] [--no-audio]
//
// --assets-dir: carpeta con versiones ligeras de las imágenes/audio con la MISMA ruta relativa
//               (se admite otra extensión: .webp, .jpg, .mp3). Si no se indica, se usan los originales.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const args = process.argv.slice(2);
const option = (name, fallback) => {
    const index = args.indexOf(name);
    return index >= 0 ? args[index + 1] : fallback;
};
const out = path.resolve(option("--out", path.join(root, "dist", "dbn-local-test.html")));
const assetsDir = option("--assets-dir") && path.resolve(option("--assets-dir"));
const noAudio = args.includes("--no-audio");

const MIME = {
    ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp",
    ".mp3": "audio/mpeg", ".svg": "image/svg+xml"
};

const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");

// Busca el archivo (optimizado si existe) y lo devuelve como data URI.
function dataUri(relPath) {
    const decoded = decodeURIComponent(relPath);
    const { dir, name, ext } = path.parse(decoded);
    const candidates = [];

    if (assetsDir) {
        for (const e of [ext, ".webp", ".jpg", ".mp3"]) candidates.push(path.join(assetsDir, dir, name + e));
    }
    candidates.push(path.join(root, decoded));

    const file = candidates.find((candidate) => fs.existsSync(candidate));
    if (!file) {
        console.warn(`  aviso: no existe ${decoded}`);
        return relPath;
    }
    const mime = MIME[path.extname(file).toLowerCase()] || "application/octet-stream";
    return `data:${mime};base64,${fs.readFileSync(file).toString("base64")}`;
}

// Rutas relativas dentro de un CSS (relativas a la carpeta del CSS) -> relativas a la raíz.
function inlineCss(rel) {
    const dir = path.posix.dirname(rel);
    return read(rel).replace(/url\(\s*["']?([^"')]+)["']?\s*\)/g, (match, url) => {
        if (/^(data:|https?:)/.test(url)) return match;
        return `url("${dataUri(path.posix.normalize(path.posix.join(dir, url)))}")`;
    });
}

const home = read("index.html");
const dashboard = read("dashboard/index.html");

const pick = (html, regex, label) => {
    const match = html.match(regex);
    if (!match) throw new Error(`No se encontró ${label}`);
    return match[0];
};

const header = pick(home, /<header class="sitebar"[\s\S]*?<\/header>/, "header");
const footer = pick(home, /<footer class="sitefoot"[\s\S]*?<\/footer>/, "footer");
const mainHome = pick(home, /<main data-view="home"[\s\S]*?<\/main>/, "main home");
const mainDash = pick(dashboard, /<main data-view="dashboard"[\s\S]*?<\/main>/, "main dashboard");

// Imágenes y audio referenciados desde el HTML
let body = [header, mainHome, mainDash, footer].join("\n");
body = body.replace(/<audio[^>]*>/g, (tag) => (noAudio ? "" : tag));
body = body.replace(/\bsrc="([^"]+\.(?:png|jpe?g|webp|mp3))"/g, (match, src) => `src="${dataUri(src)}"`);

const css = ["css/site.css", "css/home.css", "css/dashboard.css"].map(inlineCss).join("\n");

const scripts = ["js/config.js", "js/ui.js", "js/mock-api.js", "js/api.js", "js/auth.js", "js/home.js", "js/dashboard.js"]
    .map(read)
    .join("\n;\n");

// Router por hash: #/home y #/dashboard[/seccion]
const router = `
(function () {
    const DBN = window.DBN;
    const titles = { home: "Dead By NightLight - Official Page", dashboard: "Dashboard - Dead By NightLight" };

    function show() {
        const view = DBN.currentView() === "dashboard" ? "dashboard" : "home";
        document.querySelectorAll("main[data-view]").forEach((main) => { main.hidden = main.dataset.view !== view; });
        document.body.dataset.page = view;
        document.title = titles[view];
        window.scrollTo(0, 0);
        return view;
    }

    async function onRoute() {
        const view = show();
        if (DBN.pages[view]) await DBN.pages[view]();
    }

    document.addEventListener("DOMContentLoaded", async () => {
        DBN.applyNav();
        await DBN.initAuth();
        await onRoute();
        window.addEventListener("hashchange", onRoute);
    });
})();`;

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Dead By NightLight - Official Page</title>
  <!-- Versión de PRUEBAS en un solo archivo (modo demo). Generada con tools/build-local.mjs -->
  <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;600;700&family=Inter:wght@300;400;600;700;800&display=swap" rel="stylesheet">
  <style>
${css}
  </style>
</head>
<body data-page="home" data-root="">
  <div class="wrap">
${body}
  </div>
  <script>window.DBN_SINGLE = true; window.DBN_CONFIG_OVERRIDE = { DEMO: true };</script>
  <script>
${scripts}
${router}
  </script>
</body>
</html>
`;

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, html);
console.log(`Generado ${path.relative(process.cwd(), out)} (${(html.length / 1024 / 1024).toFixed(2)} MB)`);
