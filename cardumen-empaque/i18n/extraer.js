// Extrae los textos en español de la app para traducirlos. Uso: node extraer.js <carpeta cardumen> <salida.json>
const fs = require('fs'), path = require('path'), acorn = require('acorn'), walk = require('acorn-walk');
const raiz = process.argv[2], sal = process.argv[3], K = new Set();
const letras = t => /[A-Za-zÁÉÍÓÚÑáéíóúñü]{2,}/.test(t);
const codigo = t => /=>|function|\bvar\(|https?:|^[#.@]|px\b|rgba?\(|^\s*[\[{(]|\$\{|^[a-z][a-zA-Z0-9_]*$|^[a-z0-9_-]+(\.[a-z0-9]+)+$|^[A-Za-z]{1,3}\d|^\d/.test(t);
const cita = t => /^[A-ZÁÉÍÓÚÑ][A-Za-zÀ-ÿ'-]+,? (?:[A-Z]\.\s?)+[A-Z]?\.?[,;(]|\(\d{4}[a-z]?\)\.\s|\bdoi:|ISBN/.test(t);
const util = t => { t = t.replace(/\s+/g, ' ').trim(); if (t.length < 2 || !letras(t) || codigo(t) || cita(t)) return null; if (!/[A-ZÁÉÍÓÚÑ]|[áéíóúñ¿¡]| /.test(t)) return null; return t; };
const add = t => { const u = util(t); if (u) K.add(u); };
const entidades = s => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
// texto de un trozo de HTML con marcadores {0}: devuelve los textos entre etiquetas y los valores de atributos visibles
function html(s) {
  for (const m of s.matchAll(/(?:placeholder|aria-label|title|alt)="([^"]*)"/g)) trozo(m[1]);
  const sin = s.replace(/<[^>]*>/g, '\u0000');
  for (const p of sin.split('\u0000')) trozo(entidades(p));
}
function trozo(p) {
  const t = p.replace(/\s+/g, ' ').trim(); if (!t) return;
  if (/\{\d+\}/.test(t)) { const sinB = t.replace(/^(\{\d+\}\s*)+|(\s*\{\d+\})+$/g, ''); if (util(sinB.replace(/\{\d+\}/g, 'X'))) K.add(renum(sinB)); for (const seg of t.split(/\{\d+\}/)) add(seg); }
  else add(t);
}
const renum = t => { let i = 0; return t.replace(/\{\d+\}/g, () => '{' + i++ + '}'); };
for (const f of fs.readdirSync(path.join(raiz, 'js')).filter(f => f.endsWith('.js'))) {
  const src = fs.readFileSync(path.join(raiz, 'js', f), 'utf8'); let ast;
  try { ast = acorn.parse(src, { ecmaVersion: 2023, sourceType: 'script' }); } catch (e) { console.error('No se pudo leer', f, e.message); continue; }
  walk.full(ast, n => {
    if (n.type === 'Literal' && typeof n.value === 'string') { if (/<[a-z]/i.test(n.value)) html(n.value); else trozo(n.value); }
    if (n.type === 'TemplateLiteral') { const s = n.quasis.map((q, i) => q.value.cooked + (i < n.expressions.length ? '{' + i + '}' : '')).join(''); if (/<[a-z]/i.test(s)) html(s); else trozo(s); }
  });
}
html(fs.readFileSync(path.join(raiz, 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, ''));
const lista = [...K].sort(); fs.writeFileSync(sal, JSON.stringify(lista, null, 0)); console.log('textos', lista.length, 'caracteres', lista.join('').length, 'con marcadores', lista.filter(x => /\{\d\}/.test(x)).length);
