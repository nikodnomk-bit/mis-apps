package co.misfinanzas.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.text.SpannableStringBuilder;
import android.text.Spanned;
import android.text.style.ForegroundColorSpan;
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
        Paleta p = Paleta.de(c, cfg.optString("pal", "niebla"), cfg.optString("mode", "auto"));
        Calendar hoy = Calendar.getInstance();
        float densidad = Math.min(c.getResources().getDisplayMetrics().density, 2.75f);

        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.wg_mis_finanzas);
            // En 3x3 (o más bajo) se compacta: calendario más bajo y sin las filas que menos se miran.
            Bundle op = m.getAppWidgetOptions(id);
            int alto = op == null ? 0 : op.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0);
            boolean compacto = alto == 0 || alto < 330;

            // Colores de la paleta elegida en la app.
            v.setInt(R.id.wg_fondo, "setColorFilter", p.card);
            v.setInt(R.id.wg_linea, "setBackgroundColor", p.line);
            for (int t : new int[] {R.id.wg_mes, R.id.wg_dia, R.id.wg_t_bal, R.id.wg_b_inv, R.id.wg_movs, R.id.wg_movs3})
                v.setTextColor(t, p.ink);
            for (int t : new int[] {R.id.wg_marca, R.id.wg_t_hoy, R.id.wg_t_acum, R.id.wg_extra, R.id.wg_aviso, R.id.wg_estado,
                    R.id.wg_precios})
                v.setTextColor(t, p.mut);
            for (int t : new int[] {R.id.wg_hoy_i, R.id.wg_acum_i, R.id.wg_b_ingreso}) v.setTextColor(t, p.in);
            for (int t : new int[] {R.id.wg_hoy_e, R.id.wg_acum_e, R.id.wg_b_egreso}) v.setTextColor(t, p.out);
            v.setTextColor(R.id.wg_b_deuda, p.gold);
            int boton = p.oscura ? R.drawable.wg_boton_oscuro : R.drawable.wg_boton;
            for (int t : new int[] {R.id.wg_b_ingreso, R.id.wg_b_egreso, R.id.wg_b_deuda, R.id.wg_b_inv})
                v.setInt(t, "setBackgroundResource", boton);
            v.setInt(R.id.wg_b_voz, "setBackgroundResource", boton);
            v.setInt(R.id.wg_b_voz, "setColorFilter", p.ink);

            // Textos fijos en el idioma de la app.
            v.setTextViewText(R.id.wg_marca, Idioma.t("◆  Qullqi"));
            v.setTextViewText(R.id.wg_t_hoy, Idioma.t("Este día"));
            v.setTextViewText(R.id.wg_t_bal, Idioma.t("Balance"));
            v.setTextViewText(R.id.wg_b_ingreso, Idioma.t("+ Ingreso"));
            v.setTextViewText(R.id.wg_b_egreso, Idioma.t("− Egreso"));
            v.setTextViewText(R.id.wg_b_deuda, Idioma.t("Deuda"));
            v.setTextViewText(R.id.wg_b_inv, Idioma.t("Inversión"));
            v.setContentDescription(R.id.wg_b_voz, Idioma.t("Dictar por voz"));
            dibujarMes(c, v, p, hoy, k, densidad, compacto);
            v.setTextViewText(R.id.wg_mes, ver ? k.mes : Cuentas.mesActual());
            v.setViewVisibility(R.id.wg_cifras, ver ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.wg_aviso, ver ? View.GONE : View.VISIBLE);
            if (ver) {
                v.setTextViewText(R.id.wg_dia, k.dia);
                v.setTextViewText(R.id.wg_hoy_i, k.hoyIng);
                v.setTextViewText(R.id.wg_hoy_e, k.hoyEgr);
                v.setTextViewText(R.id.wg_t_acum, k.acumulado);
                v.setTextViewText(R.id.wg_acum_i, k.acumIng);
                v.setTextViewText(R.id.wg_acum_e, k.acumEgr);
                v.setTextViewText(R.id.wg_balance, k.balance);
                v.setTextColor(R.id.wg_balance, k.negativo ? p.out : p.in);
                // En 3x3 el balance va junto al día para dejar sitio a los movimientos y los precios.
                v.setTextViewText(R.id.wg_dia_bal, Idioma.t("Balance") + " " + k.balance);
                v.setTextColor(R.id.wg_dia_bal, k.negativo ? p.out : p.in);
                v.setViewVisibility(R.id.wg_dia_bal, compacto ? View.VISIBLE : View.GONE);
                v.setViewVisibility(R.id.wg_fila_bal, compacto ? View.GONE : View.VISIBLE);
                v.setTextViewText(R.id.wg_movs, movimientos(k, p, true));
                v.setTextViewText(R.id.wg_movs3, movimientos(k, p, false));
                v.setViewVisibility(R.id.wg_movs, compacto ? View.VISIBLE : View.GONE);
                v.setViewVisibility(R.id.wg_movs3, compacto ? View.GONE : View.VISIBLE);
                v.setTextViewText(R.id.wg_precios, k.precios);
                v.setViewVisibility(R.id.wg_precios, k.precios.isEmpty() ? View.GONE : View.VISIBLE);
                v.setTextViewText(R.id.wg_extra, Idioma.t("Deuda") + " " + k.deuda + "  ·  " + Idioma.t("Inversiones") + " " + k.inversiones);
                v.setViewVisibility(R.id.wg_fila_acum, compacto ? View.GONE : View.VISIBLE);
                v.setViewVisibility(R.id.wg_extra, compacto ? View.GONE : View.VISIBLE);
            } else {
                v.setTextViewText(R.id.wg_aviso, cfg.length() == 0
                        ? Idioma.t("Abre Qullqi una vez para enlazar el widget.")
                        : Idioma.t("Cifras ocultas. Lo que anotes se guarda al abrir la app."));
            }
            String estado;
            if (ver && pend == 1) estado = Idioma.t("Incluye 1 anotación del widget");
            else if (ver && pend > 1) estado = Idioma.f("Incluye %d anotaciones del widget", pend);
            else if (pend == 1) estado = Idioma.t("1 anotación se guarda al abrir la app");
            else if (pend > 1) estado = Idioma.f("%d anotaciones se guardan al abrir la app", pend);
            else estado = ver && !compacto ? Idioma.t("Actualizado") + " " + k.actualizado : "";
            v.setTextViewText(R.id.wg_estado, estado);
            v.setViewVisibility(R.id.wg_estado, estado.isEmpty() ? View.GONE : View.VISIBLE);

            Intent abrir = new Intent(c, MainActivity.class);
            abrir.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent app = PendingIntent.getActivity(c, 0, abrir, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            v.setOnClickPendingIntent(R.id.wg_cabecera, app);
            v.setOnClickPendingIntent(R.id.wg_cifras, app);
            v.setOnClickPendingIntent(R.id.wg_b_ingreso, anotar(c, "ingreso", 1));
            v.setOnClickPendingIntent(R.id.wg_b_egreso, anotar(c, "gasto", 2));
            v.setOnClickPendingIntent(R.id.wg_b_deuda, anotar(c, "deuda", 3));
            v.setOnClickPendingIntent(R.id.wg_b_inv, anotar(c, "inversion", 4));
            Intent voz = new Intent(c, VozActivity.class);
            voz.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
            v.setOnClickPendingIntent(R.id.wg_b_voz,
                    PendingIntent.getActivity(c, 5, voz, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            m.updateAppWidget(id, v);
        }
    }

    /** Pone cada día en su celda, con su toque, y oculta las semanas que el mes no usa. */
    private static void dibujarMes(Context c, RemoteViews v, Paleta p, Calendar hoy, Cuentas k, float densidad, boolean compacto) {
        for (int i = 0; i < 7; i++) {
            v.setTextViewText(LETRAS[i], Idioma.letras()[i]);
            v.setTextColor(LETRAS[i], i == 0 ? p.domingo : p.mut);
        }
        Calendar uno = (Calendar) hoy.clone();
        uno.set(Calendar.DAY_OF_MONTH, 1);
        int primero = uno.get(Calendar.DAY_OF_WEEK) - 1; // 0 = domingo
        int total = uno.getActualMaximum(Calendar.DAY_OF_MONTH);
        int semanas = (primero + total + 6) / 7;
        int dHoy = hoy.get(Calendar.DAY_OF_MONTH), visto = k == null ? dHoy : k.diaVisto;
        for (int f = 0; f < SEMANAS.length; f++) v.setViewVisibility(SEMANAS[f], f < semanas ? View.VISIBLE : View.GONE);
        for (int i = 0; i < CELDAS.length; i++) {
            int d = i - primero + 1;
            if (d < 1 || d > total) {
                v.setViewVisibility(CELDAS[i], View.INVISIBLE);
                continue;
            }
            v.setViewVisibility(CELDAS[i], View.VISIBLE);
            v.setImageViewBitmap(CELDAS[i], Calendario.dia(p, d, i % 7 == 0, d == dHoy, d == visto,
                    k == null ? null : k.dias.get(d), densidad, compacto, k != null && k.recordatorios.containsKey(d)));
            v.setContentDescription(CELDAS[i], Idioma.t("Ver el día") + " " + d);
            Intent t = new Intent(c, MisFinanzasWidget.class);
            t.setAction(ACCION_DIA);
            t.putExtra(EXTRA_DIA, d);
            v.setOnClickPendingIntent(CELDAS[i],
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
