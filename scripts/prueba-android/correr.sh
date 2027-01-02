#!/bin/bash
# Abre la app, crea movimientos de varios meses, pone el widget y toma capturas con varios diseños.
P=co.misfinanzas.app; T=$RUNNER_TEMP; mkdir -p capturas
adb wait-for-device; adb shell settings put global hide_error_dialogs 1; sleep 20; adb shell settings put system font_scale "$1"; adb install -r $T/app.apk
adb shell dumpsys package $P | grep -E "versionCode|versionName" | head -2
adb shell pm grant $P android.permission.POST_NOTIFICATIONS || true
adb logcat -c
foto(){ adb exec-out screencap -p > "capturas/$1.png"; }
abrir(){ adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep "${1:-3}"; }
js(){ PID=$(adb shell pidof $P | tr -d '\r'); adb forward --remove-all; adb forward tcp:9222 localabstract:webview_devtools_remote_$PID >/dev/null && timeout 90 node scripts/prueba-android/cdp.mjs "$1" || echo "CDP falló"; }
ui(){ adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb shell cat /sdcard/ui.xml; }
toca(){ for k in 1 2 3 4 5 6; do XY=$(ui | python3 -c "
import re,sys
for m in re.finditer(r'<node [^>]*>', sys.stdin.read()):
  if re.search(sys.argv[1], m.group(0)):
    a=list(map(int,re.search(r'bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"',m.group(0)).groups())); print((a[0]+a[2])//2,(a[1]+a[3])//2); break" "$1"); [ -n "$XY" ] && { adb shell input tap $XY; echo "toqué $1"; return 0; }; sleep 2; done; echo "NO ENCONTRÉ $1"; return 1; }
abrir 12; js crear; sleep 2; foto 01-resumen
js general; sleep 1; foto 02-balance-general
js nuevo; sleep 1; foto 02b-presupuesto; js metas; sleep 1; foto 02c-metas; js registro; sleep 1; foto 02d-registro; js registro2; sleep 1; foto 02e-lista; js fijos; sleep 1; foto 02f-fijos; js plan; sleep 1; foto 02g-plan; js real; sleep 1; foto 02h-real
js ajustes; sleep 1; foto 03-ajustes; js ajustes2; sleep 1; foto 04-ajustes-forma; js ajustes3; sleep 1; foto 05-ajustes-widget; js ajustes4; sleep 1; foto 06-ajustes-widget2
js poner; sleep 3; foto 07-pedir; toca '(?i)text="(add|add to home screen|add automatically|agregar|añadir)[^"]*"'; sleep 4
w(){ abrir 2; js "$1"; sleep 2; adb shell input keyevent 3; sleep 3; foto "$2"; }
w w1 10-widget-normal
ui | grep -o 'text="[^"]*"' | grep -v 'text=""' | head -40
w w2 11-widget-rosa-redondo-iconos
w w3 12-widget-semana-oscuro
w w4 13-widget-sin-calendario-transparente
w w5 14-widget-grande-recto
w w6 15-widget-oculto
w w1 16-widget-otra-vez
adb shell dumpsys appwidget | grep -B2 -A12 "misfinanzas" | grep -iE "options|min|max|provider" | head -8
abrir 2; js disenos; sleep 1; foto 20-app-otro-diseno; js volver
js ver
adb logcat -d > $T/l.txt; echo "=== ERRORES ==="; grep -E "FATAL|AndroidRuntime|RemoteViews|InflateException|InflateError" $T/l.txt | head -40; echo "viva: $(adb shell pidof $P)"
exit 0
