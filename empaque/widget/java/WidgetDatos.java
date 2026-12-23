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

    /** Cifras que manda la app (cifradas en el celular), o null si no hay. */
    static JSONObject resumen(Context c) {
        String s = Cifra.descifrar(prefs(c).getString("resumen", ""));
        try {
            return s == null ? null : new JSONObject(s);
        } catch (JSONException e) {
            return null;
        }
    }

    static void guardar(Context c, String config, String resumen) {
        SharedPreferences.Editor e = prefs(c).edit();
        if (config == null || config.isEmpty()) e.remove("config"); else e.putString("config", config);
        String r = resumen == null || resumen.isEmpty() ? null : Cifra.cifrar(resumen);
        if (r == null) e.remove("resumen"); else e.putString("resumen", r);
        e.commit();
    }

    /** Anotaciones hechas desde el widget que la app aún no ha guardado en los datos cifrados. */
    static synchronized JSONArray pendientes(Context c) {
        String s = Cifra.descifrar(prefs(c).getString("pendientes", ""));
        try {
            return s == null ? new JSONArray() : new JSONArray(s);
        } catch (JSONException e) {
            return new JSONArray();
        }
    }

    static synchronized void agregar(Context c, JSONObject o) {
        JSONArray a = pendientes(c);
        a.put(o);
        escribirPendientes(c, a);
    }

    static synchronized void borrar(Context c, Set<Long> ids) {
        JSONArray a = pendientes(c), b = new JSONArray();
        for (int i = 0; i < a.length(); i++) {
            JSONObject o = a.optJSONObject(i);
            if (o != null && !ids.contains(o.optLong("id"))) b.put(o);
        }
        escribirPendientes(c, b);
    }

    private static void escribirPendientes(Context c, JSONArray a) {
        String s = Cifra.cifrar(a.toString());
        if (s == null) throw new IllegalStateException("No se pudo cifrar lo anotado");
        prefs(c).edit().putString("pendientes", s).commit();
    }

    /** Identificador único, en milisegundos como los de la app. */
    static synchronized long nuevoId(Context c) {
        long ultimo = prefs(c).getLong("ultimoId", 0);
        long id = Math.max(System.currentTimeMillis(), ultimo + 1);
        prefs(c).edit().putLong("ultimoId", id).commit();
        return id;
    }

    /** Día tocado en el calendario del widget. Vale solo el mismo día en que se tocó; después vuelve a hoy. */
    static int diaElegido(Context c) {
        String hoy = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(new java.util.Date());
        SharedPreferences p = prefs(c);
        if (!hoy.equals(p.getString("diaTocadoEl", ""))) return 0;
        String d = p.getString("diaElegido", "");
        if (d.length() != 10 || !d.startsWith(hoy.substring(0, 8))) return 0;
        try {
            return Integer.parseInt(d.substring(8, 10));
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    static void elegirDia(Context c, int dia) {
        java.util.Date ahora = new java.util.Date();
        String hoy = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US).format(ahora);
        prefs(c).edit()
                .putString("diaElegido", hoy.substring(0, 8) + String.format(java.util.Locale.US, "%02d", dia))
                .putString("diaTocadoEl", hoy)
                .commit();
    }

    static void refrescar(Context c) {
        try {
            refrescarYa(c);
        } catch (Throwable e) {
            Errores.nota(c, e);
        }
    }

    private static void refrescarYa(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, MisFinanzasWidget.class));
        if (ids != null && ids.length > 0) MisFinanzasWidget.actualizar(c, m, ids);
    }
}
