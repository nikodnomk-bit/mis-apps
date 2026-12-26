/* Motor 3D: utilidades de geometría, materiales, nado y visor. Los modelos están en peces3d.js y crust3d.js */
'use strict';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), LP = 4, XT = t => LP / 2 - t * LP;
const uNado = { t: { value: 0 }, a: { value: .05 } };

function interp(pf, t, k) {                              // Hermite monótona simple
  let i = 0; while (i < pf.length - 2 && t > pf[i + 1][0]) i++;
  const p = j => pf[lim(j, 0, pf.length - 1)], a = p(i), b = p(i + 1), h = b[0] - a[0], u = lim((t - a[0]) / h, 0, 1);
  const pend = j => { const x = p(j - 1), y = p(j + 1); return y[0] === x[0] ? 0 : (y[k] - x[k]) / (y[0] - x[0]); };
  const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * pend(i) + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * h * pend(i + 1);
}
function unir(gs) {                                       // une geometrías (posición, normal, uv)
  const hs = gs.map(g => g.index ? g.toNonIndexed() : g); let n = 0; hs.forEach(h => n += h.attributes.position.count); const p = new Float32Array(n * 3), q = new Float32Array(n * 3), u = new Float32Array(n * 2); let k = 0;
  hs.forEach(h => { const a = h.attributes; p.set(a.position.array, k * 3); q.set(a.normal.array, k * 3); if (a.uv) u.set(a.uv.array, k * 2); k += a.position.count; });
  const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.BufferAttribute(q, 3)); r.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return r;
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

const texOrg = (() => { let t; return () => t || (t = textura(lienzo(256, 256, g => { sem = 5; g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 900; i++) { const r = 3 + alea() * 11, x = alea() * 256, y = alea() * 256, b = g.createRadialGradient(x, y, 0, x, y, r), k = alea() > .5 ? 175 : 85; b.addColorStop(0, `rgba(${k},${k},${k},.35)`); b.addColorStop(1, `rgba(${k},${k},${k},0)`); g.fillStyle = b; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }), false)); })();
const mOrg = (c, o = {}) => mat(c, { bumpMap: texOrg(), bumpScale: .9, roughness: .38, clearcoat: .8, ...o });

/* Registro: cada pieza lleva clave de órgano (ver fisiologia.js) y punto de enfoque */
function Pieza(g, k, geo, m, c, o = {}) { const x = new THREE.Mesh(geo, m); x.userData = { k, c, ...o }; x.renderOrder = o.ext ? 5 : 1; g.add(x); return x; }

/* Reflejos de agua sobre la piel: patrón cáustico animado en la tarjeta gráfica */
function acuatico(m) {
  const antes = m.onBeforeCompile; m.onBeforeCompile = s => {
    antes(s); s.vertexShader = 'varying vec3 vCau;varying float vArr;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCau=position;vArr=normalize(normal).y;');
    s.fragmentShader = 'uniform float uT;varying vec3 vCau;varying float vArr;\nfloat caus(vec2 p,float t){vec2 i=p;float c=1.;for(int n=0;n<4;n++){float k=t*(1.-3./float(n+1));i=p+vec2(cos(k-i.x)+sin(k+i.y),sin(k-i.y)+cos(k+i.x));c+=1./length(vec2(p.x/(sin(i.x+k)/.005),p.y/(cos(i.y+k)/.005)));}c/=4.;c=1.17-pow(c,1.4);return clamp(pow(abs(c),8.),0.,1.);}\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=outgoingLight*caus(mod(vCau.xz*3.1,6.28318)-250.,uT*.16)*smoothstep(.05,.8,vArr)*1.1;\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'nado-agua'; return m;
}
/* Punto de referencia sin geometría propia (poros, regiones) */
function Marca(g, k, c) { return Pieza(g, k, new THREE.SphereGeometry(.03, 4, 3).translate(c.x, c.y, c.z), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), c, { ext: 1, marca: 1 }); }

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
    const l = new THREE.DirectionalLight('#fff3dd', 2.1); l.position.set(3, 6, 5); this.es.add(l); const b = new THREE.DirectionalLight('#9fd8e8', .9); b.position.set(-4, -2, -5); this.es.add(b); const rim = this.rim = new THREE.DirectionalLight('#e8f6ff', 1.5); rim.position.set(-1.5, 3.5, -6); this.es.add(rim); this.es.environmentIntensity = 1.12;
    this.orb = { th: .42, ph: 1.4, r: 8, c: V3(0, 0, 0) }; this.met = { th: .42, ph: 1.4, r: 8, c: V3(0, 0, 0) }; this.op = 1; this.sis = null; this.sel = null; this.giro = !o.inter; this.nada = true; this.reloj = 0; this.ult = 0;
    const n = 150, p = new Float32Array(n * 3); sem = 33; for (let i = 0; i < n; i++) { p[i * 3] = (alea() - .5) * 10; p[i * 3 + 1] = (alea() - .5) * 6; p[i * 3 + 2] = (alea() - .5) * 7; } const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.part = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffffff', size: .022, transparent: true, opacity: .32, depthWrite: false })); this.es.add(this.part);
    this.ro = new ResizeObserver(() => this.medir()); this.ro.observe(caja); this.io = new IntersectionObserver(e => { this.ver = e[0].isIntersecting; if (this.ver) this.pedir(); }); this.io.observe(caja); this.vis = () => !document.hidden && this.pedir(); document.addEventListener('visibilitychange', this.vis);
    if (o.inter) this.control(canvas); this.medir(); this.pedir();
  }
  sombra() { /* sombra de contacto suave bajo el animal: lo asienta en la escena */
    if (!this.somb) { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(0,0,0,.55)'); r.addColorStop(.55, 'rgba(0,0,0,.2)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
      this.somb = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .8 })); this.somb.rotation.x = -Math.PI / 2; this.somb.renderOrder = -1; this.es.add(this.somb); }
    this.somb.visible = !this.micro; if (this.micro) return; const b = new THREE.Box3().setFromObject(this.pez), t = b.getSize(V3(0, 0, 0));
    this.somb.scale.set(t.x * 1.05, Math.max(t.z * 2.2, t.x * .22), 1); this.somb.position.set((b.min.x + b.max.x) / 2, b.min.y - t.y * .18, (b.min.z + b.max.z) / 2);
  }
  poner(id) {
    if (this.pez) { this.es.remove(this.pez); this.limpiar(this.pez); } this.id = id; this.pez = hacerModelo(id); this.micro = !MOD[id] && id !== 'camaron'; this.amp = MOD[id] ? .05 : id === 'camaron' ? .012 : id === 'artemia' ? .02 : 0; this.es.add(this.pez); this.sombra(); this.sel = null; this.sis = null; this.mat0(); this.encuadrar(true); this.aplicar();
  }
  mat0() { this.pez.children.forEach(m => { const k = m.material; m.userData.op0 = k.opacity; m.userData.tr0 = k.transparent; m.userData.em0 = k.emissive ? k.emissive.clone() : null; m.userData.ei0 = k.emissiveIntensity; if (this.micro && k.envMapIntensity) k.envMapIntensity = .55; }); }
  encuadrar(ya) { const [an, cx, cy] = CUADRO[this.id] || [5.3, -.22, 0], asp = this.cam.aspect || 1, r = lim(an / 2 / Math.tan(16 * Math.PI / 180) / Math.min(asp, 1.75) * (this.o.inter ? 1 / (1 - (this.mar || 0) / (this.w || 999)) * (asp < 1 ? .84 : 1) : .92), 4.2, 24); this.r0 = r; Object.assign(this.met, { r, c: V3(cx, cy, 0), th: .42, ph: 1.36 }); if (ya) { Object.assign(this.orb, { r: this.met.r * 1.25, th: -.5, ph: 1.3, c: this.met.c.clone() }); } this.pedir(); }
  medir() { const w = this.caja.clientWidth, h = this.caja.clientHeight; if (!w || !h) return; const a = this.cam.aspect; this.rd.setSize(w, h, false); this.cam.aspect = w / h; this.mar = this.o.inter && w < 560 ? 54 : 0; if (this.mar) this.cam.setViewOffset(w, h, this.mar / 2, 0, w, h); else this.cam.clearViewOffset(); this.cam.updateProjectionMatrix(); this.w = w; this.h = h; if (this.pez && Math.abs(a - w / h) > .05 && !this.sel) this.encuadrar(); this.pedir(); }
  /* opacidad de la piel, sistema activo y órgano seleccionado */
  aplicar() {
    const sis = this.sis, on = k => !sis || (this.o.sistemaDe && this.o.sistemaDe(k) === sis), sel = k => !!this.sel && this.sel.has(k);
    this.pez.children.forEach(m => {
      const u = m.userData, k = m.material; if (u.marca) return; let op = u.op0, v = true;
      if (u.ext) { op = u.op0 * (u.aleta ? Math.max(this.op, .18) : this.op); if (sis && on(u.k)) op = Math.max(op, .9 * u.op0); v = op > .015; }
      else if (u.capa === 'musculo') { v = this.op < .985 && (sis ? on(u.k) : this.op > .45); op = sis && on(u.k) ? .96 : lim((this.op - .4) * 1.6, 0, 1); if (op < .02) v = false; }
      else { v = this.micro || this.op < .985 || (sis && on(u.k)); if (!on(u.k)) op = u.op0 * .07; if (this.sel && !sel(u.k)) op = Math.min(op, u.op0 * (sis ? .34 : .16)); }
      if (sel(u.k)) { op = Math.max(op, u.op0 * .95); v = true; }
      k.transparent = u.tr0 || op < .99; k.opacity = op; k.depthWrite = op > .6; m.visible = !!v; k.needsUpdate = true;
      const s = sel(u.k); if (u.em0) k.emissive.copy(s ? new THREE.Color('#ffcf7a') : u.em0); k.emissiveIntensity = s ? .2 : u.ei0;
    }); this.pedir();
  }
  enfocar(k, cerca = true) { const gr = k ? (this.o.grupo ? this.o.grupo(k) : [k]) : null; this.sel = gr ? new Set(gr) : null; const ps = gr ? this.pez.children.filter(m => gr.includes(m.userData.k)) : []; if (k && ps.length && cerca) { const b = new THREE.Box3(); ps.forEach(m => b.expandByObject(m)); const t = b.getSize(V3(0, 0, 0)), c = ps[0].userData.c; const z = Math.sign(c.z) || 1; Object.assign(this.met, { c: ps.length > 1 && !ps[0].userData.ext ? b.getCenter(V3(0, 0, 0)).setZ(0) : c.clone().multiplyScalar(.92), r: lim(Math.max(t.x, t.y) * 3.1 / Math.min(this.cam.aspect, 1.3), 1.7, this.r0), th: z * .38, ph: 1.36 }); this.giro = false; } this.aplicar(); }
  control(el) {
    const pt = new Map(); let d0 = 0, mov = 0, c0 = null; const der = () => { const m = new THREE.Matrix4().extractRotation(this.cam.matrixWorld); return [V3(1, 0, 0).applyMatrix4(m), V3(0, 1, 0).applyMatrix4(m)]; }, pan = (dx, dy) => { const [x, y] = der(), s = this.met.r / this.h * .58; this.met.c.addScaledVector(x, -dx * s).addScaledVector(y, dy * s); this.met.c.clampLength(0, 2.6); };
    el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); mov = 0; this.giro = false; if (this.o.alGiro) this.o.alGiro(false); if (pt.size === 2) { const [a, b] = [...pt.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); c0 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; } });
    el.addEventListener('pointermove', e => { const q = pt.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; mov += Math.abs(dx) + Math.abs(dy); pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) { if (e.shiftKey || e.buttons === 2) pan(dx, dy); else { this.met.th -= dx * .008; this.met.ph = lim(this.met.ph - dy * .007, .12, 3.02); } } else if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; this.zoom(d0 / d); d0 = d; pan(c[0] - c0[0], c[1] - c0[1]); c0 = c; mov += 9; } this.pedir(); });
    const fin = e => { const uno = pt.size === 1; pt.delete(e.pointerId); if (uno && mov < 7 && e.type === 'pointerup') { const r = el.getBoundingClientRect(), k = this.tocar((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); if (this.o.alTocar) this.o.alTocar(k); } if (pt.size === 1) d0 = 0; }; el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
    el.addEventListener('wheel', e => { e.preventDefault(); this.zoom(Math.exp(e.deltaY * .0011)); }, { passive: false }); el.addEventListener('contextmenu', e => e.preventDefault()); el.addEventListener('dblclick', () => { if (this.o.alTocar) this.o.alTocar(null); this.encuadrar(); });
  }
  zoom(f) { this.met.r = lim(this.met.r * f, 1.1, this.r0 * 1.6); this.pedir(); }
  tocar(x, y) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x, y), this.cam); const h = r.intersectObjects(this.pez.children.filter(m => m.visible && !m.userData.marca && m.material.opacity > .12 * m.userData.op0 + .02 && (this.op > .5 || this.micro || !m.userData.ext || m.material.opacity > .5)), false), hit = h.find(q => q.object.userData.op0 > .5) || h[0]; return hit ? hit.object.userData.k : null; }
  pedir() { if (!this.raf && this.vivo) this.raf = requestAnimationFrame(t => this.cuadro(t)); }
  cuadro(t) {
    this.raf = 0; if (!this.vivo || !this.ver || document.hidden) return; const dt = Math.min(.05, (t - this.ult) / 1000 || .016), q = quieto(); this.ult = t; const o = this.orb, m = this.met, k = q ? 1 : 1 - Math.exp(-dt * 7);
    if (this.giro && !q) m.th += dt * (this.o.inter ? .35 : .16); for (const z of ['th', 'ph', 'r']) o[z] += (m[z] - o[z]) * k; o.c.lerp(m.c, k);
    const nada = this.nada && !q; if (nada) { this.reloj += dt; uNado.t.value = this.reloj * 4.2; } uNado.a.value += ((nada ? this.amp : 0) - uNado.a.value) * Math.min(1, dt * 5);
    if (this.pez) { const la = this.pez.children.find(x => x.userData.late); if (la && la.visible && nada) { const s = 1 + .07 * Math.max(0, Math.sin(this.reloj * 7)), c = la.userData.c; la.scale.setScalar(s); la.position.copy(c).multiplyScalar(1 - s); } this.pez.position.y = nada ? Math.sin(this.reloj * .9) * .035 : 0; }
    if (nada) this.part.position.x = -((this.reloj * .12) % 1.5); this.cam.position.set(o.c.x + o.r * Math.sin(o.ph) * Math.sin(o.th), o.c.y + o.r * Math.cos(o.ph), o.c.z + o.r * Math.sin(o.ph) * Math.cos(o.th)); this.cam.lookAt(o.c); if (this.o.alCuadro) this.o.alCuadro(this); this.rd.render(this.es, this.cam);
    const quieta = ['th', 'ph', 'r'].every(z => Math.abs(m[z] - o[z]) < 1e-4) && o.c.distanceTo(m.c) < 1e-4; if (nada || this.giro || !quieta || uNado.a.value > .001) this.pedir();
  }
  proyectar(v) { const p = v.clone(); p.y += this.pez.position.y; const n = p.clone().project(this.cam); return { x: (n.x + 1) / 2 * this.w, y: (1 - n.y) / 2 * this.h, z: n.z, d: p.distanceTo(this.cam.position) }; }
  limpiar(g) { g.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) { ['map', 'bumpMap'].forEach(k => m.material[k] && m.material[k] !== texOrg() && m.material[k].dispose()); m.material.dispose(); } }); }
  cerrar() { this.vivo = false; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.io.disconnect(); document.removeEventListener('visibilitychange', this.vis); if (this.pez) this.limpiar(this.pez); this.es.environment.dispose(); this.rd.dispose(); this.rd.forceContextLoss(); }
}
function crearVisor(caja, canvas, o) { try { if (!window.THREE) throw 0; return new Visor(caja, canvas, o); } catch (e) { console.warn('3D no disponible', e); return null; } }
