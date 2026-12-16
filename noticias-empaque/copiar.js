// Copia la app (noticias/index.html) a la carpeta www que usan Android y Windows,
// con sus tipos de letra, y le incluye una copia de los libros y la historia
// para que funcione sin internet desde el primer uso.
const fs = require('fs'), path = require('path');
const raiz = path.join(__dirname, '..', 'noticias');
const www = path.join(__dirname, 'www');
fs.mkdirSync(www, { recursive: true });
let html = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const libros = JSON.parse(fs.readFileSync(path.join(raiz, 'libros.json'), 'utf8'));
const marca = '/*LIBROS*/null';
if (!html.includes(marca)) throw new Error('No se encontró el lugar de los libros en index.html');
html = html.replace(marca, () => JSON.stringify(libros).replace(/</g, '\\u003c'));
fs.writeFileSync(path.join(www, 'index.html'), html);
fs.cpSync(path.join(raiz, 'fonts'), path.join(www, 'fonts'), { recursive: true });
console.log('noticias/index.html copiado a www/index.html con ' + libros.libros.length + ' libros, ' +
  (libros.historia || []).length + ' resúmenes de historia y ' + fs.readdirSync(path.join(www, 'fonts')).length + ' archivos de letra');
