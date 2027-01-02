package co.misnoticias.app;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import android.os.Build;

/**
 * Puente entre la app (index.html) y Android:
 *  - sync: las noticias más relevantes del día para el widget.
 *  - hablar / callar: lee en voz alta lo esencial con la voz del teléfono.
 *  - avisos: resumen diario, recordatorios y alertas por palabras.
 *  - estado / permiso / probar: permiso de notificaciones y una notificación de prueba.
 */
@CapacitorPlugin(name = "MisNoticiasWidget")
public class WidgetPlugin extends Plugin {

    @PluginMethod
    public void sync(PluginCall call) {
        MisNoticiasWidget.guardar(getContext(), call.getString("datos", ""));
        MisNoticiasWidget.refrescar(getContext());
        PortadaJob.programar(getContext());
        call.resolve();
        // La foto de la noticia principal se baja aparte para no demorar la app.
        new Thread(() -> {
            try {
                PortadaJob.foto(getContext(), MisNoticiasWidget.datos(getContext()));
                MisNoticiasWidget.refrescar(getContext());
            } catch (Exception ignored) {
            }
        }).start();
    }

    @PluginMethod
    public void hablar(PluginCall call) {
        Voz.hablar(getContext(), call);
    }

    @PluginMethod
    public void callar(PluginCall call) {
        Voz.callar();
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        Voz.callar();
        super.handleOnDestroy();
    }

    @PluginMethod
    public void avisos(PluginCall call) {
        Avisos.guardar(getContext(), call.getString("datos", ""));
        Avisos.programar(getContext());
        call.resolve(estadoObj());
    }

    @PluginMethod
    public void estado(PluginCall call) {
        call.resolve(estadoObj());
    }

    @PluginMethod
    public void permiso(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 33 && !Avisos.permitidas(getContext()) && getActivity() != null) {
            getActivity().requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 7713);
        }
        call.resolve(estadoObj());
    }

    @PluginMethod
    public void probar(PluginCall call) {
        Avisos.notificar(getContext(), Avisos.CANAL, 99002, call.getString("titulo", "Nuntius"), call.getString("texto", ""), "");
        call.resolve(estadoObj());
    }

    @PluginMethod
    public void revisarAlertas(PluginCall call) {
        new Thread(() -> {
            try {
                AlertasJob.revisar(getContext());
            } catch (Exception ignored) {
            }
        }).start();
        call.resolve();
    }

    private JSObject estadoObj() {
        JSObject o = new JSObject();
        o.put("permitidas", Avisos.permitidas(getContext()));
        o.put("pedir", Build.VERSION.SDK_INT >= 33);
        return o;
    }
}
