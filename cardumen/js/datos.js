/* Tablas base: especies, bibliografía, ingredientes y secciones */
'use strict';
const SECC = [
  { id: 'base', n: 'Fundamentos', i: 'libro', d: 'Medidas del pez, biomasa, supervivencia y rendimiento', c: 'INTRODUCCION A LA IPA' },
  { id: 'agua', n: 'Agua y sanidad', i: 'gota', d: 'Diagnóstico del agua, correcciones, toxicidad y enfermedad', c: 'Calidad de agua y sanidad' },
  { id: 'infra', n: 'Infraestructura', i: 'regla', d: 'Cuenca, estanques, tuberías, bombeo y recirculación', c: 'Infraestructura' },
  { id: 'bio', n: 'Fisiología', i: 'cubo', d: 'Anatomía 3D, crecimiento, incubación y genética', c: 'Fisiología' },
  { id: 'ley', n: 'Legislación', i: 'ley', d: 'Normas de 15 jurisdicciones, por tema y comparadas', c: 'Legislación' },
  { id: 'prod', n: 'Producción', i: 'cosecha', d: 'Siembra, cosecha, carga, costos y estadística', c: 'Manejo productivo' },
  { id: 'nutri', n: 'Nutrición', i: 'hoja', d: 'Ración, formulación de mínimo costo y bromatología', c: 'Nutrición' },
  { id: 'vivo', n: 'Alimento vivo', i: 'micro', d: 'Microalgas, rotíferos, artemia y larvicultura', c: 'Producción primaria' }
];

/* T:[letal inf, óptimo inf, óptimo sup, letal sup] · od:[crítico, recomendado] · ph:[mín, máx] · nh3, no2: límite de trabajo mg/L N · den kg/m³ [extensivo, intensivo] · pb %, tgc, wc peso comercial g, fca, sal ppt */
const ESP = {
  tilapia: { n: 'Tilapia', s: 'Oreochromis niloticus', T: [10, 27, 32, 42], od: [2, 5], ph: [6.5, 8.5], nh3: .1, no2: 1, den: [1, 60], pb: [30, 40], tgc: .9, wc: 450, fca: 1.6, sal: [0, 15], k: [1.6, 2.2] },
  trucha: { n: 'Trucha arcoíris', s: 'Oncorhynchus mykiss', T: [0, 13, 17, 25], od: [3, 6], ph: [6.5, 8.5], nh3: .02, no2: .1, den: [10, 60], pb: [40, 48], tgc: 1.7, wc: 320, fca: 1.2, sal: [0, 30], k: [1, 1.4] },
  cachama: { n: 'Cachama', s: 'Piaractus / Colossoma', T: [17, 26, 31, 37], od: [2, 4.5], ph: [6, 8.5], nh3: .1, no2: 1, den: [.5, 15], pb: [28, 34], tgc: 1.05, wc: 600, fca: 1.6, sal: [0, 5], k: [1.6, 2.4] },
  carpa: { n: 'Carpa común', s: 'Cyprinus carpio', T: [1, 23, 30, 38], od: [2, 5], ph: [6.5, 9], nh3: .1, no2: 1, den: [.5, 40], pb: [30, 38], tgc: .9, wc: 800, fca: 1.8, sal: [0, 8], k: [1.2, 1.9] },
  pargo: { n: 'Pargo lunarejo', s: 'Lutjanus guttatus', T: [17, 25, 30, 34], od: [3, 5.5], ph: [7.5, 8.5], nh3: .05, no2: 1, den: [5, 25], pb: [42, 50], tgc: .75, wc: 400, fca: 1.8, sal: [25, 36], k: [1.2, 1.9] },
  camaron: { n: 'Camarón blanco', s: 'Penaeus vannamei', T: [15, 26, 31, 37], od: [2.5, 5], ph: [7.5, 8.5], nh3: .1, no2: 1, den: [.1, 5], pb: [30, 40], tgc: .55, wc: 18, fca: 1.5, sal: [5, 35], k: [.6, 1] },
  salmon: { n: 'Salmón del Atlántico', s: 'Salmo salar', T: [0, 8, 14, 20], od: [4, 7], ph: [6.5, 8.5], nh3: .02, no2: .1, den: [5, 25], pb: [36, 45], tgc: 2.7, wc: 4500, fca: 1.15, sal: [0, 35], k: [1, 1.5] },
  bagre: { n: 'Bagre rayado', s: 'Pseudoplatystoma magdaleniatum', T: [18, 26, 30, 34], od: [2.5, 5], ph: [6.5, 8.2], nh3: .05, no2: .5, den: [1, 20], pb: [38, 42], tgc: 1.2, wc: 1500, fca: 1.6, sal: [0, 3], k: [.6, .9] },
  atun: { n: 'Atún aleta amarilla', s: 'Thunnus albacares', T: [15, 24, 30, 33], od: [4, 6], ph: [7.8, 8.4], nh3: .02, no2: .5, den: [2, 4], pb: [50, 60], tgc: 1.5, wc: 30000, fca: 15, sal: [30, 36], k: [1.5, 2] }
};
const espOp = Object.entries(ESP).map(([k, e]) => [k, e.n]);

const REF = {
  emerson: 'Emerson K., Russo R.C., Lund R.E., Thurston R.V. (1975). Aqueous ammonia equilibrium calculations. J. Fish. Res. Board Can. 32: 2379–2383.',
  benson: 'Benson B.B., Krause D. (1984). Concentration and isotopic fractionation of oxygen dissolved in freshwater and seawater. Limnol. Oceanogr. 29: 620–632.',
  boyd: 'Boyd C.E., Tucker C.S. (1998). Pond Aquaculture Water Quality Management. Kluwer.',
  srac462: 'Durborow R.M., Crosby D.M., Brunson M.W. (1997). Nitrite in Fish Ponds. SRAC Publication 462.',
  srac463: 'Durborow R.M., Crosby D.M., Brunson M.W. (1997). Ammonia in Fish Ponds. SRAC Publication 463.',
  srac45: 'Losordo T.M., Masser M.P., Rakocy J.E. Recirculating Aquaculture Tank Production Systems. SRAC Publications 451, 452 y 453.',
  timmons: 'Timmons M.B., Ebeling J.M. (2010). Recirculating Aquaculture, 2.ª ed. Cayuga Aqua Ventures.',
  colt: 'Colt J. (2012). Computation of Dissolved Gas Concentration in Water, 2.ª ed. Elsevier.',
  beveridge: 'Beveridge M.C.M. (2004). Cage Aquaculture, 3.ª ed. Blackwell.',
  dillon: 'Dillon P.J., Rigler F.H. (1974). A test of a simple nutrient budget model predicting the phosphorus concentration in lake water. J. Fish. Res. Board Can. 31: 1771–1778.',
  iwama: 'Iwama G.K., Tautz A.F. (1981). A simple growth model for salmonids in hatcheries. Can. J. Fish. Aquat. Sci. 38: 649–656.',
  cho: 'Cho C.Y. (1992). Feeding systems for rainbow trout and other salmonids. Aquaculture 100: 107–123.',
  nrc: 'National Research Council (2011). Nutrient Requirements of Fish and Shrimp. National Academies Press.',
  fao361: 'Lavens P., Sorgeloos P., eds. (1996). Manual on the Production and Use of Live Food for Aquaculture. FAO Fisheries Technical Paper 361.',
  faoesp: 'FAO. Cultured Aquatic Species Information Programme (fichas por especie). Roma.',
  fao56: 'Allen R.G., Pereira L.S., Raes D., Smith M. (1998). Crop evapotranspiration. FAO Irrigation and Drainage Paper 56.',
  coche: 'Coche A.G., Muir J.F. Serie FAO Capacitación: construcción de estanques para piscicultura en agua dulce. FAO, Roma.',
  finney: 'Finney D.J. (1971). Probit Analysis, 3.ª ed. Cambridge University Press.',
  hamilton: 'Hamilton M.A., Russo R.C., Thurston R.V. (1977). Trimmed Spearman-Karber method. Environ. Sci. Technol. 11: 714–719.',
  snieszko: 'Snieszko S.F. (1974). The effects of environmental stress on outbreaks of infectious diseases of fishes. J. Fish Biol. 6: 197–208.',
  cannon: 'Cannon R.M., Roe R.T. (1982). Livestock Disease Surveys: a field manual for veterinarians. AGPS, Canberra.',
  woah: 'OMSA/WOAH. Código Sanitario para los Animales Acuáticos y Manual de Pruebas de Diagnóstico.',
  noga: 'Noga E.J. (2010). Fish Disease: Diagnosis and Treatment, 2.ª ed. Wiley-Blackwell.',
  kermack: 'Kermack W.O., McKendrick A.G. (1927). A contribution to the mathematical theory of epidemics. Proc. R. Soc. A 115: 700–721.',
  chow: 'Chow V.T., Maidment D.R., Mays L.W. (1988). Applied Hydrology. McGraw-Hill.',
  white: 'White F.M. Mecánica de fluidos. McGraw-Hill.',
  colebrook: 'Colebrook C.F. (1939). Turbulent flow in pipes. J. Inst. Civ. Eng. 11: 133–156.',
  monsalve: 'Monsalve Sáenz G. Hidrología en la ingeniería. Escuela Colombiana de Ingeniería.',
  ras330: 'Colombia. Ministerio de Vivienda. Resolución 0330 de 2017 (Reglamento Técnico RAS).',
  froese: 'Froese R. (2006). Cube law, condition factor and weight–length relationships. J. Appl. Ichthyol. 22: 241–253.',
  falconer: 'Falconer D.S., Mackay T.F.C. (1996). Introduction to Quantitative Genetics, 4.ª ed. Longman.',
  tave: 'Tave D. (1999). Inbreeding and brood stock management. FAO Fisheries Technical Paper 392.',
  evans: 'Evans D.H., Piermarini P.M., Choe K.P. (2005). The multifunctional fish gill. Physiol. Rev. 85: 97–177.',
  lagler: 'Lagler K.F., Bardach J.E., Miller R.R., Passino D.R.M. (1984). Ictiología. AGT Editor.',
  schaefer: 'Schaefer M.B. (1954). Some aspects of the dynamics of populations important to the management of commercial marine fisheries. Bull. IATTC 1: 27–56.',
  sparre: 'Sparre P., Venema S.C. (1997). Introducción a la evaluación de recursos pesqueros tropicales. FAO Doc. Téc. Pesca 306/1.',
  aoac: 'AOAC International. Official Methods of Analysis.',
  guillard: 'Guillard R.R.L., Ryther J.H. (1962). Studies of marine planktonic diatoms. Can. J. Microbiol. 8: 229–239.',
  molina: 'Molina Grima E. et al. (1999). Photobioreactors: light regime, mass transfer, and scaleup. J. Biotechnol. 70: 231–247.',
  vasquez: 'Vásquez-Torres W. et al. (2011). Optimum dietary crude protein requirement for juvenile cachama Piaractus brachypomus. Ciência Rural 41(12).',
  ibarra: 'Ibarra-Castro L. et al. (2020). Cultivo larvario del pargo lunarejo Lutjanus guttatus (manual y artículos asociados).',
  wede: 'Wedemeyer G.A. (1996). Physiology of Fish in Intensive Culture Systems. Chapman & Hall.',
  sokal: 'Sokal R.R., Rohlf F.J. Biometría. Blume / Freeman.',
  hidalgo: 'Material del curso (carpeta resumen): ejercicios y guías propias contrastadas con la bibliografía citada.'
};

/* Composición típica (% tal como se ofrece; ED kcal/kg). Valores de referencia: reemplazar por el análisis del lote. $ en COP/kg editables */
const INGR = [
  { n: 'Harina de pescado', pb: 65, ee: 8, fb: 1, ed: 4000, lis: 4.8, p: 6500, mx: 40 },
  { n: 'Torta de soya', pb: 46, ee: 1.5, fb: 5, ed: 2900, lis: 2.8, p: 2600, mx: 50 },
  { n: 'Harina de vísceras', pb: 58, ee: 14, fb: 2, ed: 3700, lis: 3, p: 3200, mx: 25 },
  { n: 'Gluten de maíz', pb: 60, ee: 2.5, fb: 2, ed: 3900, lis: 1, p: 4200, mx: 15 },
  { n: 'Harina de trigo', pb: 12, ee: 1.8, fb: 2.5, ed: 2900, lis: .35, p: 2200, mx: 35 },
  { n: 'Maíz amarillo', pb: 8.5, ee: 3.8, fb: 2.3, ed: 2700, lis: .25, p: 1500, mx: 40 },
  { n: 'Harina de arroz', pb: 13, ee: 13, fb: 8, ed: 2800, lis: .55, p: 1400, mx: 25 },
  { n: 'Aceite vegetal o de pescado', pb: 0, ee: 99, fb: 0, ed: 8500, lis: 0, p: 7500, mx: 10 }
];
