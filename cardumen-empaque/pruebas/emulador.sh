#!/bin/bash
# Prueba en emulador: instala la APK anterior, crea un perfil, instala encima la nueva y comprueba que el perfil sigue.
# Después crea un lote con un registro, pone el widget en la pantalla de inicio y dispara una notificación de prueba y un aviso programado.
set -u
PKG=co.cardumen.app
mkdir -p capturas
ui() { adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb shell cat /sdcard/ui.xml; }
foto() { adb exec-out screencap -p > "capturas/$1.png"; }
centro() { # centro del primer nodo que cumple el patrón
  python3 -c "
import re,sys
x=sys.stdin.read(); pat=sys.argv[1]
for m in re.finditer(r'<node [^>]*>', x):
  n=m.group(0)
  if re.search(pat, n):
    b=re.search(r'bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"', n)
    if b:
      a=list(map(int,b.groups()))
      if a[2]-a[0]<2 or a[3]-a[1]<2 or a[1]<40 or (a[1]+a[3])//2>int(sys.argv[2] if len(sys.argv)>2 else 99999): continue
      print((a[0]+a[2])//2, (a[1]+a[3])//2); break
" "$1" "${LIM:-99999}"; }
abrir() { ACT=$(adb shell cmd package resolve-activity --brief $PKG | tail -1 | tr -d "\r"); echo "abriendo $ACT"; adb shell am start -W -n "$ACT" >/dev/null 2>&1; sleep 25; }
echo "== Instalando la versión anterior"; adb install viejo/*.apk || { echo "FALLO al instalar la anterior"; exit 1; }
adb shell dumpsys package $PKG | grep -E "versionCode|versionName" | head -2
abrir; foto 1-anterior-inicio
X=$(ui); echo "$X" | grep -o 'text="[^"]*"' | head -40
for k in 1 2 3 4 5 6; do X=$(ui); P=$(echo "$X" | centro 'text="Nombre"'); [ -n "$P" ] && break; sleep 5; done; echo "campo (rótulo Nombre): $P"
if [ -n "$P" ]; then adb shell input tap $P; sleep 2; adb shell input text "Prueba"; sleep 1; X2=$(ui); echo "$X2" | grep -o 'text="Prueba"' | head -1; sleep 1; adb shell input keyevent 66; sleep 4; X=$(ui); if echo "$X" | grep -q 'text="Crea tu perfil"'; then adb shell input keyevent 4; sleep 2; X=$(ui); B=$(echo "$X" | centro 'text="Crear y entrar"'); echo "botón tras cerrar teclado: $B"; [ -n "$B" ] && adb shell input tap $B; fi; fi
sleep 6; X=$(ui); if echo "$X" | grep -q 'text="Crea tu perfil"'; then B=$(echo "$X" | centro 'text="Crear y entrar"'); echo "botón: $B"; adb shell input keyevent 4; sleep 1; X=$(ui); B=$(echo "$X" | centro 'text="Crear y entrar"'); [ -n "$B" ] && adb shell input tap $B; sleep 6; fi; foto 2-anterior-con-perfil
X=$(ui); echo "$X" | grep -o 'text="[^"]*"' | head -30
if echo "$X" | grep -q 'text="Crea tu perfil"'; then echo "FALLO: no se pudo crear el perfil en la anterior"; exit 1; elif echo "$X" | grep -q "Prueba"; then echo "PERFIL CREADO EN LA ANTERIOR"; else echo "AVISO: no se vio el nombre del perfil en la anterior"; fi
adb shell am force-stop $PKG; sleep 2
echo "== Instalando encima la versión nueva"; adb install -r nuevo/*.apk && echo "INSTALÓ ENCIMA SIN DESINSTALAR" || { echo "FALLO: no instala encima"; exit 1; }
adb shell dumpsys package $PKG | grep -E "versionCode|versionName" | head -2
abrir; sleep 5; foto 3-nueva-al-abrir
for k in 1 2 3 4; do X=$(ui); echo "$X" | grep -q 'Prueba\|Crea tu perfil' && break; sleep 5; done; echo "$X" | grep -o 'text="[^"]*"' | head -40
if echo "$X" | grep -q 'text="Crea tu perfil"'; then echo "RESULTADO: LA APP PIDE CREAR PERFIL: SE PERDIERON LOS DATOS"; elif echo "$X" | grep -q "Prueba"; then echo "RESULTADO: EL PERFIL Y LA SESIÓN SIGUEN DESPUÉS DE ACTUALIZAR"; else echo "RESULTADO: NO SE VIO EL PERFIL TRAS ACTUALIZAR"; fi

# ---------- Widget y notificaciones ----------
ACT=$(adb shell cmd package resolve-activity --brief $PKG | tail -1 | tr -d "\r")
read SW SH < <(adb shell wm size | tail -1 | sed 's/.*: //; s/x/ /' | tr -d "\r"); echo "pantalla $SW x $SH"
casa() { adb shell input keyevent 3; sleep 2; }
ve() { casa; echo "-- abrir en $1"; adb shell am start -W -n "$ACT" --es aquapp_ruta "$1" >/dev/null 2>&1; sleep 7; }
teclado() { adb shell dumpsys input_method | grep -q "mInputShown=true" && { adb shell input keyevent 4; sleep 1; }; true; }
toca() { for k in $(seq 1 ${VECES:-30}); do X=$(ui); P=$(echo "$X" | LIM=$((SH*86/100)) centro "$1"); if [ -n "$P" ]; then echo "toco $1 en $P"; adb shell input tap $P; return 0; fi; adb shell input swipe $((SW/2)) $((SH*50/100)) $((SW/2)) $((SH*22/100)) 400; sleep 2; done; echo "NO ENCONTRÉ $1"; return 1; }
escribe() { toca "$1" && sleep 1 && adb shell input text "$2" && sleep 1; }
echo "== Crear un lote con un registro de oxígeno bajo"
ve datos; foto 4-mis-datos
toca 'text="Nuevo lote"'; sleep 3; escribe 'text="Nombre"' 'Estanque%s3'; adb shell input keyevent 66; sleep 5; foto 5-lote
toca 'text="Registrar día"'; sleep 3
escribe 'text="Temperatura"' 28; teclado; escribe 'text="Oxígeno"' 2.5; teclado; foto 5b-registro-lleno
adb shell input keyevent 66; sleep 4; X=$(ui)
if echo "$X" | grep -q 'text="Fecha"'; then echo "la hoja sigue abierta: busco Guardar"; toca 'text="Guardar'; sleep 5; else echo "registro enviado con Enter"; fi
foto 6-lote-con-registro; ui | grep -o 'text="[^"]*"' | head -30
echo "== Visitar una herramienta para que el widget la muestre como última sección"
ve c/racion; foto 7-racion
echo "== Poner el widget desde Ajustes"
ve ajustes; toca 'text="Poner el widget en la pantalla de inicio"'; sleep 4; foto 8-pedir-widget
X=$(ui); echo "$X" | grep -o 'text="[^"]*"' | head -20
sin() { for k in 1 2 3 4 5; do X=$(ui); P=$(echo "$X" | centro "$1"); [ -n "$P" ] && { echo "toco $1 en $P"; adb shell input tap $P; return 0; }; sleep 2; done; echo "NO ENCONTRÉ $1"; return 1; }
sin '(?i)text="(add|añadir|agregar)[^"]*"' || true; sleep 4
casa; sleep 4; foto 9-widget-en-inicio
adb shell dumpsys appwidget | grep -A4 "co.cardumen.app" | head -20
adb logcat -d | grep -iE "RemoteViews|AppWidget|InflateException|cardumen" | grep -iE "error|exception|fail|can't|class" | tail -15
X=$(ui); echo "$X" | grep -o 'text="[^"]*"' | head -40
adb shell uiautomator dump /sdcard/u2.xml >/dev/null 2>&1; adb pull /sdcard/u2.xml capturas/inicio.xml >/dev/null 2>&1
if echo "$X" | grep -q 'Seguir donde ibas'; then echo "RESULTADO: WIDGET PUESTO Y CON DATOS"; else echo "AVISO: no se vio el texto del widget"; fi
echo "== Tocar la sección del widget"
P=$(echo "$X" | centro 'text="Ración diaria"'); if [ -n "$P" ]; then adb shell input tap $P; sleep 7; foto 10-desde-widget; ui | grep -o 'text="[^"]*"' | head -8; fi
echo "== Notificación de prueba desde Ajustes"
ve ajustes; toca 'text="Enviar una de prueba"'; sleep 3; foto 11-permiso
sin '(?i)text="(allow|permitir)"' || true; sleep 5
adb shell cmd statusbar expand-notifications; sleep 3; foto 12-notificacion-prueba; adb shell cmd statusbar collapse; sleep 1
adb shell dumpsys notification --noredact | grep -A12 "pkg=co.cardumen.app" | grep -E "android.title|android.text|channel" | head -12
echo "== Aviso programado: adelantar el reloj hasta la alarma que dejó la app"
adb shell dumpsys alarm > /tmp/alarmas.txt
grep -A2 "walarm\*:co.cardumen.app.AVISO" /tmp/alarmas.txt | head -4
TZ0=$(adb shell getprop persist.sys.timezone | tr -d "\r"); echo "zona del emulador: $TZ0"
DEST=$(TZ=${TZ0:-UTC} python3 -c "
import re,time,datetime as d
x=open('/tmp/alarmas.txt').read()
m=re.search(r'walarm\*:co\.cardumen\.app\.AVISO\s+type=\S+ origWhen=(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)', x)
if m: t=d.datetime.strptime(m.group(1),'%Y-%m-%d %H:%M:%S')+d.timedelta(minutes=3)
else:
  n=d.datetime.now(); t=n.replace(hour=18,minute=3,second=0,microsecond=0)
  if t<=n: t=t+d.timedelta(days=1)
print(int(time.mktime(t.timetuple())*1000))")
echo "adelanto el reloj a $(TZ=${TZ0:-UTC} date -d @$((DEST/1000)))"; adb shell cmd alarm set-time $DEST; sleep 30
adb shell dumpsys notification --noredact | grep -E "pkg=co.cardumen.app" | grep -o "id=[0-9]*" | sort -u
if ! adb shell dumpsys notification --noredact | grep -qE "pkg=co.cardumen.app user=UserHandle\{0\} id=91"; then echo "sin aviso tras cambiar la hora: lo fuerzo con root"; adb root; sleep 4; adb shell am broadcast -n $PKG/.AvisoReceiver -a co.cardumen.app.AVISO; sleep 8; fi
adb shell cmd statusbar expand-notifications; sleep 3; foto 13-aviso-programado
adb shell dumpsys notification --noredact | grep -A20 -E "pkg=co.cardumen.app user=UserHandle\{0\} id=91" | grep -E "android.title=|android.text=|android.bigText=" | head -6
adb shell dumpsys notification --noredact | grep -qE "pkg=co.cardumen.app user=UserHandle\{0\} id=91" && echo "RESULTADO: AVISO PROGRAMADO DISPARADO" || echo "AVISO: no se vio el aviso programado"
adb shell cmd statusbar collapse
