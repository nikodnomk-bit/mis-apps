package co.misnoticias.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Widget de pantalla de inicio de Nuntius.
 * Pequeño (2x1 o 3x1): una noticia a la vez y una flecha para pasar a la siguiente.
 * Alto (2x2 o más): encabezado con la fecha y varias noticias; si sobra espacio, la lectura de la semana.
 * PortadaJob lo mantiene al día cada hora, más o menos; la flecha circular lo actualiza al instante.
 */
public class MisNoticiasWidget extends AppWidgetProvider {

    static final String PREFS = "misnoticias_widget";
    static final String ACCION_ACT = "co.misnoticias.app.WIDGET_ACTUALIZAR";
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
        if (ACCION_ACT.equals(i.getAction())) {
            final PendingResult r = goAsync();
            final Context x = c.getApplicationContext();
            girando = true;
            refrescar(x);
            new Thread(() -> {
                try {
                    PortadaJob.bajar(x);
                } catch (Exception ignored) {
                }
                girando = false;
                refrescar(x);
                r.finish();
            }).start();
            return;
        }
        super.onReceive(c, i);
    }

    private static volatile boolean girando = false;

    @Override
    public void onEnabled(Context c) {
        PortadaJob.programar(c);
    }

    @Override
    public void onDisabled(Context c) {
        PortadaJob.programar(c);
    }

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        actualizar(c, m, ids);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle opciones) {
        actualizar(c, m, new int[] {id});
    }

    static SharedPreferences prefs(Context c) {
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
        ctx = c.getApplicationContext();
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
        float tx = (float) Math.max(0.8, Math.min(1.4, d.optDouble("tx", 1)));
        String fecha = fecha(d);
        PendingIntent act = PendingIntent.getBroadcast(c, 7, new Intent(c, MisNoticiasWidget.class).setAction(ACCION_ACT),
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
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
                    v.setTextViewText(R.id.wg_meta, meta(d, it, suave, acento, (i + 1) + "/" + n));
                    v.setTextViewText(R.id.wg_tit, it.optString("t"));
                    v.setTextViewTextSize(R.id.wg_tit, TypedValue.COMPLEX_UNIT_SP, 14 * tx);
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
                v.setTextViewText(R.id.wg_fecha, fecha);
                v.setOnClickPendingIntent(R.id.wg_act, act);
                v.setInt(R.id.wg_act, "setColorFilter", suave);
                v.setInt(R.id.wg_act, "setImageAlpha", girando ? 90 : 255);
                if (abrir != null) v.setOnClickPendingIntent(R.id.wg_cab, abrir);
                v.setViewVisibility(R.id.wg_vacio, n == 0 ? View.VISIBLE : View.GONE);
                v.setTextColor(R.id.wg_vacio, suave);
                // Cada noticia ocupa su línea de datos y hasta dos de titular; la foto, 104 dp.
                float esc = c.getResources().getConfiguration().fontScale;
                int fila = Math.round((15 + 36 * tx) * esc) + 16;
                Bitmap foto = alto >= 46 + 104 + fila ? foto(c) : null;
                int libre = alto - 52 - (foto == null ? 0 : 104);
                v.setViewVisibility(R.id.wg_foto, foto == null || n == 0 ? View.GONE : View.VISIBLE);
                if (foto != null && n > 0) {
                    v.setImageViewBitmap(R.id.wg_foto, foto);
                    JSONObject p0 = items.optJSONObject(0);
                    v.setOnClickPendingIntent(R.id.wg_foto, ver(c, p0 == null ? "" : p0.optString("u"), id * 10 + 4, abrir));
                }
                int caben = Math.max(1, Math.min(5, libre / fila));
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
                    v.setTextViewText(METAS[k], meta(d, it, suave, acento, null));
                    v.setTextColor(METAS[k], suave);
                    v.setTextViewText(TITS[k], it.optString("t"));
                    v.setTextColor(TITS[k], tinta);
                    v.setTextViewTextSize(TITS[k], TypedValue.COMPLEX_UNIT_SP, 14 * tx);
                    v.setOnClickPendingIntent(FILAS[k], ver(c, it.optString("u"), id * 10 + 4 + k, abrir));
                }
                String lect = d.optString("lect", "");
                boolean sobra = libre - Math.min(caben, Math.max(n, 1)) * fila >= 28;
                v.setViewVisibility(R.id.wg_lect, !lect.isEmpty() && sobra && n > 0 ? View.VISIBLE : View.GONE);
                v.setTextViewText(R.id.wg_lect, lect);
                v.setTextColor(R.id.wg_lect, suave);
                if (abrir != null) v.setOnClickPendingIntent(R.id.wg_lect, abrir);
            }
            m.updateAppWidget(id, v);
        }
    }

    private static String hora(Context c, String iso, boolean conDia) {
        try {
            java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss", java.util.Locale.US);
            f.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
            java.util.Date x = f.parse(iso.substring(0, 19));
            boolean hoy = android.text.format.DateUtils.isToday(x.getTime());
            String h = android.text.format.DateFormat.getTimeFormat(c).format(x);
            return hoy || !conDia ? h : new java.text.SimpleDateFormat("d/M ", java.util.Locale.US).format(x) + h;
        } catch (Exception e) {
            return "";
        }
    }

    /** "vie, 2 ene · 10:30": hoy y la hora de la última actualización. */
    private static String fecha(JSONObject d) {
        java.util.Locale l = new java.util.Locale(d.optString("lang", "es"));
        String h = d.optString("hora").isEmpty() ? "" : hora(ctx, d.optString("hora"), true);
        return new java.text.SimpleDateFormat("EEE d MMM", l).format(new java.util.Date()).replace(".", "") + (h.isEmpty() ? "" : " · " + h);
    }

    private static Context ctx;

    /** Foto guardada, recortada a 3:1 y con las esquinas redondeadas. */
    private static Bitmap foto(Context c) {
        try {
            java.io.File f = PortadaJob.archivoFoto(c);
            if (!f.exists()) return null;
            Bitmap b = android.graphics.BitmapFactory.decodeFile(f.getPath());
            if (b == null) return null;
            int w = 660, h = 210;
            Bitmap o = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888);
            float e = Math.max((float) w / b.getWidth(), (float) h / b.getHeight());
            android.graphics.Matrix m = new android.graphics.Matrix();
            m.setScale(e, e);
            m.postTranslate((w - b.getWidth() * e) / 2, (h - b.getHeight() * e) * 0.35f);
            android.graphics.BitmapShader s = new android.graphics.BitmapShader(b, android.graphics.Shader.TileMode.CLAMP, android.graphics.Shader.TileMode.CLAMP);
            s.setLocalMatrix(m);
            android.graphics.Paint p = new android.graphics.Paint(android.graphics.Paint.ANTI_ALIAS_FLAG | android.graphics.Paint.FILTER_BITMAP_FLAG);
            p.setShader(s);
            new android.graphics.Canvas(o).drawRoundRect(new android.graphics.RectF(0, 0, w, h), 26, 26, p);
            return o;
        } catch (Exception | OutOfMemoryError e) {
            return null;
        }
    }

    /** "● Colombia · El Tiempo · 10:30 · 6 medios", con el punto del color del tema. */
    private static CharSequence meta(JSONObject d, JSONObject it, int suave, int acento, String extra) {
        SpannableStringBuilder s = new SpannableStringBuilder();
        s.append("● ");
        JSONObject tt = d.optJSONObject("temas");
        JSONArray tm = tt == null ? null : tt.optJSONArray(it.optString("tema"));
        s.setSpan(new ForegroundColorSpan(color(tm == null ? it.optString("c") : tm.optString(1), suave)), 0, 1, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        String txt = tm == null ? it.optString("tn") : tm.optString(0);
        String f = it.optString("f");
        String h = it.has("d") ? hora(ctx, it.optString("d"), true) : it.optString("h");
        if (!f.isEmpty()) txt += (txt.isEmpty() ? "" : " · ") + f;
        if (!h.isEmpty()) txt += " · " + h;
        if (extra != null) txt += "  " + extra;
        s.append(txt);
        int m = it.optInt("n", 1);
        if (m > 1) {
            int ini = s.length();
            s.append(" · ").append(String.valueOf(m)).append(" ").append(d.optString("txMedios", "medios"));
            s.setSpan(new ForegroundColorSpan(acento), ini + 3, s.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        }
        return s;
    }

    /** Tocar una noticia la abre en su página; si el enlace no es seguro, abre la app. */
    private static PendingIntent ver(Context c, String url, int codigo, PendingIntent abrir) {
        if (url == null || !url.startsWith("https://")) return abrir;
        Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return PendingIntent.getActivity(c, codigo, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
