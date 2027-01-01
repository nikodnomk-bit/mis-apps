// Solo para la prueba en el celular virtual (no va en la APK que se entrega).
const fs = require('fs'), [w, h] = process.argv[2].split('x');
const i = 'android/app/src/main/res/xml/wg_mis_finanzas_info.xml';
fs.writeFileSync(i, fs.readFileSync(i, 'utf8').replace(/targetCellWidth="\d+"/, `targetCellWidth="${w}"`).replace(/targetCellHeight="\d+"/, `targetCellHeight="${h}"`));
const p = 'android/app/src/main/java/co/misfinanzas/app/WidgetPlugin.java';
let s = fs.readFileSync(p, 'utf8');
s = s.replace('public class WidgetPlugin extends Plugin {', `public class WidgetPlugin extends Plugin {
    @PluginMethod
    public void ponerPrueba(PluginCall call) {
        android.appwidget.AppWidgetManager.getInstance(getContext()).requestPinAppWidget(
                new android.content.ComponentName(getContext(), MisFinanzasWidget.class), null, null);
        call.resolve();
    }
`);
fs.writeFileSync(p, s);
