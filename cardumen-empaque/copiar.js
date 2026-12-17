// Copia la app (carpeta cardumen/) a la carpeta www que usan Android y Windows.
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..', 'cardumen');
const www = path.join(__dirname, 'www');
fs.rmSync(www, { recursive: true, force: true });
fs.cpSync(raiz, www, { recursive: true });
// Comprueba que no falte ningún archivo que pida la portada.
const html = fs.readFileSync(path.join(www, 'index.html'), 'utf8');
const pide = [...html.matchAll(/(?:src|href)="([^"#:]+)"/g)].map(m => m[1]);
const faltan = pide.filter(p => !fs.existsSync(path.join(www, p)));
if (faltan.length) throw new Error('Faltan archivos: ' + faltan.join(', '));
console.log('cardumen/ copiado a www/ con ' + pide.length + ' archivos enlazados');