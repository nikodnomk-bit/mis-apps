/* Idioma de la app. Los textos se escriben en español y se traducen al pintarse, con los diccionarios de i18n/xx.js
   (interfaz revisada a mano y textos largos con traducción automática). Se carga solo el idioma elegido. */
'use strict';
const T18 = {}, T18M = {}; /* T18: traducción automática · T18M: textos revisados a mano, con prioridad */
const IDIOMAS_APP = [['es', 'Español'], ['en', 'English'], ['pt', 'Português'], ['de', 'Deutsch'], ['zh', '中文'], ['ja', '日本語']];
const Tr = {
  l: 'es', d: null, pat: [], ok: new WeakMap(),
  iniciar() {
    let l = 'es'; try { l = Alm.get('idioma', 'es') || 'es'; } catch (e) { } if (!IDIOMAS_APP.some(x => x[0] === l)) l = 'es';
    new MutationObserver(ms => { if (!this.d) return; for (const m of ms) { if (m.type === 'characterData') this.texto(m.target); else if (m.type === 'attributes') this.attr(m.target, m.attributeName); else m.addedNodes.forEach(n => this.nodo(n)); } })
      .observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label', 'title'] });
    this.poner(l, true);
  },
  poner(l, ini) {
    const antes = this.l; this.l = l; try { Alm.set('idioma', l); } catch (e) { } document.documentElement.lang = l === 'zh' ? 'zh-Hans' : l;
    if (l === 'es') { this.d = null; if (!ini && antes !== 'es') location.reload(); return; }
    const ya = () => { if (this.l !== l) return; this.d = Object.assign({}, T18[l] || {}, T18M[l] || {}); if (!Object.keys(this.d).length) { if (typeof aviso === 'function') aviso('No se encontró la traducción. Sigue en español.'); this.d = null; return; } this.prep(); this.nodo(document.body); };
    const carga = (src, sig) => { const s = document.createElement('script'); s.src = src; s.onload = s.onerror = sig; document.head.append(s); };
    if (T18M[l] || T18[l]) ya(); else carga('i18n/m-' + l + '.js', () => carga('i18n/' + l + '.js', ya));
  },
  prep() {
    const esc2 = p => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    this.pat = Object.keys(this.d).filter(k => /\{\d+\}/.test(k)).map(k => [new RegExp('^' + k.split(/(\{\d+\})/).map(p => /^\{\d+\}$/.test(p) ? '(.+?)' : esc2(p)).join('') + '$'), this.d[k]]);
  },
  t(s) {
    if (!this.d) return null; const k = s.replace(/\s+/g, ' ').trim(); if (!k || !/[A-Za-zÁÉÍÓÚÑáéíóúñ]/.test(k)) return null; const v = this.d[k]; if (v != null) return v;
    for (const [re, tr] of this.pat) { const m = k.match(re); if (m) return tr.replace(/\{(\d+)\}/g, (_, i) => m[+i + 1] ?? ''); }
    return null;
  },
  texto(n) {
    if (this.ok.get(n) === n.nodeValue) return; const p = n.parentNode; if (p && /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.nodeName)) return;
    if (p && p.closest && p.closest('[data-notr]')) return;
    const v = n.nodeValue, r = this.t(v); if (r != null) n.nodeValue = v.match(/^\s*/)[0] + r + v.match(/\s*$/)[0]; this.ok.set(n, n.nodeValue);
  },
  attr(el, a) { if (!this.d || !el.getAttribute) return; const v = el.getAttribute(a), k = '_t' + a; if (!v || el[k] === v) return; const r = this.t(v); if (r != null) el.setAttribute(a, r); el[k] = el.getAttribute(a); },
  nodo(root) {
    if (!this.d || !root) return; if (root.nodeType === 3) return this.texto(root); if (root.nodeType !== 1) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT); let n = root;
    do { if (n.nodeType === 3) this.texto(n); else if (n.attributes) for (const a of ['placeholder', 'aria-label', 'title']) if (n.hasAttribute(a)) this.attr(n, a); } while ((n = w.nextNode()));
  }
};
/* Traduce un texto suelto, por ejemplo en avisos o en el informe impreso */
const tt = s => (Tr.d && Tr.t(s)) || s;

/* Funciones de campo: bloqueo por inactividad, pantalla encendida y recordatorio de copia */
const Extra = {
  t0: 0, wl: null,
  iniciar() {
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.t0 = Date.now(); if (this.wl) { this.wl.release().catch(() => { }); this.wl = null; } } else { this.revisar(); this.pantalla(); } });
    setTimeout(() => { this.copia(); this.pantalla(); }, 4000);
  },
  revisar() { const u = Ses.u; if (!u || !u.h || !this.t0) return; const m = +(Ses.d.aj.bloqueo || 0); if (m && Date.now() - this.t0 > m * 60000) { Ses.salir(); pintar(); aviso('La sesión se bloqueó. Entra de nuevo.'); } this.t0 = 0; },
  pantalla() { if (!Ses.u || !Ses.d.aj.despierto || document.hidden || !navigator.wakeLock || this.wl) return; navigator.wakeLock.request('screen').then(w => { this.wl = w; }).catch(() => { }); },
  copia() { if (!Ses.u) return; const d = +(Ses.d.aj.copia || 0); if (!d) return; if (Date.now() - (Ses.d.ultCopia || 0) > d * 864e5 && Alm.get('avisoCopia', '') !== hoy()) { Alm.set('avisoCopia', hoy()); aviso('Hace tiempo que no exportas una copia de tus datos. Puedes hacerlo en Ajustes.'); } }
};
