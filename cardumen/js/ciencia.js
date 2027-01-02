/* Motor científico: funciones puras, sin interfaz. Unidades indicadas en cada función. */
'use strict';
const Q = {
  /* --- agua --- */
  pKa: T => 0.09018 + 2729.92 / (T + 273.2),                                    // Emerson et al. 1975 (273,2 como en sus tablas y en el procedimiento FDEP)
  fNH3: (T, pH) => 1 / (1 + 10 ** (Q.pKa(T) - pH)),
  presion: h => (1 - 2.25577e-5 * h) ** 5.25588,                                  // atm, atmósfera estándar
  odSat(T, S = 0, h = 0) {                                                       // mg/L, Benson y Krause
    const K = T + 273.15, P = Q.presion(h);
    const C = Math.exp(-139.34411 + 1.575701e5 / K - 6.642308e7 / K ** 2 + 1.2438e10 / K ** 3 - 8.621949e11 / K ** 4 - S * (0.017674 - 10.754 / K + 2140.7 / K ** 2));
    const w = Math.exp(11.8571 - 3840.70 / K - 216961 / K ** 2), th = 0.000975 - 1.426e-5 * T + 6.436e-8 * T * T;
    return C * P * ((1 - w / P) * (1 - th * P)) / ((1 - w) * (1 - th));
  },
  /* Corrección salina del pKa del amonio (Khoo et al. 1977; procedimiento FDEP): I = fuerza iónica molal */
  ionS: S => 19.9273 * S / (1000 - 1.005109 * S),
  pKaS: (T, S) => Q.pKa(T) + (0.1552 - 0.0003142 * T) * Q.ionS(S),
  fNH3s: (T, pH, S) => 1 / (1 + 10 ** (Q.pKaS(T, S) - pH)),
  /* Corrección por presión común a Benson-Krause y Garcia-Gordon; P en atm */
  corrP(C, T, P) { const K = T + 273.15, w = Math.exp(11.8571 - 3840.70 / K - 216961 / K ** 2), th = 0.000975 - 1.426e-5 * T + 6.436e-8 * T * T; return C * P * ((1 - w / P) * (1 - th * P)) / ((1 - w) * (1 - th)); },
  /* Garcia y Gordon (1992), ajuste combinado de Benson-Krause en ml/L; 1 ml de O2 = 1,42905 mg */
  odSatGG(T, S = 0, P = 1) {
    const Ts = Math.log((298.15 - T) / (273.15 + T)), A = [2.00907, 3.22014, 4.0501, 4.94457, -0.256847, 3.88767], B = [-6.24523e-3, -7.37614e-3, -1.0341e-2, -8.17083e-3];
    const ln = A[0] + A[1] * Ts + A[2] * Ts ** 2 + A[3] * Ts ** 3 + A[4] * Ts ** 4 + A[5] * Ts ** 5 + S * (B[0] + B[1] * Ts + B[2] * Ts ** 2 + B[3] * Ts ** 3) - 4.88682e-7 * S * S;
    return Q.corrP(Math.exp(ln) * 1.42905, T, P);
  },
  odSatP(T, S, P) { const K = T + 273.15; return Q.corrP(Math.exp(-139.34411 + 1.575701e5 / K - 6.642308e7 / K ** 2 + 1.2438e10 / K ** 3 - 8.621949e11 / K ** 4 - S * (0.017674 - 10.754 / K + 2140.7 / K ** 2)), T, P); },
  /* Factores de fricción explícitos */
  fSJ: (Re, rr) => Re < 2300 ? 64 / Re : 0.25 / Math.log10(rr / 3.7 + 5.74 / Re ** 0.9) ** 2,           // Swamee y Jain (1976)
  fHa: (Re, rr) => Re < 2300 ? 64 / Re : 1 / (-1.8 * Math.log10((rr / 3.7) ** 1.11 + 6.9 / Re)) ** 2,  // Haaland (1983)
  /* Hazen-Williams en SI: V = 0,849·C·R^0,63·S^0,54 → pendiente de energía */
  sHW: (V, D, C) => (V / (0.849 * C * (D / 4) ** 0.63)) ** (1 / 0.54),
  co2: (alc, pH, T) => { const K = T + 273.15, pK1 = 3404.71 / K + 0.032786 * K - 14.8435; return alc / 50 * 44.01 * 10 ** (pK1 - pH); }, // mg/L; alc mg/L CaCO3
  nu: T => 1.79e-6 / (1 + 0.03368 * T + 0.000221 * T * T),                        // m²/s viscosidad cinemática
  /* --- población y crecimiento --- */
  tce: (wi, wf, t) => 100 * Math.log(wf / wi) / t,
  tgc: (wi, wf, gd) => 1000 * (Math.cbrt(wf) - Math.cbrt(wi)) / gd,
  wTgc: (wi, c, gd) => (Math.cbrt(wi) + c * gd / 1000) ** 3,
  K: (w, l) => 100 * w / l ** 3,
  /* --- hidráulica --- */
  friccion(Re, rr) {                                                              // Colebrook-White por Newton-Raphson
    if (Re < 2300) return { f: 64 / Math.max(Re, 1e-9), n: 0 };
    let x = -1.8 * Math.log10((rr / 3.7) ** 1.11 + 6.9 / Re), n = 0;                // x = 1/√f, inicio de Haaland
    for (; n < 30; n++) { const a = rr / 3.7 + 2.51 * x / Re, F = x + 2 * Math.log10(a), d = 1 + 2 / Math.LN10 * (2.51 / Re) / a, dx = F / d; x -= dx; if (Math.abs(dx) < 1e-10) break; }
    return { f: 1 / (x * x), n: n + 1 };
  },
  perdidas(Qm, D, L, e, k, T = 20) {                                              // Qm m³/s, D m
    const A = Math.PI * D * D / 4, V = Qm / A, Re = V * D / Q.nu(T), { f } = Q.friccion(Re, e / D), hv = V * V / 19.62;
    return { V, Re, f, hf: f * L / D * hv, hm: k * hv };
  },
  stokes: (dmm, Gs, T) => 9.81 * (Gs - 1) * (dmm / 1000) ** 2 / (18 * Q.nu(T)),     // m/s
  /* --- clima --- */
  Ra(lat, mes) {                                                                  // mm/día equivalentes, FAO-56
    const J = Math.round(30.4 * mes - 15), f = lat * Math.PI / 180, dr = 1 + .033 * Math.cos(2 * Math.PI * J / 365), de = .409 * Math.sin(2 * Math.PI * J / 365 - 1.39);
    const ws = Math.acos(lim(-Math.tan(f) * Math.tan(de), -1, 1));
    return 37.586 * dr * (ws * Math.sin(f) * Math.sin(de) + Math.cos(f) * Math.cos(de) * Math.sin(ws)) * .408;
  },
  et0: (tmax, tmin, Ra) => .0023 * Ra * ((tmax + tmin) / 2 + 17.8) * Math.sqrt(Math.max(0, tmax - tmin)),
  /* --- estadística --- */
  media: a => a.reduce((s, x) => s + x, 0) / a.length,
  de: a => { const m = Q.media(a); return a.length < 2 ? 0 : Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1)); },
  regr(x, y) {
    const mx = Q.media(x), my = Q.media(y); let sxy = 0, sxx = 0, syy = 0;
    x.forEach((v, i) => { sxy += (v - mx) * (y[i] - my); sxx += (v - mx) ** 2; syy += (y[i] - my) ** 2; });
    const b = sxy / sxx; return { b, a: my - b * mx, r2: syy ? sxy * sxy / (sxx * syy) : 1, sb: Math.sqrt(Math.max(0, syy - b * sxy) / (x.length - 2) / sxx) };
  },
  lnG(z) { const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, .001208650973866179, -5.395239384953e-6]; let y = z, t = z + 5.5; t -= (z + .5) * Math.log(t); let s = 1.000000000190015; c.forEach(k => s += k / ++y); return -t + Math.log(2.5066282746310005 * s / z); },
  betaI(x, a, b) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    const bt = Math.exp(Q.lnG(a + b) - Q.lnG(a) - Q.lnG(b) + a * Math.log(x) + b * Math.log(1 - x));
    const cf = (x, a, b) => { let c = 1, d = 1 / (1 - (a + b) * x / (a + 1) || 1e-30), h = d; for (let m = 1; m < 300; m++) { const m2 = 2 * m; let n = m * (b - m) * x / ((a - 1 + m2) * (a + m2)); d = 1 / ((1 + n * d) || 1e-30); c = (1 + n / c) || 1e-30; h *= d * c; n = -(a + m) * (a + b + m) * x / ((a + m2) * (a + 1 + m2)); d = 1 / ((1 + n * d) || 1e-30); c = (1 + n / c) || 1e-30; const k = d * c; h *= k; if (Math.abs(k - 1) < 1e-12) break; } return h; };
    return x < (a + 1) / (a + b + 2) ? bt * cf(x, a, b) / a : 1 - bt * cf(1 - x, b, a) / b;
  },
  pF: (F, a, b) => F <= 0 ? 1 : Q.betaI(b / (b + a * F), b / 2, a / 2),
  pT: (t, v) => Q.betaI(v / (v + t * t), v / 2, .5),                                // bilateral
  tCrit(v, p = .05) { let a = 0, b = 1000; for (let i = 0; i < 80; i++) { const m = (a + b) / 2; Q.pT(m, v) > p ? a = m : b = m; } return (a + b) / 2; },
  Phi(z) { const t = 1 / (1 + .5 * Math.abs(z) / Math.SQRT2), x = Math.abs(z) / Math.SQRT2; const r = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); return z >= 0 ? 1 - r / 2 : r / 2; },
  pChi2_1: x => 2 * (1 - Q.Phi(Math.sqrt(x))),
  anova(gs) {
    const N = gs.flat().length, k = gs.length, m = Q.media(gs.flat()); let e = 0, d = 0;
    gs.forEach(g => { const mg = Q.media(g); e += g.length * (mg - m) ** 2; g.forEach(x => d += (x - mg) ** 2); });
    const ce = e / (k - 1), cd = d / (N - k), F = ce / cd; return { e, d, k1: k - 1, k2: N - k, ce, cd, F, p: cd === 0 ? (e > 0 ? 0 : 1) : Q.pF(F, k - 1, N - k) };
  },
  /* Probit por máxima verosimilitud (mínimos cuadrados reponderados), con corrección de Abbott */
  probit(d) {                                                                     // [{c,n,m}] ; c=0 es control
    const ctl = d.filter(x => x.c === 0), p0 = ctl.length ? ctl.reduce((s, x) => s + x.m, 0) / ctl.reduce((s, x) => s + x.n, 0) : 0;
    const q = d.filter(x => x.c > 0).map(x => ({ x: Math.log10(x.c), c: x.c, n: x.n, p: lim((x.m / x.n - p0) / (1 - p0), 0, 1) }));
    const parc = q.filter(v => v.p > 0 && v.p < 1);
    const sk = Q.karber(q);
    if (q.length < 3 || !parc.length) return { ok: false, p0, q, sk };
    let a, b; { const z = q.map(v => Q.inv(lim(v.p, .01, .99))), r = Q.regr(q.map(v => v.x), z); a = r.a; b = r.b; }
    let sw, sx, sxx;
    for (let it = 0; it < 200; it++) {
      sw = sx = sxx = 0; let sy = 0, sxy = 0;
      q.forEach(v => { const e = lim(a + b * v.x, -6, 6), P = lim(Q.Phi(e), 1e-9, 1 - 1e-9), f = Math.exp(-e * e / 2) / 2.506628, w = v.n * f * f / (P * (1 - P)), y = e + (v.p - P) / f; sw += w; sx += w * v.x; sxx += w * v.x * v.x; sy += w * y; sxy += w * v.x * y; });
      const dn = sw * sxx - sx * sx, nb = (sw * sxy - sx * sy) / dn, na = (sy - nb * sx) / sw, dl = Math.abs(nb - b) + Math.abs(na - a); a = na; b = nb; if (dl < 1e-10) break;
    }
    if (!(b > 0)) return { ok: false, p0, q, sk };
    const mu = -a / b, xm = sx / sw, Sxx = sxx - sx * sx / sw, chi = q.reduce((s, v) => { const P = lim(Q.Phi(a + b * v.x), 1e-9, 1 - 1e-9); return s + v.n * (v.p - P) ** 2 / (P * (1 - P)); }, 0), gl = q.length - 2;
    const es = Math.sqrt((1 / sw + (mu - xm) ** 2 / Sxx) / (b * b)), L = p => 10 ** ((Q.inv(p) - a) / b);
    return { ok: true, a, b, p0, q, sk, cl50: 10 ** mu, lo: 10 ** (mu - 1.96 * es), hi: 10 ** (mu + 1.96 * es), L, chi, gl };
  },
  /* Logit por máxima verosimilitud (IRLS), con la misma corrección de Abbott */
  logit(d) {
    const ctl = d.filter(x => x.c === 0), p0 = ctl.length ? ctl.reduce((s, x) => s + x.m, 0) / ctl.reduce((s, x) => s + x.n, 0) : 0;
    const q = d.filter(x => x.c > 0).map(x => ({ x: Math.log10(x.c), c: x.c, n: x.n, p: lim((x.m / x.n - p0) / (1 - p0), 0, 1) }));
    if (q.length < 3 || !q.some(v => v.p > 0 && v.p < 1)) return { ok: false, p0, q };
    const lg = p => Math.log(p / (1 - p)); let { a, b } = Q.regr(q.map(v => v.x), q.map(v => lg(lim(v.p, .01, .99)))); let sw, sx, sxx;
    for (let it = 0; it < 200; it++) {
      sw = sx = sxx = 0; let sy = 0, sxy = 0;
      q.forEach(v => { const e = lim(a + b * v.x, -30, 30), P = lim(1 / (1 + Math.exp(-e)), 1e-9, 1 - 1e-9), w = v.n * P * (1 - P), y = e + (v.p - P) / (P * (1 - P)); sw += w; sx += w * v.x; sxx += w * v.x * v.x; sy += w * y; sxy += w * v.x * y; });
      const dn = sw * sxx - sx * sx, nb = (sw * sxy - sx * sy) / dn, na = (sy - nb * sx) / sw, dl = Math.abs(nb - b) + Math.abs(na - a); a = na; b = nb; if (dl < 1e-10) break;
    }
    if (!(b > 0)) return { ok: false, p0, q };
    const mu = -a / b, xm = sx / sw, Sxx = sxx - sx * sx / sw, es = Math.sqrt((1 / sw + (mu - xm) ** 2 / Sxx) / (b * b)), L = p => 10 ** ((Math.log(p / (1 - p)) - a) / b);
    const chi = q.reduce((s, v) => { const P = lim(1 / (1 + Math.exp(-(a + b * v.x))), 1e-9, 1 - 1e-9); return s + v.n * (v.p - P) ** 2 / (P * (1 - P)); }, 0);
    return { ok: true, a, b, p0, q, cl50: 10 ** mu, lo: 10 ** (mu - 1.96 * es), hi: 10 ** (mu + 1.96 * es), L, chi, gl: q.length - 2, F: x => 1 / (1 + Math.exp(-(a + b * x))) };
  },
  /* Distribución del rango estudentizado (Tukey) por integración numérica */
  pRango(w, k) { if (w <= 0) return 0; const f = z => Math.exp(-z * z / 2) / 2.5066282746 * (Q.Phi(z) - Q.Phi(z - w)) ** (k - 1); let s = 0; const a = -8, b = 8, n = 400, h = (b - a) / n; for (let i = 0; i <= n; i++) s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * f(a + i * h); return Math.min(1, k * s * h / 3); },
  /* Tabla de pRango cada 0.05 con interpolación cúbica: la misma precisión (error < 1e-7) sin repetir millones de evaluaciones */
  tRango(k) { const T = Q._tr = Q._tr || {}; return T[k] || (T[k] = Array.from({ length: 284 }, (_, i) => Q.pRango((i - 1) * 0.05, k))); },
  iRango(w, T) { if (w <= 0) return 0; if (w >= 14) return 1; const x = w / 0.05, i = Math.floor(x), t = x - i, a = T[i], b = T[i + 1], c = T[i + 2], d = T[i + 3]; return b + t * ((c - a) / 2 + t * (a - 2.5 * b + 2 * c - d / 2 + t * ((d - a) / 2 + 1.5 * (b - c)))); },
  pTukey(q, k, v) {
    if (q <= 0) return 0; if (v > 5000) return Q.pRango(q, k); const T = Q.tRango(k);
    const lc = Math.log(v) * v / 2 - Q.lnG(v / 2) - (v / 2 - 1) * Math.LN2, g = s => Math.exp(lc + (v - 1) * Math.log(s) - v * s * s / 2);
    const hi = 1 + 8 / Math.sqrt(v), lo = Math.max(1e-6, 1 - 8 / Math.sqrt(v)), n = 300, h = (hi - lo) / n; let s = 0;
    for (let i = 0; i <= n; i++) { const x = lo + i * h; s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * g(x) * Q.iRango(q * x, T); } return Math.min(1, s * h / 3);
  },
  qTukey(p, k, v) { let a = 0, b = 50; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; Q.pTukey(m, k, v) < p ? a = m : b = m; } return (a + b) / 2; },
  inv(p) { let a = -8, b = 8; for (let i = 0; i < 70; i++) { const m = (a + b) / 2; Q.Phi(m) < p ? a = m : b = m; } return (a + b) / 2; },
  karber(q) {                                                                     // Spearman-Karber con respuesta monótona
    const v = [...q].sort((a, b) => a.x - b.x); if (v.length < 2) return null; const p = v.map(x => x.p);
    for (let k = 0; k < p.length; k++) for (let i = 1; i < p.length; i++) if (p[i] < p[i - 1]) { const n1 = v[i - 1].n, n2 = v[i].n, m = (p[i] * n2 + p[i - 1] * n1) / (n1 + n2); p[i] = p[i - 1] = m; }
    if (p[0] > 0 || p[p.length - 1] < 1) return null; let s = 0; for (let i = 1; i < p.length; i++) s += (p[i] - p[i - 1]) * (v[i].x + v[i - 1].x) / 2; return 10 ** s;
  },
  /* --- nutrición: programación lineal (mínimo costo) por símplex de dos fases ---
     min c·x ; filas {a:[...], s:'<='|'>='|'=', b} ; x>=0 */
  simplex(c, filas) {
    const n = c.length, m = filas.length, F = filas.map(f => f.b < 0 ? { a: f.a.map(v => -v), s: f.s === '<=' ? '>=' : f.s === '>=' ? '<=' : '=', b: -f.b } : f);
    const h = F.filter(f => f.s !== '=').length, ar = F.filter(f => f.s !== '<=').length, tot = n + h + ar, T = [], base = []; let ih = n, ia = n + h;
    F.forEach(f => { const r = new Array(tot + 1).fill(0); f.a.forEach((v, j) => r[j] = v); r[tot] = f.b; if (f.s === '<=') { r[ih] = 1; base.push(ih++); } else { if (f.s === '>=') r[ih++] = -1; r[ia] = 1; base.push(ia++); } T.push(r); });
    const correr = (co, lm) => {
      for (let it = 0; it < 500; it++) {
        let e = -1; for (let j = 0; j < lm; j++) { let r = co[j]; for (let i = 0; i < m; i++) r -= co[base[i]] * T[i][j]; if (r < -1e-9) { e = j; break; } }
        if (e < 0) return true; let s = -1, mn = Infinity;
        for (let i = 0; i < m; i++) if (T[i][e] > 1e-9) { const q = T[i][tot] / T[i][e]; if (q < mn - 1e-12 || (Math.abs(q - mn) < 1e-12 && base[i] < base[s])) { mn = q; s = i; } }
        if (s < 0) return false; const p = T[s][e]; for (let j = 0; j <= tot; j++) T[s][j] /= p;
        for (let i = 0; i < m; i++) if (i !== s && T[i][e]) { const k = T[i][e]; for (let j = 0; j <= tot; j++) T[i][j] -= k * T[s][j]; } base[s] = e;
      } return false;
    };
    const c1 = new Array(tot).fill(0); for (let j = n + h; j < tot; j++) c1[j] = 1; correr(c1, tot);
    if (base.reduce((s, b, i) => s + (b >= n + h ? T[i][tot] : 0), 0) > 1e-6) return null;
    const c2 = new Array(tot).fill(0); c.forEach((v, j) => c2[j] = v); for (let j = n + h; j < tot; j++) c2[j] = 1e9;
    if (!correr(c2, n + h)) return null; const x = new Array(n).fill(0); base.forEach((b, i) => { if (b < n) x[b] = T[i][tot]; }); return x;
  }
};
/* Integrador de Runge-Kutta 4 para las simulaciones */
function rk4(f, y, t0, t1, n, cada = 1) {
  const h = (t1 - t0) / n, o = [[t0, ...y]]; let t = t0;
  const s = (a, b, k) => a.map((v, i) => v + b[i] * k);
  for (let i = 1; i <= n; i++) { const a = f(t, y), b = f(t + h / 2, s(y, a, h / 2)), c = f(t + h / 2, s(y, b, h / 2)), d = f(t + h, s(y, c, h)); y = y.map((v, j) => Math.max(0, v + h / 6 * (a[j] + 2 * b[j] + 2 * c[j] + d[j]))); t = t0 + i * h; if (i % cada === 0 || i === n) o.push([t, ...y]); }
  return o;
}
