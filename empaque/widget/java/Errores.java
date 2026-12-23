package co.misfinanzas.app;

import android.content.ContentValues;
import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/**
 * Si la app se cierra por un error, guarda qué pasó (en la app y en Descargas como Qullqi-error-…txt)
 * para poder arreglarlo. Si se cerró dos veces en pocos minutos, la próxima vez abre en modo seguro:
 * sin widget ni avisos del celular, para que se pueda usar y copiar el error.
 */
final class Errores {

    private static final String PREFS = "misfinanzas_errores";
    private static final long VENTANA = 10L * 60 * 1000;
    private static boolean instalado = false;

    private Errores() {}

    static synchronized void instalar(Context c) {
        if (instalado) return;
        instalado = true;
        final Context app = c.getApplicationContext() != null ? c.getApplicationContext() : c;
        final Thread.UncaughtExceptionHandler antes = Thread.getDefaultUncaughtExceptionHandler();
        Thread.setDefaultUncaughtExceptionHandler((hilo, e) -> {
            try {
                guardar(app, e, true);
            } catch (Throwable ignored) {
            }
            if (antes != null) antes.uncaughtException(hilo, e);
        });
    }

    /** Error que no cerró la app (se atrapó), para poder verlo después. */
    static void nota(Context c, Throwable e) {
        try {
            guardar(c, e, false);
        } catch (Throwable ignored) {
        }
    }

    private static void guardar(Context c, Throwable e, boolean cierre) {
        StringWriter sw = new StringWriter();
        e.printStackTrace(new PrintWriter(sw));
        String ver = "";
        try {
            ver = c.getPackageManager().getPackageInfo(c.getPackageName(), 0).versionName;
        } catch (Exception ignored) {
        }
        String fecha = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US).format(new Date());
        String txt = "Qullqi " + ver + " · " + fecha + (cierre ? " · la app se cerró" : " · error atrapado") + "\n"
                + Build.MANUFACTURER + " " + Build.MODEL + " · Android " + Build.VERSION.RELEASE + " (API " + Build.VERSION.SDK_INT + ")\n\n"
                + sw;
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        SharedPreferences.Editor ed = p.edit().putString("ultimo", txt.length() > 12000 ? txt.substring(0, 12000) : txt);
        if (cierre) {
            long ahora = System.currentTimeMillis(), prev = p.getLong("cierre1", 0);
            ed.putLong("cierre2", prev).putLong("cierre1", ahora);
        }
        ed.commit();
        if (cierre) aDescargas(c, txt);
    }

    private static void aDescargas(Context c, String txt) {
        String nombre = "Qullqi-error-" + new SimpleDateFormat("yyyyMMdd-HHmmss", Locale.US).format(new Date()) + ".txt";
        byte[] b = txt.getBytes(StandardCharsets.UTF_8);
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, nombre);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "text/plain");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                Uri u = c.getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                if (u == null) return;
                try (OutputStream o = c.getContentResolver().openOutputStream(u)) {
                    if (o != null) o.write(b);
                }
            } else {
                File d = c.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                if (d != null && (d.exists() || d.mkdirs())) try (FileOutputStream o = new FileOutputStream(new File(d, nombre))) {
                    o.write(b);
                }
            }
        } catch (Throwable ignored) {
        }
    }

    static String ultimo(Context c) {
        return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("ultimo", "");
    }

    /** Se cerró dos veces en los últimos minutos: abrir sin lo nativo del widget y los avisos. */
    static boolean modoSeguro(Context c) {
        SharedPreferences p = c.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long ahora = System.currentTimeMillis(), a = p.getLong("cierre1", 0), b = p.getLong("cierre2", 0);
        return a > 0 && b > 0 && ahora - b < VENTANA;
    }

    static void limpiar(Context c) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().clear().commit();
    }
}
