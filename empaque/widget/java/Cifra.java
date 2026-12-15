package co.misfinanzas.app;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/**
 * Cifra lo que guarda el widget con una llave AES que vive en el Keystore de Android.
 * La llave nunca sale del Keystore y solo esta app puede usarla.
 */
final class Cifra {

    private static final String ALIAS = "misfinanzas_widget";
    private static final String MODO = "AES/GCM/NoPadding";

    private Cifra() {}

    private static synchronized SecretKey llave() throws Exception {
        KeyStore ks = KeyStore.getInstance("AndroidKeyStore");
        ks.load(null);
        if (ks.containsAlias(ALIAS)) {
            return ((KeyStore.SecretKeyEntry) ks.getEntry(ALIAS, null)).getSecretKey();
        }
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(ALIAS, KeyProperties.PURPOSE_ENCRYPT | KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256)
                .build());
        return g.generateKey();
    }

    /** Devuelve "iv:texto cifrado" en base64, o null si no se pudo cifrar. */
    static String cifrar(String s) {
        try {
            Cipher c = Cipher.getInstance(MODO);
            c.init(Cipher.ENCRYPT_MODE, llave());
            byte[] ct = c.doFinal(s.getBytes(StandardCharsets.UTF_8));
            return b64(c.getIV()) + ":" + b64(ct);
        } catch (Exception e) {
            return null;
        }
    }

    /** Devuelve el texto original, o null si no se pudo descifrar. */
    static String descifrar(String s) {
        if (s == null || s.isEmpty()) return null;
        int p = s.indexOf(':');
        if (p < 0) return null;
        try {
            byte[] iv = Base64.decode(s.substring(0, p), Base64.NO_WRAP);
            byte[] ct = Base64.decode(s.substring(p + 1), Base64.NO_WRAP);
            Cipher c = Cipher.getInstance(MODO);
            c.init(Cipher.DECRYPT_MODE, llave(), new GCMParameterSpec(128, iv));
            return new String(c.doFinal(ct), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return null;
        }
    }

    private static String b64(byte[] b) {
        return Base64.encodeToString(b, Base64.NO_WRAP);
    }
}
