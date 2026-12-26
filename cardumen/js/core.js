/* Aquapp (antes Cardumen) — núcleo: utilidades, almacenamiento local, cuentas y apariencia */
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lim = (x, a, b) => Math.min(b, Math.max(a, x));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };

/* Número en formato español con cifras significativas razonables */
function nf(x, d) {
  if (x == null || x === '') return '—';
  if (typeof x === 'string') return x;
  if (!isFinite(x)) return '—';
  const a = Math.abs(x);
  if (d == null) d = a === 0 ? 0 : a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : a >= 0.01 ? 3 : a >= 0.0001 ? 5 : null;
  if (d == null) return x.toExponential(2).replace('.', ',').replace('e', ' ×10^');
  return x.toLocaleString('es-CO', { minimumFractionDigits: 0, maximumFractionDigits: d });
}

const ICONOS = {
  pez: '<path d="M3 12c3.2-5 9.800-6 14-1.500L21 7v10l-4-3.500C12.800 18 6.200 17 3 12z"/><circle cx="7.500" cy="11" r=".7" fill="currentColor"/><path d="M11 9c1 2 1 4 0 6"/>',
  inicio: '<path d="M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',
  rejilla: '<rect x="4" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="4" width="6.500" height="6.500" rx="1.800"/><rect x="4" y="13.500" width="6.500" height="6.500" rx="1.800"/><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="1.800"/>',
  datos: '<path d="M4 19V9M9.300 19V5M14.700 19v-7M20 19V8"/>',
  ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  gota: '<path d="M12 3.500c3.500 4.300 6 7.200 6 10.500a6 6 0 0 1-12 0c0-3.300 2.500-6.200 6-10.500z"/><path d="M9 14.500a3 3 0 0 0 3 3"/>',
  regla: '<path d="M3 18h18M5 18V9l7-4 7 4v9"/><path d="M5 13c2.300-1.500 4.700 1.500 7 0s4.700 1.500 7 0"/>',
  cubo: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M4 7.500l8 4.500 8-4.500M12 12v9"/>',
  ley: '<path d="M12 4v16M7 20h10M5 7h14"/><path d="M5 7l-2.500 6a2.800 2.800 0 0 0 5 0zM19 7l-2.500 6a2.800 2.800 0 0 0 5 0z"/>',
  cosecha: '<path d="M4 8h16l-1.600 11a1.500 1.500 0 0 1-1.500 1.300H7.100A1.500 1.500 0 0 1 5.600 19z"/><path d="M8 8a4 4 0 0 1 8 0M9.500 12v4M14.500 12v4"/>',
  hoja: '<path d="M5 19C4 10 10 4 20 4c0 10-6 16-15 15z"/><path d="M5 19c3-5 6-8 10-10"/>',
  micro: '<circle cx="9" cy="10" r="5"/><circle cx="9" cy="10" r="1.500"/><circle cx="17.500" cy="16.500" r="3"/><circle cx="18" cy="6" r="1.600"/><circle cx="8" cy="19" r="1.400"/>',
  libro: '<path d="M4 5.500C7 4 10 4.500 12 6c2-1.500 5-2 8-.5V19c-3-1.500-6-1-8 .5C10 18 7 17.500 4 19z"/><path d="M12 6v13.500"/>',
  buscar: '<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',
  atras: '<path d="M14.500 5.500L8 12l6.500 6.500"/>', ir: '<path d="M9.500 5.500L16 12l-6.500 6.500"/>',
  mas: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  guardar: '<path d="M6 4h12v16l-6-4.500L6 20z"/>', reiniciar: '<path d="M4.500 12a7.500 7.500 0 1 0 2.300-5.400"/><path d="M4.500 4v4h4"/>',
  bajar: '<path d="M12 4v11M7.500 11L12 15.500 16.500 11M5 20h14"/>', subir: '<path d="M12 16V5M7.500 9L12 4.500 16.500 9M5 20h14"/>',
  borrar: '<path d="M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13"/>', ojo: '<path d="M2.500 12C5 7.500 8.300 5.500 12 5.500s7 2 9.500 6.500c-2.500 4.500-5.800 6.500-9.500 6.500S5 16.500 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
  giro: '<path d="M4 12c0-2.500 3.600-4.500 8-4.500s8 2 8 4.500-3.600 4.500-8 4.500"/><path d="M14.500 13.500l-3 3 3 3"/>', ondas: '<path d="M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0"/>',
  enlace: '<path d="M14 5h5v5M19 5l-8 8M17 14v5H5V7h5"/>', comparar: '<rect x="3.500" y="5" width="7" height="14" rx="2"/><rect x="13.500" y="5" width="7" height="14" rx="2"/>',
  idioma: '<path d="M4 6h9M8.500 4v2M11 6c-1 4-3.500 6.500-7 8M6 9c1.500 2.500 3 3.800 5.500 5M12.500 20l4-9.500 4 9.500M14 17h5"/>',
  salir: '<path d="M10 5H5v14h5M14 8l4 4-4 4M18 12H9"/>', calc: '<rect x="5" y="3.500" width="14" height="17" rx="2.500"/><path d="M8.500 7.500h7M8.500 12h.01M12 12h.01M15.500 12h.01M8.500 16h.01M12 16h.01M15.500 16h.01"/>',
  play: '<path d="M8 5.500v13l10.500-6.500z"/>', huella: '<path d="M7.500 19.500c1.500-2.300 2-4.600 2-7.500a2.500 2.500 0 0 1 5 0c0 2.200-.300 4.200-1 6"/><path d="M5 16.500c.700-1.400 1-2.800 1-4.500a6 6 0 0 1 10.500-4"/><path d="M18 10c.300 1 .500 2 .500 3 0 2.400-.500 4.700-1.500 6.700"/><path d="M12 12c0 3-.700 5.800-2.200 8"/>', candado: '<rect x="5" y="10.500" width="14" height="9.500" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>', micro: '<circle cx="12" cy="12" r="5"/><path d="M12 7V3M12 21v-4M7 12H3M21 12h-4M8.500 8.500 5.600 5.600M18.400 18.400l-2.900-2.900M15.500 8.500l2.900-2.900M5.600 18.400l2.900-2.900"/>'
};
const ic = (n, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICONOS[n] || ''}</svg>`;

/* Ecuaciones: {a}//{b} fracción · _x ^x sub/superíndice · √{x} raíz */
function ecu(s) {
  let i = 0;
  const leer = () => {
    let o = '';
    while (i < s.length && s[i] !== '}') {
      const c = s[i];
      if (c === '√' && s[i + 1] === '{') { i += 2; o += '√<span class="ra">' + leer() + '</span>'; i++; }
      else if (c === '{') {
        i++; const a = leer(); i++;
        if (s.startsWith('//{', i)) { i += 3; const b = leer(); i++; o += `<span class="fr"><span>${a}</span><span>${b}</span></span>`; } else o += a;
      } else if (c === '_' || c === '^') {
        i++; let x; if (s[i] === '{') { i++; x = leer(); i++; } else x = esc(s[i++]);
        o += c === '_' ? `<sub>${x}</sub>` : `<sup>${x}</sup>`;
      } else { o += esc(c); i++; }
    }
    return o;
  };
  return leer();
}

/* ---------- almacenamiento ---------- */
const Alm = {
  ok: (() => { try { localStorage.setItem('cdm:t', '1'); localStorage.removeItem('cdm:t'); return true; } catch (e) { return false; } })(),
  mem: {},
  get(k, d) { try { const v = this.ok ? localStorage.getItem('cdm:' + k) : this.mem[k]; return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) {
    const s = JSON.stringify(v);
    if (!this.ok) { this.mem[k] = s; return true; }
    try { localStorage.setItem('cdm:' + k, s); return true; } catch (e) { aviso('No queda espacio para guardar en este dispositivo.'); return false; }
  },
  del(k) { if (this.ok) localStorage.removeItem('cdm:' + k); delete this.mem[k]; }
};

/* ---------- SHA-256 propio: respaldo cuando el navegador no ofrece crypto.subtle ---------- */
function sha256(bytes) {
  const K = sha256.K || (sha256.K = (() => { const k = []; let n = 2; while (k.length < 64) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; } if (p) { const c = Math.cbrt(n); k.push(((c - Math.floor(c)) * 4294967296) | 0); } n++; } return k; })());
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const l = bytes.length, N = ((l + 9 + 63) >> 6) << 6, b = new Uint8Array(N), w = new Int32Array(64);
  b.set(bytes); b[l] = 128; new DataView(b.buffer).setUint32(N - 4, l * 8);
  const dv = new DataView(b.buffer), r = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < N; o += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getInt32(o + i * 4);
    for (let i = 16; i < 64; i++) { const a = w[i - 15], c = w[i - 2]; w[i] = (w[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + w[i - 7] + (r(c, 17) ^ r(c, 19) ^ (c >>> 10))) | 0; }
    let [A, B, C, D, E, F, G, Z] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (Z + (r(E, 6) ^ r(E, 11) ^ r(E, 25)) + ((E & F) ^ (~E & G)) + K[i] + w[i]) | 0, t2 = ((r(A, 2) ^ r(A, 13) ^ r(A, 22)) + ((A & B) ^ (A & C) ^ (B & C))) | 0;
      Z = G; G = F; F = E; E = (D + t1) | 0; D = C; C = B; B = A; A = (t1 + t2) | 0;
    }
    [A, B, C, D, E, F, G, Z].forEach((v, i) => H[i] = (H[i] + v) | 0);
  }
  const out = new Uint8Array(32); H.forEach((v, i) => new DataView(out.buffer).setInt32(i * 4, v)); return out;
}
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function derivar(clave, sal, alg) {
  const te = new TextEncoder();
  if (alg === 'pbkdf2') {
    const k = await crypto.subtle.importKey('raw', te.encode(clave), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: te.encode(sal), iterations: 210000 }, k, 256));
  }
  let h = sha256(te.encode(sal + '|' + clave));
  for (let i = 0; i < 20000; i++) { const m = new Uint8Array(h.length + 16); m.set(h); m.set(te.encode(sal.slice(0, 16)), h.length); h = sha256(m); }
  return hex(h);
}
const azar = n => { const a = new Uint8Array(n); crypto.getRandomValues(a); return hex(a); };

/* ---------- sesión ---------- */
/* Cada estilo cambia la estructura (css [data-estilo]) y trae una apariencia de partida que se puede ajustar */
const ESTILOS = {
  esencial: { n: 'Esencial', d: 'Líneas finas, aire y números grandes', p: { tema: 'grafito', op: 100, blur: 0, radio: 6, fondo: 'liso', fuente: 'outfit', densidad: 'comoda' } },
  cristal: { n: 'Cristal', d: 'El diseño original, con tarjetas de vidrio', p: { tema: 'salvia', op: 88, blur: 18, radio: 22, fondo: 'resplandor', fuente: 'outfit', densidad: 'comoda' } },
  editorial: { n: 'Editorial', d: 'Serif y papel, como una publicación', p: { tema: 'papel', op: 100, blur: 0, radio: 2, fondo: 'liso', fuente: 'outfit', densidad: 'comoda' } },
  instrumento: { n: 'Instrumento', d: 'Denso y técnico, para pantallas grandes', p: { tema: 'marino', op: 100, blur: 0, radio: 4, fondo: 'liso', fuente: 'outfit', densidad: 'compacta' } },
  oceano: { n: 'Océano', b: 'cristal', d: 'Vidrio sobre ondas de agua profunda', p: { tema: 'abisal', op: 78, blur: 16, radio: 20, fondo: 'ondas', fuente: 'outfit', densidad: 'comoda' } },
  laboratorio: { n: 'Laboratorio', b: 'esencial', d: 'Limpio y clínico, letra del sistema', p: { tema: 'atenea', op: 100, blur: 0, radio: 10, fondo: 'liso', fuente: 'sistema', densidad: 'comoda' } },
  terminal: { n: 'Terminal', b: 'instrumento', d: 'Monoespaciada y sin esquinas', p: { tema: 'medianoche', op: 100, blur: 0, radio: 0, fondo: 'liso', fuente: 'mono', densidad: 'compacta' } },
  calido: { n: 'Cálido', b: 'editorial', d: 'Serif, ámbar y luz de tarde', p: { tema: 'brasa', op: 94, blur: 6, radio: 10, fondo: 'resplandor', fuente: 'serif', densidad: 'comoda' } },
  sereno: { n: 'Sereno', b: 'esencial', d: 'Mucho aire, esquinas suaves y verde', p: { tema: 'bosque', op: 100, blur: 0, radio: 16, fondo: 'resplandor', fuente: 'outfit', densidad: 'comoda' } }
};
const AJ0 = { estilo: 'esencial', modo: 'oscuro', acento: '', letra: 16, foto: '', quieto: false, especie: 'tilapia', modelo: '', ...ESTILOS.esencial.p };
const D0 = () => ({ aj: { ...AJ0 }, lotes: [], guardados: [], entradas: {}, recientes: [], ley: {} });
const Ses = {
  u: null, d: D0(),
  usuarios: () => Alm.get('usuarios', []),
  cargar(u) {
    this.u = u; const g = Alm.get('datos:' + u.id, null), b = D0();
    this.d = g ? { ...b, ...g, aj: { ...b.aj, ...g.aj } } : b;
    if (g && !(g.aj || {}).estilo) { Object.assign(this.d.aj, { estilo: 'esencial', acento: '', ...ESTILOS.esencial.p }); setTimeout(() => aviso('Aquapp estrena diseño. El anterior sigue en Ajustes, como «Cristal».'), 900); this.u && setTimeout(() => this.guardar(), 0); }
    Alm.set('activa', u.id); aplicar();
  },
  guardar() { if (this.u) return Alm.set('datos:' + this.u.id, this.d); },
  async crear(nombre, clave) {
    const us = this.usuarios(); nombre = nombre.trim();
    if (us.some(u => u.n.toLowerCase() === nombre.toLowerCase())) throw Error('Ya hay un perfil con ese nombre en este dispositivo.');
    const alg = window.crypto && crypto.subtle ? 'pbkdf2' : 'js', u = { id: uid(), n: nombre, f: hoy() };
    let cod = '';
    if (clave) {
      cod = azar(6).toUpperCase().match(/.{4}/g).join('-');
      u.alg = alg; u.sal = azar(16); u.h = await derivar(clave, u.sal, alg); u.r = await derivar(cod, u.sal, alg);
    }
    us.push(u); Alm.set('usuarios', us); this.cargar(u); this.guardar(); return cod;
  },
  async entrar(id, clave) {
    const u = this.usuarios().find(x => x.id === id); if (!u) throw Error('El perfil ya no existe.');
    if (u.h && await derivar(clave, u.sal, u.alg) !== u.h) throw Error('La contraseña no coincide.');
    this.cargar(u);
  },
  async recuperar(id, cod, nueva) {
    const us = this.usuarios(), u = us.find(x => x.id === id);
    if (!u || await derivar(cod.trim().toUpperCase(), u.sal, u.alg) !== u.r) throw Error('El código de recuperación no coincide.');
    u.h = await derivar(nueva, u.sal, u.alg); Alm.set('usuarios', us); this.cargar(u);
  },
  /* Entrada con huella: Android confirma a la persona y la app abre el perfil. La contraseña y el código siguen sirviendo. */
  async entrarHuella(id) { const u = this.usuarios().find(x => x.id === id); if (!u || !u.bio) throw Error('Este perfil no tiene la huella activada.'); await Huella.verificar(u.n); this.cargar(u); },
  async huella(si) { const us = this.usuarios(), u = us.find(x => x.id === this.u.id); if (si) { if (!u.h) throw Error('Primero pon una contraseña al perfil.'); await Huella.verificar(u.n); } u.bio = !!si; Alm.set('usuarios', us); this.u = u; },
  async ponerClave(actual, nueva) {
    const us = this.usuarios(), u = us.find(x => x.id === this.u.id); if (u.h && await derivar(actual || '', u.sal, u.alg) !== u.h) throw Error('La contraseña actual no coincide.');
    if (!nueva) { delete u.h; delete u.r; u.bio = false; Alm.set('usuarios', us); this.u = u; return ''; }
    const cod = azar(6).toUpperCase().match(/.{4}/g).join('-'); u.alg = window.crypto && crypto.subtle ? 'pbkdf2' : 'js'; u.sal = azar(16); u.h = await derivar(nueva, u.sal, u.alg); u.r = await derivar(cod, u.sal, u.alg); Alm.set('usuarios', us); this.u = u; return cod;
  },
  salir() { this.guardar(); Alm.del('activa'); this.u = null; this.d = D0(); aplicar(); },
  borrar() { const id = this.u.id; Alm.set('usuarios', this.usuarios().filter(u => u.id !== id)); Alm.del('datos:' + id); Alm.del('activa'); this.u = null; this.d = D0(); aplicar(); },
  /* Reabre la última sesión: sin contraseña siempre; con contraseña si el perfil la deja abierta (por defecto sí).
     Si además pidió huella al abrir, devuelve 'huella' para que la portada la pida antes de entrar. */
  reanudar() {
    const id = Alm.get('activa', null), u = this.usuarios().find(x => x.id === id); if (!u) return false; let s = null; try { s = sessionStorage.getItem('cdm:s'); } catch (e) { }
    if (!u.h || s === u.id) { this.cargar(u); return true; }
    if (u.keep === false) return false;
    if (u.bio && u.abreHuella && Huella.nat()) return 'huella';
    this.cargar(u); return true;
  },
  mantener(si, huella) { const us = this.usuarios(), u = us.find(x => x.id === this.u.id); if (si != null) u.keep = !!si; if (huella != null) u.abreHuella = !!huella; Alm.set('usuarios', us); this.u = u; },
};

/* ---------- huella (solo en la app de Android) ---------- */
const Huella = {
  nat: () => { const K = window.Capacitor; return !!(K && K.isNativePlatform && K.isNativePlatform() && K.nativePromise); },
  async estado() { if (!this.nat()) return 4; try { const r = await window.Capacitor.nativePromise('Huella', 'disponible', {}); return r.estado; } catch (e) { return 4; } },
  async disponible() { return (await this.estado()) === 0; },
  async verificar(n) { try { await window.Capacitor.nativePromise('Huella', 'verificar', { titulo: 'Entrar a Aquapp', subtitulo: n || '', otro: 'Usar contraseña' }); } catch (e) { throw Error(/CANCEL|E10|E13/.test((e && e.code) || '') ? 'Entrada con huella cancelada.' : 'No se reconoció la huella. Usa tu contraseña.'); } },
  texto: e => ['La huella está lista en este teléfono.', 'Este teléfono no tiene lector de huella disponible.', 'Registra una huella en los ajustes del teléfono para usarla aquí.', 'La huella necesita Android 9 o más reciente.', 'La entrada con huella funciona en la app de Android. En Windows y en el navegador sigues entrando con contraseña.'][e] || ''
};

/* ---------- apariencia ---------- */
const TEMAS = {
  grafito: { n: 'Grafito', o: { bg: '#121313', glow1: '#262827', glow2: '#1a1b1b', card: '#181919', card2: '#232525', ink: '#eeeeea', ink2: '#a3a6a2', acc: '#ecebe4', 'acc-ink': '#141514', acc2: '#e0a87e', inv: '#050505', 'inv-ink': '#f2f2ee' },
    c: { bg: '#f7f7f4', glow1: '#ffffff', glow2: '#e6e7e2', card: '#ffffff', card2: '#eeeeea', ink: '#161716', ink2: '#5a5e5b', acc: '#1b1c1b', 'acc-ink': '#ffffff', acc2: '#b5552b', inv: '#161716', 'inv-ink': '#f7f7f4' } },
  papel: { n: 'Papel', o: { bg: '#191714', glow1: '#2e2a24', glow2: '#221f1a', card: '#201d19', card2: '#2c2823', ink: '#efe8dc', ink2: '#b0a797', acc: '#dda98d', 'acc-ink': '#24140c', acc2: '#a9bd8f', inv: '#0d0c0a', 'inv-ink': '#efe8dc' },
    c: { bg: '#f4efe4', glow1: '#fffaf0', glow2: '#e6dcc9', card: '#fbf8f0', card2: '#ebe4d6', ink: '#241f19', ink2: '#655c50', acc: '#7c2f1f', 'acc-ink': '#ffffff', acc2: '#4f6a38', inv: '#241f19', 'inv-ink': '#f4efe4' } },
  marino: { n: 'Marino', o: { bg: '#0a121c', glow1: '#1c2f42', glow2: '#122030', card: '#0f1a27', card2: '#1a2837', ink: '#e6edf3', ink2: '#9aabba', acc: '#93c5dc', 'acc-ink': '#06202c', acc2: '#e6b277', inv: '#04080d', 'inv-ink': '#e6edf3' },
    c: { bg: '#f0f4f6', glow1: '#ffffff', glow2: '#d5e1e8', card: '#ffffff', card2: '#e4ebef', ink: '#0e1f2c', ink2: '#4d5f6b', acc: '#15506c', 'acc-ink': '#ffffff', acc2: '#a3581a', inv: '#0e1f2c', 'inv-ink': '#f0f4f6' } },
  salvia: { n: 'Salvia', o: { bg: '#4a554c', glow1: '#728073', glow2: '#5b685d', card: '#363f39', card2: '#465149', ink: '#f5f7ef', ink2: '#cfd6ca', acc: '#d5dc98', 'acc-ink': '#23291f', acc2: '#ff9a78', inv: '#12150f', 'inv-ink': '#f5f7ef' },
    c: { bg: '#dde2d8', glow1: '#f1f3ea', glow2: '#c6d0c3', card: '#f5f7f0', card2: '#e4e9de', ink: '#1f271f', ink2: '#505c50', acc: '#c6d07a', 'acc-ink': '#1d2318', acc2: '#ff8f6b', inv: '#1f271f', 'inv-ink': '#f5f7ef' } },
  citrico: { n: 'Cítrico', o: { bg: '#17181a', glow1: '#2d2a29', glow2: '#1f2226', card: '#232527', card2: '#303336', ink: '#f7f7f5', ink2: '#b9bcc0', acc: '#ff7a33', 'acc-ink': '#200c02', acc2: '#ffc29f', inv: '#000000', 'inv-ink': '#ffffff' },
    c: { bg: '#efefee', glow1: '#ffffff', glow2: '#ffe3d2', card: '#ffffff', card2: '#f1f1f0', ink: '#161616', ink2: '#5c5e62', acc: '#ff7a33', 'acc-ink': '#200c02', acc2: '#ffb48a', inv: '#161616', 'inv-ink': '#ffffff' } },
  atenea: { n: 'Atenea', o: { bg: '#14161c', glow1: '#1f2a38', glow2: '#17252a', card: '#1c1f27', card2: '#282c37', ink: '#f0f3f8', ink2: '#a9b1c0', acc: '#4fd1c5', 'acc-ink': '#04211e', acc2: '#6ea8ff', inv: '#080a0e', 'inv-ink': '#f0f3f8' },
    c: { bg: '#e8ecf2', glow1: '#ffffff', glow2: '#cfe9e8', card: '#ffffff', card2: '#edf1f6', ink: '#141a26', ink2: '#515b6c', acc: '#35bdb0', 'acc-ink': '#03201d', acc2: '#6ea8ff', inv: '#141a26', 'inv-ink': '#f0f3f8' } },
  brasa: { n: 'Brasa', o: { bg: '#120e0b', glow1: '#4a2a10', glow2: '#2a1a10', card: '#1f1915', card2: '#2f2620', ink: '#fbf4ec', ink2: '#c5b5a6', acc: '#ffb454', 'acc-ink': '#2a1600', acc2: '#ff7e5f', inv: '#050403', 'inv-ink': '#fbf4ec' },
    c: { bg: '#efe5da', glow1: '#fff3df', glow2: '#f3cfae', card: '#fdf8f2', card2: '#f1e7dc', ink: '#2a1d13', ink2: '#6c5846', acc: '#f4a640', 'acc-ink': '#2a1600', acc2: '#ff7e5f', inv: '#2a1d13', 'inv-ink': '#fbf4ec' } },
  coral: { n: 'Coral', o: { bg: '#1a1214', glow1: '#3a2026', glow2: '#24171b', card: '#22181b', card2: '#302226', ink: '#fbeff0', ink2: '#c9aeb2', acc: '#ff8577', 'acc-ink': '#2a0b07', acc2: '#7fd1c1', inv: '#0b0708', 'inv-ink': '#fbeff0' },
    c: { bg: '#fbf0ee', glow1: '#ffffff', glow2: '#ffd9d2', card: '#ffffff', card2: '#f6e6e3', ink: '#2a1518', ink2: '#6e5256', acc: '#e4574a', 'acc-ink': '#ffffff', acc2: '#16897a', inv: '#2a1518', 'inv-ink': '#fbf0ee' } },
  bosque: { n: 'Bosque', o: { bg: '#0e1611', glow1: '#1d3324', glow2: '#142219', card: '#142019', card2: '#1e2e24', ink: '#eaf3ec', ink2: '#a3b9a8', acc: '#7fd18b', 'acc-ink': '#062110', acc2: '#e8c26a', inv: '#050906', 'inv-ink': '#eaf3ec' },
    c: { bg: '#edf3ee', glow1: '#ffffff', glow2: '#cfe5d3', card: '#ffffff', card2: '#e2ece4', ink: '#132218', ink2: '#4b6152', acc: '#2e7d3d', 'acc-ink': '#ffffff', acc2: '#a97a12', inv: '#132218', 'inv-ink': '#edf3ee' } },
  lavanda: { n: 'Lavanda', o: { bg: '#141220', glow1: '#2b2547', glow2: '#1c1830', card: '#1b1829', card2: '#272339', ink: '#f1eefb', ink2: '#b1abc9', acc: '#b9a6ff', 'acc-ink': '#160c33', acc2: '#ffb3c7', inv: '#08070d', 'inv-ink': '#f1eefb' },
    c: { bg: '#f2f0fa', glow1: '#ffffff', glow2: '#ddd6f6', card: '#ffffff', card2: '#e9e5f6', ink: '#1c1830', ink2: '#57516f', acc: '#6a4ce2', 'acc-ink': '#ffffff', acc2: '#c4416b', inv: '#1c1830', 'inv-ink': '#f2f0fa' } },
  arena: { n: 'Arena', o: { bg: '#1b1813', glow1: '#3a3222', glow2: '#262118', card: '#221e17', card2: '#2f2a20', ink: '#f6f0e3', ink2: '#bdb29a', acc: '#e7c584', 'acc-ink': '#271b05', acc2: '#8fc3d6', inv: '#0b0a07', 'inv-ink': '#f6f0e3' },
    c: { bg: '#f6f1e7', glow1: '#fffdf7', glow2: '#ece0c6', card: '#fffdf8', card2: '#efe8da', ink: '#2a2418', ink2: '#6a604c', acc: '#9a6a12', 'acc-ink': '#ffffff', acc2: '#2c6f86', inv: '#2a2418', 'inv-ink': '#f6f1e7' } },
  medianoche: { n: 'Medianoche', o: { bg: '#05070d', glow1: '#101a33', glow2: '#0a1020', card: '#0b1020', card2: '#141b30', ink: '#e8ecff', ink2: '#9aa3c7', acc: '#7aa2ff', 'acc-ink': '#050b24', acc2: '#5ef0c8', inv: '#000000', 'inv-ink': '#e8ecff' },
    c: { bg: '#eef1fb', glow1: '#ffffff', glow2: '#d3dcf7', card: '#ffffff', card2: '#e4e9f7', ink: '#0d1430', ink2: '#4b5478', acc: '#2f5bd8', 'acc-ink': '#ffffff', acc2: '#0b8f6c', inv: '#0d1430', 'inv-ink': '#eef1fb' } },
  turquesa: { n: 'Turquesa', o: { bg: '#061716', glow1: '#0f3b39', glow2: '#0a2725', card: '#0b2221', card2: '#14302e', ink: '#e6f7f5', ink2: '#9cc2be', acc: '#3fe0cf', 'acc-ink': '#02211e', acc2: '#ffd166', inv: '#020a09', 'inv-ink': '#e6f7f5' },
    c: { bg: '#e8f6f4', glow1: '#ffffff', glow2: '#c4ebe6', card: '#ffffff', card2: '#dcefec', ink: '#082624', ink2: '#3e625e', acc: '#0f9e90', 'acc-ink': '#ffffff', acc2: '#b97f00', inv: '#082624', 'inv-ink': '#e8f6f4' } },
  abisal: { n: 'Abisal', o: { bg: '#071c2c', glow1: '#0f4a63', glow2: '#0a3145', card: '#0d2a3d', card2: '#173a50', ink: '#eaf6fb', ink2: '#a5c3d1', acc: '#7fe0d0', 'acc-ink': '#03241f', acc2: '#ffb38a', inv: '#03101a', 'inv-ink': '#eaf6fb' },
    c: { bg: '#d9e8ee', glow1: '#f3fbfd', glow2: '#b6dbe2', card: '#f4fafc', card2: '#e0edf2', ink: '#08293b', ink2: '#436272', acc: '#58cdbb', 'acc-ink': '#03241f', acc2: '#ff9c72', inv: '#08293b', 'inv-ink': '#eaf6fb' } }
};
const FUENTES = {
  outfit: ['Outfit', 'Outfit,system-ui,sans-serif'], sistema: ['Sistema', 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif'],
  serif: ['Serif', 'Georgia,Cambria,"Noto Serif",serif'], ancha: ['Verdana', 'Verdana,"DejaVu Sans",sans-serif'], mono: ['Mono', 'ui-monospace,Consolas,"Roboto Mono",monospace']
};
const GC = { o: ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'], c: ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'] };
const lumin = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => c <= .03928 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: light)') : { matches: false };
function aplicar() {
  const a = Ses.d.aj, R = document.documentElement, st = R.style;
  const claro = a.modo === 'claro' || (a.modo === 'auto' && mq.matches), t = { ...(TEMAS[a.tema] || TEMAS.salvia)[claro ? 'c' : 'o'] };
  if (a.modo === 'negro') Object.assign(t, { bg: '#000000', glow1: '#0c0c0c', glow2: '#000000', card: '#0e0f0e', card2: '#1d1f1d', inv: '#1a1c1a' });
  if (a.modo === 'contraste') Object.assign(t, { bg: '#000000', glow1: '#000000', glow2: '#000000', card: '#000000', card2: '#1c1c1c', ink: '#ffffff', ink2: '#f0f0f0', inv: '#222222', 'inv-ink': '#ffffff' });
  if (/^#[0-9a-f]{6}$/i.test(a.acento)) { t.acc = a.acento; t['acc-ink'] = lumin(a.acento) > .19 ? '#11140e' : '#ffffff'; }
  for (const k in t) st.setProperty('--' + k, t[k]);
  st.setProperty('--ink3', t.ink2);
  st.setProperty('--line', a.modo === 'contraste' ? 'rgba(255,255,255,.65)' : claro ? 'rgba(20,30,22,.13)' : 'rgba(255,255,255,.12)');
  GC[claro ? 'c' : 'o'].forEach((c, i) => st.setProperty('--c' + (i + 1), c));
  st.setProperty('--op', a.modo === 'contraste' ? 100 : a.op); st.setProperty('--blur', a.blur + 'px'); st.setProperty('--r', a.radio + 'px');
  st.setProperty('--fs', a.letra + 'px'); st.setProperty('--font', (FUENTES[a.fuente] || FUENTES.outfit)[1]);
  R.dataset.estilo = ESTILOS[a.estilo] ? ESTILOS[a.estilo].b || a.estilo : 'esencial'; R.dataset.variante = a.estilo; R.dataset.densidad = a.densidad === 'compacta' ? 'compacta' : 'comoda'; R.classList.toggle('claro', claro); R.classList.toggle('quieto', !!a.quieto);
  const m = $('meta[name=theme-color]'); if (m) m.content = t.bg;
  const f = $('#fondo'); f.className = a.fondo; f.style.backgroundImage = ''; f.innerHTML = '';
  if (a.fondo === 'foto' && a.foto) f.style.backgroundImage = `url("${a.foto}")`;
  if (a.fondo === 'ondas') f.innerHTML = '<svg viewBox="0 0 1440 600" preserveAspectRatio="none">' + [0, 1, 2, 3].map(i => `<path fill="${i % 2 ? t.glow2 : t.glow1}" opacity="${.28 + i * .14}" d="M0 ${120 + i * 115}C240 ${40 + i * 115} 480 ${200 + i * 115} 720 ${120 + i * 115}S1200 ${40 + i * 115} 1440 ${130 + i * 115}V600H0z"/>`).join('') + '</svg>';
}
if (mq.addEventListener) mq.addEventListener('change', () => Ses.d.aj.modo === 'auto' && aplicar());
const quieto = () => Ses.d.aj.quieto || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

/* ---------- avisos y hojas ---------- */
function aviso(t) { const d = document.createElement('div'); d.textContent = t; $('#avisos').append(d); setTimeout(() => d.remove(), 3800); }
let _antes = null;
function hoja(html, alAbrir) {
  const h = $('#hoja'); _antes = document.activeElement;
  h.innerHTML = `<div role="dialog" aria-modal="true" tabindex="-1"><div class="as"></div>${html}</div>`; h.hidden = false;
  h.onclick = e => { if (e.target === h || e.target.closest('[data-cerrar]')) cerrarHoja(); };
  h.firstChild.focus(); if (alAbrir) alAbrir(h.firstChild);
}
function cerrarHoja() { const h = $('#hoja'); if (h.hidden) return; h.hidden = true; h.innerHTML = ''; if (_antes && _antes.focus) _antes.focus(); }
addEventListener('keydown', e => { if (e.key === 'Escape') cerrarHoja(); });
function confirmar(titulo, texto, boton, si) {
  hoja(`<div class="pila"><h2>${esc(titulo)}</h2><p class="mut">${esc(texto)}</p><div class="fila"><button class="b" data-cerrar style="flex:1">Cancelar</button><button class="b peligro" id="si" style="flex:1">${esc(boton)}</button></div></div>`,
    d => $('#si', d).onclick = () => { cerrarHoja(); si(); });
}
/* En Android guarda el archivo y abre el menú de compartir; en lo demás, descarga normal. Devuelve si se completó. */
async function descargar(nombre, texto, tipo = 'application/json') {
  const K = window.Capacitor; if (K && K.isNativePlatform && K.isNativePlatform() && K.nativePromise) {
    try { const r = await K.nativePromise('Filesystem', 'writeFile', { path: nombre, data: texto, directory: 'CACHE', encoding: 'utf8', recursive: true }); await K.nativePromise('Share', 'share', { title: nombre, files: [r.uri], dialogTitle: 'Guardar o enviar' }); return true; }
    catch (e) { if (!/cancel/i.test((e && e.message) || '')) aviso('No se pudo exportar el archivo.'); return false; }
  }
  const a = document.createElement('a'), u = URL.createObjectURL(new Blob([texto], { type: tipo }));
  a.href = u; a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return true;
}
const ESTADO = { good: ['✓', 'Adecuado'], warning: ['!', 'Vigilar'], serious: ['!', 'Corregir'], critical: ['×', 'Crítico'], info: ['i', 'Dato'] };
const est = (s, t) => `<span class="es ${s}"><i>${ESTADO[s][0]}</i>${esc(t || ESTADO[s][1])}</span>`;
