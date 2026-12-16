package co.misnoticias.app;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Puente entre la app (index.html) y el widget: la app le pasa las noticias más relevantes del día. */
@CapacitorPlugin(name = "MisNoticiasWidget")
public class WidgetPlugin extends Plugin {

    @PluginMethod
    public void sync(PluginCall call) {
        MisNoticiasWidget.guardar(getContext(), call.getString("datos", ""));
        MisNoticiasWidget.refrescar(getContext());
        call.resolve();
    }
}
