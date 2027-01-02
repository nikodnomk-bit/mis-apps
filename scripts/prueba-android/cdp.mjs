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
const ver = q => `const e=[...document.querySelectorAll('h2,.lbl')].find(x=>x.textContent.trim()==='${q}');e.scrollIntoView();window.scrollBy(0,-10);return e.textContent`;
const wd = o => `S.wd=${JSON.stringify(o)};save();await new Promise(r=>setTimeout(r,1200));return JSON.stringify(wgCfg()).slice(0,120)`;
const P = {
  crear: `introPre().country='CO';introAplicar();introPaso(3);await new Promise(r=>setTimeout(r,300));$('#a-user').value='prueba';$('#a-pw').value='secreto1';$('#a-pw2').value='secreto1';await doCreate();await new Promise(r=>setTimeout(r,4000));await finishCreate();await new Promise(r=>setTimeout(r,2000));
const y=D.getFullYear(),m=D.getMonth(),f=(k,d)=>{const t=new Date(y,m-k,d);return fISO(t)};let n=100;const a=(d,t,v,c)=>S.tx.push({id:n++,type:t,amount:v,cur:'COP',cat:c,date:d,time:'10:00',note:''});
for(let k=5;k>0;k--){a(f(k,1),'ingreso',3200000,'Salario');a(f(k,5),'gasto',1100000+k*90000,'Arriendo');a(f(k,12),'gasto',650000,'Supermercado');a(f(k,20),'gasto',k===2?2900000:480000,'Viajes')}
a(today,'gasto',10000,'Ocio');S.debts.push({id:41,name:'Carro',total:3430985,cur:'COP',rate:0,rtype:'fijo',fijo:1000,n:10,cuota:0,start:today,pays:[],cargos:[]});
S.mk.m.XAU={p:3578,dp:1};S.mk.h.XAU={[today]:3578};S.mk.trm={v:3467,d:today,dp:0};S.mk.h.TRM={[today]:3467};save();render();window.scrollTo(0,0);return JSON.stringify(general()).slice(0,200)`,
  nuevo: `S.pre={h:{[today.slice(0,7)]:2600000},cur:'COP',roll:true,cat:{Restaurantes:150000}};S.fx=[{id:901,type:'gasto',amount:1100000,cur:'COP',cat:'Arriendo',note:'Apartamento',rep:'mensual',date:fISO(new Date(D.getFullYear(),D.getMonth(),5)),auto:true,u:''},{id:902,type:'ingreso',amount:1600000,cur:'COP',cat:'Salario',note:'',rep:'quincenal',date:today,auto:true,u:''}];S.tx.push({id:1905,type:'gasto',amount:86000,cur:'COP',cat:'Restaurantes',date:today,time:'13:00',note:'Almuerzo'});S.metas=[{id:77,n:'Viaje a Perú',t:4000000,cur:'COP',d:masD(today,200),ea:8,ap:[{d:masD(today,-90),a:900000},{d:today,a:400000}]}];S.inv=[{id:5,name:'CDT 360 días',kind:'CDT',cost:5000000,value:5450000,cur:'COP',start:masD(today,-365),er:9.5,ert:'anual',tq:1,tu:'a'}];S.debts.push({id:42,name:'Tarjeta',total:4200000,cur:'COP',rate:26,rtype:'anual',n:24,cuota:0,start:today,pays:[],cargos:[]});await infTraer();save();go('resumen');const e=[...document.querySelectorAll('h2')].find(x=>x.textContent==='Presupuesto');e.scrollIntoView();return JSON.stringify(preCalc(today.slice(0,7)))+JSON.stringify(S.inf).slice(0,200)`,
  metas: `const e=[...document.querySelectorAll('h2')].find(x=>x.textContent==='Metas de ahorro');e.scrollIntoView();return e.nextSibling.textContent`,
  registro: `go('mov');window.scrollTo(0,0);return 'ok'`, registro2: `const e=[...document.querySelectorAll('h2')].find(x=>x.textContent==='Registro');e.scrollIntoView();return 'ok'`,
  fijos: `const e=[...document.querySelectorAll('h2')].find(x=>x.textContent==='Movimientos fijos');e.scrollIntoView();return e.nextSibling.textContent`,
  plan: `ui.px=300000;go('deudas');const e=[...document.querySelectorAll('h2')].find(x=>x.textContent==='Plan para salir antes');e.scrollIntoView();return e.nextSibling.textContent`,
  real: `go('inv');const e=[...document.querySelectorAll('h2')].find(x=>x.textContent==='Mis inversiones');e.scrollIntoView();return e.nextSibling.textContent`,
  general: `ui.genOp=true;go('resumen');const e=[...document.querySelectorAll('.lbl')].find(x=>x.textContent==='Balance general');e.scrollIntoView();return e.parentNode.textContent.slice(0,300)`,
  ajustes: `go('aj');window.scrollTo(0,0);return 'ok'`, ajustes2: ver('Letra'), ajustes3: ver('Widget'), ajustes4: ver('Calendario'),
  poner: `await wgCall('ponerPrueba');return 'ok'`,
  w1: `S.wg='resumen';${wd({})}`, w2: wd({ pal: 'rosa', rd: 'redonda', bt: 'icono', mode: 'claro' }), w3: wd({ cal: 'semana', mode: 'oscuro', pal: 'oceano', ac: '#C2622D' }),
  w4: wd({ cal: 'no', op: '40', mode: 'oscuro', off: ['px'] }), w5: wd({ tx: 'enorme', rd: 'recta', mode: 'oscuro', off: ['mov', 'dinv'] }),
  w6: `S.wg='oculto';${wd({})}`,
  disenos: `S.wg='resumen';S.pal='lavanda';S.mode='oscuro';S.dz={fn:'moderna',rd:'redonda',dn:'amplia',bg:'puntos',tx:'grande',ord:['cal','gen']};save();applyTheme();go('resumen');window.scrollTo(0,0);return secOrden().join()`,
  volver: `S.pal='niebla';S.mode='auto';S.dz={};save();applyTheme();render();return 'ok'`,
  ver: `return JSON.stringify(await wgCall('estadoErrores'))`
};
await paso(process.argv[2], P[process.argv[2]]);
await sl(300); process.exit(0);
