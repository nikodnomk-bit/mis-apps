/* Atlas 3D: selector de organismo, puntos, índice anatómico y fichas */
'use strict';
const sistemaDe = k => (PARTE[k] ? PARTE[k][2] : ORG[k] && ORG[k][1]);
const VFis = {
  visor: null, e: { op: 100, sis: '', k: null, nom: false }, pt: [],
  html(sp) {
    sp = this.sp = (ESP[sp] || ATL[sp] || MICRO[sp]) ? sp : (ESP[Ses.d.aj.modelo] || ATL[Ses.d.aj.modelo] || MICRO[Ses.d.aj.modelo]) ? Ses.d.aj.modelo : Ses.d.aj.especie || 'tilapia'; const g = GRUPOS.find(x => x[2].includes(sp));
    return `<section class="cab"><div><h1>Atlas 3D</h1><p>Gira con un dedo, acerca con dos y toca una parte. Al acercarte aparecen más puntos.</p></div></section>
    <div class="pila" style="gap:10px"><div class="seg" role="group" aria-label="Grupo">${GRUPOS.map(x => `<button data-gr="${x[0]}" aria-pressed="${x === g}">${x[1]}</button>`).join('')}</div><div class="chips" role="group" aria-label="Organismo" id="orgs"></div></div>
    <section class="dos d3"><div class="pila">
      <div class="v3" id="v3"><canvas aria-label="Modelo 3D interactivo"></canvas><div id="pts"></div><div class="nom"><h2 id="spn"></h2><p class="mut mini" id="sps"></p></div>
        <div class="ctl"><button class="b s x" id="vg" aria-pressed="false" aria-label="Giro automático" title="Giro automático">${ic('giro')}</button><button class="b s x" id="vn" aria-pressed="true" aria-label="Movimiento" title="Movimiento">${ic('ondas')}</button><button class="b s x" id="vt" aria-pressed="false" aria-label="Mostrar nombres" title="Mostrar nombres"><svg class="ic" viewBox="0 0 24 24"><path d="M4 5h8l8 8-7 7-9-9z"/><circle cx="8.500" cy="9.500" r="1.200"/></svg></button><button class="b s x" id="vm" aria-label="Acercar" title="Acercar">${ic('mas')}</button><button class="b s x" id="vl" aria-label="Alejar" title="Alejar"><svg class="ic" viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><button class="b s x" id="vr" aria-label="Vista inicial" title="Vista inicial">${ic('reiniciar')}</button></div>
        <label class="bar"><span id="vopt">Piel</span><input type="range" id="vop" min="0" max="100" value="100" style="--pc:100%" aria-label="Opacidad de la cubierta"><span class="num" id="vopn" style="min-width:5ch;text-align:right;white-space:nowrap">100 %</span></label></div>
      <div class="chips" role="group" aria-label="Sistema" id="sis"></div></div>
      <div id="ficha" class="pila"></div></section>`;
  },
  abrir(r, k0) {
    const caja = $('#v3', r), self = this; this.e = { op: 100, sis: '', k: null, nom: this.e.nom };
    this.visor = crearVisor(caja, $('canvas', caja), { inter: true, sistemaDe, grupo: grupoDe, alTocar: k => self.elegir(k || null, false), alGiro: g => $('#vg', r).setAttribute('aria-pressed', g), alCuadro: v => self.puntos(v) });
    if (!this.visor) caja.innerHTML = '<div class="vac" style="height:100%;align-content:center"><p>Este dispositivo no permite gráficos 3D. La información de cada parte sigue disponible abajo.</p></div>';
    const orgs = g => { const o = $('#orgs', r); o.innerHTML = g[2].map(k => `<button class="chip" data-sp="${k}" aria-pressed="${k === this.sp}">${modNom(k)}</button>`).join(''); o.hidden = g[2].length < 2; $$('[data-sp]', o).forEach(b => b.onclick = () => { this.especie(b.dataset.sp); $$('[data-sp]', o).forEach(x => x.setAttribute('aria-pressed', x === b)); }); };
    $$('[data-gr]', r).forEach(b => b.onclick = () => { const g = GRUPOS.find(x => x[0] === b.dataset.gr); $$('[data-gr]', r).forEach(x => x.setAttribute('aria-pressed', x === b)); if (!g[2].includes(this.sp)) this.especie(g[2][0]); orgs(g); });
    const v = this.visor; if (v) {
      const al = (id, f) => $(id, r).onclick = e => { e.currentTarget.setAttribute('aria-pressed', f()); v.pedir(); };
      al('#vg', () => v.giro = !v.giro); al('#vn', () => v.nada = !v.nada); al('#vt', () => this.e.nom = !this.e.nom); $('#vt', r).setAttribute('aria-pressed', this.e.nom);
      $('#vm', r).onclick = () => v.zoom(.74); $('#vl', r).onclick = () => v.zoom(1.35); $('#vr', r).onclick = () => { v.encuadrar(); this.elegir(null); }; $('#vop', r).oninput = e => this.piel(+e.target.value);
    }
    orgs(GRUPOS.find(x => x[2].includes(this.sp))); this.especie(this.sp); if (k0 && pz(k0)) this.elegir(k0);
  },
  piel(n) {
    const tr = x => x > 60 ? 2 : x > 45 ? 1 : 0, cr = tr(this.e.op) !== tr(n); this.e.op = n; const i = $('#vop');
    if (i) { i.value = n; i.style.setProperty('--pc', n + '%'); $('#vopn').textContent = n + ' %'; } if (this.visor) { this.visor.op = n / 100; this.visor.aplicar(); if (cr) this.hacerPuntos(); }
  },
  mallas() { return this.visor && this.visor.pez ? this.visor.pez.children.filter(m => m.userData.k) : []; },
  /* Sin WebGL se genera el modelo una vez solo para conocer sus piezas */
  claves() { const m = this.mallas(); if (m.length) return [...new Set(m.map(x => x.userData.k))]; const c = this._c = this._c || {}; if (!c[this.sp]) try { c[this.sp] = [...new Set(hacerModelo(this.sp).children.map(x => x.userData.k))]; } catch (e) { c[this.sp] = []; } return c[this.sp]; },
  especie(sp) {
    this.sp = sp; Ses.d.aj.modelo = sp; Ses.guardar(); $('#spn').textContent = modNom(sp); $('#sps').innerHTML = `<i>${modCien(sp)}</i>`; $('#vopt') && ($('#vopt').textContent = sp === 'camaron' ? 'Caparazón' : MICRO[sp] ? 'Cubierta' : 'Piel'); if (this.visor) this.visor.poner(sp); this.e.sis = ''; this.e.k = null; this.piel(100);
    const ks = this.claves(), ss = Object.keys(SIST).filter(s => ks.some(k => sistemaDe(k) === s)); $('#sis').innerHTML = `<button class="chip" data-s="" aria-pressed="true">Todo</button>` + ss.map(s => `<button class="chip" data-s="${s}" aria-pressed="false">${ic(SIST[s][1])}${SIST[s][0]}</button>`).join(''); $$('#sis [data-s]').forEach(b => b.onclick = () => this.sistema(b.dataset.s)); this.elegir(null);
  },
  sistema(s) { this.e.sis = s; $$('#sis [data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === s)); if (this.visor) { this.visor.sis = s || null; this.visor.sel = null; } this.piel(!s || s === 'externo' ? 100 : MICRO[this.sp] ? 40 : 14); if (this.visor) this.visor.encuadrar(); this.elegir(null); },
  elegir(k, cerca = true) {
    const v = this.visor, ks = k ? grupoDe(k) : [], ms = this.mallas().filter(m => ks.includes(m.userData.k)), inter = ms.length > 0, ext = ms.some(m => m.userData.ext || m.userData.marca); this.e.k = k;
    if (inter && v) {
      if (!ext && this.e.op > 60) this.piel(MICRO[this.sp] ? 40 : 14); if (this.e.sis && sistemaDe(k) !== this.e.sis) { this.e.sis = ''; v.sis = null; $$('#sis [data-s]').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === '')); } v.enfocar(k, cerca);
    } else if (v) { v.sel = null; v.aplicar(); }
    this.ficha(); this.hacerPuntos(); if (inter && innerWidth < 1180) { const c = $('#v3'); if (c && (c.getBoundingClientRect().top < -60 || c.getBoundingClientRect().top > innerHeight * .4)) scrollTo({ top: c.getBoundingClientRect().top + scrollY - 10, behavior: quieto() ? 'auto' : 'smooth' }); }
  },
  /* «Todo» resume por conjunto; con un sistema activo, en microorganismos o al elegir una parte, muestra cada pieza */
  hacerPuntos() {
    const c = $('#pts'), v = this.visor; if (!c || !v || !v.pez) return; c.innerHTML = ''; this.pt = []; const ver = {}, mi = !!MICRO[this.sp], sis = this.e.sis, ab = this.e.k && raizDe(this.e.k), afuera = this.e.op > 60;
    this.mallas().forEach(m => {
      const u = m.userData, ex = !!(u.ext || u.marca); let k = u.k; if (!pz(k)) return;
      if (sis) { if (sistemaDe(k) !== sis) return; } else if (!mi) { if (afuera !== ex) return; if (u.capa === 'musculo' && !m.visible) return; if (k === 'piel') return; if (!ex && raizDe(k) !== ab) k = raizDe(k); }
      const g = m.geometry, w = u.c.clone(); let sim = false; if (g) { if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox; sim = Math.abs(w.z) > .04 && Math.abs(b.min.z + b.max.z) < .15 * (b.max.z - b.min.z); }
      if (ver[k]) { ver[k].c.push([w, sim]); return; }
      const p = pz(k), b = document.createElement('button'); b.className = 'pt' + (this.e.k === k ? ' on' : ''); b.setAttribute('aria-label', p.n); b.innerHTML = `<span>${p.n}</span>`; b.onclick = () => this.elegir(k); c.append(b); this.pt.push(ver[k] = { b, k, c: [[w, sim]], an: 34 + p.n.length * 7 });
    });
    this.pt.sort((a, b) => (b.k === this.e.k) - (a.k === this.e.k)); v.pedir();
  },
  puntos(v) {
    const pu = [], lado = v.cam.position.z - v.orb.c.z < 0 ? -1 : 1, nom = this.e.nom, d = v.w < 520 ? 26 : 23;
    (this.pt || []).forEach(o => {
      let p = null; for (const [w, sim] of o.c) { const q = w.clone(); if (sim) q.z = Math.abs(q.z) * lado; const r = v.proyectar(q); if (!p || r.d < p.d) p = r; }
      const on = o.k === this.e.k, izq = p.x > v.w * .6; let no = p.x < 6 || p.x > v.w - 6 || p.y < 6 || p.y > v.h - 58 || p.z > 1 || (p.x > v.w - 62 && p.y < 252);
      if (!no && !on) no = pu.some(q => nom ? Math.abs(q.y - p.y) < 22 && Math.max(q.a, izq ? p.x - o.an : p.x - 10) < Math.min(q.b, izq ? p.x + 10 : p.x + o.an) : Math.hypot(q.x - p.x, q.y - p.y) < d);
      if (!no) pu.push({ x: p.x, y: p.y, a: izq ? p.x - o.an : p.x - 10, b: izq ? p.x + 10 : p.x + o.an });
      o.b.style.display = no ? 'none' : ''; o.b.style.transform = `translate(${p.x}px,${p.y}px)`; o.b.classList.toggle('izq', izq); o.b.classList.toggle('ver', nom);
    });
  },
  indice(ks, sis) {
    const g = {}; ks.forEach(k => { const p = pz(k); if (p && (!sis || p.s === sis)) (g[p.s] = g[p.s] || []).push(p); }); const bt = p => `<button class="parte" data-o="${p.k}"><span>${p.n}</span><i>${p.lat}</i></button>`;
    return Object.keys(SIST).filter(s => g[s]).map(s => `<details class="gp" ${sis ? 'open' : ''}><summary><span>${SIST[s][0]}</span><span class="mut mini num" style="margin-left:auto">${g[s].length}</span></summary><div class="partes">${g[s].sort((a, b) => a.n.localeCompare(b.n, 'es')).map(bt).join('')}</div></details>`).join('');
  },
  ficha() {
    const f = $('#ficha'), k = this.e.k, p = k && pz(k), sp = this.sp, nom = modNom(sp), ks = this.claves(), sis = this.e.sis; if (!f) return;
    if (p) {
      const s = SIST[p.s], pa = p.padre && pz(p.padre), nt = p.nt[sp] || (pa && pa.nt[sp]), hj = grupoDe(k).slice(1).filter(x => ks.includes(x)), her = hj.length ? hj : ks.filter(x => x !== k && sistemaDe(x) === p.s && (!pa || raizDe(x) === p.padre)), hay = grupoDe(k).some(x => ks.includes(x));
      f.innerHTML = `<article class="t pila"><div class="fila entre"><span class="et">${ic(s[1])}${s[0]}</span><button class="b s x" id="fx" aria-label="Cerrar ficha">${ic('x')}</button></div><div><h2 style="font-size:1.5rem">${p.n}</h2>${p.lat ? `<p class="mut"><i>${p.lat}</i></p>` : ''}</div><p>${p.f}</p>${hay ? '' : `<p class="mini mut">Esta parte no está en el modelo de ${nom.toLowerCase()}.</p>`}${p.det.length ? `<div class="prosa">${L_(p.det)}</div>` : ''}${nt ? `<div class="nota"><b>En ${nom.toLowerCase()}</b><p>${nt}</p></div>` : ''}${p.g ? `<div class="nota acc"><b>En la granja</b><p>${p.g}</p></div>` : ''}${pa ? `<button class="b s" data-o="${p.padre}" style="justify-self:start">${ic('atras')}${pa.n}</button>` : ''}${her.length ? `<div><p class="mini mut" style="margin-bottom:7px">${hj.length ? 'Se compone de' : 'Relacionadas'}</p><div class="partes">${her.map(x => `<button class="parte" data-o="${x}"><span>${pz(x).n}</span><i>${pz(x).lat}</i></button>`).join('')}</div></div>` : ''}${refsHtml(p.refs)}</article>`;
      $('#fx', f).onclick = () => { if (this.visor) this.visor.encuadrar(); this.elegir(null); };
    } else {
      const s = SIST[sis], h = FICHA[sp], en = typeof ENF === 'undefined' ? [] : ENF.filter(x => x.sp.includes(sp)), tot = ks.filter(x => pz(x)).length;
      f.innerHTML = `<article class="t pila"><div><h2>${s ? s[0] : nom}</h2><p class="mut" style="margin-top:5px">${s ? s[2] : h[0]}</p></div>${s ? '' : `<dl class="dat">${h[1].map(x => `<div><dt>${x[0]}</dt><dd>${x[1]}</dd></div>`).join('')}</dl>`}${s ? '' : refsHtml(h[2])}</article>
      <article class="t pila"><div class="fila entre"><h2>${s ? 'Partes' : 'Índice anatómico'}</h2><span class="mini mut num">${s ? '' : tot + ' partes'}</span></div><label class="in" style="gap:9px">${ic('buscar')}<input type="search" id="bp" placeholder="Buscar hueso, músculo, órgano…" aria-label="Buscar una parte"></label><div id="ind">${this.indice(ks, sis)}</div></article>
      ${!s && en.length ? `<a class="t item" href="#/enfermedades/${sp}">${ic('micro')}<div><h3>Enfermedades</h3><p>${en.length} fichas para ${nom.toLowerCase()}</p></div>${ic('ir')}</a>` : ''}${s ? '' : '<p class="mini mut">Modelo generado por código con proporciones de la especie. Es un esquema didáctico: simplifica formas y posiciones, y no reemplaza una disección.</p>'}`;
      const q = $('#bp', f), pon = h2 => { $('#ind', f).innerHTML = h2; this.atar($('#ind', f)); }; q.oninput = () => { const t = norm(q.value.trim()); if (t.length < 2) return pon(this.indice(ks, sis)); const li = ks.map(pz).filter(x => x && norm(x.n + ' ' + x.lat).includes(t)); pon(li.length ? `<div class="partes">${li.map(x => `<button class="parte" data-o="${x.k}"><span>${x.n}</span><i>${x.lat}</i></button>`).join('')}</div>` : '<p class="mut mini">Esa parte no está en este modelo.</p>'); };
    }
    this.atar(f);
  },
  atar(f) { $$('[data-o]', f).forEach(b => b.onclick = () => this.elegir(b.dataset.o)); },
  cerrar() { if (this.visor) this.visor.cerrar(); this.visor = null; this.pt = []; }
};
