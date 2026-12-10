#!/usr/bin/env python3
"""Descarga el boletín diario de precios de Corabastos (PDF), lo convierte a
datos y los agrega al archivo corabastos.json (historial de los últimos 90 días).

Uso normal (lo hace GitHub Actions solo):   python scripts/corabastos.py
Probar con un PDF que ya tienes:            python scripts/corabastos.py ruta/boletin.pdf
"""
import io, json, os, re, sys, urllib.request, urllib.error
from datetime import datetime, timedelta, timezone

import pdfplumber

SALIDA = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "corabastos.json")
DIAS_HISTORIAL = 90
URL = "https://corabastos.com.co/wp-content/uploads/{y}/{m:02d}/Boletin_diario_{y}{m:02d}{d:02d}.pdf"
MESES = {"enero": 1, "febrero": 2, "marzo": 3, "abril": 4, "mayo": 5, "junio": 6, "julio": 7,
         "agosto": 8, "septiembre": 9, "setiembre": 9, "octubre": 10, "noviembre": 11, "diciembre": 12}

# Columnas del boletín (posición horizontal en el PDF, en puntos)
X_NOMBRE_MAX = 155      # nombre: desde el borde hasta aquí
X_PRES_MAX = 245        # presentación: entre 155 y 245
X_CANT_MAX = 280        # cantidad: entre 245 y 280; unidad de medida: después


def num(txt):
    return int(round(float(txt.replace("$", "").replace(",", "").strip())))


def descargar(dia):
    """Devuelve los bytes del PDF de ese día, o None si no existe."""
    carpetas = {(dia.year, dia.month)}
    sig = dia + timedelta(days=5)          # por si lo subieron al mes siguiente
    carpetas.add((sig.year, sig.month))
    for (y, m) in sorted(carpetas):
        url = URL.format(y=y, m=m, d=dia.day).replace(f"{y}{m:02d}{dia.day:02d}", f"{dia.year}{dia.month:02d}{dia.day:02d}")
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                datos = r.read()
            if datos[:4] == b"%PDF":
                print("Descargado:", url)
                return datos
        except urllib.error.HTTPError as e:
            print("No disponible (%s): %s" % (e.code, url))
        except Exception as e:
            print("Error de conexión:", e, url)
    return None


def fecha_del_pdf(pdf):
    txt = pdf.pages[0].extract_text() or ""
    m = re.search(r"(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})", txt, re.I)
    if m and m.group(2).lower() in MESES:
        return datetime(int(m.group(3)), MESES[m.group(2).lower()], int(m.group(1))).date()
    return None


def etiqueta(pres, cant):
    pres = pres.strip().capitalize()
    return pres if cant == 1 else "%s de %d" % (pres, cant)


def leer_filas(pdf):
    filas = []
    for pag in pdf.pages:
        palabras = pag.extract_words(x_tolerance=1.5)
        if not any(w["text"] == "Nombre" for w in palabras):
            continue                                   # portada / páginas sin tabla
        lineas = {}
        for w in palabras:
            lineas.setdefault(round(w["top"] / 3), []).append(w)
        previa = None                                  # fila anterior con nombre partido
        pendiente = []                                 # trozos de nombre antes de una fila
        for k in sorted(lineas):
            ws = sorted(lineas[k], key=lambda w: w["x0"])
            if any(w["text"] in ("Nombre", "Presentación") for w in ws):
                continue
            if not any(w["text"].startswith("$") for w in ws):
                if all(w["x0"] < X_NOMBRE_MAX for w in ws):          # solo texto en la columna del nombre
                    trozo = " ".join(w["text"] for w in ws)
                    if previa is not None and previa["sin_nombre"] and not previa["cerrada"]:
                        previa["nombre"] += " " + trozo
                        previa["cerrada"] = True
                    else:
                        pendiente.append(trozo)
                continue
            dolares = [w for w in ws if w["text"].startswith("$")]
            if len(dolares) < 3:
                continue
            nombre = " ".join(w["text"] for w in ws if w["x0"] < X_NOMBRE_MAX and not w["text"].startswith("$"))
            pres = " ".join(w["text"] for w in ws if X_NOMBRE_MAX <= w["x0"] < X_PRES_MAX)
            cant = [w["text"] for w in ws if X_PRES_MAX <= w["x0"] < X_CANT_MAX and w["text"].isdigit()]
            sin_nombre = not nombre
            if sin_nombre and pendiente:
                nombre = " ".join(pendiente)
            pendiente = []
            try:
                cantidad = int(cant[0]) if cant else 1
                fila = {"nombre": nombre, "pres": pres, "cant": cantidad,
                        "unitario": num(dolares[2]["text"]), "sin_nombre": sin_nombre, "cerrada": False}
            except Exception as e:
                print("Fila ignorada por error:", nombre, e)
                continue
            filas.append(fila)
            previa = fila
    return filas


def a_precios(filas):
    precios = {}
    for f in filas:
        nombre = re.sub(r"\s+", " ", f["nombre"]).strip()
        if not nombre or f["unitario"] <= 0:
            continue
        nombre = nombre[0].upper() + nombre[1:].lower()
        clave = "%s|%s" % (nombre, etiqueta(f["pres"], f["cant"]))
        n = 2
        while clave in precios:
            clave = "%s|%s (%d)" % (nombre, etiqueta(f["pres"], f["cant"]), n)
            n += 1
        precios[clave] = f["unitario"]
    return precios


def procesar(datos_pdf, dia_hint=None):
    with pdfplumber.open(io.BytesIO(datos_pdf)) as pdf:
        dia = fecha_del_pdf(pdf) or dia_hint
        precios = a_precios(leer_filas(pdf))
    if not dia:
        raise SystemExit("No pude saber la fecha del boletín.")
    if len(precios) < 100:                              # el boletín trae ~200 productos
        raise SystemExit("Solo se leyeron %d productos; algo cambió en el PDF. No se guarda nada." % len(precios))
    return dia, precios


def guardar(dia, precios):
    try:
        with open(SALIDA, encoding="utf-8") as f:
            data = json.load(f)
    except Exception:
        data = {"updated": "", "days": {}}
    data["days"][dia.isoformat()] = precios
    claves = sorted(data["days"])[-DIAS_HISTORIAL:]
    data["days"] = {k: data["days"][k] for k in claves}
    data["updated"] = claves[-1]
    with open(SALIDA, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print("Guardado %s: %d productos. Días en historial: %d" % (dia, len(precios), len(claves)))


def main():
    if len(sys.argv) > 1:                                # modo prueba con un PDF local
        with open(sys.argv[1], "rb") as f:
            dia, precios = procesar(f.read())
        guardar(dia, precios)
        return
    hoy = (datetime.now(timezone.utc) - timedelta(hours=5)).date()   # hora de Colombia
    for atras in range(0, 4):                            # hoy y hasta 3 días atrás
        dia = hoy - timedelta(days=atras)
        datos = descargar(dia)
        if datos:
            d, precios = procesar(datos, dia)
            guardar(d, precios)
            return
    print("No se encontró ningún boletín nuevo (puede ser festivo o aún no lo publican).")


if __name__ == "__main__":
    main()
