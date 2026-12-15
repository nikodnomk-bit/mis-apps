package co.misfinanzas.app;

import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Typeface;
import java.util.Calendar;
import java.util.Map;

/** Dibuja el mes como en el calendario de la app: domingos en rojo, hoy resaltado y puntos por día. */
final class Calendario {

    private static final String[] DIAS = {"D", "L", "M", "M", "J", "V", "S"};

    private Calendario() {}

    /** dias: día del mes → {ingresos, egresos}; null para no mostrar puntos. */
    static Bitmap dibujar(Paleta p, Calendar hoy, Map<Integer, double[]> dias, float densidad) {
        int celda = Math.round(40 * densidad), cabeza = Math.round(22 * densidad);
        Calendar c = (Calendar) hoy.clone();
        c.set(Calendar.DAY_OF_MONTH, 1);
        int primero = c.get(Calendar.DAY_OF_WEEK) - 1; // 0 = domingo
        int total = c.getActualMaximum(Calendar.DAY_OF_MONTH);
        int semanas = (primero + total + 6) / 7;
        int ancho = celda * 7, alto = cabeza + semanas * celda;

        Bitmap b = Bitmap.createBitmap(ancho, alto, Bitmap.Config.ARGB_8888);
        Canvas k = new Canvas(b);
        Paint t = new Paint(Paint.ANTI_ALIAS_FLAG);
        t.setTextAlign(Paint.Align.CENTER);

        t.setTypeface(Typeface.create(Typeface.DEFAULT, Typeface.BOLD));
        t.setTextSize(11 * densidad);
        t.setLetterSpacing(0.08f);
        for (int i = 0; i < 7; i++) {
            t.setColor(i == 0 ? p.domingo : p.mut);
            k.drawText(DIAS[i], celda * i + celda / 2f, cabeza * 0.7f, t);
        }
        t.setLetterSpacing(0);

        Paint f = new Paint(Paint.ANTI_ALIAS_FLAG);
        int dHoy = hoy.get(Calendar.DAY_OF_MONTH);
        float radio = celda * 0.43f, punto = 2 * densidad;
        for (int d = 1; d <= total; d++) {
            int pos = primero + d - 1, col = pos % 7, fila = pos / 7;
            float cx = celda * col + celda / 2f, cy = cabeza + celda * fila + celda / 2f;
            boolean esHoy = d == dHoy;
            if (esHoy) {
                f.setStyle(Paint.Style.FILL);
                f.setColor(p.acc);
                k.drawCircle(cx, cy, radio, f);
                f.setStyle(Paint.Style.STROKE);
                f.setStrokeWidth(1.2f * densidad);
                f.setColor(p.gold);
                k.drawCircle(cx, cy, radio, f);
            }
            t.setTypeface(Typeface.create(Typeface.SERIF, esHoy ? Typeface.BOLD : Typeface.NORMAL));
            t.setTextSize(15 * densidad);
            t.setColor(esHoy ? p.onacc : (col == 0 ? p.domingo : p.ink));
            k.drawText(String.valueOf(d), cx, cy + 4 * densidad, t);

            double[] v = dias == null ? null : dias.get(d);
            boolean hi = v != null && v[0] > 0, hg = v != null && v[1] > 0;
            if (hi || hg) {
                f.setStyle(Paint.Style.FILL);
                float py = cy + 11 * densidad;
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
        }
        return b;
    }
}
