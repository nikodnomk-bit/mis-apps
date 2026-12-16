package co.misnoticias.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Widget de pantalla de inicio de Mis noticias.
 * Pequeño (2x1 o 3x1): una noticia a la vez y una flecha para pasar a la siguiente.
 * Alto (2x2 o más): encabezado con la fecha y varias noticias; si sobra espacio, la lectura de la semana.
 * Usa lo que la app ya descargó y guardó en el celular: no se conecta a internet por su cuenta.
 */
public class MisNoticiasWidget extends AppWidgetProvider {

    static final String PREFS = "misnoticias_widget";
    static final String ACCION_SIG = "co.misnoticias.app.WIDGET_SIGUIENTE";

    private static final int[] FILAS = {R.id.wg_f0, R.id.wg_f1, R.id.wg_f2, R.id.wg_f3, R.id.wg_f4};
    private static final int[] METAS = {R.id.wg_m0, R.id.wg_m1, R.id.wg_m2, R.id.wg_m3, R.id.wg_m4};
    private static final int[] TITS = {R.id.wg_t0, R.id.wg_t1, R.id.wg_t2, R.id.wg_t3, R.id.wg_t4};
    private static final int[] LINEAS = {0, R.id.wg_l1, R.id.wg_l2, R.id.wg_l3, R.id.wg_l4};

    @Override
    public void onReceive(Context c, Intent i) {
        if (ACCION_SIG.equals(i.getAction())) {
            SharedPreferences p = prefs(c);
            p.edit().putInt("idx", p.getInt("idx", 0) + 1).commit();
            refrescar(c);
            return;
        }
        super.onReceive(c, i);
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        actualizar(c, m, ids);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle opciones) {
        actualizar(c, m, new int[] {id});
    }

    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static void guardar(Context c, String datos) {
        SharedPreferences.Editor e = prefs(c).edit();
        if (datos == null || datos.isEmpty()) e.remove("datos"); else e.putString("datos", datos);
        e.putInt("idx", 0).commit();
    }

    static JSONObject datos(Context c) {
        String s = prefs(c).getString("datos", "");
        try {
            return s.isEmpty() ? new JSONObject() : new JSONObject(s);
        } catch (JSONException e) {
            return new JSONObject();
        }
    }

    static void refrescar(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        int[] ids = m.getAppWidgetIds(new ComponentName(c, MisNoticiasWidget.class));
        if (ids != null && ids.length > 0) actualizar(c, m, ids);
    }

    private static int color(String hex, int defecto) {
        try {
            return hex == null || !hex.matches("#[0-9a-fA-F]{6}") ? defecto : Color.parseColor(hex);
        } catch (IllegalArgumentException e) {
            return defecto;
        }
    }

    static void actualizar(Context c, AppWidgetManager m, int[] ids) {
        JSONObject d = datos(c);
        JSONArray items = d.optJSONArray("items");
        if (items == null) items = new JSONArray();
        int n = items.length();

        // Colores: los mismos del tema, el color y la transparencia elegidos en Ajustes.
        String tema = d.optString("theme", "auto");
        boolean noche = "dark".equals(tema) || "black".equals(tema) || (!"light".equals(tema)
                && (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES);
        int fondo = "black".equals(tema) ? 0xFF0F1013 : noche ? 0xFF15171D : 0xFFFFFFFF;
        int tinta = noche ? 0xFFF3F4F6 : 0xFF121418;
        int suave = noche ? 0xFF8D94A5 : 0xFF646B7A;
        int linea = noche ? 0x1AFFFFFF : 0x14000000;
        int acento = color(d.optString("acc", ""), 0xFFFF5A3C);
        double a = d.optDouble("alpha", 0.92);
        if (Double.isNaN(a)) a = 0.92;
        int opacidad = (int) Math.round(255 * Math.max(0.3, Math.min(1.0, a)));

        Intent ia = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        PendingIntent abrir = ia == null ? null
                : PendingIntent.getActivity(c, 1, ia, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);

        for (int id : ids) {
            Bundle op = m.getAppWidgetOptions(id);
            int alto = op == null ? 0 : op.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
            boolean corto = alto < 120;
            RemoteViews v = new RemoteViews(c.getPackageName(), corto ? R.layout.wg_corto : R.layout.wg_lista);
            v.setInt(R.id.wg_fondo, "setColorFilter", fondo);
            v.setInt(R.id.wg_fondo, "setImageAlpha", opacidad);

            if (corto) {
                v.setInt(R.id.wg_sig_fondo, "setColorFilter", acento);
                v.setTextColor(R.id.wg_tit, tinta);
                v.setTextColor(R.id.wg_meta, suave);
                if (n == 0) {
                    v.setTextViewText(R.id.wg_meta, d.optString("titulo", c.getString(R.string.wg_nombre)));
                    v.setViewVisibility(R.id.wg_sig, View.GONE);
                    if (abrir != null) v.setOnClickPendingIntent(R.id.wg_nota, abrir);
                } else {
                    int i = Math.floorMod(prefs(c).getInt("idx", 0), n);
                    JSONObject it = items.optJSONObject(i);
                    if (it == null) it = new JSONObject();
                    v.setTextViewText(R.id.wg_meta, meta(it, suave, (i + 1) + "/" + n));
                    v.setTextViewText(R.id.wg_tit, it.optString("t"));
                    v.setOnClickPendingIntent(R.id.wg_nota, ver(c, it.optString("u"), id * 10 + 2, abrir));
                    v.setViewVisibility(R.id.wg_sig, n > 1 ? View.VISIBLE : View.GONE);
                    Intent sig = new Intent(c, MisNoticiasWidget.class).setAction(ACCION_SIG);
                    v.setOnClickPendingIntent(R.id.wg_sig, PendingIntent.getBroadcast(c, 3, sig,
                            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
                }
            } else {
                v.setTextColor(R.id.wg_marca, acento);
                v.setTextViewText(R.id.wg_marca, d.optString("titulo", c.getString(R.string.wg_nombre)));
                v.setTextColor(R.id.wg_fecha, suave);
                v.setTextViewText(R.id.wg_fecha, d.optString("fecha", ""));
                if (abrir != null) v.setOnClickPendingIntent(R.id.wg_cab, abrir);
                v.setViewVisibility(R.id.wg_vacio, n == 0 ? View.VISIBLE : View.GONE);
                v.setTextColor(R.id.wg_vacio, suave);
                int caben = Math.max(1, Math.min(5, (alto - 46) / 54));
                for (int k = 0; k < 5; k++) {
                    boolean ver = k < caben && k < n;
                    v.setViewVisibility(FILAS[k], ver ? View.VISIBLE : View.GONE);
                    if (k > 0) {
                        v.setViewVisibility(LINEAS[k], ver ? View.VISIBLE : View.GONE);
                        v.setInt(LINEAS[k], "setBackgroundColor", linea);
                    }
                    if (!ver) continue;
                    JSONObject it = items.optJSONObject(k);
                    if (it == null) it = new JSONObject();
                    v.setTextViewText(METAS[k], meta(it, suave, null));
                    v.setTextColor(METAS[k], suave);
                    v.setTextViewText(TITS[k], it.optString("t"));
                    v.setTextColor(TITS[k], tinta);
                    v.setOnClickPendingIntent(FILAS[k], ver(c, it.optString("u"), id * 10 + 4 + k, abrir));
                }
                String lect = d.optString("lect", "");
                boolean sobra = alto - 46 - Math.min(caben, Math.max(n, 1)) * 54 >= 28;
                v.setViewVisibility(R.id.wg_lect, !lect.isEmpty() && sobra && n > 0 ? View.VISIBLE : View.GONE);
                v.setTextViewText(R.id.wg_lect, lect);
                v.setTextColor(R.id.wg_lect, suave);
                if (abrir != null) v.setOnClickPendingIntent(R.id.wg_lect, abrir);
            }
            m.updateAppWidget(id, v);
        }
    }

    /** "● Colombia · El Tiempo · 10:30", con el punto del color del tema. */
    private static CharSequence meta(JSONObject it, int suave, String extra) {
        SpannableStringBuilder s = new SpannableStringBuilder();
        s.append("● ");
        s.setSpan(new ForegroundColorSpan(color(it.optString("c"), suave)), 0, 1, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        String txt = it.optString("tn");
        String f = it.optString("f");
        String h = it.optString("h");
        if (!f.isEmpty()) txt += (txt.isEmpty() ? "" : " · ") + f;
        if (!h.isEmpty()) txt += " · " + h;
        if (extra != null) txt += "  " + extra;
        s.append(txt);
        return s;
    }

    /** Tocar una noticia la abre en su página; si el enlace no es seguro, abre la app. */
    private static PendingIntent ver(Context c, String url, int codigo, PendingIntent abrir) {
        if (url == null || !url.startsWith("https://")) return abrir;
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, codigo, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
