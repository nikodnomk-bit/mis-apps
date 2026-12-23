package co.misfinanzas.app;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.text.NumberFormat;
import java.util.Currency;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Con la app cerrada, revisa por internet (más o menos cada hora, cuando el celular lo permite)
 * los precios de las alertas: dólar, euro, metales, acciones con la clave de Finnhub y productos del mercado mayorista.
 */
public class PreciosJob extends JobService {

    static final int ID = 4300;

    static void programar(Context c, boolean hayAlertas) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js == null) return;
        if (!hayAlertas) {
            js.cancel(ID);
            return;
        }
        for (JobInfo j : js.getAllPendingJobs()) if (j.getId() == ID) return;
        JobInfo.Builder b = new JobInfo.Builder(ID, new ComponentName(c, PreciosJob.class))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPeriodic(60L * 60 * 1000)
                .setPersisted(true);
        try {
            js.schedule(b.build());
        } catch (Exception e) {
            try {
                js.schedule(b.setPersisted(false).build());
            } catch (Exception e2) {
                Errores.nota(c, e2);
            }
        }
    }

    @Override
    public boolean onStartJob(JobParameters p) {
        new Thread(() -> {
            try {
                revisar(getApplicationContext());
            } catch (Throwable e) {
                Errores.nota(getApplicationContext(), e);
            }
            jobFinished(p, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) {
        return true;
    }

    static void revisar(Context c) {
        JSONObject d = Avisos.datos(c);
        JSONArray al = d.optJSONArray("al");
        JSONObject cfg = d.optJSONObject("cfg");
        if (al == null || al.length() == 0 || cfg == null) return;
        Set<String> ya = Avisos.disparadas(c);
        Map<String, Double> cache = new HashMap<>();
        JSONObject[] tasas = {null}, mercado = {null};
        for (int i = 0; i < al.length(); i++) {
            JSONObject a = al.optJSONObject(i);
            if (a == null || ya.contains(String.valueOf(a.optLong("id")))) continue;
            String k = a.optString("k");
            Double v = cache.containsKey(k) ? cache.get(k) : valor(k, cfg, tasas, mercado);
            cache.put(k, v);
            if (v == null) continue;
            double meta = a.optDouble("v", 0);
            boolean baja = "<=".equals(a.optString("op"));
            if (baja ? v <= meta : v >= meta) {
                Avisos.marcarDisparada(c, a.optLong("id"));
                String fv = dinero(v, a.optString("cur"), a.optString("loc")), fm = dinero(meta, a.optString("cur"), a.optString("loc"));
                Avisos.notificar(c, (int) (a.optLong("id") % 100000) + 200000,
                        Avisos.t(c, "Alerta de precio: ", "Price alert: ", "Alerta de preço: ") + a.optString("n"),
                        (baja ? Avisos.t(c, "Bajó a ", "Dropped to ", "Caiu para ") : Avisos.t(c, "Subió a ", "Rose to ", "Subiu para ")) + fv
                                + Avisos.t(c, " (tu alerta: ", " (your alert: ", " (seu alerta: ") + fm + ").");
            }
        }
    }

    private static Double valor(String k, JSONObject cfg, JSONObject[] tasas, JSONObject[] mercado) {
        try {
            String mon = cfg.optString("mon", "USD");
            if (k.equals("FX") || k.equals("EUR")) {
                if (k.equals("FX") && "CO".equals(cfg.optString("pais"))) {
                    JSONArray r = new JSONArray(leer("https://www.datos.gov.co/resource/32sa-8pi3.json?$order=vigenciadesde%20DESC&$limit=1"));
                    if (r.length() > 0) return r.getJSONObject(0).getDouble("valor");
                }
                if (tasas[0] == null) tasas[0] = new JSONObject(leer("https://open.er-api.com/v6/latest/USD")).getJSONObject("rates");
                double l = tasas[0].optDouble(mon, 0);
                if (l <= 0) return null;
                if (k.equals("FX")) return l;
                double e = tasas[0].optDouble("EUR", 0);
                return e > 0 ? l / e : null;
            }
            if (k.startsWith("Q:")) {
                String key = cfg.optString("fh", "");
                if (key.isEmpty()) return null;
                JSONObject q = new JSONObject(leer("https://finnhub.io/api/v1/quote?symbol=" + URLEncoder.encode(k.substring(2), "UTF-8")
                        + "&token=" + URLEncoder.encode(key, "UTF-8")));
                double v = q.optDouble("c", 0);
                return v > 0 ? v : null;
            }
            if (k.startsWith("CB:")) {
                String u = cfg.optString("cb", "");
                if (!u.startsWith("https://")) return null;
                if (mercado[0] == null) mercado[0] = new JSONObject(leer(u)).getJSONObject("days");
                String ult = null;
                for (Iterator<String> it = mercado[0].keys(); it.hasNext(); ) {
                    String f = it.next();
                    if (ult == null || f.compareTo(ult) > 0) ult = f;
                }
                if (ult == null) return null;
                double v = mercado[0].getJSONObject(ult).optDouble(k.substring(3), 0);
                return v > 0 ? v : null;
            }
            JSONObject m = new JSONObject(leer("https://api.gold-api.com/price/" + URLEncoder.encode(k, "UTF-8")));
            double v = m.optDouble("price", 0);
            return v > 0 ? v : null;
        } catch (Exception e) {
            return null;
        }
    }

    private static String dinero(double v, String cur, String loc) {
        try {
            NumberFormat f = NumberFormat.getCurrencyInstance(Locale.forLanguageTag(loc.isEmpty() ? "es-CO" : loc));
            f.setCurrency(Currency.getInstance(cur.isEmpty() ? "USD" : cur));
            f.setMaximumFractionDigits(v >= 1000 ? 0 : 2);
            return f.format(v);
        } catch (Exception e) {
            return cur + " " + v;
        }
    }

    private static String leer(String u) throws Exception {
        HttpURLConnection h = (HttpURLConnection) new URL(u).openConnection();
        h.setConnectTimeout(15000);
        h.setReadTimeout(20000);
        h.setRequestProperty("User-Agent", "MisFinanzas/2");
        try (InputStream in = h.getInputStream()) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[8192];
            int n;
            while ((n = in.read(b)) > 0 && o.size() < 6_000_000) o.write(b, 0, n);
            return o.toString("UTF-8");
        } finally {
            h.disconnect();
        }
    }
}
