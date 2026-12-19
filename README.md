# DbN-Web-Rework

Web oficial de **Dead By NightLight** (HTML/CSS/JS estático, lista para GitHub Pages con `CNAME`).

## Estructura
- `index.html` – página principal (recomendación del juego, logros, música).
- `dashboard/` – panel del jugador (Discord, Roblox, servidor de Discord, logros, estadísticas, ajustes).
- `css/site.css` (común), `css/home.css`, `css/dashboard.css`.
- `js/config.js` (URL de la API, modo demo), `api.js` (cliente), `mock-api.js` (backend falso para demo), `auth.js`, `home.js`, `dashboard.js`, `ui.js`.
- `tools/build-local.mjs` – genera un único HTML de pruebas.

## Backend
La URL se define en `js/config.js` (`https://dbn-web-backend.onrender.com`; en `localhost` usa `http://localhost:3000`). Repositorio: `DbN-Web-Backend`.

## Probar en local
- **Con backend real**: arranca el backend con `DEV_AUTH=true` y `FRONTEND_URL=http://localhost:5500`, sirve esta carpeta (`python3 -m http.server 5500`) y entra en `http://localhost:3000/auth/dev-login?name=Tester`.
- **Modo demo (sin servidor)**: abre `index.html` con doble clic (`file://`) o añade `?demo=1` a la URL (`?demo=0` lo desactiva). Los datos se guardan solo en tu navegador.
- **Un solo archivo**: `node tools/build-local.mjs` → `dist/dbn-local-test.html` (opcional `--assets-dir` con imágenes/audio ligeros).

## Nota sobre el banner
`Banners-DbN/Primera Captura Profesional - Piso Superior del Laboratorio Nacional.png` pesa 2 bytes en el ZIP recibido (archivo vacío/corrupto). La web lo usa primero y, si no carga, muestra el banner del Sexto Aniversario. Sube la imagen real y se verá sola.
