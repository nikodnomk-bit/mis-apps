package co.misfinanzas.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/** Widget de pantalla de inicio: el mes como en el calendario de la app, el día de hoy y botones para anotar. */
public class MisFinanzasWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        actualizar(c, m, ids);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle opciones) {
        actualizar(c, m, new int[] {id});
    }

    static void actualizar(Context c, AppWidgetManager m, int[] ids) {
        JSONObject cfg = WidgetDatos.config(c);
        JSONArray pendientes = WidgetDatos.pendientes(c);
        Cuentas k = cfg.optBoolean("oculto", false) ? null : Cuentas.calcular(WidgetDatos.resumen(c), pendientes);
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
            for (int t : new int[] {R.id.wg_mes, R.id.wg_dia, R.id.wg_t_bal, R.id.wg_b_inv}) v.setTextColor(t, p.ink);
            for (int t : new int[] {R.id.wg_marca, R.id.wg_t_hoy, R.id.wg_t_acum, R.id.wg_extra, R.id.wg_aviso, R.id.wg_estado})
                v.setTextColor(t, p.mut);
            for (int t : new int[] {R.id.wg_hoy_i, R.id.wg_acum_i, R.id.wg_b_ingreso}) v.setTextColor(t, p.in);
            for (int t : new int[] {R.id.wg_hoy_e, R.id.wg_acum_e, R.id.wg_b_egreso}) v.setTextColor(t, p.out);
            v.setTextColor(R.id.wg_b_deuda, p.gold);
            int boton = p.oscura ? R.drawable.wg_boton_oscuro : R.drawable.wg_boton;
            for (int t : new int[] {R.id.wg_b_ingreso, R.id.wg_b_egreso, R.id.wg_b_deuda, R.id.wg_b_inv})
                v.setInt(t, "setBackgroundResource", boton);
            v.setInt(R.id.wg_b_voz, "setBackgroundResource", boton);
            v.setInt(R.id.wg_b_voz, "setColorFilter", p.ink);

            v.setImageViewBitmap(R.id.wg_calendario, Calendario.dibujar(p, hoy, ver ? k.dias : null, densidad, compacto));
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
                v.setTextViewText(R.id.wg_extra, "Deuda " + k.deuda + "  ·  Inversiones " + k.inversiones);
                v.setViewVisibility(R.id.wg_fila_acum, compacto ? View.GONE : View.VISIBLE);
                v.setViewVisibility(R.id.wg_extra, compacto ? View.GONE : View.VISIBLE);
            } else {
                v.setTextViewText(R.id.wg_aviso, cfg.length() == 0
                        ? "Abre Mis finanzas una vez para enlazar el widget."
                        : "Cifras ocultas. Lo que anotes se guarda al abrir la app.");
            }
            String estado;
            if (ver && pend == 1) estado = "Incluye 1 anotación del widget";
            else if (ver && pend > 1) estado = "Incluye " + pend + " anotaciones del widget";
            else if (pend == 1) estado = "1 anotación se guarda al abrir la app";
            else if (pend > 1) estado = pend + " anotaciones se guardan al abrir la app";
            else estado = ver && !compacto ? "Actualizado " + k.actualizado : "";
            v.setTextViewText(R.id.wg_estado, estado);
            v.setViewVisibility(R.id.wg_estado, estado.isEmpty() ? View.GONE : View.VISIBLE);

            Intent abrir = new Intent(c, MainActivity.class);
            abrir.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            PendingIntent app = PendingIntent.getActivity(c, 0, abrir, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
            v.setOnClickPendingIntent(R.id.wg_cabecera, app);
            v.setOnClickPendingIntent(R.id.wg_calendario, app);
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

    private static PendingIntent anotar(Context c, String tipo, int codigo) {
        Intent i = new Intent(c, AnotarActivity.class);
        i.putExtra(AnotarActivity.EXTRA_TIPO, tipo);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        return PendingIntent.getActivity(c, codigo, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
