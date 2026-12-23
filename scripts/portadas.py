#!/usr/bin/env python3
"""Busca una portada para cada libro (Open Library) y una imagen libre para cada historia
(Wikipedia en español, cuyas imágenes vienen de Wikimedia Commons con licencias libres).
Guarda en noticias/libros.json solo la dirección de la imagen y de dónde viene, no la imagen.
Uso: python scripts/portadas.py   (lo hace GitHub Actions; respeta los límites con pausas)."""
import json, os, re, sys, time, unicodedata, urllib.parse, urllib.request

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ARCH = os.path.join(RAIZ, "noticias", "libros.json")
UA = "MisNoticias/3 (app personal; https://github.com/nikodnomk-bit/mis-apps)"

def get(u):
    req = urllib.request.Request(u, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode("utf-8"))

def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9 ]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))

def apellido(autor):
    return norm(autor).split()[-1] if autor.strip() else ""

def portada(b):
    titulo = re.sub(r"\(.*?\)", "", b["titulo"]).split(":")[0].strip()
    ap = apellido(b["autor"].split(",")[0].split(" y ")[0])
    pruebas = [{"title": titulo, "author": b["autor"]}, {"q": titulo + " " + b["autor"]}]
    alt = re.search(r"\((.*?)\)", b["titulo"])
    if alt:
        pruebas.insert(0, {"title": alt.group(1), "author": b["autor"]})
    for p in pruebas:
        p.update({"limit": "10", "fields": "key,title,cover_i,author_name,edition_count"})
        try:
            d = get("https://openlibrary.org/search.json?" + urllib.parse.urlencode(p))
        except Exception as e:
            print("  error", e)
            time.sleep(5)
            continue
        time.sleep(1.5)
        docs = [x for x in d.get("docs", []) if x.get("cover_i") and any(ap in norm(a) for a in x.get("author_name", []))]
        if docs:
            docs.sort(key=lambda x: -(x.get("edition_count") or 0))
            x = docs[0]
            return {"portada": f"https://covers.openlibrary.org/b/id/{x['cover_i']}-L.jpg",
                    "portada_de": "Open Library", "portada_url": "https://openlibrary.org" + x["key"]}
    return None

def wiki(q):
    p = {"action": "query", "format": "json", "generator": "search", "gsrsearch": q, "gsrlimit": "5",
         "prop": "pageimages|info", "piprop": "thumbnail|name", "pithumbsize": "900", "inprop": "url"}
    try:
        d = get("https://es.wikipedia.org/w/api.php?" + urllib.parse.urlencode(p))
    except Exception as e:
        print("  error", e)
        return None
    time.sleep(0.5)
    pags = sorted((d.get("query") or {}).get("pages", {}).values(), key=lambda p: p.get("index", 99))
    for pg in pags:
        th = pg.get("thumbnail", {}).get("source", "").split("?")[0]
        if th.startswith("https://upload.wikimedia.org/") and not th.lower().endswith((".svg.png",)):
            return {"img": th, "img_de": "Wikipedia · Wikimedia Commons", "img_url": pg.get("fullurl", "")}
    return None

def wiki_articulo(titulo):
    """Imagen principal de un artículo exacto de Wikipedia en español."""
    p = {"action": "query", "format": "json", "titles": titulo, "redirects": "1",
         "prop": "pageimages|info", "piprop": "thumbnail|name", "pithumbsize": "900", "inprop": "url"}
    try:
        d = get("https://es.wikipedia.org/w/api.php?" + urllib.parse.urlencode(p))
    except Exception as e:
        print("  error", e)
        return None
    time.sleep(0.5)
    for pg in (d.get("query") or {}).get("pages", {}).values():
        th = pg.get("thumbnail", {}).get("source", "").split("?")[0]
        if th.startswith("https://upload.wikimedia.org/"):
            return {"img": th, "img_de": "Wikipedia · Wikimedia Commons", "img_url": pg.get("fullurl", "")}
    return None


def main():
    d = json.load(open(ARCH, encoding="utf-8"))
    ok = 0
    for b in d["libros"]:
        if b.get("portada") or b.get("img"):
            ok += 1
            continue
        r = portada(b) or wiki(b["titulo"] + " " + b["autor"] + " libro")
        print(("OK   " if r else "NADA ") + b["titulo"], (r or {}).get("portada") or (r or {}).get("img") or "")
        if r:
            b.update(r)
            ok += 1
    print(f"Libros con imagen: {ok}/{len(d['libros'])}")
    ok = 0
    for h in d.get("historia", []):
        if h.get("img"):
            ok += 1
            continue
        r = (wiki_articulo(h["wiki"]) if h.get("wiki") else None) or wiki(h["titulo"])
        print(("OK   " if r else "NADA ") + h["titulo"], (r or {}).get("img", ""))
        if r:
            h.update(r)
            ok += 1
    print(f"Historias con imagen: {ok}/{len(d.get('historia', []))}")
    json.dump(d, open(ARCH, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

if __name__ == "__main__":
    main()
