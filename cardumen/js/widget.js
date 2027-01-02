/* Widget de pantalla de inicio y notificaciones de Aquapp (solo en la app de Android).
   La app arma aquí lo que muestra el widget y los textos de cada aviso, con los datos del perfil activo
   y las mismas reglas y rangos de la app (alertas() y la herramienta «Ración diaria»). Si el perfil tiene
   contraseña o huella, el widget y los avisos solo muestran textos neutros, salvo que el usuario lo permita. */
'use strict';
const Wd = {
  nat() { const K = window.Capacitor; return !!(K && K.isNativePlatform && K.isNativePlatform() && K.nativePromise); },
  async llamar(m, o = {}) { if (!this.nat()) return null; try { return await window.Capacitor.nativePromise('AquappWidget', m, o); } catch (e) { return null; } },
  T(s) { try { return (typeof Tr !== 'undefined' && Tr.d && Tr.t(s)) || s; } catch (e) { return s; } },
  hex(c) { try { const x = document.createElement('canvas').getContext('2d'); if (!x) return ''; x.fillStyle = '#000'; x.fillStyle = String(c || '').trim(); const v = x.fillStyle; return /^#[0-9a-f]{6}$/i.test(v) ? v : ''; } catch (e) { return ''; } },
  aj() { const a = Ses.d.aj; a.av = Object.assign({ registro: true, hReg: '18:00', biometria: true, diaBio: 1, hBio: '07:00', resumen: false, diaRes: 1, hRes: '07:00', agua: true, copia: true }, a.av || {}); return a.av; },
  protegido() { return !!(Ses.u && (Ses.u.h || Ses.u.bio)) && !Ses.d.aj.wgVer; },
  /* Sección donde quedó el usuario, con su dato principal si es una herramienta */
  visto() {
    if (!Ses.u) return; const r = ruta(), k = r.join('/'); if (!k || k === 'inicio' || k === 'ajustes') return;
    setTimeout(() => { const h = document.querySelector('main .cab h1'), t = h ? h.textContent.trim() : ''; if (!t) return; Ses.d.ultima = { r: k, t, f: Date.now() }; this.pronto(); }, 400);
  },
  dato(k) {
    const r = k.split('/'); if (r[0] !== 'c') return ''; const c = calcId[r[1]]; if (!c || c.tabla) return '';
    try { const v = {}; c.i.forEach(i => { v[i.k] = valorIni(c, i); }); if (c.M && !v.met) v.met = Object.keys(c.M)[0]; const x = c.f(v).r[0]; if (!x || typeof x[1] !== 'number' || !isFinite(x[1])) return ''; return `${this.T(x[0])}: ${nf(x[1], x[4])}${x[2] ? ' ' + x[2] : ''}`; } catch (e) { return ''; }
  },
  /* Lotes en marcha, primero el que se registró más recientemente */
  activos() { return Ses.d.lotes.filter(l => !l.fin).map(l => ({ l, u: l.reg.length ? l.reg[l.reg.length - 1].f : l.f })).sort((a, b) => b.u.localeCompare(a.u)).map(x => x.l); },
  loteActivo() { return this.activos()[0] || null; },
  /* Última medición del agua: {fecha, texto}. El NH₃ se calcula con amonio, pH y temperatura del mismo registro */
  agua(l) {
    const r = [...l.reg].reverse().find(x => x.od != null || x.t != null || x.ph != null || x.sal != null); if (!r) return null; const p = [];
    if (r.t != null) p.push(nf(r.t, 1) + ' °C'); if (r.od != null) p.push('O₂ ' + nf(r.od, 1)); if (r.ph != null) p.push('pH ' + nf(r.ph, 1)); if (r.tan != null && r.ph != null && r.t != null) p.push('NH₃ ' + nf(r.tan * Q.fNH3(r.t, r.ph), 3)); if (r.sal != null) p.push(nf(r.sal, 0) + ' g/L');
    return { f: r.f, t: p.join(' · ') };
  },
  tarjeta(l) {
    const s = this.resumenLote(l), P = proyL(l);
    return { t: l.n, f: l.f, r: 'lote/' + l.id, k: [[nf(s.B, 0) + ' kg', this.T('Biomasa')], [nf(s.s, 1) + ' %', this.T('Supervivencia')], [s.fca ? nf(s.fca, 2) : '—', this.T('FCA')]], agua: this.agua(l), cos: P ? (P.listo ? this.T('Listo para cosechar') : `${this.T('Cosecha estimada')}: ${P.f}`) : '', rec: this.recomendacion(l), btn: 'lote/' + l.id + '/registrar' };
  },
  resumenLote(l) {
    const x = numL(l); return { d: Math.max(0, diasE(l.f, hoy())), B: x.B, viv: x.viv, s: x.S, fca: x.fca, p: x.p };
  },
  /* Recomendación: primero las alertas de la app; si no hay, lo que falta medir; si todo está bien, la ración del día */
  recomendacion(l) {
    if (!l) return { n: 'info', t: this.T('Crea un lote para ver aquí su resumen y recomendaciones.'), r: 'datos' };
    const A = alertas().filter(a => a[2] === l.id); if (A.length) return { n: A[0][0], t: this.T(A[0][1]), r: 'lote/' + l.id };
    const e = ESP[l.sp], ul = l.reg.length ? l.reg[l.reg.length - 1] : null, od = ultR(l, 'od'), t = ultR(l, 't');
    if (!ul) return { n: 'warning', t: this.T(`Faltan datos de ${l.n}: registra oxígeno, temperatura y peso para recibir recomendaciones.`), r: 'lote/' + l.id + '/registrar' };
    const dias = Math.round((new Date(hoy()) - new Date(ul.f)) / 864e5);
    if (dias > 3) return { n: 'warning', t: this.T(`Faltan datos recientes de ${l.n}: el último registro es del ${ul.f}.`), r: 'lote/' + l.id + '/registrar' };
    if (!od || !t) return { n: 'warning', t: this.T(`Faltan oxígeno y temperatura de ${l.n} para evaluar el agua.`), r: 'lote/' + l.id + '/registrar' };
    try {
      const c = calcId.racion, v = {}; c.i.forEach(i => { v[i.k] = i.d; }); const s = this.resumenLote(l); Object.assign(v, { sp: l.sp, N: Math.max(1, s.viv), W: s.p, T: t.t, od: Math.min(20, od.od) }); if (c.M) v.met = 'curva';
      const x = c.f(v).r[0]; if (x && isFinite(x[1])) return { n: 'good', t: this.T(`Agua de ${l.n} dentro de los rangos de ${e ? this.T(e.n).toLowerCase() : this.T('la especie')} (${ul.f}). Alimento estimado para hoy: ${nf(x[1], 1)} kg.`), r: 'c/racion' };
    } catch (x) { /* sin ración */ }
    return { n: 'good', t: this.T(`Agua de ${l.n} dentro de los rangos de ${e ? this.T(e.n).toLowerCase() : this.T('la especie')} (${ul.f}).`), r: 'lote/' + l.id };
  },
  payload() {
    const cs = getComputedStyle(document.documentElement), tema = { bg: this.hex(cs.getPropertyValue('--bg')), ink: this.hex(cs.getPropertyValue('--ink')), mut: this.hex(cs.getPropertyValue('--ink2')), acc: this.hex(cs.getPropertyValue('--acc')) };
    const h = new Date(), fecha = this.T(`Actualizado ${String(h.getHours()).padStart(2, '0')}:${String(h.getMinutes()).padStart(2, '0')}`);
    const l0 = { seguir: this.T('Seguir donde ibas'), registrar: this.T('Registrar hoy'), protegido: this.T('Perfil protegido. Abre Aquapp para ver tus datos.'), dia: this.T('día {0}'), hoy: this.T('hoy'), ayer: this.T('ayer'), hace: this.T('hace {0} días') }, alpha = Ses.u ? +(Ses.d.aj.wgA || .94) : .94;
    if (!Ses.u || this.protegido()) return { prot: true, fecha, tema, l: Ses.u ? l0 : { ...l0, protegido: this.T('Sesión cerrada. Abre Aquapp para ver tus datos.') }, alpha };
    const u = Ses.d.ultima, l = this.loteActivo(), o = { prot: false, fecha, tema, l: l0, alpha };
    if (u && u.t) o.ult = { t: u.t, s: this.dato(u.r), r: u.r };
    if (l) { const s = this.resumenLote(l); o.lote = { t: this.T(`${l.n} · día ${s.d}`), r: 'lote/' + l.id, k: [[nf(s.B, 0) + ' kg', this.T('Biomasa')], [nf(s.s, 1) + ' %', this.T('Supervivencia')], [s.fca ? nf(s.fca, 2) : '—', this.T('FCA')]] }; o.btn = { r: 'lote/' + l.id + '/registrar' }; }
    o.rec = this.recomendacion(l); o.lotes = this.activos().slice(0, 8).map(x => this.tarjeta(x));
    return o;
  },
  /* Avisos: la app manda solo lo encendido, con los textos ya en el idioma de la app */
  avisos() {
    const av = this.aj(), prot = !Ses.u || this.protegido(), L = Ses.d.lotes.filter(l => !l.fin), o = { prot, txt: { canal: this.T('Recordatorios del cultivo'), canalD: this.T('Registro diario, biometría, resumen semanal y copia de seguridad'), canalA: this.T('Calidad del agua'), canalAD: this.T('Volver a medir cuando un registro salió fuera de rango') } };
    if (!Ses.u) return o;
    if (av.registro && L.length) o.registro = { on: true, h: av.hReg, t: this.T('Registro del día'), x: this.T('Hoy falta registrar: {0}.'), xp: this.T('Tienes un registro pendiente en Aquapp.'), lotes: L.map(l => ({ n: l.n, f: l.reg.length ? l.reg[l.reg.length - 1].f : '', r: 'lote/' + l.id + '/registrar' })) };
    if (av.biometria && L.length) o.biometria = { on: true, dia: +av.diaBio, h: av.hBio, t: this.T('Biometría pendiente'), x: this.T('Llevan más de 7 días sin pesar: {0}.'), xp: this.T('Hay una biometría pendiente en Aquapp.'), lotes: L.map(l => { const w = ultR(l, 'w'); return { n: l.n, f: w ? w.f : l.f, r: 'lote/' + l.id + '/registrar' }; }) };
    if (av.resumen && L.length) o.resumen = { on: true, dia: +av.diaRes, h: av.hRes, t: this.T('Resumen semanal'), xp: this.T('Tu resumen semanal está listo en Aquapp.'), x: L.slice(0, 4).map(l => { const s = this.resumenLote(l); return this.T(`${l.n}: ${nf(s.B, 0)} kg, supervivencia ${nf(s.s, 1)} %, FCA ${s.fca ? nf(s.fca, 2) : '—'}`); }).join('\n') };
    const dc = +(Ses.d.aj.copia || 0); if (av.copia && dc) o.copia = { on: true, dias: dc, ult: Ses.d.ultCopia || 0, h: '10:00', t: this.T('Copia de seguridad'), x: this.T(`Hace más de ${dc} días que no exportas una copia de tus datos.`) };
    if (av.agua) o.agua = (Ses.d.avAgua || []).filter(a => a.w > Date.now()).map(a => ({ ...a, t: this.T('Vuelve a medir el agua'), xp: this.T('Hay una medición de agua pendiente en Aquapp.') }));
    return o;
  },
  /* Si el último registro de un lote salió fuera de rango, deja un aviso para volver a medir en 2 horas (fuera de la noche) */
  revisarAgua() {
    if (!this.aj().agua) return; const hechos = Ses.d.avHechos = Ses.d.avHechos || [], lista = (Ses.d.avAgua || []).filter(a => a.w > Date.now()); let cambio = false;
    for (const l of Ses.d.lotes.filter(x => !x.fin)) {
      const ul = l.reg.length ? l.reg[l.reg.length - 1] : null; if (!ul || hechos.includes(ul.id) || ul.f !== hoy()) continue;
      const A = alertas().filter(a => a[2] === l.id && (a[0] === 'critical' || a[0] === 'serious')); hechos.push(ul.id); cambio = true; if (!A.length) continue;
      const w = new Date(Date.now() + 2 * 36e5); if (w.getHours() >= 21 || w.getHours() < 6) { if (w.getHours() >= 21) w.setDate(w.getDate() + 1); w.setHours(6, 30, 0, 0); }
      lista.push({ id: Date.now() % 1e6, w: w.getTime(), x: this.T(A[0][1]) + ' ' + this.T('Mide de nuevo para confirmar.'), r: 'lote/' + l.id + '/registrar' });
    }
    if (cambio) { Ses.d.avHechos = hechos.slice(-60); Ses.d.avAgua = lista.slice(-3); }
  },
  _t: 0,
  pronto() { if (!this.nat()) return; clearTimeout(this._t); this._t = setTimeout(() => this.sync(), 900); },
  async sync() { if (!this.nat()) return; try { if (Ses.u) this.revisarAgua(); await this.llamar('sync', { datos: JSON.stringify(this.payload()) }); await this.llamar('avisos', { datos: JSON.stringify(this.avisos()) }); } catch (e) { /* nunca interrumpe la app */ } },
  /* Ruta que pidió el widget o una notificación */
  async ruta() {
    const r = await this.llamar('ruta'); const k = r && r.ruta; if (!k || !/^[a-zA-Z0-9/_-]+$/.test(k)) return;
    if (!Ses.u) { this._pend = k; return; } this.ir(k);
  },
  ir(k) { const p = k.split('/'); if (p[0] === 'lote' && p[2] === 'registrar') { ir('lote/' + p[1]); setTimeout(() => { const b = document.getElementById('nr'); if (b) b.click(); }, 350); } else ir(k); },
  iniciar() {
    if (!this.nat()) return;
    const g0 = Ses.guardar.bind(Ses); Ses.guardar = (...x) => { const r = g0(...x); this.pronto(); return r; };
    const s0 = Ses.salir.bind(Ses); Ses.salir = (...x) => { const r = s0(...x); this.pronto(); return r; };
    const volver = () => { this.ruta(); if (Ses.u) this.pronto(); };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) volver(); }); document.addEventListener('resume', volver); addEventListener('focus', volver);
    setTimeout(() => { this.ruta(); if (Ses.u) this.sync(); }, 1200);
  },
  despues() { if (this._pend && Ses.u) { const k = this._pend; this._pend = ''; setTimeout(() => this.ir(k), 300); } },
  /* Sección de Ajustes */
  ajustes(m) {
    const sec = document.createElement('section'); sec.className = 't pila'; const av = this.aj(), a = Ses.d.aj;
    const dias = [[1, 'Lunes'], [2, 'Martes'], [3, 'Miércoles'], [4, 'Jueves'], [5, 'Viernes'], [6, 'Sábado'], [0, 'Domingo']];
    const sw = (k, t) => `<button class="sw" role="switch" aria-checked="${!!av[k]}" data-av="${k}"><span>${t}</span><i></i></button>`;
    const hr = (k, t) => `<label class="c"><span>${t}</span><div class="in"><input type="time" data-avh="${k}" value="${esc(av[k])}"></div></label>`;
    const di = (k, t) => `<label class="c"><span>${t}</span><div class="in"><select data-avd="${k}">${dias.map(([v, n]) => `<option value="${v}" ${+av[k] === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div></label>`;
    if (!this.nat()) { sec.innerHTML = '<h2>Widget y notificaciones</h2><p class="mini mut">El widget de pantalla de inicio y las notificaciones funcionan en la app de Android.</p>'; }
    else sec.innerHTML = `<h2>Widget y notificaciones</h2>
      <p class="mini mut">Para poner el widget, mantén presionado un espacio vacío de la pantalla de inicio, toca «Widgets» y busca Aquapp. Empieza en 4×2 y lo puedes estirar a 2×3 o 2×4.</p>
      <button class="b s" id="wgf" hidden style="justify-self:start">Poner el widget en la pantalla de inicio</button>
      <button class="sw" role="switch" aria-checked="${!!a.wgVer}" id="wgv"><span>Mostrar mis datos aunque el perfil esté protegido</span><i></i></button>
      <h3>Opacidad del widget</h3><div class="chips w" role="group">${[['.94', '94 %'], ['.75', '75 %'], ['.55', '55 %'], ['.35', '35 %']].map(([v, n]) => `<button class="chip" data-wga="${v}" aria-pressed="${+(a.wgA || .94) === +v}">${n}</button>`).join('')}</div>
      <p class="mini mut">${Ses.u.h || Ses.u.bio ? 'Tu perfil tiene contraseña o huella: si lo dejas apagado, el widget y los avisos no muestran cifras ni nombres de lotes.' : 'Tu perfil no tiene contraseña: el widget muestra tus datos.'}</p>
      <div class="fila entre wrap"><span class="mini mut" id="avp">Revisando el permiso…</span><div class="fila"><button class="b s" id="avpe" hidden>Permitir notificaciones</button><button class="b s" id="avpr">Enviar una de prueba</button></div></div>
      ${sw('registro', 'Recordar el registro del día')}<div class="rej2">${hr('hReg', 'Hora')}</div><p class="mini mut">Solo avisa si ese día falta un registro en un lote en marcha.</p>
      ${sw('agua', 'Volver a medir cuando el agua sale fuera de rango')}<p class="mini mut">Si guardas un registro con oxígeno, pH, amoníaco o nitrito fuera de rango, te recuerda medir de nuevo a las 2 horas (nunca de noche).</p>
      ${sw('biometria', 'Recordar la biometría semanal')}<div class="rej2">${di('diaBio', 'Día')}${hr('hBio', 'Hora')}</div><p class="mini mut">Solo avisa por los lotes que llevan más de 7 días sin pesar.</p>
      ${sw('resumen', 'Resumen semanal de los lotes')}<div class="rej2">${di('diaRes', 'Día')}${hr('hRes', 'Hora')}</div>
      ${sw('copia', 'Avisar cuando toque exportar una copia')}<p class="mini mut">Usa el plazo de «Recordarme exportar una copia», con un aviso por semana como máximo.</p>`;
    const ref = [...m.querySelectorAll('section.t h2')].find(h => h.textContent.trim() === 'Uso en campo y seguridad'); if (ref) ref.parentNode.before(sec); else (m.querySelector('main') || m).append(sec);
    if (!this.nat()) return;
    const re = () => { Ses.guardar(); this.pronto(); };
    sec.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { av[b.dataset.av] = !av[b.dataset.av]; b.setAttribute('aria-checked', !!av[b.dataset.av]); re(); if (av[b.dataset.av]) this.permiso(sec); });
    sec.querySelectorAll('[data-avh]').forEach(i => i.onchange = () => { if (/^\d\d:\d\d$/.test(i.value)) { av[i.dataset.avh] = i.value; re(); } });
    sec.querySelectorAll('[data-avd]').forEach(i => i.onchange = () => { av[i.dataset.avd] = +i.value; re(); });
    sec.querySelectorAll('[data-wga]').forEach(b => b.onclick = () => { a.wgA = b.dataset.wga; sec.querySelectorAll('[data-wga]').forEach(x => x.setAttribute('aria-pressed', x === b)); re(); });
    sec.querySelector('#wgv').onclick = e => { a.wgVer = !a.wgVer; e.currentTarget.setAttribute('aria-checked', !!a.wgVer); re(); };
    sec.querySelector('#wgf').onclick = async () => { const r = await this.llamar('fijar'); if (!r || !r.ok) aviso(this.T('Tu teléfono no permite ponerlo desde aquí: agrégalo desde la pantalla de inicio.')); };
    sec.querySelector('#avpe').onclick = () => this.permiso(sec, true);
    sec.querySelector('#avpr').onclick = async () => { await this.permiso(sec, true); const r = this.recomendacion(this.protegido() ? null : this.loteActivo()); await this.llamar('probar', { titulo: 'Aquapp', texto: this.protegido() ? this.T('Así se verán los avisos de Aquapp.') : r.t, ruta: r.r }); aviso(this.T('Notificación de prueba enviada.')); };
    this.permiso(sec);
  },
  async permiso(sec, pedir) {
    let e = await this.llamar('estado'); if (pedir && e && !e.permitidas && e.pedir) { await this.llamar('permiso'); for (let i = 0; i < 25 && !(e && e.permitidas); i++) { await new Promise(r => setTimeout(r, 1000)); e = await this.llamar('estado'); } }
    const t = sec.querySelector('#avp'), b = sec.querySelector('#avpe'); if (!t) return; const ok = e && e.permitidas;
    t.textContent = ok ? this.T('Las notificaciones están permitidas.') : this.T('Las notificaciones están bloqueadas para Aquapp.'); if (b) b.hidden = !!ok;
    const f = sec.querySelector('#wgf'); if (f) f.hidden = !(e && e.fijable);
  }
};
/* Enganches con la app: cada vista registra la sección, y Ajustes suma su sección */
addEventListener('hashchange', () => { try { Wd.visto(); } catch (e) { /* sin widget */ } });
{ const p0 = pintar; pintar = function () { const r = p0.apply(this, arguments); try { Wd.visto(); Wd.despues(); } catch (e) { /* sin widget */ } return r; }; }
{ const a0 = vAjustes; vAjustes = function () { const r = a0.apply(this, arguments); try { Wd.ajustes(document); } catch (e) { console.warn(e); } return r; }; }
Wd.iniciar();
