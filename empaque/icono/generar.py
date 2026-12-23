#!/usr/bin/env python3
"""Genera el ícono de Qullqi (columnas que suben) para Android y Windows.
Uso: pip install cairosvg && python icono/generar.py   (desde la carpeta empaque)"""
import os, cairosvg
AQUI = os.path.dirname(os.path.abspath(__file__))
FONDO = "#F3EDE1"
GRAD = '<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3dc9b"/><stop offset=".55" stop-color="#d4a94f"/><stop offset="1" stop-color="#9c7329"/></linearGradient></defs>'
# Dibujo en una caja de 260x260 (el mismo de la propuesta 5).
ARTE = ('<rect x="62" y="150" width="30" height="62" rx="3" fill="#6b1a2b"/><rect x="115" y="118" width="30" height="94" rx="3" fill="#6b1a2b"/>'
        '<rect x="168" y="80" width="30" height="132" rx="3" fill="url(#g)"/><rect x="54" y="142" width="46" height="8" rx="2" fill="#6b1a2b"/>'
        '<rect x="107" y="110" width="46" height="8" rx="2" fill="#6b1a2b"/><rect x="160" y="72" width="46" height="8" rx="2" fill="url(#g)"/>'
        '<rect x="48" y="214" width="164" height="7" rx="2" fill="#6b1a2b"/>')
# Centro visual del dibujo: lo corremos un poco hacia abajo para que quede equilibrado.
ARTE_C = '<g transform="translate(0,-16)">' + ARTE + '</g>'

def svg(forma, escala=1.0):
    fondo = {"cuadro": f'<rect width="260" height="260" rx="58" fill="{FONDO}"/>',
             "circulo": f'<circle cx="130" cy="130" r="130" fill="{FONDO}"/>',
             "nada": "", "lleno": f'<rect width="260" height="260" fill="{FONDO}"/>'}[forma]
    t = f'translate({130 - 130 * escala},{130 - 130 * escala}) scale({escala})'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260">{GRAD}{fondo}<g transform="{t}">{ARTE_C}</g></svg>'

def png(s, lado, ruta):
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    cairosvg.svg2png(bytestring=s.encode(), write_to=ruta, output_width=lado, output_height=lado)

RES = os.path.join(AQUI, "res")
for d, n in {"mdpi": 48, "hdpi": 72, "xhdpi": 96, "xxhdpi": 144, "xxxhdpi": 192}.items():
    png(svg("cuadro"), n, f"{RES}/mipmap-{d}/ic_launcher.png")
    png(svg("circulo", 0.92), n, f"{RES}/mipmap-{d}/ic_launcher_round.png")
    # Ícono adaptable: 108 dp, el dibujo dentro de la zona segura central (66 dp).
    png(svg("nada", 0.9), round(n * 108 / 48), f"{RES}/mipmap-{d}/ic_launcher_foreground.png")
os.makedirs(f"{RES}/mipmap-anydpi-v26", exist_ok=True)
for n in ("ic_launcher", "ic_launcher_round"):
    open(f"{RES}/mipmap-anydpi-v26/{n}.xml", "w").write(
        '<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n'
        '    <background android:drawable="@color/ic_launcher_background"/>\n    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>\n</adaptive-icon>\n')
os.makedirs(f"{RES}/values", exist_ok=True)
open(f"{RES}/values/ic_launcher_background.xml", "w").write(
    f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{FONDO}</color>\n</resources>\n')
png(svg("cuadro"), 512, os.path.join(AQUI, "..", "build", "icon.png"))

print("Íconos listos")
