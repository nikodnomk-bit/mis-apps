// Ventana de escritorio de Qullqi (antes Mis finanzas), para Windows.
const { app, BrowserWindow, session, shell } = require('electron');
const path = require('path');

// La app se llamaba "Mis finanzas": se sigue usando su carpeta de datos para que no se pierda nada al actualizar.
app.setPath('userData', path.join(app.getPath('appData'), 'Mis finanzas'));

function crearVentana() {
  const w = new BrowserWindow({
    width: 1120, height: 840, minWidth: 380, minHeight: 600,
    title: 'Qullqi', icon: path.join(__dirname, '..', 'build', 'icon.png'), autoHideMenuBar: true, backgroundColor: '#0D1218',
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  w.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
  // Los enlaces externos se abren en el navegador, no dentro de la app.
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) e.preventDefault(); });
}

app.whenReady().then(() => {
  // La pestaña Mercado consulta servicios de internet; aquí se permite leer sus respuestas (CORS).
  session.defaultSession.webRequest.onHeadersReceived((d, cb) => {
    const h = d.responseHeaders || {};
    if (/^https:\/\//.test(d.url)) {
      for (const k of Object.keys(h)) if (k.toLowerCase() === 'access-control-allow-origin') delete h[k];
      h['Access-Control-Allow-Origin'] = ['*'];
    }
    cb({ responseHeaders: h });
  });
  crearVentana();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) crearVentana(); });
});
app.on('window-all-closed', () => app.quit());
