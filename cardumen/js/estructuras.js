/* Modelos 2D y 3D de las estructuras, dibujados con los datos que escribe el usuario.
   Escala real en metros. MODELOS[id](v) devuelve los datos del modelo o null si el método no tiene estructura. */
'use strict';
const cl = (x, a, b) => Math.max(a, Math.min(b, x));
const MODELOS = {
  estanque: v => ({ t: 'estanque', L: v.L, A: v.A, h: v.h, z: v.z, ze: v.ze, bl: v.bl, co: v.co }),
  canal: v => ({ t: 'canal', b: v.b, y: v.y, z: v.z, bl: Math.max(.1, v.y * .25) }),
  tanque: v => ({ t: 'tanque', D: v.D, h: v.h }),
  desarenador: (v, r) => { const g = k => { const x = r.r.find(q => q[0] === k); return x ? x[1] : null; }; const L = g('Largo'), B = g('Ancho'); return L && B ? { t: 'desarenador', L, B, h: v.h } : null; },
  jaula: v => ({ t: 'jaula', D: v.D, h: v.h, an: v.an, nl: v.nl, cor: v.v }),
  aforo: v => ['rect', 'cont', 'tri'].includes(v.met) ? { t: 'vertedero', m: v.met, L: v.L, h: v.h, an: v.an } : null,
  raceway: v => ({ t: 'raceway', L: v.L, W: v.W, d: v.d, n: v.ns || 1 }),
  bocatoma: (v, r) => ({ t: 'bocatoma', b: v.b, a: v.a, hr: v.hr, br: v.br, nb: v.nb })
};
const EST_TXT = {
  estanque: 'Estanque con su dique: corte del dique y vista del estanque lleno.',
  canal: 'Corte del canal con la lámina de agua y el borde libre.',
  tanque: 'Tanque circular con el desagüe central y el tubo de entrada.',
  desarenador: 'Desarenador con la zona de entrada, la de sedimentación y el vertedero de salida.',
  jaula: 'Jaula con el aro flotador, la red y las líneas de amarre.',
  vertedero: 'Placa del vertedero con la carga de agua aguas arriba.',
  raceway: 'Canal de corriente con las mallas que separan las secciones.',
  bocatoma: 'Toma lateral en el río: orificio con rejilla y canal de salida.'
};

/* ---------- 2D: cortes acotados ---------- */
const E2 = {
  agua: 'fill="var(--c1)" fill-opacity=".38" stroke="var(--c1)" stroke-width="1.5"',
  tierra: 'fill="var(--warn, #b08a5a)" fill-opacity=".45" stroke="var(--ink2)" stroke-width="1.2"',
  conc: 'fill="var(--ink2)" fill-opacity=".22" stroke="var(--ink2)" stroke-width="1.2"',
  n: x => nf(x, x < 10 ? 2 : 1) + ' m',
  estanque(d) {
    const H = d.h + d.bl, inn = d.z * H, ext = d.ze * H, ancho = inn + d.co + ext, W = 360, Hh = 200, x0 = 112, e = Math.min((W - x0 - 40) / ancho, 110 / H), y0 = 150;
    const X = m => x0 + m * e, Y = m => y0 - m * e, dq = `${X(0)},${Y(0)} ${X(inn)},${Y(H)} ${X(inn + d.co)},${Y(H)} ${X(ancho)},${Y(0)}`;
    let g = `<rect x="0" y="${Y(0)}" width="${W}" height="${Hh - Y(0)}" ${E2.tierra}/><polygon points="0,${Y(0)} ${X(0)},${Y(0)} ${X(d.z * d.h)},${Y(d.h)} 0,${Y(d.h)}" ${E2.agua}/><polygon points="${dq}" ${E2.tierra}/>`;
    g += DG.cota(X(inn), Y(H) - 12, X(inn + d.co), Y(H) - 12, 'Corona ' + E2.n(d.co)) + DG.cota(X(ancho) + 12, Y(0), X(ancho) + 12, Y(H), '', 0, 0) + DG.txt(X(ancho) + 18, Y(H / 2) + 4, E2.n(H), 's', 'start') + DG.cota(X(0), y0 + 18, X(ancho), y0 + 18, 'Base ' + E2.n(ancho), 0, 16);
    g += DG.cota(16, Y(0), 16, Y(d.h), '', 0, 0) + DG.txt(22, Y(d.h / 2) + 4, 'Agua ' + E2.n(d.h), 's', 'start') + DG.cota(16, Y(d.h), 16, Y(H), '', 0, 0) + DG.txt(22, Y(d.h + d.bl / 2) + 4, 'Borde libre ' + E2.n(d.bl), 's', 'start');
    g += DG.txt(X(inn / 2) - 4, Y(H / 2) + 16, `${nf(d.z, 1)}:1`, 's', 'end') + DG.txt(X(inn + d.co + ext / 2) + 6, Y(H / 2) + 16, `${nf(d.ze, 1)}:1`, 's', 'start');
    return DG.svg(W, Hh, g, 'Corte del dique');
  },
  canal(d) {
    const T = d.b + 2 * d.z * (d.y + d.bl), W = 340, Hh = 170, e = Math.min((W - 80) / T, 100 / (d.y + d.bl)), cx = W / 2, yb = 130, X = m => cx + m * e, Y = m => yb - m * e, hb = d.b / 2;
    const sec = `${X(-hb - d.z * (d.y + d.bl))},${Y(d.y + d.bl)} ${X(-hb)},${Y(0)} ${X(hb)},${Y(0)} ${X(hb + d.z * (d.y + d.bl))},${Y(d.y + d.bl)}`;
    let g = `<path d="M10 ${Y(d.y + d.bl)}L${X(-hb - d.z * (d.y + d.bl))} ${Y(d.y + d.bl)}L${X(-hb)} ${Y(0)}L${X(hb)} ${Y(0)}L${X(hb + d.z * (d.y + d.bl))} ${Y(d.y + d.bl)}L${W - 10} ${Y(d.y + d.bl)}L${W - 10} ${Hh}L10 ${Hh}z" ${E2.tierra}/>`;
    g += `<polygon points="${X(-hb - d.z * d.y)},${Y(d.y)} ${X(-hb)},${Y(0)} ${X(hb)},${Y(0)} ${X(hb + d.z * d.y)},${Y(d.y)}" ${E2.agua}/><polyline points="${sec}" fill="none" stroke="var(--ink2)" stroke-width="1.5"/>`;
    g += DG.cota(X(-hb), yb + 14, X(hb), yb + 14, 'b = ' + E2.n(d.b), 0, 14) + DG.cota(X(0), Y(0), X(0), Y(d.y), '', 0, 0) + DG.txt(X(0) + 6, Y(d.y / 2) + 4, 'y = ' + E2.n(d.y), 's', 'start') + DG.cota(X(-hb - d.z * d.y), Y(d.y) - 10, X(hb + d.z * d.y), Y(d.y) - 10, 'Espejo ' + E2.n(d.b + 2 * d.z * d.y)) + DG.txt(X(-hb - d.z * (d.y + d.bl) / 2) - 16, Y((d.y + d.bl) / 2), `${nf(d.z, 1)}:1`, 's');
    return DG.svg(W, Hh, g, 'Corte del canal');
  },
  tanque(d) {
    const W = 340, Hh = 170, e = Math.min(280 / d.D, 110 / (d.h * 1.2)), cx = W / 2, yb = 140, X = m => cx + m * e, Y = m => yb - m * e, R = d.D / 2, hp = d.h * 1.2;
    let g = `<rect x="${X(-R)}" y="${Y(d.h)}" width="${d.D * e}" height="${d.h * e}" ${E2.agua}/><path d="M${X(-R)} ${Y(hp)}L${X(-R)} ${Y(0)}L${X(R)} ${Y(0)}L${X(R)} ${Y(hp)}" fill="none" stroke="var(--ink2)" stroke-width="3"/>`;
    g += `<rect x="${X(-.08 * R) }" y="${Y(0) - 1}" width="${.16 * R * e}" height="8" fill="var(--ink2)"/><path d="M${X(R * .9)} ${Y(hp + .2)}L${X(R * .9)} ${Y(.15)}" stroke="var(--acc)" stroke-width="4"/>` + DG.flecha(X(R * .9) - 4, Y(d.h * .5), X(R * .6), Y(d.h * .5));
    g += DG.cota(X(-R), yb + 16, X(R), yb + 16, 'D = ' + E2.n(d.D), 0, 14) + DG.cota(X(-R) + 12, Y(0), X(-R) + 12, Y(d.h), '', 0, 0) + DG.txt(X(-R) + 18, Y(d.h / 2) + 4, 'h = ' + E2.n(d.h), 's', 'start') + DG.txt(cx, Y(0) - 8, 'Desagüe central', 's');
    return DG.svg(W, Hh, g, 'Corte del tanque');
  },
  desarenador(d) {
    const W = 360, Hh = 170, Lt = d.L * 1.4, e = Math.min(320 / Lt, 100 / (d.h + .4)), x0 = 20, yb = 130, X = m => x0 + m * e, Y = m => yb - m * e, Le = d.L * .2;
    let g = `<path d="M${X(0)} ${Y(d.h + .3)}L${X(0)} ${Y(d.h * .5)}L${X(Le)} ${Y(0)}L${X(Le + d.L)} ${Y(0)}L${X(Le + d.L)} ${Y(d.h + .3)}" fill="none" stroke="var(--ink2)" stroke-width="3"/><polygon points="${X(0)},${Y(d.h)} ${X(0)},${Y(d.h * .5)} ${X(Le)},${Y(0)} ${X(Le + d.L)},${Y(0)} ${X(Le + d.L)},${Y(d.h)}" ${E2.agua}/>`;
    g += `<rect x="${X(Le)}" y="${Y(.15)}" width="${d.L * e}" height="${.15 * e}" ${E2.tierra}/>` + DG.flecha(X(-.05 * d.L) - 10, Y(d.h * .8), X(Le * .7), Y(d.h * .8)) + DG.flecha(X(Le + d.L) - 2, Y(d.h + .05), X(Le + d.L) + 22, Y(d.h + .05));
    g += DG.cota(X(Le), yb + 16, X(Le + d.L), yb + 16, 'Largo ' + E2.n(d.L), 0, 14) + DG.cota(X(Le + d.L) + 30, Y(0), X(Le + d.L) + 30, Y(d.h), E2.n(d.h), 22, 4) + DG.txt(X(Le + d.L / 2), Y(.15) - 6, 'Zona de lodos', 's') + DG.txt(X(Le / 2), Y(d.h + .3) - 6, 'Entrada', 's');
    return DG.svg(W, Hh, g, 'Corte del desarenador');
  },
  jaula(d) {
    const W = 340, Hh = 190, e = Math.min(240 / d.D, 130 / d.h), cx = W / 2, ys = 40, X = m => cx + m * e, Y = m => ys + m * e, R = d.D / 2;
    let g = `<rect x="0" y="${ys}" width="${W}" height="${Hh - ys}" ${E2.agua}/><rect x="${X(-R)}" y="${ys}" width="${d.D * e}" height="${d.h * e}" fill="none" stroke="var(--ink2)" stroke-width="1.5" stroke-dasharray="4 3"/><ellipse cx="${X(-R)}" cy="${ys}" rx="6" ry="4" fill="var(--acc)"/><ellipse cx="${X(R)}" cy="${ys}" rx="6" ry="4" fill="var(--acc)"/>`;
    const an = d.an * Math.PI / 180, lx = Math.min(70, (Hh - ys) / Math.tan(an) * .6); g += `<path d="M${X(R)} ${ys}L${X(R) + lx} ${ys + lx * Math.tan(an)}M${X(-R)} ${ys}L${X(-R) - lx} ${ys + lx * Math.tan(an)}" stroke="var(--ink)" stroke-width="1.5"/>` + DG.flecha(18, ys + 30, 60, ys + 30);
    g += DG.cota(X(-R), ys - 14, X(R), ys - 14, 'D = ' + E2.n(d.D)) + DG.cota(X(R) - 10, Y(0), X(R) - 10, Y(d.h), '', 0, 0) + DG.txt(X(R) - 16, Y(d.h / 2) + 4, 'Red ' + E2.n(d.h), 's', 'end') + DG.txt(40, ys + 22, 'Corriente', 's');
    return DG.svg(W, Hh, g, 'Corte de la jaula');
  },
  vertedero(d) {
    const W = 340, Hh = 180, B = d.m === 'tri' ? 2 * (d.h * 1.6) * Math.tan(d.an * Math.PI / 360) + .4 : d.m === 'cont' ? d.L + .6 : d.L, Hp = Math.max(3 * d.h, .3), e = Math.min(280 / B, 110 / (Hp + d.h * 1.4)), cx = W / 2, yb = 160, X = m => cx + m * e, Y = m => yb - m * e;
    let notch; if (d.m === 'tri') { const t = Math.tan(d.an * Math.PI / 360), hh = d.h * 1.6; notch = `${X(-hh * t)},${Y(Hp + hh)} ${X(0)},${Y(Hp)} ${X(hh * t)},${Y(Hp + hh)}`; } else notch = `${X(-d.L / 2)},${Y(Hp + d.h * 1.6)} ${X(-d.L / 2)},${Y(Hp)} ${X(d.L / 2)},${Y(Hp)} ${X(d.L / 2)},${Y(Hp + d.h * 1.6)}`;
    const Bp = d.m === 'rect' ? d.L : B; let g = `<rect x="${X(-Bp / 2)}" y="${Y(Hp + d.h * 1.6)}" width="${Bp * e}" height="${(Hp + d.h * 1.6) * e}" ${E2.conc}/><polygon points="${notch}" fill="var(--card)" stroke="var(--ink2)"/>`;
    g += `<rect x="${X(-Bp / 2)}" y="${Y(Hp + d.h)}" width="${Bp * e}" height="${d.h * e}" fill="var(--c1)" fill-opacity=".25"/>` + DG.cota(X(Bp / 2) + 14, Y(Hp), X(Bp / 2) + 14, Y(Hp + d.h), 'h = ' + E2.n(d.h), 30, 4);
    if (d.m !== 'tri') g += DG.cota(X(-d.L / 2), Y(Hp) + 12, X(d.L / 2), Y(Hp) + 12, 'L = ' + E2.n(d.L), 0, 14); else g += DG.txt(cx, Y(Hp) + 18, nf(d.an, 0) + '°', 's');
    return DG.svg(W, Hh, g, 'Vista del vertedero desde aguas abajo');
  },
  raceway(d) {
    const W = 360, Hh = 150, e = Math.min(320 / d.L, 80 / d.W), x0 = 20, y0 = 30, X = m => x0 + m * e, Y = m => y0 + m * e;
    let g = `<rect x="${X(0)}" y="${Y(0)}" width="${d.L * e}" height="${d.W * e}" ${E2.agua}/><rect x="${X(0)}" y="${Y(0)}" width="${d.L * e}" height="${d.W * e}" fill="none" stroke="var(--ink2)" stroke-width="3"/>`;
    for (let i = 1; i < d.n; i++) g += `<path d="M${X(d.L * i / d.n)} ${Y(0)}L${X(d.L * i / d.n)} ${Y(d.W)}" stroke="var(--ink)" stroke-width="2" stroke-dasharray="3 2"/>`;
    for (let i = 0; i < d.n; i++) g += DG.pez(X(d.L * (i + .5) / d.n) - 20, Y(d.W / 2), Math.min(1, d.W * e / 40));
    g += DG.flecha(X(0) - 14, Y(d.W / 2), X(0) + 10, Y(d.W / 2)) + DG.cota(X(0), Y(d.W) + 14, X(d.L), Y(d.W) + 14, 'Largo ' + E2.n(d.L), 0, 14) + DG.cota(X(d.L) + 10, Y(0), X(d.L) + 10, Y(d.W), E2.n(d.W), 28, 4) + DG.txt(X(d.L / 2), Y(0) - 8, `Vista en planta · ${d.n} ${d.n > 1 ? 'secciones' : 'sección'} · profundidad ${E2.n(d.d)}`, 's');
    return DG.svg(W, Hh, g, 'Planta del canal de corriente');
  },
  bocatoma(d) {
    const W = 360, Hh = 200, Rw = Math.max(d.br, d.b * 3), e = Math.min(70 / Rw, 260 / (d.b * 2.5)), x0 = 20, yr = 20, X = m => x0 + m * e, Y = m => yr + m * e;
    let g = `<rect x="0" y="${yr}" width="${W}" height="${Rw * e}" ${E2.agua}/>` + DG.flecha(30, yr + Rw * e / 2, 90, yr + Rw * e / 2) + DG.txt(60, yr + Rw * e / 2 - 8, 'Río', 's');
    const xo = W / 2 - d.b * e / 2, yo = yr + Rw * e; g += `<rect x="0" y="${yo}" width="${W}" height="10" ${E2.conc}/><rect x="${xo}" y="${yo}" width="${d.b * e}" height="10" fill="var(--c1)" fill-opacity=".6"/>`;
    for (let i = 1; i < d.nb + 1; i++) g += `<path d="M${xo + i * d.b * e / (d.nb + 1)} ${yo}l0 10" stroke="var(--ink)" stroke-width="1.5"/>`;
    g += `<rect x="${xo}" y="${yo + 10}" width="${d.b * e}" height="${Hh - yo - 10}" ${E2.agua}/>` + DG.flecha(W / 2, yo + 18, W / 2, Hh - 6) + DG.cota(xo, yo + 26, xo + d.b * e, yo + 26, 'b = ' + E2.n(d.b), 0, 14) + DG.txt(xo + d.b * e + 6, yo + 8, `Rejilla · ${d.nb} barrotes`, 's', 'start') + DG.txt(W / 2 + d.b * e / 2 + 8, Hh - 20, 'Canal de conducción', 's', 'start');
    return DG.svg(W, Hh, g, 'Planta de la bocatoma lateral');
  }
};

/* ---------- 3D ---------- */
const M3 = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? .85, metalness: o.m ?? 0, transparent: o.op != null, opacity: o.op ?? 1, side: o.ds ? THREE.DoubleSide : THREE.FrontSide, wireframe: !!o.w, depthWrite: o.op == null || o.op > .7 });
const MAT = () => ({ tierra: M3('#9b7b52'), pasto: M3('#6e8f4b'), conc: M3('#b9b6ad', { r: .9 }), agua: M3('#2e8fb3', { r: .15, op: .72 }), aguaS: M3('#2e8fb3', { r: .15, op: .55, ds: true }), red: M3('#3b4a52', { w: true }), flot: M3('#f2a541', { r: .5 }), metal: M3('#7d858b', { r: .4, m: .6 }), lodo: M3('#6b5a44'), pvc: M3('#e9e6df', { r: .6 }) });
/* prisma de sección poligonal (puntos [x,y] en el plano) extruido a lo largo de z */
const prisma = (pts, L, mat) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false }); g.translate(0, 0, -L / 2); return new THREE.Mesh(g, mat); };
/* tronco de pirámide (tapa ax×az arriba, bx×bz abajo, altura h, base en y=0) */
const tronco = (ax, az, bx, bz, h, mat) => { const g = new THREE.BoxGeometry(1, h, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const up = p.getY(i) > 0; p.setX(i, p.getX(i) * (up ? ax : bx)); p.setZ(i, p.getZ(i) * (up ? az : bz)); p.setY(i, p.getY(i) + h / 2); } g.computeVertexNormals(); return new THREE.Mesh(g, mat); };
const caja3 = (x, y, z, mat) => new THREE.Mesh(new THREE.BoxGeometry(x, y, z), mat);
const E3 = {
  estanque(d, M) {
    const G = new THREE.Group(), H = d.h + d.bl, inn = d.z * H, ext = d.ze * H, Lb = Math.max(.5, d.L - 2 * d.z * d.h), Ab = Math.max(.5, d.A - 2 * d.z * d.h), LH = d.L + 2 * d.z * d.bl, AH = d.A + 2 * d.z * d.bl;
    G.add(tronco(d.L, d.A, Lb, Ab, d.h, M.agua));
    const fondo = caja3(Lb, .05, Ab, M.tierra); fondo.position.y = -.025; G.add(fondo);
    const sec = [[0, 0], [inn, H], [inn + d.co, H], [inn + d.co + ext, 0]];
    [[LH, AH / 2, 0], [LH, AH / 2, Math.PI], [AH, LH / 2, Math.PI / 2], [AH, LH / 2, -Math.PI / 2]].forEach(([lon, off, rot]) => {
      const m = prisma(sec, lon + 2 * (d.co + ext), M.tierra); const g = new THREE.Group(); m.rotation.y = Math.PI / 2; m.position.x = 0; g.add(m); m.position.z = 0;
      const w = new THREE.Group(); m.rotation.y = 0; const mm = prisma(sec.map(([x, y]) => [x - inn, y]), lon + 2 * (d.co + ext), M.tierra); mm.rotation.y = Math.PI / 2; w.add(mm); w.position.z = 0; w.rotation.y = rot; mm.position.x = 0;
      const k = new THREE.Group(); mm.position.set(0, 0, 0); k.add(mm); k.children[0].position.z = 0;
      const ct = new THREE.Group(); const p2 = prisma(sec.map(([x, y]) => [x - inn, y]), lon + 2 * (d.co + ext), M.tierra); p2.rotation.y = -Math.PI / 2; p2.position.z = off; const cont = new THREE.Group(); cont.add(p2); cont.rotation.y = rot; G.add(cont);
    });
    const suelo = caja3(LH + 2 * (inn + d.co + ext) + 8, .04, AH + 2 * (inn + d.co + ext) + 8, M.pasto); suelo.position.y = -.06; suelo.userData.nofit = 1; G.add(suelo);
    return G;
  },
  canal(d, M) {
    const G = new THREE.Group(), Y = d.y + d.bl, T = d.b + 2 * d.z * Y, L = Math.max(6, T * 4), e = Math.max(.08, d.b * .08), hb = d.b / 2;
    const cuerpo = [[-T / 2 - 1.5, Y], [-T / 2, Y], [-hb, 0], [hb, 0], [T / 2, Y], [T / 2 + 1.5, Y], [T / 2 + 1.5, -e - .3], [-T / 2 - 1.5, -e - .3]];
    const m = prisma(cuerpo, L, M.conc); G.add(m);
    const ag = prisma([[-hb - d.z * d.y, d.y], [-hb, 0], [hb, 0], [hb + d.z * d.y, d.y]], L, M.agua); ag.position.y = .005; G.add(ag);
    return G;
  },
  tanque(d, M) {
    const G = new THREE.Group(), R = d.D / 2, hp = d.h * 1.2, pared = new THREE.Mesh(new THREE.CylinderGeometry(R, R, hp, 64, 1, true), M3('#cfd6d9', { r: .7, ds: true })); pared.position.y = hp / 2; G.add(pared);
    const fondo = new THREE.Mesh(new THREE.CylinderGeometry(R, R, .06, 64), M.conc); fondo.position.y = -.03; G.add(fondo);
    const ag = new THREE.Mesh(new THREE.CylinderGeometry(R * .995, R * .995, d.h, 64), M.agua); ag.position.y = d.h / 2; G.add(ag);
    const dr = new THREE.Mesh(new THREE.CylinderGeometry(R * .08, R * .08, .12, 24), M.metal); dr.position.y = .06; G.add(dr);
    const tubo = new THREE.Mesh(new THREE.CylinderGeometry(R * .035, R * .035, hp + .3, 12), M.pvc); tubo.position.set(R * .9, hp / 2 + .1, 0); G.add(tubo);
    const codo = new THREE.Mesh(new THREE.CylinderGeometry(R * .035, R * .035, R * .3, 12), M.pvc); codo.rotation.x = Math.PI / 2; codo.position.set(R * .9, d.h * .5, R * .15); G.add(codo);
    return G;
  },
  desarenador(d, M) {
    const G = new THREE.Group(), t = Math.max(.12, d.B * .06), Le = d.L * .2, hp = d.h + .3;
    { const a = caja3(d.L, d.h, d.B, M.agua); a.position.y = d.h / 2; G.add(a); }
    [[d.L + 2 * t, hp, t, 0, hp / 2, d.B / 2 + t / 2], [d.L + 2 * t, hp, t, 0, hp / 2, -d.B / 2 - t / 2], [t, hp, d.B, d.L / 2 + t / 2, hp / 2, 0], [d.L + 2 * t, t, d.B + 2 * t, 0, -t / 2, 0]].forEach(([a, b, c, x, y, z]) => { const m = caja3(a, b, c, M.conc); m.position.set(x, y, z); G.add(m); });
    const lodo = caja3(d.L, .15, d.B, M.lodo); lodo.position.y = .075; G.add(lodo);
    const tr = tronco(d.B, d.h, d.B * .35, d.h * .5, Le, M.conc); tr.rotation.z = Math.PI / 2; tr.position.set(-d.L / 2, d.h / 2, 0); G.add(tr);
    const vr = caja3(t * .6, d.h * .25, d.B, M.metal); vr.position.set(d.L / 2 - t, d.h + .02, 0); G.add(vr);
    return G;
  },
  jaula(d, M) {
    const G = new THREE.Group(), R = d.D / 2, tr = Math.max(.08, d.D * .012);
    [0, .5].forEach(o => { const a = new THREE.Mesh(new THREE.TorusGeometry(R + o * tr * 3, tr, 12, 96), M.flot); a.rotation.x = Math.PI / 2; a.position.y = .05; G.add(a); });
    const red = new THREE.Mesh(new THREE.CylinderGeometry(R, R, d.h, 48, Math.max(4, Math.round(d.h)), true), M.red); red.position.y = -d.h / 2; G.add(red);
    const fondo = new THREE.Mesh(new THREE.CircleGeometry(R, 32), M.red); fondo.rotation.x = Math.PI / 2; fondo.position.y = -d.h; G.add(fondo);
    const sup = new THREE.Mesh(new THREE.CircleGeometry(R * 3.2, 64), M3('#2e8fb3', { r: .1, op: .35, ds: true })); sup.rotation.x = -Math.PI / 2; sup.userData.nofit = 1; G.add(sup);
    const an = d.an * Math.PI / 180, prof = d.h * 1.6, Lh = prof / Math.tan(an);
    for (let i = 0; i < d.nl; i++) { const t = i / d.nl * Math.PI * 2 + .3, p0 = new THREE.Vector3(Math.cos(t) * R, 0, Math.sin(t) * R), p1 = new THREE.Vector3(Math.cos(t) * (R + Lh), -prof, Math.sin(t) * (R + Lh)); const g = new THREE.BufferGeometry().setFromPoints([p0, p1]); const ln = new THREE.Line(g, new THREE.LineBasicMaterial({ color: '#222' })); ln.userData.nofit = 1; G.add(ln); const an2 = caja3(.6, .4, .6, M.metal); an2.position.copy(p1); an2.userData.nofit = 1; G.add(an2); }
    return G;
  },
  vertedero(d, M) {
    const G = new THREE.Group(), Hp = Math.max(3 * d.h, .3), B = d.m === 'tri' ? 2 * (d.h * 1.8) * Math.tan(d.an * Math.PI / 360) + .6 : d.m === 'cont' ? d.L + .8 : d.L, Ht = Hp + d.h * 1.8, t = .05;
    const s = new THREE.Shape([[-B / 2, 0], [B / 2, 0], [B / 2, Ht], [-B / 2, Ht]].map(p => new THREE.Vector2(...p)));
    const h = d.m === 'tri' ? (() => { const k = Math.tan(d.an * Math.PI / 360), hh = d.h * 1.8; return [[0, Hp], [hh * k, Hp + hh + .01], [-hh * k, Hp + hh + .01]]; })() : [[-d.L / 2, Hp], [d.L / 2, Hp], [d.L / 2, Ht + .01], [-d.L / 2, Ht + .01]];
    if (d.m !== 'rect') { s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p)))); const pl = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }), M.metal); G.add(pl); }
    else { const pl = caja3(B, Hp, t, M.metal); pl.position.set(0, Hp / 2, t / 2); G.add(pl); }
    const Lc = Math.max(B * 3, 2), ag = caja3(B, Hp + d.h, Lc, M.agua); ag.position.set(0, (Hp + d.h) / 2, -Lc / 2); G.add(ag);
    [-1, 1].forEach(sg => { const p = caja3(.1, Ht + .2, Lc + 1.2, M.conc); p.position.set(sg * (B / 2 + .05), (Ht + .2) / 2, -Lc / 2 + .6); G.add(p); });
    const sl = caja3(B + .2, .1, Lc + 1.2, M.conc); sl.position.set(0, -.05, -Lc / 2 + .6); G.add(sl);
    const lam = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, Hp + d.h * .6, t), new THREE.Vector3(0, Hp + d.h * .3, .35 + d.h), new THREE.Vector3(0, .05, .6 + d.h * 1.5)), 20, d.m === 'tri' ? d.h * .25 : Math.max(.02, d.h * .3), 8), M.aguaS); if (d.m === 'tri') G.add(lam); else { lam.scale.x = d.m === 'cont' ? d.L / (d.h * .6) : B / (d.h * .6); G.add(lam); }
    return G;
  },
  raceway(d, M) {
    const G = new THREE.Group(), t = Math.max(.12, d.W * .06), hp = d.d + .3;
    const ag = caja3(d.L, d.d, d.W, M.agua); ag.position.y = d.d / 2; G.add(ag);
    [[d.L + 2 * t, hp, t, 0, d.W / 2 + t / 2], [d.L + 2 * t, hp, t, 0, -d.W / 2 - t / 2], [t, hp, d.W, -d.L / 2 - t / 2, 0], [t, hp, d.W, d.L / 2 + t / 2, 0]].forEach(([a, b, c, x, z]) => { const m = caja3(a, b, c, M.conc); m.position.set(x, b / 2, z); G.add(m); });
    const fo = caja3(d.L + 2 * t, t, d.W + 2 * t, M.conc); fo.position.y = -t / 2; G.add(fo);
    for (let i = 1; i < d.n; i++) { const m = caja3(.04, d.d + .2, d.W, M3('#46545c', { op: .55 })); m.position.set(-d.L / 2 + d.L * i / d.n, (d.d + .2) / 2, 0); G.add(m); }
    const tub = new THREE.Mesh(new THREE.CylinderGeometry(d.W * .08, d.W * .08, d.W + 2 * t + .6, 16), M.pvc); tub.rotation.x = Math.PI / 2; tub.position.set(-d.L / 2 - t, hp + .1, 0); G.add(tub);
    return G;
  },
  bocatoma(d, M) {
    const G = new THREE.Group(), Rw = Math.max(d.br, d.b * 3), Lr = Math.max(Rw * 2, d.b * 6), t = .3, Hm = d.hr + .6;
    const rio = caja3(Lr, d.hr, Rw, M.agua); rio.position.set(0, d.hr / 2, -Rw / 2); G.add(rio);
    const lecho = caja3(Lr, .2, Rw, M.lodo); lecho.position.set(0, -.1, -Rw / 2); G.add(lecho);
    const muro = new THREE.Shape([[-Lr / 2, 0], [Lr / 2, 0], [Lr / 2, Hm], [-Lr / 2, Hm]].map(p => new THREE.Vector2(...p))); muro.holes.push(new THREE.Path([[-d.b / 2, .15], [d.b / 2, .15], [d.b / 2, .15 + d.a], [-d.b / 2, .15 + d.a]].map(p => new THREE.Vector2(...p))));
    const mu = new THREE.Mesh(new THREE.ExtrudeGeometry(muro, { depth: t, bevelEnabled: false }), M.conc); G.add(mu);
    for (let i = 1; i <= d.nb; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, d.a, 6), M.metal); b.position.set(-d.b / 2 + d.b * i / (d.nb + 1), .15 + d.a / 2, t / 2); G.add(b); }
    const Lc = Math.max(3, d.b * 5), ca = caja3(d.b, d.a * .8, Lc, M.agua); ca.position.set(0, .15 + d.a * .4, t + Lc / 2); G.add(ca);
    [-1, 1].forEach(s => { const p = caja3(.15, d.a + .4, Lc, M.conc); p.position.set(s * (d.b / 2 + .075), (d.a + .4) / 2, t + Lc / 2); G.add(p); });
    const so = caja3(Lr, .1, Rw + Lc + 2, M.pasto); so.position.set(0, -.25, (Lc - Rw) / 2); so.userData.nofit = 1; G.add(so);
    return G;
  }
};

/* Visor 3D liviano: girar con un dedo, acercar con dos o con la rueda. Se mantiene vivo entre recálculos. */
const Est = {
  el: null, id: null, rd: null,
  mostrar(c, v, r, sal) {
    const f = MODELOS[c.id]; let d = null; try { d = f && f(v, r); } catch (e) { d = null; }
    if (!d) { this.cerrar(); return; }
    if (this.id !== c.id || !this.el) { this.cerrar(); this.crear(c.id); }
    sal.insertBefore(this.el, $('#gs', sal)); this.d = d; $('.m2', this.el).innerHTML = E2[d.t](d); $('.mtx', this.el).textContent = EST_TXT[d.t];
    if (this.modo === '3d') { clearTimeout(this.t); this.t = setTimeout(() => this.poner3(), 180); }
  },
  crear(id) {
    this.id = id; this.modo = this.modo || '2d'; const el = this.el = document.createElement('div'); el.className = 't pila modelo';
    el.innerHTML = `<div class="fila entre wrap"><h2>Modelo de la estructura</h2><div class="seg" role="group" aria-label="Vista"><button data-mv="2d" aria-pressed="${this.modo === '2d'}">2D</button><button data-mv="3d" aria-pressed="${this.modo === '3d'}">3D</button></div></div><p class="mini mut mtx"></p><div class="m2"></div><div class="m3" hidden><canvas aria-label="Modelo 3D de la estructura"></canvas><p class="mini mut">Gira con un dedo y acerca con dos. A escala, con tus datos.</p></div>`;
    $$('[data-mv]', el).forEach(b => b.onclick = () => { this.modo = b.dataset.mv; $$('[data-mv]', el).forEach(x => x.setAttribute('aria-pressed', x === b)); $('.m2', el).hidden = this.modo !== '2d'; $('.m3', el).hidden = this.modo !== '3d'; if (this.modo === '3d') this.poner3(); });
    $('.m2', el).hidden = this.modo !== '2d'; $('.m3', el).hidden = this.modo !== '3d';
  },
  iniciar3() {
    if (this.rd) return true; if (typeof THREE === 'undefined') return false; const cv = $('.m3 canvas', this.el); let rd; try { rd = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { $('.m3 p', this.el).textContent = 'Tu dispositivo no puede mostrar el modelo 3D. Usa la vista 2D.'; return false; }
    this.rd = rd; rd.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); const es = this.es = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(38, 1, .05, 5000);
    es.add(new THREE.HemisphereLight('#eaf4ff', '#6b5a44', 1.6)); const l = new THREE.DirectionalLight('#fff3dd', 1.8); l.position.set(5, 9, 6); es.add(l);
    this.orb = { th: .7, ph: .95, r: 10 }; const pt = new Map(); let d0 = 0;
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 2) { const [a, b] = [...pt.values()]; d0 = Math.hypot(a[0] - b[0], a[1] - b[1]); } });
    cv.addEventListener('pointermove', e => { if (!pt.has(e.pointerId)) return; const p = pt.get(e.pointerId); if (pt.size === 1) { this.orb.th -= (e.clientX - p[0]) * .008; this.orb.ph = cl(this.orb.ph - (e.clientY - p[1]) * .006, .15, 1.52); } pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 2) { const [a, b] = [...pt.values()], dd = Math.hypot(a[0] - b[0], a[1] - b[1]); if (d0) this.orb.r = cl(this.orb.r * d0 / dd, this.r0 * .25, this.r0 * 3); d0 = dd; } this.dib(); });
    const fin = e => { pt.delete(e.pointerId); d0 = 0; }; cv.addEventListener('pointerup', fin); cv.addEventListener('pointercancel', fin);
    cv.addEventListener('wheel', e => { e.preventDefault(); this.orb.r = cl(this.orb.r * Math.exp(e.deltaY * .001), this.r0 * .25, this.r0 * 3); this.dib(); }, { passive: false });
    this.ro = new ResizeObserver(() => this.dib()); this.ro.observe(cv); return true;
  },
  poner3() {
    if (!this.el || !this.d || !this.iniciar3()) return; if (this.g) { this.es.remove(this.g); this.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); }
    this.g = E3[this.d.t](this.d, MAT()); this.es.add(this.g); const b = new THREE.Box3(); this.g.children.forEach(o => { if (!o.userData.nofit) b.expandByObject(o); }); const sf = b.getBoundingSphere(new THREE.Sphere()); this.c = sf.center; const asp = Math.min(1, (this.rd.domElement.clientWidth || 1) / (this.rd.domElement.clientHeight || 1)); this.r0 = sf.radius / Math.sin(19 * Math.PI / 180) / Math.max(.6, asp) * 1.02; this.orb.r = this.r0; this.dib();
  },
  dib() {
    if (!this.rd || !this.g) return; const cv = this.rd.domElement, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; this.rd.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    const o = this.orb, c = this.c; this.cam.position.set(c.x + o.r * Math.sin(o.ph) * Math.sin(o.th), c.y + o.r * Math.cos(o.ph), c.z + o.r * Math.sin(o.ph) * Math.cos(o.th)); this.cam.lookAt(c); this.rd.render(this.es, this.cam);
  },
  cerrar() {
    if (this.rd) { if (this.g) this.g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }); this.rd.dispose(); if (this.rd.forceContextLoss) this.rd.forceContextLoss(); if (this.ro) this.ro.disconnect(); }
    this.rd = null; this.g = null; this.el = null; this.id = null; this.d = null;
  }
};
