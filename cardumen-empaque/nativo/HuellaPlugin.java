package co.cardumen.app;

import android.annotation.SuppressLint;
import android.content.pm.PackageManager;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.os.Build;
import android.os.CancellationSignal;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Entrada con huella para Aquapp, con el diálogo biométrico del propio Android (API 28 o más).
 * No guarda ninguna huella ni dato: Android solo responde si la persona se identificó o no.
 *  - disponible: estado 0 = lista, 1 = sin lector, 2 = sin huellas registradas, 3 = Android anterior a 9.
 *  - verificar: muestra el diálogo; resuelve { ok: true } o rechaza si se cancela o falla.
 */
@SuppressLint("NewApi")
@CapacitorPlugin(name = "Huella")
public class HuellaPlugin extends Plugin {

    private int estado() {
        if (Build.VERSION.SDK_INT < 28) return 3;
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                BiometricManager bm = getContext().getSystemService(BiometricManager.class);
                return mapa(bm.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.BIOMETRIC_WEAK));
            }
            if (Build.VERSION.SDK_INT == 29) {
                BiometricManager bm = getContext().getSystemService(BiometricManager.class);
                return mapa(bm.canAuthenticate());
            }
            return getContext().getPackageManager().hasSystemFeature(PackageManager.FEATURE_FINGERPRINT) ? 0 : 1;
        } catch (Exception e) {
            return 1;
        }
    }

    private int mapa(int c) {
        if (c == BiometricManager.BIOMETRIC_SUCCESS) return 0;
        if (c == BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED) return 2;
        return 1;
    }

    @PluginMethod
    public void disponible(PluginCall call) {
        int e = estado();
        JSObject r = new JSObject();
        r.put("ok", e == 0);
        r.put("estado", e);
        call.resolve(r);
    }

    @PluginMethod
    public void verificar(PluginCall call) {
        if (estado() != 0 || getActivity() == null) {
            call.reject("La huella no está disponible en este teléfono", "NO_DISPONIBLE");
            return;
        }
        getActivity().runOnUiThread(() -> {
            try {
                BiometricPrompt.Builder b = new BiometricPrompt.Builder(getContext())
                    .setTitle(call.getString("titulo", "Entrar a Aquapp"))
                    .setSubtitle(call.getString("subtitulo", ""))
                    .setNegativeButton(call.getString("otro", "Usar contraseña"), getContext().getMainExecutor(),
                        (d, w) -> call.reject("Cancelado", "CANCELADO"));
                if (Build.VERSION.SDK_INT >= 30) {
                    b.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG | BiometricManager.Authenticators.BIOMETRIC_WEAK);
                }
                if (Build.VERSION.SDK_INT >= 29) b.setConfirmationRequired(false);
                b.build().authenticate(new CancellationSignal(), getContext().getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
                    @Override
                    public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult resultado) {
                        JSObject o = new JSObject();
                        o.put("ok", true);
                        call.resolve(o);
                    }

                    @Override
                    public void onAuthenticationError(int codigo, CharSequence mensaje) {
                        call.reject(String.valueOf(mensaje), "E" + codigo);
                    }
                });
            } catch (Exception e) {
                call.reject("No se pudo abrir el lector de huella", "ERROR");
            }
        });
    }
}
