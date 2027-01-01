package co.misfinanzas.app;

import android.content.Context;
import android.content.res.Configuration;
import android.graphics.Color;

/** Colores de las cuatro paletas de la app, en modo claro y oscuro (copiados de finanzas.html). */
final class Paleta {

    final int card, ink, mut, line, in, out, gold, acc, onacc, domingo;
    final boolean oscura;

    private Paleta(boolean oscura, String card, String ink, String mut, String line, String in, String out,
                   String gold, String acc, String onacc) {
        this.oscura = oscura;
        this.card = Color.parseColor(card);
        this.ink = Color.parseColor(ink);
        this.mut = Color.parseColor(mut);
        this.line = Color.parseColor(line);
        this.in = Color.parseColor(in);
        this.out = Color.parseColor(out);
        this.gold = Color.parseColor(gold);
        this.acc = Color.parseColor(acc);
        this.onacc = Color.parseColor(onacc);
        this.domingo = mezcla(this.out, this.mut, 0.8f);
    }

    /** Diseño elegido en Ajustes > Widget: colores que manda la app para claro y oscuro. Si no llegaron, los de siempre. */
    static Paleta deCfg(Context c, org.json.JSONObject cfg) {
        org.json.JSONObject w = cfg.optJSONObject("w");
        String modo = w == null ? cfg.optString("mode", "auto") : w.optString("mode", "auto");
        org.json.JSONObject cols = w == null ? null : w.optJSONObject("cols");
        boolean noche = esNoche(c, modo);
        org.json.JSONArray a = cols == null ? null : cols.optJSONArray(noche ? "d" : "l");
        if (a != null && a.length() >= 10) {
            try {
                return new Paleta(noche, a.getString(1), a.getString(2), a.getString(3), a.getString(4), a.getString(5),
                        a.getString(6), a.getString(7), a.getString(8), a.getString(9));
            } catch (org.json.JSONException | RuntimeException e) {
                // Un color dañado no debe dejar el widget en blanco.
            }
        }
        return de(c, cfg.optString("pal", "niebla"), modo);
    }

    private static boolean esNoche(Context c, String modo) {
        return "oscuro".equals(modo) || (!"claro".equals(modo)
                && (c.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES);
    }

    /** pal: niebla, bosque, burdeos u onix. modo: auto, claro u oscuro. */
    static Paleta de(Context c, String pal, String modo) {
        boolean noche = esNoche(c, modo);
        switch (pal == null ? "" : pal) {
            case "bosque":
                return noche
                        ? new Paleta(true, "#131D19", "#E4EDE7", "#879E91", "#213029", "#57BA8F", "#DD7D6C", "#CDAC5C", "#86C7A8", "#0C1411")
                        : new Paleta(false, "#FCFDFB", "#1A2720", "#627266", "#D9E0D7", "#2D7656", "#AE5343", "#9C8139", "#24503F", "#FFFFFF");
            case "burdeos":
                return noche
                        ? new Paleta(true, "#1C1517", "#EFE6E7", "#A69298", "#31272A", "#62B798", "#E27D8E", "#D1AE65", "#D6919F", "#140E0F")
                        : new Paleta(false, "#FFFDFC", "#291C20", "#7A6A6F", "#E5DCDA", "#3D7660", "#973748", "#A1823F", "#5E2232", "#FFFFFF");
            case "onix":
                return noche
                        ? new Paleta(true, "#181817", "#ECE9E2", "#9A978F", "#2A2A28", "#72B585", "#D97B6E", "#C9A452", "#C9A452", "#0F0F0F")
                        : new Paleta(false, "#FFFFFE", "#1C1C1B", "#6E6D67", "#DFDDD8", "#4A775A", "#A2473D", "#9B7A2E", "#2E2E2C", "#FFFFFF");
            default:
                return noche
                        ? new Paleta(true, "#141B23", "#E6EBF0", "#8A97A8", "#232D38", "#5BB8A0", "#DB7B6F", "#D0AE66", "#9DB9DA", "#0D1218")
                        : new Paleta(false, "#FFFFFF", "#18222D", "#6A7787", "#DDE2E8", "#2D7A69", "#B0524A", "#A3823F", "#243E5C", "#FFFFFF");
        }
    }

    static int mezcla(int a, int b, float f) {
        return Color.rgb(
                Math.round(Color.red(a) * f + Color.red(b) * (1 - f)),
                Math.round(Color.green(a) * f + Color.green(b) * (1 - f)),
                Math.round(Color.blue(a) * f + Color.blue(b) * (1 - f)));
    }
}
