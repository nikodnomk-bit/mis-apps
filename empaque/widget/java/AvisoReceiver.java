package co.misfinanzas.app;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Despierta a la hora de un recordatorio, y al encender el celular vuelve a programar los avisos. */
public class AvisoReceiver extends BroadcastReceiver {

    static final String ACCION = "co.misfinanzas.app.AVISO";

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
        String a = i == null ? null : i.getAction();
        if (ACCION.equals(a)) {
            Avisos.revisarRecordatorios(c);
        } else if (Intent.ACTION_BOOT_COMPLETED.equals(a) || Intent.ACTION_MY_PACKAGE_REPLACED.equals(a)
                || "android.intent.action.TIME_SET".equals(a) || "android.intent.action.TIMEZONE_CHANGED".equals(a)) {
            Avisos.programar(c);
        }
    }
}
