// Ventana de escritorio de Cardumen (Windows).
const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

function crearVentana() {
  const w = new BrowserWindow({
    width: 1280, height: 860, minWidth: 380, minHeight: 600,
    title: 'Cardumen', autoHideMenuBar: true, backgroundColor: '#4A554C',
    icon: path.join(__dirname, '..', 'assets', 'icono-windows.png'),
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false }
  });
  w.loadFile(path.join(__dirname, '..', 'www', 'index.html'));
  // Las fuentes oficiales y el traductor se abren en el navegador, no dentro de la app.
  w.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  w.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file:')) { e.preventDefault(); if (/^https?:\/\//.test(url)) shell.openExternal(url); } });
}

// Una sola ventana a la vez, para que dos copias no se pisen los datos guardados.
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { const w = BrowserWindow.getAllWindows()[0]; if (w) { if (w.isMinimized()) w.restore(); w.focus(); } });
  app.whenReady().then(() => { crearVentana(); app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) crearVentana(); }); });
}
app.on('window-all-closed', () => app.quit());