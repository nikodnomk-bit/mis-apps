package co.misfinanzas.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.ContentValues;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.MediaStore;
import android.speech.RecognizerIntent;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.util.ArrayList;
import org.json.JSONArray;

/** Guardar archivos en Descargas y dictar por voz desde finanzas.html. */
@CapacitorPlugin(name = "MisFinanzasHerramientas")
public class HerramientasPlugin extends Plugin {

    static final String AUTORIDAD_SUFIJO = ".misfinanzas.archivos";

    @PluginMethod
    public void guardarArchivo(PluginCall call) {
        String nombre = call.getString("nombre", "archivo").replaceAll("[\\\\/:*?\"<>|]", "_");
        String mime = call.getString("mime", "application/octet-stream");
        byte[] datos;
        try {
            datos = Base64.decode(call.getString("datos", ""), Base64.DEFAULT);
        } catch (IllegalArgumentException e) {
            call.reject("Archivo dañado");
            return;
        }
        Context c = getContext();
        new Thread(() -> {
            try {
                JSObject r = new JSObject();
                if (Build.VERSION.SDK_INT >= 29) {
                    ContentResolver cr = c.getContentResolver();
                    ContentValues v = new ContentValues();
                    v.put(MediaStore.MediaColumns.DISPLAY_NAME, nombre);
                    v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                    v.put(MediaStore.MediaColumns.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    v.put(MediaStore.MediaColumns.IS_PENDING, 1);
                    Uri uri = cr.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v);
                    if (uri == null) throw new IOException("Sin lugar para guardar");
                    try (OutputStream o = cr.openOutputStream(uri)) {
                        if (o == null) throw new IOException("Sin lugar para guardar");
                        o.write(datos);
                    } catch (IOException e) {
                        cr.delete(uri, null, null);
                        throw e;
                    }
                    v.clear();
                    v.put(MediaStore.MediaColumns.IS_PENDING, 0);
                    cr.update(uri, v, null, null);
                    r.put("uri", uri.toString());
                    r.put("lugar", "Descargas");
                } else {
                    File dir = c.getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (dir == null) throw new IOException("Sin lugar para guardar");
                    if (!dir.exists() && !dir.mkdirs()) throw new IOException("Sin lugar para guardar");
                    File f = new File(dir, nombre);
                    try (FileOutputStream o = new FileOutputStream(f)) {
                        o.write(datos);
                    }
                    Uri uri = FileProvider.getUriForFile(c, c.getPackageName() + AUTORIDAD_SUFIJO, f);
                    r.put("uri", uri.toString());
                    r.put("lugar", "la carpeta Download de Mis finanzas");
                }
                call.resolve(r);
            } catch (Exception e) {
                call.reject("No se pudo guardar el archivo", e);
            }
        }).start();
    }

    @PluginMethod
    public void abrir(PluginCall call) {
        String u = call.getString("uri", "");
        if (!u.startsWith("content://")) {
            call.reject("Dirección no válida");
            return;
        }
        Intent i = new Intent(Intent.ACTION_VIEW);
        i.setDataAndType(Uri.parse(u), call.getString("mime", "*/*"));
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
        try {
            getContext().startActivity(i);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("sin_app");
        }
    }

    @PluginMethod
    public void escuchar(PluginCall call) {
        Idioma.desde(getContext());
        Intent i = VozActivity.intento(call.getString("idioma", "es-CO"));
        if (i.resolveActivity(getContext().getPackageManager()) == null) {
            call.reject("sin_reconocedor");
            return;
        }
        try {
            startActivityForResult(call, i, "alEscuchar");
        } catch (ActivityNotFoundException e) {
            call.reject("sin_reconocedor");
        }
    }

    @ActivityCallback
    private void alEscuchar(PluginCall call, ActivityResult r) {
        if (call == null) return;
        JSObject o = new JSObject();
        String texto = "";
        if (r.getResultCode() == Activity.RESULT_OK && r.getData() != null) {
            ArrayList<String> l = r.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (l != null && !l.isEmpty() && l.get(0) != null) texto = l.get(0);
        }
        o.put("texto", texto);
        if (!texto.isEmpty()) {
            o.put("orden", Voz.interpretar(texto, lista(call.getString("cg", "")), lista(call.getString("ci", "")),
                    call.getString("moneda", "COP")).toString());
        }
        call.resolve(o);
    }

    private static String[] lista(String json) {
        try {
            JSONArray a = new JSONArray(json);
            String[] r = new String[a.length()];
            for (int i = 0; i < a.length(); i++) r[i] = a.optString(i);
            return r;
        } catch (Exception e) {
            return new String[0];
        }
    }
}
