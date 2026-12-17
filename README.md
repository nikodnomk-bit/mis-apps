# mis-apps

Tres apps independientes, cada una en su sección, con su carpeta y su empaquetado:

- [Mis finanzas](#mis-finanzas)
- [Mis noticias](#mis-noticias)
- [Cardumen](#cardumen)

## Mis finanzas

App personal de finanzas.

- `finanzas.html`: la app.
- `empaque/` y `.github/workflows/empaquetar.yml`: generan el APK y el .exe.

## Mis noticias

App tipo feed con noticias nacionales e internacionales, reels de ciencia, cultura y actualidad, lecturas semanales (libros e historia) y guardados sin internet. En Ajustes se cambian el tema, el color, la transparencia, el fondo y el tipo de letra.

- `noticias/index.html`: la app.
- `noticias/fuentes.json`: medios y canales de YouTube (todos gratuitos, sin claves).
- `noticias/libros.json`: abrebocas de libros y resúmenes de historia; la app los descarga sola.
- `noticias/fonts/`: tipos de letra libres (licencia OFL) para usar sin internet.
- `scripts/noticias.py` y `.github/workflows/noticias.yml`: cada 3 horas reúnen las noticias en la rama `datos-noticias`, que se reescribe y guarda solo la última semana.
- `noticias-empaque/` y `.github/workflows/empaquetar-noticias.yml`: generan el APK y el .exe.

## Cardumen

App de acuicultura (versión 2.0): 82 calculadoras y simuladores (agua, sanidad, infraestructura, fisiología, producción, nutrición y alimento vivo), atlas 3D de 18 organismos con nombres anatómicos, 62 fichas de enfermedades con orientación por signos, legislación de 15 jurisdicciones con filtros, comparación e idiomas, registro de lotes e informes imprimibles. Funciona sin internet y guarda todo en el dispositivo.

- `cardumen/index.html`: la app. Se abre directamente o instalada.
- `cardumen/js/`: cálculos, textos, normas, modelos 3D y pantallas.
- `cardumen/lib/`: three.js (licencia MIT) y la letra Outfit (licencia OFL).
- `cardumen-empaque/` y `.github/workflows/empaquetar-cardumen.yml`: generan el APK y el .exe.
