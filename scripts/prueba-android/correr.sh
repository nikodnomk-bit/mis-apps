#!/bin/bash
# Instala la APK, la abre, crea datos, la reabre y guarda el registro de errores.
set -x
P=co.misfinanzas.app; T=$RUNNER_TEMP
adb wait-for-device; adb install -r $T/app.apk
adb shell pm grant $P android.permission.POST_NOTIFICATIONS || true
adb logcat -c
viva(){ sleep "$1"; if adb shell pidof $P >/dev/null; then echo "VIVA tras $1 s"; else echo "SE CERRÓ (no hay proceso)"; fi; }
abrir(){ adb shell monkey -p $P -c android.intent.category.LAUNCHER 1 >/dev/null 2>&1; }
cdp(){ PID=$(adb shell pidof $P | tr -d '\r'); adb forward --remove-all; adb forward tcp:9222 localabstract:webview_devtools_remote_$PID && timeout 120 node scripts/prueba-android/cdp.mjs "$1" || echo "CDP falló"; }
echo "=== 1. Primera apertura"; abrir; viva 12; cdp crear; viva 8
echo "=== 2. Revisión de precios en segundo plano"; adb shell cmd jobscheduler run -f $P 4300; viva 15
echo "=== 3. Cerrar y volver a abrir (sesión abierta)"; adb shell am force-stop $P; abrir; viva 15; cdp ver; viva 5
adb shell dumpsys jobscheduler | grep -A3 "co.misfinanzas.app/.PreciosJob" | head -8
echo "=== 4. Otra vez"; adb shell am force-stop $P; abrir; viva 15
echo "=== 5. Forzar dos cierres y ver el modo seguro"; adb shell am crash $P; sleep 4; abrir; sleep 8; adb shell am crash $P; sleep 4; abrir; viva 12; cdp seguro; adb shell ls /sdcard/Download/
adb logcat -d > $T/logcat-completo.txt
adb logcat -d -b crash > $T/logcat-crash.txt
grep -E "FATAL|AndroidRuntime|Capacitor|chromium|Console|misfinanzas|Process: co" $T/logcat-completo.txt | tail -300 > $T/logcat-filtro.txt
echo "=== CRASH ==="; cat $T/logcat-crash.txt | head -80
echo "=== FILTRO ==="; grep -E "FATAL|AndroidRuntime|E Capacitor|Exception" $T/logcat-filtro.txt | head -60
exit 0
