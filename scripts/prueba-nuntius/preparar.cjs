// Solo para la prueba en el celular virtual: datos de la rama de prueba, WebView depurable y botón para poner el widget.
const fs = require('fs');
const ed = (p, f) => fs.writeFileSync(p, f(fs.readFileSync(p, 'utf8')));
const J = 'android/app/src/main/java/co/misnoticias/app/';
ed('android/app/src/main/assets/public/index.html', s => s.replaceAll('/datos-v3/', '/datos-prueba/'));
ed(J + 'PortadaJob.java', s => s.replace('/datos-v3/', '/datos-prueba/'));
ed(J + 'WidgetPlugin.java', s => s.replace('public class WidgetPlugin extends Plugin {', `public class WidgetPlugin extends Plugin {
    @PluginMethod
    public void ponerPrueba(PluginCall call) {
        android.appwidget.AppWidgetManager.getInstance(getContext()).requestPinAppWidget(
                new android.content.ComponentName(getContext(), MisNoticiasWidget.class), null, null);
        call.resolve();
    }
`));
