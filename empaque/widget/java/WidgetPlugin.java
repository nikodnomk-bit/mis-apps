package co.misfinanzas.app;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONException;

/** Puente entre finanzas.html y el widget. */
@CapacitorPlugin(name = "MisFinanzasWidget")
public class WidgetPlugin extends Plugin {

    @PluginMethod
    public void sync(PluginCall call) {
        WidgetDatos.guardar(getContext(), call.getString("config", ""), call.getString("resumen", ""));
        WidgetDatos.refrescar(getContext());
        JSObject r = new JSObject();
        r.put("pendientes", WidgetDatos.pendientes(getContext()).length());
        call.resolve(r);
    }

    @PluginMethod
    public void pendientes(PluginCall call) {
        JSObject r = new JSObject();
        try {
            r.put("items", new JSArray(WidgetDatos.pendientes(getContext()).toString()));
        } catch (JSONException e) {
            r.put("items", new JSArray());
        }
        call.resolve(r);
    }

    @PluginMethod
    public void borrar(PluginCall call) {
        JSArray a = call.getArray("ids", new JSArray());
        Set<Long> ids = new HashSet<>();
        for (int i = 0; i < a.length(); i++) ids.add(a.optLong(i));
        WidgetDatos.borrar(getContext(), ids);
        WidgetDatos.refrescar(getContext());
        call.resolve();
    }
}
