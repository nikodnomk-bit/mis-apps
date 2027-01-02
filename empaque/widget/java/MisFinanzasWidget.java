package co.misfinanzas.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.os.Bundle;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
import android.text.style.TypefaceSpan;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget de pantalla de inicio: el mes como en el calendario de la app, el día de hoy y botones para anotar. */
public class MisFinanzasWidget extends AppWidgetProvider {

    static final String ACCION_DIA = "co.misfinanzas.app.WIDGET_DIA";
    static final String EXTRA_DIA = "dia";

    private static final int[] CELDAS = {R.id.wg_c0, R.id.wg_c1, R.id.wg_c2, R.id.wg_c3, R.id.wg_c4, R.id.wg_c5, R.id.wg_c6, R.id.wg_c7, R.id.wg_c8, R.id.wg_c9, R.id.wg_c10, R.id.wg_c11, R.id.wg_c12, R.id.wg_c13, R.id.wg_c14, R.id.wg_c15, R.id.wg_c16, R.id.wg_c17, R.id.wg_c18, R.id.wg_c19, R.id.wg_c20, R.id.wg_c21, R.id.wg_c22, R.id.wg_c23, R.id.wg_c24, R.id.wg_c25, R.id.wg_c26, R.id.wg_c27, R.id.wg_c28, R.id.wg_c29, R.id.wg_c30, R.id.wg_c31, R.id.wg_c32, R.id.wg_c33, R.id.wg_c34, R.id.wg_c35, R.id.wg_c36, R.id.wg_c37, R.id.wg_c38, R.id.wg_c39, R.id.wg_c40, R.id.wg_c41};
    private static final int[] LETRAS = {R.id.wg_h0, R.id.wg_h1, R.id.wg_h2, R.id.wg_h3, R.id.wg_h4, R.id.wg_h5, R.id.wg_h6};
    private static final int[] SEMANAS = {R.id.wg_f0, R.id.wg_f1, R.id.wg_f2, R.id.wg_f3, R.id.wg_f4, R.id.wg_f5};

    private static final int[] SEMANA = {R.id.wg_s0, R.id.wg_s1, R.id.wg_s2, R.id.wg_s3, R.id.wg_s4, R.id.wg_s5, R.id.wg_s6};
    private static final int[] SEMANA_L = {R.id.wg_sh0, R.id.wg_sh1, R.id.wg_sh2, R.id.wg_sh3, R.id.wg_sh4, R.id.wg_sh5, R.id.wg_sh6};
    /** Textos que cambian de tamaño en Ajustes, con su tamaño normal en sp. */
    private static final int[][] TAMANOS = {{R.id.wg_mes, 19}, {R.id.wg_marca, 11}, {R.id.wg_dia, 15}, {R.id.wg_dia_bal, 13}, {R.id.wg_t_hoy, 12},
            {R.id.wg_hoy_i, 12}, {R.id.wg_hoy_e, 12}, {R.id.wg_movs, 12}, {R.id.wg_movs3, 12}, {R.id.wg_precios, 11}, {R.id.wg_t_acum, 12},
            {R.id.wg_acum_i, 12}, {R.id.wg_acum_e, 12}, {R.id.wg_t_bal, 13}, {R.id.wg_balance, 13}, {R.id.wg_t_pre, 13}, {R.id.wg_pre, 13}, {R.id.wg_meta, 11}, {R.id.wg_t_gen, 12}, {R.id.wg_gen_i, 12},
            {R.id.wg_gen_e, 12}, {R.id.wg_t_gbal, 13}, {R.id.wg_gbal, 13}, {R.id.wg_extra, 11}, {R.id.wg_aviso, 13}, {R.id.wg_estado, 11}};

    /** Diseño elegido en Ajustes > Widget. Sin él (app aún sin abrir tras actualizar) se usa el de siempre. */
    private static final class Diseno {
        final String cal, botones, esquinas, fuenteTitulo, fuente;
        final int opacidad;
        final float letra;
        final java.util.Set<String> ocultas = new java.util.HashSet<>();

        Diseno(JSONObject w) {
            if (w == null) w = new JSONObject();
            cal = w.optString("cal", "mes");
            botones = w.optString("bt", "texto");
            esquinas = w.optString("rd", "suave");
            opacidad = Math.max(0, Math.min(100, w.optInt("op", 100)));
            switch (w.optString("tx", "normal")) {
                case "pequeno": letra = 0.9f; break;
                case "grande": letra = 1.14f; break;
                case "enorme": letra = 1.28f; break;
                default: letra = 1f;
            }
            switch (w.optString("fn", "clasica")) {
                case "moderna": fuenteTitulo = "sans-serif"; fuente = null; break;
                case "libro": fuenteTitulo = "serif"; fuente = "serif"; break;
                case "condensada": fuenteTitulo = fuente = "sans-serif-condensed"; break;
                case "mono": fuenteTitulo = fuente = "monospace"; break;
                default: fuenteTitulo = "serif"; fuente = null;
            }
            JSONArray o = w.optJSONArray("off");
            for (int i = 0; o != null && i < o.length(); i++) ocultas.add(o.optString(i));
        }

        boolean ve(String fila) {
            return !ocultas.contains(fila);
        }
    }

    private static CharSequence con(CharSequence t, String fuente) {
        if (fuente == null || t == null || t.length() == 0) return t;
        SpannableStringBuilder b = new SpannableStringBuilder(t);
        b.setSpan(new TypefaceSpan(fuente), 0, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        return b;
    }

    /** Ancho en dp de un texto a cierto tamaño en dp. */
    private static float ancho(CharSequence t, float tam, String fuente) {
        Paint q = new Paint(Paint.ANTI_ALIAS_FLAG);
        if (fuente != null) q.setTypeface(Typeface.create(fuente, Typeface.NORMAL));
        q.setTextSize(tam * 10);
        return q.measureText(t.toString()) / 10;
    }

    private static int si(boolean ver) {
        return ver ? View.VISIBLE : View.GONE;
    }

    /** Tocar un día del calendario lo muestra abajo, como en la app. */
    @Override
    public void onReceive(Context c, Intent i) {
        Errores.instalar(c);
        try {
            recibir(c, i);
        } catch (Throwable e) {
            Errores.nota(c, e);
        }
    }

    private void recibir(Context c, Intent i) {
        if (ACCION_DIA.equals(i.getAction())) {
            int d = i.getIntExtra(EXTRA_DIA, 0);
            if (d >= 1 && d <= 31) {
                WidgetDatos.elegirDia(c, d);
                WidgetDatos.refrescar(c);
            }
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

    static void actualizar(Context c, AppWidgetManager m, int[] ids) {
        try {
            dibujar(c, m, ids);
        } catch (Throwable e) {
            Errores.nota(c, e);
        }
    }

    private static void dibujar(Context c, AppWidgetManager m, int[] ids) {
        JSONObject cfg = WidgetDatos.config(c);
        Idioma.fijar(cfg.optString("lang", "es"));
        JSONArray pendientes = WidgetDatos.pendientes(c);
        Cuentas k = cfg.optBoolean("oculto", false) ? null
                : Cuentas.calcular(WidgetDatos.resumen(c), pendientes, WidgetDatos.diaElegido(c));
        boolean ver = k != null;
        int pend = pendientes.length();
        Paleta p = Paleta.deCfg(c, cfg);
        Diseno z = new Diseno(cfg.optJSONObject("w"));
        Calendar hoy = Calendar.getInstance();
        float densidad = Math.min(c.getResources().getDisplayMetrics().density, 2.75f);
        float sp = c.getResources().getConfiguration().fontScale * z.letra;

        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.wg_mis_finanzas);
            // En 3x3 (o más bajo) se compacta: sin las filas que menos se miran.
            Bundle op = m.getAppWidgetOptions(id);
            int alto = op == null ? 0 : op.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
            int anchoW = op == null ? 0 : op.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0);
            float util = (anchoW > 0 ? anchoW : 260) - 24; // sin los márgenes
            boolean mes = "mes".equals(z.cal), semana = "semana".equals(z.cal);
            // Sin el mes completo queda sitio para todas las filas aunque el widget sea bajo.
            boolean compacto = alto == 0 || alto < (mes ? 330 : 250);

            // Colores, fondo, esquinas y tamaño de letra elegidos en la app.
            boolean recta = "recta".equals(z.esquinas), redonda = "redonda".equals(z.esquinas);
            v.setImageViewResource(R.id.wg_fondo, recta ? R.drawable.wg_fondo_recto : redonda ? R.drawable.wg_fondo_redondo : R.drawable.wg_fondo);
            v.setInt(R.id.wg_fondo, "setColorFilter", p.card);
            v.setInt(R.id.wg_fondo, "setImageAlpha", Math.round(z.opacidad * 2.55f));
            v.setInt(R.id.wg_linea, "setBackgroundColor", p.line);
            for (int[] t : TAMANOS) v.setTextViewTextSize(t[0], TypedValue.COMPLEX_UNIT_SP, t[1] * z.letra);
            for (int t : new int[] {R.id.wg_mes, R.id.wg_dia, R.id.wg_t_bal, R.id.wg_t_pre, R.id.wg_t_gbal, R.id.wg_b_inv, R.id.wg_movs, R.id.wg_movs3})
                v.setTextColor(t, p.ink);
            for (int t : new int[] {R.id.wg_marca, R.id.wg_t_hoy, R.id.wg_t_acum, R.id.wg_t_gen, R.id.wg_extra, R.id.wg_meta, R.id.wg_aviso, R.id.wg_estado,
                    R.id.wg_precios})
                v.setTextColor(t, z.opacidad < 60 ? p.ink : p.mut); // casi sin fondo, el gris se pierde
            for (int t : new int[] {R.id.wg_hoy_i, R.id.wg_acum_i, R.id.wg_gen_i, R.id.wg_b_ingreso}) v.setTextColor(t, p.in);
            for (int t : new int[] {R.id.wg_hoy_e, R.id.wg_acum_e, R.id.wg_gen_e, R.id.wg_b_egreso}) v.setTextColor(t, p.out);
            v.setTextColor(R.id.wg_b_deuda, p.gold);
            int boton = p.oscura
                    ? (recta ? R.drawable.wg_boton_oscuro_recto : redonda ? R.drawable.wg_boton_oscuro_redondo : R.drawable.wg_boton_oscuro)
                    : (recta ? R.drawable.wg_boton_recto : redonda ? R.drawable.wg_boton_redondo : R.drawable.wg_boton);
            for (int t : new int[] {R.id.wg_b_ingreso, R.id.wg_b_egreso, R.id.wg_b_deuda, R.id.wg_b_inv, R.id.wg_i_deuda, R.id.wg_i_inv, R.id.wg_b_voz})
                v.setInt(t, "setBackgroundResource", boton);
            v.setInt(R.id.wg_b_voz, "setColorFilter", p.ink);
            v.setInt(R.id.wg_i_inv, "setColorFilter", p.ink);
            v.setInt(R.id.wg_i_deuda, "setColorFilter", p.gold);

            // Textos fijos en el idioma de la app.
            v.setTextViewText(R.id.wg_marca, con(Idioma.t("◆  Qullqi") + (ver && z.ve("act") ? " · " + k.hora : ""), z.fuente));
            v.setTextViewText(R.id.wg_t_hoy, con(Idioma.t("Este día"), z.fuente));
            v.setTextViewText(R.id.wg_t_bal, con(Idioma.t("Balance del mes"), z.fuente));
            v.setTextViewText(R.id.wg_t_gbal, con(Idioma.t("Balance general"), z.fuente));
            boolean icono = "icono".equals(z.botones);
            v.setViewVisibility(R.id.wg_botones, si(!"no".equals(z.botones)));
            String[] bt = {icono ? "+" : Idioma.t("+ Ingreso"), icono ? "−" : Idioma.t("− Egreso"), Idioma.t("Deuda"), Idioma.t("Inversión")};
            v.setTextViewText(R.id.wg_b_ingreso, con(bt[0], z.fuente));
            v.setTextViewText(R.id.wg_b_egreso, con(bt[1], z.fuente));
            // Los cuatro botones con la misma letra: la mayor con la que cabe el texto más largo (micrófono 34, separaciones 24, margen interno 6).
            float largo = 1;
            for (String t : bt) largo = Math.max(largo, ancho(t, 1, z.fuente));
            float letraBoton = icono ? 18 : Math.max(7, Math.min(13 * Math.max(1, z.letra), ((util - 58) / 4 - 7) / largo));
            for (int t : new int[] {R.id.wg_b_ingreso, R.id.wg_b_egreso, R.id.wg_b_deuda, R.id.wg_b_inv})
                v.setTextViewTextSize(t, TypedValue.COMPLEX_UNIT_DIP, letraBoton);
            v.setTextViewText(R.id.wg_b_deuda, con(Idioma.t("Deuda"), z.fuente));
            v.setTextViewText(R.id.wg_b_inv, con(Idioma.t("Inversión"), z.fuente));
            v.setViewVisibility(R.id.wg_b_deuda, si(!icono));
            v.setViewVisibility(R.id.wg_b_inv, si(!icono));
            v.setViewVisibility(R.id.wg_i_deuda, si(icono));
            v.setViewVisibility(R.id.wg_i_inv, si(icono));
            v.setContentDescription(R.id.wg_b_ingreso, Idioma.t("Anotar ingreso"));
            v.setContentDescription(R.id.wg_b_egreso, Idioma.t("Anotar egreso"));
            v.setContentDescription(R.id.wg_i_deuda, Idioma.t("Deuda"));
            v.setContentDescription(R.id.wg_i_inv, Idioma.t("Inversión"));
            v.setContentDescription(R.id.wg_b_voz, Idioma.t("Dictar por voz"));
            v.setTextViewText(R.id.wg_mes, con(ver ? k.mes : Cuentas.mesActual(), z.fuenteTitulo));
            v.setViewVisibility(R.id.wg_cifras, si(ver));
            v.setViewVisibility(R.id.wg_aviso, si(!ver));
            float filas = 0; // alto aproximado de lo que va debajo del calendario, en sp
            if (ver) {
                boolean acum = !compacto && z.ve("mes"), bal = !compacto && z.ve("bal"), dinv = !compacto && z.ve("dinv");
                boolean gen = k.general != null && z.ve("gen"), precios = z.ve("px") && !k.precios.isEmpty(), movs = z.ve("mov");
                v.setTextViewText(R.id.wg_dia, con(k.dia, z.fuenteTitulo));
                v.setTextViewText(R.id.wg_hoy_i, con(k.hoyIng, z.fuente));
                v.setTextViewText(R.id.wg_hoy_e, con(k.hoyEgr, z.fuente));
                v.setTextViewText(R.id.wg_t_acum, con(k.acumulado, z.fuente));
                v.setTextViewText(R.id.wg_acum_i, con(k.acumIng, z.fuente));
                v.setTextViewText(R.id.wg_acum_e, con(k.acumEgr, z.fuente));
                v.setTextViewText(R.id.wg_balance, con(k.balance, z.fuente));
                v.setTextColor(R.id.wg_balance, k.negativo ? p.out : p.in);
                v.setViewVisibility(R.id.wg_fila_bal, si(bal));
                // En 3x3 el balance del mes va junto al día para dejar sitio a lo demás.
                v.setTextViewText(R.id.wg_dia_bal, con(Idioma.t("Balance") + " " + k.balance, z.fuente));
                v.setTextColor(R.id.wg_dia_bal, k.negativo ? p.out : p.in);
                v.setViewVisibility(R.id.wg_dia_bal, si(compacto && z.ve("bal")));
                // Balance general: todo lo registrado. En 3x3, solo el resultado.
                v.setViewVisibility(R.id.wg_fila_gen, si(gen && !compacto));
                v.setViewVisibility(R.id.wg_fila_gbal, si(gen));
                if (gen) {
                    String rotulo = Idioma.t("Total registrado");
                    if (ancho(rotulo + k.genIng + k.genEgr, 12 * sp, z.fuente) + 16 > util) rotulo = Idioma.t("Total");
                    v.setTextViewText(R.id.wg_t_gen, con(rotulo, z.fuente));
                    v.setTextViewText(R.id.wg_gen_i, con(k.genIng, z.fuente));
                    v.setTextViewText(R.id.wg_gen_e, con(k.genEgr, z.fuente));
                    v.setTextViewText(R.id.wg_gbal, con(k.general, z.fuente));
                    v.setTextColor(R.id.wg_gbal, k.genNegativo ? p.out : p.in);
                }
                boolean pre = k.presupuesto != null && z.ve("pre"), meta = false;
                if (pre) {
                    String r = Idioma.t(k.preNegativo ? "Esta semana te pasaste por" : "Esta semana te quedan");
                    if (ancho(r + k.presupuesto, 13.5f * sp, z.fuente) + 10 > util) r = Idioma.t(k.preNegativo ? "Semana: te pasaste" : "Semana: te quedan");
                    v.setTextViewText(R.id.wg_t_pre, con(r, z.fuente));
                    v.setTextViewText(R.id.wg_pre, con(k.presupuesto, z.fuente));
                    v.setTextColor(R.id.wg_pre, k.preNegativo ? p.out : p.in);
                }
                if (!compacto) {
                    String t = pre ? Idioma.t("Del mes quedan") + " " + k.preMes : "";
                    if (k.meta != null && z.ve("meta")) t += (t.isEmpty() ? "" : "  ·  ") + k.meta;
                    meta = !t.isEmpty();
                    v.setTextViewText(R.id.wg_meta, con(t, z.fuente));
                }
                v.setViewVisibility(R.id.wg_fila_pre, si(pre));
                CharSequence m3 = movimientos(k, p, false);
                int lineas = !movs ? 0 : compacto ? 1 : Math.min(3, m3.toString().split("\n").length);
                filas = 38 + lineas * 16 + (precios ? 16 : 0) + (acum ? 18 : 0) + (bal ? 19 : 0) + (gen ? compacto ? 19 : 37 : 0) + (dinv ? 17 : 0) + (pre ? 20 : 0) + (meta ? 17 : 0);
                // Si el mes no cabe legible, se esconden primero las filas que menos importan.
                if (alto > 0) {
                    float falta = ((mes ? MIN_SEMANA * semanasDelMes(hoy) : semana ? 36 : -14 * sp) - libre(alto, z, filas, sp)) / sp;
                    if (falta > 0 && dinv) { dinv = false; filas -= 17; falta -= 17; }
                    if (falta > 0 && meta) { meta = false; filas -= 17; falta -= 17; }
                    if (falta > 0 && precios) { precios = false; filas -= 16; falta -= 16; }
                    if (falta > 0 && movs) { movs = false; filas -= lineas * 16; falta -= lineas * 16; }
                    if (falta > 0 && acum && bal) { acum = false; filas -= 18; }
                }
                v.setViewVisibility(R.id.wg_meta, si(meta));
                v.setViewVisibility(R.id.wg_fila_acum, si(acum));
                v.setTextViewText(R.id.wg_movs, con(movimientos(k, p, true), z.fuente));
                v.setTextViewText(R.id.wg_movs3, con(m3, z.fuente));
                v.setViewVisibility(R.id.wg_movs, si(movs && compacto));
                v.setViewVisibility(R.id.wg_movs3, si(movs && !compacto));
                v.setTextViewText(R.id.wg_precios, con(k.precios, z.fuente));
                v.setViewVisibility(R.id.wg_precios, si(precios));
                v.setTextViewText(R.id.wg_extra, con(Idioma.t("Deuda") + " " + k.deuda + "  ·  " + Idioma.t("Inversiones") + " " + k.inversiones, z.fuente));
                v.setViewVisibility(R.id.wg_extra, si(dinv));
            } else {
                v.setTextViewText(R.id.wg_aviso, con(cfg.length() == 0
                        ? Idioma.t("Abre Qullqi una vez para enlazar el widget.")
                        : Idioma.t("Cifras ocultas. Lo que anotes se guarda al abrir la app."), z.fuente));
                filas = 36;
            }
            String estado;
            if (ver && pend == 1) estado = Idioma.t("Incluye 1 anotación del widget");
            else if (ver && pend > 1) estado = Idioma.f("Incluye %d anotaciones del widget", pend);
            else if (pend == 1) estado = Idioma.t("1 anotación se guarda al abrir la app");
            else if (pend > 1) estado = Idioma.f("%d anotaciones se guardan al abrir la app", pend);
            else estado = "";
            v.setTextViewText(R.id.wg_estado, con(estado, z.fuente));
            v.setViewVisibility(R.id.wg_estado, si(!estado.isEmpty()));
            if (!estado.isEmpty()) filas += 17;
            float libre = libre(alto, z, filas, sp);
            // Widget tan bajo que ni así cabe el mes: se muestra solo la semana, legible.
            if (mes && alto > 0 && libre / semanasDelMes(hoy) < 12) { mes = false; semana = true; }
            v.setViewVisibility(R.id.wg_calendario, si(mes));
            v.setViewVisibility(R.id.wg_semana, si(semana));
            v.setViewVisibility(R.id.wg_hueco, si(!mes));
            if (mes || semana) dibujarMes(c, v, p, hoy, k, densidad, semana, libre, z);

            Intent abrir = new Intent(c, MainActivity.class);
            abrir.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent app = PendingIntent.getActivity(c, 0, abrir, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            v.setOnClickPendingIntent(R.id.wg_cabecera, app);
            v.setOnClickPendingIntent(R.id.wg_cifras, app);
            v.setOnClickPendingIntent(R.id.wg_b_ingreso, anotar(c, "ingreso", 1));
            v.setOnClickPendingIntent(R.id.wg_b_egreso, anotar(c, "gasto", 2));
            v.setOnClickPendingIntent(R.id.wg_b_deuda, anotar(c, "deuda", 3));
            v.setOnClickPendingIntent(R.id.wg_b_inv, anotar(c, "inversion", 4));
            v.setOnClickPendingIntent(R.id.wg_i_deuda, anotar(c, "deuda", 3));
            v.setOnClickPendingIntent(R.id.wg_i_inv, anotar(c, "inversion", 4));
            Intent voz = new Intent(c, VozActivity.class);
            voz.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            v.setOnClickPendingIntent(R.id.wg_b_voz,
                    PendingIntent.getActivity(c, 5, voz, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            m.updateAppWidget(id, v);
        }
    }

    /** Alto mínimo en dp de cada semana del mes para que los números se lean. */
    private static final float MIN_SEMANA = 15;

    /** Alto en dp que queda para las semanas: se restan cabecera y letras de los días (41 sp), márgenes (41 dp) y botones (42 dp). */
    private static float libre(int alto, Diseno z, float filas, float sp) {
        return alto - 41 - ("no".equals(z.botones) ? 0 : 42) - (41 + filas) * sp;
    }

    private static int semanasDelMes(Calendar hoy) {
        Calendar uno = (Calendar) hoy.clone();
        uno.set(Calendar.DAY_OF_MONTH, 1);
        return (uno.get(Calendar.DAY_OF_WEEK) - 1 + uno.getActualMaximum(Calendar.DAY_OF_MONTH) + 6) / 7;
    }

    /** Pone cada día en su celda, con su toque, y oculta las semanas que el mes no usa. Con soloSemana, la del día elegido. */
    private static void dibujarMes(Context c, RemoteViews v, Paleta p, Calendar hoy, Cuentas k, float densidad, boolean soloSemana,
            float libre, Diseno z) {
        int[] letras = soloSemana ? SEMANA_L : LETRAS, celdas = soloSemana ? SEMANA : CELDAS;
        for (int i = 0; i < 7; i++) {
            v.setTextViewText(letras[i], con(Idioma.letras()[i], z.fuente));
            v.setTextViewTextSize(letras[i], TypedValue.COMPLEX_UNIT_SP, 11 * z.letra);
            v.setTextColor(letras[i], i == 0 ? p.domingo : p.mut);
        }
        Calendar uno = (Calendar) hoy.clone();
        uno.set(Calendar.DAY_OF_MONTH, 1);
        int primero = uno.get(Calendar.DAY_OF_WEEK) - 1; // 0 = domingo
        int total = uno.getActualMaximum(Calendar.DAY_OF_MONTH);
        int semanas = (primero + total + 6) / 7;
        int dHoy = hoy.get(Calendar.DAY_OF_MONTH), visto = k == null ? dHoy : k.diaVisto;
        if (!soloSemana) for (int f = 0; f < SEMANAS.length; f++) v.setViewVisibility(SEMANAS[f], f < semanas ? View.VISIBLE : View.GONE);
        float altoFila = soloSemana ? 34 : libre / semanas;
        int salto = soloSemana ? (primero + visto - 1) / 7 * 7 : 0;
        for (int i = 0; i < celdas.length; i++) {
            int d = i + salto - primero + 1;
            if (d < 1 || d > total) {
                v.setViewVisibility(celdas[i], View.INVISIBLE);
                continue;
            }
            v.setViewVisibility(celdas[i], View.VISIBLE);
            v.setImageViewBitmap(celdas[i], Calendario.dia(p, d, i % 7 == 0, d == dHoy, d == visto,
                    k == null ? null : k.dias.get(d), densidad, altoFila, z.letra, z.fuenteTitulo, k != null && k.recordatorios.containsKey(d)));
            v.setContentDescription(celdas[i], Idioma.t("Ver el día") + " " + d);
            Intent t = new Intent(c, MisFinanzasWidget.class);
            t.setAction(ACCION_DIA);
            t.putExtra(EXTRA_DIA, d);
            v.setOnClickPendingIntent(celdas[i],
                    PendingIntent.getBroadcast(c, 100 + d, t, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        }
    }

    /** Movimientos del día: categoría y monto en verde o rojo. En una línea (3x3) o hasta tres. */
    private static CharSequence movimientos(Cuentas k, Paleta p, boolean unaLinea) {
        int n = k.movimientos.size();
        java.util.List<String> rec = k.recordatorios.get(k.diaVisto);
        SpannableStringBuilder b = new SpannableStringBuilder();
        if (rec != null) for (int i = 0; i < rec.size() && i < (unaLinea ? 2 : 3); i++) {
            int ini = b.length();
            b.append("◆ ").append(rec.get(i)).append(unaLinea ? "  ·  " : "\n");
            b.setSpan(new ForegroundColorSpan(p.gold), ini, ini + 1, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        }
        if (n == 0) return b.append(Idioma.t("Sin movimientos este día."));
        int mostrar = unaLinea || n <= 3 ? n : 2;
        for (int i = 0; i < mostrar; i++) {
            Cuentas.Mov m = k.movimientos.get(i);
            if (i > 0) b.append(unaLinea ? "  ·  " : "\n");
            b.append(m.cat.isEmpty() ? Idioma.t("Sin categoría") : Idioma.t(m.cat)).append(" ");
            int ini = b.length();
            b.append(m.monto);
            b.setSpan(new ForegroundColorSpan(m.gasto ? p.out : p.in), ini, b.length(), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        }
        if (mostrar < n) b.append("\n").append(Idioma.f("y %d más", n - mostrar));
        return b;
    }

    private static PendingIntent anotar(Context c, String tipo, int codigo) {
        Intent i = new Intent(c, AnotarActivity.class);
        i.putExtra(AnotarActivity.EXTRA_TIPO, tipo);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        return PendingIntent.getActivity(c, codigo, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
