package co.cardumen.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Widget de pantalla de inicio de Aquapp. Empieza en 4x2 y se estira a 2x3, 2x4 o más.
 * Muestra lo que la app guardó la última vez que se usó: la sección donde quedaste con su dato principal,
 * los lotes en marcha (con › se pasa al siguiente), su última medición de agua y una recomendación basada en los rangos de la app. No se conecta a internet.
 * Si el perfil tiene contraseña o huella, solo muestra un aviso neutro (salvo que el usuario lo permita en Ajustes).
 */
public class AquappWidget extends AppWidgetProvider {

    static final String ACCION_SIG = "co.cardumen.app.WIDGET_SIGUIENTE";
    static final String PREFS = "aquapp_widget";
    private static final int[] KV = {R.id.wg_k1v, R.id.wg_k2v, R.id.wg_k3v};
    private static final int[] KL = {R.id.wg_k1l, R.id.wg_k2l, R.id.wg_k3l};
    private static final int[] KC = {R.id.wg_k1, R.id.wg_k2, R.id.wg_k3};

    @Override
    public void onReceive(Context c, Intent i) {
        if (ACCION_SIG.equals(i.getAction())) {
            try {
                prefs(c).edit().putInt("lote", prefs(c).getInt("lote", 0) + 1).commit();
                refrescar(c);
            } catch (Exception ignored) {
            }
            return;
        }
        super.onReceive(c, i);
    }

    /** Días entre una fecha yyyy-MM-dd y hoy, o -1 si no se entiende. */
    private static int diasDesde(String f) {
        try {
            java.text.SimpleDateFormat x = new java.text.SimpleDateFormat("yyyy-MM-dd", java.util.Locale.US);
            x.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            java.util.Calendar h = java.util.Calendar.getInstance();
            String hoy = String.format(java.util.Locale.US, "%04d-%02d-%02d", h.get(java.util.Calendar.YEAR), h.get(java.util.Calendar.MONTH) + 1, h.get(java.util.Calendar.DAY_OF_MONTH));
            return (int) Math.round((x.parse(hoy).getTime() - x.parse(f).getTime()) / 86400000.0);
        } catch (Exception e) {
            return -1;
        }
    }

    private static String hace(JSONObject l, int d) {
        return d < 0 ? "" : d == 0 ? l.optString("hoy", "hoy") : d == 1 ? l.optString("ayer", "ayer") : l.optString("hace", "hace {0} días").replace("{0}", String.valueOf(d));
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        try {
            actualizar(c, m, ids);
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle opciones) {
        try {
            actualizar(c, m, new int[] {id});
        } catch (Exception ignored) {
        }
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static void guardar(Context c, String datos) {
        SharedPreferences.Editor e = prefs(c).edit();
        if (datos == null || datos.isEmpty()) e.remove("datos"); else e.putString("datos", datos);
        e.commit();
    }

    static JSONObject datos(Context c) {
        try {
            String s = prefs(c).getString("datos", "");
            return s.isEmpty() ? new JSONObject() : new JSONObject(s);
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    static void refrescar(Context c) {
        try {
            AppWidgetManager m = AppWidgetManager.getInstance(c);
            int[] ids = m.getAppWidgetIds(new ComponentName(c, AquappWidget.class));
            if (ids != null && ids.length > 0) actualizar(c, m, ids);
        } catch (Exception ignored) {
        }
    }

    private static int color(String hex, int defecto) {
        try {
            return hex == null || !hex.matches("#[0-9a-fA-F]{6}") ? defecto : Color.parseColor(hex);
        } catch (Exception e) {
            return defecto;
        }
    }

    /** Abre la app; si hay ruta, la app la lee al abrir y va directo a esa sección. */
    private static PendingIntent abrir(Context c, String ruta, int codigo) {
        Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (i == null) return null;
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        if (ruta != null && !ruta.isEmpty()) i.putExtra(WidgetPlugin.EXTRA, ruta);
        return PendingIntent.getActivity(c, codigo, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    static void actualizar(Context c, AppWidgetManager m, int[] ids) {
        JSONObject d = datos(c);
        JSONObject tema = d.optJSONObject("tema");
        if (tema == null) tema = new JSONObject();
        int fondo = color(tema.optString("bg"), 0xFF0B2E40);
        int tinta = color(tema.optString("ink"), 0xFFE8F1F4);
        int suave = color(tema.optString("mut"), 0xFF8FA3AC);
        int acento = color(tema.optString("acc"), 0xFF4FC3D9);
        double a = d.optDouble("alpha", 0.94);
        if (Double.isNaN(a)) a = 0.94;
        if (a < 0.6) suave = tinta; // casi sin fondo, el gris se pierde
        int opacidad = (int) Math.round(255 * Math.max(0.35, Math.min(1.0, a)));
        JSONObject l = d.optJSONObject("l");
        if (l == null) l = new JSONObject();
        boolean prot = d.optBoolean("prot", false), vacio = d.length() == 0;
        JSONObject ult = d.optJSONObject("ult"), lote = d.optJSONObject("lote"), rec = d.optJSONObject("rec"), btn = d.optJSONObject("btn");
        // Lote que se está viendo; con la flecha se pasa al siguiente.
        JSONArray ls = d.optJSONArray("lotes");
        int nl = ls == null ? 0 : ls.length(), vl = nl == 0 ? 0 : Math.floorMod(prefs(c).getInt("lote", 0), nl);
        String agua = "", cos = "";
        try {
            if (nl > 0) {
                JSONObject x = ls.getJSONObject(vl);
                int dc = diasDesde(x.optString("f"));
                lote = new JSONObject(x.toString()).put("t", x.optString("t") + (dc < 0 ? "" : " · " + l.optString("dia", "día {0}").replace("{0}", String.valueOf(dc))));
                rec = x.optJSONObject("rec");
                btn = new JSONObject().put("r", x.optString("btn"));
                cos = x.optString("cos");
                JSONObject w = x.optJSONObject("agua");
                if (w != null) agua = w.optString("t") + " (" + hace(l, diasDesde(w.optString("f"))) + ")";
            }
        } catch (org.json.JSONException ignored) {
        }

        for (int id : ids) {
            Bundle op = m.getAppWidgetOptions(id);
            int ancho = op == null ? 250 : op.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 250);
            int alto = op == null ? 110 : op.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 110);
            boolean horizontal = ancho >= 220 && alto < 200;
            RemoteViews v = new RemoteViews(c.getPackageName(), horizontal ? R.layout.wg_ancho : R.layout.wg_alto);
            v.setInt(R.id.wg_fondo, "setColorFilter", fondo);
            v.setInt(R.id.wg_fondo, "setImageAlpha", opacidad);
            v.setInt(R.id.wg_logo, "setColorFilter", acento);
            v.setTextColor(R.id.wg_marca, tinta);
            v.setTextColor(R.id.wg_fecha, suave);
            v.setTextViewText(R.id.wg_fecha, d.optString("fecha", ""));
            PendingIntent inicio = abrir(c, "", 7000 + id % 100);
            if (inicio != null) v.setOnClickPendingIntent(R.id.wg_cab, inicio);

            if (vacio || prot) {
                v.setViewVisibility(R.id.wg_prot, View.VISIBLE);
                v.setTextColor(R.id.wg_prot, tinta);
                v.setTextViewText(R.id.wg_prot, vacio ? c.getString(R.string.wg_vacio) : l.optString("protegido", c.getString(R.string.wg_protegido)));
                if (inicio != null) v.setOnClickPendingIntent(R.id.wg_prot, inicio);
                for (int x : new int[] {R.id.wg_cont, R.id.wg_lote, R.id.wg_rec, R.id.wg_btn, R.id.wg_sep}) v.setViewVisibility(x, View.GONE);
                m.updateAppWidget(id, v);
                continue;
            }

            // Sección donde quedaste
            if (ult != null && !ult.optString("t").isEmpty()) {
                v.setViewVisibility(R.id.wg_cont, View.VISIBLE);
                v.setTextViewText(R.id.wg_cont_l, l.optString("seguir", c.getString(R.string.wg_seguir)));
                v.setTextColor(R.id.wg_cont_l, suave);
                v.setTextViewText(R.id.wg_cont_t, ult.optString("t"));
                v.setTextColor(R.id.wg_cont_t, tinta);
                String s = ult.optString("s");
                v.setViewVisibility(R.id.wg_cont_s, s.isEmpty() ? View.GONE : View.VISIBLE);
                v.setTextViewText(R.id.wg_cont_s, s);
                v.setTextColor(R.id.wg_cont_s, suave);
                PendingIntent pi = abrir(c, ult.optString("r"), 7100 + id % 100);
                if (pi != null) v.setOnClickPendingIntent(R.id.wg_cont, pi);
            } else {
                v.setViewVisibility(R.id.wg_cont, View.GONE);
            }

            // Lote en marcha
            boolean hayLote = lote != null && !lote.optString("t").isEmpty() && (horizontal || alto >= 180);
            v.setViewVisibility(R.id.wg_lote, hayLote ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.wg_sep, hayLote && ult != null ? View.VISIBLE : View.GONE);
            if (hayLote) {
                v.setTextViewText(R.id.wg_lote_t, lote.optString("t"));
                v.setTextColor(R.id.wg_lote_t, suave);
                v.setViewVisibility(R.id.wg_sig, nl > 1 ? View.VISIBLE : View.GONE);
                if (nl > 1) {
                    v.setTextViewText(R.id.wg_sig, (vl + 1) + "/" + nl + "  ›");
                    v.setTextColor(R.id.wg_sig, acento);
                    v.setOnClickPendingIntent(R.id.wg_sig, PendingIntent.getBroadcast(c, 7500, new Intent(c, AquappWidget.class).setAction(ACCION_SIG),
                            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
                }
                v.setViewVisibility(R.id.wg_agua, !agua.isEmpty() && alto >= (horizontal ? 130 : 230) ? View.VISIBLE : View.GONE);
                v.setTextViewText(R.id.wg_agua, agua);
                v.setTextColor(R.id.wg_agua, tinta);
                v.setViewVisibility(R.id.wg_cos, !cos.isEmpty() && alto >= (horizontal ? 175 : 300) ? View.VISIBLE : View.GONE);
                v.setTextViewText(R.id.wg_cos, cos);
                v.setTextColor(R.id.wg_cos, suave);
                JSONArray k = lote.optJSONArray("k");
                int caben = (horizontal ? ancho / 2 : ancho) >= 170 ? 3 : 2;
                for (int i = 0; i < 3; i++) {
                    JSONArray x = k == null ? null : k.optJSONArray(i);
                    boolean ver = x != null && i < caben;
                    v.setViewVisibility(KC[i], ver ? View.VISIBLE : View.GONE);
                    if (!ver) continue;
                    v.setTextViewText(KV[i], x.optString(0));
                    v.setTextColor(KV[i], tinta);
                    v.setTextViewText(KL[i], x.optString(1));
                    v.setTextColor(KL[i], suave);
                }
                PendingIntent pi = abrir(c, lote.optString("r"), 7200 + id % 100);
                if (pi != null) v.setOnClickPendingIntent(R.id.wg_lote, pi);
            }

            // Recomendación
            boolean hayRec = rec != null && !rec.optString("t").isEmpty();
            v.setViewVisibility(R.id.wg_rec, hayRec ? View.VISIBLE : View.GONE);
            if (hayRec) {
                String n = rec.optString("n", "info");
                int pc = "critical".equals(n) || "serious".equals(n) ? 0xFFE5484D : "warning".equals(n) ? 0xFFF2A93B : "good".equals(n) ? 0xFF3DD68C : acento;
                v.setInt(R.id.wg_rec_p, "setColorFilter", pc);
                v.setTextViewText(R.id.wg_rec_t, rec.optString("t"));
                v.setTextColor(R.id.wg_rec_t, tinta);
                v.setInt(R.id.wg_rec_t, "setMaxLines", alto >= 250 ? 4 : alto >= 160 ? 3 : 2);
                PendingIntent pi = abrir(c, rec.optString("r"), 7300 + id % 100);
                if (pi != null) v.setOnClickPendingIntent(R.id.wg_rec, pi);
            }

            // Botón para registrar el día (solo si cabe)
            boolean hayBtn = btn != null && !btn.optString("r").isEmpty() && alto >= (horizontal ? 150 : 260);
            v.setViewVisibility(R.id.wg_btn, hayBtn ? View.VISIBLE : View.GONE);
            if (hayBtn) {
                v.setTextViewText(R.id.wg_btn, l.optString("registrar", c.getString(R.string.wg_registrar)));
                PendingIntent pi = abrir(c, btn.optString("r"), 7400 + id % 100);
                if (pi != null) v.setOnClickPendingIntent(R.id.wg_btn, pi);
            }
            v.setViewVisibility(R.id.wg_prot, View.GONE);
            m.updateAppWidget(id, v);
        }
    }
}
