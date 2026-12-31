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

    static JSONObject json(Sayac s, boolean deneme, boolean noktalarla) throws Exception { synchronized (s) {      // sayı ile iç durum aynı ana ait olsun
        JSONObject o = new JSONObject();
        o.put("id", String.valueOf(s.baslangic));
        o.put("tur", s.tur == Sayac.TAVAF ? "tavaf" : "say");
        o.put("baslangic", s.baslangic);
        o.put("savt", s.savt);
        o.put("elle", s.elleDuzeltme);
        o.put("deneme", deneme);
        o.put("noktaSayisi", s.noktalar.size());
        if (!s.noktalar.isEmpty()) o.put("bitis", s.noktalar.get(s.noktalar.size() - 1).zaman);
        JSONArray hal = new JSONArray();
        for (double v : s.halYaz()) hal.put(v);
        o.put("hal", hal);
        if (noktalarla) o.put("noktalar", noktalar(s, 0));
        return o;
    } }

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

    /** Yazılan dosyayı eskisinin yerine koyar (bilgisayardaki sınama değiştirir: Windows'ta renameTo var olan dosyanın üstüne yazmaz). */
    static java.util.function.BiPredicate<File, File> tasi = File::renameTo;

    static synchronized String kaydet(Context c, Sayac s, boolean deneme) {
        if (deneme) return null;      // yapay yürüyüş hiçbir zaman kaydedilmez
        try {
            JSONObject o = json(s, deneme, true);
            File f = new File(klasor(c), o.getString("id") + ".json"), g = new File(c.getFilesDir(), "yazilan.tmp");
            try (FileOutputStream out = new FileOutputStream(g)) { out.write(o.toString().getBytes(StandardCharsets.UTF_8)); }
            if (!tasi.test(g, f)) return null;   // yarım yazılmış dosya kalmasın diye önce yana yazılır
            return o.getString("id");
        } catch (Exception e) { return null; }
    }

    /** Yarım kalan sayımı kaydından geri kurar (yoksa null). */
    static Sayac yukle(Context c, String id) {
        try {
            JSONObject o = new JSONObject(oku(c, id));
            JSONArray h = o.getJSONArray("hal"), n = o.getJSONArray("noktalar");
            double[] hal = new double[h.length()];
            for (int i = 0; i < hal.length; i++) hal[i] = h.getDouble(i);
            Sayac s = Sayac.halOku("say".equals(o.getString("tur")) ? Sayac.SAY : Sayac.TAVAF, o.getLong("baslangic"), hal);
            for (int i = 0; i < n.length(); i++) {
                JSONArray p = n.getJSONArray(i);
                s.noktaEkle(p.getLong(0), p.getDouble(1), p.getDouble(2), p.getDouble(3), p.getInt(4), p.getInt(5) == 1);
            }
            return s;
        } catch (Exception e) { return null; }
    }

    static synchronized String oku(Context c, String id) {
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
    static synchronized String liste(Context c) {
        JSONArray a = new JSONArray();
        File[] d = klasor(c).listFiles();
        if (d != null) {
            Arrays.sort(d, (x, y) -> y.getName().compareTo(x.getName()));
            for (File f : d) {
                try {
                    JSONObject o = new JSONObject(oku(c, f.getName().replace(".json", "")));
                    // tavafın bittiği an: kayıtta süre 7. şavta kadar gösterilir
                    JSONArray n = o.optJSONArray("noktalar");
                    if (n != null) for (int i = 0; i < n.length(); i++) if (n.getJSONArray(i).getInt(4) >= 7) { o.put("yedinci", n.getJSONArray(i).getLong(0)); break; }
                    o.remove("noktalar"); o.remove("hal");
                    a.put(o);
                } catch (Exception e) { /* bozuk kayıt */ }
            }
        }
        return a.toString();
    }

    static synchronized void sil(Context c, String id) { new File(klasor(c), id.replaceAll("[^0-9]", "") + ".json").delete(); }
}
