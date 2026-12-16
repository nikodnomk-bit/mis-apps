# mis-apps

## Mis noticias

App tipo feed con noticias nacionales e internacionales, reels de ciencia, cultura y actualidad, lecturas semanales (libros e historia) y guardados sin internet. En Ajustes se cambian el tema, el color, la transparencia, el fondo y el tipo de letra.

- `noticias/index.html`: la app.
- `noticias/fuentes.json`: medios y canales de YouTube (todos gratuitos, sin claves).
- `noticias/libros.json`: abrebocas de libros y resúmenes de historia; la app los descarga sola.
- `noticias/fonts/`: tipos de letra libres (licencia OFL) para usar sin internet.
- `scripts/noticias.py` y `.github/workflows/noticias.yml`: cada 3 horas reúnen las noticias en la rama `datos-noticias`, que se reescribe y guarda solo la última semana.
- `noticias-empaque/` y `.github/workflows/empaquetar-noticias.yml`: generan el APK y el .exe.
