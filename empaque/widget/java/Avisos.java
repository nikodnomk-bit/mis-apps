package co.misfinanzas.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Recordatorios con fecha y alertas de precio que llegan como notificación aunque la app esté cerrada.
 * La app manda la lista (cifrada en el celular con la llave del Keystore) cada vez que cambia.
 */
final class Avisos {

    static final String PREFS = "misfinanzas_avisos";
    static final String CANAL = "avisos";
    private static final SimpleDateFormat DIA_HORA = new SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US);
    private static final long DIA = 24L * 60 * 60 * 1000;

    private Avisos() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static JSONObject datos(Context c) {
        String s = Cifra.descifrar(prefs(c).getString("datos", ""));
        try {
            return s == null || s.isEmpty() ? new JSONObject() : new JSONObject(s);
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    static synchronized void guardar(Context c, String datos) {
        SharedPreferences.Editor e = prefs(c).edit();
        String x = datos == null || datos.isEmpty() ? null : Cifra.cifrar(datos);
        if (x == null) e.remove("datos"); else e.putString("datos", x);
        // Una alerta que la app vuelve a mandar como activa ya se dio por vista o se activó de nuevo.
        try {
            JSONArray al = datos == null || datos.isEmpty() ? new JSONArray() : new JSONObject(datos).optJSONArray("al");
            Set<String> activas = new HashSet<>();
            if (al != null) for (int i = 0; i < al.length(); i++) activas.add(String.valueOf(al.getJSONObject(i).optLong("id")));
            Set<String> d = new HashSet<>(prefs(c).getStringSet("disparadas", new HashSet<>()));
            d.removeAll(activas);
            e.putStringSet("disparadas", d);
        } catch (Exception ignored) {
        }
        e.commit();
    }

    static synchronized Set<String> disparadas(Context c) {
        return new HashSet<>(prefs(c).getStringSet("disparadas", new HashSet<>()));
    }

    static synchronized void marcarDisparada(Context c, long id) {
        Set<String> d = disparadas(c);
        d.add(String.valueOf(id));
        prefs(c).edit().putStringSet("disparadas", d).commit();
    }

    static String lang(Context c) {
        return datos(c).optJSONObject("cfg") == null ? "es" : datos(c).optJSONObject("cfg").optString("lang", "es");
    }

    /** Texto en el idioma de la app: es, en o pt. */
    static String t(Context c, String es, String en, String pt) {
        String l = lang(c);
        return "en".equals(l) ? en : "pt".equals(l) ? pt : es;
    }

    // ---------------- Recordatorios ----------------

    /** Momento en que avisa una fecha de un recordatorio (su hora, menos los días de anticipación). */
    private static long momento(JSONObject r, String fecha) {
        try {
            Date d = DIA_HORA.parse(fecha + " " + (r.optString("time", "").isEmpty() ? "09:00" : r.optString("time")));
            return d.getTime() - r.optInt("ant", 0) * DIA;
        } catch (Exception e) {
            return -1;
        }
    }

    /** Avisa lo que ya llegó (hasta un día de atraso, por si el celular estaba apagado) y programa el siguiente. */
    static synchronized void revisarRecordatorios(Context c) {
        JSONArray rec = datos(c).optJSONArray("rec");
        Set<String> hechos = new HashSet<>(prefs(c).getStringSet("hechos", new HashSet<>()));
        long ahora = System.currentTimeMillis(), prox = Long.MAX_VALUE;
        boolean cambio = false;
        if (rec != null) for (int i = 0; i < rec.length(); i++) {
            JSONObject r = rec.optJSONObject(i);
            if (r == null) continue;
            JSONArray fs = r.optJSONArray("fechas");
            if (fs == null) continue;
            for (int j = 0; j < fs.length(); j++) {
                String f = fs.optString(j), clave = r.optLong("id") + "|" + f;
                long m = momento(r, f);
                if (m < 0 || hechos.contains(clave)) continue;
                if (m <= ahora + 30_000) {
                    if (ahora - m < DIA) {
                        String hoy = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
                        String cuando = f.equals(hoy) ? t(c, "Hoy", "Today", "Hoje") : t(c, "El ", "On ", "Em ") + f;
                        String hora = r.optString("time", "");
                        String txt = cuando + (hora.isEmpty() ? "" : t(c, " a las ", " at ", " às ") + hora)
                                + (r.optString("amt", "").isEmpty() ? "" : " · " + r.optString("amt"));
                        notificar(c, (int) (r.optLong("id") % 100000), r.optString("t"), txt);
                    }
                    hechos.add(clave);
                    cambio = true;
                } else if (m < prox) {
                    prox = m;
                }
            }
        }
        if (cambio) {
            // Solo se guardan las claves de los últimos meses para que la lista no crezca sin fin.
            if (hechos.size() > 400) {
                Set<String> h = new HashSet<>();
                for (String s : hechos) if (s.compareTo(s.substring(0, s.indexOf('|') + 1) + fechaHace(120)) > 0) h.add(s);
                hechos = h;
            }
            prefs(c).edit().putStringSet("hechos", hechos).commit();
        }
        programarAlarma(c, prox == Long.MAX_VALUE ? -1 : prox);
    }

    private static String fechaHace(int dias) {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date(System.currentTimeMillis() - dias * DIA));
    }

    private static void programarAlarma(Context c, long cuando) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(c, AvisoReceiver.class);
        i.setAction(AvisoReceiver.ACCION);
        PendingIntent pi = PendingIntent.getBroadcast(c, 4100, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        am.cancel(pi);
        if (cuando < 0) return;
        boolean exacta = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms();
        try {
            if (exacta && Build.VERSION.SDK_INT >= 23) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando, pi);
            else if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando, pi);
            else am.set(AlarmManager.RTC_WAKEUP, cuando, pi);
        } catch (SecurityException e) {
            am.set(AlarmManager.RTC_WAKEUP, cuando, pi);
        }
    }

    /** Programa todo de nuevo: alarmas de recordatorios y la revisión de precios. */
    static void programar(Context c) {
        revisarRecordatorios(c);
        JSONArray al = datos(c).optJSONArray("al");
        PreciosJob.programar(c, al != null && al.length() > 0);
    }

    // ---------------- Notificaciones ----------------

    static void canal(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || nm.getNotificationChannel(CANAL) != null) return;
        NotificationChannel ch = new NotificationChannel(CANAL, t(c, "Recordatorios y alertas", "Reminders and alerts", "Lembretes e alertas"),
                NotificationManager.IMPORTANCE_HIGH);
        ch.setDescription(t(c, "Fechas de pago y precios que vigilas", "Due dates and prices you watch", "Vencimentos e preços que você acompanha"));
        nm.createNotificationChannel(ch);
    }

    static void notificar(Context c, int id, String titulo, String texto) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (Build.VERSION.SDK_INT >= 33
                && c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) return;
        canal(c);
        Intent abrir = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        PendingIntent pi = abrir == null ? null : PendingIntent.getActivity(c, 4200 + (id % 500), abrir,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, CANAL) : new Notification.Builder(c);
        b.setSmallIcon(c.getResources().getIdentifier("wg_notif", "drawable", c.getPackageName()))
                .setContentTitle(titulo)
                .setContentText(texto)
                .setStyle(new Notification.BigTextStyle().bigText(texto))
                .setAutoCancel(true)
                .setWhen(System.currentTimeMillis())
                .setShowWhen(true);
        if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_HIGH).setDefaults(Notification.DEFAULT_ALL);
        if (pi != null) b.setContentIntent(pi);
        nm.notify(id, b.build());
    }
}
