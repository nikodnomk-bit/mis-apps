#!/usr/bin/env python3
"""Reúne noticias (RSS) y videos cortos (YouTube) para la app Nuntius.

Lee las fuentes de noticias/fuentes.json, mezcla lo nuevo con lo que ya había
y guarda solo los últimos 7 días:
    mundo.json      noticias internacionales y videos (los ven todos)
    pais/XX.json    noticias nacionales de cada país (la app baja solo el suyo)

Uso (lo hace GitHub Actions solo cada 3 horas):
    python scripts/noticias.py CARPETA_ANTERIOR CARPETA_SALIDA
CARPETA_ANTERIOR tiene los archivos de la vez pasada (puede estar vacía).
Todo es gratuito: no usa claves ni servicios de pago.
"""
import html, json, os, re, sys, threading, time, urllib.parse, urllib.request, urllib.error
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
MIN_REELS_CANAL = 3         # se conservan al menos los 3 videos más recientes de cada canal
UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Nuntius/3.0"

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
        videos = [v for lote in ex.map(yt, fuentes["reels"]) for v in lote]

    por_pais = {}
    inter = []
    for (f, region, pais), r in resultados:
        (por_pais.setdefault(pais, []) if pais else inter).extend(r)

    actualizado = AHORA.strftime("%Y-%m-%dT%H:%M:%SZ")
    resumen = []
    for cod, p in fuentes["paises"].items():
        prev = leer_json(os.path.join(previa, "pais", cod + ".json")) if previa else {}
        lista = mezclar(por_pais.get(cod, []), prev.get("noticias", []), MAX_PAIS)
        guardar(os.path.join(salida, "pais", cod + ".json"),
                {"version": 3, "actualizado": actualizado, "pais": cod, "nombre": p["nombre"], "dias": DIAS, "noticias": lista})
        temas = {}
        for n in lista:
            temas[n["tema"]] = temas.get(n["tema"], 0) + 1
        resumen.append(f"{cod}: {len(lista)} noticias · " + ", ".join(f"{k} {v}" for k, v in sorted(temas.items(), key=lambda x: -x[1])))

    noticias = mezclar(inter, mundo_prev.get("noticias", []), MAX_MUNDO)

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
        "version": 3, "actualizado": actualizado, "dias": DIAS,
        "paises": {k: p["nombre"] for k, p in fuentes["paises"].items()},
        "noticias": noticias, "reels": reels, "canales": cache,
    })
    print("\n".join(sorted(estado)))
    print("\n" + "\n".join(resumen))
    print(f"\nInternacional: {len(noticias)} noticias y {len(reels)} videos ({sum(v['corto'] for v in reels)} cortos).")
    if not noticias:
        sys.exit("No se obtuvo ninguna noticia internacional.")


if __name__ == "__main__":
    main()
