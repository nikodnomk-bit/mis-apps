/* Copia local de la app para abrirla sin conexión. Cambia V al publicar una versión nueva. */
const V = 'cardumen-3.1.2';
const A = ['./', 'index.html', 'css/app.css', 'lib/three.min.js', 'lib/outfit.woff2', 'icono.svg', 'manifest.webmanifest', ...['core', 'i18n', 'charts', 'ciencia', 'datos', 'diagramas', 'estructuras', 'calculos4', 'calculos1', 'calculos2', 'calculos3', 'guia', 'contenido', 'leyes', 'contenido2', 'pez3d', 'peces3d', 'crust3d', 'fisiologia', 'anatomia', 'atlas2', 'atlas', 'enfermedades', 'legislacion', 'informe', 'app'].map(x => `js/${x}.js`), ...['en', 'pt', 'de', 'zh', 'ja'].map(x => `i18n/m-${x}.js`)];
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(A)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cardumen-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return; e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request))); });
