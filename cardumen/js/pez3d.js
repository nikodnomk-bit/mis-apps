/* Modelos 3D generados por código: cuerpo, aletas, órganos, nado y control orbital */
'use strict';
/* pf: [t, dorsal, ventral, semiancho] desde el hocico (0) hasta el pedúnculo (1). Largo de referencia 4 */
const MOD = {
  tilapia: { pf: [[0, .03, .03, .04], [.03, .15, .15, .13], [.09, .34, .29, .22], [.18, .6, .47, .31], [.32, .82, .62, .36], [.48, .8, .62, .33], [.64, .6, .5, .25], [.8, .36, .31, .15], [.92, .25, .23, .09], [1, .26, .24, .05]],
    col: ['#59604a', '#8f9480', '#e3dccb'], esc: 15, ojo: [.105, .34, .085], dor: [.24, .86, .42, 'esp'], anal: [.64, .86, .42], cau: 'trunca', pec: [.27, -.18, .95], pel: [.33, .62], ale: ['#6d6a58', '#a2564a'], int: 5, ciegos: 0, vej: 1, met: .16 },
  trucha: { pf: [[0, .03, .03, .04], [.03, .13, .13, .12], [.09, .25, .24, .2], [.18, .37, .37, .27], [.34, .47, .49, .31], [.5, .46, .48, .29], [.66, .37, .37, .22], [.82, .24, .23, .13], [.93, .19, .18, .08], [1, .2, .19, .045]],
    col: ['#4d5a42', '#aab0a4', '#f0efe8'], esc: 6, ojo: [.085, .3, .062], dor: [.44, .58, .36, 'bla'], anal: [.7, .8, .3], cau: 'horq', pec: [.235, -.5, .55], pel: [.53, .36], ale: ['#6c6d58', '#b98d72'], adi: .8, int: 1, ciegos: 1, vej: 1, met: .3 },
  cachama: { pf: [[0, .04, .04, .05], [.03, .2, .2, .16], [.09, .44, .42, .25], [.18, .73, .7, .32], [.34, .98, .96, .34], [.5, .95, .95, .31], [.66, .7, .72, .23], [.82, .37, .38, .13], [.93, .24, .24, .08], [1, .26, .26, .05]],
    col: ['#4b5254', '#a3a8a3', '#d8734a'], esc: 8, ojo: [.1, .2, .085], dor: [.46, .66, .48, 'bla'], anal: [.64, .88, .36], cau: 'horq', pec: [.25, -.62, .5], pel: [.46, .34], ale: ['#4a4a4a', '#b4533a'], adi: .84, int: 4, ciegos: 1, vej: 2, met: .28 },
  carpa: { pf: [[0, .04, .05, .06], [.03, .15, .16, .15], [.09, .31, .28, .24], [.18, .53, .42, .33], [.34, .74, .54, .39], [.5, .7, .53, .36], [.66, .5, .42, .27], [.82, .31, .28, .16], [.93, .24, .22, .1], [1, .25, .23, .055]],
    col: ['#5e4d26', '#b08a41', '#ecd9a4'], esc: 22, ojo: [.1, .3, .06], dor: [.34, .72, .36, 'bla'], anal: [.74, .84, .32], cau: 'horq', pec: [.245, -.6, .6], pel: [.42, .42], ale: ['#6f5c36', '#b5703c'], barb: 1, int: 5, ciegos: 0, vej: 2, est: 0, met: .26 },
  pargo: { pf: [[0, .03, .04, .05], [.03, .14, .16, .13], [.09, .34, .28, .22], [.18, .62, .42, .3], [.32, .76, .52, .33], [.48, .7, .51, .3], [.64, .52, .42, .23], [.8, .31, .28, .14], [.92, .22, .2, .085], [1, .23, .21, .05]],
    col: ['#a8463f', '#d98074', '#f4ddd2'], esc: 12, ojo: [.115, .42, .088], dor: [.25, .85, .38, 'esp'], anal: [.66, .82, .36], cau: 'luna', pec: [.265, -.25, .95], pel: [.31, .5], ale: ['#c0564c', '#d9a24c'], int: 2, ciegos: 1, vej: 1, met: .2 }
};
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), LP = 4, XT = t => LP / 2 - t * LP;
const uNado = { t: { value: 0 }, a: { value: .05 } };

function interp(pf, t, k) {                              // Hermite monótona simple
  let i = 0; while (i < pf.length - 2 && t > pf[i + 1][0]) i++;
  const p = j => pf[lim(j, 0, pf.length - 1)], a = p(i), b = p(i + 1), h = b[0] - a[0], u = lim((t - a[0]) / h, 0, 1);
  const pend = j => { const x = p(j - 1), y = p(j + 1); return y[0] === x[0] ? 0 : (y[k] - x[k]) / (y[0] - x[0]); };
  const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * pend(i) + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * h * pend(i + 1);
}
function unir(gs) {                                       // une geometrías (posición, normal, uv)
  const p = [], q = [], u = []; gs.forEach(g => { const h = g.index ? g.toNonIndexed() : g; p.push(...h.attributes.position.array); q.push(...h.attributes.normal.array); if (h.attributes.uv) u.push(...h.attributes.uv.array); else for (let i = 0; i < h.attributes.position.count; i++) u.push(0, 0); });
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); r.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return r;
}
const elip = (c, s, rz = 0, d = 28) => { const g = new THREE.SphereGeometry(1, d, Math.round(d * .7)); g.scale(s.x, s.y, s.z); g.rotateZ(rz); g.translate(c.x, c.y, c.z); g.computeVertexNormals(); return g; };
function tubo(pts, r, n = 60, rad = 10, fr) {              // fr(u) modula el radio
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, n, r, rad, false);
  if (fr) { const P = g.attributes.position; for (let i = 0; i <= n; i++) { const o = c.getPointAt(i / n), k = fr(i / n); for (let j = 0; j <= rad; j++) { const q = i * (rad + 1) + j; P.setXYZ(q, o.x + (P.getX(q) - o.x) * k, o.y + (P.getY(q) - o.y) * k, o.z + (P.getZ(q) - o.z) * k); } } g.computeVertexNormals(); }
  return g;
}
function malla(nu, nv, f, fu) {                               // superficie paramétrica
  const p = [], u = [], ix = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(i / nu, j / nv); p.push(q.x, q.y, q.z); u.push(fu ? fu(i / nu) : i / nu, j / nv); if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
const lienzo = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const textura = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapT = THREE.RepeatWrapping; return t; };
let sem = 7; const alea = () => (sem = (sem * 16807) % 2147483647) / 2147483647;

function nadar(m) {                                       // ondulación lateral en la tarjeta gráfica
  m.onBeforeCompile = s => {
    s.uniforms.uT = uNado.t; s.uniforms.uA = uNado.a;
    s.vertexShader = 'uniform float uT;uniform float uA;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat _s=clamp((2.1-position.x)/4.0,0.0,1.5);transformed.z+=uA*(0.12+_s*_s*2.2)*sin(uT+position.x*1.55);');
  }; m.customProgramCacheKey = () => 'nado'; return m;
}
const mat = (c, o = {}) => nadar(new THREE.MeshPhysicalMaterial({ color: c, roughness: .48, metalness: 0, clearcoat: .55, clearcoatRoughness: .35, ...o }));

/* Piel: color y relieve de escamas. y=0 vientre, y=H/2 dorso; se refleja al otro lado */
function pielPez(id, m) {
  const W = 1536, H = 1024, h2 = H / 2, [cd, cm, cv] = m.col; sem = 11;
  const doble = (g, f) => { f(); g.save(); g.translate(0, H); g.scale(1, -1); f(); g.restore(); };
  const manchas = []; for (let i = 0; i < 420; i++) manchas.push([alea(), alea(), alea()]);
  const colr = lienzo(W, H, g => doble(g, () => {
    const gr = g.createLinearGradient(0, 0, 0, h2); gr.addColorStop(0, cv); gr.addColorStop(.3, cv); gr.addColorStop(.52, cm); gr.addColorStop(.78, cd); gr.addColorStop(1, cd); g.fillStyle = gr; g.fillRect(0, 0, W, h2);
    if (id === 'tilapia') for (let i = 0; i < 8; i++) { const x = W * (.27 + i * .088), b = g.createLinearGradient(x - 30, 0, x + 30, 0); b.addColorStop(0, 'rgba(35,38,28,0)'); b.addColorStop(.5, 'rgba(35,38,28,.42)'); b.addColorStop(1, 'rgba(35,38,28,0)'); g.fillStyle = b; g.fillRect(x - 30, h2 * .34, 60, h2 * .66); }
    if (id === 'trucha') { const b = g.createLinearGradient(0, h2 * .4, 0, h2 * .68); b.addColorStop(0, 'rgba(205,92,104,0)'); b.addColorStop(.5, 'rgba(208,88,100,.72)'); b.addColorStop(1, 'rgba(205,92,104,0)'); g.fillStyle = b; g.fillRect(W * .08, h2 * .4, W * .92, h2 * .28); manchas.forEach(([a, b2, c]) => { const x = W * (.07 + a * .93), y = h2 * (.5 + b2 * .5); g.fillStyle = `rgba(18,22,16,${.55 + c * .35})`; g.beginPath(); g.ellipse(x, y, 2.5 + c * 4, 3 + c * 5, 0, 0, 7); g.fill(); }); }
    if (id === 'pargo') { for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(226,172,74,.4)'; g.lineWidth = 5; g.beginPath(); g.moveTo(W * .24, h2 * (.2 + i * .07)); g.quadraticCurveTo(W * .6, h2 * (.23 + i * .075), W, h2 * (.28 + i * .052)); g.stroke(); } const b = g.createRadialGradient(W * .62, h2 * .7, 4, W * .62, h2 * .7, 62); b.addColorStop(0, 'rgba(40,14,16,.85)'); b.addColorStop(.6, 'rgba(40,14,16,.55)'); b.addColorStop(1, 'rgba(40,14,16,0)'); g.fillStyle = b; g.fillRect(W * .55, h2 * .5, W * .14, h2 * .4); }
    if (id === 'cachama') { const b = g.createLinearGradient(0, 0, W * .5, 0); b.addColorStop(0, 'rgba(214,92,54,.75)'); b.addColorStop(1, 'rgba(214,92,54,0)'); g.fillStyle = b; g.fillRect(0, 0, W * .5, h2 * .4); }
    const e = m.esc; for (let y = 0, r = 0; y < h2; y += e * .8, r++) for (let x = W * .2 + (r % 2) * e * .6; x < W; x += e * 1.2) { const al = lim((x / W - .215) / .07, 0, 1); if (!al) continue; g.globalAlpha = al; g.strokeStyle = `rgba(20,20,12,${id === 'carpa' ? .34 : .2})`; g.lineWidth = Math.max(1, e * .09); g.beginPath(); g.arc(x, y, e * .66, -1.1, 1.1); g.stroke(); g.fillStyle = `rgba(255,255,245,${.03 + alea() * .07})`; g.beginPath(); g.arc(x - e * .1, y, e * .42, 0, 7); g.fill(); g.globalAlpha = 1; }
    { const q = (t, v) => [t * W, (Math.asin(v) / Math.PI + .5) * h2], K = [q(.17, .62), q(.222, .5), q(.25, .22), q(.256, -.14), q(.234, -.5), q(.18, -.78)], tr = dx => { g.beginPath(); g.moveTo(K[0][0] + dx, K[0][1]); for (let i = 1; i < K.length - 1; i++) g.quadraticCurveTo(K[i][0] + dx, K[i][1], (K[i][0] + K[i + 1][0]) / 2 + dx, (K[i][1] + K[i + 1][1]) / 2); g.lineTo(K[5][0] + dx, K[5][1]); }; for (let i = 9; i > 0; i--) { g.strokeStyle = 'rgba(22,18,12,.06)'; g.lineWidth = i * 3.4; tr(i * 1.5 + 2); g.stroke(); } g.strokeStyle = 'rgba(24,19,13,.5)'; g.lineWidth = 3; tr(1); g.stroke(); g.strokeStyle = 'rgba(255,250,230,.16)'; g.lineWidth = 8; tr(-9); g.stroke(); }
    const ca = g.createLinearGradient(W * .02, 0, W * .25, 0); ca.addColorStop(0, 'rgba(50,44,32,.4)'); ca.addColorStop(1, 'rgba(50,44,32,0)'); g.fillStyle = ca; g.fillRect(0, h2 * .3, W * .25, h2 * .7);
    g.strokeStyle = 'rgba(25,25,18,.45)'; g.lineWidth = 2.5; g.setLineDash([7, 5]); g.beginPath(); g.moveTo(W * .255, h2 * .64); g.quadraticCurveTo(W * .5, h2 * .64, W, h2 * .53); g.stroke(); g.setLineDash([]);
    for (let i = 0; i < 2200; i++) { g.fillStyle = `rgba(${alea() > .5 ? '255,255,240' : '20,22,14'},${alea() * .09})`; g.fillRect(alea() * W, alea() * h2, 2, 2); }
  }));
  const rel = lienzo(W, H, g => { g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); doble(g, () => { const e = m.esc; for (let y = 0, r = 0; y < h2; y += e * .8, r++) for (let x = W * .2 + (r % 2) * e * .6; x < W; x += e * 1.2) { g.globalAlpha = lim((x / W - .215) / .07, 0, 1); const b = g.createRadialGradient(x - e * .3, y, 1, x, y, e * .72); b.addColorStop(0, 'rgba(150,150,150,.9)'); b.addColorStop(.8, 'rgba(190,190,190,.8)'); b.addColorStop(1, 'rgba(70,70,70,0)'); g.fillStyle = b; g.beginPath(); g.arc(x, y, e * .7, 0, 7); g.fill(); } }); });
  return [textura(colr), textura(rel, false)];
}
const texAleta = (c1, c2, rayos, id) => textura(lienzo(512, 256, (g, W, H) => {   // u: base, v: longitud del radio
  const gr = g.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, c1); gr.addColorStop(.65, c2); gr.addColorStop(1, c2); g.globalAlpha = .78; g.fillStyle = gr; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  if (id === 'tilapia') for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(30,26,20,.3)'; g.fillRect(0, 18 + i * 40, W, 12); } if (id === 'trucha') for (let i = 0; i < 70; i++) { g.fillStyle = 'rgba(20,22,16,.7)'; g.beginPath(); g.arc(alea() * W, alea() * H, 4, 0, 7); g.fill(); }
  for (let i = 0; i <= rayos; i++) { const x = i / rayos * W; g.strokeStyle = 'rgba(25,22,14,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, H); g.lineTo(x, H * .35); g.stroke(); g.lineWidth = 1.6; [-1, 1].forEach(s => { g.beginPath(); g.moveTo(x, H * .5); g.lineTo(x + s * W / rayos * .26, 0); g.stroke(); }); g.strokeStyle = 'rgba(255,250,225,.22)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + 2.5, H); g.lineTo(x + 2.5, H * .3); g.stroke(); }
}));
const texOrg = (() => { let t; return () => t || (t = textura(lienzo(256, 256, g => { sem = 5; g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { const r = 3 + alea() * 11, x = alea() * 256, y = alea() * 256, b = g.createRadialGradient(x, y, 0, x, y, r), k = alea() > .5 ? 175 : 85; b.addColorStop(0, `rgba(${k},${k},${k},.35)`); b.addColorStop(1, `rgba(${k},${k},${k},0)`); g.fillStyle = b; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }), false)); })();
const mOrg = (c, o = {}) => mat(c, { bumpMap: texOrg(), bumpScale: .9, roughness: .38, clearcoat: .8, ...o });

/* Registro: cada pieza lleva clave de órgano (ver fisiologia.js) y punto de enfoque */
function Pieza(g, k, geo, m, c, o = {}) { const x = new THREE.Mesh(geo, m); x.userData = { k, c, ...o }; x.renderOrder = o.ext ? 5 : 1; g.add(x); return x; }

function hacerPez(id) {
  const m = MOD[id], g = new THREE.Group(), ro = { tilapia: .56, trucha: .52, cachama: .5, carpa: .5, pargo: .54 }[id], R = (t, k) => t >= .09 ? interp(m.pf, t, k) : interp(m.pf, .09, k) * Math.pow(Math.max(t, 0) / .09, ro), tu = u => Math.pow(u, 1.6);
  const op = t => 1 + .05 * Math.exp(-(((t - .215) / .045) ** 2));
  const S = (t, a) => { const s = Math.sin(a), c = Math.cos(a), w = R(t, 3) * op(t); return V3(XT(t), s * (s > 0 ? R(t, 1) : R(t, 2)), Math.sign(c) * Math.abs(c) ** .92 * w * (s < 0 ? 1 + .1 * s * s : 1 - .12 * s * s)); };
  const Sv = (t, v, l) => S(t, l > 0 ? Math.asin(v) : Math.PI - Math.asin(v));          // por altura relativa y lado
  const P = (t, v, z = 0) => V3(XT(t), v * (v > 0 ? R(t, 1) : R(t, 2)), z * R(t, 3));
  /* --- exterior --- */
  const [tc, tb] = pielPez(id, m), mp = mat('#ffffff', { map: tc, bumpMap: tb, bumpScale: 1.6, roughness: .36, metalness: m.met, clearcoat: .9, clearcoatRoughness: .22, iridescence: .35, iridescenceIOR: 1.3 });
  Pieza(g, 'piel', malla(210, 88, (u, v) => S(tu(u), -Math.PI / 2 + v * 2 * Math.PI), tu), mp, S(.45, .5), { ext: 1 });
  const labio = (r, dy, c) => Pieza(g, 'boca', tubo([[.062, -.3, 1], [.042, -.25, 1], [.024, -.2, 1], [.01, -.14, 1], [.0025, -.06, 1], [.0025, -.06, -1], [.01, -.14, -1], [.024, -.2, -1], [.042, -.25, -1], [.062, -.3, -1]].map(([t, v, l]) => { const p = Sv(t, v, l); return V3(p.x, p.y + dy, p.z * 1.0); }), r, 60, 8, u => .35 + .65 * Math.sin(Math.PI * u) ** .5), mat(c, { roughness: .55 }), V3(XT(0), 0, 0), { ext: 1 });
  labio(.019, .014, m.col[1]); labio(.02, -.021, m.col[1]); labio(.0115, -.003, '#1c1311');
  for (const l of [1, -1]) {
    const [te, ve, re] = m.ojo, o = Sv(te, ve, l); o.z -= l * re * .42;
    const iris = { tilapia: '#b9953c', trucha: '#c8b06a', cachama: '#a9a89a', carpa: '#c98f2e', pargo: '#d98a3c' }[id];
    Pieza(g, 'ojo', elip(o, V3(re, re, re * .9)), mat('#24221c', { roughness: .3 }), o, { ext: 1 }); Pieza(g, 'ojo', elip(V3(o.x, o.y, o.z + l * re * .24), V3(re * .84, re * .84, re * .74)), mat(iris, { metalness: .5, roughness: .25 }), o, { ext: 1 }); Pieza(g, 'ojo', elip(V3(o.x + re * .05, o.y, o.z + l * re * .52), V3(re * .5, re * .5, re * .5)), mat('#040404', { roughness: .04, clearcoat: 1, clearcoatRoughness: .02 }), o, { ext: 1 });
    Pieza(g, 'operculo', tubo(new THREE.CatmullRomCurve3([[.17, .62], [.222, .5], [.25, .22], [.254, -.14], [.232, -.5], [.18, -.78]].map(([t, v]) => V3(t, v, 0))).getPoints(26).map(q => Sv(q.x, q.y, l)), .0075, 70, 6, u => .3 + Math.sin(Math.PI * u)), mat(m.col[0], { roughness: .7 }), Sv(.22, -.05, l), { ext: 1 });
    Pieza(g, 'olfato', elip(Sv(.048, .42, l), V3(.014, .012, .012), 0, 12), mat('#14100e'), Sv(.048, .42, l), { ext: 1 });
    if (m.barb) Pieza(g, 'olfato', tubo([Sv(.07, -.45, l), V3(XT(.06), -.2, l * .18), V3(XT(.075), -.31, l * .2)], .013, 20, 6, u => 1 - u * .7), mat(m.col[1]), Sv(.07, -.4, l), { ext: 1 });
  }
  /* --- aletas --- */
  const mf = (r, o = {}) => mat('#ffffff', { map: texAleta(m.ale[0], m.ale[1], r, id), side: THREE.DoubleSide, transparent: true, opacity: .93, roughness: .5, clearcoat: .35, ...o });
  const F = (geo, r, c) => Pieza(g, 'aletas', geo, mf(r), c, { ext: 1, aleta: 1 });
  { const [a, b, h, tipo] = m.dor, esp = tipo === 'esp', f = u => esp ? (u < .62 ? .72 + .28 * Math.sin(Math.min(1, u * 3.4) * 1.57) - .16 * Math.abs(Math.sin(u * 13 * Math.PI)) : .84 + .5 * Math.sin((u - .62) / .38 * Math.PI) ** 1.2) * (u < .05 ? .45 + u * 11 : 1) * (u > .97 ? .72 : 1) : Math.max(.22, (1 - .72 * u) * Math.min(1, .5 + u * 7));
    F(malla(120, 8, (u, v) => { const t = a + (b - a) * u, y = R(t, 1) * .97; return V3(XT(t) - v * h * f(u) * (esp ? .42 + u * .55 : .62), y + v * h * f(u), Math.sin(u * 26) * .006 * v); }), esp ? 26 : 13, V3(XT((a + b) / 2) - .1, R((a + b) / 2, 1) + h * .5, 0)); }
  { const [a, b, h] = m.anal; F(malla(50, 8, (u, v) => { const t = a + (b - a) * u, f = Math.max(.25, (1 - .65 * u) * Math.min(1, .5 + u * 7)); return V3(XT(t) - v * h * .66, -R(t, 2) * .97 - v * h * f, 0); }), 12, V3(XT((a + b) / 2) - .1, -R((a + b) / 2, 2) - h * .4, 0)); }
  { const h = R(1, 1), lg = { trunca: s => .62 + .05 * (1 - s * s), horq: s => .5 + .42 * Math.abs(s) ** 1.3, luna: s => .48 + .38 * Math.abs(s) ** 1.8 }[m.cau], ap = id === 'trucha' ? .5 : id === 'tilapia' ? .5 : .68; F(malla(60, 10, (u, v) => { const s = u * 2 - 1, L = lg(s) * (id === 'cachama' ? 1.2 : 1); return V3(XT(.965) - v * (L + .04), s * (h * .95 + v * ap * L * 1.02), Math.cos(s * 3) * .01 * v); }), 20, V3(XT(1.1), 0, 0)); }
  for (const l of [1, -1]) {
    const [tp, vp, lp] = m.pec, b = Sv(tp, vp, l); F(malla(22, 8, (u, v) => { const a = -.15 - u * .95, L = v * lp * .62 * (1 - .5 * u) * (u < .08 ? .86 : 1); return V3(b.x - Math.cos(a) * L * .95 - u * .02, b.y + Math.sin(a) * L * .8 - u * .13, b.z + l * (.012 + L * .34)); }), 12, b);
    const [tv, lv] = m.pel, q = Sv(tv, -.9, l); F(malla(18, 8, (u, v) => { const a = 1.02 - u * .72, L = v * lv * (1 - .38 * u) * (u < .07 ? .88 : 1); return V3(q.x - u * .1 - Math.cos(a) * L, q.y + .03 - Math.sin(a) * L, q.z + l * (v * .09 - .01)); }), 7, q);
  }
  if (m.adi) F(malla(10, 6, (u, v) => V3(XT(m.adi + u * .022) - v * .15, R(m.adi, 1) * .97 + v * .13 * (1 - u * .4), 0)), 2, V3(XT(m.adi) - .1, R(m.adi, 1) + .1, 0));
  /* --- músculo --- */
  const tm = textura(lienzo(1024, 256, (c, W, H) => { c.fillStyle = id === 'trucha' ? '#e88d6c' : id === 'pargo' ? '#e8b3a6' : '#d99a8f'; c.fillRect(0, 0, W, H); for (let x = -80; x < W + 80; x += 22) { c.strokeStyle = 'rgba(255,240,230,.72)'; c.lineWidth = 3; c.beginPath(); for (let y = 0; y <= H; y += 4) { const f = y / H, z = Math.abs((f * 8) % 2 - 1) * 24; y ? c.lineTo(x + z, y) : c.moveTo(x + z, y); } c.stroke(); } }));
  Pieza(g, 'musculo', malla(110, 60, (u, v) => { const t = .235 + u * .745, a = Math.PI * (-.5 + 2 * v), s = S(t, a), k = .93; if (t < .62 && Math.sin(a) < -.1) return V3(s.x, s.y * k, s.z * .95); return V3(s.x, s.y * k, s.z * .92); }), mat('#ffffff', { map: tm, roughness: .5, side: THREE.DoubleSide }), P(.72, .45, .6), { capa: 'musculo' });
  /* --- esqueleto --- */
  { const G = [], ye = t => .2 * R(t, 1) * (1 - t * .75); const nV = 33; for (let i = 0; i < nV; i++) { const t = .205 + i / (nV - 1) * .785, r = .042 * (1 - .45 * t), x = XT(t), y = ye(t); const c = new THREE.CylinderGeometry(r, r, .036, 10, 1); c.rotateZ(Math.PI / 2); c.translate(x, y, 0); const d = new THREE.CylinderGeometry(r * .62, r * .62, .092, 8, 1); d.rotateZ(Math.PI / 2); d.translate(x, y, 0); G.push(c, d); const hT = R(t, 1) * .8; if (hT - y > .06) G.push(tubo([V3(x, y, 0), V3(x - .07, (y + hT) / 2, 0), V3(x - .16, hT, 0)], .0095, 6, 5, u => 1.3 - u)); if (t > .56 && t < .97) G.push(tubo([V3(x, y, 0), V3(x - .07, y * .4 - R(t, 2) * .4, 0), V3(x - .15, -R(t, 2) * .8, 0)], .0095, 6, 5, u => 1.3 - u)); if (t > .23 && t < .55) for (const l of [1, -1]) G.push(tubo([V3(x, y - .02, l * .03), V3(x - .07, y * .5, l * R(t, 3) * .74), V3(x - .15, -R(t, 2) * .42, l * R(t, 3) * .78), V3(x - .2, -R(t, 2) * .74, l * R(t, 3) * .42)], .0085, 12, 5, u => 1.25 - u * .8)); }
    const [a, b] = m.dor; for (let i = 0; i < 14; i++) { const t = a + (b - a) * i / 13; G.push(tubo([V3(XT(t) + .03, R(t, 1) * .64, 0), V3(XT(t), R(t, 1) * .95, 0)], .009, 3, 5)); }
    for (let i = -4; i <= 4; i++) G.push(tubo([V3(XT(.975), ye(1) * (1 - Math.abs(i) / 5), 0), V3(XT(1.03), i * R(1, 1) * .22, 0)], .0115, 4, 5));
    Pieza(g, 'columna', unir(G), mat('#efe6cf', { roughness: .6, clearcoat: .2 }), P(.6, .12));
    const K = [elip(P(.135, .5), V3(.24, .075, .085), -.28 - (id === 'trucha' ? -.15 : 0)), elip(P(.07, .25), V3(.13, .045, .06), -.4)]; for (const l of [1, -1]) { K.push(tubo([V3(XT(.008), -.012, 0), P(.04, -.1, l * .72), P(.085, -.2, l * .78), P(.12, -.12, l * .76)], .023, 24, 7), tubo([V3(XT(.012), -.055, 0), P(.045, -.32, l * .66), P(.1, -.4, l * .74), P(.14, -.2, l * .74)], .025, 24, 7), elip(P(.07, .08, l * .5), V3(.13, R(.07, 1) * .2, .018), -.12), elip(P(.145, -.12, l * .7), V3(.06, R(.14, 2) * .34, .014), .25), elip(P(.195, .02, l * .8), V3(.07, R(.2, 1) * .42, .009), -.1), tubo([P(.15, .55, l * .55), P(.165, 0, l * .78), P(.18, -.6, l * .6), P(.2, -.86, l * .2)], .02, 24, 7)); const e = m.ojo, o = Sv(e[0], e[1], l), tr = new THREE.TorusGeometry(e[2] * 1.12, .013, 8, 30); tr.translate(o.x, o.y, o.z * .84); K.push(tr); }
    Pieza(g, 'craneo', unir(K), mat('#f3ead4', { roughness: .6, clearcoat: .2 }), P(.11, .5)); }
  /* --- sistema nervioso --- */
  { const y = t => .2 * R(t, 1) * (1 - t * .75) + .055, b = P(.135, .46); const G = [elip(V3(b.x + .115, b.y, .02), V3(.045, .026, .02)), elip(V3(b.x + .115, b.y, -.02), V3(.045, .026, .02)), elip(V3(b.x + .03, b.y + .018, .036), V3(.055, .042, .04)), elip(V3(b.x + .03, b.y + .018, -.036), V3(.055, .042, .04)), elip(V3(b.x - .055, b.y + .022, 0), V3(.045, .045, .045)), elip(V3(b.x - .12, b.y - .01, 0), V3(.07, .026, .03))]; for (const l of [1, -1]) { const o = Sv(m.ojo[0], m.ojo[1], l); G.push(tubo([V3(b.x + .03, b.y, l * .03), V3(o.x - .01, o.y, o.z * .7)], .012, 10, 6)); G.push(tubo([V3(b.x + .15, b.y, l * .02), P(.05, .4, l * .5)], .007, 8, 5)); }
    Pieza(g, 'cerebro', unir(G), mOrg('#f0c7b4'), b); Pieza(g, 'medula', tubo([V3(b.x - .16, b.y - .02, 0), ...[.22, .4, .6, .8, .97].map(t => V3(XT(t), y(t), 0))], .0125, 70, 7, u => 1.2 - u * .6), mat('#f6d98a'), V3(XT(.5), y(.5), 0)); }
  for (const l of [1, -1]) { const L = []; for (let i = 0; i <= 18; i++) { const t = .262 + i / 18 * .735; const p = Sv(t, .3 - .24 * i / 18, l); p.z += l * .006; L.push(p); } Pieza(g, 'lateral', tubo(L, .0085, 90, 6), mat('#8fd3ff', { emissive: '#2a7db0', emissiveIntensity: .5 }), L[9], { linea: 1 }); Pieza(g, 'oido', elip(P(.175, .38, l * .3), V3(.034, .024, .012)), mat('#ffffff', { roughness: .3 }), P(.175, .38, l * .3)); }
  /* --- branquias --- */
  for (const l of [1, -1]) { const A = [], Fi = []; for (let k = 0; k < 4; k++) { const t = .172 + k * .0165, z = l * (.72 - k * .13), pts = [[.42, .3], [.1, .85], [-.3, 1], [-.62, .7], [-.78, .25]].map(([v, q]) => P(t + (q - .5) * .015, v, z * q)); A.push(tubo(pts, .0115, 26, 6)); const c = new THREE.CatmullRomCurve3(pts); for (let i = 2; i < 46; i++) { const o = c.getPointAt(i / 48), e = V3(o.x - .075 * Math.sin(i / 48 * Math.PI) - .018, o.y - .012, o.z + l * .012); Fi.push(tubo([o, e], .0062, 2, 4)); } } Pieza(g, 'branquias', unir(Fi), mOrg('#c4202c', { emissive: '#5a0509', emissiveIntensity: .35 }), P(.195, -.1, l * .8)); Pieza(g, 'branquias', unir(A), mat('#f0c9bd'), P(.195, -.1, l * .8)); }
  /* --- circulatorio --- */
  const co = P(.232, -.66); Pieza(g, 'corazon', unir([elip(co, V3(.075, .062, .06), .5), elip(V3(co.x - .055, co.y + .062, 0), V3(.06, .045, .062)), elip(V3(co.x + .072, co.y + .03, 0), V3(.04, .028, .028), .5)]), mOrg('#a3131f', { emissive: '#45040a', emissiveIntensity: .4 }), co, { late: 1 });
  { const ya = t => .2 * R(t, 1) * (1 - t * .75) - .058; Pieza(g, 'vasos', unir([tubo([P(.18, .3), ...[.24, .4, .6, .8, .98].map(t => V3(XT(t), ya(t), .012))], .0145, 70, 7, u => 1.2 - u * .7), tubo([V3(co.x + .1, co.y + .05, 0), P(.185, -.62), P(.16, -.5)], .0165, 14, 7), ...[1, -1].flatMap(l => [0, 1, 2, 3].map(k => tubo([P(.175 + k * .012, .34, 0), P(.18 + k * .0165, .4, l * .28)], .0065, 6, 5)))]), mat('#d8232f'), V3(XT(.45), ya(.45), 0)); Pieza(g, 'vasos', unir([tubo([V3(co.x - .07, co.y + .07, .02), P(.265, .1, .12), ...[.32, .5, .7, .95].map(t => V3(XT(t), ya(t) - .034, -.018))], .0155, 60, 7, u => 1.15 - u * .6), tubo([V3(co.x - .07, co.y + .06, 0), P(.3, -.45, .1), P(.42, -.4, .1)], .012, 16, 6)]), mat('#3554b8'), V3(XT(.45), ya(.45), 0)); }
  /* --- digestivo --- */
  const tieneE = m.est !== 0; Pieza(g, 'higado', unir([elip(P(.305, -.42, .22), V3(.2, R(.3, 2) * .27, .1), .22), elip(P(.3, -.36, -.28), V3(.16, R(.3, 2) * .24, .085), .12), elip(P(.36, -.55, .05), V3(.14, R(.36, 2) * .15, .12), .2)]), mOrg('#7c2f22'), P(.305, -.42, .5));
  Pieza(g, 'vesicula', elip(P(.355, -.3, .42), V3(.042, .03, .03)), mOrg('#3f8f3a', { transmission: 0 }), P(.355, -.3, .42));
  Pieza(g, 'esofago', tubo([P(.03, -.06), P(.12, -.05), P(.22, -.03), P(.3, 0, -.05)], .036, 30, 10), mOrg('#e3a090'), P(.22, -.03));
  if (tieneE) Pieza(g, 'estomago', tubo([P(.29, 0, -.05), P(.36, -.02, -.22), P(.44, -.12, -.25), P(.465, -.3, -.12), P(.42, -.42, .05), P(.375, -.36, .2)], .07, 50, 14, u => .62 + .75 * Math.sin(Math.PI * Math.min(1, u * 1.12)) ** .9 * (u > .9 ? .6 : 1)), mOrg('#d98877'), P(.45, -.15, -.25));
  { const ini = tieneE ? P(.375, -.36, .2) : P(.3, 0, -.05), pts = [ini], vs = m.int * 8; for (let i = 0; i <= vs; i++) { const f = i / Math.max(1, vs), a = i * Math.PI / 4; pts.push(P(.37 + .15 * f + .04 * Math.cos(a) * (m.int > 1 ? 1 : .2), -.5 + (m.int > 1 ? .2 * Math.sin(a) : .04 * Math.sin(a)), .1 + .4 * (m.int > 1 ? Math.sin(a * .5 + f) : .2))); } pts.push(P(.57, -.55, .05), P(.62, -.72), P(m.anal[0] - .015, -.95)); Pieza(g, 'intestino', tubo(pts, m.int > 1 ? .028 : .04, 60 + vs * 8, 9), mOrg('#e6ac8e'), P(.47, -.55, .5)); }
  if (m.ciegos) { const G = []; for (let i = 0; i < (id === 'trucha' ? 26 : 12); i++) { const a = i * 2.4, b = P(.385 + (i % 6) * .007, -.36, .22); G.push(tubo([b, V3(b.x + Math.cos(a) * .05, b.y + Math.sin(a) * .06 - .02, b.z + .03), V3(b.x + Math.cos(a) * .1 - .04, b.y + Math.sin(a) * .1 - .05, b.z + .04)], .0125, 8, 6)); } Pieza(g, 'ciegos', unir(G), mOrg('#f0c08a'), P(.395, -.4, .55)); }
  { const G = []; sem = 3; for (let i = 0; i < 34; i++) G.push(elip(P(.34 + alea() * .16, -.22 - alea() * .3, -.1 + alea() * .55), V3(.016 + alea() * .012, .012, .012), 0, 8)); Pieza(g, 'pancreas', unir(G), mOrg('#f3d59b'), P(.43, -.25, .4)); }
  /* --- flotación, excreción, defensa, reproducción --- */
  const mv = mat('#eef6fa', { transparent: true, opacity: .62, roughness: .12, clearcoat: 1, side: THREE.DoubleSide }); if (m.vej === 2) Pieza(g, 'vejiga', unir([elip(P(.345, .06), V3(.2, R(.35, 1) * .15, .13)), elip(P(.48, .04), V3(.27, R(.5, 1) * .125, .1), -.06)]), mv, P(.43, .06)); else Pieza(g, 'vejiga', elip(P(.44, .06), V3(.46, R(.44, 1) * (id === 'trucha' ? .15 : .145), .13), -.03), mv, P(.44, .06));
  if (m.vej === 2) Pieza(g, 'weber', unir([1, -1].flatMap(l => [0, 1, 2].map(i => elip(P(.225 + i * .018, .26, l * .16), V3(.026, .016, .01), .3, 10)))), mat('#fff3cf'), P(.245, .28, .2));
  { const y = t => .2 * R(t, 1) * (1 - t * .75) - .095, ts = [.215, .27, .4, .52, .63]; Pieza(g, 'rinon', unir([elip(V3(XT(.225), y(.225), .05), V3(.08, .042, .045)), elip(V3(XT(.225), y(.225), -.05), V3(.08, .042, .045)), tubo(ts.map(t => V3(XT(t), y(t), 0)), .04, 40, 10, u => 1.1 - u * .55)]), mOrg('#5d1119'), V3(XT(.3), y(.3), .03)); Pieza(g, 'vurinaria', unir([elip(P(.63, -.36), V3(.052, .036, .03), .8), tubo([V3(XT(.63), y(.63), 0), P(.64, -.15), P(.635, -.3)], .0095, 12, 6)]), mOrg('#f2dc83'), P(.63, -.36)); }
  Pieza(g, 'bazo', elip(P(.47, -.3, .42), V3(.085, .032, .026), .5), mOrg('#4a0c1c'), P(.47, -.3, .5));
  { const G = []; sem = 9; for (const l of [1, -1]) { for (let i = 0; i < 130; i++) { const u = alea(), a = alea() * 6.28, r = Math.sqrt(alea()) * Math.sin(Math.PI * (.12 + u * .8)); G.push(elip(P(.4 + u * .2, -.13 - .1 * Math.sin(a) * r, l * (.3 + .2 * Math.cos(a) * r)), V3(.021, .021, .021), 0, 7)); } } Pieza(g, 'gonada', unir(G), mOrg('#f09a3e', { roughness: .25 }), P(.52, -.14, .42)); }
  return g;
}

/* ---------- Camarón peneido ---------- */
function hacerCamaron() {
  const g = new THREE.Group(), E = [[2, .18], [1.2, .2], [.35, .16], [-.4, .12], [-1.05, -.06], [-1.55, -.36], [-1.85, -.72]].map(p => V3(p[0], p[1], 0)), cu = new THREE.CatmullRomCurve3(E);
  const pf = [[0, .05, .05, .05], [.05, .14, .15, .13], [.14, .24, .29, .22], [.26, .3, .36, .26], [.36, .3, .33, .25], [.5, .27, .29, .22], [.65, .24, .25, .19], [.8, .19, .19, .15], [.92, .13, .13, .1], [1, .07, .07, .06]], R = (t, k) => interp(pf, t, k);
  const S = (t, v, z) => { const o = cu.getPointAt(lim(t, 0, 1)), d = cu.getTangentAt(lim(t, 0, 1)), y = v * (v > 0 ? R(t, 1) : R(t, 2)); return V3(o.x + d.y * y, o.y - d.x * y, z * R(t, 3)); }, A = (t, a, k = 1) => S(t, Math.sin(a) * k, Math.cos(a) * k);
  const tx = textura(lienzo(1024, 512, (c, W, H) => { sem = 21; const b = c.createLinearGradient(0, 0, 0, H); ['#d9c9b2', '#b9aa93', '#8f8a78', '#b9aa93', '#d9c9b2'].forEach((x, i) => b.addColorStop(i / 4, x)); c.fillStyle = b; c.fillRect(0, 0, W, H); for (let i = 0; i < 5200; i++) { c.fillStyle = `rgba(${alea() > .4 ? '70,52,48' : '60,84,96'},${alea() * .42})`; c.beginPath(); c.arc(alea() * W, alea() * H, .6 + alea() * 1.8, 0, 7); c.fill(); } for (let i = 1; i < 6; i++) { const x = W * (.36 + i * .098); c.fillStyle = 'rgba(80,42,34,.35)'; c.fillRect(x - 7, 0, 9, H); } })), seg = t => t < .37 ? 1 + .03 * THREE.MathUtils.smoothstep(t, .2, .36) : 1 + .065 * (((t - .37) / .098) % 1);
  const mc = (c = '#ffffff', o = {}) => mat(c, { roughness: .25, clearcoat: 1, clearcoatRoughness: .12, ...o }), ap = '#cfa88f';
  Pieza(g, 'caparazon', malla(220, 64, (u, v) => A(u, -Math.PI / 2 + v * 2 * Math.PI, seg(u))), mc('#ffffff', { map: tx }), S(.2, .8, .5), { ext: 1 });
  { const G = [tubo([S(.2, 1.02, 0), V3(1.75, .42, 0), V3(2.5, .52, 0)], .035, 40, 8, u => 1.1 - u * .95)]; for (let i = 0; i < 8; i++) { const x = 1.35 + i * .13, q = new THREE.ConeGeometry(.018, .085, 6); q.rotateZ(-.55); q.translate(x, .455 - Math.max(0, 1.6 - x) * .12 + i * .011, 0); G.push(q); } Pieza(g, 'rostro', unir(G), mc(ap), V3(2, .46, 0), { ext: 1 }); }
  for (const l of [1, -1]) {
    const o = V3(1.93, .3, l * .2); Pieza(g, 'ojoc', unir([tubo([V3(1.8, .25, l * .08), o], .025, 8, 7), elip(o, V3(.062, .062, .055))]), mc('#120e0e', { roughness: .1 }), o, { ext: 1 });
    Pieza(g, 'antenas', unir([tubo([V3(1.85, .08, l * .13), V3(2.4, .12, l * .3), V3(2.3, .55, l * .75), V3(.9, .8, l * 1.1), V3(-1.2, .55, l * 1.2)], .0125, 110, 6, u => 1.5 - u * 1.3), tubo([V3(1.92, .2, l * .06), V3(2.35, .28, l * .13), V3(2.75, .4, l * .22)], .012, 24, 6, u => 1.4 - u), tubo([V3(1.92, .18, l * .06), V3(2.35, .2, l * .16), V3(2.7, .2, l * .28)], .011, 24, 6, u => 1.4 - u)]), mc('#b86c58'), V3(2.35, .25, l * .3), { ext: 1 }); Pieza(g, 'antenas', elip(V3(2.02, .06, l * .17), V3(.24, .012, .08)), mc(ap), V3(2.1, .06, l * .17), { ext: 1 });
    const pe = []; for (let i = 0; i < 5; i++) { const b = S(.15 + i * .045, -.85, l * .45); pe.push(tubo([b, V3(b.x + .1 - i * .03, b.y - .25, b.z + l * .17), V3(b.x + .2 - i * .1, b.y - .46, b.z + l * .16), V3(b.x + .27 - i * .15, b.y - .68, b.z + l * .06)], .021, 24, 6, u => 1.3 - u * .95)); if (i < 3) pe.push(tubo([V3(b.x + .2 - i * .1, b.y - .46, b.z + l * .16), V3(b.x + .31 - i * .13, b.y - .63, b.z + l * .11)], .013, 8, 5, u => 1.1 - u * .8)); } Pieza(g, 'pereiopodos', unir(pe), mc(ap), S(.24, -1.7, l * .7), { ext: 1 });
    const pl = []; for (let i = 0; i < 5; i++) { const b = S(.42 + i * .095, -.9, l * .42); pl.push(tubo([b, V3(b.x + .02, b.y - .17, b.z + l * .035)], .032, 8, 7), elip(V3(b.x - .05, b.y - .32, b.z + l * .04), V3(.055, .18, .016), -.35)); } Pieza(g, 'pleopodos', unir(pl), mc('#d08c74'), S(.6, -1.9, l * .6), { ext: 1 });
    Pieza(g, 'urópodos', unir([[.17, .42], [.32, .36]].map(([z, L]) => { const b = S(1, 0, 0), q = elip(V3(0, 0, 0), V3(L * .55, .017, .09)); q.rotateY(l * z * 1.5); q.rotateZ(.85); q.translate(b.x - .2, b.y - .22, l * z * .75); return q; })), mc('#c4745c'), V3(-2.1, -1, l * .25), { ext: 1 });
  }
  { const b = S(1, 0, 0), q = new THREE.ConeGeometry(.075, .5, 10); q.scale(1, 1, .8); q.rotateZ(2.35); q.translate(b.x - .16, b.y - .16, 0); Pieza(g, 'urópodos', q, mc('#b8674f'), V3(b.x - .2, b.y - .2, 0), { ext: 1 }); }
  const hp = S(.235, .02, 0); { const G = []; sem = 4; for (let i = 0; i < 150; i++) { const a = alea() * 6.28, b = Math.acos(2 * alea() - 1), r = .86 + alea() * .14; G.push(elip(V3(hp.x + .25 * r * Math.cos(b), hp.y + .15 * r * Math.sin(b) * Math.cos(a), .15 * r * Math.sin(b) * Math.sin(a)), V3(.04, .025, .025), 0, 7)); } Pieza(g, 'hepato', unir([...G, elip(hp, V3(.24, .14, .14))]), mOrg('#8a5a24'), V3(hp.x, hp.y, .14)); }
  Pieza(g, 'estomagoc', elip(S(.12, .1, 0), V3(.17, .1, .1), -.2), mOrg('#cf9a72'), S(.12, .1, .4)); Pieza(g, 'esofagoc', tubo([S(.1, -.95, 0), S(.105, -.4, 0), S(.115, 0, 0)], .03, 12, 8), mOrg('#dba88a'), S(.105, -.5, 0));
  Pieza(g, 'intestinoc', tubo([S(.16, .15, 0), S(.26, .62, 0), ...[.38, .5, .62, .74, .86, .96].map(t => S(t, .68, 0))], .028, 90, 8), mOrg('#5b4a24'), S(.6, .68, 0)); const c = S(.315, .62, 0); Pieza(g, 'corazonc', elip(c, V3(.085, .055, .075)), mOrg('#e7b9a6', { emissive: '#5e2317', emissiveIntensity: .25 }), c, { late: 1 });
  Pieza(g, 'arterias', unir([tubo([c, ...[.42, .55, .7, .85, .97].map(t => S(t, .84, .06))], .0125, 60, 6), tubo([c, S(.2, .8, 0), S(.08, .6, 0)], .0115, 20, 6), tubo([c, S(.32, -.3, 0), S(.33, -.8, 0), S(.5, -.86, 0), S(.75, -.86, 0)], .0115, 40, 6)]), mat('#5aa6cf'), S(.5, .84, .06));
  for (const l of [1, -1]) { const G = []; for (let i = 0; i < 9; i++) { const b = S(.165 + i * .0225, -.72, l * .6); G.push(tubo([b, V3(b.x - .02, b.y + .17, b.z + l * .03), V3(b.x - .06, b.y + .33, b.z)], .008, 12, 5)); for (let k = 0; k < 17; k++) { const f = k / 16; G.push(elip(V3(b.x - f * f * .06, b.y + f * .33, b.z + l * .03 * Math.sin(f * 3.1)), V3(.037 * (1 - f * .6), .0075, .032 * (1 - f * .5)), .35, 8)); } } Pieza(g, 'branquiasc', unir(G), mOrg('#e0c2a0'), S(.26, -.3, l * .75)); }
  Pieza(g, 'nervioc', unir([elip(S(.06, .25, 0), V3(.05, .035, .055)), tubo([S(.06, .2, .12), S(.1, -.5, .14), S(.15, -.83, 0), ...[.3, .45, .6, .75, .95].map(t => S(t, -.83, 0))], .0115, 80, 6), tubo([S(.06, .2, -.12), S(.1, -.5, -.14), S(.15, -.83, 0)], .0115, 14, 6), ...[.2, .25, .3, .34, .42, .52, .62, .72, .82, .93].map(t => elip(S(t, -.83, 0), V3(.034, .018, .026), 0, 9))]), mat('#f6d98a'), S(.5, -.83, 0));
  const tm = textura(lienzo(512, 128, (c2, W, H) => { c2.fillStyle = '#e9b8a4'; c2.fillRect(0, 0, W, H); for (let x = -60; x < W; x += 15) { c2.strokeStyle = 'rgba(255,244,236,.7)'; c2.lineWidth = 3; c2.beginPath(); c2.moveTo(x, 0); c2.bezierCurveTo(x + 30, H * .3, x - 10, H * .7, x + 45, H); c2.stroke(); } }));
  Pieza(g, 'musculoc', malla(90, 36, (u, v) => { const a = -Math.PI / 2 + v * 2 * Math.PI, s = Math.sin(a); return S(.385 + u * .575, s > 0 ? s * .58 : s * .76, Math.cos(a) * .86); }), mat('#ffffff', { map: tm, side: THREE.DoubleSide }), S(.62, 0, .8), { capa: 'musculo' });
  Pieza(g, 'gonadac', unir([tubo([S(.17, .5, .1), S(.28, .8, .14), ...[.4, .55, .7, .85].map(t => S(t, .84, 0))], .034, 60, 8, u => 1.4 - u), elip(S(.23, .55, .28), V3(.16, .05, .05), -.1), elip(S(.23, .55, -.28), V3(.16, .05, .05), -.1)]), mOrg('#7d9a3f'), S(.24, .6, .3)); Pieza(g, 'glandula', unir([elip(S(.055, -.35, .55), V3(.045, .035, .025)), elip(S(.055, -.35, -.55), V3(.045, .035, .025))]), mOrg('#7fbf6a'), S(.055, -.35, .6));
  return g;
}

/* ---------- Visor ---------- */
function entorno(rd) {
  const s = new THREE.Scene(), d = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float h=normalize(p).y*.5+.5;vec3 c=mix(vec3(.05,.07,.07),vec3(.55,.68,.68),smoothstep(.25,.9,h));gl_FragColor=vec4(c,1.);}' })); s.add(d);
  [[0, 8, 1, 6, 3, 9], [6, 3, 5, 2, 4, 5], [-7, 2, 3, 2, 5, 3.5], [0, 2, -8, 8, 2, 2.5]].forEach(([x, y, z, w, h, i]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(i, i, i * .97), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); });
  const pm = new THREE.PMREMGenerator(rd), e = pm.fromScene(s, .03).texture; pm.dispose(); return e;
}
class Visor {
  /* o: {inter:bool, alTocar(k), puntos: elemento, decor:bool} */
  constructor(caja, canvas, o = {}) {
    this.caja = caja; this.o = o; this.vivo = true; this.ver = true;
    const rd = this.rd = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    rd.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); rd.toneMapping = THREE.ACESFilmicToneMapping; rd.toneMappingExposure = 1.02;
    this.es = new THREE.Scene(); this.es.environment = entorno(rd); this.cam = new THREE.PerspectiveCamera(32, 1, .05, 60);
    const l = new THREE.DirectionalLight('#fff3dd', 2.1); l.position.set(3, 6, 5); this.es.add(l); const b = new THREE.DirectionalLight('#9fd8e8', .9); b.position.set(-4, -2, -5); this.es.add(b);
    this.orb = { th: .42, ph: 1.4, r: 8, c: V3(0, 0, 0) }; this.met = { th: .42, ph: 1.4, r: 8, c: V3(0, 0, 0) }; this.op = 1; this.sis = null; this.sel = null; this.giro = !o.inter; this.nada = true; this.reloj = 0; this.ult = 0;
    const n = 150, p = new Float32Array(n * 3); sem = 33; for (let i = 0; i < n; i++) { p[i * 3] = (alea() - .5) * 10; p[i * 3 + 1] = (alea() - .5) * 6; p[i * 3 + 2] = (alea() - .5) * 7; } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.part = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffffff', size: .022, transparent: true, opacity: .32, depthWrite: false })); this.es.add(this.part);
    this.ro = new ResizeObserver(() => this.medir()); this.ro.observe(caja); this.io = new IntersectionObserver(e => { this.ver = e[0].isIntersecting; if (this.ver) this.pedir(); }); this.io.observe(caja); this.vis = () => !document.hidden && this.pedir(); document.addEventListener('visibilitychange', this.vis);
    if (o.inter) this.control(canvas); this.medir(); this.pedir();
  }
  poner(id) {
    if (this.pez) { this.es.remove(this.pez); this.limpiar(this.pez); } this.id = id; this.pez = id === 'camaron' ? hacerCamaron() : hacerPez(id); this.es.add(this.pez); this.sel = null; this.sis = null; this.mat0(); this.encuadrar(true); this.aplicar();
  }
  mat0() { this.pez.children.forEach(m => { const k = m.material; m.userData.op0 = k.opacity; m.userData.tr0 = k.transparent; m.userData.em0 = k.emissive.clone(); m.userData.ei0 = k.emissiveIntensity; }); }
  encuadrar(ya) { const asp = this.cam.aspect || 1, r = lim((this.id === 'camaron' ? 5.6 : 5.3) / 2 / Math.tan(16 * Math.PI / 180) / Math.min(asp, 1.75) * (this.o.inter ? 1 : .92), 5.4, 24); this.r0 = r; Object.assign(this.met, { r, c: V3(this.id === 'camaron' ? .15 : -.22, this.id === 'camaron' ? -.2 : 0, 0), th: .42, ph: 1.42 }); if (ya) { Object.assign(this.orb, { r: this.met.r * 1.25, th: -.5, ph: 1.3, c: this.met.c.clone() }); } this.pedir(); }
  medir() { const w = this.caja.clientWidth, h = this.caja.clientHeight; if (!w || !h) return; const a = this.cam.aspect; this.rd.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.w = w; this.h = h; if (this.pez && Math.abs(a - w / h) > .05 && !this.sel) this.encuadrar(); this.pedir(); }
  /* opacidad de la piel, sistema activo y órgano seleccionado */
  aplicar() {
    const sis = this.sis, on = k => !sis || (this.o.sistemaDe && this.o.sistemaDe(k) === sis);
    this.pez.children.forEach(m => {
      const u = m.userData, k = m.material; let op = u.op0, v = true;
      if (u.ext) { op = u.op0 * (u.aleta ? Math.max(this.op, .18) : this.op); if (sis && on(u.k)) op = Math.max(op, .9 * u.op0); v = op > .015; }
      else if (u.capa === 'musculo') { v = this.op < .985 && (sis ? on(u.k) : this.op > .45); op = sis && on(u.k) ? .96 : lim((this.op - .4) * 1.6, 0, 1); if (op < .02) v = false; }
      else { v = this.op < .985 || (sis && on(u.k)); if (!on(u.k)) op = u.op0 * .1; if (this.sel && this.sel !== u.k && !sis) op = Math.min(op, u.op0 * .4); }
      if (this.sel === u.k) { op = Math.max(op, u.op0 * .95); v = true; }
      k.transparent = u.tr0 || op < .99; k.opacity = op; k.depthWrite = op > .6; m.visible = !!v; k.needsUpdate = true;
      const s = this.sel === u.k; k.emissive.copy(s ? new THREE.Color('#ffcf7a') : u.em0); k.emissiveIntensity = s ? .13 : u.ei0;
    }); this.pedir();
  }
  enfocar(k, cerca = true) { this.sel = k; const ps = this.pez.children.filter(m => m.userData.k === k); if (k && ps.length && cerca) { const b = new THREE.Box3(); ps.forEach(m => b.expandByObject(m)); const t = b.getSize(V3(0, 0, 0)), c = ps[0].userData.c; const z = Math.sign(c.z) || 1; Object.assign(this.met, { c: ps.length > 1 && !ps[0].userData.ext ? V3(b.getCenter(V3(0, 0, 0)).x, c.y, 0) : c.clone().multiplyScalar(.92), r: lim(Math.max(t.x, t.y) * 3.1 / Math.min(this.cam.aspect, 1.3), 1.9, this.r0), th: z * .38, ph: 1.36 }); this.giro = false; } this.aplicar(); }
  control(el) {
    const pt = new Map(); let d0 = 0, mov = 0, c0 = null; const der = () => { const m = new THREE.Matrix4().extractRotation(this.cam.matrixWorld); return [V3(1, 0, 0).applyMatrix4(m), V3(0, 1, 0).applyMatrix4(m)]; }, pan = (dx, dy) => { const [x, y] = der(), s = this.met.r / this.h * .58; this.met.c.addScaledVector(x, -dx * s).addScaledVector(y, dy * s); this.met.c.clampLength(0, 2.6); };
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); mov = 0; this.giro = false; if (this.o.alGiro) this.o.alGiro(false); if (pt.size === 2) { const [a, b] = [...pt.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); c0 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; } });
    el.addEventListener('pointermove', e => { const q = pt.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; mov += Math.abs(dx) + Math.abs(dy); pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) { if (e.shiftKey || e.buttons === 2) pan(dx, dy); else { this.met.th -= dx * .008; this.met.ph = lim(this.met.ph - dy * .007, .12, 3.02); } } else if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; this.zoom(d0 / d); d0 = d; pan(c[0] - c0[0], c[1] - c0[1]); c0 = c; mov += 9; } this.pedir(); });
    const fin = e => { const uno = pt.size === 1; pt.delete(e.pointerId); if (uno && mov < 7 && e.type === 'pointerup') { const r = el.getBoundingClientRect(), k = this.tocar((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); if (this.o.alTocar) this.o.alTocar(k); } if (pt.size === 1) d0 = 0; }; el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
    el.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * .0011)); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('dblclick', () => { if (this.o.alTocar) this.o.alTocar(null); this.encuadrar(); });
  }
  zoom(f) { this.met.r = lim(this.met.r * f, 1.1, this.r0 * 1.6); this.pedir(); }
  tocar(x, y) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x, y), this.cam); const h = r.intersectObjects(this.pez.children.filter(m => m.visible && m.material.opacity > .3), false); return h.length ? h[0].object.userData.k : null; }
  pedir() { if (!this.raf && this.vivo) this.raf = requestAnimationFrame(t => this.cuadro(t)); }
  cuadro(t) {
    this.raf = 0; if (!this.vivo || !this.ver || document.hidden) return; const dt = Math.min(.05, (t - this.ult) / 1000 || .016), q = quieto(); this.ult = t; const o = this.orb, m = this.met, k = q ? 1 : 1 - Math.exp(-dt * 7);
    if (this.giro && !q) m.th += dt * (this.o.inter ? .35 : .16); for (const z of ['th', 'ph', 'r']) o[z] += (m[z] - o[z]) * k; o.c.lerp(m.c, k);
    const nada = this.nada && !q; if (nada) { this.reloj += dt; uNado.t.value = this.reloj * 4.2; } uNado.a.value += ((nada ? (this.id === 'camaron' ? .012 : .05) : 0) - uNado.a.value) * Math.min(1, dt * 5);
    if (this.pez) { const la = this.pez.children.find(x => x.userData.late); if (la && la.visible && nada) { const s = 1 + .07 * Math.max(0, Math.sin(this.reloj * 7)), c = la.userData.c; la.scale.setScalar(s); la.position.copy(c).multiplyScalar(1 - s); } this.pez.position.y = nada ? Math.sin(this.reloj * .9) * .035 : 0; }
    if (nada) this.part.position.x = -((this.reloj * .12) % 1.5); this.cam.position.set(o.c.x + o.r * Math.sin(o.ph) * Math.sin(o.th), o.c.y + o.r * Math.cos(o.ph), o.c.z + o.r * Math.sin(o.ph) * Math.cos(o.th)); this.cam.lookAt(o.c); if (this.o.alCuadro) this.o.alCuadro(this); this.rd.render(this.es, this.cam);
    const quieta = ['th', 'ph', 'r'].every(z => Math.abs(m[z] - o[z]) < 1e-4) && o.c.distanceTo(m.c) < 1e-4; if (nada || this.giro || !quieta || uNado.a.value > .001) this.pedir();
  }
  proyectar(v) { const p = v.clone(); p.y += this.pez.position.y; const n = p.clone().project(this.cam); return { x: (n.x + 1) / 2 * this.w, y: (1 - n.y) / 2 * this.h, z: n.z, d: p.distanceTo(this.cam.position) }; }
  limpiar(g) { g.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) { ['map', 'bumpMap'].forEach(k => m.material[k] && m.material[k] !== texOrg() && m.material[k].dispose()); m.material.dispose(); } }); }
  cerrar() { this.vivo = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener('visibilitychange', this.vis); if (this.pez) this.limpiar(this.pez); this.es.environment.dispose(); this.rd.dispose(); this.rd.forceContextLoss(); }
}
function crearVisor(caja, canvas, o) { try { if (!window.THREE) throw 0; return new Visor(caja, canvas, o); } catch (e) { console.warn('3D no disponible', e); return null; } }
