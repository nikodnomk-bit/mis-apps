/* Gráficos SVG propios: líneas, barras y medidor. Un solo eje Y, cursor con lectura y tabla equivalente. */
'use strict';
function marcas(a, b, n = 5) {
  if (!(b > a)) { b = a + 1; }
  const s = (b - a) / n, p = 10 ** Math.floor(Math.log10(s)), m = [1, 2, 2.5, 5, 10].find(k => k * p >= s * .999) * p, o = [];
  for (let v = Math.ceil(a / m - 1e-9) * m; v <= b + m * 1e-6; v += m) o.push(+v.toPrecision(12));
  return o;
}
const corto = v => { const a = Math.abs(v); return a >= 1e6 ? nf(v / 1e6, 1) + ' M' : a >= 1e4 ? nf(v / 1e3, 1) + ' k' : nf(v, a >= 100 ? 0 : a >= 1 ? 1 : 3); };
const colS = i => `var(--c${i % 8 + 1})`;

const G = {
  montar(nodo, pintar) {
    let w0 = 0;
    const f = () => { const w = Math.round(nodo.clientWidth); if (w && w !== w0) { w0 = w; pintar(w); } };
    if (window.ResizeObserver) new ResizeObserver(f).observe(nodo); else addEventListener('resize', f);
    requestAnimationFrame(f);
  },
  tabla(cab, filas) {
    return `<details class="mini"><summary class="mut">Ver como tabla</summary><div class="tw"><table class="tabla"><tr>${cab.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${filas.map(f => `<tr>${f.map(c => `<td>${typeof c === 'number' ? nf(c) : esc(c)}</td>`).join('')}</tr>`).join('')}</table></div></details>`;
  },

  /* o: {t, x, y, series:[{n,p:[[x,y]],d(ash),pts(solo puntos),area}], bandas:[{a,b,n}], vl:[{x,n}], hl:[{y,n}], logx, y0, alto} */
  linea(o) {
    const el = document.createElement('div'); el.className = 'gr';
    const ser = o.series.filter(s => s.p.length), col = s => colS(s.c != null ? s.c : o.series.indexOf(s));
    const tx = v => o.logx ? Math.log10(v) : v;
    const xs = ser.flatMap(s => s.p.map(p => tx(p[0]))), ys = ser.flatMap(s => s.p.map(p => p[1])).filter(isFinite);
    (o.hl || []).forEach(h => ys.push(h.y));
    let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = o.y0 != null ? o.y0 : Math.min(0, ...ys), y1 = o.y1 != null ? o.y1 : Math.max(...ys);
    if (!isFinite(x0)) { el.innerHTML = '<p class="mut mini">Sin datos para graficar.</p>'; return el; }
    if (x1 === x0) x1 = x0 + 1; if (!(y1 > y0)) y1 = y0 + 1; if (o.y1 == null) y1 += (y1 - y0) * .06;
    const cabeza = (o.t ? `<h3 style="margin-bottom:8px">${esc(o.t)}</h3>` : '') + (ser.length > 1 ? `<div class="ley">${ser.map(s => `<span><i class="${s.d ? 'r' : ''}" style="--k:${col(s)}"></i>${esc(s.n)}</span>`).join('')}</div>` : '');
    const unir = {}; ser.forEach((s, i) => s.p.forEach(p => (unir[p[0]] = unir[p[0]] || [])[i] = p[1]));
    const cl = Object.keys(unir).map(Number).sort((a, b) => a - b), paso = Math.max(1, Math.ceil(cl.length / 40));
    el.innerHTML = cabeza + '<div class="lz" style="position:relative"></div>' + G.tabla([o.x || 'x', ...ser.map(s => s.n)], cl.filter((_, i) => i % paso === 0 || i === cl.length - 1).map(k => [k, ...ser.map((_, i) => unir[k][i] == null ? '—' : unir[k][i])]));
    const lz = $('.lz', el);
    G.montar(lz, W => {
      const H = o.alto || lim(W * .58, 210, 330), mt = 22, mr = 14, mb = 40, ty = marcas(y0, y1, 4).filter(v => v <= y1);
      const ml = Math.max(30, Math.max(...ty.map(v => corto(v).length)) * 6.700 + 12);
      const X = v => ml + (tx(v) - x0) / (x1 - x0) * (W - ml - mr), Y = v => mt + (1 - (v - y0) / (y1 - y0)) * (H - mt - mb);
      const txs = o.logx ? marcas(Math.ceil(x0), Math.floor(x1), 6).filter(Number.isInteger).map(v => 10 ** v) : marcas(x0, x1, W < 420 ? 4 : 7);
      let g = '';
      (o.bandas || []).forEach(b => { const a = Y(lim(b.b, y0, y1)), c = Y(lim(b.a, y0, y1)); if (c - a > 1) g += `<rect x="${ml}" y="${a}" width="${W - ml - mr}" height="${c - a}" fill="var(--good)" opacity=".13"/>` + (c - a > 15 ? `<text x="${W - mr - 5}" y="${a + 13}" text-anchor="end">${esc(b.n || '')}</text>` : ''); });
      ty.forEach(v => g += `<line x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${ml - 7}" y="${Y(v) + 4}" text-anchor="end">${corto(v)}</text>`);
      txs.forEach(v => { const x = X(v); if (x >= ml - 1 && x <= W - mr + 1) g += `<text x="${x}" y="${H - mb + 17}" text-anchor="middle">${corto(v)}</text>`; });
      g += `<text x="${ml}" y="11">${esc(o.y || '')}</text><text x="${W - mr}" y="${H - 5}" text-anchor="end">${esc(o.x || '')}</text>`;
      (o.hl || []).forEach(h => g += `<line x1="${ml}" x2="${W - mr}" y1="${Y(h.y)}" y2="${Y(h.y)}" stroke="var(--ink2)" stroke-dasharray="4 4"/><text class="f" x="${W - mr - 3}" y="${Y(h.y) - 5}" text-anchor="end">${esc(h.n)}</text>`);
      (o.vl || []).forEach(v => { if (!isFinite(v.x) || tx(v.x) < x0 || tx(v.x) > x1) return; const x = X(v.x), d = x > W * .62; g += `<line x1="${x}" x2="${x}" y1="${mt}" y2="${H - mb}" stroke="var(--ink2)" stroke-dasharray="4 4"/><text class="f" x="${x + (d ? -6 : 6)}" y="${mt + 11}" text-anchor="${d ? 'end' : 'start'}">${esc(v.n)}</text>`; });
      ser.forEach(s => {
        const p = s.p.filter(q => isFinite(q[1])).map(q => [X(q[0]), Y(lim(q[1], y0 - (y1 - y0), y1 * 3))]), c = col(s);
        if (s.pts) { g += p.map(q => `<circle cx="${q[0]}" cy="${q[1]}" r="5" fill="${c}" stroke="var(--card)" stroke-width="2"/>`).join(''); return; }
        const d = p.map((q, i) => (i ? 'L' : 'M') + q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('');
        if (s.area && p.length) g += `<path d="${d}L${p[p.length - 1][0]} ${Y(Math.max(0, y0))}L${p[0][0]} ${Y(Math.max(0, y0))}z" fill="${c}" opacity=".11"/>`;
        g += `<path d="${d}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round" ${s.d ? 'stroke-dasharray="6 5"' : ''}/>`;
      });
      const cid = 'c' + uid();
      lz.innerHTML = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img" aria-label="${esc((o.t || o.y || 'Gráfico') + ' según ' + (o.x || ''))}"><defs><clipPath id="${cid}"><rect x="0" y="0" width="${W}" height="${H}"/></clipPath></defs><g clip-path="url(#${cid})">${g}</g><g class="cu"></g></svg><div class="tip" hidden></div>`;
      const sv = $('svg', lz), tp = $('.tip', lz), cu = $('.cu', lz);
      const mover = e => {
        const r = sv.getBoundingClientRect(), px = (e.clientX - r.left) * W / r.width;
        let k = null, dm = 1e9; cl.forEach(v => { const d = Math.abs(X(v) - px); if (d < dm) { dm = d; k = v; } }); if (k == null) return;
        const x = X(k); let puntos = '', filas = '';
        ser.forEach((s, i) => { const v = unir[k][i]; if (v == null || !isFinite(v)) return; puntos += `<circle cx="${x}" cy="${Y(lim(v, y0, y1))}" r="5" fill="${col(s)}" stroke="var(--card)" stroke-width="2"/>`; filas += `<div><i style="--k:${col(s)}"></i>${esc(s.n)}<b>${nf(v)}</b></div>`; });
        cu.innerHTML = `<line x1="${x}" x2="${x}" y1="${mt}" y2="${H - mb}" stroke="var(--ink2)" stroke-width="1"/>${puntos}`;
        tp.innerHTML = `<div style="opacity:.75">${esc(o.x || 'x')}: ${nf(k)}</div>${filas}`; tp.hidden = false;
        const tw = tp.offsetWidth; tp.style.transform = `translate(${lim(x + (x > W / 2 ? -tw - 12 : 12), 0, Math.max(0, W - tw))}px,${mt}px)`;
      };
      sv.onpointermove = mover; sv.onpointerdown = mover; sv.onpointerleave = () => { tp.hidden = true; cu.innerHTML = ''; };
    });
    return el;
  },

  /* Barras horizontales: o:{t,u,d:[{n,v,s(estado),lo,hi}],max} */
  barras(o) {
    const el = document.createElement('div'); el.className = 'gr';
    const mx = o.max || Math.max(...o.d.map(d => Math.abs(d.v)), 1e-9) * 1.02;
    el.innerHTML = (o.t ? `<h3 style="margin-bottom:10px">${esc(o.t)}</h3>` : '') + `<div style="display:grid;gap:11px">` + o.d.map((d, i) => `<div><div class="fila entre mini" style="margin-bottom:4px"><span>${esc(d.n)}</span><span class="num fila" style="gap:8px"><b style="font-weight:500">${nf(d.v)} ${esc(d.u || o.u || '')}</b>${d.s ? est(d.s) : ''}</span></div><div style="height:12px;background:var(--line);border-radius:0 4px 4px 0;overflow:hidden" title="${esc(d.n)}: ${nf(d.v)} ${esc(d.u || o.u || '')}"><div style="height:100%;width:${lim(Math.abs(d.v) / mx * 100, 0, 100)}%;border-radius:0 4px 4px 0;background:${d.s ? `var(--${d.s})` : colS(d.c || 0)}"></div></div></div>`).join('') + '</div>';
    return el;
  },

  /* Dona con leyenda: o:{t, d:[{n, v, c}], u, centro} */
  dona(o) {
    const el = document.createElement('div'); el.className = 'gr'; const T = o.d.reduce((s, d) => s + Math.max(0, d.v), 0) || 1; let a0 = -Math.PI / 2;
    const arcs = o.d.filter(d => d.v > 0).map((d, i) => { const a1 = a0 + d.v / T * Math.PI * 2 - (o.d.length > 1 ? .02 : 0), big = a1 - a0 > Math.PI ? 1 : 0, P = (a, r) => `${(80 + r * Math.cos(a)).toFixed(2)} ${(80 + r * Math.sin(a)).toFixed(2)}`, x = `<path d="M${P(a0, 62)}A62 62 0 ${big} 1 ${P(a1, 62)}" fill="none" stroke="${colS(d.c == null ? i : d.c)}" stroke-width="20"/>`; a0 += d.v / T * Math.PI * 2; return x; }).join('');
    el.innerHTML = (o.t ? `<h3 style="margin-bottom:10px">${esc(o.t)}</h3>` : '') + `<div class="fila wrap" style="gap:18px;align-items:center"><svg viewBox="0 0 160 160" style="width:150px;flex:none" role="img" aria-label="${esc(o.t || '')}">${arcs}<text x="80" y="84" text-anchor="middle" style="font-size:22px;fill:var(--ink);font-weight:500">${esc(o.centro != null ? String(o.centro) : nf(T))}</text></svg><div class="pila" style="gap:6px;flex:1;min-width:150px">${o.d.map((d, i) => `<div class="fila entre mini"><span class="fila" style="gap:8px"><i style="width:10px;height:10px;border-radius:50%;background:${colS(d.c == null ? i : d.c)}"></i>${esc(d.n)}</span><span class="num">${nf(d.v)} ${esc(o.u || '')} · ${nf(d.v / T * 100, 0)} %</span></div>`).join('')}</div></div>`;
    return el;
  },

  /* Medidor radial con zonas: o:{v,a,b,z:[[hasta,estado]],n,u} */
  medidor(o) {
    const el = document.createElement('div'); el.className = 'gr';
    const an = v => Math.PI * (1.15 - 1.3 * lim((v - o.a) / (o.b - o.a), 0, 1)), P = (v, r) => [110 + r * Math.cos(an(v)), 104 - r * Math.sin(an(v))];
    const arco = (a, b, r, c, w) => { const p = P(a, r), q = P(b, r), big = (an(a) - an(b)) > Math.PI ? 1 : 0; return `<path d="M${p[0]} ${p[1]}A${r} ${r} 0 ${big} 1 ${q[0]} ${q[1]}" fill="none" stroke="${c}" stroke-width="${w}"/>`; };
    let g = '', d = o.a, es = 'good'; o.z.forEach(([h, s]) => { g += arco(d + (d > o.a ? (o.b - o.a) * .008 : 0), Math.min(h, o.b), 88, `var(--${s})`, 9); if (o.v >= d) es = s; d = h; });
    const a = P(o.v, 74), b = P(o.v, 97);
    el.innerHTML = `<svg viewBox="0 0 220 150" style="max-width:300px;margin:auto" role="img" aria-label="${esc(o.n)} ${nf(o.v)} ${esc(o.u || '')}">${g}<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="var(--ink)" stroke-width="4.500" stroke-linecap="round"/><text x="110" y="103" text-anchor="middle" style="font-size:33px;fill:var(--ink);font-weight:500">${nf(o.v)}</text><text x="110" y="122" text-anchor="middle">${esc(o.u || '')}</text><text x="110" y="143" text-anchor="middle" class="f">${esc(o.n)}: ${ESTADO[es][1].toLowerCase()}</text></svg>`;
    return el;
  }
};
