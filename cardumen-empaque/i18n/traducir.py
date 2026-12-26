# Traduce los textos de Aquapp con los modelos de Argos Translate (traducción automática sin conexión),
# en lotes con CTranslate2 para que sea rápido. Se ejecuta en GitHub Actions, un idioma por trabajo.
# Uso: traducir.py textos.json carpeta_salida carpeta_cache idioma
import json, os, re, sys, time
import argostranslate.package as P
import ctranslate2, sentencepiece
textos = json.load(open(sys.argv[1], encoding='utf-8')); salida, cache_dir, l = sys.argv[2], sys.argv[3], sys.argv[4]
os.makedirs(cache_dir, exist_ok=True); os.makedirs(salida, exist_ok=True)
ruta = [('es', 'en')] if l == 'en' else [('es', 'pt')] if l == 'pt' else [('es', 'en'), ('en', l)]
P.update_package_index(); disp = P.get_available_packages(); mods = []
for a, b in ruta:
    pk = next(x for x in disp if x.from_code == a and x.to_code == b); P.install_from_path(pk.download())
    inst = next(x for x in P.get_installed_packages() if x.from_code == a and x.to_code == b)
    d = str(inst.package_path); sp = next(os.path.join(d, f) for f in os.listdir(d) if f.endswith('.model'))
    mods.append((ctranslate2.Translator(os.path.join(d, 'model'), device='cpu', inter_threads=1, intra_threads=os.cpu_count() or 2), sentencepiece.SentencePieceProcessor(model_file=sp)))
def lote(frases, m):
    tr, sp = m; out = []
    for i in range(0, len(frases), 48):
        b = frases[i:i + 48]
        r = tr.translate_batch([sp.encode(f, out_type=str) for f in b], beam_size=2, max_decoding_length=400)
        out += [sp.decode(x.hypotheses[0]).replace('▁', ' ').strip() for x in r]
    return out
def piezas(t):
    # separa marcadores {0} y trozos sin letras; divide frases largas por punto
    res = []
    for p in re.split(r'(\{\d+\})', t):
        if re.fullmatch(r'\{\d+\}', p) or not re.search(r'[A-Za-zÀ-ÿ]', p): res.append((p, False)); continue
        ini = re.match(r'^\s*', p).group(0); fin = re.search(r'\s*$', p).group(0); cuerpo = p.strip()
        res.append((ini, False))
        fr = re.split(r'(?<=[.!?;:])\s+(?=[¿¡A-ZÁÉÍÓÚÑ0-9(«])', cuerpo)
        for j, f in enumerate(fr):
            res.append((f, True))
            if j < len(fr) - 1: res.append((' ', False))
        res.append((fin, False))
    return res
manual = {}
mf = os.path.join(os.path.dirname(__file__), 'manual.json')
if os.path.exists(mf): manual = json.load(open(mf, encoding='utf-8'))
cf = os.path.join(cache_dir, l + '.json'); c = json.load(open(cf, encoding='utf-8')) if os.path.exists(cf) else {}
faltan = [t for t in textos if t not in c]; print(l, 'nuevos', len(faltan), flush=True); t0 = time.time()
for i in range(0, len(faltan), 400):
    grupo = faltan[i:i + 400]; ps = [piezas(t) for t in grupo]
    frases = [f for p in ps for f, s in p if s]
    for m in mods: frases = lote(frases, m)
    it = iter(frases)
    for t, p in zip(grupo, ps): c[t] = ''.join(next(it) if s else f for f, s in p)
    json.dump(c, open(cf, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(l, i + len(grupo), 'de', len(faltan), round(time.time() - t0), 's', flush=True)
c = {k: v for k, v in c.items() if k in set(textos)}
json.dump(c, open(cf, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
final = dict(c); final.update(manual.get(l, {}))
with open(os.path.join(salida, l + '.js'), 'w', encoding='utf-8') as f:
    f.write('/* Traducción automática de Aquapp al idioma «%s» (modelos de Argos Translate). Los textos revisados a mano están en m-%s.js y tienen prioridad. */\n' % (l, l))
    f.write('T18.%s = ' % l + json.dumps(final, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('listo', l)
