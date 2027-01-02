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
const S = ms => `await new Promise(r=>setTimeout(r,${ms}));`, L = 'Ses.d.lotes[0]', ver = t => `const e=[...document.querySelectorAll('main h2')].find(x=>x.textContent.startsWith('${t}'));e.scrollIntoView();scrollBy(0,-20);return e.parentNode.parentNode.textContent.slice(0,300)`;
const P = {
  crear: `await Ses.crear('Prueba','');entrar();${S(1500)}const d=n=>masDias(hoy(),n),W=(w0,c,n)=>+((Math.cbrt(w0)+c*28.2*n/1000)**3).toFixed(1);
Ses.d.lotes=[{id:'l1',n:'Estanque 3',sp:'tilapia',f:d(-92),N:5000,w:10,V:900,cs:280,pa:4200,pv:10500,gas:[{id:'g1',f:d(-40),t:'Energía',c:850000}],tra:[{id:'t1',f:d(-3),p:'Oxitetraciclina en alimento, 75 mg/kg',mo:'Aeromonas',r:400,u:'gd'}],reg:[
{id:'a',f:d(-70),h:'06:10',t:28.1,od:5.6,ph:7.4,w:W(10,.95,22),m:120,a:160},{id:'b',f:d(-42),h:'06:00',t:28.4,od:5.1,ph:7.3,tan:.4,w:W(10,.95,50),m:60,a:410},{id:'c',f:d(-14),h:'06:20',t:28,od:4.8,ph:7.5,tan:.6,no2:.2,w:W(10,.95,78),m:40,a:560},{id:'e',f:hoy(),h:'06:05',t:28.3,od:5.2,ph:7.4,tan:.5,w:W(10,.95,92),a:330}]},
{id:'l2',n:'Jaula 1',sp:'cachama',f:d(-30),N:1200,w:40,V:60,reg:[{id:'z',f:d(-2),h:'07:00',t:27.5,od:4.9,ph:7,w:70,a:55}]}];Ses.guardar();ir('lote/l1');${S(1500)}scrollTo(0,0);return JSON.stringify(proyL(${L})).slice(0,300)`,
  estimada: ver('Cosecha estimada'), costos: ver('Costos'), trat: ver('Tratamientos'), regs: ver('Registros'),
  form: `scrollTo(0,0);document.querySelector('#nr').click();return 'ok'`, cosecha: `cerrarHoja();${S(300)}document.querySelector('#co').click();return 'ok'`,
  informe: `cerrarHoja();ir('informe/lote/l1');${S(1500)}scrollTo(0,500);return document.body.textContent.length`,
  tukey: `cerrarHoja();const t=performance.now();const q=Q.qTukey(.95,5,30);return q.toFixed(3)+' en '+Math.round(performance.now()-t)+' ms'`,
  poner: `ir('c/racion');${S(1500)}ir('ajustes');${S(800)}await Wd.sync();const r=await Wd.llamar('fijar');return JSON.stringify(r)`,
  w1: `Ses.guardar();return 'ok'`, w2: `Ses.d.aj.wgA='.55';Ses.d.aj.modo='claro';Ses.guardar();aplicar();return 'ok'`,
  datos: `ir('datos');${S(1200)}return document.querySelector('main').textContent.slice(0,200)`
};
await paso(process.argv[2], P[process.argv[2]]);
await sl(300); process.exit(0);
