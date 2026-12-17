/* Herramientas 1: fundamentos, agua y sanidad, infraestructura.
   f(v) devuelve: r resultados [nombre, valor, unidad, estado, decimales] (el primero es el principal) · g gráficos · dib diagrama · c consejos [estado, texto, refs] */
'use strict';
const C = [];
const n = (k, l, u, d, a, b, s) => ({ k, l, u, d, a, b, s, t: 'n' });
const sel = (k, l, d, o) => ({ k, l, d, o, t: 's' });
const txt = (k, l, d, h) => ({ k, l, d, h, t: 't' });
const esp = () => sel('sp', 'Especie', null, espOp);
const listaN = s => String(s).replace(/(\d),(?=\d)/g, '$1.').split(/[\s;,]+/).map(Number).filter(isFinite);
const filasN = s => String(s).split(/\n/).map(l => l.trim()).filter(Boolean).map(l => (l.replace(/(\d),(?=\d)/g, '$1.').match(/-?\d+(\.\d+)?/g) || []).map(Number)).filter(f => f.length);
const rango = (a, b, m, f) => Array.from({ length: m + 1 }, (_, i) => { const x = a + (b - a) * i / m; return [x, f(x)]; });
const falla = t => { throw Error(t); };

/* ======================= FUNDAMENTOS ======================= */
C.push({
  id: 'biomasa', s: 'base', t: 'Biomasa y densidad', d: 'A partir de un muestreo con red', i: [
    n('N', 'Animales sembrados', '', 6500, 1, 1e6, 50), n('S', 'Supervivencia estimada', '%', 100, 1, 100, 1),
    txt('m', 'Muestreo: peso total (g) y número por lance', '2800 10\n1950 7\n1400 5\n3200 11\n2950 10', 'Una red por línea'), n('V', 'Volumen o área de agua', 'm³ o m²', 900, .1, 1e5, 10), n('rac', 'Ración diaria', '% de la biomasa', 3, 0, 15, .1)],
  f(v) {
    const f = filasN(v.m).filter(x => x.length > 1 && x[1] > 0); if (!f.length) falla('Escribe al menos un lance: peso total y número de peces.');
    const W = f.reduce((s, x) => s + x[0], 0) / f.reduce((s, x) => s + x[1], 0), nP = f.reduce((s, x) => s + x[1], 0), N = v.N * v.S / 100, B = N * W / 1000, p = f.map(x => x[0] / x[1]), cv = Q.de(p) / Q.media(p) * 100;
    return {
      r: [['Biomasa', B, 'kg', null, 1], ['Peso promedio', W, 'g', null, 1], ['Densidad', B / v.V, 'kg/m³ o m²'], ['Carga numérica', N / v.V, 'animales/m³ o m²'], ['Alimento por día', B * v.rac / 100, 'kg'], ['Variación entre lances', cv, '%', cv > 15 ? 'warning' : 'good', 1]],
      g: [G.barras({ t: 'Peso promedio por lance', u: 'g', d: p.map((x, i) => ({ n: 'Lance ' + (i + 1), v: x })) })],
      c: [cv > 15 ? ['warning', 'Los lances difieren más de 15 %. Suma capturas en otros puntos del estanque: el lote puede estar disparejo o la red selecciona tamaños.', 'sokal'] : ['good', 'Los lances son consistentes: el peso promedio representa bien el lote.', 'sokal'],
        nP < 50 ? ['warning', `La muestra suma ${nP} peces. Procura entre 50 y 100, con ayuno previo, para que la ración no se calcule sobre un error.`, 'faoesp'] : ['good', `Muestra de ${nP} peces, tamaño razonable para ajustar la ración.`, 'faoesp']]
    };
  },
  e: [['W̄ = {Σ peso de los lances}//{Σ peces capturados}', 'Peso promedio ponderado'], ['B = {N · S · W̄}//{1000}', 'Biomasa en kg, con S en fracción']], ref: ['hidalgo', 'sokal']
}, {
  id: 'supervivencia', s: 'base', t: 'Supervivencia y mortalidad', d: 'Conteos sucesivos de un lote', i: [txt('c', 'Conteos en orden (empieza con la siembra)', '4000 3750 3620 3545 3485 3429 3393', 'Separados por espacio'), n('d', 'Días entre conteos', 'd', 30, 1, 365, 1)],
  f(v) {
    const c = listaN(v.c); if (c.length < 2) falla('Se necesitan al menos dos conteos.'); if (c.some((x, i) => i && x > c[i - 1])) falla('Un conteo es mayor que el anterior. Revisa los datos.');
    const S = c[c.length - 1] / c[0] * 100, m = c.slice(1).map((x, i) => (1 - x / c[i]) * 100), t = v.d * (c.length - 1), Z = -Math.log(S / 100) / t, pe = m.indexOf(Math.max(...m));
    return {
      r: [['Supervivencia final', S, '%', S >= 85 ? 'good' : S >= 70 ? 'warning' : 'serious', 1], ['Mortalidad acumulada', 100 - S, '%', null, 1], ['Bajas', c[0] - c[c.length - 1], 'animales'], ['Mortalidad instantánea Z', Z, 'por día', null, 5]],
      g: [G.linea({ t: 'Animales vivos', x: 'Día', y: 'Animales', series: [{ n: 'Vivos', p: c.map((x, i) => [i * v.d, x]), area: 1 }] }), G.barras({ t: 'Mortalidad en cada periodo', u: '%', d: m.map((x, i) => ({ n: 'Periodo ' + (i + 1), v: x })) })],
      c: [[pe === 0 ? 'info' : 'warning', pe === 0 ? `El mayor descenso fue en el primer periodo (${nf(m[0])} %), típico de manejo y transporte. Aclimata igualando temperatura y pH, y registra las primeras 72 horas por separado.` : `La mayor pérdida ocurrió en el periodo ${pe + 1} (${nf(m[pe])} %). Cruza esa fecha con oxígeno, temperatura y manejo.`, 'wede'],
        S < 70 ? ['serious', 'La supervivencia está por debajo de lo habitual en engorde. Antes de resembrar, descarta depredadores, fugas y enfermedad con necropsia.', 'noga'] : ['good', 'Pérdida dentro de lo manejable para un engorde comercial.', 'faoesp']]
    };
  },
  e: [['S = {N_f}//{N_i} · 100', 'Supervivencia'], ['Z = −{ln(N_f / N_i)}//{t}', 'Tasa instantánea de mortalidad']], ref: ['hidalgo', 'sparre']
}, {
  id: 'rendimiento', s: 'base', t: 'Rendimiento por área', d: 'Toneladas por hectárea, ciclo y año', i: [n('A', 'Área cultivada', 'm²', 40200, 1, 1e6, 100), n('N', 'Animales cosechados', '', 14600, 1, 1e7, 100), n('W', 'Peso de cosecha', 'g', 280, 1, 5000, 1), n('c', 'Ciclos por año', '', 2, .2, 6, .1)],
  f(v) {
    const B = v.N * v.W / 1e6, r = B / (v.A / 1e4), an = r * v.c, sis = an < 2 ? 'extensivo' : an < 10 ? 'semiintensivo' : 'intensivo';
    return {
      r: [['Rendimiento anual', an, 't/ha/año'], ['Por ciclo', r, 't/ha'], ['Cosecha total', B, 't'], ['Densidad', v.N / v.A, 'animales/m²']],
      g: [G.barras({ t: 'Comparación con rangos orientativos en estanque', u: 't/ha/año', d: [{ n: 'Tu cultivo', v: an, c: 1 }, { n: 'Extensivo, hasta', v: 2 }, { n: 'Semiintensivo, hasta', v: 10 }, { n: 'Intensivo con aireación, hasta', v: 40 }] })],
      c: [['info', `Corresponde a un sistema ${sis}. ${sis === 'extensivo' ? 'Puedes subir el rendimiento con fertilización y alimento complementario antes de invertir en aireación.' : sis === 'semiintensivo' ? 'Por encima de unas 10 t/ha/año el oxígeno nocturno suele ser la primera limitante: planifica aireación.' : 'Exige aireación permanente, respaldo eléctrico y control diario de amonio.'}`, 'boyd']]
    };
  },
  e: [['R = {N · W̄ / 10⁶}//{A / 10⁴}', 'Toneladas por hectárea y ciclo'], ['R_{año} = R · ciclos', '']], ref: ['hidalgo', 'boyd', 'faoesp']
}, {
  id: 'recipiente', s: 'base', t: 'Volumen y siembra', d: 'Tanque, estanque o jaula', i: [sel('f', 'Forma', 'circ', [['circ', 'Circular'], ['rect', 'Rectangular'], ['trap', 'Estanque con taludes']]), n('L', 'Diámetro o largo', 'm', 2.5, .1, 500, .1), n('A', 'Ancho (si aplica)', 'm', 3, .1, 200, .1), n('h', 'Altura', 'm', 1.5, .1, 10, .05), n('ll', 'Llenado', '%', 90, 10, 100, 1), n('z', 'Talud (si aplica)', ': 1', 2, 0, 4, .1), n('d', 'Densidad objetivo', 'kg/m³', 15, .1, 120, .5), n('W', 'Peso a la cosecha', 'g', 320, 1, 5000, 1), n('S', 'Supervivencia esperada', '%', 90, 10, 100, 1)],
  f(v) {
    const h = v.h * v.ll / 100; let V;
    if (v.f === 'circ') V = Math.PI * v.L ** 2 / 4 * h; else if (v.f === 'rect') V = v.L * v.A * h;
    else { if (v.A - 2 * v.z * h <= 0) falla('Con ese talud y profundidad los lados se cruzan: amplía el ancho.'); const a1 = v.L * v.A, a2 = (v.L - 2 * v.z * h) * (v.A - 2 * v.z * h), am = (v.L - v.z * h) * (v.A - v.z * h); V = h / 6 * (a1 + 4 * am + a2); }
    const B = V * v.d, N = B * 1000 / v.W;
    return {
      r: [['Volumen útil', V, 'm³'], ['Biomasa máxima', B, 'kg', null, 1], ['Animales a cosecha', Math.floor(N), '', null, 0], ['Animales a sembrar', Math.ceil(N / (v.S / 100)), '', null, 0], ['Profundidad de agua', h, 'm']],
      dib: v.f === 'circ' ? DG.tanque(v.L, v.h) : v.f === 'trap' ? DG.estanque(v.L, v.A, h, v.z, v.h - h) : '',
      c: [v.d > 60 ? ['serious', 'Más de 60 kg/m³ solo es viable con oxígeno puro y experiencia comprobada.', 'timmons'] : v.d > 20 ? ['warning', 'Por encima de 20 kg/m³ se necesita recambio o aireación calculados, no estimados. Comprueba el caudal por oxígeno.', 'timmons'] : ['good', 'Densidad moderada, con margen si falla el suministro.', 'timmons'], ['info', 'Siembra compensando la mortalidad, pero calcula el oxígeno con la biomasa final.', 'wede']]
    };
  },
  e: [['V = {π · D²}//{4} · h', 'Cilindro'], ['V = {h}//{6} · (A_1 + 4·A_m + A_2)', 'Prismoide para estanques con talud'], ['N = {V · D_{kg} · 1000}//{W · S}', 'Animales a sembrar']], ref: ['hidalgo', 'timmons', 'coche']
}, {
  id: 'morfometria', s: 'base', t: 'Medidas e índices del pez', d: 'Condición, proporciones e índices de órganos', i: [esp(), n('W', 'Peso', 'g', 320, .01, 50000, 1), n('LT', 'Longitud total', 'cm', 26, .5, 200, .1), n('LE', 'Longitud estándar', 'cm', 21.5, .5, 200, .1), n('H', 'Altura del cuerpo', 'cm', 8.5, .1, 80, .1), n('C', 'Longitud de la cabeza', 'cm', 6.5, .1, 60, .1), n('g', 'Peso de gónadas', 'g', 6, 0, 5000, .1), n('hi', 'Peso del hígado', 'g', 5, 0, 2000, .1), n('vi', 'Peso de vísceras', 'g', 32, 0, 9000, .5)],
  f(v) {
    if (v.LE > v.LT) falla('La longitud estándar no puede superar a la total.');
    const e = ESP[v.sp], k = Q.K(v.W, v.LT), es = k < e.k[0] ? 'warning' : k > e.k[1] ? 'warning' : 'good', ihs = v.hi / v.W * 100;
    return {
      r: [['Factor de condición K', k, '', es], ['Altura / LE', v.H / v.LE * 100, '%', null, 1], ['Cabeza / LE', v.C / v.LE * 100, '%', null, 1], ['IGS', v.g / v.W * 100, '%'], ['IHS', ihs, '%', ihs > 3.5 ? 'warning' : null], ['IVS', v.vi / v.W * 100, '%'], ['Peso eviscerado', v.W - v.vi, 'g', null, 1]], dib: DG.medidas(),
      c: [k < e.k[0] ? ['warning', `K bajo para ${e.n.toLowerCase()} (referencia ${nf(e.k[0])}–${nf(e.k[1])}). Revisa ración, parásitos y competencia por alimento.`, 'froese'] : k > e.k[1] ? ['warning', `K por encima de la referencia (${nf(e.k[0])}–${nf(e.k[1])}): puede haber engrasamiento, hembras maduras o un error de longitud.`, 'froese'] : ['good', `Condición corporal normal para ${e.n.toLowerCase()} (${nf(e.k[0])}–${nf(e.k[1])}).`, 'froese'], ihs > 3.5 ? ['warning', 'Hígado grande: en cultivo suele indicar exceso de carbohidrato o lípido en la dieta. Confirma con color y textura.', 'nrc'] : ['info', 'Compara IGS e IHS siempre entre peces de la misma talla, sexo y época.', 'froese']]
    };
  },
  e: [['K = {100 · W}//{LT³}', 'Factor de condición de Fulton (g, cm)'], ['IGS = {W_{gónada}}//{W} · 100', 'Índice gonadosomático; IHS e IVS son análogos']], ref: ['froese', 'lagler', 'hidalgo']
});

/* ======================= AGUA Y SANIDAD ======================= */
C.push({
  id: 'diagnostico', s: 'agua', t: 'Diagnóstico del agua', d: 'Evalúa el conjunto según la especie', i: [esp(), n('T', 'Temperatura', '°C', 28, 0, 42, .1), n('od', 'Oxígeno disuelto', 'mg/L', 5.2, 0, 20, .1), n('pH', 'pH', '', 7.6, 4, 11, .1), n('tan', 'N amoniacal total', 'mg/L', .6, 0, 20, .05), n('no2', 'Nitrito (N-NO₂⁻)', 'mg/L', .1, 0, 10, .01), n('alc', 'Alcalinidad', 'mg/L CaCO₃', 85, 0, 500, 1), n('dur', 'Dureza', 'mg/L CaCO₃', 90, 0, 2000, 5), n('sal', 'Salinidad', 'ppt', 0, 0, 45, .5), n('sec', 'Transparencia Secchi', 'cm', 35, 0, 300, 1), n('alt', 'Altitud', 'm s. n. m.', 100, 0, 4000, 10)],
  f(v) {
    const e = ESP[v.sp], nh3 = v.tan * Q.fNH3(v.T, v.pH), sat = Q.odSat(v.T, v.sal, v.alt), ps = v.od / sat * 100, co2 = Q.co2(v.alc, v.pH, v.T);
    const r = [], c = [], P = (nm, val, u, s, d) => r.push([nm, val, u, s, d]);
    const z = (x, a, b, c1, d1) => x < a || x > d1 ? 'critical' : x < b ? 'serious' : x > c1 ? 'serious' : 'good';
    const sT = v.T <= e.T[0] || v.T >= e.T[3] ? 'critical' : v.T < e.T[1] || v.T > e.T[2] ? (v.T > e.T[2] + 3 || v.T < e.T[1] - 6 ? 'serious' : 'warning') : 'good';
    const sO = v.od <= e.od[0] ? 'critical' : v.od < e.od[1] * .8 ? 'serious' : v.od < e.od[1] ? 'warning' : ps > 150 ? 'warning' : 'good';
    const spH = v.pH < 5 || v.pH > 10 ? 'critical' : v.pH < e.ph[0] || v.pH > e.ph[1] ? 'serious' : 'good';
    const sN = nh3 > e.nh3 * 5 ? 'critical' : nh3 > e.nh3 * 2 ? 'serious' : nh3 > e.nh3 ? 'warning' : 'good';
    const sI = v.no2 > e.no2 * 5 ? 'critical' : v.no2 > e.no2 ? 'serious' : v.no2 > e.no2 / 2 ? 'warning' : 'good';
    const sA = v.alc < 20 ? 'serious' : v.alc < 50 ? 'warning' : 'good', sC = co2 > 40 ? 'critical' : co2 > 20 ? 'serious' : co2 > 10 ? 'warning' : 'good';
    const sS = v.sal < e.sal[0] || v.sal > e.sal[1] ? 'serious' : 'good', sD = v.dur < 20 ? 'warning' : 'good', sX = v.sec < 20 ? 'serious' : v.sec < 30 || v.sec > 60 ? 'warning' : 'good';
    const pt = { good: 1, warning: .65, serious: .3, critical: 0 }, pesos = [[sT, 1], [sO, 2], [spH, 1], [sN, 1.5], [sI, 1], [sA, .7], [sC, .8], [sS, 1], [sD, .4], [sX, .4]];
    let ind = 100 * pesos.reduce((s, [a, w]) => s + pt[a] * w, 0) / pesos.reduce((s, [, w]) => s + w, 0); if (pesos.some(x => x[0] === 'critical')) ind = Math.min(ind, 35); else if (pesos.some(x => x[0] === 'serious')) ind = Math.min(ind, 65);
    P('Estado general', ind, '/ 100', ind > 85 ? 'good' : ind > 65 ? 'warning' : ind > 35 ? 'serious' : 'critical', 0); P('Temperatura', v.T, '°C', sT); P('Oxígeno', v.od, 'mg/L', sO); P('Saturación', ps, '%', ps > 150 || ps < 50 ? 'warning' : 'good', 0); P('pH', v.pH, '', spH); P('Amoníaco NH₃-N', nh3, 'mg/L', sN); P('Nitrito-N', v.no2, 'mg/L', sI); P('CO₂ calculado', co2, 'mg/L', sC, 1); P('Alcalinidad', v.alc, 'mg/L', sA); P('Dureza', v.dur, 'mg/L', sD); P('Salinidad', v.sal, 'ppt', sS); P('Secchi', v.sec, 'cm', sX);
    const o = { critical: 0, serious: 1, warning: 2, good: 3 };
    if (sO !== 'good') c.push(ps > 150 ? ['warning', 'Sobresaturación alta: riesgo de embolia gaseosa al mediodía. Mezcla la columna de agua y espera una caída fuerte de oxígeno en la madrugada.', 'boyd'] : [sO, `Enciende aireación ya y suspende el alimento hasta superar ${nf(e.od[1])} mg/L. Mide de nuevo antes del amanecer, la hora de menor oxígeno.`, 'boyd']);
    if (sN !== 'good') c.push([sN, `El NH₃ supera ${nf(e.nh3)} mg/L. Reduce o suspende el alimento, recambia agua y evita encalar: subir el pH aumenta la fracción tóxica.`, 'srac463']);
    if (sI !== 'good') c.push([sI, 'Nitrito elevado: en agua dulce agrega sal hasta lograr al menos 10 partes de cloruro por cada parte de N-NO₂⁻ (herramienta «Sal contra nitrito»).', 'srac462']);
    if (spH !== 'good') c.push([spH, v.pH < e.ph[0] ? 'pH bajo: corrige de forma gradual, no más de 0,5 unidades por día, con bicarbonato o cal agrícola según la alcalinidad.' : 'pH alto: suele venir de una floración densa con poca alcalinidad. Reduce fertilización y recambia; no uses cal viva.', 'boyd']);
    if (sT !== 'good') c.push([sT, v.T > e.T[2] ? `Por encima de ${e.T[2]} °C sube el consumo de oxígeno y baja el apetito: alimenta temprano y reduce la ración.` : `Por debajo de ${e.T[1]} °C se frena la digestión y la inmunidad: baja la ración y evita manipular.`, 'faoesp']);
    if (sC !== 'good') c.push([sC, 'CO₂ alto: dificulta que la sangre libere su carga en la branquia, aunque haya oxígeno. Desgasifica con agitación vigorosa o columna de goteo.', 'timmons']);
    if (sA !== 'good') c.push([sA, 'Poca alcalinidad: el pH oscilará entre día y noche y el biofiltro se frena. Lleva el agua a 50–150 mg/L.', 'boyd']);
    if (sS !== 'good') c.push([sS, `Salinidad fuera de ${e.sal[0]}–${e.sal[1]} ppt para esta especie: el gasto en osmorregulación resta crecimiento.`, 'faoesp']);
    if (sX !== 'good') c.push([sX, v.sec < 30 ? 'Agua muy turbia o floración densa. Si es verde, suspende abonos; si es arcilla, estabiliza taludes y suelo.' : 'Agua demasiado clara para un estanque verde: hay poco alimento natural. No aplica en trucha ni en RAS.', 'boyd']);
    if (sD !== 'good') c.push([sD, 'Dureza baja: el calcio es escaso para la permeabilidad branquial y la muda.', 'boyd']);
    if (!c.length) c.push(['good', 'Todos los parámetros están dentro de los rangos de trabajo. Mantén el registro a la misma hora cada día.', 'boyd']); c.sort((a, b) => o[a[0]] - o[b[0]]);
    return { r, g: [G.medidor({ v: Math.round(ind), a: 0, b: 100, z: [[35, 'critical'], [65, 'serious'], [85, 'warning'], [100, 'good']], n: 'Índice', u: 'de 100' })], c, nota: 'El índice es un resumen propio de esta app: promedio ponderado (el oxígeno pesa 2 y el NH₃ 1,5), limitado a 65 si algo exige corrección y a 35 si algo es crítico. Decide con los parámetros, no solo con el índice.' };
  },
  e: [['NH_3 = {TAN}//{1 + 10^{pKa − pH}}', 'Amoníaco no ionizado'], ['% sat = {OD}//{OD_{sat}} · 100', 'Saturación corregida por altitud y salinidad']], ref: ['emerson', 'benson', 'boyd', 'faoesp', 'hidalgo']
}, {
  id: 'amoniaco', s: 'agua', t: 'Amoníaco tóxico', d: 'Fracción NH₃ según pH y temperatura', i: [esp(), n('tan', 'N amoniacal total', 'mg/L', 1.5, 0, 30, .05), n('pH', 'pH', '', 8, 5, 11, .05), n('T', 'Temperatura', '°C', 28, 0, 40, .5)],
  f(v) {
    const e = ESP[v.sp], f = Q.fNH3(v.T, v.pH), x = f * v.tan, mx = e.nh3 / f, pl = v.tan > e.nh3 ? Q.pKa(v.T) - Math.log10(v.tan / e.nh3 - 1) : null, s = x > 5 * e.nh3 ? 'critical' : x > 2 * e.nh3 ? 'serious' : x > e.nh3 ? 'warning' : 'good';
    return {
      r: [['NH₃-N', x, 'mg/L', s], ['Fracción tóxica', f * 100, '%'], ['TAN máximo a este pH', mx, 'mg/L'], ['pH al que se alcanza el límite', pl, ''], ['pKa', Q.pKa(v.T), '']],
      g: [G.linea({ t: 'NH₃-N si cambia el pH', x: 'pH', y: 'mg/L', series: [{ n: 'NH₃-N', p: rango(6, 10, 60, p => v.tan * Q.fNH3(v.T, p)), area: 1 }], hl: [{ y: e.nh3, n: 'Límite de trabajo' }], vl: [{ x: v.pH, n: 'Ahora' }] })],
      c: [s === 'good' ? ['good', `Bajo el límite de trabajo de ${nf(e.nh3)} mg/L para ${e.n.toLowerCase()}.`, 'srac463'] : [s, 'Suspende el alimento 24–48 h, recambia 20–30 % del agua y airea. Revisa el pH en la tarde: es cuando el amoníaco llega a su máximo.', 'srac463'], ['info', 'La misma cantidad de amonio es casi diez veces más tóxica con una unidad más de pH. Mide siempre los dos juntos.', 'emerson']]
    };
  },
  e: [['pKa = 0,09018 + {2729,92}//{T + 273,15}', 'Emerson et al. (1975), T en °C'], ['f = {1}//{1 + 10^{pKa − pH}}', 'Fracción no ionizada'], ['NH_3 = f · TAN', '']], ref: ['emerson', 'srac463', 'boyd']
}, {
  id: 'oxigeno', s: 'agua', t: 'Saturación de oxígeno', d: 'Por temperatura, altitud y salinidad', i: [n('od', 'Oxígeno medido', 'mg/L', 5.5, 0, 25, .1), n('T', 'Temperatura', '°C', 13, 0, 40, .5), n('h', 'Altitud', 'm s. n. m.', 2500, 0, 4500, 10), n('S', 'Salinidad', 'ppt', 0, 0, 45, 1)],
  f(v) {
    const s = Q.odSat(v.T, v.S, v.h), p = v.od / s * 100, es = p < 40 ? 'critical' : p < 60 ? 'serious' : p < 65 ? 'warning' : p <= 110 ? 'good' : 'warning';
    return {
      r: [['Saturación', p, '%', es, 1], ['Oxígeno a saturación', s, 'mg/L'], ['Déficit', Math.max(0, s - v.od), 'mg/L'], ['Presión atmosférica', Q.presion(v.h) * 760, 'mmHg', null, 0], ['Al nivel del mar', Q.odSat(v.T, v.S), 'mg/L']],
      g: [G.linea({ t: 'Oxígeno a saturación', x: 'Temperatura °C', y: 'mg/L', y0: 0, series: [{ n: `A ${nf(v.h)} m`, p: rango(0, 36, 36, t => Q.odSat(t, v.S, v.h)) }, { n: 'Nivel del mar', p: rango(0, 36, 36, t => Q.odSat(t, v.S)), d: 1 }], vl: [{ x: v.T, n: nf(v.T) + ' °C' }] })],
      c: [es === 'good' ? ['good', 'Saturación en la zona de crecimiento normal.', 'wede'] : p > 110 ? ['warning', 'Sobresaturado: revisa entradas de aire en la succión y la fotosíntesis intensa.', 'colt'] : [es, 'Bajo 60–65 % de saturación el crecimiento se frena aunque no haya mortalidad. Aumenta caída de agua, recambio o aireación.', 'wede'], v.h > 1500 ? ['info', `A esta altitud el agua retiene ${nf((1 - s / Q.odSat(v.T, v.S)) * 100, 0)} % menos oxígeno que al nivel del mar. Reduce la densidad en la misma proporción.`, 'colt'] : ['info', 'En agua cálida el margen es menor: el oxígeno disponible baja cuando el pez más lo necesita.', 'benson']]
    };
  },
  e: [['ln C = −139,34411 + {1,575701·10⁵}//{T} − {6,642308·10⁷}//{T²} + {1,2438·10¹⁰}//{T³} − {8,621949·10¹¹}//{T⁴}', 'Benson y Krause, T en kelvin; se añade el término de salinidad'], ['P = (1 − 2,25577·10⁻⁵ · h)^{5,25588}', 'Presión (atm) según altitud']], ref: ['benson', 'colt', 'wede']
}, {
  id: 'odia', s: 'agua', t: 'Oxígeno en 24 horas', d: 'Simulación día y noche de un estanque', sim: 1, i: [n('B', 'Biomasa de peces', 'kg/m³', .6, 0, 10, .05), n('T', 'Temperatura', '°C', 28, 10, 36, .5), n('h', 'Altitud', 'm', 200, 0, 3500, 50), n('ch', 'Clorofila a', 'µg/L', 120, 0, 600, 5), n('nub', 'Nubosidad', '%', 20, 0, 100, 5), n('z', 'Profundidad', 'm', 1.2, .4, 4, .1), n('air', 'Aireación', 'kg O₂/ha·h', 0, 0, 40, 1), n('hi', 'Aireador encendido desde', 'h', 22, 0, 23, 1), n('hf', 'hasta', 'h', 6, 0, 23, 1), n('cr', 'Límite crítico', 'mg/L', 3, .5, 6, .1)],
  f(v) {
    const sat = Q.odSat(v.T, 0, v.h), th = 1.07 ** (v.T - 20), Pm = v.ch * .0115 * th * (1 - .7 * v.nub / 100) / Math.max(1, v.z * .9), Ra = v.ch * .0016 * th + .03 * th, Rp = v.B * 1000 * 250 * 1.07 ** (v.T - 26) / 1e6, Rs = .035 * th / v.z;
    const on = h => v.hi > v.hf ? h >= v.hi || h < v.hf : h >= v.hi && h < v.hf;
    const sim = air => rk4((t, [o]) => { const h = t % 24, luz = h > 6 && h < 18 ? Math.sin(Math.PI * (h - 6) / 12) : 0, k = .035 / v.z; return [Pm * luz - (Ra + Rs + Rp) * Math.min(1, o / .8) + k * (sat - o) + (air && on(h) ? air / 10 / v.z * Math.max(0, (sat - o) / sat) : 0)]; }, [sat * .9], 0, 96, 1152, 6).filter(p => p[0] >= 72).map(p => [p[0] - 72, p[1]]);
    const a = sim(v.air), mn = a.reduce((x, y) => y[1] < x[1] ? y : x), mxx = a.reduce((x, y) => y[1] > x[1] ? y : x), ho = a.filter(p => p[1] < v.cr).length / a.length * 24, s = mn[1] < v.cr * .6 ? 'critical' : mn[1] < v.cr ? 'serious' : mn[1] < v.cr * 1.4 ? 'warning' : 'good';
    const se = [{ n: v.air ? 'Con aireación' : 'Oxígeno', p: a, area: !v.air }]; if (v.air) se.push({ n: 'Sin aireación', p: sim(0), d: 1 });
    return {
      r: [['Mínimo del día', mn[1], 'mg/L', s], ['Hora del mínimo', `${Math.floor(mn[0]) % 24}:${String(Math.round((mn[0] % 1) * 60) % 60).padStart(2, '0')}`, ''], ['Máximo', mxx[1], 'mg/L'], ['Horas bajo el límite', ho, 'h', ho > 0 ? 'serious' : 'good', 1], ['Consumo de los peces', Rp * 24, 'mg/L·día']],
      g: [G.linea({ t: 'Oxígeno disuelto durante un día estable', x: 'Hora', y: 'mg/L', y0: 0, series: se, hl: [{ y: v.cr, n: 'Límite' }] })],
      c: [s === 'good' ? ['good', 'La noche se supera sin bajar del límite, con margen.', 'boyd'] : [s, v.air ? 'Aun con aireación el oxígeno baja del margen: amplía la potencia, adelanta el encendido o reduce biomasa y alimento.' : 'Sin aireación el oxígeno cae al amanecer. Prueba con 5–10 kg O₂/ha·h desde las 22:00 y compara las curvas.', 'boyd'], v.ch > 250 ? ['warning', 'Con más de 250 µg/L de clorofila el riesgo de colapso de la floración es alto, sobre todo tras días nublados.', 'boyd'] : ['info', 'Varios días nublados seguidos bajan el mínimo: súbelos en el simulador para ver cuánto margen tienes.', 'boyd']], nota: 'Modelo didáctico de balance de oxígeno (fotosíntesis, respiraciones, difusión y aireación). Los coeficientes son promedios de literatura, sin calibrar para tu estanque.'
    };
  },
  e: [['{dO}//{dt} = P(luz) − R_{algas} − R_{peces} − R_{sedimento} + k·(O_{sat} − O) + A', 'Balance de oxígeno, integrado con Runge-Kutta 4']], ref: ['boyd', 'timmons']
}, {
  id: 'encalado', s: 'agua', t: 'Encalado y alcalinidad', d: 'Dosis para alcanzar la alcalinidad objetivo', i: [n('V', 'Volumen de agua', 'm³', 1000, .1, 1e6, 10), n('a', 'Alcalinidad actual', 'mg/L CaCO₃', 25, 0, 400, 1), n('o', 'Alcalinidad objetivo', 'mg/L CaCO₃', 80, 5, 400, 1), n('pH', 'pH actual', '', 6.8, 4, 10, .1), sel('p', 'Producto', 'cal', [['cal', 'Cal agrícola CaCO₃'], ['dol', 'Cal dolomita'], ['bic', 'Bicarbonato de sodio'], ['hid', 'Cal hidratada Ca(OH)₂'], ['viv', 'Cal viva CaO']]), n('pu', 'Pureza', '%', 90, 20, 100, 1)],
  f(v) {
    const eq = { cal: 1, dol: 1.085, bic: .596, hid: 1.351, viv: 1.785 }[v.p], d = Math.max(0, v.o - v.a), g = d / eq / (v.pu / 100), kg = g * v.V / 1000, ca = v.p === 'hid' || v.p === 'viv';
    return {
      r: [['Producto necesario', kg, 'kg', null, 1], ['Dosis', g, 'g/m³', null, 1], ['Aumento de alcalinidad', d, 'mg/L CaCO₃'], ['Capacidad neutralizante', eq * 100, '%', null, 0]],
      g: [G.barras({ t: 'Cantidad según el producto (misma pureza)', u: 'kg', d: [['Cal viva', 1.785], ['Cal hidratada', 1.351], ['Dolomita', 1.085], ['Cal agrícola', 1], ['Bicarbonato', .596]].map(x => ({ n: x[0], v: d / x[1] / (v.pu / 100) * v.V / 1000 })) })],
      c: [ca ? ['critical', 'La cal hidratada y la viva disparan el pH. Úsalas solo en estanque vacío para desinfectar, o con peces en dosis muy fraccionadas y midiendo. Protege ojos y piel.', 'boyd'] : ['good', 'Producto seguro con peces presentes. Reparte sobre toda la superficie y mide a las 24–48 horas.', 'boyd'], v.pH > 8.3 && v.p !== 'bic' ? ['warning', 'Con pH superior a 8,3 la cal agrícola casi no se disuelve: la dosis calculada no logrará el objetivo.', 'boyd'] : ['info', 'La cal agrícola rara vez eleva la alcalinidad del agua más allá de 50–60 mg/L, porque deja de disolverse. Para más, usa bicarbonato.', 'boyd'], v.a < 20 ? ['warning', 'Alcalinidad inferior a 20 mg/L: conviene encalar el suelo entre ciclos según su acidez, no solo el agua.', 'boyd'] : ['info', 'Fertiliza una o dos semanas después de encalar: el calcio precipita el fósforo.', 'boyd']]
    };
  },
  e: [['M = {(Alc_o − Alc_a) · V}//{EN · pureza · 1000}', 'kg de producto; EN = equivalente neutralizante (CaCO₃ = 1)']], ref: ['boyd', 'hidalgo']
}, {
  id: 'salnitrito', s: 'agua', t: 'Sal contra nitrito', d: 'Cloruro para evitar la sangre marrón', i: [n('V', 'Volumen', 'm³', 500, .1, 1e6, 10), n('no2', 'Nitrito (N-NO₂⁻)', 'mg/L', 2, 0, 50, .1), n('cl', 'Cloruro actual', 'mg/L', 8, 0, 5000, 1), n('r', 'Relación Cl⁻ : N-NO₂⁻', ': 1', 10, 3, 30, 1), n('pu', 'Pureza de la sal', '%', 97, 50, 100, 1)],
  f(v) {
    const nec = v.r * v.no2, f = Math.max(0, nec - v.cl), kg = f / .607 / (v.pu / 100) * v.V / 1000, re = v.no2 ? v.cl / v.no2 : null;
    return { r: [['Sal común (NaCl)', kg, 'kg', null, 1], ['Cloruro requerido', nec, 'mg/L'], ['Cloruro por agregar', f, 'mg/L'], ['Relación actual', re == null ? 'sin nitrito' : re, re == null ? '' : ': 1', re != null && re < v.r ? 'serious' : 'good'], ['Salinidad que añade', kg / v.V, 'ppt']], c: [f > 0 ? ['serious', 'Disuelve la sal antes de aplicarla y repártela. Protege al pez, pero no elimina el nitrito: reduce alimento y revisa el biofiltro.', 'srac462'] : ['good', 'El cloruro presente ya protege frente a este nivel de nitrito.', 'srac462'], ['info', 'Branquias color café y peces boqueando con oxígeno normal son la señal típica de metahemoglobinemia.', 'noga']] };
  },
  e: [['NaCl = {(r · NO_2 − Cl) · V}//{0,607 · pureza · 1000}', 'kg; la sal pura tiene 60,7 % de cloruro']], ref: ['srac462', 'noga']
}, {
  id: 'cl50', s: 'agua', t: 'CL50 y toxicidad', d: 'Probit con intervalo de confianza', i: [txt('d', 'Concentración, expuestos y muertos', '0.5 80 0\n1 80 0\n2 80 2\n4 80 16\n8 80 52\n16 80 72\n32 80 77\n64 80 80', 'Una concentración por línea; 0 = control'), n('u', 'Factor de aplicación', '', .1, .001, 1, .01)],
  f(v) {
    const d = filasN(v.d).filter(x => x.length >= 3).map(x => ({ c: x[0], n: x[1], m: x[2] })); if (d.some(x => x.m > x.n || x.n <= 0)) falla('Hay más muertos que expuestos en alguna línea.'); if (d.filter(x => x.c > 0).length < 3) falla('Se necesitan al menos tres concentraciones.');
    const p = Q.probit(d); const b = p.ok ? p.cl50 : p.sk; if (!b) falla('No se puede estimar: hace falta que la mortalidad pase de menos a más del 50 % con algún valor intermedio.');
    const xs = p.q.map(q => q.c), a0 = Math.log10(Math.min(...xs)), a1 = Math.log10(Math.max(...xs)), se = [{ n: 'Observado', p: p.q.map(q => [q.c, q.p * 100]), pts: 1, c: 1 }]; if (p.ok) se.unshift({ n: 'Modelo probit', p: rango(a0, a1, 60, x => x).map(([x]) => [10 ** x, Q.Phi(p.a + p.b * x) * 100]), c: 0 });
    const malo = p.ok && p.gl > 0 && p.chi > p.gl * 2.5, cv = p.p0 * 100;
    return {
      r: [['CL50', b, 'unidad ingresada'], ...(p.ok ? [['Intervalo 95 %', `${nf(p.lo)} – ${nf(p.hi)}`, ''], ['CL10', p.L(.1), ''], ['CL90', p.L(.9), ''], ['Pendiente', p.b, 'probit/log'], ['χ² de ajuste', p.chi, `(${p.gl} g. l.)`, malo ? 'warning' : 'good']] : []), ['Spearman-Kärber', p.sk, ''], ['Concentración segura estimada', b * v.u, '']],
      g: [G.linea({ t: 'Curva concentración-respuesta', x: 'Concentración (escala log)', y: 'Mortalidad %', logx: 1, y0: 0, y1: 104, series: se, hl: [{ y: 50, n: '50 %' }], vl: [{ x: b, n: 'CL50' }] })],
      c: [cv > 10 ? ['serious', `Mortalidad en el control de ${nf(cv)} %: por encima de 10 % el ensayo no se considera válido.`, 'finney'] : ['good', cv ? 'Control aceptable; se aplicó la corrección de Abbott.' : 'Sin mortalidad en el control, o sin control declarado. Inclúyelo como concentración 0.', 'finney'], malo ? ['warning', 'El ajuste es pobre (χ² alto). Revisa el orden de los datos o la mezcla de lotes; compara con Spearman-Kärber, que no supone una forma de curva.', 'hamilton'] : ['info', 'Reporta siempre tiempo de exposición, temperatura, especie y talla: la CL50 solo vale en esas condiciones.', 'finney'], ['info', 'El factor de aplicación (0,1 a 0,01) es una convención prudente, no una garantía de inocuidad.', 'boyd']]
    };
  },
  e: [['Y = a + b · log_{10} C', 'Regresión probit, por máxima verosimilitud'], ['CL50 = 10^{−a/b}', 'Con Φ⁻¹(0,5) = 0'], ['p = {p_o − p_c}//{1 − p_c}', 'Corrección de Abbott']], ref: ['finney', 'hamilton', 'hidalgo']
}, {
  id: 'riesgo', s: 'agua', t: 'Riesgo de enfermedad', d: 'Tríada hospedero, patógeno y ambiente', i: [n('d', 'Densidad respecto a la recomendada', '%', 100, 10, 300, 5), n('m', 'Manipulación o transporte esta semana', 'veces', 1, 0, 7, 1), n('nu', 'Estado nutricional', '1 malo – 5 óptimo', 4, 1, 5, 1), n('le', 'Peces con lesiones o conducta anormal', '%', 1, 0, 100, 1), n('in', 'Ingreso de animales sin cuarentena', '0 no – 1 sí', 0, 0, 1, 1), n('ag', 'Índice de agua (diagnóstico)', '/100', 80, 0, 100, 5), n('dt', 'Variación diaria de temperatura', '°C', 3, 0, 15, .5)],
  f(v) {
    const H = lim((v.d - 80) / 25 + v.m * .9 + (5 - v.nu) * 1.4, 0, 10), P = lim(v.le * .6 + v.in * 4 + 1, 0, 10), S = lim((100 - v.ag) / 11 + Math.max(0, v.dt - 4) * .8, 0, 10), E = (P + S * S / 5) / 30 * (4 + H * .6) * 10 / 1, e = lim(E, 0, 100), s = e > 60 ? 'critical' : e > 35 ? 'serious' : e > 15 ? 'warning' : 'good';
    return {
      r: [['Riesgo', e, '/ 100', s, 0], ['Susceptibilidad', H, '/ 10', null, 1], ['Presión del patógeno', P, '/ 10', null, 1], ['Estrés ambiental', S, '/ 10', null, 1]], dib: DG.snieszko(H, P, S),
      g: [G.medidor({ v: Math.round(e), a: 0, b: 100, z: [[15, 'good'], [35, 'warning'], [60, 'serious'], [100, 'critical']], n: 'Riesgo', u: 'de 100' })],
      c: [S >= H && S >= P ? ['warning', 'El ambiente es el factor dominante. Como su efecto crece al cuadrado, corregir el agua rinde más que cualquier tratamiento.', 'snieszko'] : H >= P ? ['warning', 'Domina la susceptibilidad del pez: baja la densidad, espacia el manejo y mejora la dieta.', 'wede'] : ['serious', 'Domina el patógeno: aísla el estanque, separa redes y botas, y toma muestras antes de medicar.', 'noga'], v.in ? ['serious', 'Todo ingreso debería pasar cuarentena, con agua y utensilios separados, de 15 a 30 días según la especie.', 'woah'] : ['good', 'Mantén la cuarentena como regla y con registro.', 'woah'], ['info', 'No apliques antibióticos sin diagnóstico ni antibiograma. La medicación la formula un profesional veterinario y respeta tiempos de retiro.', 'woah']], nota: 'Escala de elaboración propia para priorizar acciones, inspirada en la relación de Snieszko. No es un diagnóstico.'
    };
  },
  e: [['E = {P + S²}//{H}', 'Idea original: enfermedad = (patógeno + estrés²) / resistencia del hospedero. La app la adapta a una escala 0–100']], ref: ['snieszko', 'wede', 'noga', 'woah']
}, {
  id: 'epidemia', s: 'agua', t: 'Brote en el estanque', d: 'Simulación SIR con mortalidad', sim: 1, i: [n('N', 'Población', 'peces', 5000, 10, 1e6, 100), n('I', 'Infectados al inicio', 'peces', 10, 1, 10000, 1), n('R', 'R₀', '', 2.5, .2, 12, .1), n('d', 'Duración de la infección', 'd', 7, 1, 60, 1), n('m', 'Letalidad', '%', 25, 0, 100, 1), n('t', 'Día de intervención', 'd', 15, 0, 120, 1), n('ef', 'Reducción del contagio', '%', 50, 0, 100, 5)],
  f(v) {
    const g = 1 / v.d, b = v.R * g, go = ef => rk4((t, [S, I, R, D]) => { const T = S + I + R || 1, bb = b * (t >= v.t ? 1 - ef / 100 : 1), nu = bb * S * I / T; return [-nu, nu - g * I, g * I * (1 - v.m / 100), g * I * v.m / 100]; }, [Math.max(0, v.N - v.I), v.I, 0, 0], 0, 120, 960, 8);
    const a = go(v.ef), z = go(0), fin = a[a.length - 1], pk = a.reduce((x, y) => y[2] > x[2] ? y : x), D = fin[4], Dz = z[z.length - 1][4], s = D / v.N > .15 ? 'critical' : D / v.N > .05 ? 'serious' : D / v.N > .01 ? 'warning' : 'good';
    return {
      r: [['Muertes previstas', D, 'peces', s, 0], ['Mortalidad', D / v.N * 100, '%', null, 1], ['Pico de infectados', pk[2], 'peces', null, 0], ['Día del pico', pk[0], 'd', null, 0], ['Muertes evitadas', Math.max(0, Dz - D), 'peces', null, 0]],
      g: [G.linea({ t: 'Evolución del brote', x: 'Día', y: 'Peces', series: [{ n: 'Susceptibles', p: a.map(x => [x[0], x[1]]) }, { n: 'Infectados', p: a.map(x => [x[0], x[2]]) }, { n: 'Recuperados', p: a.map(x => [x[0], x[3]]) }, { n: 'Muertos', p: a.map(x => [x[0], x[4]]) }] })],
      c: [v.R < 1 ? ['good', 'Con R₀ menor que 1 el brote se extingue solo.', 'kermack'] : ['info', `Para frenar la transmisión hay que cortar más del ${nf((1 - 1 / v.R) * 100, 0)} % de los contagios: retirar mortalidad a diario, bajar densidad y desinfectar utensilios.`, 'kermack'], ['warning', `Adelantar la intervención cambia más el resultado que intensificarla. Prueba mover el día ${nf(v.t)} a la mitad.`, 'kermack'], ['info', 'Mortalidad súbita o enfermedad de declaración obligatoria: avisa a la autoridad sanitaria antes de mover animales.', 'woah']]
    };
  },
  e: [['{dI}//{dt} = β·{S·I}//{N} − γ·I', 'Con β = R₀·γ y γ = 1/duración'], ['umbral = 1 − {1}//{R_0}', 'Reducción mínima del contagio']], ref: ['kermack', 'woah']
}, {
  id: 'muestra', s: 'agua', t: 'Cuántos peces muestrear', d: 'Para detectar una enfermedad', i: [n('N', 'Población', 'peces', 5000, 2, 1e7, 100), n('p', 'Prevalencia mínima a detectar', '%', 5, .1, 90, .5), n('c', 'Confianza', '%', 95, 80, 99.9, 1), n('se', 'Sensibilidad de la prueba', '%', 90, 10, 100, 1)],
  f(v) {
    const F = p => { const D = Math.max(1, v.N * p / 100); return Math.min(v.N, Math.ceil((1 - (1 - v.c / 100) ** (1 / D)) * (v.N - (D - 1) / 2) / (v.se / 100))); }, m = F(v.p);
    return { r: [['Muestra', m, 'peces', null, 0], ['Enfermos esperados en la población', v.N * v.p / 100, 'peces', null, 0], ['Fracción de la población', m / v.N * 100, '%']], g: [G.linea({ t: 'La muestra crece cuando buscas prevalencias bajas', x: 'Prevalencia %', y: 'Peces', series: [{ n: 'Muestra', p: rango(1, 30, 58, F) }], vl: [{ x: v.p, n: nf(v.p) + ' %' }] })], c: [['info', `Si los ${m} peces resultan negativos puedes afirmar, con ${nf(v.c)} % de confianza, que la prevalencia es menor de ${nf(v.p)} %. No que sea cero.`, 'cannon'], ['info', 'En sospecha de brote toma peces moribundos con signos, no al azar: buscas el agente, no la prevalencia.', 'noga']] };
  },
  e: [['n = {[1 − (1 − NC)^{1/D}] · (N − {D − 1}//{2})}//{Se}', 'Cannon y Roe (1982); D = enfermos esperados']], ref: ['cannon', 'woah']
}, {
  id: 'dosis', s: 'agua', t: 'Dosis de un producto', d: 'Baño, estanque o alimento medicado', i: [sel('m', 'Vía', 'agua', [['agua', 'En el agua'], ['alim', 'En el alimento']]), n('V', 'Volumen de agua', 'm³', 12, .01, 1e6, 1), n('c', 'Concentración indicada', 'mg/L', 25, 0, 50000, 1), n('B', 'Biomasa', 'kg', 250, .1, 1e6, 10), n('dk', 'Dosis indicada', 'mg/kg pez·día', 50, 0, 1000, 1), n('r', 'Ración', '% biomasa', 2, .1, 15, .1), n('ds', 'Días', 'd', 10, 1, 30, 1), n('pu', 'Ingrediente activo', '%', 100, .1, 100, 1)],
  f(v) {
    const a = v.m === 'agua', g = a ? v.V * v.c / (v.pu / 100) : v.B * v.dk / 1000 / (v.pu / 100), al = v.B * v.r / 100;
    return { r: a ? [['Producto', g, 'g', null, 1], ['En kilogramos', g / 1000, 'kg'], ['Volumen tratado', v.V * 1000, 'L', null, 0]] : [['Producto por día', g, 'g', null, 1], ['Producto total', g * v.ds, 'g', null, 1], ['Alimento por día', al, 'kg'], ['Inclusión', g / al, 'g/kg de alimento']], c: [['critical', 'La app solo hace la conversión: la dosis, el producto autorizado y el tiempo de retiro los define un profesional veterinario y la norma de tu país.', 'woah'], a ? ['warning', 'Prueba primero con 10 peces durante el tiempo completo. Airea todo el baño y ten agua limpia lista para suspender.', 'noga'] : ['warning', 'Peces enfermos comen menos: verifica el consumo real, o recibirán menos de la dosis y favorecerás resistencia.', 'noga'], ['info', 'Antes de aplicar, apaga o desvía el biofiltro: muchos productos eliminan las bacterias nitrificantes.', 'timmons']] };
  },
  e: [['M = {V · C}//{i.a.}', 'Gramos, con V en m³ y C en mg/L'], ['M = {B · dosis}//{1000 · i.a.}', 'Gramos por día en alimento']], ref: ['noga', 'woah']
}, {
  id: 'vertimiento', s: 'agua', t: 'Carga al cuerpo receptor', d: 'Contaminante aportado por el vertimiento', i: [n('Q', 'Caudal vertido', 'L/s', 20, .01, 1e5, 1), n('ce', 'Concentración de entrada', 'mg/L', 2, 0, 5000, .5), n('cs', 'Concentración de salida', 'mg/L', 14, 0, 5000, .5), n('Qr', 'Caudal del río aguas arriba', 'L/s', 400, .1, 1e7, 10), n('cr', 'Concentración del río', 'mg/L', 2, 0, 1000, .5), n('al', 'Alimento diario', 'kg', 60, 0, 1e5, 1), n('l', 'Límite en tu permiso o norma', 'mg/L', 50, 0, 5000, 1)],
  f(v) {
    const L = v.Q * (v.cs - v.ce) * .0864, m = (v.Q * v.cs + v.Qr * v.cr) / (v.Q + v.Qr), s = v.cs > v.l ? 'serious' : v.cs > v.l * .8 ? 'warning' : 'good';
    return { r: [['Carga aportada', L, 'kg/día', s], ['Concentración tras la mezcla', m, 'mg/L'], ['Por kg de alimento', v.al ? L * 1000 / v.al : null, 'g/kg', null, 1], ['Dilución', (v.Q + v.Qr) / v.Q, 'veces', null, 1]], g: [G.barras({ t: 'Concentración', u: 'mg/L', d: [{ n: 'Entrada', v: v.ce }, { n: 'Salida', v: v.cs, c: 1 }, { n: 'Río tras la mezcla', v: m, c: 2 }, { n: 'Límite ingresado', v: v.l, c: 6 }] })], c: [s === 'good' ? ['good', 'El vertimiento cumple el límite que ingresaste.', 'ras330'] : [s, 'Cerca o por encima del límite. Las medidas de mayor efecto son: alimento más digestible, sedimentar antes del vertimiento y una laguna o humedal de pulimento.', 'boyd'], ['info', 'El límite aplicable depende del país, del parámetro y de tu permiso. Consulta «Agua y vertimientos» en Legislación.', 'hidalgo']] };
  },
  e: [['L = Q · (C_s − C_e) · 0,0864', 'kg/día, con Q en L/s y C en mg/L'], ['C_m = {Q·C_s + Q_r·C_r}//{Q + Q_r}', 'Mezcla completa']], ref: ['boyd', 'hidalgo']
});

/* ======================= INFRAESTRUCTURA ======================= */
C.push({
  id: 'caudal', s: 'infra', t: 'Caudal que necesitas', d: 'Por oxígeno, recambio y amonio', i: [n('B', 'Biomasa', 'kg', 142.8, .1, 1e6, 1), n('co', 'Consumo de oxígeno', 'mg/kg·h', 288, 20, 1000, 5), n('oe', 'Oxígeno a la entrada', 'mg/L', 7.8, 1, 20, .1), n('os', 'Oxígeno mínimo a la salida', 'mg/L', 5, 1, 12, .1), n('V', 'Volumen del tanque', 'm³', 6, .1, 1e5, .5), n('tr', 'Tiempo de recambio máximo', 'min', 60, 5, 10000, 5), n('al', 'Alimento diario', 'kg', 3, 0, 10000, .1), n('pb', 'Proteína del alimento', '%', 42, 10, 60, 1), n('tm', 'TAN máximo permitido', 'mg/L', 1, .1, 10, .1)],
  f(v) {
    if (v.oe <= v.os) falla('El oxígeno de entrada debe ser mayor que el de salida.');
    const q1 = v.B * v.co / (v.oe - v.os) / 3600, q2 = v.V * 1000 / (v.tr * 60), tan = v.al * v.pb / 100 * .092, q3 = tan * 1e6 / v.tm / 86400, q = Math.max(q1, q2, q3), cu = ['oxígeno', 'recambio', 'amonio'][[q1, q2, q3].indexOf(q)];
    return {
      r: [['Caudal de diseño', q, 'L/s'], ['Por oxígeno', q1, 'L/s'], ['Por recambio', q2, 'L/s'], ['Por amonio', q3, 'L/s'], ['Con 20 % de reserva', q * 1.2, 'L/s'], ['Recambios por hora', q * 3.6 / v.V, '']],
      g: [G.barras({ t: 'Qué criterio manda', u: 'L/s', d: [{ n: 'Oxígeno', v: q1 }, { n: 'Recambio', v: q2, c: 1 }, { n: 'Amonio', v: q3, c: 2 }] })],
      c: [['info', `El factor limitante es ${cu}. ${cu === 'oxígeno' ? 'Airear o inyectar oxígeno reduce el caudal necesario antes que buscar otra fuente de agua.' : cu === 'amonio' ? 'Conviene un biofiltro o un alimento mejor aprovechado.' : 'Puedes aceptar un recambio más lento si el agua se mantiene limpia.'}`, 'timmons'], ['warning', 'Compara con el caudal de estiaje de la fuente, no con el promedio, y con el que autorice la concesión de aguas.', 'monsalve']]
    };
  },
  e: [['Q = {B · C_{O2}}//{(O_e − O_s) · 3600}', 'L/s por demanda de oxígeno'], ['P_{TAN} = F · PB · 0,092', 'kg/día de N amoniacal; F = alimento, PB en fracción']], ref: ['timmons', 'wede', 'hidalgo']
}, {
  id: 'ras', s: 'infra', t: 'Diseño de recirculación', d: 'Biofiltro, caudales, alcalinidad y energía', i: [n('B', 'Biomasa máxima', 'kg', 1000, .5, 1e6, 10), n('d', 'Densidad', 'kg/m³', 40, 1, 150, 1), n('r', 'Ración', '% biomasa·día', 2, .1, 15, .1), n('pb', 'Proteína', '%', 38, 15, 60, 1), n('tm', 'TAN objetivo en el tanque', 'mg/L', 1, .2, 5, .1), n('ef', 'Remoción por paso', '%', 40, 10, 90, 5), n('vt', 'Nitrificación del medio', 'g TAN/m³·día', 350, 20, 1500, 10), n('ox', 'Oxígeno por kg de alimento', 'kg', .7, .25, 1.5, .05), n('oe', 'Oxígeno a la entrada', 'mg/L', 9, 4, 30, .5), n('os', 'Oxígeno a la salida', 'mg/L', 5.5, 3, 12, .5), n('rc', 'Recambio diario', '% volumen', 5, 0, 100, 1), n('H', 'Altura dinámica', 'm', 4, .5, 30, .5)],
  f(v) {
    if (v.oe <= v.os) falla('El oxígeno de entrada debe ser mayor que el de salida.');
    const V = v.B / v.d, F = v.B * v.r / 100, tan = F * v.pb / 100 * .092, pas = V * v.rc / 100 * v.tm / 1000, tb = Math.max(0, tan - pas), med = tb * 1000 / v.vt, q1 = tb * 1e6 / (v.tm * v.ef / 100) / 86400, o2 = F * v.ox, q2 = o2 * 1e6 / (v.oe - v.os) / 86400, q = Math.max(q1, q2), trh = V * 1000 / q / 60, sol = F * .25, co2 = o2 * 1.375, bic = tb * 7.05 * 1.68, kw = q / 1000 * 9.81 * v.H / .55;
    return {
      r: [['Caudal de recirculación', q * 3.6, 'm³/h', null, 1], ['Volumen de tanques', V, 'm³', null, 1], ['Alimento', F, 'kg/día'], ['TAN producido', tan * 1000, 'g/día', null, 0], ['Medio filtrante', med, 'm³'], ['Reactor (relleno 60 %)', med / .6, 'm³'], ['Renovación del tanque', trh, 'min', trh > 60 ? 'warning' : 'good', 0], ['Oxígeno', o2, 'kg/día'], ['CO₂ por retirar', co2, 'kg/día'], ['Sólidos', sol, 'kg/día'], ['Bicarbonato de sodio', bic, 'kg/día'], ['Agua nueva', V * v.rc / 100, 'm³/día'], ['Potencia de bombeo', kw * 1000, 'W', null, 0], ['Energía de bombeo', kw * 24, 'kWh/día', null, 1]],
      dib: DG.ras({ v: nf(V, 1) + ' m³', s: nf(sol, 1) + ' kg/d', q: nf(q * 3.6, 1) + ' m³/h', b: nf(med, 2) + ' m³', c: nf(co2, 1) + ' kg/d', o: nf(o2, 1) + ' kg/d' }), info: INFO_RAS,
      c: [['info', `El caudal lo define ${q1 > q2 ? 'el amonio: un biofiltro más eficiente por paso reduce el bombeo' : 'el oxígeno: subir la concentración de entrada con oxígeno puro reduce el bombeo'}.`, 'timmons'], v.vt > 600 ? ['warning', 'Más de 600 g TAN/m³·día supone agua cálida y medio maduro. En agua fría usa la mitad o menos.', 'timmons'] : ['good', 'Tasa de nitrificación prudente para lecho móvil.', 'timmons'], trh > 60 ? ['warning', 'Renovación superior a 60 min: los sólidos se asentarán en el tanque. Aumenta el caudal o usa doble drenaje.', 'timmons'] : ['good', 'La renovación del tanque favorece la autolimpieza.', 'timmons'], ['critical', 'Con estas densidades, sin energía quedan minutos: instala planta de respaldo, oxígeno de emergencia y alarma.', 'timmons']]
    };
  },
  e: [['P_{TAN} = F · PB · 0,092', 'Timmons y Ebeling (2010)'], ['V_{medio} = {P_{TAN}}//{TVN}', 'TVN = tasa volumétrica de nitrificación'], ['Q = {P_{TAN}}//{TAN · ε}', 'ε = remoción por paso'], ['NaHCO_3 = 7,05 · 1,68 · P_{TAN}', 'Reposición de alcalinidad, kg/día']], ref: ['timmons', 'srac45', 'hidalgo']
}, {
  id: 'madura', s: 'infra', t: 'Maduración del biofiltro', d: 'Simulación de amonio, nitrito y nitrato', sim: 1, i: [n('p', 'Amonio aportado', 'mg/L·día', 1.5, .1, 10, .1), n('T', 'Temperatura', '°C', 26, 8, 34, .5), n('x', 'Inóculo de bacterias', '× base', 1, .1, 50, .5), n('pH', 'pH', '', 7.6, 6, 9, .1), n('rc', 'Recambio', '%/día', 3, 0, 50, 1), n('d', 'Días a simular', 'd', 60, 10, 120, 5)],
  f(v) {
    const ft = 1.08 ** (v.T - 25), fp = Math.exp(-(((v.pH - 7.8) / 1.1) ** 2)), ma = .55 * ft * fp, mn = .42 * ft * fp, a = rk4((t, [A, N, M, X, Y]) => { const u = ma * A / (A + .6), w = mn * N / (N + .9), r = v.rc / 100; return [v.p - u * X / .15 - r * A, u * X / .15 - w * Y / .06 - r * N, w * Y / .06 - r * M, (u - .05) * X, (w - .05) * Y]; }, [.1, .02, 1, .004 * v.x, .0015 * v.x], 0, v.d, Math.round(v.d * 40), 20);
    const pa = a.reduce((x, y) => y[1] > x[1] ? y : x), pn = a.reduce((x, y) => y[2] > x[2] ? y : x), li = a.find(p => p[0] > pn[0] && p[1] < .5 && p[2] < .5), L = (k) => a.map(p => [p[0], p[k]]);
    return { r: [['Filtro maduro hacia el día', li ? li[0] : 'más de ' + nf(v.d), '', li ? 'good' : 'warning', 0], ['Pico de amonio', pa[1], 'mg/L'], ['Día del pico de amonio', pa[0], '', null, 0], ['Pico de nitrito', pn[2], 'mg/L'], ['Día del pico de nitrito', pn[0], '', null, 0]], dib: DG.nitrogeno(), info: INFO_N, g: [G.linea({ t: 'Amonio y nitrito durante la puesta en marcha', x: 'Día', y: 'mg/L N', series: [{ n: 'Amonio total', p: L(1) }, { n: 'Nitrito', p: L(2) }] }), G.linea({ t: 'Nitrato acumulado', x: 'Día', y: 'mg/L N', series: [{ n: 'Nitrato', p: L(3), area: 1, c: 2 }] })], c: [['warning', 'El nitrito llega después del amonio. No siembres al ver bajar el amonio: espera a que ambos estén por debajo de 0,5 mg/L.', 'timmons'], v.T < 18 ? ['warning', 'Agua fría: la maduración puede tardar dos o tres veces más. Siembra medio filtrante de un sistema sano.', 'timmons'] : ['info', 'Sembrar medio maduro acorta semanas, pero puede traer patógenos: úsalo solo de origen conocido.', 'timmons'], v.pH < 7 ? ['serious', 'Bajo pH 7 la nitrificación se frena. Sube la alcalinidad.', 'timmons'] : ['good', 'pH favorable para las bacterias nitrificantes.', 'timmons']], nota: 'Modelo tipo Monod con parámetros promedio. Muestra el orden y la forma de los picos; la fecha real se confirma midiendo.' };
  },
  e: [['µ = µ_{máx} · {S}//{K_s + S}', 'Crecimiento de Monod para AOB y NOB'], ['{dX}//{dt} = (µ − k_d) · X', '']], ref: ['timmons', 'srac45']
}, {
  id: 'bomba', s: 'infra', t: 'Bombeo y tuberías', d: 'Pérdidas por Darcy-Weisbach y Colebrook', i: [n('Q', 'Caudal', 'L/s', 5, .01, 1000, .1), n('D', 'Diámetro interno', 'mm', 76, 8, 1000, 1), n('L', 'Longitud', 'm', 60, .5, 10000, 1), sel('m', 'Material', '0.0015', [['0.0015', 'PVC o PE'], ['0.15', 'Hierro galvanizado'], ['0.045', 'Acero comercial'], ['0.26', 'Hierro fundido'], ['1', 'Concreto']]), n('k', 'Suma de coeficientes K', '', 8, 0, 100, .5), n('h', 'Altura estática', 'm', 5, 0, 200, .5), n('T', 'Temperatura', '°C', 20, 1, 40, 1), n('ef', 'Eficiencia del conjunto', '%', 60, 10, 90, 1), n('hr', 'Horas al día', 'h', 24, .5, 24, .5), n('ta', 'Tarifa eléctrica', '$/kWh', 850, 0, 5000, 10)],
  f(v) {
    const H = q => { const p = Q.perdidas(q / 1000, v.D / 1000, v.L, +v.m / 1000, v.k, v.T); return { ...p, H: v.h + p.hf + p.hm }; }, p = H(v.Q), kw = v.Q / 1000 * 9.81 * p.H / (v.ef / 100), s = p.V > 2.5 ? 'serious' : p.V > 2 || p.V < .5 ? 'warning' : 'good';
    const ds = [50.8, 63.5, 76.2, 101.6, 152.4, 203.2].map((d, i) => { const r = Q.perdidas(v.Q / 1000, d / 1000, v.L, +v.m / 1000, v.k, v.T), w = v.Q / 1000 * 9.81 * (v.h + r.hf + r.hm) / (v.ef / 100); return { n: ['2"', '2½"', '3"', '4"', '6"', '8"'][i], v: w * v.hr * 30 }; });
    return {
      r: [['Altura dinámica total', p.H, 'm'], ['Potencia eléctrica', kw, 'kW'], ['En caballos', kw / .7457, 'HP'], ['Velocidad', p.V, 'm/s', s], ['Reynolds', p.Re, p.Re < 2300 ? 'laminar' : p.Re < 4000 ? 'transición' : 'turbulento', null, 0], ['Factor de fricción f', p.f, '', null, 5], ['Pérdida por fricción', p.hf, 'm'], ['Pérdida por accesorios', p.hm, 'm'], ['Costo mensual', kw * v.hr * 30 * v.ta, '$', null, 0]], dib: DG.tuberia({ h: v.h, v: p.V, H: p.H }),
      g: [G.linea({ t: 'Curva del sistema', x: 'Caudal L/s', y: 'Altura m', y0: 0, series: [{ n: 'Sistema', p: rango(.001, v.Q * 2, 50, q => H(Math.max(q, .001)).H) }], vl: [{ x: v.Q, n: 'Operación' }] }), G.barras({ t: 'Energía mensual según el diámetro', u: 'kWh', d: ds })],
      c: [p.V > 2 ? [s, 'Velocidad alta: mucha fricción y riesgo de golpe de ariete. Sube un diámetro comercial.', 'white'] : p.V < .5 ? ['warning', 'Velocidad baja: los sólidos se depositarán. En retorno de RAS busca más de 0,6–0,9 m/s.', 'timmons'] : ['good', 'Velocidad dentro de 0,5–2 m/s.', 'white'], (p.hf + p.hm) > v.h ? ['warning', 'Gastas más energía venciendo pérdidas que elevando agua. El cambio de diámetro se paga con la factura.', 'white'] : ['good', 'Las pérdidas son menores que el desnivel.', 'white'], ['info', 'Elige una bomba cuya curva cruce la del sistema cerca de su punto de máxima eficiencia y comprueba el NPSH.', 'white']]
    };
  },
  e: [['h_f = f · {L}//{D} · {V²}//{2g}', 'Darcy-Weisbach'], ['{1}//{√{f}} = −2·log({ε/D}//{3,7} + {2,51}//{Re·√{f}})', 'Colebrook-White, resuelta por Newton-Raphson'], ['P = {ρ·g·Q·H}//{η}', 'Potencia']], ref: ['colebrook', 'white', 'hidalgo']
}, {
  id: 'aforo', s: 'infra', t: 'Aforo y vertederos', d: 'Cuánta agua pasa', i: [sel('m', 'Método', 'rect', [['rect', 'Vertedero rectangular'], ['cont', 'Rectangular con contracciones'], ['tri', 'Vertedero triangular'], ['flo', 'Flotador'], ['vol', 'Volumétrico']]), n('L', 'Ancho del vertedero', 'm', .6, .05, 20, .05), n('h', 'Carga de agua', 'm', .12, .005, 2, .005), n('an', 'Ángulo (triangular)', '°', 90, 20, 120, 5), n('d', 'Distancia del flotador', 'm', 8, .5, 100, .5), n('t', 'Tiempo', 's', 10.64, .1, 3600, .1), n('A', 'Área mojada', 'm²', .495, .001, 1000, .01), n('k', 'Corrección del flotador', '', 1, .5, 1, .01), n('V', 'Volumen recogido', 'L', 20, .1, 10000, 1)],
  f(v) {
    const F = h => v.m === 'rect' ? 1.84 * v.L * h ** 1.5 : v.m === 'cont' ? 1.84 * Math.max(0, v.L - .2 * h) * h ** 1.5 : 8 / 15 * .58 * Math.sqrt(19.62) * Math.tan(v.an * Math.PI / 360) * h ** 2.5, ve = ['rect', 'cont', 'tri'].includes(v.m);
    const q = ve ? F(v.h) : v.m === 'flo' ? v.d / v.t * v.A * v.k : v.V / v.t / 1000;
    return { r: [['Caudal', q * 1000, 'L/s'], ['Por hora', q * 3600, 'm³/h'], ['Por día', q * 86400, 'm³/día', null, 0], ...(v.m === 'flo' ? [['Velocidad', v.d / v.t * v.k, 'm/s']] : [])], dib: ve && v.m !== 'tri' ? DG.vertedero(v.L, v.h) : '', g: ve ? [G.linea({ t: 'Curva de calibración', x: 'Carga m', y: 'L/s', series: [{ n: 'Caudal', p: rango(0, v.h * 2, 40, h => F(h) * 1000) }], vl: [{ x: v.h, n: 'Actual' }] })] : [], c: [v.m === 'flo' ? ['warning', 'El flotador mide la velocidad superficial, mayor que la media. Para caudal de diseño aplica una corrección de 0,80–0,85.', 'monsalve'] : ve ? [v.h < .03 ? 'warning' : 'good', v.h < .03 ? 'Con menos de 3 cm de carga la lámina se adhiere y la fórmula falla.' : 'Mide la carga a una distancia de al menos 4 veces h aguas arriba.', 'chow'] : ['good', 'El método volumétrico es el más exacto para caudales pequeños. Promedia tres repeticiones.', 'monsalve'], ['info', 'Afora en época seca: ese es el caudal que sostiene tu producción.', 'monsalve']] };
  },
  e: [['Q = 1,84 · L · h^{1,5}', 'Rectangular (Francis)'], ['Q = 1,84 · (L − 0,2·h) · h^{1,5}', 'Con dos contracciones'], ['Q = {8}//{15} · C_d · √{2g} · tan({θ}//{2}) · h^{2,5}', 'Triangular, C_d = 0,58'], ['Q = k · {d}//{t} · A', 'Flotador']], ref: ['chow', 'monsalve', 'hidalgo']
}, {
  id: 'canal', s: 'infra', t: 'Canal abierto', d: 'Capacidad por la ecuación de Manning', i: [n('b', 'Ancho del fondo', 'm', .5, 0, 20, .05), n('y', 'Altura del agua', 'm', .35, .01, 5, .01), n('z', 'Talud', ': 1', 1.5, 0, 4, .1), n('S', 'Pendiente', '%', .2, .001, 20, .01), sel('n', 'Revestimiento', '0.025', [['0.013', 'Concreto liso'], ['0.015', 'Concreto rugoso'], ['0.025', 'Tierra limpia'], ['0.035', 'Tierra con vegetación'], ['0.012', 'Geomembrana o PVC']])],
  f(v) {
    const F = y => { const A = (v.b + v.z * y) * y, P = v.b + 2 * y * Math.sqrt(1 + v.z ** 2), V = (A / P) ** (2 / 3) * Math.sqrt(v.S / 100) / +v.n; return { A, V, q: V * A, R: A / P, T: v.b + 2 * v.z * y }; }, r = F(v.y), fr = r.V / Math.sqrt(9.81 * r.A / (r.T || 1e-9)), tie = +v.n >= .025, s = tie && r.V > .9 ? 'serious' : r.V < .3 ? 'warning' : 'good';
    return { r: [['Caudal', r.q * 1000, 'L/s', null, 1], ['Velocidad', r.V, 'm/s', s], ['Área mojada', r.A, 'm²'], ['Radio hidráulico', r.R, 'm'], ['Froude', fr, fr < 1 ? 'subcrítico' : 'supercrítico', fr > .85 && fr < 1.15 ? 'warning' : null]], g: [G.linea({ t: 'Capacidad según el nivel', x: 'Altura del agua m', y: 'L/s', series: [{ n: 'Caudal', p: rango(0.001, v.y * 1.8, 40, y => F(y).q * 1000) }], vl: [{ x: v.y, n: 'Nivel' }] })], c: [s === 'serious' ? ['serious', 'En tierra, más de 0,9 m/s erosiona el canal. Reviste o reduce la pendiente.', 'chow'] : s === 'warning' ? ['warning', 'Menos de 0,3 m/s: se sedimenta y crece maleza.', 'chow'] : ['good', 'Velocidad que no erosiona ni sedimenta.', 'chow'], ['info', 'Suma 20–30 % de borde libre sobre el nivel de diseño.', 'coche']] };
  },
  e: [['Q = {1}//{n} · A · R^{2/3} · S^{1/2}', 'Manning, unidades SI']], ref: ['chow', 'coche']
}, {
  id: 'estanque', s: 'infra', t: 'Estanque en tierra', d: 'Geometría, excavación y dique', i: [n('L', 'Largo del espejo', 'm', 50, 3, 1000, 1), n('A', 'Ancho del espejo', 'm', 30, 3, 500, 1), n('h', 'Profundidad media', 'm', 1.2, .3, 5, .05), n('z', 'Talud interno', ': 1', 2, 0, 4, .1), n('ze', 'Talud externo', ': 1', 1.5, 0, 4, .1), n('bl', 'Borde libre', 'm', .4, .1, 2, .05), n('co', 'Ancho de corona', 'm', 2.5, .5, 8, .1), n('as', 'Asentamiento', '%', 15, 0, 40, 1), n('q', 'Caudal de llenado', 'L/s', 5, .1, 1000, .5), n('p', 'Pendiente del fondo', '%', 1, 0, 5, .1)],
  f(v) {
    const l2 = v.L - 2 * v.z * v.h, a2 = v.A - 2 * v.z * v.h; if (l2 <= 0 || a2 <= 0) falla('Los taludes se cruzan antes de llegar al fondo. Reduce profundidad o talud.');
    const V = v.h / 6 * (v.L * v.A + 4 * (v.L - v.z * v.h) * (v.A - v.z * v.h) + l2 * a2), H = (v.h + v.bl) * (1 + v.as / 100), sd = H * (v.co + (v.z + v.ze) / 2 * H), per = 2 * (v.L + v.A) + 4 * (v.co + 2 * v.z * v.bl), dq = sd * per, ll = V * 1000 / v.q / 86400, rel = v.L / v.A;
    return { r: [['Volumen de agua', V, 'm³', null, 0], ['Espejo de agua', v.L * v.A, 'm²', null, 0], ['Área del fondo', l2 * a2, 'm²', null, 0], ['Altura del dique a construir', H, 'm'], ['Base del dique', v.co + (v.z + v.ze) * H, 'm'], ['Tierra compactada en diques', dq, 'm³', null, 0], ['Tiempo de llenado', ll, 'días', ll > 7 ? 'warning' : 'good', 1], ['Desnivel del fondo', l2 * v.p / 100, 'm']], dib: DG.estanque(v.L, v.A, v.h, v.z, v.bl), c: [v.z < 1.5 ? ['serious', 'Un talud menor de 1,5:1 se desploma en casi cualquier suelo. Usa 2:1 en arcilla y 3:1 en suelos arenosos.', 'coche'] : ['good', 'Talud interno estable para suelo arcilloso.', 'coche'], rel < 1.4 || rel > 4 ? ['warning', `Relación largo:ancho de ${nf(rel, 1)}. Entre 2 y 3 facilita pescar con red y renovar agua.`, 'coche'] : ['good', 'Proporción cómoda para la cosecha.', 'coche'], v.p < .5 ? ['warning', 'Con menos de 0,5 % de pendiente quedan charcos al vaciar. Usa 1–2 % hacia la caja de pesca.', 'coche'] : ['good', 'El fondo drena bien hacia la caja de pesca.', 'coche'], ['info', 'Antes de excavar prueba el suelo: más de 20–30 % de arcilla e índice de plasticidad entre 8 y 20 para retener agua.', 'coche']] };
  },
  e: [['V = {h}//{6} · (A_1 + 4·A_m + A_2)', 'Prismoide'], ['S_d = H · (c + {z_i + z_e}//{2} · H)', 'Sección del dique'], ['H = (h + bl) · (1 + as)', 'Altura con asentamiento']], ref: ['coche', 'hidalgo']
}, {
  id: 'balance', s: 'infra', t: 'Balance hídrico', d: 'Evaporación, lluvia e infiltración del año', i: [n('A', 'Espejo de agua', 'm²', 5000, 1, 1e7, 100), n('lat', 'Latitud', '° (sur negativo)', 1.2, -60, 60, .1), n('tx', 'Temperatura máxima', '°C', 26, -5, 48, .5), n('tn', 'Temperatura mínima', '°C', 15, -20, 40, .5), txt('pp', 'Lluvia mensual (mm), enero a diciembre', '96 88 112 125 98 46 28 24 52 118 130 106', '12 valores'), n('inf', 'Infiltración', 'mm/día', 4, 0, 100, .5), n('rc', 'Recambio diario', '%', 0, 0, 100, 1), n('h', 'Profundidad', 'm', 1.2, .2, 10, .1)],
  f(v) {
    const p = listaN(v.pp); if (p.length !== 12) falla('Escribe exactamente 12 valores de lluvia.'); if (v.tx <= v.tn) falla('La temperatura máxima debe superar a la mínima.');
    const d = [31, 28.25, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], ev = d.map((x, i) => Q.et0(v.tx, v.tn, Q.Ra(v.lat, i + 1)) * 1.05 * x), nec = d.map((x, i) => ev[i] + v.inf * x + v.h * 10 * v.rc * x - p[i]), m = nec.map(x => Math.max(0, x) * v.A / 1000), mx = Math.max(...m), im = m.indexOf(mx), ms = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'], S = a => a.reduce((x, y) => x + y, 0);
    return { r: [['Caudal de reposición en el mes crítico', mx * 1000 / d[im] / 86400, 'L/s'], ['Mes crítico', ms[im], ''], ['Agua anual', S(m), 'm³', null, 0], ['Evaporación anual', S(ev), 'mm', null, 0], ['Lluvia anual', S(p), 'mm', null, 0]], g: [G.linea({ t: 'Evaporación y lluvia', x: 'Mes', y: 'mm/mes', y0: 0, series: [{ n: 'Evaporación', p: ev.map((x, i) => [i + 1, x]), c: 1 }, { n: 'Lluvia', p: p.map((x, i) => [i + 1, x]), c: 0 }] }), G.barras({ t: 'Agua que debes reponer', u: 'm³', d: m.map((x, i) => ({ n: ms[i], v: x })) })], c: [v.inf > 10 ? ['serious', 'Infiltración alta. Compacta con arcilla, usa bentonita o geomembrana antes de ampliar la captación.', 'coche'] : ['good', 'Infiltración aceptable para estanque en tierra.', 'coche'], ['info', `Dimensiona la captación para ${ms[im]}, no para el promedio anual.`, 'monsalve'], ['info', 'Hargreaves usa solo temperatura. Con datos de viento, humedad y radiación, Penman es más exacto.', 'fao56']] };
  },
  e: [['ET_0 = 0,0023 · R_a · (T_m + 17,8) · √{T_x − T_n}', 'Hargreaves-Samani, mm/día'], ['E_{estanque} ≈ 1,05 · ET_0', 'Coeficiente FAO-56 para agua abierta'], ['R = E + I + recambio − P', 'Reposición']], ref: ['fao56', 'monsalve']
}, {
  id: 'cuenca', s: 'infra', t: 'Cuenca y crecida', d: 'Forma, tiempo de concentración y caudal máximo', i: [n('A', 'Área', 'km²', 2.4, .01, 5000, .1), n('P', 'Perímetro', 'km', 7.2, .1, 1000, .1), n('L', 'Longitud axial', 'km', 2.6, .1, 300, .1), n('Lc', 'Longitud del cauce', 'km', 3, .1, 500, .1), n('dH', 'Desnivel del cauce', 'm', 320, 1, 5000, 10), n('I', 'Intensidad de lluvia', 'mm/h', 60, 1, 300, 1), n('c', 'Coeficiente de escorrentía', '', .35, .05, .95, .05)],
  f(v) {
    const K = .28 * v.P / Math.sqrt(v.A), f = v.A / v.L ** 2, S = v.dH / (v.Lc * 1000), tc = .0195 * (v.Lc * 1000) ** .77 * S ** -.385, q = v.c * v.I * v.A / 3.6; if (K < 1) falla('Ese perímetro es menor que el de un círculo con la misma área. Revisa los datos.');
    const r1 = K * Math.sqrt(v.A) / 1.12, di = 1 - (1.12 / K) ** 2, rl = di >= 0 ? r1 * (1 + Math.sqrt(di)) : null, rw = di >= 0 ? r1 * (1 - Math.sqrt(di)) : null;
    return { r: [['Caudal máximo', q, 'm³/s'], ['Compacidad Kc (Gravelius)', K, K < 1.25 ? 'redonda' : K < 1.5 ? 'ovalada' : 'alargada'], ['Factor de forma', f, ''], ['Ancho medio', v.A / v.L, 'km'], ['Pendiente del cauce', S * 100, '%'], ['Tiempo de concentración', tc, 'min', null, 0], ['Rectángulo equivalente', rl ? `${nf(rl)} × ${nf(rw)}` : 'no definido', rl ? 'km' : '']], dib: DG.cuenca(K, f), c: [K < 1.25 ? ['warning', 'Cuenca casi circular: el agua llega toda a la vez. Espera crecidas súbitas y ubica la bocatoma con protección.', 'monsalve'] : ['info', 'Forma que reparte la llegada del agua y suaviza las crecidas.', 'monsalve'], v.A > 1 ? ['warning', 'El método racional es confiable en cuencas pequeñas, de menos de 1 a 2,5 km². Para esta, confirma con un hidrograma o registros.', 'chow'] : ['good', 'Tamaño apropiado para el método racional.', 'chow'], ['info', 'Usa la intensidad de una lluvia que dure lo mismo que el tiempo de concentración, con el periodo de retorno que exija tu norma.', 'chow']] };
  },
  e: [['K_c = 0,28 · {P}//{√{A}}', 'Coeficiente de Gravelius'], ['t_c = 0,0195 · L^{0,77} · S^{−0,385}', 'Kirpich, minutos y metros'], ['Q = {C · I · A}//{3,6}', 'Método racional, km² y mm/h']], ref: ['monsalve', 'chow', 'hidalgo']
}, {
  id: 'desarenador', s: 'infra', t: 'Desarenador', d: 'Sedimentación por Stokes', i: [n('Q', 'Caudal', 'L/s', 20, .1, 5000, 1), n('d', 'Diámetro de partícula', 'mm', .1, .01, 1, .01), n('G', 'Gravedad específica', '', 2.65, 1.01, 4, .05), n('T', 'Temperatura', '°C', 12, 1, 40, 1), n('k', 'Factor de seguridad', '', 2.75, 1, 8, .05), n('h', 'Profundidad útil', 'm', 1.5, .3, 5, .1), n('r', 'Relación largo:ancho', ': 1', 4, 2, 10, .5)],
  f(v) {
    const nu = Q.nu(v.T); let w = Q.stokes(v.d, v.G, v.T), re = w * v.d / 1000 / nu, tr = re > 1;
    if (tr) for (let i = 0; i < 200; i++) { const r = w * v.d / 1000 / nu, cd = 24 / r + 3 / Math.sqrt(r) + .34; w = (w + Math.sqrt(4 * 9.81 * (v.G - 1) * v.d / 1000 / (3 * cd))) / 2; } re = w * v.d / 1000 / nu;
    const q = v.Q / 1000, As = q * v.k / w, b = Math.sqrt(As / v.r), L = b * v.r, V = As * v.h, t = V / q, vh = q / (b * v.h), vr = Math.sqrt(8 * .04 / .03 * 9.81 * (v.G - 1) * v.d / 1000);
    return { r: [['Área superficial', As, 'm²'], ['Largo', L, 'm'], ['Ancho', b, 'm'], ['Velocidad de caída', w * 100, 'cm/s'], ['Retención', t / 60, 'min', t / 60 < 20 ? 'warning' : 'good', 0], ['Carga superficial', q / As * 86400, 'm³/m²·día', null, 0], ['Velocidad horizontal', vh * 100, 'cm/s', vh < vr ? 'good' : 'serious'], ['Velocidad de resuspensión', vr * 100, 'cm/s'], ['Reynolds', re, '']], c: [tr ? ['info', 'Reynolds mayor que 1: se aplicó la corrección de arrastre en transición en lugar de Stokes.', 'white'] : ['good', 'Régimen laminar: la ley de Stokes es válida.', 'white'], vh < vr ? ['good', 'El flujo no levantará lo sedimentado.', 'ras330'] : ['serious', 'El flujo arrastraría el sedimento: aumenta la sección.', 'ras330'], ['info', 'Pon pantalla difusora a la entrada, tolva de lodos con 5–8 % de pendiente y un canal de paso directo para limpiar sin cortar el agua.', 'ras330']] };
  },
  e: [['V_s = {g · (G_s − 1) · d²}//{18 · ν}', 'Stokes'], ['A_s = {Q · k}//{V_s}', 'Área superficial; k depende del grado de remoción y las pantallas'], ['V_r = √{{8k}//{f} · g · (G_s − 1) · d}', 'Resuspensión']], ref: ['ras330', 'white', 'hidalgo']
}, {
  id: 'suelo', s: 'infra', t: 'Suelo para estanques', d: 'Textura, plasticidad y aptitud', i: [n('ar', 'Arcilla', '%', 32, 0, 100, 1), n('li', 'Limo', '%', 30, 0, 100, 1), n('ll', 'Límite líquido', '%', 38, 5, 120, 1), n('lp', 'Límite plástico', '%', 22, 3, 80, 1), n('mo', 'Materia orgánica', '%', 3, 0, 60, .5), n('pH', 'pH del suelo', '', 6, 2, 10, .1)],
  f(v) {
    const a = 100 - v.ar - v.li, ip = v.ll - v.lp; if (a < 0) falla('Arcilla y limo suman más de 100 %.'); if (ip < 0) falla('El límite líquido debe ser mayor que el plástico.');
    const tx = v.ar >= 40 ? (v.li >= 40 ? 'arcillo-limoso' : a > 45 ? 'arcillo-arenoso' : 'arcilloso') : v.ar >= 27 ? (a > 45 ? 'franco-arcillo-arenoso' : a <= 20 ? 'franco-arcillo-limoso' : 'franco-arcilloso') : v.ar >= 20 && a > 45 && v.li < 28 ? 'franco-arcillo-arenoso' : v.li >= 80 && v.ar < 12 ? 'limoso' : v.li >= 50 ? 'franco-limoso' : v.li + 1.5 * v.ar < 15 ? 'arenoso' : v.li + 2 * v.ar < 30 ? 'arenoso franco' : a > 52 || (v.ar < 7 && v.li < 50) ? 'franco-arenoso' : 'franco', sA = v.ar >= 20 && v.ar <= 55 ? 'good' : v.ar < 12 ? 'serious' : 'warning', sI = ip >= 8 && ip <= 20 ? 'good' : ip > 30 || ip < 4 ? 'serious' : 'warning', sM = v.mo > 20 ? 'serious' : v.mo > 10 ? 'warning' : 'good';
    const ca = ip > .73 * (v.ll - 20) ? (v.ll > 50 ? 'CH' : 'CL') : (v.ll > 50 ? 'MH' : 'ML');
    return { r: [['Textura', tx, ''], ['Índice de plasticidad', ip, '%', sI], ['Arcilla', v.ar, '%', sA], ['Arena', a, '%'], ['Finos según carta de Casagrande', ca, ''], ['Materia orgánica', v.mo, '%', sM]], g: [G.barras({ t: 'Composición', u: '%', max: 100, d: [{ n: 'Arcilla', v: v.ar, c: 1 }, { n: 'Limo', v: v.li, c: 3 }, { n: 'Arena', v: a, c: 0 }] })], c: [sA === 'good' ? ['good', 'Arcilla suficiente para sellar el fondo si compactas por capas de 15–20 cm con humedad óptima.', 'coche'] : [sA, v.ar < 20 ? 'Poca arcilla: habrá filtración. Considera núcleo arcilloso, bentonita o geomembrana.' : 'Arcilla muy alta: se agrieta al secar. Evita vaciados largos y mezcla con material más grueso en los taludes.', 'coche'], sI === 'good' ? ['good', 'Plasticidad adecuada para diques.', 'coche'] : [sI, 'Plasticidad fuera de 8–20 %: los diques serán difíciles de compactar o se fisurarán.', 'coche'], v.pH < 5 ? ['serious', 'Suelo muy ácido: puede ser sulfato-ácido en zona costera. Analiza el azufre antes de excavar.', 'boyd'] : v.pH < 6.5 ? ['warning', 'Encala el suelo seco entre ciclos para llevarlo a pH 7–8.', 'boyd'] : ['good', 'pH favorable para descomponer la materia orgánica.', 'boyd'], sM !== 'good' ? [sM, 'Retira la capa orgánica: consume oxígeno y asienta los diques.', 'boyd'] : ['good', 'Materia orgánica aceptable.', 'boyd']] };
  },
  e: [['IP = LL − LP', 'Índice de plasticidad de Atterberg'], ['IP_A = 0,73 · (LL − 20)', 'Línea A de Casagrande']], ref: ['coche', 'boyd', 'hidalgo']
}, {
  id: 'solar', s: 'infra', t: 'Energía solar', d: 'Paneles y baterías para equipos', i: [txt('eq', 'Equipo: vatios y horas al día', 'Bomba 60 24\nAireador 35 16', 'Una línea por equipo'), n('hs', 'Horas sol pico', 'h/día', 4.2, 1, 8, .1), n('pr', 'Rendimiento del sistema', '%', 75, 40, 95, 1), n('wp', 'Potencia del panel', 'W', 450, 50, 750, 10), n('au', 'Autonomía', 'días', 1.5, 0, 7, .5), n('vb', 'Voltaje de baterías', 'V', 24, 12, 96, 12), n('pd', 'Profundidad de descarga', '%', 80, 20, 95, 5)],
  f(v) {
    const q = String(v.eq).split('\n').map(l => { const m = l.replace(/,/g, '.').match(/^(.*?)(\d+(?:\.\d+)?)\s+(\d+(?:\.\d+)?)\s*$/); return m && { n: m[1].trim() || 'Equipo', v: m[2] * m[3] / 1000, w: +m[2] }; }).filter(Boolean); if (!q.length) falla('Escribe por ejemplo: Bomba 60 24');
    const E = q.reduce((s, x) => s + x.v, 0), kwp = E / (v.hs * v.pr / 100), np = Math.ceil(kwp * 1000 / v.wp), bat = E * v.au / (v.pd / 100);
    return { r: [['Paneles', np, `de ${nf(v.wp)} W`, null, 0], ['Consumo diario', E, 'kWh'], ['Potencia solar', kwp, 'kWp'], ['Banco de baterías', bat, 'kWh'], ['Capacidad', bat * 1000 / v.vb, `Ah a ${v.vb} V`, null, 0], ['Inversor mínimo', q.reduce((s, x) => s + x.w, 0) * 1.5, 'W', null, 0]], g: [G.barras({ t: 'Consumo por equipo', u: 'kWh/día', d: q })], c: [v.au < 1 ? ['serious', 'Menos de un día de autonomía arriesga el cultivo: la aireación nocturna es justo cuando no hay sol.', 'timmons'] : ['good', 'La autonomía cubre la noche y un día nublado parcial.', 'timmons'], ['info', 'Usa las horas sol pico del mes más nublado. Los motores piden 3–6 veces su corriente al arrancar: confirma el pico del inversor.', 'hidalgo']] };
  },
  e: [['kWp = {E}//{HSP · PR}', 'Potencia del arreglo'], ['C_{bat} = {E · autonomía}//{DoD}', 'Energía almacenada']], ref: ['timmons', 'hidalgo']
});
