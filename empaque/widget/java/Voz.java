package co.misfinanzas.app;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Entiende frases como "gasté 20 mil en transporte", "me pagaron 2 millones de salario"
 * o "borra el último gasto". Todo pasa en el celular: no se envía nada a internet.
 */
final class Voz {
    private Voz() {}

    private static final String[] BORRAR = {"borra", "borrar", "borre", "borres", "elimina", "eliminar", "elimine",
            "quita", "quitar", "quite", "deshaz", "deshacer", "anula", "anular", "anule"};
    private static final String[] INGRESO = {"recibi", "recibo", "recibimos", "pagaron", "pagan", "consignaron",
            "llego", "entro", "entraron", "cobre", "gane", "ganamos", "ingreso", "ingresos", "vendi", "vendimos",
            "salario", "sueldo", "nomina", "quincena", "honorarios"};
    private static final String[] GASTO = {"gaste", "gasto", "gastos", "gastamos", "pague", "pagamos", "pago", "compre",
            "compramos", "egreso", "egresos", "cobraron", "invite", "mercado"};
    private static final String[] VERBOS = {"anota", "anotar", "anote", "registra", "registrar", "registre", "agrega",
            "agregar", "agregue", "pon", "poner", "apunta", "apuntar", "me", "hoy", "ayer", "anteayer", "antier"};
    private static final String[] RELLENO = {"en", "de", "del", "por", "para", "el", "la", "los", "las", "un", "una",
            "unos", "unas", "y", "a", "al", "que", "mi", "mis", "con", "lo", "pesos", "peso", "plata", "valor",
            "movimiento", "ultimo", "ultima"};

    /** Palabras clave por categoría. La primera palabra es el nombre de la categoría sin tildes. */
    private static final String[][] CATEGORIAS = {
            {"transporte", "taxi", "uber", "didi", "cabify", "indriver", "bus", "buseta", "transmilenio", "metro",
                    "sitp", "gasolina", "combustible", "pasaje", "pasajes", "parqueadero", "parqueo", "peaje", "moto", "carro", "tanqueada"},
            {"alimentacion", "comida", "almuerzo", "almuerzos", "desayuno", "cena", "comer", "mercado", "supermercado",
                    "restaurante", "cafe", "domicilio", "domicilios", "rappi", "panaderia", "fruta", "frutas", "onces", "mecato"},
            {"vivienda", "arriendo", "arrendamiento", "alquiler", "renta", "hipoteca", "administracion", "casa", "apartamento"},
            {"salud", "medico", "medicina", "medicinas", "medicamento", "medicamentos", "farmacia", "drogueria", "eps",
                    "cita", "odontologo", "dentista", "examen", "examenes", "gimnasio", "prepagada"},
            {"educacion", "colegio", "universidad", "curso", "cursos", "libro", "libros", "matricula", "pension", "clase", "clases", "semestre"},
            {"servicios", "luz", "agua", "gas", "internet", "celular", "telefono", "plan", "energia", "netflix", "spotify",
                    "streaming", "factura", "recibo"},
            {"ocio", "cine", "fiesta", "rumba", "viaje", "paseo", "salida", "bar", "cerveza", "cervezas", "trago", "tragos",
                    "concierto", "juego", "juegos", "regalo", "ropa", "zapatos"},
            {"salario", "salario", "sueldo", "nomina", "quincena", "prima"},
            {"honorarios", "honorarios", "freelance", "consultoria", "asesoria", "proyecto", "cliente"},
            {"ventas", "venta", "ventas", "vendi", "vendimos"},
    };

    private static final Map<String, Integer> NUM = new HashMap<>();
    static {
        String[] u = {"cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once",
                "doce", "trece", "catorce", "quince", "dieciseis", "diecisiete", "dieciocho", "diecinueve", "veinte",
                "veintiuno", "veintidos", "veintitres", "veinticuatro", "veinticinco", "veintiseis", "veintisiete",
                "veintiocho", "veintinueve"};
        for (int i = 0; i < u.length; i++) NUM.put(u[i], i);
        NUM.put("un", 1);
        NUM.put("una", 1);
        NUM.put("veintiun", 21);
        String[] d = {"treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"};
        for (int i = 0; i < d.length; i++) NUM.put(d[i], 30 + 10 * i);
        NUM.put("cien", 100);
        NUM.put("ciento", 100);
        String[] c = {"doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos",
                "ochocientos", "novecientos"};
        for (int i = 0; i < c.length; i++) NUM.put(c[i], 200 + 100 * i);
        for (String x : c) NUM.put(x.replace("os", "as"), NUM.get(x));
    }

    static String sinTildes(String s) {
        return Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT);
    }

    private static boolean esta(String[] l, String w) {
        for (String x : l) if (x.equals(w)) return true;
        return false;
    }

    /** Lee "20.000", "1.234,56", "12,5" o "1500". Devuelve NaN si no es un número. */
    static double cifra(String s) {
        if (!s.matches("[0-9][0-9.,]*")) return Double.NaN;
        s = s.replaceAll("[.,]+$", "");
        int ult = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
        try {
            if (ult < 0) return Double.parseDouble(s);
            char sep = s.charAt(ult);
            String dec = s.substring(ult + 1);
            boolean repetido = s.indexOf(sep) != ult;
            boolean mezclado = s.indexOf('.') >= 0 && s.indexOf(',') >= 0;
            if (repetido || (!mezclado && dec.length() == 3)) return Double.parseDouble(s.replaceAll("[.,]", ""));
            String ent = s.substring(0, ult).replaceAll("[.,]", "");
            return Double.parseDouble((ent.isEmpty() ? "0" : ent) + "." + dec);
        } catch (NumberFormatException x) {
            return Double.NaN;
        }
    }

    /**
     * @param cg categorías de egresos de la app
     * @param ci categorías de ingresos de la app
     * @param monedaBase moneda del país elegido en la app
     */
    static JSONObject interpretar(String texto, String[] cg, String[] ci, String monedaBase) {
        String original = texto == null ? "" : texto.trim();
        // Separa cifras pegadas a letras o símbolos: "$20mil" -> "20 mil".
        String limpio = original.toLowerCase(Locale.ROOT)
                .replaceAll("[$€¿?¡!\"“”]", " ")
                .replaceAll("(\\d)([a-záéíóúñ])", "$1 $2")
                .replaceAll("([a-záéíóúñ])(\\d)", "$1 $2")
                .replaceAll("[;:]", " ");
        String[] crudo = limpio.trim().isEmpty() ? new String[0] : limpio.trim().split("\\s+");
        List<String> tok = new ArrayList<>();
        List<String> nor = new ArrayList<>();
        for (String t : crudo) {
            String c = t.replaceAll("^[.,]+|[.,]+$", "");
            if (c.isEmpty()) continue;
            if (c.matches("[0-9].*") && !c.matches("[0-9][0-9.,]*")) c = c.replaceAll("[^0-9.,]", "");
            tok.add(c);
            nor.add(sinTildes(c));
        }
        int n = tok.size();
        boolean[] usado = new boolean[n];

        // Qué quiere hacer.
        boolean borrar = false;
        String tipo = "";
        int posTipo = Integer.MAX_VALUE;
        for (int i = 0; i < n; i++) {
            String w = nor.get(i);
            if (esta(BORRAR, w)) { borrar = true; usado[i] = true; }
            boolean ing = esta(INGRESO, w), gas = esta(GASTO, w);
            if (w.equals("pago") && i > 0 && nor.get(i - 1).equals("me")) { ing = true; gas = false; }
            if ((ing || gas) && i < posTipo) {
                // "salario", "honorarios", "mercado" y "recibo" también nombran la categoría: no se borran de la nota todavía.
                tipo = ing ? "ingreso" : "gasto";
                posTipo = i;
            }
            if ((ing || gas) && !esta(new String[] {"salario", "sueldo", "nomina", "quincena", "honorarios", "mercado"}, w)) usado[i] = true;
            if (esta(VERBOS, w)) usado[i] = true;
        }

        // Cuánto.
        double monto = 0;
        int ini = -1, fin = -1;
        double total = 0, actual = 0, ultMult = 1;
        boolean hay = false;
        for (int i = 0; i < n; i++) {
            String w = nor.get(i);
            double v = cifra(w);
            Integer palabra = NUM.get(w);
            boolean mil = w.equals("mil") || w.equals("k") || w.equals("luca") || w.equals("lucas") || w.equals("lukas");
            boolean millon = w.equals("millon") || w.equals("millones") || w.equals("palo") || w.equals("palos") || w.equals("melon") || w.equals("melones");
            boolean medio = hay && (w.equals("medio") || w.equals("media"));
            boolean y = hay && w.equals("y") && i + 1 < n && (NUM.containsKey(nor.get(i + 1)) || nor.get(i + 1).equals("medio") || !Double.isNaN(cifra(nor.get(i + 1))));
            if (!Double.isNaN(v)) {
                if (hay && actual > 0 && ultMult == 1) break; // dos cifras seguidas: se queda con la primera
                actual += v;
                ultMult = 1;
            } else if (palabra != null && !(palabra <= 1 && !hay && i + 1 < n && !(NUM.containsKey(nor.get(i + 1))
                    || nor.get(i + 1).startsWith("mil") || nor.get(i + 1).startsWith("millon") || nor.get(i + 1).startsWith("palo")))) {
                // "un" o "una" solos ("un taxi") no son cifras.
                actual += palabra;
                ultMult = 1;
            } else if (hay && mil) {
                actual = (actual == 0 ? 1 : actual) * 1000;
                total += actual;
                actual = 0;
                ultMult = 1000;
            } else if (!hay && mil && (w.equals("mil"))) {
                actual = 1000; // "mil pesos"
                total += actual;
                actual = 0;
                ultMult = 1000;
            } else if (hay && millon) {
                total = (total + (actual == 0 ? 1 : actual)) * 1_000_000;
                actual = 0;
                ultMult = 1_000_000;
            } else if (medio) {
                total += ultMult > 1 ? ultMult / 2 : 0.5;
            } else if (y) {
                // conector dentro de la cifra
            } else if (hay) {
                break;
            } else {
                continue;
            }
            if (!hay) ini = i;
            hay = true;
            fin = i;
        }
        if (hay) {
            monto = total + actual;
            for (int i = ini; i <= fin; i++) usado[i] = true;
        }

        // En qué moneda.
        String moneda = monedaBase == null || monedaBase.isEmpty() ? "COP" : monedaBase;
        for (int i = 0; i < n; i++) {
            String w = nor.get(i);
            String m = null;
            if (w.startsWith("dolar") || w.equals("usd") || w.equals("verdes")) m = "USD";
            else if (w.equals("euro") || w.equals("euros") || w.equals("eur")) m = "EUR";
            else if (w.equals("pesos") || w.equals("peso") || w.equals("cop")) m = monedaBase;
            if (m != null) {
                moneda = m;
                usado[i] = true;
            }
        }

        // Cuándo.
        int dias = 0;
        for (int i = 0; i < n; i++) {
            String w = nor.get(i);
            if (w.equals("ayer")) dias = -1;
            else if (w.equals("anteayer") || w.equals("antier")) dias = -2;
            else if (w.equals("antes") && i > 0 && nor.get(i - 1).equals("ayer")) { dias = -2; usado[i] = true; }
        }

        // Categoría.
        String[] lista = "ingreso".equals(tipo) ? ci : cg;
        String cat = "", catNor = "";
        boolean explicita = false;
        buscar:
        for (int i = 0; i < n; i++) {
            String w = nor.get(i);
            for (String[] c : CATEGORIAS) {
                for (int k = 1; k < c.length; k++) {
                    if (w.equals(c[k]) || w.equals(c[0])) {
                        String en = enLista(c[0], tipo.isEmpty() ? concat(cg, ci) : lista);
                        if (en == null && tipo.isEmpty()) continue;
                        if (en == null) continue;
                        cat = en;
                        catNor = sinTildes(en);
                        explicita = true;
                        if (tipo.isEmpty()) tipo = esta(ci, en) ? "ingreso" : "gasto";
                        break buscar;
                    }
                }
            }
            // Categorías propias con el mismo nombre.
            for (String c : (tipo.isEmpty() ? concat(cg, ci) : lista)) {
                if (sinTildes(c).equals(w)) {
                    cat = c;
                    catNor = w;
                    explicita = true;
                    break buscar;
                }
            }
        }
        if (tipo.isEmpty() && !borrar) tipo = "gasto";
        if (!explicita) {
            lista = "ingreso".equals(tipo) ? ci : cg;
            cat = lista.length > 0 ? lista[lista.length - 1] : "";
            for (String c : lista) if (sinTildes(c).startsWith("otros")) cat = c;
        }

        // Nota: lo que queda de la frase sin verbos, cifra ni moneda.
        StringBuilder nota = new StringBuilder();
        int a = 0, b = n - 1;
        while (a <= b && (usado[a] || esta(RELLENO, nor.get(a)))) a++;
        while (b >= a && (usado[b] || esta(RELLENO, nor.get(b)))) b--;
        for (int i = a; i <= b; i++) {
            if (usado[i]) continue;
            if (nota.length() > 0) nota.append(' ');
            nota.append(tok.get(i));
        }
        String nt = nota.toString().trim();
        if (sinTildes(nt).equals(catNor)) nt = "";
        if (nt.length() > 80) nt = nt.substring(0, 80);
        if (!nt.isEmpty()) nt = nt.substring(0, 1).toUpperCase(Locale.ROOT) + nt.substring(1);

        JSONObject o = new JSONObject();
        try {
            o.put("accion", borrar ? "borrar" : "agregar")
                    .put("tipo", tipo)
                    .put("monto", Math.round(monto * 100) / 100.0)
                    .put("moneda", moneda)
                    .put("cat", cat)
                    .put("catExplicita", explicita)
                    .put("nota", borrar ? "" : nt)
                    .put("dias", dias)
                    .put("texto", original);
        } catch (JSONException e) {
            // no pasa con valores simples
        }
        return o;
    }

    private static String enLista(String claveSinTildes, String[] lista) {
        for (String c : lista) if (sinTildes(c).equals(claveSinTildes)) return c;
        return null;
    }

    private static String[] concat(String[] a, String[] b) {
        String[] r = new String[a.length + b.length];
        System.arraycopy(a, 0, r, 0, a.length);
        System.arraycopy(b, 0, r, a.length, b.length);
        return r;
    }
}
