# Traduce los textos de Aquapp con Argos Translate (traducción automática sin conexión). Se ejecuta en GitHub Actions.
import json, os, re, sys
import torch
_carga = torch.load
def _carga_sin_restriccion(*a, **k):
    k['weights_only'] = False
    return _carga(*a, **k)
torch.load = _carga_sin_restriccion  # los modelos de Argos usan el formato antiguo de PyTorch
import argostranslate.package as P, argostranslate.translate as T
textos = json.load(open(sys.argv[1], encoding='utf-8')); salida = sys.argv[2]; cache_dir = sys.argv[3]
os.makedirs(cache_dir, exist_ok=True); os.makedirs(salida, exist_ok=True)
pares = [('es', 'en'), ('es', 'pt'), ('en', 'de'), ('en', 'zh'), ('en', 'ja')]
P.update_package_index(); disp = P.get_available_packages()
for a, b in pares:
    pk = next(x for x in disp if x.from_code == a and x.to_code == b); P.install_from_path(pk.download())
def tr(t, a, b):
    partes = re.split(r'(\{\d+\})', t); out = []
    for p in partes:
        if re.fullmatch(r'\{\d+\}', p) or not re.search(r'[A-Za-zÀ-ÿ]', p): out.append(p); continue
        ini = re.match(r'^\s*', p).group(0); fin = re.search(r'\s*$', p).group(0)
        out.append(ini + T.translate(p.strip(), a, b) + fin)
    return ''.join(out)
manual = json.load(open(os.path.join(os.path.dirname(__file__), 'manual.json'), encoding='utf-8')) if os.path.exists(os.path.join(os.path.dirname(__file__), 'manual.json')) else {}
def cargar(l):
    f = os.path.join(cache_dir, l + '.json'); return json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
res = {}
for l, origen in [('en', 'es'), ('pt', 'es'), ('de', 'en'), ('zh', 'en'), ('ja', 'en')]:
    c = cargar(l); faltan = [t for t in textos if t not in c]; print(l, 'nuevos', len(faltan), flush=True)
    for i, t in enumerate(faltan):
        base = t if origen == 'es' else res['en'].get(t, t)
        try: c[t] = tr(base, origen, l)
        except Exception as e: print('error', t[:60], e)
        if i % 500 == 0: print(l, i, flush=True)
    c = {k: v for k, v in c.items() if k in set(textos)}
    json.dump(c, open(os.path.join(cache_dir, l + '.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    res[l] = c
    final = dict(c); final.update(manual.get(l, {}))
    with open(os.path.join(salida, l + '.js'), 'w', encoding='utf-8') as f:
        f.write('/* Traducción de Aquapp al idioma «%s». Interfaz revisada a mano; textos largos con traducción automática (Argos Translate). */\n' % l)
        f.write('T18.%s = ' % l + json.dumps(final, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('listo')
