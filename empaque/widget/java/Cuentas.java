package co.misfinanzas.app;

import java.text.NumberFormat;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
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

    private static final List<String> SIN_DECIMALES = Arrays.asList("COP", "CLP", "PYG", "CRC");

    String mes, dia, acumulado, hoyIng, hoyEgr, acumIng, acumEgr, balance, deuda, inversiones, actualizado, precios;
    /** Balance general: todo lo registrado en la app. Queda en null si la app aún no lo ha mandado. */
    String general, genIng, genEgr, hora;
    /** Lo que queda del presupuesto esta semana y en el mes, y la meta de ahorro más cercana. Null si no hay. */
    String presupuesto, preMes, meta;
    boolean negativo, genNegativo, preNegativo;
    int anotaciones;
    Calendar hoy;
    /** Día del mes que se muestra abajo: el que se tocó en el calendario, o hoy. */
    int diaVisto;
    /** Movimientos del día que se muestra, en orden. */
    final List<Mov> movimientos = new ArrayList<>();

    /** Un movimiento del día: categoría y monto ya escrito en su moneda. */
    static final class Mov {
        final String cat, monto;
        final boolean gasto;

        Mov(String cat, String monto, boolean gasto) {
            this.cat = cat;
            this.monto = monto;
            this.gasto = gasto;
        }
    }
    /** Día del mes → {ingresos, egresos} en la moneda de la vista. */
    final Map<Integer, double[]> dias = new HashMap<>();
    /** Día del mes → recordatorios ("09:00 Pagar el agua") que mandó la app. */
    final Map<Integer, List<String>> recordatorios = new HashMap<>();

    private JSONObject base;
    private String vista;

    /** Devuelve null si la app aún no ha mandado cifras. */
    static Cuentas calcular(JSONObject base, JSONArray pendientes) {
        return calcular(base, pendientes, 0);
    }

    /** diaSel: día del mes tocado en el widget; 0 para hoy. */
    static Cuentas calcular(JSONObject base, JSONArray pendientes, int diaSel) {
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

        JSONObject av = mismoMes ? base.optJSONObject("av") : null;
        if (av != null) {
            java.util.Iterator<String> it = av.keys();
            while (it.hasNext()) {
                String key = it.next();
                JSONArray x = av.optJSONArray(key);
                if (x == null) continue;
                List<String> l = new ArrayList<>();
                for (int i = 0; i < x.length(); i++) {
                    JSONArray r = x.optJSONArray(i);
                    if (r != null) l.add((r.optString(0).isEmpty() ? "" : r.optString(0) + " ") + r.optString(1));
                }
                try {
                    if (!l.isEmpty()) k.recordatorios.put(Integer.parseInt(key), l);
                } catch (NumberFormatException ignored) {
                }
            }
        }

        int dHoy = hoy.get(Calendar.DAY_OF_MONTH);
        int dVer = diaSel >= 1 && diaSel <= hoy.getActualMaximum(Calendar.DAY_OF_MONTH) ? diaSel : dHoy;
        k.diaVisto = dVer;
        JSONObject mv = mismoMes ? base.optJSONObject("movs") : null;
        JSONArray lista = mv == null ? null : mv.optJSONArray(String.valueOf(dVer));
        for (int i = 0; lista != null && i < lista.length(); i++) {
            JSONArray x = lista.optJSONArray(i);
            if (x == null) continue;
            boolean g = x.optInt(0, 1) == 1;
            k.movimientos.add(new Mov(x.optString(3, ""), (g ? "−" : "+") + k.fmt(x.optDouble(1, 0), x.optString(2, k.vista)), g));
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
        JSONArray gen = base.optJSONArray("gen");
        double gi = gen == null ? 0 : gen.optDouble(0, 0), gg = gen == null ? 0 : gen.optDouble(1, 0);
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
                    // El general suma lo anotado de cualquier fecha; el resto del widget, solo lo de este mes.
                    if ("ingreso".equals(p.optString("type"))) gi += k.conv(a, p.optString("cur"));
                    else gg += k.conv(a, p.optString("cur"));
                    if (!f.startsWith(esteMes) || f.length() < 10) break;
                    int dia;
                    try {
                        dia = Integer.parseInt(f.substring(8, 10));
                    } catch (NumberFormatException e) {
                        break;
                    }
                    double[] x = k.dias.get(dia);
                    if (x == null) k.dias.put(dia, x = new double[2]);
                    boolean g = !"ingreso".equals(p.optString("type"));
                    x[g ? 1 : 0] += k.conv(a, p.optString("cur"));
                    if (dia == dVer) {
                        String cur = p.optString("cur");
                        k.movimientos.add(new Mov(p.optString("cat", ""), (g ? "−" : "+") + k.fmt(a, cur.isEmpty() ? k.vista : cur), g));
                    }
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

        double hi = 0, hg = 0, ai = 0, ag = 0;
        for (Map.Entry<Integer, double[]> e : k.dias.entrySet()) {
            if (e.getKey() > dVer) continue;
            ai += e.getValue()[0];
            ag += e.getValue()[1];
            if (e.getKey() == dVer) {
                hi = e.getValue()[0];
                hg = e.getValue()[1];
            }
        }
        k.mes = mayuscula(Idioma.mes(hoy.get(Calendar.MONTH))) + " " + hoy.get(Calendar.YEAR);
        k.dia = Idioma.dia(dVer, hoy.get(Calendar.MONTH));
        k.acumulado = Idioma.acumulado(dVer, hoy.get(Calendar.MONTH));
        k.precios = k.precios(String.format(Locale.US, "%s-%02d", esteMes, dVer));
        k.hoyIng = "+" + k.fmt(hi);
        k.hoyEgr = "−" + k.fmt(hg);
        k.acumIng = "+" + k.fmt(ai);
        k.acumEgr = "−" + k.fmt(ag);
        k.negativo = ai - ag < 0;
        k.balance = k.fmt(ai - ag);
        if (gen != null) {
            k.genIng = "+" + k.fmt(gi);
            k.genEgr = "−" + k.fmt(gg);
            k.general = k.fmt(gi - gg);
            k.genNegativo = gi - gg < 0;
        }
        k.calcularPresupuesto(mismoMes ? base.optJSONObject("pre") : null);
        JSONArray mt = base.optJSONArray("meta");
        if (mt != null && mt.length() == 2) k.meta = Idioma.t("Meta") + " " + mt.optString(0) + " · " + mt.optInt(1) + " %";
        k.deuda = k.fmt(totalDeuda);
        k.inversiones = k.fmt(totalInv);
        Calendar at = Calendar.getInstance();
        at.setTime(new Date(base.optLong("at", System.currentTimeMillis())));
        k.actualizado = Idioma.fechaCorta(at.get(Calendar.DAY_OF_MONTH), at.get(Calendar.MONTH)) + ", "
                + String.format(Locale.US, "%02d:%02d", at.get(Calendar.HOUR_OF_DAY), at.get(Calendar.MINUTE));
        boolean esHoy = at.get(Calendar.YEAR) == hoy.get(Calendar.YEAR) && at.get(Calendar.DAY_OF_YEAR) == hoy.get(Calendar.DAY_OF_YEAR);
        k.hora = esHoy ? String.format(Locale.US, "%02d:%02d", at.get(Calendar.HOUR_OF_DAY), at.get(Calendar.MINUTE))
                : Idioma.fechaCorta(at.get(Calendar.DAY_OF_MONTH), at.get(Calendar.MONTH));
        return k;
    }

    /**
     * Lo que queda por gastar esta semana, con la misma cuenta de la app: al presupuesto se le restan los gastos fijos del mes,
     * y lo que queda sin gastar antes de esta semana se reparte por igual entre los días que faltan.
     */
    private void calcularPresupuesto(JSONObject p) {
        if (p == null) return;
        int n = hoy.getActualMaximum(Calendar.DAY_OF_MONTH), d = hoy.get(Calendar.DAY_OF_MONTH), s = hoy.get(Calendar.DAY_OF_WEEK) - 1;
        int a = Math.max(1, d - s), b = Math.min(n, d + 6 - s);
        JSONObject fd = p.optJSONObject("fd");
        double antes = 0, semana = 0, total = 0;
        for (Map.Entry<Integer, double[]> e : dias.entrySet()) {
            int x = e.getKey();
            total += e.getValue()[1];
            double v = e.getValue()[1] - (fd == null ? 0 : fd.optDouble(String.valueOf(x), 0));
            if (x < a) antes += v;
            else if (x <= b) semana += v;
        }
        double cupo = Math.max(0, (p.optDouble("b", 0) - p.optDouble("f", 0) - antes) / (n - a + 1) * (b - a + 1)), resta = cupo - semana;
        preNegativo = resta < 0;
        presupuesto = fmt(Math.abs(resta));
        double mes = p.optDouble("b", 0) - total - p.optDouble("falta", 0);
        preMes = (mes < 0 ? "−" : "") + fmt(Math.abs(mes));
    }

    static String mayuscula(String s) {
        return s.isEmpty() ? s : s.substring(0, 1).toUpperCase(Locale.ROOT) + s.substring(1);
    }

    /** Título del mes actual, para cuando no hay cifras. */
    static String mesActual() {
        Calendar hoy = Calendar.getInstance();
        return mayuscula(Idioma.mes(hoy.get(Calendar.MONTH))) + " " + hoy.get(Calendar.YEAR);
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
        return fmt(a, vista);
    }

    private String fmt(double a, String moneda) {
        return fmt(a, moneda, SIN_DECIMALES.contains(moneda) ? 0 : 2);
    }

    private String fmt(double a, String moneda, int dec) {
        try {
            NumberFormat f = NumberFormat.getCurrencyInstance(Locale.forLanguageTag(base.optString("loc", "es-CO")));
            f.setCurrency(Currency.getInstance(moneda));
            f.setMinimumFractionDigits(dec);
            f.setMaximumFractionDigits(dec);
            return f.format(a);
        } catch (RuntimeException e) {
            return moneda + " " + Math.round(a);
        }
    }

    /**
     * Dólar y oro del día (yyyy-MM-dd), tal como los guardó la app. Si ese día no tiene dato se usa el
     * último anterior y se dice de qué fecha es. El widget no los busca en internet.
     */
    String precios(String dia) {
        JSONObject px = base.optJSONObject("px");
        if (px == null) return "";
        List<String> partes = new ArrayList<>();
        JSONObject u = px.optJSONObject("usd");
        if (u != null) {
            String c = u.optString("c", vista), k = u.optString("k");
            if ("tuya".equals(k)) {
                if (u.optDouble("v", 0) > 0) partes.add(Idioma.t("Dólar") + " " + fmt(u.optDouble("v"), c) + " " + Idioma.t("(tu tasa)"));
            } else {
                String[] v = buscarPrecio(u.optJSONObject("h"), dia);
                // La TRM rige hasta la siguiente (fines de semana y festivos usan la anterior): solo se aclara la fecha si es vieja.
                if (v != null) partes.add(("trm".equals(k) ? "TRM " + fmt(Double.parseDouble(v[1]), c, 0) : Idioma.t("Dólar") + " " + fmt(Double.parseDouble(v[1]), c))
                        + ("trm".equals(k) && diasEntre(v[0], dia) <= 4 ? "" : deOtroDia(v[0], dia)));
            }
        }
        String[] o = buscarPrecio(px.optJSONObject("xau"), dia);
        if (o != null) partes.add(Idioma.t("Oro") + " " + fmt(Double.parseDouble(o[1]), "USD", 0) + "/oz" + deOtroDia(o[0], dia));
        if (partes.isEmpty()) return u == null && px.optJSONObject("xau") == null ? "" : Idioma.t("Sin dólar ni oro guardados para este día");
        return String.join("  ·  ", partes);
    }

    /** {fecha, valor} del último precio guardado en o antes de ese día, o null. */
    static String[] buscarPrecio(JSONObject h, String dia) {
        if (h == null) return null;
        String mejor = null;
        java.util.Iterator<String> it = h.keys();
        while (it.hasNext()) {
            String f = it.next();
            if (f.compareTo(dia) <= 0 && (mejor == null || f.compareTo(mejor) > 0) && h.optDouble(f, 0) > 0) mejor = f;
        }
        return mejor == null ? null : new String[] {mejor, String.valueOf(h.optDouble(mejor))};
    }

    private static long diasEntre(String a, String b) {
        try {
            java.text.SimpleDateFormat f = new java.text.SimpleDateFormat("yyyy-MM-dd", Locale.US);
            return Math.round((f.parse(b).getTime() - f.parse(a).getTime()) / 86400000.0);
        } catch (java.text.ParseException | RuntimeException e) {
            return 99;
        }
    }

    private static String deOtroDia(String f, String dia) {
        if (f.equals(dia) || f.length() < 10) return "";
        try {
            return " (" + Idioma.fechaCorta(Integer.parseInt(f.substring(8, 10)), Integer.parseInt(f.substring(5, 7)) - 1) + ")";
        } catch (RuntimeException e) {
            return "";
        }
    }
}
