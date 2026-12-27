package co.cardumen.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Despierta a la hora de un aviso; al encender el celular, actualizar la app o cambiar la hora, vuelve a programarlos. */
public class AvisoReceiver extends BroadcastReceiver {

    static final String ACCION = "co.cardumen.app.AVISO";

    @Override
    public void onReceive(Context c, Intent i) {
        try {
            String a = i == null ? null : i.getAction();
            if (ACCION.equals(a)) {
                Avisos.revisar(c);
            } else if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)
                    || "android.intent.action.TIME_SET".equals(a) || "android.intent.action.TIMEZONE_CHANGED".equals(a)) {
                Avisos.programar(c);
                AquappWidget.refrescar(c);
            }
        } catch (Exception ignored) {
        }
    }
}
