package co.misfinanzas.app;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;

/**
 * Dibuja cada día del mes como en el calendario de la app: domingos en rojo, hoy con aro dorado,
 * el día elegido relleno y puntos de ingreso y egreso. Cada día es su propia imagen para poder tocarlo.
 */
final class Calendario {


    private Calendario() {}

    /** v: {ingresos, egresos} del día, o null para no mostrar puntos. alto: alto de la fila en dp. */
    static Bitmap dia(Paleta p, int d, boolean esDomingo, boolean esHoy, boolean elegido, double[] v,
            float densidad, float altoDp, float letra, String fuente, boolean recordatorio) {
        float h = Math.max(13, Math.min(40, altoDp));
        int ancho = Math.round(40 * densidad), alto = Math.round(h * densidad);
        Bitmap b = Bitmap.createBitmap(ancho, alto, Bitmap.Config.ARGB_8888);
        Canvas k = new Canvas(b);
        Paint t = new Paint(Paint.ANTI_ALIAS_FLAG);
        t.setTextAlign(Paint.Align.CENTER);
        Paint f = new Paint(Paint.ANTI_ALIAS_FLAG);
        // Fila baja: el número usa todo el alto y los puntos van a su derecha; si no, van debajo.
        boolean baja = h < 26;
        float cx = ancho / 2f, cy = alto / 2f, radio = alto * 0.49f, punto = (baja ? 1.6f : 2) * densidad;

        if (elegido) {
            f.setStyle(Paint.Style.FILL);
            f.setColor(p.acc);
            k.drawCircle(cx, cy, radio, f);
        }
        if (esHoy) {
            f.setStyle(Paint.Style.STROKE);
            f.setStrokeWidth(1.2f * densidad);
            f.setColor(p.gold);
            k.drawCircle(cx, cy, radio - 0.6f * densidad, f);
        }
        t.setTypeface(Typeface.create(fuente, elegido || esHoy ? Typeface.BOLD : Typeface.NORMAL));
        float tam = Math.min(Math.min(15 * letra, 19), h * (baja ? 0.68f : 0.5f));
        t.setTextSize(tam * densidad);
        t.setColor(elegido ? p.onacc : (esDomingo ? p.domingo : p.ink));
        float base = cy + tam * densidad * 0.36f - (baja ? 0 : 2 * densidad);
        k.drawText(String.valueOf(d), cx, base, t);

        if (recordatorio) {
            // Rombo dorado arriba a la derecha: ese día hay un recordatorio.
            f.setStyle(Paint.Style.FILL);
            f.setColor(p.gold);
            float s = (baja ? 2 : 2.6f) * densidad, rx = cx + Math.max(radio, 9 * densidad) + (baja ? 2 * densidad : -3 * densidad), ry = s + 0.5f * densidad;
            android.graphics.Path q = new android.graphics.Path();
            q.moveTo(rx, ry - s); q.lineTo(rx + s, ry); q.lineTo(rx, ry + s); q.lineTo(rx - s, ry); q.close();
            k.drawPath(q, f);
        }
        boolean hi = v != null && v[0] > 0, hg = v != null && v[1] > 0;
        if (hi || hg) {
            f.setStyle(Paint.Style.FILL);
            if (baja) {
                float px = cx + Math.max(radio, 9 * densidad) + 3 * densidad;
                if (hi) { f.setColor(p.in); k.drawCircle(px, hg ? cy - 0.5f * densidad : cy, punto, f); }
                if (hg) { f.setColor(p.out); k.drawCircle(px, hi ? cy + 3.6f * densidad : cy, punto, f); }
            } else {
                float py = cy + h * 0.3f * densidad;
                if (hi) { f.setColor(p.in); k.drawCircle(hg ? cx - 3.5f * densidad : cx, py, punto, f); }
                if (hg) { f.setColor(p.out); k.drawCircle(hi ? cx + 3.5f * densidad : cx, py, punto, f); }
            }
        }
        return b;
    }
}
