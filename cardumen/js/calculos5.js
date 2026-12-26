/* Herramientas nuevas de Aquapp 3.2: golpe de ariete, vaciado y llenado de estanques, huella de carbono,
   tasa retributiva y tasa por uso del agua (Colombia). Cada una con la fuente que se consultó. */
'use strict';
Object.assign(REF, {
  leonWH: 'León A.S. Waterhammer. Notas del curso Transient Flows, Florida International University (FIU), Departamento de Ingeniería Civil y Ambiental.',
  ifasAE066: 'Haman D.Z., Smajstrla A.G., Zazueta F.S. Water hammer in irrigation systems. Publicación AE066, UF/IFAS Extension, Universidad de Florida.',
  ppiPE: 'Petroff L.J. (2013). Design of PE4710 pipe for surge. Pipelines 2013, ASCE. Plastics Pipe Institute (PPI).',
  macleod20: 'MacLeod M.J., Hasan M.R., Robb D.H.F., Mamun-Ur-Rashid M. (2020). Quantifying greenhouse gas emissions from global aquaculture. Scientific Reports 10: 11679.',
  upmeFE24: 'UPME (2025). Factores de emisión del Sistema Interconectado Nacional de Colombia, año 2024: 0,220 t CO₂e/MWh para inventarios y consumo.',
  d2667: 'Decreto 2667 de 2012 (compilado en el Decreto 1076 de 2015), por el cual se reglamenta la tasa retributiva por vertimientos puntuales al agua. Colombia.',
  tmTR: 'Ministerio de Ambiente y Desarrollo Sostenible. Tarifa mínima de la tasa retributiva por vertimientos puntuales al agua, 2009–2023. Oficina de Negocios Verdes y Sostenibles.',
  d1155: 'Decreto 1155 de 2017, que modifica la tasa por utilización de aguas del Decreto 1076 de 2015. Colombia.'
});
/* Módulo de elasticidad de la tubería en GPa (FIU para metales y concreto; UF/IFAS para PVC y PE; PPI para PE de carga rápida) */
const TUBO_E = { pvc: ['PVC', 2.76], pe: ['Polietileno PE 3408', .69], pe4710: ['Polietileno PE 4710 (módulo dinámico)', 1.03], acero: ['Acero', 190], hierro: ['Hierro fundido gris', 110], concreto: ['Concreto reforzado', 160] };
/* Intensidad de emisiones de la cuna a la puerta de la finca, kg CO₂e por kg de peso vivo, calculada con las tablas 1 y 2 de MacLeod et al. (2020) */
const HUELLA_ESP = { tilapia: ['Tilapias', 3.70], bagres: ['Bagres y pangasius', 3.05], carpas: ['Ciprínidos (carpas)', 3.25], salmonidos: ['Salmónidos (trucha y salmón)', 3.17], camaron: ['Camarones y langostinos', 6.59], marinos: ['Peces marinos', 5.18] };
C.push({
  id: 'ariete', s: 'infra', t: 'Golpe de ariete', d: 'Sobrepresión al cerrar una válvula o parar la bomba', i: [sel('mat', 'Material de la tubería', 'pvc', Object.entries(TUBO_E).map(([k, x]) => [k, x[0]])), n('D', 'Diámetro interno', 'mm', 100, 10, 2000, 1), n('e', 'Espesor de la pared', 'mm', 4, .5, 100, .1), n('L', 'Longitud de la tubería', 'm', 300, 1, 20000, 1), n('Q', 'Caudal', 'L/s', 12, .1, 5000, .1), n('tc', 'Tiempo de cierre de la válvula', 's', 2, .05, 600, .05), n('H0', 'Presión de trabajo', 'm', 20, 1, 300, .5), n('Pn', 'Presión que resiste la tubería', 'm', 63, 5, 500, 1)],
  f(v) {
    const K = 2.1e9, rho = 1000, g = 9.81, E = TUBO_E[v.mat][1] * 1e9, D = v.D / 1000, e = v.e / 1000, A = Math.PI * D * D / 4, V = v.Q / 1000 / A;
    const c = Math.sqrt((K / rho) / (1 + K * D / (E * e))), Tc = 2 * v.L / c, brusco = v.tc <= Tc;
    const dHj = c * V / g, N = v.L * V / (g * v.H0 * v.tc), dHa = v.H0 * (N / 2 + Math.sqrt(N * N / 4 + N)), dH = brusco ? dHj : Math.min(dHj, dHa), Hmax = v.H0 + dH, uso = Hmax / v.Pn * 100;
    const est = uso > 100 ? 'bad' : uso > 80 ? 'warning' : 'good', tSeg = Tc * Math.max(1, dHj / Math.max(.01, v.Pn - v.H0));
    return {
      r: [['Presión máxima', Hmax, 'm', est, 1], ['Sobrepresión', dH, 'm', null, 1], ['Uso de la presión nominal', uso, '%', est, 0], ['Velocidad de la onda', c, 'm/s', null, 0], ['Tiempo crítico 2L/c', Tc, 's', null, 2], ['Velocidad del agua', V, 'm/s', V > 1.5 ? 'warning' : 'good', 2], ['Sobrepresión con cierre brusco', dHj, 'm', null, 1], ['Presión máxima', Hmax * .0980665, 'bar', null, 2]],
      g: [barr('Presión en la tubería', 'm', [['Trabajo', v.H0], ['Máxima', Hmax], ['Nominal', v.Pn]])],
      c: [[brusco ? 'warning' : 'info', brusco ? `El cierre de ${nf(v.tc, 2)} s es más rápido que el tiempo crítico (${nf(Tc, 2)} s): cuenta como brusco y la sobrepresión es la de Joukowsky.` : `El cierre es lento frente al tiempo crítico (${nf(Tc, 2)} s); la app usa el método de Allievi para cierre gradual.`, 'leonWH'], uso > 100 ? ['warning', `La presión máxima pasa la que resiste la tubería. Cierra la válvula en más tiempo (por ejemplo ${nf(Math.ceil(tSeg), 0)} s o más), baja la velocidad o instala una válvula de alivio.`, 'ifasAE066'] : ['info', 'La presión máxima queda por debajo de la nominal de la tubería.', 'ifasAE066'], ['info', 'UF/IFAS recomienda no pasar de 1,5 m/s (5 pies por segundo) en tuberías de riego y nunca de 3 m/s.', 'ifasAE066']],
      nota: 'Módulo del agua 2,1 GPa. PVC 2,76 GPa (400 000 psi) y PE 0,69 GPa (100 000 psi) según UF/IFAS; PE 4710 con 150 000 psi de módulo dinámico según PPI; metales y concreto según FIU. Con PVC SDR 26 la app da unas 14,6 psi por cada pie por segundo de cambio de velocidad; UF/IFAS publica 14,4.'
    };
  },
  e: [['ΔH = {c · ΔV}//{g}', 'Joukowsky: cierre brusco'], ['c = √{{K/ρ}//{1 + K·D/(E·e)}}', 'Velocidad de la onda en tubería elástica'], ['t_{crít} = {2L}//{c}', 'Tiempo de ida y vuelta de la onda'], ['N = {L·V}//{g·H_0·t_c}; {H_{máx}}//{H_0} = N/2 + √{N²/4 + N}', 'Allievi: cierre gradual']], ref: ['leonWH', 'ifasAE066', 'ppiPE']
}, {
  id: 'vaciado', s: 'infra', t: 'Vaciado y llenado del estanque', d: 'Tiempo por el tubo de desagüe y por la entrada', i: [n('As', 'Área del espejo de agua', 'm²', 1000, 1, 1e6, 1), n('h', 'Profundidad del agua', 'm', 1.2, .1, 10, .05), n('hf', 'Profundidad que quieres dejar', 'm', 0, 0, 10, .05), n('Dd', 'Diámetro del tubo de desagüe', 'mm', 200, 25, 2000, 5), n('Cd', 'Coeficiente de descarga', '', .61, .4, 1, .01), n('Qe', 'Caudal de llenado', 'L/s', 15, .1, 5000, .1)],
  f(v) {
    if (v.hf >= v.h) throw new Error('La profundidad que quieres dejar debe ser menor que la actual.');
    const g = 9.81, a = Math.PI * (v.Dd / 1000) ** 2 / 4, t = 2 * v.As * (Math.sqrt(v.h) - Math.sqrt(v.hf)) / (v.Cd * a * Math.sqrt(2 * g)), Vol = v.As * (v.h - v.hf), tl = v.As * v.h / (v.Qe / 1000), Q0 = v.Cd * a * Math.sqrt(2 * g * v.h) * 1000;
    return {
      r: [['Tiempo de vaciado', t / 3600, 'h', null, 1], ['Tiempo de llenado', tl / 3600, 'h', null, 1], ['Volumen que sale', Vol, 'm³', null, 0], ['Caudal al empezar a vaciar', Q0, 'L/s', null, 1], ['Caudal medio de vaciado', Vol / t * 1000, 'L/s', null, 1], ['Volumen lleno', v.As * v.h, 'm³', null, 0]],
      g: [barr('Horas', 'h', [['Vaciar', t / 3600], ['Llenar', tl / 3600]])],
      c: [['info', 'El caudal de vaciado cae a medida que baja el nivel: la mitad final del agua tarda más que la primera.', 'usbrwmm'], ['info', 'Si el tubo es largo o tiene codos, el coeficiente baja: mide una vez el tiempo real y ajusta Cd.', 'usbrwmm']],
      nota: 'Supone paredes casi verticales (área del espejo constante). En estanques con taludes muy tendidos el tiempo real es algo menor, porque el área baja con el nivel.'
    };
  },
  e: [['Q = C_d · a · √{2g·h}', 'Descarga por orificio (USBR)'], ['t = {2A_s (√{h_1} − √{h_2})}//{C_d · a · √{2g}}', 'Integración del vaciado con área constante'], ['t_{llenado} = {A_s · h}//{Q_e}', 'Llenado']], ref: ['usbrwmm']
}, {
  id: 'carbono', s: 'prod', t: 'Huella de carbono', d: 'Emisiones del cultivo hasta la puerta de la finca', i: [sel('grp', 'Grupo de especies', 'tilapia', Object.entries(HUELLA_ESP).map(([k, x]) => [k, x[0]])), n('P', 'Producción del ciclo', 'kg', 10000, 1, 1e8, 10), n('fca', 'FCA de tu cultivo', '', 1.6, .5, 5, .01), n('fcaR', 'FCA de referencia del grupo', '', 1.6, .5, 5, .01), n('kwh', 'Electricidad usada en el ciclo', 'kWh', 4000, 0, 1e8, 1), n('fe', 'Factor de emisión de la red', 'kg CO₂e/kWh', .22, 0, 1.5, .001)],
  f(v) {
    const ei = HUELLA_ESP[v.grp][1], fp = .57, eiA = ei * (1 - fp + fp * v.fca / v.fcaR), el = v.kwh * v.fe, tot = eiA * v.P + el, porKg = tot / v.P;
    return {
      r: [['Emisiones por kilo', porKg, 'kg CO₂e/kg', null, 2], ['Emisiones del ciclo', tot / 1000, 't CO₂e', null, 1], ['Promedio mundial del grupo', ei, 'kg CO₂e/kg', null, 2], ['Parte del alimento', ei * fp * v.fca / v.fcaR * v.P / tot * 100, '%', null, 0], ['Parte de tu electricidad', el / tot * 100, '%', null, 0]],
      g: [barr('kg CO₂e por kg de pez', 'kg CO₂e/kg', [['Tu cultivo', porKg], ['Promedio del grupo', ei]])],
      c: [['info', 'En el promedio mundial, producir el alimento genera 57 % de las emisiones de la acuicultura; por eso bajar el FCA es la palanca más fuerte.', 'macleod20'], ['info', `Colombia: la UPME fija para 2024 un factor de ${nf(.22, 3)} kg CO₂e por kWh de la red. Cámbialo si usas planta diésel o paneles solares.`, 'upmeFE24']],
      nota: 'Estimación de la cuna a la puerta de la finca. Parte del promedio mundial del grupo (MacLeod et al. 2020, emisiones de 2017 sobre producción de 2017) y ajusta la parte del alimento por tu FCA; suma aparte la electricidad que ingreses. No incluye transporte ni proceso después de la cosecha.'
    };
  },
  e: [['EI = EI_{grupo} · (0,43 + 0,57 · FCA/FCA_{ref})', 'Ajuste de la parte del alimento'], ['E = EI · P + kWh · FE', 'Emisiones del ciclo']], ref: ['macleod20', 'upmeFE24']
}, {
  id: 'retributiva', s: 'agua', t: 'Tasa retributiva', d: 'Lo que cobra la autoridad ambiental por el vertimiento (Colombia)', i: [n('Q', 'Caudal vertido', 'L/s', 10, .01, 1e4, .01), n('t', 'Horas de vertimiento al día', 'h', 24, .1, 24, .1), n('dias', 'Días del periodo', 'días', 365, 1, 366, 1), n('dbo', 'DBO₅ del vertimiento', 'mg/L', 25, 0, 2000, .1), n('sst', 'SST del vertimiento', 'mg/L', 40, 0, 5000, .1), sel('mismo', 'El agua se capta del mismo cuerpo al que se vierte', 'si', [['si', 'Sí'], ['no', 'No']]), n('dboc', 'DBO₅ del agua captada', 'mg/L', 3, 0, 500, .1), n('sstc', 'SST del agua captada', 'mg/L', 15, 0, 2000, .1), n('tmd', 'Tarifa mínima DBO₅', '$/kg', 187.75, 0, 1e5, .01), n('tms', 'Tarifa mínima SST', '$/kg', 80.28, 0, 1e5, .01), n('fr', 'Factor regional', '', 1, 1, 5.5, .01)],
  f(v) {
    const k = v.Q * .0036 * v.t, cd = Math.max(0, k * (v.dbo - (v.mismo === 'si' ? v.dboc : 0))), cs = Math.max(0, k * (v.sst - (v.mismo === 'si' ? v.sstc : 0))), md = v.tmd * v.fr * cd * v.dias, ms = v.tms * v.fr * cs * v.dias, mp = md + ms;
    return {
      r: [['Monto del periodo', mp, '$', null, 0], ['Por DBO₅', md, '$', null, 0], ['Por SST', ms, '$', null, 0], ['Carga neta de DBO₅', cd, 'kg/día', null, 2], ['Carga neta de SST', cs, 'kg/día', null, 2], ['Tarifa aplicada a la DBO₅', v.tmd * v.fr, '$/kg', null, 2]],
      g: [barr('Monto por parámetro', '$', [['DBO₅', md], ['SST', ms]])],
      c: [['info', 'La tarifa mínima la actualiza cada año el Ministerio de Ambiente; los valores de la app son los de 2023 (187,75 $/kg de DBO₅ y 80,28 $/kg de SST). Usa los de la factura o resolución de tu corporación.', 'tmTR'], ['info', 'El factor regional va de 1,00 a 5,50 y lo fija la corporación según se cumplan las metas de carga de la cuenca.', 'd2667'], v.mismo === 'si' ? ['info', 'Como captas del mismo cuerpo de agua, se descuenta la carga que ya traía el agua captada.', 'd2667'] : ['info', 'Si captas del mismo cuerpo de agua al que viertes, la norma permite descontar la carga del agua captada.', 'd2667']],
      nota: 'Carga en kg/día = Q (L/s) × C (mg/L) × 0,0036 × t (h/día), según el artículo 3 del Decreto 2667 de 2012. El monto suma, por cada parámetro, tarifa mínima × factor regional × carga. Es una estimación: la liquidación oficial es la de la autoridad ambiental.'
    };
  },
  e: [['C_c = Q · C · 0,0036 · t', 'Carga contaminante (kg/día)'], ['T_{tr} = T_m · F_r', 'Tarifa de la tasa'], ['MP = Σ T_{m,i} · F_r · C_{c,i}', 'Monto a pagar']], ref: ['d2667', 'tmTR']
}, {
  id: 'tua', s: 'infra', t: 'Tasa por uso del agua', d: 'Cobro por el agua concesionada (Colombia)', i: [n('Q', 'Caudal captado o concesionado', 'L/s', 20, .01, 1e4, .01), n('T', 'Días del periodo', 'días', 365, 1, 366, 1), n('tua', 'Tarifa de la tasa (TUA)', '$/m³', 3, 0, 1e4, .001), n('fop', 'Factor de costo de oportunidad', '', 1, 0, 1, .01)],
  f(v) {
    const V = v.Q * 86.4 * v.T, vp = v.tua * V * v.fop;
    return {
      r: [['Valor a pagar', vp, '$', null, 0], ['Volumen del periodo', V, 'm³', null, 0], ['Valor por día', vp / v.T, '$', null, 0], ['Valor por metro cúbico', v.tua * v.fop, '$/m³', null, 3]],
      c: [['info', 'Usa la tarifa (TUA) y el factor de costo de oportunidad de la factura o resolución de tu corporación: cambian por cuenca y por año.', 'd1155'], ['info', 'En el factor regional de la tarifa, el coeficiente de uso para la acuicultura es 0,0775, igual que para el uso doméstico y agropecuario.', 'd1155'], ['info', 'Si no reportas lo que captas, la corporación cobra con el caudal concesionado.', 'd1155']],
      nota: 'VP = TUA × V × FOP (artículo 2.2.9.6.1.12 del Decreto 1076 de 2015, modificado por el Decreto 1155 de 2017). Con caudal en L/s, V = Q × 86,4 × días.'
    };
  },
  e: [['VP = TUA · V · FOP', 'Valor a pagar'], ['V = Q · 86,4 · T', 'Volumen con el caudal concesionado']], ref: ['d1155']
});
Object.assign(GUIA, {
  ariete: ['Calcula cuánto sube la presión cuando cierras una válvula o se para la bomba, y si la tubería lo aguanta.', 'Toma el diámetro interno y el espesor de la ficha del tubo, mide la longitud y el caudal, y cronometra cuánto tardas en cerrar la válvula.', 'Si la presión máxima pasa la nominal, cierra más despacio, baja la velocidad o pon una válvula de alivio.'],
  vaciado: ['Estima cuántas horas tarda el estanque en vaciarse por el desagüe y en llenarse con tu caudal de entrada.', 'Mide el área del espejo, la profundidad y el diámetro interno del tubo de desagüe; afora el caudal de entrada.', 'Úsalo para programar cosechas y recambios. Compara con un vaciado real para afinar el coeficiente.'],
  carbono: ['Estima las emisiones de gases de efecto invernadero de tu ciclo hasta la puerta de la finca.', 'Usa tu producción, tu FCA y la electricidad de las facturas del ciclo.', 'Bajar el FCA y la energía por kilo son las dos formas más directas de reducirla.'],
  retributiva: ['Estima la tasa retributiva que cobra la corporación autónoma por tu vertimiento.', 'Usa el caudal y los análisis de DBO₅ y SST de tu caracterización, y las tarifas de tu corporación.', 'Bajar la carga de DBO₅ y de sólidos (sedimentación, menos alimento perdido) baja el cobro.'],
  tua: ['Estima el cobro por el agua que captas con tu concesión.', 'Toma el caudal concesionado o medido y la tarifa de tu factura.', 'Medir y reportar lo que captas evita que te cobren todo el caudal concesionado.']
});
C.slice(-5).forEach(c => { conMet(c); calcId[c.id] = c; });
