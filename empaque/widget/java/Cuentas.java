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

    String mes, dia, acumulado, hoyIng, hoyEgr, acumIng, acumEgr, balance, deuda, inversiones, actualizado;
    boolean negativo;
    int anotaciones;
    Calendar hoy;
    /** Día del mes → {ingresos, egresos} en la moneda de la vista. */
    final Map<Integer, double[]> dias = new HashMap<>();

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
        k.hoy = hoy;
        JSONObject dd = mismoMes ? base.optJSONObject("dias") : null;
        if (dd != null) {
            java.util.Iterator<String> it = dd.keys();
            while (it.hasNext()) {
                String key = it.next();
                JSONArray x = dd.optJSONArray(key);
                try {
                    if (x != null) k.dias.put(Integer.parseInt(key), new double[] {x.optDouble(0, 0), x.optDouble(1, 0)});
                } catch (NumberFormatException ignored) {
                }
            }
        }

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
                case "tx": {
                    String f = p.optString("date");
                    if (!f.startsWith(esteMes) || f.length() < 10) break;
                    int dia;
                    try {
                        dia = Integer.parseInt(f.substring(8, 10));
                    } catch (NumberFormatException e) {
                        break;
                    }
                    double[] x = k.dias.get(dia);
                    if (x == null) k.dias.put(dia, x = new double[2]);
                    x["ingreso".equals(p.optString("type")) ? 0 : 1] += k.conv(a, p.optString("cur"));
                    break;
                }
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

        int dHoy = hoy.get(Calendar.DAY_OF_MONTH);
        double hi = 0, hg = 0, ai = 0, ag = 0;
        for (Map.Entry<Integer, double[]> e : k.dias.entrySet()) {
            if (e.getKey() > dHoy) continue;
            ai += e.getValue()[0];
            ag += e.getValue()[1];
            if (e.getKey() == dHoy) {
                hi = e.getValue()[0];
                hg = e.getValue()[1];
            }
        }
        String mesCorto = MN[hoy.get(Calendar.MONTH)];
        k.mes = mayuscula(MESES[hoy.get(Calendar.MONTH)]) + " " + hoy.get(Calendar.YEAR);
        k.dia = dHoy + " DE " + mesCorto.toUpperCase(Locale.ROOT);
        k.acumulado = "Del 1 al " + dHoy + " de " + mesCorto;
        k.hoyIng = "+" + k.fmt(hi);
        k.hoyEgr = "−" + k.fmt(hg);
        k.acumIng = "+" + k.fmt(ai);
        k.acumEgr = "−" + k.fmt(ag);
        k.negativo = ai - ag < 0;
        k.balance = k.fmt(ai - ag);
        k.deuda = k.fmt(totalDeuda);
        k.inversiones = k.fmt(totalInv);
        Calendar at = Calendar.getInstance();
        at.setTime(new Date(base.optLong("at", System.currentTimeMillis())));
        k.actualizado = at.get(Calendar.DAY_OF_MONTH) + " " + MN[at.get(Calendar.MONTH)] + ", "
                + String.format(Locale.US, "%02d:%02d", at.get(Calendar.HOUR_OF_DAY), at.get(Calendar.MINUTE));
        return k;
    }

    static String mayuscula(String s) {
        return s.isEmpty() ? s : s.substring(0, 1).toUpperCase(Locale.ROOT) + s.substring(1);
    }

    /** Título del mes actual, para cuando no hay cifras. */
    static String mesActual() {
        Calendar hoy = Calendar.getInstance();
        return mayuscula(MESES[hoy.get(Calendar.MONTH)]) + " " + hoy.get(Calendar.YEAR);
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
