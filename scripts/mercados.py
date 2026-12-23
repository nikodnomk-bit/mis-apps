#!/usr/bin/env python3
"""Precios mayoristas oficiales por país, para la pestaña Mercado de la app.

Cada país queda en mercados/<PAÍS>.json con el mismo formato de corabastos.json:
  {"updated": "AAAA-MM-DD", "cur": "MXN", "fuente": "...", "days": {"AAAA-MM-DD": {"Producto|Unidad": precio}}}
Fuentes públicas y gratuitas, sin clave:
  MX  SNIIM (Secretaría de Economía): Central de Abasto de Iztapalapa, precio frecuente por kilo.
  CL  ODEPA (datos abiertos): Mercado Mayorista Lo Valledor de Santiago, precio promedio.
  AR  Mercado Central de Buenos Aires: precio modal por kilo de frutas y hortalizas.
  BR  CEAGESP (São Paulo): preço comum no atacado.
Colombia sigue en corabastos.json (scripts/corabastos.py).

Uso: python scripts/mercados.py            (todos)
     python scripts/mercados.py MX CL      (solo esos)
"""
import csv, io, json, os, re, ssl, sys, time, zipfile, statistics, urllib.parse, urllib.request
from datetime import date, datetime, timedelta, timezone
from html import unescape

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARPETA = os.path.join(RAIZ, "mercados")
DIAS = 45
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36", "Accept-Language": "es,pt,en;q=0.8"}
HOY = datetime.now(timezone(timedelta(hours=-5))).date()
CTX = ssl.create_default_context()


def bajar(url, data=None, n=None, intentos=3, ctx=None):
    for i in range(intentos):
        try:
            h = dict(UA)
            if data:
                h["Content-Type"] = "application/x-www-form-urlencoded"
            with urllib.request.urlopen(urllib.request.Request(url, data=data, headers=h), timeout=90, context=ctx or CTX) as r:
                return r.read(n) if n else r.read()
        except Exception as e:
            print("  intento", i + 1, "falló:", type(e).__name__, str(e)[:150], url[:120])
            time.sleep(4)
    return None


def limpio(t):
    return re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", t))).strip()


def num(t):
    t = t.strip().replace("$", "").replace(" ", "")
    if re.fullmatch(r"[\d.]+,\d+", t):
        t = t.replace(".", "").replace(",", ".")
    elif re.fullmatch(r"\d+,\d+", t):
        t = t.replace(",", ".")
    else:
        t = t.replace(",", "")
    try:
        v = float(t)
        return v if v > 0 else None
    except ValueError:
        return None


def nombre(t):
    t = re.sub(r"\s+", " ", t).strip()
    return t[:1].upper() + t[1:].lower() if t.isupper() else t


def promedio(d):
    """{clave: [precios]} -> {clave: mediana redondeada}"""
    return {k: round(statistics.median(v), 2) for k, v in d.items() if v}


def filas_tabla(html):
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", html, re.S | re.I):
        celdas = [limpio(c) for c in re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, re.S | re.I)]
        if celdas:
            yield celdas


# ---------------- México: SNIIM ----------------
def mx_dia(d):
    f = d.strftime("%d/%m/%Y")
    q = urllib.parse.urlencode({"fechaInicio": f, "fechaFinal": f, "ProductoId": -1, "OrigenId": -1, "Origen": "Todos",
                                "DestinoId": 100, "Destino": "DF: Central de Abasto de Iztapalapa DF", "PreciosPorId": 2,
                                "RegistrosPorPagina": 2000})
    b = bajar("http://www.economia-sniim.gob.mx/NUEVO/Consultas/MercadosNacionales/PreciosDeMercado/Agricolas/ResultadosConsultaFechaFrutasYHortalizas.aspx?" + q)
    if not b:
        return None
    acc = {}
    for c in filas_tabla(b.decode("utf-8", "replace")):
        # Producto, Calidad, Presentación, Origen, Mín, Máx, Frecuente, Obs.
        if len(c) >= 7 and num(c[6]) and not c[0].lower().startswith("producto"):
            k = nombre(c[0]) + ("" if c[1].lower() in ("primera", "") else " (" + c[1].lower() + ")") + "|Kilo"
            acc.setdefault(k, []).append(num(c[6]))
    return promedio(acc) or None


def mexico(prev):
    dias = {}
    for i in range(0, 10):
        d = HOY - timedelta(days=i)
        if d.weekday() == 6 or d.isoformat() in prev:
            continue
        r = mx_dia(d)
        if r:
            dias[d.isoformat()] = r
            print("  MX", d, len(r), "productos")
        if len(dias) >= 3:
            break
    return dias, {"cur": "MXN", "fuente": "SNIIM, Secretaría de Economía", "mercado": "Central de Abasto de Iztapalapa (CDMX)", "url": "http://www.economia-sniim.gob.mx/"}


# ---------------- Chile: ODEPA ----------------
def chile(prev):
    b = bajar("https://datos.odepa.gob.cl/api/3/action/package_show?id=precios-mayoristas-de-frutas-y-hortalizas")
    if not b:
        return {}, None
    rs = [r for r in json.loads(b)["result"]["resources"] if (r.get("format") or "").lower() == "csv" and str(HOY.year) in (r.get("name") or "")]
    if not rs:
        return {}, None
    datos = bajar(rs[0]["url"])
    if not datos:
        return {}, None
    t = datos.decode("utf-8-sig", "replace")
    desde = (HOY - timedelta(days=DIAS)).isoformat()
    acc = {}
    for f in csv.DictReader(io.StringIO(t)):
        fe = f.get("Fecha", "")
        if fe < desde or "Lo Valledor" not in f.get("Mercado", ""):
            continue
        v = num(f.get("Precio promedio", ""))
        if not v:
            continue
        var = f.get("Variedad / Tipo", "").strip()
        uni = re.sub(r"^\$/", "", f.get("Unidad de comercializacion", "").strip())
        k = f.get("Producto", "").strip() + ("" if var.lower() in ("sin especificar", "") else " " + var.lower()) + "|" + uni
        acc.setdefault(fe, {}).setdefault(k, []).append(v)
    dias = {d: promedio(v) for d, v in acc.items()}
    print("  CL", len(dias), "días")
    return dias, {"cur": "CLP", "fuente": "ODEPA, datos abiertos", "mercado": "Mercado Mayorista Lo Valledor (Santiago)", "url": "https://datos.odepa.gob.cl/"}


# ---------------- Argentina: Mercado Central de Buenos Aires ----------------
MESES = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"]


def argentina(prev):
    import xlrd
    pag = bajar("https://www.mercadocentral.gob.ar/informacion/precios-mayoristas")
    if not pag:
        return {}, None
    links = sorted(set(re.findall(r'href="([^"]+\.zip)"', pag.decode("utf-8", "replace"), re.I)))
    dias = {}
    for meses_atras in (0, 1):
        m = (HOY.replace(day=1) - timedelta(days=1)) if meses_atras else HOY
        nm, yy = MESES[m.month - 1], m.strftime("%y")
        nms = {nm, nm.replace("SEPTIEMBRE", "SEPTIENBRE"), nm[:4]}
        sel = [l for l in links if any(x in urllib.parse.unquote(l).upper() for x in nms) and (yy in l or str(m.year) in l)]
        for l in sel:
            u = urllib.parse.urljoin("https://www.mercadocentral.gob.ar/", l)
            z = bajar(u)
            if not z:
                continue
            try:
                zf = zipfile.ZipFile(io.BytesIO(z))
            except zipfile.BadZipFile:
                continue
            for inf in zf.infolist():
                mm = re.match(r"R[HF](\d\d)(\d\d)(\d\d)\.XLS$", os.path.basename(inf.filename), re.I)
                if not mm:
                    continue
                fe = date(2000 + int(mm.group(3)), int(mm.group(2)), int(mm.group(1))).isoformat()
                try:
                    hoja = xlrd.open_workbook(file_contents=zf.read(inf), encoding_override="cp850", logfile=open(os.devnull, "w")).sheet_by_index(0)
                except Exception as e:
                    print("  AR no pude leer", inf.filename, e)
                    continue
                cab = [str(x).strip().upper() for x in hoja.row_values(0)]
                if "ESP" not in cab:
                    continue
                ie, iv = cab.index("ESP"), cab.index("VAR") if "VAR" in cab else None
                ip = next((i for i, x in enumerate(cab) if x == "MOPK"), None)
                if ip is None:
                    continue
                acc = dias.setdefault(fe, {})
                for r in range(1, hoja.nrows):
                    f = hoja.row_values(r)
                    try:
                        v = float(f[ip])
                    except (TypeError, ValueError):
                        continue
                    if v <= 0:
                        continue
                    var = str(f[iv]).strip() if iv is not None else ""
                    if var.upper().startswith("PROM"):
                        continue                      # fila de promedio de la especie: repetida
                    k = nombre(str(f[ie])) + (" " + var.lower() if var else "") + "|Kilo"
                    acc.setdefault(k, []).append(v)
        if len(dias) >= 5:
            break
    dias = {d: promedio(v) for d, v in dias.items() if v}
    print("  AR", len(dias), "días")
    return dias, {"cur": "ARS", "fuente": "Mercado Central de Buenos Aires", "mercado": "Mercado Central de Buenos Aires", "url": "https://www.mercadocentral.gob.ar/informacion/precios-mayoristas"}


# ---------------- Brasil: CEAGESP ----------------
def brasil(prev):
    pag = bajar("https://ceagesp.gov.br/cotacoes/")
    if not pag:
        return {}, None
    m = re.search(r"var Grupos = (\{.*?\});", pag.decode("utf-8", "replace"), re.S)
    grupos = json.loads(m.group(1)) if m else {}
    fechas = sorted({f for g in ("FRUTAS", "LEGUMES", "VERDURAS") for f in grupos.get(g, [])},
                    key=lambda f: f[6:] + f[3:5] + f[:2])[-4:]
    dias = {}
    for f in fechas:
        iso = f[6:] + "-" + f[3:5] + "-" + f[:2]
        if iso in prev:
            continue
        acc = {}
        for g in ("FRUTAS", "LEGUMES", "VERDURAS", "DIVERSOS", "PESCADOS"):
            if f not in grupos.get(g, []):
                continue
            b = bajar("https://ceagesp.gov.br/cotacoes/", data=urllib.parse.urlencode({"cot_grupo": g, "cot_data": f}).encode())
            if not b:
                continue
            t = re.search(r'<table class="contacao_lista".*?</table>', b.decode("utf-8", "replace"), re.S)
            for c in filas_tabla(t.group(0) if t else ""):
                # Produto, Classificação, Uni/Peso, Menor, Comum, Maior, Quilo
                if len(c) >= 7 and num(c[4]) and c[0] != "Produto":
                    cl = c[1].strip()
                    k = nombre(c[0]) + ("" if cl in ("-", "") else " " + cl.lower()) + "|" + {"KG": "Kilo", "UN": "Unidad", "DZ": "Docena", "MC": "Maço", "CX": "Caixa"}.get(c[2].upper(), c[2].title())
                    acc.setdefault(k, []).append(num(c[4]))
        if acc:
            dias[iso] = promedio(acc)
            print("  BR", iso, len(acc), "productos")
    return dias, {"cur": "BRL", "fuente": "CEAGESP, Seção de Economia", "mercado": "Entreposto da Capital (São Paulo)", "url": "https://ceagesp.gov.br/cotacoes/"}


PAISES = {"MX": mexico, "CL": chile, "AR": argentina, "BR": brasil}


def main(cuales):
    os.makedirs(CARPETA, exist_ok=True)
    fallos = []
    for cc in cuales:
        print("==", cc)
        ruta = os.path.join(CARPETA, cc + ".json")
        try:
            viejo = json.load(open(ruta, encoding="utf-8"))
        except Exception:
            viejo = {"days": {}}
        try:
            nuevos, meta = PAISES[cc](viejo.get("days", {}))
        except Exception as e:
            print("  ERROR", cc, type(e).__name__, e)
            nuevos, meta = {}, None
        if not nuevos:
            fallos.append(cc)
            continue
        dias = dict(viejo.get("days", {}))
        dias.update(nuevos)
        corte = (HOY - timedelta(days=DIAS)).isoformat()
        dias = {k: dias[k] for k in sorted(dias) if k >= corte and dias[k]}
        out = dict(meta or {})
        out["updated"] = max(dias)
        out["days"] = dias
        with open(ruta, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
        print("  guardado", ruta, len(dias), "días, último", out["updated"], len(dias[out["updated"]]), "productos")
    if fallos:
        print("Sin datos nuevos hoy para:", ", ".join(fallos))


if __name__ == "__main__":
    main([a.upper() for a in sys.argv[1:]] or list(PAISES))
