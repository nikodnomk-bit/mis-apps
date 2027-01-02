package co.misnoticias.app;

import android.content.Context;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import com.getcapacitor.PluginCall;
import java.util.Locale;
import org.json.JSONArray;

/** Lee en voz alta "Lo esencial" con la voz instalada en el teléfono. */
final class Voz {

    private static TextToSpeech tts;
    private static PluginCall actual;

    private Voz() {}

    static synchronized void hablar(Context c, PluginCall call) {
        callar();
        actual = call;
        final JSONArray L;
        try {
            L = new JSONArray(call.getString("frases", "[]"));
        } catch (Exception e) {
            fin(call, "sin texto");
            return;
        }
        tts = new TextToSpeech(c.getApplicationContext(), estado -> {
            synchronized (Voz.class) {
                if (actual != call || tts == null) return;
                if (estado != TextToSpeech.SUCCESS || L.length() == 0) {
                    fin(call, "sin voz");
                    return;
                }
                tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) {}
                    @Override public void onDone(String id) {
                        if (("" + (L.length() - 1)).equals(id)) fin(call, null);
                    }
                    @Override public void onError(String id) {
                        if (("" + (L.length() - 1)).equals(id)) fin(call, "error de voz");
                    }
                });
                int dichas = 0;
                for (int i = 0; i < L.length(); i++) {
                    JSONArray f = L.optJSONArray(i);
                    if (f == null) continue;
                    String l = f.optString(0);
                    Locale loc = "en".equals(l) ? Locale.US : "pt".equals(l) ? new Locale("pt", "BR") : new Locale("es", "US");
                    int r = tts.setLanguage(loc);
                    if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) r = tts.setLanguage(new Locale(l));
                    if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                        if (i == L.length() - 1) tts.playSilentUtterance(50, TextToSpeech.QUEUE_ADD, "" + i);
                        continue;
                    }
                    String t = f.optString(1);
                    tts.speak(t.length() > 3900 ? t.substring(0, 3900) : t, TextToSpeech.QUEUE_ADD, new Bundle(), "" + i);
                    tts.playSilentUtterance(250, TextToSpeech.QUEUE_ADD, "s" + i);
                    dichas++;
                }
                if (dichas == 0) fin(call, "sin voz");
            }
        });
    }

    static synchronized void callar() {
        if (actual != null) fin(actual, null);
    }

    private static synchronized void fin(PluginCall call, String error) {
        if (actual != call) return;
        actual = null;
        if (error == null) call.resolve(); else call.reject(error);
        TextToSpeech x = tts;
        tts = null;
        if (x != null) {
            x.stop();
            x.shutdown();
        }
    }
}
