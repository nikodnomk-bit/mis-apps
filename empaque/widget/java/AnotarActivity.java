package co.misfinanzas.app;

import android.graphics.Typeface;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.ArrayAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.Spinner;
import android.widget.TextView;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Ventana pequeña que abre el widget para anotar sin abrir la app. */
public class AnotarActivity extends AppCompatActivity {

    static final String EXTRA_TIPO = "tipo"; // ingreso, gasto, deuda, inversion
    static final String EXTRA_VOZ = "voz"; // lo que entendió VozActivity, para confirmarlo

    static final String[] CG = {"Vivienda", "Alimentación", "Transporte", "Salud", "Educación", "Servicios", "Ocio", "Otros"};
    static final String[] CI = {"Salario", "Honorarios", "Ventas", "Otros ingresos"};
    private static final String[] IK = {"Acciones", "ETF", "CDT", "Fondo", "Cripto", "Otro"};

    private String tipo;
    private boolean alterno; // deuda: nueva deuda; inversión: actualizar valor
    private JSONObject cfg;
    private JSONObject res;
    private LinearLayout campos;
    private EditText monto, nombre, nota, tasa, cuotas, valorActual;
    private Spinner moneda, categoria, lista, tipoTasa, claseInv;
    private JSONArray conocidos;
    private int dias; // 0 hoy, -1 ayer, -2 anteayer (solo por voz)

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        tipo = getIntent().getStringExtra(EXTRA_TIPO);
        if (tipo == null) tipo = "gasto";
        cfg = WidgetDatos.config(this);
        Idioma.fijar(cfg.optString("lang", "es"));
        res = cfg.optBoolean("oculto", false) ? null : WidgetDatos.resumen(this);

        ScrollView sv = new ScrollView(this);
        LinearLayout raiz = new LinearLayout(this);
        raiz.setOrientation(LinearLayout.VERTICAL);
        raiz.setPadding(dp(22), dp(20), dp(22), dp(12));
        sv.addView(raiz);

        TextView titulo = new TextView(this);
        titulo.setText(titulo());
        titulo.setTextSize(21);
        titulo.setTypeface(Typeface.SERIF);
        raiz.addView(titulo);

        JSONObject voz = null;
        try {
            String v = getIntent().getStringExtra(EXTRA_VOZ);
            if (v != null) voz = new JSONObject(v);
        } catch (JSONException e) {
            voz = null;
        }
        if (voz != null) {
            TextView oido = new TextView(this);
            oido.setText(Idioma.t("Escuché:") + " “" + voz.optString("texto") + "”. " + Idioma.t("Revisa antes de guardar."));
            oido.setTextSize(13);
            oido.setAlpha(0.75f);
            oido.setPadding(0, dp(6), 0, 0);
            raiz.addView(oido);
            dias = Math.max(-2, Math.min(0, voz.optInt("dias", 0)));
        }

        if (tipo.equals("deuda") || tipo.equals("inversion")) {
            RadioGroup rg = new RadioGroup(this);
            rg.setOrientation(RadioGroup.HORIZONTAL);
            RadioButton a = new RadioButton(this);
            RadioButton z = new RadioButton(this);
            a.setId(View.generateViewId());
            z.setId(View.generateViewId());
            a.setText(Idioma.t(tipo.equals("deuda") ? "Pago a una deuda" : "Nueva inversión"));
            z.setText(Idioma.t(tipo.equals("deuda") ? "Nueva deuda" : "Actualizar valor"));
            rg.addView(a);
            rg.addView(z);
            rg.check(a.getId());
            rg.setPadding(0, dp(8), 0, 0);
            rg.setOnCheckedChangeListener((g, id) -> {
                alterno = id == z.getId();
                armar();
            });
            raiz.addView(rg);
        }

        campos = new LinearLayout(this);
        campos.setOrientation(LinearLayout.VERTICAL);
        raiz.addView(campos);

        TextView aviso = new TextView(this);
        aviso.setText(Idioma.t("Se guarda en tus datos cifrados la próxima vez que abras Mis finanzas."));
        aviso.setTextSize(12);
        aviso.setAlpha(0.7f);
        aviso.setPadding(0, dp(10), 0, 0);
        raiz.addView(aviso);

        LinearLayout acciones = new LinearLayout(this);
        acciones.setGravity(Gravity.END);
        acciones.setPadding(0, dp(8), 0, 0);
        Button cancelar = new Button(this, null, android.R.attr.borderlessButtonStyle);
        cancelar.setText(Idioma.t("Cancelar"));
        cancelar.setOnClickListener(v -> finish());
        Button guardar = new Button(this, null, android.R.attr.borderlessButtonStyle);
        guardar.setText(Idioma.t("Guardar"));
        guardar.setTextColor(getColor(R.color.wg_oro));
        guardar.setOnClickListener(v -> guardar());
        acciones.addView(cancelar);
        acciones.addView(guardar);
        raiz.addView(acciones);

        setContentView(sv);
        getWindow().setLayout((int) (getResources().getDisplayMetrics().widthPixels * 0.92),
                ViewGroup.LayoutParams.WRAP_CONTENT);
        armar();
        if (voz != null && monto != null) {
            double m = voz.optDouble("monto", 0);
            if (m > 0) monto.setText(m == Math.rint(m) ? String.valueOf((long) m) : String.valueOf(m).replace('.', ','));
            elegirValor(moneda, voz.optString("moneda"));
            elegirValor(categoria, voz.optString("cat"));
            if (nota != null) nota.setText(voz.optString("nota"));
            if (dias != 0) titulo.setText(titulo() + " · " + Idioma.t(dias == -1 ? "ayer" : "anteayer"));
        }
    }

    private static void elegirValor(Spinner s, String valor) {
        if (s == null || valor == null || valor.isEmpty()) return;
        String[] originales = s.getTag() instanceof String[] ? (String[]) s.getTag() : null;
        for (int i = 0; i < s.getCount(); i++) {
            String x = originales != null && i < originales.length ? originales[i] : String.valueOf(s.getItemAtPosition(i));
            if (valor.equals(x)) {
                s.setSelection(i);
                return;
            }
        }
    }

    private String titulo() {
        switch (tipo) {
            case "ingreso": return Idioma.t("Anotar ingreso");
            case "deuda": return Idioma.t("Anotar en deudas");
            case "inversion": return Idioma.t("Anotar en inversiones");
            default: return Idioma.t("Anotar egreso");
        }
    }

    /** Arma los campos según lo que se va a anotar. */
    private void armar() {
        campos.removeAllViews();
        monto = nombre = nota = tasa = cuotas = valorActual = null;
        moneda = categoria = lista = tipoTasa = claseInv = null;
        conocidos = null;
        switch (tipo) {
            case "ingreso":
            case "gasto":
                monto = numero(Idioma.t("Monto"));
                moneda = monedas();
                categoria = opciones(lista(tipo.equals("ingreso") ? "ci" : "cg", tipo.equals("ingreso") ? CI : CG), true);
                nota = texto(Idioma.t("Nota (opcional)"), 80);
                break;
            case "deuda":
                if (!alterno) {
                    elegir("deudas", Idioma.t("Nombre de la deuda, igual que en la app"));
                    monto = numero(Idioma.t("Valor del pago"));
                } else {
                    nombre = texto(Idioma.t("Nombre (ej. Crédito de libre inversión)"), 60);
                    monto = numero(Idioma.t("Valor del crédito"));
                    moneda = monedas();
                    tasa = numero(Idioma.t("Tasa de interés (%)"));
                    tipoTasa = opciones(new String[] {"Efectiva anual", "Efectiva mensual"}, true);
                    cuotas = numero(Idioma.t("Número de cuotas"));
                    cuotas.setInputType(InputType.TYPE_CLASS_NUMBER);
                }
                break;
            default:
                if (!alterno) {
                    nombre = texto(Idioma.t("Nombre (ej. Acciones Bancolombia, CDT, ETF)"), 60);
                    claseInv = opciones(lista("ik", IK), true);
                    moneda = monedas();
                    monto = numero(Idioma.t("Valor invertido"));
                    valorActual = numero(Idioma.t("Valor actual (opcional)"));
                } else {
                    elegir("inv", Idioma.t("Nombre de la inversión, igual que en la app"));
                    monto = numero(Idioma.t("Nuevo valor actual"));
                }
        }
    }

    /** Lista de deudas o inversiones si el resumen está visible; si no, un campo para escribir el nombre. */
    private void elegir(String clave, String pista) {
        JSONArray a = res != null ? res.optJSONArray(clave) : null;
        if (a != null && a.length() > 0) {
            conocidos = a;
            List<String> n = new ArrayList<>();
            for (int i = 0; i < a.length(); i++) n.add(a.optJSONObject(i).optString("name"));
            lista = opciones(n.toArray(new String[0]), false);
        } else {
            nombre = texto(pista, 60);
        }
    }

    private void guardar() {
        try {
            JSONObject o = new JSONObject();
            Date ahora = new Date();
            Date dia = new Date(ahora.getTime() + dias * 86_400_000L);
            o.put("date", new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(dia));
            o.put("time", dias == 0 ? new SimpleDateFormat("HH:mm", Locale.US).format(ahora) : "");
            double a = leer(monto);
            String resumen;

            if (tipo.equals("ingreso") || tipo.equals("gasto")) {
                if (!(a > 0)) { error(monto, Idioma.t("Escribe un monto mayor a cero.")); return; }
                o.put("k", "tx").put("type", tipo).put("amount", a).put("cur", sel(moneda))
                        .put("cat", sel(categoria)).put("note", nota.getText().toString().trim());
                resumen = Idioma.t(tipo.equals("ingreso") ? "Ingreso anotado" : "Egreso anotado");
            } else if (tipo.equals("deuda") && !alterno) {
                if (!referencia(o, "Escribe el nombre de la deuda.")) return;
                if (!(a > 0)) { error(monto, Idioma.t("Escribe el valor del pago.")); return; }
                o.put("k", "pago").put("amount", a);
                resumen = Idioma.t("Pago anotado");
            } else if (tipo.equals("deuda")) {
                String n = nombre.getText().toString().trim();
                if (n.isEmpty()) { error(nombre, Idioma.t("Escribe el nombre.")); return; }
                if (!(a > 0)) { error(monto, Idioma.t("Escribe el valor del crédito.")); return; }
                double t = leer(tasa);
                if (Double.isNaN(t)) t = 0;
                if (t < 0) { error(tasa, Idioma.t("La tasa no puede ser negativa.")); return; }
                double k = leer(cuotas);
                if (!(k >= 1)) { error(cuotas, Idioma.t("Escribe el número de cuotas.")); return; }
                o.put("k", "deuda").put("name", n).put("amount", a).put("cur", sel(moneda)).put("rate", t)
                        .put("rtype", tipoTasa.getSelectedItemPosition() == 1 ? "mensual" : "anual")
                        .put("n", Math.round(k));
                resumen = Idioma.t("Deuda anotada");
            } else if (!alterno) {
                String n = nombre.getText().toString().trim();
                if (n.isEmpty()) { error(nombre, Idioma.t("Escribe el nombre.")); return; }
                if (!(a >= 0)) { error(monto, Idioma.t("Escribe el valor invertido.")); return; }
                o.put("k", "inv").put("name", n).put("kind", sel(claseInv)).put("cur", sel(moneda)).put("cost", a);
                double v = leer(valorActual);
                if (!Double.isNaN(v)) {
                    if (v < 0) { error(valorActual, Idioma.t("Escribe un valor actual válido.")); return; }
                    o.put("value", v);
                }
                resumen = Idioma.t("Inversión anotada");
            } else {
                if (!referencia(o, "Escribe el nombre de la inversión.")) return;
                if (!(a >= 0)) { error(monto, Idioma.t("Escribe un valor actual válido.")); return; }
                o.put("k", "valor").put("value", a);
                resumen = Idioma.t("Valor anotado");
            }

            o.put("id", WidgetDatos.nuevoId(this));
            WidgetDatos.agregar(this, o);
            WidgetDatos.refrescar(this);
            Toast.makeText(this, resumen + ". " + Idioma.t("Ya se ve en el widget."), Toast.LENGTH_SHORT).show();
            finish();
        } catch (JSONException | RuntimeException e) {
            Toast.makeText(this, Idioma.t("No se pudo anotar. Inténtalo de nuevo."), Toast.LENGTH_LONG).show();
        }
    }

    /** Pone el id y el nombre de la deuda o inversión elegida. */
    private boolean referencia(JSONObject o, String falta) throws JSONException {
        if (lista != null && conocidos != null) {
            JSONObject x = conocidos.optJSONObject(lista.getSelectedItemPosition());
            if (x == null) return false;
            o.put("ref", x.optLong("id")).put("name", x.optString("name"));
            return true;
        }
        String n = nombre.getText().toString().trim();
        if (n.isEmpty()) { error(nombre, Idioma.t(falta)); return false; }
        o.put("name", n);
        return true;
    }

    /** Lee montos como 1500000, 1.500.000, 12,50 o 1,234.56. */
    static double leer(EditText e) {
        if (e == null) return Double.NaN;
        String s = e.getText().toString().replaceAll("[^0-9.,]", "");
        if (s.isEmpty()) return Double.NaN;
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

    private String[] lista(String clave, String[] def) {
        JSONArray a = cfg.optJSONArray(clave);
        if (a == null || a.length() == 0) return def;
        String[] r = new String[a.length()];
        for (int i = 0; i < a.length(); i++) r[i] = a.optString(i);
        return r;
    }

    private Spinner monedas() {
        String[] m = lista("curs", new String[] {"COP", "USD"});
        Spinner s = opciones(m, false);
        String local = cfg.optString("cur", m[0]);
        for (int i = 0; i < m.length; i++) if (m[i].equals(local)) s.setSelection(i);
        return s;
    }

    /** Lista desplegable. Con traducir, se ve en el idioma de la app pero se guarda el nombre original. */
    private Spinner opciones(String[] items, boolean traducir) {
        Spinner s = new Spinner(this);
        String[] vistos = items.clone();
        if (traducir) for (int i = 0; i < vistos.length; i++) vistos[i] = Idioma.t(vistos[i]);
        s.setTag(items);
        ArrayAdapter<String> ad = new ArrayAdapter<>(this, android.R.layout.simple_spinner_item, vistos);
        ad.setDropDownViewResource(android.R.layout.simple_spinner_dropdown_item);
        s.setAdapter(ad);
        s.setPadding(0, dp(8), 0, dp(4));
        campos.addView(s);
        return s;
    }

    private EditText numero(String pista) {
        EditText e = texto(pista, 20);
        e.setInputType(InputType.TYPE_CLASS_NUMBER | InputType.TYPE_NUMBER_FLAG_DECIMAL);
        return e;
    }

    private EditText texto(String pista, int max) {
        EditText e = new EditText(this);
        e.setHint(pista);
        e.setSingleLine(true);
        e.setFilters(new android.text.InputFilter[] {new android.text.InputFilter.LengthFilter(max)});
        campos.addView(e);
        if (campos.getChildCount() == 1) e.requestFocus();
        return e;
    }

    private static String sel(Spinner s) {
        if (s == null) return "";
        int i = s.getSelectedItemPosition();
        if (s.getTag() instanceof String[] && i >= 0 && i < ((String[]) s.getTag()).length) return ((String[]) s.getTag())[i];
        Object o = s.getSelectedItem();
        return o == null ? "" : o.toString();
    }

    private static void error(EditText e, String msg) {
        if (e == null) return;
        e.setError(msg);
        e.requestFocus();
    }

    private int dp(int v) {
        return Math.round(v * getResources().getDisplayMetrics().density);
    }
}
