package io.github.enesozkayaa.tavafsayaci;

import android.content.Context;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/** Sayımları telefonun içine (uygulamanın kendi klasörüne) JSON olarak kaydeder. */
public class Depo {
    static File klasor(Context c) { File k = new File(c.getFilesDir(), "oturumlar"); k.mkdirs(); return k; }

    static JSONObject json(Sayac s, boolean deneme, boolean noktalarla) throws Exception {
        JSONObject o = new JSONObject();
        o.put("id", String.valueOf(s.baslangic));
        o.put("tur", s.tur == Sayac.TAVAF ? "tavaf" : "say");
        o.put("baslangic", s.baslangic);
        o.put("savt", s.savt);
        o.put("elle", s.elleDuzeltme);
        o.put("deneme", deneme);
        o.put("noktaSayisi", s.noktalar.size());
        if (!s.noktalar.isEmpty()) o.put("bitis", s.noktalar.get(s.noktalar.size() - 1).zaman);
        if (noktalarla) o.put("noktalar", noktalar(s, 0));
        return o;
    }

    static JSONArray noktalar(Sayac s, int bas) throws Exception {
        JSONArray a = new JSONArray();
        synchronized (s) {
            for (int i = Math.max(0, bas); i < s.noktalar.size(); i++) {
                Sayac.Nokta n = s.noktalar.get(i);
                JSONArray p = new JSONArray();
                p.put(n.zaman); p.put(n.lat); p.put(n.lon); p.put(Math.round(n.hassasiyet)); p.put(n.savt); p.put(n.sayildi ? 1 : 0);
                a.put(p);
            }
        }
        return a;
    }

    static String kaydet(Context c, Sayac s, boolean deneme) {
        try {
            JSONObject o = json(s, deneme, true);
            File f = new File(klasor(c), o.getString("id") + ".json");
            try (FileOutputStream out = new FileOutputStream(f)) { out.write(o.toString().getBytes(StandardCharsets.UTF_8)); }
            return o.getString("id");
        } catch (Exception e) { return null; }
    }

    static String oku(Context c, String id) {
        try {
            File f = new File(klasor(c), id.replaceAll("[^0-9]", "") + ".json");
            try (InputStream in = new FileInputStream(f)) {
                byte[] b = new byte[(int) f.length()];
                int n = 0; while (n < b.length) { int r = in.read(b, n, b.length - n); if (r < 0) break; n += r; }
                return new String(b, 0, n, StandardCharsets.UTF_8);
            }
        } catch (Exception e) { return "null"; }
    }

    /** Kayıtların özeti (noktalar olmadan), en yeni önce. */
    static String liste(Context c) {
        JSONArray a = new JSONArray();
        File[] d = klasor(c).listFiles();
        if (d != null) {
            Arrays.sort(d, (x, y) -> y.getName().compareTo(x.getName()));
            for (File f : d) {
                try {
                    JSONObject o = new JSONObject(oku(c, f.getName().replace(".json", "")));
                    o.remove("noktalar");
                    a.put(o);
                } catch (Exception e) { /* bozuk kayıt */ }
            }
        }
        return a.toString();
    }

    static void sil(Context c, String id) { new File(klasor(c), id.replaceAll("[^0-9]", "") + ".json").delete(); }
}
