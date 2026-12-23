package co.misfinanzas.app;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import android.os.Build;
import java.util.HashSet;
import java.util.Set;
import org.json.JSONException;

/** Puente entre finanzas.html y el widget. */
@CapacitorPlugin(name = "MisFinanzasWidget")
public class WidgetPlugin extends Plugin {

    @PluginMethod
    public void sync(PluginCall call) {
        try {
            WidgetDatos.guardar(getContext(), call.getString("config", ""), call.getString("resumen", ""));
            WidgetDatos.refrescar(getContext());
            JSObject r = new JSObject();
            r.put("pendientes", WidgetDatos.pendientes(getContext()).length());
            call.resolve(r);
        } catch (Throwable e) {
            Errores.nota(getContext(), e);
            call.reject("Error en sync: " + e);
        }
    }

    @PluginMethod
    public void pendientes(PluginCall call) {
        try {
            JSObject r = new JSObject();
            try {
                r.put("items", new JSArray(WidgetDatos.pendientes(getContext()).toString()));
            } catch (JSONException e) {
                r.put("items", new JSArray());
            }
            call.resolve(r);
        } catch (Throwable e) {
            Errores.nota(getContext(), e);
            call.reject("Error en pendientes: " + e);
        }
    }

    @PluginMethod
    public void borrar(PluginCall call) {
        try {
            JSArray a = call.getArray("ids", new JSArray());
            Set<Long> ids = new HashSet<>();
            for (int i = 0; i < a.length(); i++) ids.add(a.optLong(i));
            WidgetDatos.borrar(getContext(), ids);
            WidgetDatos.refrescar(getContext());
            call.resolve();
        } catch (Throwable e) {
            Errores.nota(getContext(), e);
            call.reject("Error en borrar: " + e);
        }
    }

    /** Recordatorios y alertas de precio para avisar con la app cerrada. */
    @PluginMethod
    public void avisos(PluginCall call) {
        try {
            Avisos.guardar(getContext(), call.getString("datos", ""));
            Avisos.programar(getContext());
            call.resolve();
        } catch (Throwable e) {
            Errores.nota(getContext(), e);
            call.reject("Error en avisos: " + e);
        }
    }

    @PluginMethod
    public void avisosDisparados(PluginCall call) {
        try {
            JSArray a = new JSArray();
            for (String s : Avisos.disparadas(getContext())) {
                try {
                    a.put(Long.parseLong(s));
                } catch (NumberFormatException ignored) {
                }
            }
            JSObject r = new JSObject();
            r.put("ids", a);
            call.resolve(r);
        } catch (Throwable e) {
            Errores.nota(getContext(), e);
            call.reject("Error en avisosDisparados: " + e);
        }
    }

    @PluginMethod
    public void notificar(PluginCall call) {
        try {
            Avisos.notificar(getContext(), (int) (System.currentTimeMillis() % 100000) + 300000,
                    call.getString("titulo", ""), call.getString("texto", ""));
            call.resolve();
        } catch (Throwable e) {
            Errores.nota(getContext(), e);
            call.reject("Error en notificar: " + e);
        }
    }

    /** Android 13 o más nuevo pide permiso para mostrar notificaciones. */
    @PluginMethod
    public void permisoNotificaciones(PluginCall call) {
        try {
            Avisos.canal(getContext());
            if (Build.VERSION.SDK_INT >= 33 && getActivity() != null
                    && getContext().checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                getActivity().requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 7712);
            }
            call.resolve();
        } catch (Throwable e) {
            Errores.nota(getContext(), e);
            call.reject("Error en permisoNotificaciones: " + e);
        }
    }

    /** Último error guardado y si hay que abrir en modo seguro. */
    @PluginMethod
    public void estadoErrores(PluginCall call) {
        JSObject r = new JSObject();
        r.put("texto", Errores.ultimo(getContext()));
        r.put("seguro", Errores.modoSeguro(getContext()));
        call.resolve(r);
    }

    @PluginMethod
    public void limpiarErrores(PluginCall call) {
        Errores.limpiar(getContext());
        call.resolve();
    }
}
