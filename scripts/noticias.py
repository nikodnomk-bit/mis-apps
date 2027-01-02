#!/usr/bin/env python3
"""Reúne noticias (RSS) y videos cortos (YouTube) para la app Nuntius.

Lee las fuentes de noticias/fuentes.json, mezcla lo nuevo con lo que ya había
y guarda solo los últimos 7 días:
    mundo.json      noticias internacionales y videos (los ven todos)
    pais/XX.json    noticias nacionales de cada país (la app baja solo el suyo)

Uso (lo hace GitHub Actions solo cada hora):
    python scripts/noticias.py CARPETA_ANTERIOR CARPETA_SALIDA
CARPETA_ANTERIOR tiene los archivos de la vez pasada (puede estar vacía).
Todo es gratuito: no usa claves ni servicios de pago.
"""
import html, json, math, os, re, sys, threading, time, unicodedata, urllib.parse, urllib.request, urllib.error
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FUENTES = os.path.join(RAIZ, "noticias", "fuentes.json")
DIAS = 7                    # se guarda solo la última semana
MAX_POR_FUENTE = 60         # tope por cada canal RSS en cada actualización
MAX_MUNDO = 1300            # tope de noticias internacionales
MAX_PAIS = 700              # tope de noticias por país
DIAS_VERIF = 45             # las comprobaciones de bulos salen menos seguido: se guardan 45 días
MIN_REELS_CANAL = 3         # se conservan al menos los 3 videos más recientes de cada canal
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Nuntius/3.1"

AHORA = datetime.now(timezone.utc)
LIMITE = AHORA - timedelta(days=DIAS)
NS = {
    "media": "http://search.yahoo.com/mrss/",
    "content": "http://purl.org/rss/1.0/modules/content/",
    "atom": "http://www.w3.org/2005/Atom",
    "yt": "http://www.youtube.com/xml/schemas/2015",
    "dc": "http://purl.org/dc/elements/1.1/",
}


_google = threading.Lock()


def bajar(url, tiempo=25):
    if "news.google.com" in url:          # Google Noticias: de a una y con pausa (evita el error 429)
        with _google:
            time.sleep(2)
            return _bajar(url, tiempo)
    return _bajar(url, tiempo)


def _bajar(url, tiempo):
    url = urllib.parse.quote(url, safe=":/?&=+%#,;@!$'()*~")   # letras con tilde en la búsqueda
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Language": "es-CO,es;q=0.9,en;q=0.8"})
    with urllib.request.urlopen(req, timeout=tiempo) as r:
        return r.read()


def limpiar(txt, maximo=None):
    """Quita etiquetas HTML y espacios de sobra."""
    if not txt:
        return ""
    txt = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", txt, flags=re.S | re.I)
    txt = re.sub(r"<[^>]+>", " ", txt)
    txt = html.unescape(html.unescape(txt))
    txt = re.sub(r"\s+", " ", txt).strip()
    if maximo and len(txt) > maximo:
        txt = txt[:maximo].rsplit(" ", 1)[0].rstrip(",.;:") + "…"
    return txt


def fecha(txt):
    if not txt:
        return None
    txt = txt.strip()
    try:
        d = parsedate_to_datetime(txt)
    except (TypeError, ValueError):
        try:
            d = datetime.fromisoformat(txt.replace("Z", "+00:00"))
        except ValueError:
            return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    return d.astimezone(timezone.utc)


def segura(url):
    """Acepta solo enlaces https (o los vuelve https si eran http)."""
    if not url:
        return ""
    url = html.unescape(url.strip())
    if url.startswith("//"):
        url = "https:" + url
    if url.startswith("http://"):
        url = "https://" + url[7:]
    return url if re.match(r"^https://[^\s\"'<>]+$", url) else ""


def imagen(item, crudo):
    for tag in ("media:content", "media:thumbnail"):
        for m in item.findall(tag, NS):
            u = m.get("url")
            tipo = (m.get("type") or m.get("medium") or "image").lower()
            if u and ("image" in tipo or re.search(r"\.(jpe?g|png|webp|gif)", u, re.I)):
                return segura(u)
    for m in item.findall("media:group/media:content", NS) + item.findall("media:group/media:thumbnail", NS):
        if m.get("url"):
            return segura(m.get("url"))
    enc = item.find("enclosure")
    if enc is not None and "image" in (enc.get("type") or "image") and enc.get("url"):
        return segura(enc.get("url"))
    m = re.search(r"<img[^>]+src=[\"']([^\"']+)", crudo or "", re.I)
    return segura(m.group(1)) if m else ""


# Para fuentes generales ("auto": true) el tema se deduce de la dirección de la nota.
TEMA_URL = [
    (r"/(loterias?|horoscopo|horoscopos|confidenciales|fora-de-ultimas|astrologia|resultados-loteria)/", None),
    (r"/(deportes?|futbol|sports?|esportes|football|soccer|tenis|ciclismo|f1)/", "deportes"),
    (r"/(motor|autos?|carros|coches|motores|vehiculos|automoviles|automotriz|cars|carros-y-motos)/", "motor"),
    (r"/(economia|negocios|finanzas|mis-finanzas|business|economy|money|mercados|dinero|empresas|markets|empleo)/", "economia"),
    (r"/(mundo|internacional|internacionales|el-mundo|world|international|america|americas|estados-unidos)/", "mundo"),
    (r"/(tecnologia|tecnosfera|tecno|technology|tech|ciencia-y-tecnologia|innovacion|tecnologia-e-games)/", "tecnologia"),
    (r"/(salud|health|saude|bienestar|wellness|medicina)/", "salud"),
    (r"/(medio-?ambiente|ambiente|environment|climate|clima|sostenibilidad|meio-ambiente|planeta|natureza)/", "ambiente"),
    (r"/(ciencia|ciencias|science|educacion|education|vida|espacio)/", "ciencia"),
    (r"/(cultura|entretenimiento|espectaculos|gente|libros|musica|cine|culture|entertainment|arts|pop-arte|tv|television|celebridades|famosos|ocio|culturaipsilon|film)/", "cultura"),
]


# Notas que no son noticias: resultados de lotería y horóscopos.
RUIDO = re.compile(r"\b(loter[ií]as?|hor[oó]scopos?|baloto|chance|astral|tarot)\b", re.I)


def tema_por_url(url, defecto):
    for patron, tema in TEMA_URL:
        if re.search(patron, url.lower()):
            return tema
    return defecto


DECL = ('xmlns:media="http://search.yahoo.com/mrss/" xmlns:content="http://purl.org/rss/1.0/modules/content/" '
        'xmlns:dc="http://purl.org/dc/elements/1.1/"')


def abrir_xml(crudo):
    """Abre el RSS. Si viene mal formado, rescata nota por nota en vez de perder la fuente completa."""
    crudo = crudo.strip()
    try:
        return ET.fromstring(crudo)
    except ET.ParseError as e:
        original = e
    m = re.match(rb"<\?xml[^>]*encoding=[\"']([\w-]+)", crudo)
    try:
        txt = crudo.decode(m.group(1).decode() if m else "utf-8", "replace")
    except LookupError:
        txt = crudo.decode("utf-8", "replace")
    txt = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", txt)
    raiz = ET.Element("rss")
    for trozo in re.findall(r"<item[\s>].*?</item>", txt, re.S)[:MAX_POR_FUENTE]:
        trozo = re.sub(r"<(/?)(?!/?(?:media|content|dc):)[A-Za-z][\w.-]*:([\w.-]+)", r"<\1\2", trozo)   # otros prefijos
        trozo = re.sub(r"&(?!#?\w+;)", "&amp;", trozo)
        trozo = re.sub(r"&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[\da-fA-F]+);)(\w+);", lambda x: html.unescape(x.group(0)), trozo)
        try:
            raiz.append(ET.fromstring("<x " + DECL + ">" + trozo + "</x>")[0])
        except ET.ParseError:
            continue
    if not len(raiz):
        raise original
    return raiz


def leer_rss(f, region, pais=None):
    """Devuelve la lista de noticias de una fuente RSS o Atom."""
    raiz = abrir_xml(bajar(f["url"]))
    items = raiz.findall(".//item") or raiz.findall(".//atom:entry", NS)
    salida = []
    for it in items[:MAX_POR_FUENTE]:
        titulo = limpiar(it.findtext("title") or it.findtext("atom:title", namespaces=NS))
        enlace = it.findtext("link") or ""
        if not enlace.strip():
            l = it.find("atom:link", NS)
            enlace = l.get("href") if l is not None else ""
        enlace = segura(enlace)
        crudo = it.findtext("content:encoded", namespaces=NS) or it.findtext("description") or it.findtext("atom:summary", namespaces=NS) or ""
        d = fecha(it.findtext("pubDate") or it.findtext("dc:date", namespaces=NS) or it.findtext("atom:published", namespaces=NS) or it.findtext("atom:updated", namespaces=NS))
        if not titulo or not enlace:
            continue
        resumen = limpiar(crudo, 240)
        if resumen.lower().startswith(titulo.lower()[:40]):   # Google Noticias repite el título
            resumen = ""
        fuente = f["fuente"]
        if f["fuente"] == "Google Noticias":
            src = it.find("source")
            if src is not None and (src.text or "").strip():
                fuente = limpiar(src.text)
            titulo = re.sub(r"\s+-\s+[^-]{2,60}$", "", titulo)   # quita " - Nombre del medio"
        if RUIDO.search(titulo):
            continue
        tema = tema_por_url(enlace, f["tema"]) if f.get("auto") else f["tema"]
        if not tema:
            continue
        n = {
            "t": titulo[:220], "u": enlace, "r": resumen, "i": imagen(it, crudo),
            "f": fuente, "tema": tema, "lang": f["idioma"], "reg": region,
            "d": (d or AHORA).strftime("%Y-%m-%dT%H:%M:%SZ"),
        }
        if pais:
            n["pa"] = pais
        if not n["i"]:
            del n["i"]
        if not n["r"]:
            del n["r"]
        salida.append(n)
    return salida


def id_canal(canal, cache):
    if canal.startswith("UC"):
        return canal
    if canal in cache:
        return cache[canal]
    pagina = bajar("https://www.youtube.com/" + canal).decode("utf-8", "ignore")
    m = (re.search(r'<link rel="canonical" href="https://www\.youtube\.com/channel/(UC[\w-]{22})"', pagina)
         or re.search(r'"externalId":"(UC[\w-]{22})"', pagina)
         or re.search(r'"channelId":"(UC[\w-]{22})"', pagina))
    if not m:
        raise ValueError("no se encontró el canal")
    cache[canal] = m.group(1)
    return m.group(1)


def leer_canal(c, cache):
    cid = id_canal(c["canal"], cache)
    raiz = ET.fromstring(bajar("https://www.youtube.com/feeds/videos.xml?channel_id=" + cid))
    nombre = limpiar(raiz.findtext("atom:title", namespaces=NS)) or c["canal"]
    salida = []
    for e in raiz.findall("atom:entry", NS):
        vid = e.findtext("yt:videoId", namespaces=NS)
        l = e.find("atom:link", NS)
        enlace = l.get("href") if l is not None else ""
        if not vid or not re.match(r"^[\w-]{11}$", vid):
            continue
        d = fecha(e.findtext("atom:published", namespaces=NS))
        salida.append({
            "v": vid, "t": limpiar(e.findtext("atom:title", namespaces=NS), 160),
            "c": nombre, "tema": c["tema"], "corto": "/shorts/" in enlace,
            "d": (d or AHORA).strftime("%Y-%m-%dT%H:%M:%SZ"),
        })
    return salida


def clave(t):
    return re.sub(r"[^a-z0-9áéíóúñüãõçâêô]", "", t.lower())[:80]


def leer_json(ruta):
    try:
        return json.load(open(ruta, encoding="utf-8"))
    except (ValueError, OSError):
        return {}


def mezclar(nuevas, previas, tope):
    """Lo nuevo primero, sin repetidos, solo la última semana."""
    vistos, salida = set(), []
    for n in nuevas + previas:
        k1, k2 = n["u"].split("?")[0].rstrip("/"), clave(n["t"])
        if k1 in vistos or k2 in vistos or (fecha(n["d"]) or AHORA) < LIMITE:
            continue
        vistos.update((k1, k2))
        salida.append(n)
    salida.sort(key=lambda n: n["d"], reverse=True)
    return salida[:tope]


# ---------- Coberturas: qué notas de medios distintos hablan de lo mismo ----------
VACIAS = set("""para como pero este esta estos estas entre sobre desde hasta tras ante bajo segun cuando donde quien quienes cual cuales porque
aunque mientras tambien solo cada todo toda todos todas otro otra otros otras mas menos muy sera seran fue fueron sido esta estan estar tiene tienen
habia hacer hace hacen puede pueden debe deben dice dijo dicen nuevo nueva nuevos nuevas primer primera parte anos dias mes hoy ayer manana asi aqui
noticias noticia ultima ultimas hora vivo minuto video fotos conozca estas estos they their them there this that these those with from have been were
will would could should about after before into over under than then when what where which while who whom your more most some such only other also just
says said year years news live update updates watch para pela pelo pelos pelas como mais menos muito entre sobre ainda apos diz dizem quem onde quando
porque seus suas dele dela eles elas isso essa esse esta este foram sera sendo tem ter pode podem novo nova novos novas anos dias hoje ontem""".split())


def palabras(txt):
    t = unicodedata.normalize("NFD", txt.lower())
    t = "".join(c for c in t if unicodedata.category(c) != "Mn")
    return [w[:7] for w in re.findall(r"[a-z0-9]{3,}", t) if w not in VACIAS and (len(w) > 3 or w.isdigit() is False)]


def agrupar(notas, horas=48, umbral=0.34):
    """Agrupa por parecido del titular y el resumen (TF-IDF y coseno) notas del mismo idioma publicadas con
    menos de 48 horas de diferencia. Devuelve listas de índices con al menos dos medios distintos."""
    desde = AHORA - timedelta(hours=96)
    ids = [i for i, n in enumerate(notas) if (fecha(n["d"]) or AHORA) >= desde]
    tit = {i: set(palabras(notas[i]["t"])) for i in ids}
    res = {i: set(palabras(notas[i].get("r", "")[:180])) for i in ids}
    df, total = {}, {}
    for i in ids:
        total[notas[i]["lang"]] = total.get(notas[i]["lang"], 0) + 1
        for w in tit[i] | res[i]:
            df[notas[i]["lang"], w] = df.get((notas[i]["lang"], w), 0) + 1
    vec = {}
    for i in ids:
        l = notas[i]["lang"]
        v = {w: (1.0 if w in tit[i] else 0.35) * math.log(1 + total[l] / df[l, w]) for w in tit[i] | res[i]}
        m = math.sqrt(sum(x * x for x in v.values())) or 1
        vec[i] = {w: x / m for w, x in v.items()}
    grupos, indice = [], {}
    for i in sorted(ids, key=lambda k: notas[k]["d"]):       # de la más vieja a la más nueva
        l, di, votos = notas[i]["lang"], fecha(notas[i]["d"]), {}
        for w in tit[i]:
            if df[l, w] > max(12, total[l] * 0.06):
                continue
            for g in indice.get((l, w), ()):
                votos[g] = votos.get(g, 0) + 1
        mejor, mp = None, umbral
        for g in votos:
            G = grupos[g]
            if abs((di - G["d"]).total_seconds()) > horas * 3600 or len(tit[i] & G["tit"]) < 2:
                continue
            p = sum(x * G["c"].get(w, 0) for w, x in vec[i].items()) / G["m"]
            if p > mp:
                mejor, mp = g, p
        if mejor is None:
            mejor = len(grupos)
            grupos.append({"n": [], "c": {}, "m": 1, "d": di, "tit": set()})
        G = grupos[mejor]
        G["n"].append(i)
        G["d"] = di
        for w, x in vec[i].items():
            G["c"][w] = G["c"].get(w, 0) + x
        G["m"] = math.sqrt(sum(x * x for x in G["c"].values())) or 1
        for w in tit[i] - G["tit"]:
            G["tit"].add(w)
            indice.setdefault((l, w), set()).add(mejor)
    salida = []
    for G in grupos:
        if len({notas[i]["f"] for i in G["n"]}) > 1:
            # Primero la nota más parecida al conjunto (con una pequeña ventaja si trae imagen y resumen): es la que lo representa.
            cerca = {i: sum(x * G["c"].get(w, 0) for w, x in vec[i].items()) / G["m"] + .05 * ("i" in notas[i]) + .05 * ("r" in notas[i]) for i in G["n"]}
            salida.append(sorted(G["n"], key=lambda i: -cerca[i]))
    return salida


PESO = {"nacional": 1.5, "mundo": 1.3, "economia": 1, "salud": .8, "ciencia": .6, "ambiente": .6, "tecnologia": .4, "actualidad": .8}
LIGERO = re.compile(r"\b(cap[ií]tulo|telenovela|reality|estreno|taquilla|netflix|trailer|far[aá]ndula|hor[oó]scopo|famos[oa]s?|celebridad|influencer|"
                    r"resultados? de|ganadores?|box office|movie|novela|bbb|receta|look|outfit)\b", re.I)


def portada(notas, grupos, tope=18):
    """Lo esencial del día: pesa cuántos medios distintos cuentan el hecho, lo reciente y el tema. Para la app y el widget."""
    usado, cand = set(), []
    for g in grupos:
        medios = {notas[i]["f"] for i in g}
        cand.append((g, len(medios), max(notas[i]["d"] for i in g)))
        usado.update(g)
    for i, n in enumerate(notas[:400]):
        if i not in usado:
            cand.append(([i], 1, n["d"]))
    puntos = []
    for g, m, d in cand:
        n, h = notas[g[0]], (AHORA - (fecha(d) or AHORA)).total_seconds() / 3600
        if h > 30 or n["tema"] in ("deportes", "becas", "acuicultura", "motor") or LIGERO.search(n["t"]):
            continue
        puntos.append((2 * math.log2(m) + PESO.get(n["tema"], .2) - h / 12 + (.5 if n["reg"] == "nacional" else 0), m, g))
    salida, cuenta, medios, tits = [], {}, {}, []
    for _, m, g in sorted(puntos, reverse=True):
        # Si un medio ya puso dos notas, el hecho lo cuenta otro de los que lo publicaron.
        i = next((i for i in g if medios.get(notas[i]["f"], 0) < 2 and not LIGERO.search(notas[i]["t"])), None)
        if i is None:
            continue
        n, w = notas[i], set(palabras(notas[i]["t"]))
        if cuenta.get((n["tema"], n["lang"]), 0) >= 5 or any(len(w & x) >= 3 for x in tits):
            continue
        cuenta[n["tema"], n["lang"]] = cuenta.get((n["tema"], n["lang"]), 0) + 1
        medios[n["f"]] = medios.get(n["f"], 0) + 1
        tits.append(w)
        salida.append({k: n[k] for k in ("t", "u", "r", "i", "f", "tema", "lang", "reg", "d") if k in n} | {"n": m})
        if len(salida) >= tope:
            break
    return salida


def guardar(ruta, datos):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    with open(ruta, "w", encoding="utf-8") as fh:
        json.dump(datos, fh, ensure_ascii=False, separators=(",", ":"))


def main():
    previa = sys.argv[1] if len(sys.argv) > 1 else ""
    salida = sys.argv[2] if len(sys.argv) > 2 else os.path.join(RAIZ, "salida")
    fuentes = json.load(open(FUENTES, encoding="utf-8"))
    mundo_prev = leer_json(os.path.join(previa, "mundo.json")) if previa else {}
    cache = dict(mundo_prev.get("canales", {}))
    estado = []

    def rss(tarea):
        f, region, pais = tarea
        nombre = (pais + " · " if pais else "") + f["fuente"]
        try:
            r = leer_rss(f, region, pais)
            estado.append(f"OK   {len(r):3d}  {nombre} · {f['url']}")
            return tarea, r
        except Exception as e:   # una fuente caída no detiene las demás
            estado.append(f"FALLA      {nombre} · {f['url']} · {type(e).__name__}: {str(e)[:80]}")
            return tarea, []

    def yt(c):
        try:
            r = leer_canal(c, cache)
            estado.append(f"OK   {len(r):3d}  YouTube {c['canal']} ({sum(x['corto'] for x in r)} cortos)")
            return r
        except Exception as e:
            estado.append(f"FALLA      YouTube {c['canal']} · {type(e).__name__}: {str(e)[:80]}")
            return []

    tareas = [(f, "internacional", None) for f in fuentes["internacional"]]
    for cod, p in fuentes["paises"].items():
        for f in p["fuentes"]:
            tareas.append((dict(f, idioma=f.get("idioma", p["idioma"])), "nacional", cod))
    with ThreadPoolExecutor(8) as ex:
        resultados = list(ex.map(rss, tareas))
        comprob = list(ex.map(rss, [(dict(f, tema="verificacion"), "verificacion", f["pa"]) for f in fuentes.get("verificacion", [])]))
        videos = [v for lote in ex.map(yt, fuentes["reels"]) for v in lote]

    por_pais = {}
    inter = []
    for (f, region, pais), r in resultados:
        (por_pais.setdefault(pais, []) if pais else inter).extend(r)

    actualizado = AHORA.strftime("%Y-%m-%dT%H:%M:%SZ")
    resumen = []
    noticias = mezclar(inter, mundo_prev.get("noticias", []), MAX_MUNDO)
    for cod, p in fuentes["paises"].items():
        prev = leer_json(os.path.join(previa, "pais", cod + ".json")) if previa else {}
        lista = mezclar(por_pais.get(cod, []), prev.get("noticias", []), MAX_PAIS)
        juntas = lista + noticias
        grupos = agrupar(juntas)
        guardar(os.path.join(salida, "pais", cod + ".json"),
                {"version": 4, "actualizado": actualizado, "pais": cod, "nombre": p["nombre"], "dias": DIAS, "noticias": lista,
                 "grupos": [[juntas[i]["u"] for i in g[:12]] for g in grupos]})
        guardar(os.path.join(salida, "portada", cod + ".json"), {"actualizado": actualizado, "noticias": portada(juntas, grupos)})
        temas = {}
        for n in lista:
            temas[n["tema"]] = temas.get(n["tema"], 0) + 1
        resumen.append(f"{cod}: {len(lista)} noticias · " + ", ".join(f"{k} {v}" for k, v in sorted(temas.items(), key=lambda x: -x[1])))

    grupos = agrupar(noticias)
    guardar(os.path.join(salida, "portada", "XX.json"), {"actualizado": actualizado, "noticias": portada(noticias, grupos)})

    # Comprobaciones de bulos: se guardan más tiempo porque salen menos seguido.
    vistos, verif = set(), []
    for n in sorted([x for _, l in comprob for x in l] + mundo_prev.get("verificacion", []), key=lambda n: n["d"], reverse=True):
        k = n["u"].split("?")[0].rstrip("/")
        if k not in vistos and (fecha(n["d"]) or AHORA) >= AHORA - timedelta(days=DIAS_VERIF):
            vistos.add(k)
            verif.append(n)
    verif = verif[:300]
    guardar(os.path.join(salida, "portada", "verif.json"), {"actualizado": actualizado,
            "noticias": [{k: n[k] for k in ("t", "u", "i", "f", "tema", "lang", "d") if k in n} for n in verif[:60]]})

    # Reels: última semana, más los 3 videos más recientes de cada canal
    por_id, reels, cuenta = set(), [], {}
    todos = sorted(videos + mundo_prev.get("reels", []), key=lambda v: v["d"], reverse=True)
    for v in todos:
        if v["v"] in por_id:
            continue
        reciente = (fecha(v["d"]) or AHORA) >= LIMITE
        if reciente or cuenta.get(v["c"], 0) < MIN_REELS_CANAL:
            por_id.add(v["v"])
            cuenta[v["c"]] = cuenta.get(v["c"], 0) + 1
            reels.append(v)

    guardar(os.path.join(salida, "mundo.json"), {
        "version": 4, "actualizado": actualizado, "dias": DIAS, "verificacion": verif,
        "grupos": [[noticias[i]["u"] for i in g[:12]] for g in grupos],
        "paises": {k: p["nombre"] for k, p in fuentes["paises"].items()},
        "noticias": noticias, "reels": reels, "canales": cache,
    })
    print("\n".join(sorted(estado)))
    print("\n" + "\n".join(resumen))
    print(f"\nInternacional: {len(noticias)} noticias y {len(reels)} videos ({sum(v['corto'] for v in reels)} cortos). Comprobaciones: {len(verif)}.")
    if not noticias:
        sys.exit("No se obtuvo ninguna noticia internacional.")


if __name__ == "__main__":
    main()
