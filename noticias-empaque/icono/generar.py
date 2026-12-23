#!/usr/bin/env python3
"""Genera el ícono de Nuntius (la página que ondea) en la carpeta assets.
Luego "npx capacitor-assets generate" lo convierte en los íconos de Android.
Uso: pip install cairosvg pillow && python icono/generar.py   (desde la carpeta noticias-empaque)"""
import io, os, cairosvg
from PIL import Image

AQUI = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(AQUI, "..", "assets")
GRAD = ('<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0" stop-color="#FF5A3C"/><stop offset="1" stop-color="#8B5CFF"/></linearGradient></defs>')
# La página que ondea, dibujada en una caja de 390x390 con el centro en (195,195).
PAGINA = ('<g transform="translate(195,201)">'
          '<rect x="-95" y="-115" width="190" height="200" rx="22" fill="#fff"/>'
          '<rect x="-62" y="-80" width="124" height="18" rx="9" fill="#FF5A3C"/>'
          '<rect x="-62" y="-45" width="96" height="12" rx="6" fill="#c9b8f0"/>'
          '<rect x="-62" y="-22" width="110" height="12" rx="6" fill="#c9b8f0"/>'
          '<path d="M-95 40 q24 -22 48 0 t48 0 t48 0 t46 0 v45 q0 22 -22 22 h-146 q-22 0 -22 -22z" fill="#8B5CFF"/>'
          '<path d="M-95 72 q24 -22 48 0 t48 0 t48 0 t46 0" stroke="#fff" stroke-width="9" fill="none" stroke-linecap="round" opacity=".8"/>'
          '</g>')

def svg(fondo, escala=1.0, lado=390):
    f = {"cuadro": '<rect width="390" height="390" rx="88" fill="url(#g)"/>',
         "lleno": '<rect width="390" height="390" fill="url(#g)"/>',
         "oscuro": '<rect width="390" height="390" fill="#0A0B10"/>',
         "nada": ""}[fondo]
    t = f"translate({195 - 195 * escala},{195 - 195 * escala}) scale({escala})"
    arte = "" if fondo == "lleno" and escala == 0 else f'<g transform="{t}">{PAGINA}</g>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{lado}" height="{lado}" viewBox="0 0 390 390">{GRAD}{f}{arte}</svg>'

def png(s, lado, nombre, modo="RGBA"):
    b = cairosvg.svg2png(bytestring=s.encode(), output_width=lado, output_height=lado)
    Image.open(io.BytesIO(b)).convert(modo).save(os.path.join(ASSETS, nombre))

png(svg("lleno", 1.0), 1024, "icon-only.png", "RGB")          # ícono completo (Android viejo)
png(svg("nada", 0.85), 1024, "icon-foreground.png")           # ícono adaptable: dibujo en la zona segura
png(svg("lleno", 0), 1024, "icon-background.png", "RGB")      # ícono adaptable: fondo degradado
png(svg("cuadro", 1.0), 512, "icono-windows.png")             # Windows
png(svg("oscuro", 0.22), 2732, "splash.png", "RGB")           # pantalla de carga
png(svg("oscuro", 0.22), 2732, "splash-dark.png", "RGB")
print("Íconos de Nuntius listos en assets/")
