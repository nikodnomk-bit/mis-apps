// Prueba temporal: maneja la app dentro del celular virtual (Chrome DevTools del WebView).
const port = 9222, sl = ms => new Promise(r => setTimeout(r, ms));
async function pagina() {
  for (let i = 0; i < 40; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl } catch (e) {}
    await sl(1500);
  }
  throw new Error('no encontré la página del WebView');
}
const ws = new WebSocket(await pagina()); let id = 0; const pend = {};
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id] } };
await new Promise(r => ws.onopen = r);
const ev = (expr) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true } })) });
const paso = async (t, e) => { const r = await ev(`(async()=>{try{${e}}catch(x){return 'ERROR '+x}})()`); console.log('PASO', t, '->', JSON.stringify(r.result && r.result.result && r.result.result.value).slice(0, 300)) };
const modo = process.argv[2];
await sl(3000);
await paso('estado', `return (typeof KEY)+' '+(window.KEY||'sin sesión')+' '+document.querySelector('#app').textContent.slice(0,80)`);
if (modo === 'crear') {
  await paso('crear cuenta', `introPaso(3);await new Promise(r=>setTimeout(r,300));$('#a-user').value='prueba';$('#a-pw').value='secreto1';$('#a-pw2').value='secreto1';await doCreate();await new Promise(r=>setTimeout(r,4000));await finishCreate();await new Promise(r=>setTimeout(r,2000));return KEY`);
  await paso('datos', `const h=new Date(),f=h.getFullYear()+'-'+String(h.getMonth()+1).padStart(2,'0')+'-'+String(h.getDate()).padStart(2,'0'),t=String(h.getHours()).padStart(2,'0')+':'+String(Math.max(0,h.getMinutes()-1)).padStart(2,'0');
S.av.push({id:11,t:'Pagar el agua',date:f,time:t,rep:'mensual',amt:85000,ant:0,hecho:[]});S.av.push({id:12,t:'Luz',date:f,time:'23:59',rep:'no',amt:0,ant:1,hecho:[]});
S.al.push({id:21,k:'XAU',n:'Oro',cur:'USD',op:'>=',v:1,on:true,fired:null});S.al.push({id:22,k:'FX',n:'Dólar',cur:'COP',op:'<=',v:1,on:true,fired:null});S.al.push({id:23,k:'FX',n:'Dólar sin cumplir',cur:'COP',op:'<=',v:3500,on:true,fired:null});
S.tx.push({id:31,type:'gasto',amount:1000,cur:'COP',cat:'Supermercado',date:f,time:'',note:''});
S.debts.push({id:41,name:'Carro',total:1000000,cur:'COP',rate:0,rtype:'fijo',fijo:1000,n:10,cuota:0,start:f,pays:[],cargos:[{n:'Seguro',v:5,per:'mensual'}]});
save();wgSync();avSync();await new Promise(r=>setTimeout(r,2000));avPermiso();notificar('Prueba','Texto de prueba');await alRevisar();
for(const x of ['resumen','mov','deudas','inv','mk','av','aj'])go(x);await fetchMk(true);return 'ok '+S.av.length+' '+S.al.map(a=>a.fired).join()`);
}
if (modo === 'ver') await paso('errores guardados', `return JSON.stringify(await wgCall('estadoErrores'))`);
if (modo === 'seguro') await paso('modo seguro', `return 'seguro='+MODO_SEGURO+' error='+ERR_NATIVO.slice(0,160)+' | banner='+(document.body.textContent.includes('modo seguro')||document.body.textContent.includes('safe mode'))`);
await sl(4000);
await paso('final', `return 'viva '+(window.KEY||'')`);
process.exit(0);
