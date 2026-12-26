/* Herramientas nuevas de Aquapp 3.1: canal de corriente, bocatoma, carbono en biofloc, alcalinidad y acuaponía */
'use strict';
Object.assign(REF, {
  hinshaw: 'Hinshaw J.M. (2000). Trout farming: carrying capacity and inventory management. SRAC Publication No. 222. Southern Regional Aquaculture Center.',
  piper: 'Piper R.G., McElwain I.B., Orme L.E., McCraren J.P., Fowler L.G., Leonard J.R. (1982). Fish Hatchery Management. U.S. Fish and Wildlife Service, Washington D.C.',
  usbrwmm: 'U.S. Bureau of Reclamation (2001). Water Measurement Manual, 3.ª ed., cap. 9: Submerged orifices. Denver.',
  avnimelech99: 'Avnimelech Y. (1999). Carbon/nitrogen ratio as a control element in aquaculture systems. Aquaculture 176: 227–235.',
  ebeling06: 'Ebeling J.M., Timmons M.B., Bisogni J.J. (2006). Engineering analysis of the stoichiometry of photoautotrophic, autotrophic, and heterotrophic removal of ammonia–nitrogen in aquaculture systems. Aquaculture 257: 346–358.',
  rakocy454: 'Rakocy J.E., Masser M.P., Losordo T.M. Recirculating aquaculture tank production systems: aquaponics, integrating fish and plant culture. SRAC Publication No. 454.'
});
const LB_FT3 = 16.0185, LB_GPM = 0.45359 / 0.0630902; /* kg/m³ por lb/ft³ y kg por L/s por lb/gpm */
C.push({
  id: 'raceway', s: 'infra', t: 'Canal de corriente (raceway)', d: 'Carga por espacio y por caudal', i: [n('L', 'Largo útil', 'm', 30, 2, 200, .5), n('W', 'Ancho', 'm', 2, .3, 10, .1), n('d', 'Profundidad del agua', 'm', .8, .2, 2.5, .05), n('ns', 'Secciones separadas por mallas', '', 3, 1, 10, 1), n('Q', 'Caudal de entrada', 'L/s', 40, .5, 2000, .5), n('lt', 'Longitud de los peces', 'cm', 20, 2, 60, .5), n('B', 'Biomasa actual', 'kg', 1500, 0, 1e5, 10), sel('k', 'Criterio', '1', [['0.5', 'Prudente (0,5 × longitud)'], ['0.75', 'Intermedio (0,75 × longitud)'], ['1', 'Máximo (1 × longitud)']]), n('od', 'Oxígeno del agua que entra, % de saturación', '%', 100, 40, 120, 1)],
  f(v) {
    const V = v.L * v.W * v.d, li = v.lt / 2.54, k = +v.k, fo = Math.min(1, v.od / 100), Bd = Math.min(k * li, 4.5) * LB_FT3 * V, Bf = k * li * LB_GPM * v.Q * fo, Bm = Math.min(Bd, Bf), lim = Bd < Bf ? 'el espacio' : 'el caudal', vel = v.Q / 1000 / (v.W * v.d) * 100, R = v.Q * 3.6 / V, uso = Bm ? v.B / Bm * 100 : 0;
    return {
      r: [['Biomasa máxima', Bm, 'kg', uso > 100 ? 'bad' : uso > 85 ? 'warning' : 'good', 0], ['Uso de la capacidad', uso, '%', uso > 100 ? 'bad' : uso > 85 ? 'warning' : 'good', 0], ['Máximo por espacio', Bd, 'kg', null, 0], ['Máximo por caudal', Bf, 'kg', null, 0], ['Densidad actual', v.B / V, 'kg/m³', null, 1], ['Volumen', V, 'm³', null, 1], ['Recambios por hora', R, '', null, 1], ['Velocidad media del agua', vel, 'cm/s', null, 1]],
      g: [barr('Biomasa que admite cada criterio', 'kg', [['Por espacio', Bd], ['Por caudal', Bf], ['Tu biomasa', v.B]])],
      c: [[uso > 100 ? 'warning' : 'info', `Lo que limita la carga es ${lim}. ${uso > 100 ? 'Reparte peces en otro canal, aumenta el caudal o cosecha.' : 'Tienes margen hasta ' + nf(Bm, 0) + ' kg.'}`, 'hinshaw'], ['info', 'Los índices de densidad y de caudal crecen con la longitud del pez: a peces más grandes, más kilos por metro cúbico y por litro de agua.', 'piper'], v.od < 100 ? ['info', 'Con agua de entrada por debajo de la saturación, la capacidad por caudal se reduce en la misma proporción.', 'hinshaw'] : ['info', 'Muchos productores no pasan de 72 kg/m³ (4,5 lb/ft³) en engorde, sea cual sea la talla; la app aplica ese tope.', 'hinshaw']],
      nota: 'Índices para trucha según Hinshaw (2000): densidad y caudal de 0,5 a 1 vez la longitud del pez en pulgadas, en lb/ft³ y en lb por gal/min. La app los convierte a kg/m³ y kg por L/s.'
    };
  },
  e: [['B_{esp} = k · L_{pul} · 16,02 · V', 'Índice de densidad (lb/ft³ convertido a kg/m³)'], ['B_{cau} = k · L_{pul} · 7,19 · Q · OD%', 'Índice de caudal (lb/gpm convertido a kg por L/s)'], ['L_{pul} = {L_{cm}}//{2,54}', 'Longitud del pez en pulgadas']], ref: ['hinshaw', 'piper']
}, {
  id: 'bocatoma', s: 'infra', t: 'Bocatoma lateral', d: 'Orificio de captación con rejilla', i: [n('Qd', 'Caudal que necesitas', 'L/s', 50, .5, 5000, .5), n('b', 'Ancho del orificio', 'm', .5, .05, 5, .05), n('a', 'Alto del orificio', 'm', .3, .05, 3, .05), n('dh', 'Diferencia de nivel entre el río y el canal', 'm', .15, .02, 3, .01), n('nb', 'Barrotes de la rejilla', '', 6, 0, 60, 1), n('eb', 'Grosor de cada barrote', 'mm', 12, 3, 50, 1), n('ob', 'Obstrucción por hojas y basura', '%', 30, 0, 70, 5), n('cd', 'Coeficiente de descarga', '', .61, .5, .8, .01), n('br', 'Ancho del río', 'm', 4, .5, 200, .5), n('hr', 'Profundidad del río en estiaje', 'm', .6, .1, 10, .05)],
  f(v) {
    const A = v.b * v.a, fb = Math.max(.05, 1 - v.nb * v.eb / 1000 / v.b), An = A * fb * (1 - v.ob / 100), Q = v.cd * An * Math.sqrt(2 * 9.81 * v.dh) * 1000, Areq = v.Qd / 1000 / (v.cd * Math.sqrt(2 * 9.81 * v.dh)) / (fb * (1 - v.ob / 100)), vel = Q / 1000 / An, ok = Q >= v.Qd, sum = v.a + .15 > v.hr;
    return {
      r: [['Caudal que capta', Q, 'L/s', ok ? 'good' : 'bad', 1], ['Caudal que necesitas', v.Qd, 'L/s', null, 1], ['Área bruta necesaria', Areq, 'm²', null, 3], ['Área bruta actual', A, 'm²', null, 3], ['Área libre efectiva', An, 'm²', null, 3], ['Velocidad por la rejilla', vel, 'm/s', null, 2]],
      g: [G.linea({ t: 'Caudal según la diferencia de nivel', x: 'Diferencia de nivel (m)', y: 'L/s', series: [{ n: 'Caudal captado', p: rango(.02, Math.max(.5, v.dh * 3), 40, h => v.cd * An * Math.sqrt(2 * 9.81 * h) * 1000), area: 1 }], hl: [{ y: v.Qd, n: 'Necesitas' }], vl: [{ x: v.dh, n: 'Tu caso' }] })],
      c: [[ok ? 'info' : 'warning', ok ? 'El orificio alcanza en estiaje. Pon una compuerta para regular el exceso en crecidas.' : `Te faltan ${nf(v.Qd - Q, 1)} L/s: agranda el orificio a unos ${nf(Areq, 3)} m² o aumenta la diferencia de nivel.`, 'usbrwmm'], sum ? ['warning', 'El orificio queda muy cerca de la superficie del río en estiaje: con menos agua dejará de captar. Bájalo o construye un azud.', 'usbrwmm'] : ['info', 'La ecuación vale para orificio sumergido; con diferencias de nivel menores de unos 6 cm la medición pierde exactitud.', 'usbrwmm'], ['info', 'La obstrucción de la rejilla cambia mucho con la estación: límpiala a diario en época de lluvias.', 'usbrwmm']],
      nota: 'Ecuación de orificio sumergido Q = Cd·A·√(2g·Δh) con Cd = 0,61 (USBR). La app descuenta el área de los barrotes y la obstrucción que indiques.'
    };
  },
  e: [['Q = C_d · A_n · √{2 g Δh}', 'Orificio sumergido'], ['A_n = b · a · (1 − {n · e}//{b}) · (1 − obs)', 'Área libre de la rejilla']], ref: ['usbrwmm']
}, {
  id: 'biofloc', s: 'agua', t: 'Carbono para biofloc', d: 'Melaza o azúcar para controlar el amonio', i: [met('avn', [
    { k: 'avn', n: 'Relación C:N de Avnimelech (1999)', cu: 'Cálculo clásico para decidir cuánta fuente de carbono agregar por kilo de alimento en biofloc.', da: 'Alimento diario y su proteína, fracción excretada, carbono de la fuente y eficiencia bacteriana.', li: 'Supone que las bacterias convierten 40 % del carbono y que su C:N es 4. Ajusta según el amonio que midas.', ref: 'avnimelech99' },
    { k: 'ebe', n: 'Estequiometría heterótrofa (Ebeling 2006)', cu: 'Cuando quieres además el oxígeno, la alcalinidad y el floc que produce el proceso.', da: 'Alimento diario, proteína, fracción excretada y carbono de la fuente.', li: 'Usa 15,17 g de carbohidrato (6,07 g de carbono) por gramo de N amoniacal. Es el balance teórico completo.', ref: 'ebeling06' }]), n('A', 'Alimento por día', 'kg', 20, .1, 10000, .1), n('p', 'Proteína del alimento', '%', 30, 10, 60, 1), n('ex', 'Nitrógeno que llega al agua como amonio', '%', 50, 20, 80, 1), sel('fc', 'Fuente de carbono', '0.40', [['0.40', 'Azúcar o sacarosa (40 % C)'], ['0.30', 'Melaza (≈30 % C, varía)'], ['0.40', 'Almidón o harina de yuca (≈40 % C)'], ['0.50', 'Carbohidrato teórico (50 % C, valor de Avnimelech)']]), solo(n('E', 'Eficiencia de conversión bacteriana', '%', 40, 20, 60, 1), 'avn'), solo(n('cn', 'Relación C:N de las bacterias', '', 4, 3, 6, .5), 'avn')],
  f(v) {
    const N = v.A * v.p / 100 * .16 * v.ex / 100; let ch;
    if (v.met === 'ebe') ch = N * 6.07 / v.fc; else ch = N * v.cn / (v.fc * v.E / 100);
    const pc = ch / v.A * 100, r = [['Fuente de carbono por día', ch, 'kg', null, 2], ['Respecto al alimento', pc, '%', null, 0], ['Nitrógeno amoniacal por día', N * 1000, 'g', null, 0]];
    if (v.met === 'ebe') r.push(['Oxígeno que consumen las bacterias', N * 4.71, 'kg/día', null, 2], ['Alcalinidad consumida', N * 3.57, 'kg CaCO₃/día', null, 2], ['Floc producido (sólidos volátiles)', N * 8.07, 'kg/día', null, 1]);
    return {
      r, g: [barr('Carbono por kilo de alimento según la proteína', 'kg', [20, 25, 30, 35, 40].map(p => [p + ' %', (v.met === 'ebe' ? p / 100 * .16 * v.ex / 100 * 6.07 / v.fc : p / 100 * .16 * v.ex / 100 * v.cn / (v.fc * v.E / 100))]))],
      c: [['info', 'Reparte la fuente de carbono en varias tomas al día, disuelta en agua del estanque, y ajusta con el amonio que midas: si sube, aumenta; si el agua se pone espesa, reduce.', v.met === 'ebe' ? 'ebeling06' : 'avnimelech99'], ['warning', 'El proceso heterótrofo consume mucho oxígeno. Asegura aireación fuerte y continua antes de empezar.', 'ebeling06'], ['info', 'El contenido de carbono de la melaza cambia entre lotes; si puedes, pide su análisis.', 'avnimelech99']],
      nota: v.met === 'ebe' ? 'Ebeling et al. (2006): por gramo de N amoniacal se consumen 15,17 g de carbohidrato (6,07 g de C), 4,71 g de O₂ y 3,57 g de alcalinidad, y se producen 8,07 g de biomasa.' : 'Avnimelech (1999): carbohidrato = N amoniacal × C:N bacteriano ÷ (carbono de la fuente × eficiencia). Con 30 % de proteína y los valores por defecto da cerca de 48 % del alimento, como en el ejemplo del autor.'
    };
  },
  e: [['N = A · P · 0,16 · f_{ex}', 'Nitrógeno amoniacal que llega al agua'], ['CH = {N · C:N}//{f_C · E}', 'Avnimelech (1999)', ['avn']], ['CH = {6,07 · N}//{f_C}', 'Ebeling et al. (2006)', ['ebe']]], ref: ['avnimelech99', 'ebeling06']
}, {
  id: 'alcalinidad', s: 'agua', t: 'Reposición de alcalinidad', d: 'Bicarbonato o cal para la nitrificación', i: [met('aut', [
    { k: 'aut', n: 'Nitrificación (recirculación con biofiltro)', cu: 'Sistemas con biofiltro donde las bacterias nitrificantes oxidan el amonio a nitrato.', da: 'Alimento diario, proteína y fracción excretada.', li: '7,05 g de alcalinidad como CaCO₃ por gramo de N nitrificado.', ref: 'ebeling06' },
    { k: 'het', n: 'Heterótrofo (biofloc con carbono)', cu: 'Biofloc donde agregas carbono y las bacterias heterótrofas asimilan el amonio.', da: 'Los mismos.', li: '3,57 g de alcalinidad como CaCO₃ por gramo de N asimilado.', ref: 'ebeling06' }]), n('A', 'Alimento por día', 'kg', 20, .1, 10000, .1), n('p', 'Proteína del alimento', '%', 30, 10, 60, 1), n('ex', 'Nitrógeno que llega al agua como amonio', '%', 50, 20, 80, 1), sel('pr', 'Producto', 'bic', [['bic', 'Bicarbonato de sodio'], ['cal', 'Cal hidratada'], ['car', 'Carbonato de calcio (cal agrícola)']])],
  f(v) {
    const N = v.A * v.p / 100 * .16 * v.ex / 100, al = N * (v.met === 'het' ? 3.57 : 7.05), fp = { bic: 84.007 / 50.04, cal: 37.05 / 50.04, car: 1 }[v.pr], kg = al * fp, nom = { bic: 'bicarbonato de sodio', cal: 'cal hidratada', car: 'carbonato de calcio' }[v.pr];
    return {
      r: [['Producto por día', kg, 'kg', null, 2], ['Alcalinidad consumida', al, 'kg CaCO₃/día', null, 2], ['Por kilo de alimento', kg / v.A * 1000, 'g', null, 0], ['Nitrógeno procesado', N * 1000, 'g/día', null, 0]],
      g: [barr('Producto por día para cada opción', 'kg', [['Bicarbonato', al * 84.007 / 50.04], ['Cal hidratada', al * 37.05 / 50.04], ['Carbonato de calcio', al]])],
      c: [['info', 'Mide la alcalinidad cada semana y ajusta: los valores del cálculo reponen lo que consume el proceso, no corrigen una alcalinidad que ya está baja.', 'ebeling06'], v.pr === 'cal' ? ['warning', 'La cal hidratada sube el pH rápido: agrégala en dosis pequeñas, disuelta y lejos de los peces.', 'boyd'] : v.pr === 'car' ? ['info', 'El carbonato de calcio se disuelve lento en agua con pH sobre 7; es mejor para estanques en tierra que para recirculación.', 'boyd'] : ['info', 'El bicarbonato es el más seguro en recirculación: casi no cambia el pH de golpe.', 'ebeling06']],
      nota: `Ebeling et al. (2006). Conversión a ${nom} por pesos equivalentes: 1 g de alcalinidad como CaCO₃ equivale a ${nf(fp, 2)} g de producto.`
    };
  },
  e: [['Alc = N · 7,05', 'Nitrificación', ['aut']], ['Alc = N · 3,57', 'Proceso heterótrofo', ['het']], ['m = Alc · {PE_{prod}}//{PE_{CaCO₃}}', 'Paso a producto por peso equivalente']], ref: ['ebeling06', 'boyd']
}, {
  id: 'acuaponia', s: 'prod', t: 'Acuaponía: peces y plantas', d: 'Área de cultivo según el alimento', i: [n('A', 'Alimento por día', 'g', 1000, 10, 1e6, 10), n('r', 'Tasa de alimento por área de plantas', 'g/m²·día', 80, 60, 100, 1), n('dp', 'Plantas por metro cuadrado', '', 20, 1, 60, 1)],
  f(v) {
    const S = v.A / v.r, S1 = v.A / 100, S2 = v.A / 60;
    return {
      r: [['Área de cultivo de plantas', S, 'm²', null, 1], ['Rango recomendado', S1, '–' + nf(S2, 1) + ' m²', null, 1], ['Plantas', S * v.dp, '', null, 0], ['Alimento por m² de plantas', v.r, 'g/día', null, 0]],
      g: [G.linea({ t: 'Área de plantas según el alimento diario', x: 'Alimento (g/día)', y: 'm²', series: [{ n: '60 g/m²', p: rango(0, v.A * 2, 30, a => a / 60) }, { n: '100 g/m²', p: rango(0, v.A * 2, 30, a => a / 100) }], vl: [{ x: v.A, n: 'Tu sistema' }] })],
      c: [['info', 'La tasa se refiere a camas flotantes (balsas). Con hortalizas de hoja usa el extremo bajo y con frutales, como tomate, el alto.', 'rakocy454'], ['info', 'Si el nitrato sube semana a semana, agrega área de plantas; si baja y las hojas amarillean, agrega peces o alimento.', 'rakocy454']],
      nota: 'Rakocy, Masser y Losordo (SRAC 454): de 60 a 100 g de alimento por metro cuadrado de cultivo de plantas por día en balsas flotantes.'
    };
  },
  e: [['S = {A}//{r}', 'Área de plantas para el alimento diario']], ref: ['rakocy454']
});
C.slice(-5).forEach(c => { conMet(c); calcId[c.id] = c; });
Object.assign(GUIA, {
  raceway: ['Calcula cuántos kilos de peces admite un canal de corriente por espacio y por caudal, y cuál de los dos limita.', 'Mide el largo útil, el ancho y la profundidad del agua; afora el caudal de entrada y toma la longitud media de los peces en una biometría.', 'Si el uso pasa de 100 %, el canal está sobrecargado. El criterio prudente deja margen para días calurosos o con menos agua.'],
  bocatoma: ['Dimensiona el orificio de una toma lateral para que entre el agua que necesitas aun en estiaje.', 'Mide el nivel del río en época seca y el del canal de salida; cuenta los barrotes y su grosor.', 'Si el caudal captado es menor que el que necesitas, agranda el orificio o busca más diferencia de nivel.'],
  biofloc: ['Calcula cuánta melaza, azúcar o harina agregar para que las bacterias asimilen el amonio en biofloc.', 'Usa el alimento real del día y la proteína de la etiqueta; elige la fuente de carbono que usas.', 'Es un punto de partida: ajusta con el amonio medido. Más carbono exige más aireación.'],
  alcalinidad: ['Estima cuánto bicarbonato o cal reponer cada día por la alcalinidad que gastan las bacterias.', 'Usa el alimento diario y su proteína, y elige si tu sistema es de biofiltro o de biofloc.', 'Repón esa cantidad y mide la alcalinidad cada semana para corregir.'],
  acuaponia: ['Equilibra los peces y las plantas de un sistema acuapónico por la cantidad de alimento.', 'Pesa el alimento que das cada día y define cuántas plantas siembras por metro cuadrado.', 'El área resultante es la que aprovecha el nitrógeno de ese alimento; el rango te da margen según el cultivo.']
});
