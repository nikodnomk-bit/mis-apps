package co.misfinanzas.app;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.os.Bundle;
import android.speech.RecognizerIntent;
import android.widget.Toast;
import androidx.appcompat.app.AppCompatActivity;
import java.util.ArrayList;
import org.json.JSONArray;
import org.json.JSONObject;

/**
 * Botón de micrófono del widget: escucha con el reconocedor de voz de Android, entiende la frase
 * en el celular y abre la ventana de anotar con los datos puestos para que los confirmes.
 */
public class VozActivity extends AppCompatActivity {

    private static final int PEDIDO = 7;

    static Intent intento(String idioma) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, idioma);
        i.putExtra(RecognizerIntent.EXTRA_PROMPT, Idioma.t("Di por ejemplo: gasté 20 mil en transporte"));
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
        return i;
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (b != null) return; // ya está escuchando
        JSONObject cfg = WidgetDatos.config(this);
        Idioma.fijar(cfg.optString("lang", "es"));
        try {
            startActivityForResult(intento(cfg.optString("loc", "es-CO")), PEDIDO);
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, Idioma.t("Este celular no tiene reconocimiento de voz. Instala o activa la app de Google."), Toast.LENGTH_LONG).show();
            finish();
        }
    }

    @Override
    protected void onActivityResult(int pedido, int resultado, Intent datos) {
        super.onActivityResult(pedido, resultado, datos);
        if (pedido != PEDIDO) return;
        String texto = "";
        if (resultado == RESULT_OK && datos != null) {
            ArrayList<String> l = datos.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (l != null && !l.isEmpty() && l.get(0) != null) texto = l.get(0);
        }
        if (texto.isEmpty()) {
            finish();
            return;
        }
        JSONObject cfg = WidgetDatos.config(this);
        JSONObject o = Voz.interpretar(texto, lista(cfg.optJSONArray("cg"), AnotarActivity.CG),
                lista(cfg.optJSONArray("ci"), AnotarActivity.CI), cfg.optString("cur", "COP"));
        if ("borrar".equals(o.optString("accion"))) {
            Toast.makeText(this, Idioma.t("Para borrar por voz, abre Mis finanzas y usa Dictar en Registro."), Toast.LENGTH_LONG).show();
            finish();
            return;
        }
        Intent i = new Intent(this, AnotarActivity.class);
        i.putExtra(AnotarActivity.EXTRA_TIPO, "ingreso".equals(o.optString("tipo")) ? "ingreso" : "gasto");
        i.putExtra(AnotarActivity.EXTRA_VOZ, o.toString());
        startActivity(i);
        finish();
    }

    private static String[] lista(JSONArray a, String[] def) {
        if (a == null || a.length() == 0) return def;
        String[] r = new String[a.length()];
        for (int i = 0; i < a.length(); i++) r[i] = a.optString(i);
        return r;
    }
}
