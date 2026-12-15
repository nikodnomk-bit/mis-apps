package co.misfinanzas.app;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** Widget de pantalla de inicio: resumen del mes y botones para anotar. */
public class MisFinanzasWidget extends AppWidgetProvider {

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        actualizar(c, m, ids);
    }

    static void actualizar(Context c, AppWidgetManager m, int[] ids) {
        JSONObject cfg = WidgetDatos.config(c);
        org.json.JSONArray pendientes = WidgetDatos.pendientes(c);
        Cuentas k = cfg.optBoolean("oculto", false) ? null : Cuentas.calcular(WidgetDatos.resumen(c), pendientes);
        boolean ver = k != null;
        int pend = pendientes.length();

        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.wg_mis_finanzas);
            v.setViewVisibility(R.id.wg_cifras, ver ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.wg_aviso, ver ? View.GONE : View.VISIBLE);
            if (ver) {
                v.setTextViewText(R.id.wg_mes, k.mes);
                v.setTextViewText(R.id.wg_balance, k.balance);
                v.setTextColor(R.id.wg_balance, c.getColor(k.negativo ? R.color.wg_egreso : R.color.wg_tinta));
                v.setTextViewText(R.id.wg_ingresos, "Ingresos " + k.ingresos);
                v.setTextViewText(R.id.wg_egresos, "Egresos " + k.egresos);
                v.setTextViewText(R.id.wg_deuda, "Deuda " + k.deuda);
                v.setTextViewText(R.id.wg_inv, "Inversiones " + k.inversiones);
            } else {
                v.setTextViewText(R.id.wg_mes, "");
                v.setTextViewText(R.id.wg_aviso, cfg.length() == 0
                        ? "Abre Mis finanzas una vez para enlazar el widget."
                        : "Cifras ocultas. Lo que anotes se guarda al abrir la app.");
            }
            String estado;
            if (ver && pend == 1) estado = "Incluye 1 anotación del widget";
            else if (ver && pend > 1) estado = "Incluye " + pend + " anotaciones del widget";
            else if (pend == 1) estado = "1 anotación se guarda al abrir la app";
            else if (pend > 1) estado = pend + " anotaciones se guardan al abrir la app";
            else estado = ver ? "Actualizado " + k.actualizado : "";
            v.setTextViewText(R.id.wg_estado, estado);
            v.setViewVisibility(R.id.wg_estado, estado.isEmpty() ? View.GONE : View.VISIBLE);

            Intent abrir = new Intent(c, MainActivity.class);
            abrir.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            v.setOnClickPendingIntent(R.id.wg_cabecera,
                    PendingIntent.getActivity(c, 0, abrir, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            v.setOnClickPendingIntent(R.id.wg_cifras,
                    PendingIntent.getActivity(c, 5, abrir, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
            v.setOnClickPendingIntent(R.id.wg_b_ingreso, anotar(c, "ingreso", 1));
            v.setOnClickPendingIntent(R.id.wg_b_egreso, anotar(c, "gasto", 2));
            v.setOnClickPendingIntent(R.id.wg_b_deuda, anotar(c, "deuda", 3));
            v.setOnClickPendingIntent(R.id.wg_b_inv, anotar(c, "inversion", 4));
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
