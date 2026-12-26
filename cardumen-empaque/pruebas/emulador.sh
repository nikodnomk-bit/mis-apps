#!/bin/bash
# Prueba en emulador: instala la APK anterior, crea un perfil, instala encima la nueva y comprueba que el perfil sigue.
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
    if b: a=list(map(int,b.groups())); print((a[0]+a[2])//2, (a[1]+a[3])//2); break
" "$1"; }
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
X=$(ui); echo "$X" | grep -o 'text="[^"]*"' | head -40
if echo "$X" | grep -q 'text="Crea tu perfil"'; then echo "RESULTADO: LA APP PIDE CREAR PERFIL: SE PERDIERON LOS DATOS"; elif echo "$X" | grep -q "Prueba"; then echo "RESULTADO: EL PERFIL Y LA SESIÓN SIGUEN DESPUÉS DE ACTUALIZAR"; else echo "RESULTADO: NO SE VIO EL PERFIL TRAS ACTUALIZAR"; fi
