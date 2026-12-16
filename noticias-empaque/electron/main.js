// Ventana de escritorio de Mis noticias (Windows).
const { app, BrowserWindow, session, shell } = require('electron');
const path = require('path');

function crearVentana() {
  const w = new BrowserWindow({
    width: 1180, height: 880, minWidth: 380, minHeight: 600,
    title: 'Mis noticias', autoHideMenuBar: true, backgroundColor: '#0A0B10',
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
  // Permite leer las noticias descargadas de GitHub (CORS).
  s.webRequest.onHeadersReceived({ urls: ['https://raw.githubusercontent.com/*'] }, (d, cb) => {
    const h = d.responseHeaders || {};
    for (const k of Object.keys(h)) if (k.toLowerCase() === 'access-control-allow-origin') delete h[k];
    h['Access-Control-Allow-Origin'] = ['*'];
    cb({ responseHeaders: h });
  });
  crearVentana();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) crearVentana(); });
});
app.on('window-all-closed', () => app.quit());
