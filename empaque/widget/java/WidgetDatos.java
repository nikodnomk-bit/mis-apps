package co.misfinanzas.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Datos que comparten la app y el widget (solo en este celular, en el almacenamiento privado de la app). */
final class WidgetDatos {

    static final String PREFS = "misfinanzas_widget";

    private WidgetDatos() {}

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    /** Monedas, categorías y si las cifras están ocultas. */
    static JSONObject config(Context c) {
        String s = prefs(c).getString("config", "");
        try {
            return s.isEmpty() ? new JSONObject() : new JSONObject(s);
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    /** Resumen de cifras ya formateadas, o null si no hay. */
    static JSONObject resumen(Context c) {
        String s = prefs(c).getString("resumen", "");
        try {
            return s.isEmpty() ? null : new JSONObject(s);
        } catch (JSONException e) {
            return null;
        }
    }

    static void guardar(Context c, String config, String resumen) {
        SharedPreferences.Editor e = prefs(c).edit();
        if (config == null || config.isEmpty()) e.remove("config"); else e.putString("config", config);
        if (resumen == null || resumen.isEmpty()) e.remove("resumen"); else e.putString("resumen", resumen);
        e.commit();
    }

    /** Anotaciones hechas desde el widget que la app aún no ha guardado en los datos cifrados. */
    static synchronized JSONArray pendientes(Context c) {
        String s = prefs(c).getString("pendientes", "[]");
        try {
            return new JSONArray(s);
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    static synchronized void agregar(Context c, JSONObject o) {
        JSONArray a = pendientes(c);
        a.put(o);
        prefs(c).edit().putString("pendientes", a.toString()).commit();
    }

    static synchronized void borrar(Context c, Set<Long> ids) {
        JSONArray a = pendientes(c), b = new JSONArray();
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o != null && !ids.contains(o.optLong("id"))) b.put(o);
        }
        prefs(c).edit().putString("pendientes", b.toString()).commit();
    }

    /** Identificador único, en milisegundos como los de la app. */
    static synchronized long nuevoId(Context c) {
        long ultimo = prefs(c).getLong("ultimoId", 0);
        long id = Math.max(System.currentTimeMillis(), ultimo + 1);
        prefs(c).edit().putLong("ultimoId", id).commit();
        return id;
    }

    static void refrescar(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, MisFinanzasWidget.class));
        if (ids != null && ids.length > 0) MisFinanzasWidget.actualizar(c, m, ids);
    }
}
