package co.cardumen.app;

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
import java.util.Calendar;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Avisos de Aquapp que llegan aunque la app esté cerrada. La app arma los textos (ya traducidos)
 * y manda solo lo que el usuario dejó encendido en Ajustes:
 *  - registro: a la hora elegida, si hoy no hay registro en un lote en marcha;
 *  - biometria: el día y la hora elegidos, si un lote lleva más de 7 días sin pesar;
 *  - resumen: resumen semanal de los lotes en marcha;
 *  - agua: volver a medir unas horas después de guardar un registro fuera de rango;
 *  - copia: recordar exportar una copia cuando pasó el plazo elegido (como mucho una vez por semana).
 * Cada aviso sale como mucho una vez por ocasión, y lo que no aplica no se envía.
 */
final class Avisos {

    static final String PREFS = "aquapp_avisos";
    static final String CANAL = "recordatorios";
    static final String CANAL_AGUA = "agua";
    private static final long MIN = 60_000L, HORA = 60 * MIN, DIA = 24 * HORA;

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

    private static String txt(Context c, String clave, String defecto) {
        JSONObject t = datos(c).optJSONObject("txt");
        return t == null ? defecto : t.optString(clave, defecto);
    }

    // ---------------- Horas ----------------

    /** Próximo momento (después de "desde") de una hora "HH:mm"; dia = 0..6 (domingo = 0) o -1 para todos los días. */
    static long proximaHora(String hhmm, int dia, long desde) {
        int h = 18, m = 0;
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
        for (int i = 0; i < 9; i++) {
            if (k.getTimeInMillis() > desde && (dia < 0 || k.get(Calendar.DAY_OF_WEEK) - 1 == dia)) return k.getTimeInMillis();
            k.add(Calendar.DAY_OF_MONTH, 1);
        }
        return -1;
    }

    private static String hoy() {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Calendar.getInstance().getTime());
    }

    private static long diasDesde(String fecha) {
        try {
            long t = new SimpleDateFormat("yyyy-MM-dd", Locale.US).parse(fecha).getTime();
            return (System.currentTimeMillis() - t) / DIA;
        } catch (Exception e) {
            return 9999;
        }
    }

    // ---------------- Revisión (la llama la alarma) ----------------

    /** Envía lo que ya tocaba (hasta 6 horas de atraso, por si el celular estaba apagado) y programa la siguiente alarma. */
    static synchronized void revisar(Context c) {
        JSONObject d = datos(c);
        SharedPreferences p = prefs(c);
        long ahora = System.currentTimeMillis();
        long ultima = p.getLong("ultima", ahora - 5 * MIN);
        long prox = Long.MAX_VALUE;
        boolean prot = d.optBoolean("prot", false);

        // Recordatorio de registro diario
        JSONObject r = d.optJSONObject("registro");
        if (r != null && r.optBoolean("on")) {
            long m = proximaHora(r.optString("h", "18:00"), -1, ultima);
            if (m > 0 && m <= ahora + 30_000 && ahora - m < 6 * HORA) {
                JSONArray ls = r.optJSONArray("lotes");
                StringBuilder nombres = new StringBuilder();
                String ruta = "datos";
                int faltan = 0;
                if (ls != null) for (int i = 0; i < ls.length(); i++) {
                    JSONObject l = ls.optJSONObject(i);
                    if (l == null || hoy().equals(l.optString("f"))) continue;
                    if (faltan == 0) ruta = l.optString("r", "datos");
                    if (faltan < 3) nombres.append(nombres.length() == 0 ? "" : ", ").append(l.optString("n"));
                    faltan++;
                }
                if (faltan > 0) {
                    String x = prot ? r.optString("xp", "") : r.optString("x", "").replace("{0}", nombres.toString());
                    notificar(c, CANAL, 91001, r.optString("t", "Aquapp"), x, faltan == 1 ? ruta : "datos");
                }
            }
            long sig = proximaHora(r.optString("h", "18:00"), -1, ahora + 30_000);
            if (sig > 0) prox = Math.min(prox, sig);
        }

        // Biometría semanal
        JSONObject b = d.optJSONObject("biometria");
        if (b != null && b.optBoolean("on")) {
            long m = proximaHora(b.optString("h", "07:00"), b.optInt("dia", 1), ultima);
            if (m > 0 && m <= ahora + 30_000 && ahora - m < 6 * HORA) {
                JSONArray ls = b.optJSONArray("lotes");
                StringBuilder nombres = new StringBuilder();
                int faltan = 0;
                String ruta = "datos";
                if (ls != null) for (int i = 0; i < ls.length(); i++) {
                    JSONObject l = ls.optJSONObject(i);
                    if (l == null || diasDesde(l.optString("f")) < 7) continue;
                    if (faltan == 0) ruta = l.optString("r", "datos");
                    if (faltan < 3) nombres.append(nombres.length() == 0 ? "" : ", ").append(l.optString("n"));
                    faltan++;
                }
                if (faltan > 0) {
                    String x = prot ? b.optString("xp", "") : b.optString("x", "").replace("{0}", nombres.toString());
                    notificar(c, CANAL, 91002, b.optString("t", "Aquapp"), x, faltan == 1 ? ruta : "datos");
                }
            }
            long sig = proximaHora(b.optString("h", "07:00"), b.optInt("dia", 1), ahora + 30_000);
            if (sig > 0) prox = Math.min(prox, sig);
        }

        // Resumen semanal
        JSONObject s = d.optJSONObject("resumen");
        if (s != null && s.optBoolean("on")) {
            long m = proximaHora(s.optString("h", "07:00"), s.optInt("dia", 1), ultima);
            if (m > 0 && m <= ahora + 30_000 && ahora - m < 6 * HORA && !s.optString("x").isEmpty()) {
                notificar(c, CANAL, 91003, s.optString("t", "Aquapp"), prot ? s.optString("xp", "") : s.optString("x"), "datos");
            }
            long sig = proximaHora(s.optString("h", "07:00"), s.optInt("dia", 1), ahora + 30_000);
            if (sig > 0) prox = Math.min(prox, sig);
        }

        // Copia de seguridad
        JSONObject k = d.optJSONObject("copia");
        if (k != null && k.optBoolean("on") && k.optInt("dias", 0) > 0) {
            long m = proximaHora(k.optString("h", "10:00"), -1, ultima);
            if (m > 0 && m <= ahora + 30_000 && ahora - m < 6 * HORA) {
                long ult = k.optLong("ult", 0), aviso = p.getLong("copiaAviso", 0);
                if (ahora - ult > k.optInt("dias") * DIA && ahora - aviso > 6 * DIA) {
                    notificar(c, CANAL, 91004, k.optString("t", "Aquapp"), k.optString("x"), "ajustes");
                    p.edit().putLong("copiaAviso", ahora).commit();
                }
            }
            long sig = proximaHora(k.optString("h", "10:00"), -1, ahora + 30_000);
            if (sig > 0) prox = Math.min(prox, sig);
        }

        // Volver a medir el agua
        JSONArray ag = d.optJSONArray("agua");
        if (ag != null) for (int i = 0; i < ag.length(); i++) {
            JSONObject a = ag.optJSONObject(i);
            if (a == null) continue;
            long w = a.optLong("w", 0);
            if (w > ultima && w <= ahora + 30_000 && ahora - w < 6 * HORA) {
                notificar(c, CANAL_AGUA, 91100 + (int) (Math.abs(a.optLong("id", i)) % 800), a.optString("t", "Aquapp"),
                        prot ? a.optString("xp", "") : a.optString("x", ""), a.optString("r", "datos"));
            } else if (w > ahora + 30_000) {
                prox = Math.min(prox, w);
            }
        }
        p.edit().putLong("ultima", ahora + 30_000).commit();
        programarAlarma(c, prox == Long.MAX_VALUE ? -1 : prox);
    }

    static void programarAlarma(Context c, long cuando) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        Intent i = new Intent(c, AvisoReceiver.class);
        i.setAction(AvisoReceiver.ACCION);
        PendingIntent pi = PendingIntent.getBroadcast(c, 6100, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        am.cancel(pi);
        if (cuando < 0) return;
        try {
            // Alarma no exacta: no pide permisos especiales y puede llegar unos minutos tarde.
            if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, cuando, pi);
            else am.set(AlarmManager.RTC_WAKEUP, cuando, pi);
        } catch (Exception e) {
            try {
                am.set(AlarmManager.RTC_WAKEUP, cuando, pi);
            } catch (Exception ignored) {
            }
        }
    }

    /** Programa todo de nuevo con los datos que mandó la app. */
    static void programar(Context c) {
        // Se conserva la última revisión para no saltarse un aviso que tocaba mientras el celular estaba apagado
        // o la hora cambió hacia adelante. Si el reloj se atrasó, se empieza desde ahora.
        SharedPreferences p = prefs(c);
        long ahora = System.currentTimeMillis(), u = p.getLong("ultima", -1);
        if (u < 0 || u > ahora + 60_000) p.edit().putLong("ultima", ahora).commit();
        revisar(c);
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
            NotificationChannel ch = new NotificationChannel(CANAL, txt(c, "canal", "Recordatorios del cultivo"), NotificationManager.IMPORTANCE_DEFAULT);
            ch.setDescription(txt(c, "canalD", "Registro diario, biometría, resumen semanal y copia de seguridad"));
            nm.createNotificationChannel(ch);
        }
        if (nm.getNotificationChannel(CANAL_AGUA) == null) {
            NotificationChannel ch = new NotificationChannel(CANAL_AGUA, txt(c, "canalA", "Calidad del agua"), NotificationManager.IMPORTANCE_HIGH);
            ch.setDescription(txt(c, "canalAD", "Volver a medir cuando un registro salió fuera de rango"));
            nm.createNotificationChannel(ch);
        }
    }

    /** Muestra una notificación; tocarla abre Aquapp en la sección indicada. */
    static void notificar(Context c, String canal, int id, String titulo, String texto, String ruta) {
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null || !permitidas(c) || texto == null || texto.isEmpty()) return;
        canales(c);
        Intent abrir = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        PendingIntent pi = null;
        if (abrir != null) {
            abrir.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
            if (ruta != null && !ruta.isEmpty()) abrir.putExtra(WidgetPlugin.EXTRA, ruta);
            pi = PendingIntent.getActivity(c, 6200 + Math.abs(id % 800), abrir, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        }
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
