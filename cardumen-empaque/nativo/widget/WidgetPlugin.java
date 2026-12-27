package co.cardumen.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Puente entre Aquapp (la app web) y Android:
 *  - sync: lo que muestra el widget (última sección, lote, recomendación).
 *  - avisos: los recordatorios que el usuario dejó encendidos en Ajustes.
 *  - ruta: la sección que pidió abrir el widget o una notificación.
 *  - estado / permiso / probar: permiso de notificaciones y una notificación de prueba.
 *  - fijar: pide al lanzador que ponga el widget en la pantalla de inicio.
 * Todo va envuelto en try/catch: un fallo de Android nunca debe cerrar la app.
 */
@CapacitorPlugin(name = "AquappWidget")
public class WidgetPlugin extends Plugin {

    static final String EXTRA = "aquapp_ruta";
    static final String PREFS = "aquapp_ruta";

    /** Guarda la ruta que trae el intento (widget o notificación) para que la app la lea al abrir. */
    static void guardarRuta(Context c, Intent i) {
        try {
            if (i == null) return;
            String r = i.getStringExtra(EXTRA);
            if (r == null || r.isEmpty()) return;
            c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString("ruta", r).commit();
            i.removeExtra(EXTRA);
        } catch (Exception ignored) {
        }
    }

    @PluginMethod
    public void sync(PluginCall call) {
        try {
            AquappWidget.guardar(getContext(), call.getString("datos", ""));
            AquappWidget.refrescar(getContext());
        } catch (Exception ignored) {
        }
        call.resolve();
    }

    @PluginMethod
    public void avisos(PluginCall call) {
        try {
            Avisos.guardar(getContext(), call.getString("datos", ""));
            Avisos.programar(getContext());
        } catch (Exception ignored) {
        }
        call.resolve(estadoObj());
    }

    @PluginMethod
    public void ruta(PluginCall call) {
        JSObject o = new JSObject();
        try {
            SharedPreferences p = getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            o.put("ruta", p.getString("ruta", ""));
            p.edit().remove("ruta").commit();
        } catch (Exception e) {
            o.put("ruta", "");
        }
        call.resolve(o);
    }

    @PluginMethod
    public void estado(PluginCall call) {
        call.resolve(estadoObj());
    }

    @PluginMethod
    public void permiso(PluginCall call) {
        try {
            if (Build.VERSION.SDK_INT >= 33 && !Avisos.permitidas(getContext()) && getActivity() != null) {
                getActivity().requestPermissions(new String[] {"android.permission.POST_NOTIFICATIONS"}, 7714);
            }
        } catch (Exception ignored) {
        }
        call.resolve(estadoObj());
    }

    @PluginMethod
    public void probar(PluginCall call) {
        try {
            Avisos.notificar(getContext(), Avisos.CANAL, 99002, call.getString("titulo", "Aquapp"), call.getString("texto", ""), call.getString("ruta", ""));
        } catch (Exception ignored) {
        }
        call.resolve(estadoObj());
    }

    /** Pide al lanzador que ponga el widget en la pantalla de inicio (Android 8 o más, si el lanzador lo admite). */
    @PluginMethod
    public void fijar(PluginCall call) {
        JSObject o = new JSObject();
        boolean ok = false;
        try {
            if (Build.VERSION.SDK_INT >= 26) {
                AppWidgetManager m = AppWidgetManager.getInstance(getContext());
                if (m.isRequestPinAppWidgetSupported()) ok = m.requestPinAppWidget(new ComponentName(getContext(), AquappWidget.class), null, null);
            }
        } catch (Exception ignored) {
        }
        o.put("ok", ok);
        call.resolve(o);
    }

    private static boolean fijable(Context c) {
        try {
            return Build.VERSION.SDK_INT >= 26 && AppWidgetManager.getInstance(c).isRequestPinAppWidgetSupported();
        } catch (Exception e) {
            return false;
        }
    }

    private static int puestos(Context c) {
        try {
            int[] ids = AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, AquappWidget.class));
            return ids == null ? 0 : ids.length;
        } catch (Exception e) {
            return 0;
        }
    }

    private JSObject estadoObj() {
        JSObject o = new JSObject();
        boolean ok = false;
        try {
            ok = Avisos.permitidas(getContext());
        } catch (Exception ignored) {
        }
        o.put("permitidas", ok);
        o.put("pedir", Build.VERSION.SDK_INT >= 33);
        o.put("fijable", fijable(getContext()));
        o.put("puestos", puestos(getContext()));
        return o;
    }
}
