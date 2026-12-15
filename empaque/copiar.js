// Copia la app (finanzas.html) a la carpeta www que usan Android y Windows.
const fs = require('fs'), path = require('path');
const www = path.join(__dirname, 'www');
fs.mkdirSync(www, { recursive: true });
fs.copyFileSync(path.join(__dirname, '..', 'finanzas.html'), path.join(www, 'index.html'));
console.log('finanzas.html copiado a www/index.html');
