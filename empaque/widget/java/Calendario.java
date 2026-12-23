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

    /** v: {ingresos, egresos} del día, o null para no mostrar puntos. */
    static Bitmap dia(Paleta p, int d, boolean domingo, boolean esHoy, boolean elegido, double[] v,
            float densidad, boolean compacto, boolean recordatorio) {
        // compacto: filas más bajas para que el mes quepa en un widget de 3x3.
        int ancho = Math.round(40 * densidad), alto = Math.round((compacto ? 27 : 40) * densidad);
        Bitmap b = Bitmap.createBitmap(ancho, alto, Bitmap.Config.ARGB_8888);
        Canvas k = new Canvas(b);
        Paint t = new Paint(Paint.ANTI_ALIAS_FLAG);
        t.setTextAlign(Paint.Align.CENTER);
        Paint f = new Paint(Paint.ANTI_ALIAS_FLAG);
        float cx = ancho / 2f, cy = alto / 2f, radio = Math.min(ancho, alto) * 0.46f,
                punto = (compacto ? 1.7f : 2) * densidad;

        if (elegido) {
            f.setStyle(Paint.Style.FILL);
            f.setColor(p.acc);
            k.drawCircle(cx, cy, radio, f);
        }
        if (esHoy) {
            f.setStyle(Paint.Style.STROKE);
            f.setStrokeWidth(1.2f * densidad);
            f.setColor(p.gold);
            k.drawCircle(cx, cy, radio, f);
        }
        t.setTypeface(Typeface.create(Typeface.SERIF, elegido || esHoy ? Typeface.BOLD : Typeface.NORMAL));
        t.setTextSize((compacto ? 13 : 15) * densidad);
        t.setColor(elegido ? p.onacc : (domingo ? p.domingo : p.ink));
        k.drawText(String.valueOf(d), cx, cy + (compacto ? 2 : 4) * densidad, t);

        if (recordatorio) {
            // Rombo dorado arriba a la derecha: ese día hay un recordatorio.
            f.setStyle(Paint.Style.FILL);
            f.setColor(p.gold);
            float rx = cx + radio * 0.72f, ry = cy - radio * 0.72f, s = 2.6f * densidad;
            android.graphics.Path q = new android.graphics.Path();
            q.moveTo(rx, ry - s); q.lineTo(rx + s, ry); q.lineTo(rx, ry + s); q.lineTo(rx - s, ry); q.close();
            k.drawPath(q, f);
        }
        boolean hi = v != null && v[0] > 0, hg = v != null && v[1] > 0;
        if (hi || hg) {
            f.setStyle(Paint.Style.FILL);
            float py = cy + (compacto ? 8.5f : 11) * densidad;
            if (hi && hg) {
                f.setColor(p.in);
                k.drawCircle(cx - 3.5f * densidad, py, punto, f);
                f.setColor(p.out);
                k.drawCircle(cx + 3.5f * densidad, py, punto, f);
            } else {
                f.setColor(hi ? p.in : p.out);
                k.drawCircle(cx, py, punto, f);
            }
        }
        return b;
    }
}
