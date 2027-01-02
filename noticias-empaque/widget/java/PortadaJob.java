package co.misnoticias.app;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Mantiene al día el widget y el resumen diario aunque no se abra la app: más o menos cada hora, con internet,
 * baja la portada ya preparada del país (unos 12 kB) y aplica los mismos filtros de Ajustes.
 */
public class PortadaJob extends JobService {

    static final int ID = 5301;
    static final String BASE = "https://raw.githubusercontent.com/nikodnomk-bit/mis-apps/datos-v3/portada/";
    static final int MAX = 8;

    static boolean hayWidget(Context c) {
        int[] ids = AppWidgetManager.getInstance(c).getAppWidgetIds(new ComponentName(c, MisNoticiasWidget.class));
        return ids != null && ids.length > 0;
    }

    static void programar(Context c) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;
        JSONObject dig = Avisos.datos(c).optJSONObject("dig");
        if (!hayWidget(c) && (dig == null || !dig.optBoolean("on"))) {
            js.cancel(ID);
            return;
        }
        for (JobInfo j : js.getAllPendingJobs()) if (j.getId() == ID) return;
        JobInfo.Builder b = new JobInfo.Builder(ID, new ComponentName(c, PortadaJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(60L * 60 * 1000)
                .setPersisted(true);
        try {
            js.schedule(b.build());
        } catch (Exception e) {
            try {
                js.schedule(b.setPersisted(false).build());
            } catch (Exception ignored) {
            }
        }
    }

    @Override
    public boolean onStartJob(JobParameters p) {
        new Thread(() -> {
            boolean ok = false;
            try {
                ok = bajar(getApplicationContext());
            } catch (Exception ignored) {
            }
            jobFinished(p, !ok);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) {
        return true;
    }

    /** Baja la portada, la filtra y redibuja el widget. Devuelve false si no hubo internet. */
    static synchronized boolean bajar(Context c) throws Exception {
        JSONObject d = MisNoticiasWidget.datos(c);
        if (d.length() == 0) return true;   // la app aún no se ha abierto: no se sabe qué país ni qué temas
        String pais = d.optString("pais", "XX");
        if (!pais.matches("[A-Z]{2}")) pais = "XX";
        JSONObject r = new JSONObject(new String(leer(BASE + ("verif".equals(d.optString("que")) ? "verif" : pais) + ".json", 400_000), "UTF-8"));
        JSONArray items = filtrar(r.optJSONArray("noticias"), d);
        if (items.length() > 0) {
            d.put("items", items);
            d.put("hora", r.optString("actualizado"));
            MisNoticiasWidget.guardar(c, d.toString());
        }
        foto(c, d);
        MisNoticiasWidget.refrescar(c);
        return true;
    }

    private static Set<String> conjunto(JSONArray a) {
        Set<String> s = new HashSet<>();
        for (int i = 0; a != null && i < a.length(); i++) s.add(a.optString(i));
        return s;
    }

    /** Idiomas, temas, medios y palabras silenciadas de Ajustes. Primero las del idioma de la app. */
    static JSONArray filtrar(JSONArray L, JSONObject d) {
        JSONArray out = new JSONArray();
        if (L == null) return out;
        Set<String> langs = conjunto(d.optJSONArray("langs")), off = conjunto(d.optJSONArray("off")), src = conjunto(d.optJSONArray("offSrc"));
        List<String> mudas = new ArrayList<>(conjunto(d.optJSONArray("mute")));
        String propio = d.optString("lang", "es");
        for (int vuelta = 0; vuelta < 2; vuelta++) for (int i = 0; i < L.length() && out.length() < MAX; i++) {
            JSONObject n = L.optJSONObject(i);
            if (n == null || !n.optString("u").startsWith("https://")) continue;
            if (propio.equals(n.optString("lang")) != (vuelta == 0) || !langs.contains(n.optString("lang"))) continue;
            if (off.contains(n.optString("tema")) || src.contains(n.optString("f"))) continue;
            String t = " " + AlertasJob.norm(n.optString("t")).replaceAll("[^a-z0-9ñ]+", " ") + " ";
            boolean muda = false;
            for (String m : mudas) if (!m.isEmpty() && t.contains(" " + m)) muda = true;
            if (!muda) out.put(n);
        }
        return out;
    }

    static File archivoFoto(Context c) {
        return new File(c.getFilesDir(), "wg_foto.jpg");
    }

    /** Guarda reducida la foto de la primera noticia que tenga, si está encendida en Ajustes. */
    static void foto(Context c, JSONObject d) {
        File f = archivoFoto(c);
        String url = "";
        JSONArray it = d.optJSONArray("items");
        if (d.optBoolean("foto") && it != null && it.optJSONObject(0) != null) url = it.optJSONObject(0).optString("i");
        if (!url.startsWith("https://")) {
            f.delete();
            MisNoticiasWidget.prefs(c).edit().remove("foto").commit();
            return;
        }
        if (url.equals(MisNoticiasWidget.prefs(c).getString("foto", "")) && f.exists()) return;
        try {
            byte[] b = leer(url, 4_000_000);
            BitmapFactory.Options o = new BitmapFactory.Options();
            o.inJustDecodeBounds = true;
            BitmapFactory.decodeByteArray(b, 0, b.length, o);
            o.inSampleSize = Math.max(1, Integer.highestOneBit(Math.max(1, o.outWidth / 640)));
            o.inJustDecodeBounds = false;
            Bitmap x = BitmapFactory.decodeByteArray(b, 0, b.length, o);
            if (x == null || x.getWidth() < 120) throw new Exception("imagen inválida");
            try (FileOutputStream s = new FileOutputStream(f)) {
                x.compress(Bitmap.CompressFormat.JPEG, 82, s);
            }
            MisNoticiasWidget.prefs(c).edit().putString("foto", url).commit();
        } catch (Exception | OutOfMemoryError e) {
            f.delete();
            MisNoticiasWidget.prefs(c).edit().remove("foto").commit();
        }
    }

    static byte[] leer(String u, int tope) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection();
        h.setConnectTimeout(12000);
        h.setReadTimeout(15000);
        h.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) Nuntius/3.1");
        try (InputStream in = h.getInputStream()) {
            if (h.getResponseCode() != 200) throw new Exception("HTTP " + h.getResponseCode());
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            int n;
            while ((n = in.read(b)) > 0) {
                o.write(b, 0, n);
                if (o.size() > tope) throw new Exception("archivo demasiado grande");
            }
            return o.toByteArray();
        } finally {
            h.disconnect();
        }
    }
}
