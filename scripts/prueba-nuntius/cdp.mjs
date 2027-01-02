// Prueba temporal: maneja la app dentro del celular virtual (Chrome DevTools del WebView).
const port = 9222, sl = ms => new Promise(r => setTimeout(r, ms));
async function pagina() {
  for (let i = 0; i < 25; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl } catch (e) {}
    await sl(1200);
  }
  throw new Error('no encontré la página del WebView');
}
const ws = new WebSocket(await pagina()); let id = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id] } };
await new Promise(r => ws.onopen = r);
const ev = expr => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true } })) });
const paso = async (t, e) => { const r = await ev(`(async()=>{try{${e}}catch(x){return 'ERROR '+x+' '+x.stack}})()`); console.log('PASO', t, '->', JSON.stringify(r.result && r.result.result && r.result.result.value)?.slice(0, 400)) };
const N = `window.Capacitor.nativePromise('MisNoticiasWidget',`;
const P = {
  inicio: `introFin&&introFin();closeSheet&&0;await refresh(true);await new Promise(r=>setTimeout(r,4000));go('inicio');return FEED.noticias.length+' grupos '+GR.size+' | '+esHoy().map(n=>medios(n)+' '+n.t).join(' / ')`,
  esencial: `openEs();return 'ok'`,
  nota: `closeSheet();await new Promise(r=>setTimeout(r,500));openNews(0,esHoy());await new Promise(r=>setTimeout(r,400));const e=document.querySelector('.cob');if(e)e.scrollIntoView({block:'center'});return medios(CUR)`,
  verif: `closeSheet();await new Promise(r=>setTimeout(r,500));setChip('verificacion');return LIST.length`,
  ajustes: `setChip('todo');go('ajustes');await new Promise(r=>setTimeout(r,300));const e=[...document.querySelectorAll('.lbl')].find(x=>x.textContent===t('silenciar'));e.scrollIntoView();return 'ok'`,
  voz: `const t0=Date.now();const r=await Promise.race([${N}'hablar',{frases:JSON.stringify([['es','Hola, esto es una prueba.'],['es','Fin.']])}).then(()=>'terminó').catch(e=>'falló '+(e.message||e)),new Promise(r=>setTimeout(()=>r('sigue hablando'),25000))]);return r+' '+(Date.now()-t0)+' ms'`,
  poner: `await ${N}'ponerPrueba',{});return 'ok'`,
  w1: `setWg('foto',true);return 'ok'`, w2: `setWg('que','verif');return 'ok'`, w3: `setWg('que','esencial');setWg('foto',false);setWg('tx',1.15);setS('theme','light');return 'ok'`,
  w4: `setWg('foto',true);setWg('tx',1);setS('theme','dark');return 'ok'`
};
await paso(process.argv[2], P[process.argv[2]]);
await sl(300); process.exit(0);
