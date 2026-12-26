// Capturas de pantalla a tamaño de teléfono para revisar la app (se ejecuta en GitHub Actions)
import { chromium } from 'playwright';
const base = 'http://localhost:8080/index.html';
const vistas = (process.env.VISTAS || 'inicio,c/estanque,c/canal,c/tanque,c/desarenador,c/jaula,c/aforo,c/raceway,c/bocatoma').split(',');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const errores = []; p.on('pageerror', e => errores.push(e.message)); p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
await p.goto(base); await p.waitForTimeout(800);
await p.evaluate(async () => { await Ses.crear('Prueba', ''); pintar(); });
for (const v of vistas) {
  if (v.startsWith('idioma:')) { await p.evaluate(l => Tr.poner(l), v.slice(7)); await p.waitForTimeout(2500); continue; }
  const pre = await p.evaluate(() => Tr.l === 'es' ? '' : Tr.l + '-');
  await p.evaluate(h => { location.hash = '#/' + h; }, v); await p.waitForTimeout(900);
  const n = pre + v.replace(/\//g, '_');
  const m = await p.$('.modelo');
  if (m) {
    await m.scrollIntoViewIfNeeded(); await p.waitForTimeout(300); await m.screenshot({ path: `capturas/${n}-2d.png` });
    await p.click('.modelo [data-mv="3d"]'); await p.waitForTimeout(1500); await m.screenshot({ path: `capturas/${n}-3d.png` });
    await p.click('.modelo [data-mv="2d"]');
  } else await p.screenshot({ path: `capturas/${n}.png` });
}
console.log('errores:', errores.length ? errores.join('\n') : 'ninguno'); await b.close();
