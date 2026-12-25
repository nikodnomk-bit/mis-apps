// Ventana de escritorio de Nuntius (Windows).
const { app, BrowserWindow, session, shell } = require('electron');
const path = require('path');

// La app se llamaba "Mis noticias": se sigue usando esa carpeta de datos para no perder lo guardado.
app.setPath('userData', path.join(app.getPath('appData'), 'Mis noticias'));
// Necesario en Windows para que se vean las notificaciones de las alertas.
if (process.platform === 'win32') app.setAppUserModelId('co.misnoticias.app');

function crearVentana() {
  const w = new BrowserWindow({
    width: 1180, height: 880, minWidth: 380, minHeight: 600,
    title: 'Nuntius', autoHideMenuBar: true, backgroundColor: '#0A0B10',
    icon: path.join(__dirname, '..', 'assets', 'icono-windows.png'),
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  w.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
  // Las notas completas se abren en el navegador, no dentro de la app.
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
}

app.whenReady().then(() => {
  const s = session.defaultSession;
  // YouTube pide saber desde dónde se reproduce el video; una app local no lo dice sola.
  s.webRequest.onBeforeSendHeaders({ urls: ['https://*.youtube-nocookie.com/*', 'https://*.youtube.com/*', 'https://*.googlevideo.com/*', 'https://*.ytimg.com/*'] }, (d, cb) => {
    const h = d.requestHeaders;
    if (!h.Referer && !h.referer) h.Referer = 'https://www.youtube-nocookie.com/';
    cb({ requestHeaders: h });
  });
  // Permite leer las noticias descargadas de GitHub y las búsquedas de Google Noticias (CORS).
  s.webRequest.onHeadersReceived({ urls: ['https://raw.githubusercontent.com/*', 'https://news.google.com/rss/*'] }, (d, cb) => {
    const h = d.responseHeaders || {};
    for (const k of Object.keys(h)) if (k.toLowerCase() === 'access-control-allow-origin') delete h[k];
    h['Access-Control-Allow-Origin'] = ['*'];
    cb({ responseHeaders: h });
  });
  crearVentana();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) crearVentana(); });
});
app.on('window-all-closed', () => app.quit());
