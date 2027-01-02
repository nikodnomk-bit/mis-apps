package co.misnoticias.app;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.content.SharedPreferences;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Con la app cerrada, cada 2 horas más o menos (cuando Android lo permite y hay internet) busca en Google Noticias
 * (gratis, sin clave) las palabras de cada alerta. Si aparece una noticia nueva que las nombra en el título, avisa.
 * La primera vez que ve una alerta solo anota lo que ya existe, para no avisar de noticias viejas.
 */
public class AlertasJob extends JobService {

    static final int ID = 5300;

    static void programar(Context c, boolean hayAlertas) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;
        if (!hayAlertas) {
            js.cancel(ID);
            return;
        }
        for (JobInfo j : js.getAllPendingJobs()) if (j.getId() == ID) return;
        JobInfo.Builder b = new JobInfo.Builder(ID, new ComponentName(c, AlertasJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(2L * 60 * 60 * 1000)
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
            try {
                revisar(getApplicationContext());
            } catch (Exception ignored) {
            }
            jobFinished(p, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) {
        return true;
    }

    static final class Nota {
        String t, u, f;
    }

    static synchronized void revisar(Context c) {
        JSONObject d = Avisos.datos(c);
        JSONArray al = d.optJSONArray("al");
        JSONObject cfg = d.optJSONObject("cfg");
        if (al == null || cfg == null) return;
        SharedPreferences p = Avisos.prefs(c);
        for (int i = 0; i < al.length(); i++) {
            JSONObject a = al.optJSONObject(i);
            if (a == null || a.optString("q").isEmpty()) continue;
            String clave = "visto_" + a.optLong("id");
            Set<String> visto = new HashSet<>(p.getStringSet(clave, new HashSet<>()));
            boolean primera = !p.contains(clave);
            List<Nota> notas;
            try {
                notas = buscar(a.optString("q"), a.optString("hl", cfg.optString("hl", "es-419")),
                        a.optString("gl", cfg.optString("gl", "CO")), a.optString("ceid", cfg.optString("ceid", "CO:es-419")));
            } catch (Exception e) {
                continue;
            }
            JSONArray pal = a.optJSONArray("pal");
            List<Nota> nuevas = new ArrayList<>();
            for (Nota n : notas) {
                if (!coincide(n.t, pal) || visto.contains(n.u)) continue;
                visto.add(n.u);
                nuevas.add(n);
            }
            if (visto.size() > 300) {
                Set<String> v = new HashSet<>();
                for (Nota n : notas) if (visto.contains(n.u)) v.add(n.u);
                visto = v;
            }
            p.edit().putStringSet(clave, visto).commit();
            if (primera || nuevas.isEmpty()) continue;
            StringBuilder sb = new StringBuilder();
            for (int k = 0; k < Math.min(3, nuevas.size()); k++)
                sb.append(k == 0 ? "" : "\n").append("• ").append(nuevas.get(k).t).append(nuevas.get(k).f.isEmpty() ? "" : " (" + nuevas.get(k).f + ")");
            if (nuevas.size() > 3) sb.append("\n").append(Avisos.t(c, "y " + (nuevas.size() - 3) + " más en la app",
                    "and " + (nuevas.size() - 3) + " more in the app", "e mais " + (nuevas.size() - 3) + " no app"));
            Avisos.notificar(c, Avisos.CANAL_AL, 300000 + (int) (a.optLong("id") % 100000),
                    Avisos.t(c, "Alerta: ", "Alert: ", "Alerta: ") + a.optString("n"), sb.toString(),
                    nuevas.size() == 1 ? nuevas.get(0).u : "");
        }
    }

    static String norm(String s) {
        String x = Normalizer.normalize(s == null ? "" : s.toLowerCase(), Normalizer.Form.NFD);
        return x.replaceAll("\\p{M}", "");
    }

    /** El título debe nombrar todas las palabras clave de la alerta (sin importar tildes ni mayúsculas). */
    static boolean coincide(String titulo, JSONArray pal) {
        if (pal == null || pal.length() == 0) return true;
        String t = norm(titulo);
        for (int i = 0; i < pal.length(); i++) {
            String w = norm(pal.optString(i)).trim();
            if (!w.isEmpty() && !t.contains(w)) return false;
        }
        return true;
    }

    static List<Nota> buscar(String q, String hl, String gl, String ceid) throws Exception {
        String u = "https://news.google.com/rss/search?q=" + URLEncoder.encode(q + " when:3d", "UTF-8")
                + "&hl=" + URLEncoder.encode(hl, "UTF-8") + "&gl=" + URLEncoder.encode(gl, "UTF-8") + "&ceid=" + URLEncoder.encode(ceid, "UTF-8");
        String xml = leer(u);
        List<Nota> out = new ArrayList<>();
        Matcher m = Pattern.compile("<item>(.*?)</item>", Pattern.DOTALL).matcher(xml);
        while (m.find() && out.size() < 40) {
            String it = m.group(1);
            Nota n = new Nota();
            n.t = texto(it, "title");
            n.u = texto(it, "link");
            n.f = texto(it, "source");
            if (n.t.isEmpty() || !n.u.startsWith("https://")) continue;
            if (!n.f.isEmpty() && n.t.endsWith(" - " + n.f)) n.t = n.t.substring(0, n.t.length() - n.f.length() - 3);
            out.add(n);
        }
        return out;
    }

    private static String texto(String xml, String tag) {
        Matcher m = Pattern.compile("<" + tag + "(?:\\s[^>]*)?>(.*?)</" + tag + ">", Pattern.DOTALL).matcher(xml);
        if (!m.find()) return "";
        String s = m.group(1).replace("<![CDATA[", "").replace("]]>", "");
        return s.replace("&amp;", "&").replace("&quot;", "\"").replace("&#39;", "'").replace("&lt;", "<").replace("&gt;", ">").trim();
    }

    private static String leer(String u) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection();
        h.setConnectTimeout(15000);
        h.setReadTimeout(20000);
        h.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 14) Nuntius/3");
        try (InputStream in = h.getInputStream()) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            int n;
            while ((n = in.read(b)) > 0 && o.size() < 3_000_000) o.write(b, 0, n);
            return o.toString("UTF-8");
        } finally {
            h.disconnect();
        }
    }
}
