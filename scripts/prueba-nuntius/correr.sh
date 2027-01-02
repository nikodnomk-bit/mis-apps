#!/bin/bash
P=co.misnoticias.app; T=$RUNNER_TEMP; mkdir -p capturas
adb wait-for-device; adb shell settings put global hide_error_dialogs 1; sleep 15; adb install -r $T/app.apk
adb shell dumpsys package $P | grep -E "versionCode|versionName" | head -2
adb shell pm grant $P android.permission.POST_NOTIFICATIONS || true
adb logcat -c
foto(){ adb exec-out screencap -p > "capturas/$1.png"; }
abrir(){ for k in 1 2 3 4 5 6; do adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; sleep "${1:-3}"; adb shell dumpsys activity activities | grep -E "topResumedActivity|ResumedActivity" | grep -q $P && return; sleep 4; done; echo "no abrió"; }
js(){ adb shell pidof $P >/dev/null || { echo 'estaba cerrada: la abro otra vez'; abrir 8; }; PID=$(adb shell pidof $P | tr -d '\r'); adb forward --remove-all; adb forward tcp:9222 localabstract:webview_devtools_remote_$PID >/dev/null && timeout 90 node scripts/prueba-nuntius/cdp.mjs "$1" || echo "CDP falló"; }
ui(){ adb shell uiautomator dump /sdcard/ui.xml >/dev/null 2>&1; adb shell cat /sdcard/ui.xml; }
toca(){ for k in 1 2 3 4 5 6; do XY=$(ui | python3 -c "
import re,sys
for m in re.finditer(r'<node [^>]*>', sys.stdin.read()):
  if re.search(sys.argv[1], m.group(0)):
    a=list(map(int,re.search(r'bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]\"',m.group(0)).groups())); print((a[0]+a[2])//2,(a[1]+a[3])//2); break" "$1"); [ -n "$XY" ] && { adb shell input tap $XY; echo "toqué $1"; return 0; }; sleep 2; done; echo "NO ENCONTRÉ $1"; return 1; }
abrir 10; js inicio; sleep 3; foto 01-inicio; echo "viva tras inicio: $(adb shell pidof $P)"; adb logcat -d -b all | grep -iE 'misnoticias|lowmem|am_kill|am_crash|am_proc_died|renderer|DEBUG   :|chromium.*(ERROR|FATAL|crash)|has died|Force finishing|OutOfMemory' | grep -v 'adbd\|PackageManager\|dex2oat' | tail -60 | cut -c1-260; adb shell cat /proc/meminfo | head -3
js esencial; sleep 1; foto 02-esencial; js nota; sleep 2; foto 03-nota; js verif; sleep 2; foto 04-verif; js ajustes; sleep 1; foto 05-ajustes
js voz
js poner; sleep 3; toca '(?i)text="(add|add to home screen|add automatically|agregar|añadir)[^"]*"'; sleep 4
w(){ abrir 2; js "$1"; sleep 5; adb shell input keyevent 3; sleep 3; foto "$2"; }
w w1 10-widget; w w2 11-widget-verif; w w3 12-widget-claro; w w4 13-widget-oscuro
# ¿se actualiza sin abrir la app?
adb shell am kill $P; adb shell cmd jobscheduler run -f $P 5301; sleep 8; foto 14-tras-trabajo
toca 'content-desc="(Actualizar|Refresh)"'; sleep 6; foto 15-tras-flecha
ui | grep -o 'text="[^"]*"' | grep -v 'text=""' | head -30
adb logcat -d > $T/l.txt; echo "=== ERRORES ==="; grep -E "FATAL|AndroidRuntime|RemoteViews|InflateException" $T/l.txt | head -40; echo "viva: $(adb shell pidof $P)"
exit 0
