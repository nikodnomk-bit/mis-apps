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
        JSONObject res = WidgetDatos.resumen(c);
        boolean ver = res != null && !cfg.optBoolean("oculto", false);
        int pend = WidgetDatos.pendientes(c).length();

        for (int id : ids) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.wg_mis_finanzas);
            v.setViewVisibility(R.id.wg_cifras, ver ? View.VISIBLE : View.GONE);
            v.setViewVisibility(R.id.wg_aviso, ver ? View.GONE : View.VISIBLE);
            if (ver) {
                v.setTextViewText(R.id.wg_mes, res.optString("mes"));
                v.setTextViewText(R.id.wg_balance, res.optString("balance"));
                v.setTextColor(R.id.wg_balance, c.getColor(res.optBoolean("neg") ? R.color.wg_egreso : R.color.wg_tinta));
                v.setTextViewText(R.id.wg_ingresos, "Ingresos " + res.optString("ingresos"));
                v.setTextViewText(R.id.wg_egresos, "Egresos " + res.optString("egresos"));
                v.setTextViewText(R.id.wg_deuda, "Deuda " + res.optString("deuda"));
                v.setTextViewText(R.id.wg_inv, "Inversiones " + res.optString("inversiones"));
            } else {
                v.setTextViewText(R.id.wg_mes, "");
                v.setTextViewText(R.id.wg_aviso, cfg.length() == 0
                        ? "Abre Mis finanzas una vez para enlazar el widget."
                        : "Cifras ocultas. Lo que anotes se guarda al abrir la app.");
            }
            String estado;
            if (pend == 1) estado = "1 anotación por guardar: abre la app";
            else if (pend > 1) estado = pend + " anotaciones por guardar: abre la app";
            else estado = ver ? "Actualizado " + res.optString("at") : "";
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
