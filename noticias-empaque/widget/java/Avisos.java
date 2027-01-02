package co.misnoticias.app;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import java.util.Calendar;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Avisos de Nuntius que llegan aunque la app esté cerrada:
 *  - resumen diario a la hora elegida (con la noticia más relevante que la app guardó para el widget),
 *  - recordatorios (una vez, cada día o cada semana), por ejemplo "volver a leer esta noticia mañana",
 *  - alertas por palabras, que revisa AlertasJob por internet cada pocas horas.
 * La app manda la lista completa cada vez que cambia. No hay datos privados: no se cifra.
 */
final class Avisos {

    static final String PREFS = "nuntius_avisos";
    static final String CANAL = "avisos";
    static final String CANAL_AL = "alertas";
    private static final long MIN = 60_000L, DIA = 24L * 60 * MIN;

    private Avisos() {}

    static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }

    static JSONObject datos(Context c) {
        try {
            String s = prefs(c).getString("datos", "");
            return s.isEmpty() ? new JSONObject() : new JSONObject(s);
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    static synchronized void guardar(Context c, String datos) {
        prefs(c).edit().putString("datos", datos == null ? "" : datos).commit();
    }

    static String t(Context c, String es, String en, String pt) {
        JSONObject cfg = datos(c).optJSONObject("cfg");
        String l = cfg == null ? "es" : cfg.optString("lang", "es");
        return "en".equals(l) ? en : "pt".equals(l) ? pt : es;
    }

    // ---------------- Próxima hora de cada aviso ----------------

    /** Próximo momento (después de "desde") de una hora "HH:mm" en los días de la semana dados (0 = domingo). */
    static long proximaHora(String hhmm, JSONArray dias, long desde) {
        int h = 7, m = 0;
        try {
            String[] p = hhmm.split(":");
            h = Integer.parseInt(p[0]);
            m = Integer.parseInt(p[1]);
        } catch (Exception ignored) {
        }
        Calendar k = Calendar.getInstance();
        k.setTimeInMillis(desde);
        k.set(Calendar.SECOND, 0);
        k.set(Calendar.MILLISECOND, 0);
        k.set(Calendar.HOUR_OF_DAY, h);
        k.set(Calendar.MINUTE, m);
        for (int i = 0; i < 8; i++) {
            if (k.getTimeInMillis() > desde && diaValido(dias, k.get(Calendar.DAY_OF_WEEK) - 1)) return k.getTimeInMillis();
            k.add(Calendar.DAY_OF_MONTH, 1);
        }
        return -1;
    }

    private static boolean diaValido(JSONArray dias, int d) {
        if (dias == null || dias.length() == 0) return true;
        for (int i = 0; i < dias.length(); i++) if (dias.optInt(i, -1) == d) return true;
        return false;
    }

    /** Siguiente aviso de un recordatorio después de "desde", o -1 si ya no hay más. */
    static long proximo(JSONObject r, long desde) {
        String rep = r.optString("rep", "una");
        if ("una".equals(rep)) {
            long w = r.optLong("w", 0);
            return w > desde ? w : -1;
        }
        JSONArray dias = null;
        if ("sem".equals(rep)) {
            dias = new JSONArray();
            dias.put(r.optInt("dia", 1));
        }
        return proximaHora(r.optString("h", "08:00"), dias, desde);
    }

    // ---------------- Revisión (la llama la alarma) ----------------

    /** Avisa lo que ya llegó (hasta 6 horas de atraso, por si el celular estaba apagado) y programa la siguiente alarma. */
    static synchronized void revisar(Context c) {
        JSONObject d = datos(c);
        SharedPreferences p = prefs(c);
        long ahora = System.currentTimeMillis();
        long ultima = p.getLong("ultima", ahora - 5 * MIN);
        long prox = Long.MAX_VALUE;

        JSONObject dig = d.optJSONObject("dig");
        if (dig != null && dig.optBoolean("on")) {
            long m = proximaHora(dig.optString("h", "07:00"), dig.optJSONArray("dias"), ultima);
            if (m > 0 && m <= ahora + 30_000 && ahora - m < 6 * 60 * MIN) resumen(c);
            long sig = proximaHora(dig.optString("h", "07:00"), dig.optJSONArray("dias"), ahora + 30_000);
            if (sig > 0) prox = Math.min(prox, sig);
        }
        JSONArray rec = d.optJSONArray("rec");
        if (rec != null) for (int i = 0; i < rec.length(); i++) {
            JSONObject r = rec.optJSONObject(i);
            if (r == null) continue;
            long m = proximo(r, ultima);
            if (m > 0 && m <= ahora + 30_000 && ahora - m < 6 * 60 * MIN) {
                String txt = r.optString("u", "").isEmpty() ? t(c, "Recordatorio de Nuntius", "Nuntius reminder", "Lembrete do Nuntius")
                        : t(c, "Toca para abrir la noticia", "Tap to open the story", "Toque para abrir a notícia");
                notificar(c, CANAL, (int) (r.optLong("id") % 100000), r.optString("t"), txt, r.optString("u", ""));
            }
            long sig = proximo(r, ahora + 30_000);
            if (sig > 0) prox = Math.min(prox, sig);
        }
        p.edit().putLong("ultima", ahora + 30_000).commit();
        programarAlarma(c, prox == Long.MAX_VALUE ? -1 : prox);
    }

    /** El resumen diario muestra lo esencial, que PortadaJob mantiene al día aunque no se abra la app. */
    private static void resumen(Context c) {
        JSONObject w = MisNoticiasWidget.datos(c);
        JSONArray it = w.optJSONArray("items");
        StringBuilder sb = new StringBuilder();
        String primera = "";
        if (it != null) for (int i = 0; i < Math.min(3, it.length()); i++) {
            JSONObject n = it.optJSONObject(i);
            if (n == null) continue;
            if (primera.isEmpty()) primera = n.optString("u", "");
            sb.append(sb.length() == 0 ? "" : "\n").append("• ").append(n.optString("t"));
        }
        String txt = sb.length() == 0
                ? t(c, "Abre Nuntius para ver las noticias del día.", "Open Nuntius to see today's news.", "Abra o Nuntius para ver as notícias do dia.")
                : sb.toString();
        notificar(c, CANAL, 99001, t(c, "Tu resumen de noticias", "Your news briefing", "Seu resumo de notícias"), txt, "");
    }

    static void programarAlarma(Context c, long cuando) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(c, AvisoReceiver.class);
        i.setAction(AvisoReceiver.ACCION);
        PendingIntent pi = PendingIntent.getBroadcast(c, 5100, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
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

    /** Programa todo de nuevo: la alarma de resumen y recordatorios, y la revisión de alertas. */
    static void programar(Context c) {
        prefs(c).edit().putLong("ultima", System.currentTimeMillis()).commit();
        revisar(c);
        JSONArray al = datos(c).optJSONArray("al");
        AlertasJob.programar(c, al != null && al.length() > 0);
        PortadaJob.programar(c);
    }

    // ---------------- Notificaciones ----------------

    static boolean permitidas(Context c) {
        if (Build.VERSION.SDK_INT >= 33
                && c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") != android.content.pm.PackageManager.PERMISSION_GRANTED) return false;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        return nm == null || Build.VERSION.SDK_INT < 24 || nm.areNotificationsEnabled();
    }

    static void canales(Context c) {
        if (Build.VERSION.SDK_INT < 26) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        if (nm.getNotificationChannel(CANAL) == null) {
            NotificationChannel ch = new NotificationChannel(CANAL, t(c, "Resumen y recordatorios", "Briefing and reminders", "Resumo e lembretes"),
                    NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription(t(c, "Tu resumen diario y los recordatorios que creas", "Your daily briefing and the reminders you set", "Seu resumo diário e os lembretes que você cria"));
            nm.createNotificationChannel(ch);
        }
        if (nm.getNotificationChannel(CANAL_AL) == null) {
            NotificationChannel ch = new NotificationChannel(CANAL_AL, t(c, "Alertas de temas", "Topic alerts", "Alertas de temas"),
                    NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription(t(c, "Noticias nuevas sobre las palabras que vigilas", "New stories about the words you watch", "Notícias novas sobre as palavras que você acompanha"));
            nm.createNotificationChannel(ch);
        }
    }

    /** Muestra una notificación. Si hay un enlace https, tocarla abre la noticia; si no, abre la app. */
    static void notificar(Context c, String canal, int id, String titulo, String texto, String enlace) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || !permitidas(c)) return;
        canales(c);
        Intent abrir;
        if (enlace != null && enlace.startsWith("https://")) {
            abrir = new Intent(Intent.ACTION_VIEW, Uri.parse(enlace));
        } else {
            abrir = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        }
        PendingIntent pi = abrir == null ? null : PendingIntent.getActivity(c, 5200 + Math.abs(id % 800), abrir,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(c, canal) : new Notification.Builder(c);
        b.setSmallIcon(c.getResources().getIdentifier("wg_notif", "drawable", c.getPackageName()))
                .setContentTitle(titulo)
                .setContentText(texto)
                .setStyle(new Notification.BigTextStyle().bigText(texto))
                .setAutoCancel(true)
                .setWhen(System.currentTimeMillis())
                .setShowWhen(true);
        if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_DEFAULT).setDefaults(Notification.DEFAULT_ALL);
        if (pi != null) b.setContentIntent(pi);
        nm.notify(id, b.build());
    }
}
