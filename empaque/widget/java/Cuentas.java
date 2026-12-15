package co.misfinanzas.app;

import java.text.NumberFormat;
import java.text.SimpleDateFormat;
import java.util.Arrays;
import java.util.Calendar;
import java.util.Currency;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Cifras que muestra el widget: las que mandó la app la última vez que se abrió,
 * más lo anotado desde el widget desde entonces. Así cambian al instante.
 */
final class Cuentas {

    private static final String[] MESES = {"enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
            "agosto", "septiembre", "octubre", "noviembre", "diciembre"};
    private static final String[] MN = {"ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"};
    private static final List<String> SIN_DECIMALES = Arrays.asList("COP", "CLP", "PYG", "CRC");

    String mes, balance, ingresos, egresos, deuda, inversiones, actualizado;
    boolean negativo;
    int anotaciones;

    private JSONObject base;
    private String vista;

    /** Devuelve null si la app aún no ha mandado cifras. */
    static Cuentas calcular(JSONObject base, JSONArray pendientes) {
        if (base == null) return null;
        Cuentas k = new Cuentas();
        k.base = base;
        k.vista = base.optString("view", "COP");

        Calendar hoy = Calendar.getInstance();
        String esteMes = new SimpleDateFormat("yyyy-MM", Locale.US).format(hoy.getTime());
        boolean mismoMes = esteMes.equals(base.optString("month"));
        double ing = mismoMes ? base.optDouble("i", 0) : 0;
        double egr = mismoMes ? base.optDouble("g", 0) : 0;

        Map<Long, double[]> deudas = new HashMap<>();   // saldo en su moneda
        Map<Long, String> monedaDeuda = new HashMap<>();
        Map<Long, String> nombreDeuda = new HashMap<>();
        JSONArray d = base.optJSONArray("deudas");
        for (int i = 0; d != null && i < d.length(); i++) {
            JSONObject x = d.optJSONObject(i);
            long id = x.optLong("id");
            deudas.put(id, new double[] {x.optDouble("bal", 0)});
            monedaDeuda.put(id, x.optString("cur", k.vista));
            nombreDeuda.put(id, x.optString("name"));
        }
        Map<Long, double[]> inv = new HashMap<>();
        Map<Long, String> monedaInv = new HashMap<>();
        Map<Long, String> nombreInv = new HashMap<>();
        JSONArray v = base.optJSONArray("inv");
        for (int i = 0; v != null && i < v.length(); i++) {
            JSONObject x = v.optJSONObject(i);
            long id = x.optLong("id");
            inv.put(id, new double[] {x.optDouble("value", 0)});
            monedaInv.put(id, x.optString("cur", k.vista));
            nombreInv.put(id, x.optString("name"));
        }
        double deudaNueva = 0, invNueva = 0;

        for (int i = 0; pendientes != null && i < pendientes.length(); i++) {
            JSONObject p = pendientes.optJSONObject(i);
            if (p == null) continue;
            k.anotaciones++;
            String tipo = p.optString("k");
            double a = p.optDouble("amount", 0);
            switch (tipo) {
                case "tx":
                    if (!p.optString("date").startsWith(esteMes)) break;
                    if ("ingreso".equals(p.optString("type"))) ing += k.conv(a, p.optString("cur"));
                    else egr += k.conv(a, p.optString("cur"));
                    break;
                case "pago": {
                    Long id = buscar(p, nombreDeuda);
                    if (id != null) deudas.get(id)[0] = Math.max(0, deudas.get(id)[0] - a);
                    break;
                }
                case "deuda":
                    deudaNueva += k.conv(a, p.optString("cur"));
                    break;
                case "inv":
                    invNueva += k.conv(p.has("value") ? p.optDouble("value", 0) : p.optDouble("cost", 0), p.optString("cur"));
                    break;
                case "valor": {
                    Long id = buscar(p, nombreInv);
                    if (id != null) inv.get(id)[0] = p.optDouble("value", inv.get(id)[0]);
                    break;
                }
                default:
            }
        }

        double totalDeuda = deudaNueva, totalInv = invNueva;
        for (Map.Entry<Long, double[]> e : deudas.entrySet()) totalDeuda += k.conv(e.getValue()[0], monedaDeuda.get(e.getKey()));
        for (Map.Entry<Long, double[]> e : inv.entrySet()) totalInv += k.conv(e.getValue()[0], monedaInv.get(e.getKey()));

        double bal = ing - egr;
        k.negativo = bal < 0;
        k.mes = MESES[hoy.get(Calendar.MONTH)] + " " + hoy.get(Calendar.YEAR);
        k.balance = k.fmt(bal);
        k.ingresos = k.fmt(ing);
        k.egresos = k.fmt(egr);
        k.deuda = k.fmt(totalDeuda);
        k.inversiones = k.fmt(totalInv);
        Calendar at = Calendar.getInstance();
        at.setTime(new Date(base.optLong("at", System.currentTimeMillis())));
        k.actualizado = at.get(Calendar.DAY_OF_MONTH) + " " + MN[at.get(Calendar.MONTH)] + ", "
                + String.format(Locale.US, "%02d:%02d", at.get(Calendar.HOUR_OF_DAY), at.get(Calendar.MINUTE));
        return k;
    }

    /** La deuda o inversión a la que se refiere una anotación: por id, o por nombre. */
    private static Long buscar(JSONObject p, Map<Long, String> nombres) {
        if (p.has("ref") && nombres.containsKey(p.optLong("ref"))) return p.optLong("ref");
        String n = p.optString("name").trim();
        for (Map.Entry<Long, String> e : nombres.entrySet()) {
            if (e.getValue().trim().equalsIgnoreCase(n)) return e.getKey();
        }
        return null;
    }

    private double conv(double a, String c) {
        if (c == null || c.isEmpty() || c.equals(vista)) return a;
        JSONObject r = base.optJSONObject("rates");
        double f = r == null ? 0 : r.optDouble(c, 0), t = r == null ? 0 : r.optDouble(vista, 0);
        return (f > 0 && t > 0) ? a / f * t : a;
    }

    private String fmt(double a) {
        try {
            NumberFormat f = NumberFormat.getCurrencyInstance(Locale.forLanguageTag(base.optString("loc", "es-CO")));
            f.setCurrency(Currency.getInstance(vista));
            int dec = SIN_DECIMALES.contains(vista) ? 0 : 2;
            f.setMinimumFractionDigits(dec);
            f.setMaximumFractionDigits(dec);
            return f.format(a);
        } catch (RuntimeException e) {
            return vista + " " + Math.round(a);
        }
    }
}
