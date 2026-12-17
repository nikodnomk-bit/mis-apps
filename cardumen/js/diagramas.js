/* Diagramas SVG dibujados a partir de los datos */
'use strict';
const DG = {
  txt: (x, y, t, c = '', a = 'middle') => `<text x="${x}" y="${y}" text-anchor="${a}" class="${c}">${esc(t)}</text>`,
  flecha: (x1, y1, x2, y2, c = 'var(--c1)', f = 1) => { const a = Math.atan2(y2 - y1, x2 - x1), p = (d) => `${x2 - 9 * Math.cos(a + d)} ${y2 - 9 * Math.sin(a + d)}`; return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="2.200" fill="none" class="${f ? 'flu' : ''}"/><path d="M${p(.45)}L${x2} ${y2}L${p(-.45)}" fill="none" stroke="${c}" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/>`; },
  cota: (x1, y1, x2, y2, t, dx = 0, dy = -6) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="var(--ink2)" stroke-width="1"/><circle cx="${x1}" cy="${y1}" r="2.200" fill="var(--ink2)"/><circle cx="${x2}" cy="${y2}" r="2.200" fill="var(--ink2)"/>` + DG.txt((x1 + x2) / 2 + dx, (y1 + y2) / 2 + dy, t, 's'),
  svg: (w, h, g, l) => `<svg class="dg" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(l)}">${g}</svg>`,
  pez: (x, y, s, c = 'var(--acc)') => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c}"><path d="M0 0c8-11 26-12 36-2l9-7v18l-9-7C26 12 8 11 0 0z"/><circle cx="9" cy="-2" r="1.600" fill="var(--card)"/></g>`,

  /* Corte transversal a escala de un estanque trapezoidal */
  estanque(L, A, h, z, bl) {
    const W = 340, at = A, m = 20, e = Math.min((W - 2 * m - 60) / at, 62 / (h + bl)), cx = W / 2, yT = 34, yA = yT + bl * e, yF = yT + (h + bl) * e;
    const sup = at / 2 * e, fon = Math.max((at / 2 - z * h) * e, 3), cor = (at / 2 + z * bl) * e;
    return DG.svg(W, yF + 44, `<path d="M0 ${yT}H${cx - cor}L${cx - fon} ${yF}H${cx + fon}L${cx + cor} ${yT}H${W}V${yF + 22}H0z" fill="var(--c4)" opacity=".32"/>
      <path d="M${cx - sup} ${yA}L${cx - fon} ${yF}H${cx + fon}L${cx + sup} ${yA}z" fill="var(--c1)" opacity=".5"/><path d="M${cx - sup} ${yA}H${cx + sup}" stroke="var(--c1)" stroke-width="2"/>
      ${DG.pez(cx - 22, (yA + yF) / 2, Math.min(.7, h * e / 34))}${DG.cota(cx - sup, yA - 9, cx + sup, yA - 9, nf(A) + ' m de espejo', 0, -8)}${DG.cota(cx + fon + 12 > W - 60 ? W - 60 : cx, yA, cx, yF, '', 0)}${DG.txt(cx + 8, (yA + yF) / 2 + 4, nf(h) + ' m', 's', 'start')}
      ${DG.txt(W / 2, yF + 17, 'Fondo ' + nf(Math.max(0, A - 2 * z * h)) + ' m · talud ' + nf(z) + ':1 · largo ' + nf(L) + ' m', 's')}`, 'Corte transversal del estanque');
  },
  tanque(D, h) {
    const e = Math.min(190 / D, 96 / h), w = D * e, H = h * e, x = 170 - w / 2, y = 30;
    return DG.svg(340, y + H + 58, `<ellipse cx="170" cy="${y + H}" rx="${w / 2}" ry="${w / 9}" fill="var(--c1)" opacity=".35"/><rect x="${x}" y="${y}" width="${w}" height="${H}" fill="var(--c1)" opacity=".35"/><ellipse cx="170" cy="${y}" rx="${w / 2}" ry="${w / 9}" fill="var(--c1)" opacity=".6"/>
      <path d="M${x} ${y}V${y + H}A${w / 2} ${w / 9} 0 0 0 ${x + w} ${y + H}V${y}" fill="none" stroke="var(--ink2)" stroke-width="2"/>${DG.pez(150, y + H / 2, .8)}${DG.pez(190, y + H / 2 + 14, .55, 'var(--acc2)')}
      ${DG.cota(x + w + 14, y, x + w + 14, y + H, nf(h) + ' m', 26, 4)}${DG.txt(170, y + H + w / 9 + 22, 'Ø ' + nf(D) + ' m', 's')}`, 'Tanque circular');
  },
  /* Circuito RAS: componentes pulsables (data-k) */
  ras(r) {
    const c = (k, x, y, w, t, s, col) => `<g class="sel" data-k="${k}" tabindex="0" role="button" aria-label="${t}"><rect x="${x}" y="${y}" width="${w}" height="56" rx="14" fill="var(--card2)" stroke="${col}" stroke-width="2"/>${DG.txt(x + w / 2, y + 25, t)}${DG.txt(x + w / 2, y + 42, s, 's')}</g>`;
    return DG.svg(360, 300, `${DG.flecha(118, 46, 224, 46)}${DG.flecha(292, 76, 292, 116)}${DG.flecha(292, 178, 292, 222)}${DG.flecha(232, 250, 130, 250)}${DG.flecha(68, 222, 68, 178)}${DG.flecha(68, 116, 68, 78)}
      ${c('tanque', 14, 18, 104, 'Tanque', r.v, 'var(--c1)')}${c('solidos', 228, 18, 118, 'Sólidos', r.s, 'var(--c4)')}${c('bombeo', 228, 120, 118, 'Bombeo', r.q, 'var(--c7)')}${c('biofiltro', 228, 222, 118, 'Biofiltro', r.b, 'var(--c6)')}${c('gases', 14, 222, 116, 'Desgasificador', r.c, 'var(--c3)')}${c('oxigeno', 14, 120, 108, 'O₂ y UV', r.o, 'var(--c8)')}
      ${[0, 1, 2].map(i => `<circle class="bur" style="animation-delay:${i * .8}s" cx="${176 + i * 9}" cy="166" r="${3 + i}" fill="none" stroke="var(--c1)" stroke-width="1.500"/>`).join('')}${DG.txt(178, 196, 'Toca un componente', 's')}`, 'Circuito de recirculación');
  },
  nitrogeno: () => DG.svg(360, 250, (() => {
    const n = (k, x, y, t, s, c) => `<g class="sel" data-k="${k}" tabindex="0" role="button" aria-label="${s}"><circle cx="${x}" cy="${y}" r="36" fill="var(--card2)" stroke="${c}" stroke-width="2.500"/>${DG.txt(x, y + 1, t)}${DG.txt(x, y + 16, s, 's')}</g>`;
    return `${DG.flecha(92, 64, 138, 64, 'var(--c2)')}${DG.flecha(216, 64, 268, 64, 'var(--c8)')}${DG.flecha(304, 102, 304, 146, 'var(--c6)')}${DG.flecha(266, 186, 218, 186, 'var(--c3)')}${DG.flecha(142, 186, 94, 186, 'var(--c1)')}${DG.flecha(56, 148, 56, 104, 'var(--c4)')}
    ${n('alim', 54, 64, 'Proteína', 'alimento', 'var(--c4)')}${n('tan', 178, 64, 'NH₄⁺/NH₃', 'TAN', 'var(--c2)')}${n('no2', 306, 64, 'NO₂⁻', 'nitrito', 'var(--c8)')}${n('no3', 306, 186, 'NO₃⁻', 'nitrato', 'var(--c6)')}${n('n2', 180, 186, 'N₂', 'gas', 'var(--c3)')}${n('algas', 56, 186, 'Algas', 'biomasa', 'var(--c1)')}
    ${DG.txt(114, 48, 'excreción', 's')}${DG.txt(242, 48, 'AOB', 's')}${DG.txt(330, 128, 'NOB', 's')}${DG.txt(242, 172, 'desnitrif.', 's')}`;
  })(), 'Ciclo del nitrógeno en el cultivo'),
  snieszko(h, p, a) {
    const r = v => 30 + v * 5.4;
    return DG.svg(340, 236, `<circle cx="130" cy="92" r="${r(h)}" fill="var(--c1)" opacity=".42"/><circle cx="210" cy="92" r="${r(p)}" fill="var(--c8)" opacity=".42"/><circle cx="170" cy="152" r="${r(a)}" fill="var(--c4)" opacity=".42"/>${DG.txt(108, 84, 'Hospedero')}${DG.txt(232, 84, 'Patógeno')}${DG.txt(170, 180, 'Ambiente')}<circle cx="170" cy="112" r="17" fill="var(--inv)"/><text x="170" y="116" text-anchor="middle" style="fill:var(--inv-ink);font-weight:600">E</text>`, 'Tríada de Snieszko');
  },
  medidas: () => DG.svg(360, 236, `<g transform="translate(0 12)"><g transform="translate(34 98)"><path d="M0 4C30-34 96-50 158-42c40 5 70 24 92 34l40-34c-8 22-8 52 0 76l-40-30c-30 16-70 34-118 34C76 38 26 28 0 4z" fill="var(--acc)" opacity=".85"/><path d="M84-45c18-24 80-26 106 12zM118 37c14 20 34 20 46 0z" fill="var(--acc2)" opacity=".8"/><circle cx="26" cy="-6" r="6" fill="var(--inv)"/><path d="M66-34c12 20 12 46-2 64" fill="none" stroke="var(--inv)" stroke-width="2"/></g>
    ${DG.cota(34, 160, 324, 160, 'Longitud total (LT)', 0, 15)}${DG.cota(34, 188, 284, 188, 'Longitud estándar (LE)', 0, 15)}${DG.cota(34, 26, 104, 26, 'Cabeza')}<path d="M186 56V136" stroke="var(--acc-ink)" stroke-width="1.5"/><text x="193" y="100" style="fill:var(--acc-ink)">Altura</text>${DG.cota(138, 12, 224, 12, 'Base dorsal')}</g>`, 'Medidas morfométricas principales'),
  vertedero(L, h) {
    return DG.svg(340, 168, `<path d="M0 22H70V92H270V22H340V168H0z" fill="var(--ink2)" opacity=".35"/><rect x="70" y="52" width="200" height="40" fill="var(--c1)" opacity=".55"/><path d="M70 92c0 30 8 50 18 76h164c10-26 18-46 18-76z" fill="var(--c1)" opacity=".28"/>${[110, 150, 190, 230].map(x => `<path d="M${x} 96V160" stroke="var(--c1)" stroke-width="2" class="flu"/>`).join('')}${DG.cota(70, 40, 270, 40, 'L = ' + nf(L) + ' m')}${DG.cota(258, 52, 258, 92, '', 0) + DG.txt(250, 76, 'h = ' + nf(h) + ' m', 's', 'end')}`, 'Vertedero rectangular');
  },
  cuenca(k, f) {
    const a = lim(62 * Math.sqrt(f) + 26, 34, 84), b = 100;
    return DG.svg(340, 220, `<path d="M170 ${110 - b}C${170 + a * 1.3} ${110 - b} ${170 + a * 1.25} ${110 + b * .5} 170 ${110 + b}C${170 - a * 1.25} ${110 + b * .5} ${170 - a * 1.3} ${110 - b} 170 ${110 - b}z" fill="var(--c6)" opacity=".24" stroke="var(--c6)" stroke-width="2"/><path d="M170 30c-12 40 14 60 0 92s8 50 0 88M${170 - a * .7} 60C${170 - a * .3} 84 162 92 164 118M${170 + a * .7} 74c-20 22-40 34-58 58" fill="none" stroke="var(--c1)" stroke-width="3" stroke-linecap="round"/>${DG.txt(170 + a + 16, 178, 'Kc ' + nf(k) + ' · Ff ' + nf(f), 's', 'start')}`, 'Esquema de la cuenca');
  },
  tuberia: r => DG.svg(340, 190, `<rect x="10" y="140" width="76" height="34" rx="4" fill="var(--c1)" opacity=".5"/><rect x="252" y="30" width="76" height="34" rx="4" fill="var(--c1)" opacity=".5"/><path d="M48 150V118H110" fill="none" stroke="var(--ink2)" stroke-width="8"/><path d="M130 118H210V24H288V40" fill="none" stroke="var(--ink2)" stroke-width="8"/><path d="M48 150V118H110M130 118H210V24H288V40" fill="none" stroke="var(--c1)" stroke-width="3" class="flu"/><circle cx="120" cy="118" r="18" fill="var(--acc)"/><text x="120" y="122" text-anchor="middle" style="fill:var(--acc-ink);font-weight:600">B</text>${DG.cota(232, 140, 232, 30, 'HT ' + nf(r.h) + ' m', 34, 34)}${DG.txt(152, 138, 'V ' + nf(r.v) + ' m/s', 's', 'start')}${DG.txt(152, 158, 'HDT ' + nf(r.H) + ' m', '', 'start')}`, 'Sistema de bombeo')
};
const INFO_RAS = {
  tanque: ['Tanque', 'La forma circular con entrada tangencial y drenaje central concentra los sólidos por el efecto de flujo secundario. La velocidad de referencia es de 0,5 a 2 longitudes corporales por segundo.'],
  solidos: ['Remoción de sólidos', 'Cerca de 0,25–0,3 kg de sólidos por kg de alimento. Deben salir rápido y enteros: al deshacerse consumen oxígeno y alimentan bacterias heterótrofas que desplazan a las nitrificantes. Sedimentador o vórtice para lo grueso, tamiz de 60–100 µm para lo fino, espumador en agua salada.'],
  bombeo: ['Bombeo', 'Se calcula con la altura dinámica total: desnivel, fricción y accesorios. Deja siempre una unidad de respaldo y alarma por corte de energía.'],
  biofiltro: ['Biofiltro', 'Bacterias oxidantes de amonio (AOB) y de nitrito (NOB) sobre medio con gran superficie. Gastan 4,57 g de O₂ y 7,05–7,14 g de alcalinidad (CaCO₃) por g de N-TAN. Tardan de 3 a 8 semanas en madurar.'],
  gases: ['Desgasificador', 'Cada gramo de O₂ respirado produce cerca de 1,375 g de CO₂. Con oxígeno puro el CO₂ se acumula y baja el pH: requiere columna de goteo con ventilación (G:L entre 5:1 y 10:1).'],
  oxigeno: ['Oxigenación y desinfección', 'Cono, inyector o difusor antes de la entrada al tanque. El UV se ubica después de retirar sólidos: la turbidez le resta dosis.']
};
const INFO_N = {
  alim: ['Proteína del alimento', 'El 16 % de la proteína es nitrógeno. El pez retiene entre 25 y 40 % y excreta el resto, en su mayoría como amonio a través de las branquias.'],
  tan: ['Nitrógeno amoniacal total', 'Suma de NH₄⁺ (poco tóxico) y NH₃ (tóxico, atraviesa la branquia). La proporción depende sobre todo del pH y la temperatura.'],
  no2: ['Nitrito', 'Entra por las células de cloruro y oxida la hemoglobina a metahemoglobina: la «sangre marrón». El cloruro compite con él y protege.'],
  no3: ['Nitrato', 'Es el producto final de la nitrificación. Poco tóxico, aunque en RAS cerrado conviene controlarlo con recambio o desnitrificación.'],
  n2: ['Nitrógeno gas', 'La desnitrificación anóxica devuelve alcalinidad (unos 3,57 g CaCO₃ por g de N-NO₃⁻). La vía anammox combina amonio y nitrito sin carbono orgánico.'],
  algas: ['Microalgas', 'En estanques verdes el fitoplancton es el mayor sumidero de amonio. Si la floración colapsa, el amonio sube en pocos días.']
};
