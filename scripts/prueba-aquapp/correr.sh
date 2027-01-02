#!/bin/bash
P=co.cardumen.app; T=$RUNNER_TEMP; mkdir -p capturas
adb wait-for-device; adb shell settings put global hide_error_dialogs 1; sleep 15; adb install -r $T/app.apk
adb shell dumpsys package $P | grep -E "versionCode|versionName" | head -2
adb shell pm grant $P android.permission.POST_NOTIFICATIONS || true
adb logcat -c
foto(){ adb exec-out screencap -p > "capturas/$1.png"; }
abrir(){ for k in 1 2 3 4 5 6; do adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep "${1:-3}"; adb shell dumpsys activity activities | grep -E "topResumedActivity|ResumedActivity" | grep -q $P && return; sleep 4; done; echo "no abrió"; }
js(){ PID=$(adb shell pidof $P | tr -d '\r'); adb forward --remove-all; adb forward tcp:9222 localabstract:webview_devtools_remote_$PID >/dev/null && timeout 90 node scripts/prueba-aquapp/cdp.mjs "$1" || echo "CDP falló"; }
ui(){ adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb shell cat /sdcard/ui.xml; }
toca(){ for k in 1 2 3 4 5 6; do XY=$(ui | python3 -c "
import re,sys
for m in re.finditer(r'<node [^>]*>', sys.stdin.read()):
  if re.search(sys.argv[1], m.group(0)):
    a=list(map(int,re.search(r'bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"',m.group(0)).groups())); print((a[0]+a[2])//2,(a[1]+a[3])//2); break" "$1"); [ -n "$XY" ] && { adb shell input tap $XY; echo "toqué $1"; return 0; }; sleep 2; done; echo "NO ENCONTRÉ $1"; return 1; }
abrir 12; js crear; sleep 2; foto 01-lote
js estimada; sleep 1; foto 02-estimada; js costos; sleep 1; foto 03-costos; js trat; sleep 1; foto 04-tratamientos; js regs; sleep 1; foto 05-registros
js form; sleep 1; foto 06-registrar; js cosecha; sleep 1; foto 07-cosechar; js informe; sleep 1; foto 08-informe; js datos; sleep 1; foto 09-datos; js tukey
js poner; sleep 3; toca '(?i)text="(add|add to home screen|add automatically|agregar|añadir)[^"]*"'; sleep 4
adb shell input keyevent 3; sleep 4; foto 10-widget; toca 'text="1/2  ›"'; sleep 2; foto 11-widget-siguiente
abrir 3; js w2; sleep 3; adb shell input keyevent 3; sleep 3; foto 12-widget-claro
ui | grep -o 'text="[^"]*"' | grep -v 'text=""' | head -30
adb logcat -d > $T/l.txt; echo "=== ERRORES ==="; grep -E "FATAL|AndroidRuntime|RemoteViews|InflateException" $T/l.txt | head -40; echo "viva: $(adb shell pidof $P)"
exit 0
