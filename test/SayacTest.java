import io.github.enesozkayaa.tavafsayaci.Gecis;
import io.github.enesozkayaa.tavafsayaci.Sayac;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Random;

/** bash test/test.sh ile çalışır. Yapay tavaf/sa'y yürüyüşleriyle sayacı dener. */
public class SayacTest {
    static int hata = 0;
    static void esit(Object gelen, Object beklenen, String ad) {
        if (String.valueOf(gelen).equals(String.valueOf(beklenen))) System.out.println("✔ " + ad + " (" + gelen + ")");
        else { hata++; System.out.println("✘ " + ad + ": beklenen " + beklenen + ", gelen " + gelen); }
    }

    /** Kâbe çevresinde tavaf: başlangıç fazı, tur sayısı, yarıçap, GPS gürültüsü (m). */
    static Sayac tavaf(double basFaz, double tur, double r, double gurultu, long tohum, double hassasiyet) {
        Random rnd = new Random(tohum);
        Sayac s = new Sayac(Sayac.TAVAF, 0);
        double adim = 1.2 / r * 180 / Math.PI; // ~1.2 m/sn yürüyüş
        long t = 0;
        for (double f = basFaz; f <= basFaz + tur * 360; f += adim) {
            double aci = Sayac.HACER_YON - f; // saat yönünün tersine
            double rr = r + rnd.nextGaussian() * 1.5;
            double[] p = Sayac.noktaYonde(Sayac.KABE_LAT, Sayac.KABE_LON, aci, rr);
            double[] g = Sayac.noktaYonde(p[0], p[1], rnd.nextDouble() * 360, Math.abs(rnd.nextGaussian()) * gurultu);
            s.ekle(t += 1000, g[0], g[1], hassasiyet);
        }
        return s;
    }

    static Sayac say(int ayak, double gurultu, long tohum, boolean merveDenBasla) {
        Random rnd = new Random(tohum);
        Sayac s = new Sayac(Sayac.SAY, 0);
        long t = 0;
        double bas = merveDenBasla ? 1 : 0;
        for (int a = 0; a < ayak; a++) {
            double from = (a % 2 == 0) ? bas : 1 - bas, to = 1 - from;
            for (double k = 0; k <= 1.0001; k += 0.004) {
                double tt = from + (to - from) * k;
                double la = Sayac.SAFA_LAT + (Sayac.MERVE_LAT - Sayac.SAFA_LAT) * tt;
                double lo = Sayac.SAFA_LON + (Sayac.MERVE_LON - Sayac.SAFA_LON) * tt;
                double[] g = Sayac.noktaYonde(la, lo, rnd.nextDouble() * 360, Math.abs(rnd.nextGaussian()) * gurultu);
                s.ekle(t += 1000, g[0], g[1], 10);
            }
        }
        return s;
    }

    // ---------- Baştan sona umre: tavaf, namaz, Safâ, sa'y (geçiş sınaması) ----------
    /** Saniyede bir konum: doğu, kuzey (m, Kâbe'ye göre). */
    static class Yol {
        final List<double[]> n = new ArrayList<>(); double e = 30, k = -10;
        Yol git(double e1, double k1, double hiz) { double l = Math.hypot(e1 - e, k1 - k); int c = Math.max(1, (int) Math.round(l / hiz)); double e0 = e, k0 = k; for (int i = 1; i <= c; i++) n.add(new double[] { e0 + (e1 - e0) * i / c, k0 + (k1 - k0) * i / c }); e = e1; k = k1; return this; }
        Yol dur(int sn) { for (int i = 0; i < sn; i++) n.add(new double[] { e, k }); return this; }
        Yol tavaf(double tur, double r, double hiz) { double f = -10; double b = Math.toRadians(Sayac.HACER_YON - f); git(r * Math.sin(b), r * Math.cos(b), 1.2); for (; f < tur * 360 + 5; f += hiz / r * 180 / Math.PI) { b = Math.toRadians(Sayac.HACER_YON - f); e = r * Math.sin(b); k = r * Math.cos(b); n.add(new double[] { e, k }); } return this; }
        Yol say(int ayak, double hiz, int bekle) { for (int i = 0; i < ayak; i++) { if (i % 2 == 0) git(MER[0], MER[1], hiz); else git(SAF[0], SAF[1], hiz); if (i < ayak - 1) dur(bekle); } return this; }
    }
    static final double CL = 111320 * Math.cos(Math.toRadians(Sayac.KABE_LAT));
    static final double[] SAF = { (Sayac.SAFA_LON - Sayac.KABE_LON) * CL, (Sayac.SAFA_LAT - Sayac.KABE_LAT) * 110574 }, MER = { (Sayac.MERVE_LON - Sayac.KABE_LON) * CL, (Sayac.MERVE_LAT - Sayac.KABE_LAT) * 110574 };

    /** Servisin yaptığını yapar. Döner: {tavaf şavtı, sa'y şavtı (-1: geçilmedi), geçiş anı (sn), geçişte yol oranı*100}. */
    static int[] umre(Yol y, double g, long tohum) {
        Random r = new Random(tohum); Sayac t = new Sayac(Sayac.TAVAF, 0), s = null; Gecis q = new Gecis(t); double a = 0, b = 0; int an = -1, oran = -1;
        for (int i = 0; i < y.n.size(); i++) {
            a = a * 0.93 + r.nextGaussian() * g * 0.235; b = b * 0.93 + r.nextGaussian() * g * 0.235;      // yavaş gezen GPS hatası; ölçümlerin %68'i g metre içinde
            double e = y.n.get(i)[0] + a + r.nextGaussian() * g * 0.15, k = y.n.get(i)[1] + b + r.nextGaussian() * g * 0.15, la = Sayac.KABE_LAT + k / 110574, lo = Sayac.KABE_LON + e / CL; long z = (i + 1) * 1000L;
            if (s != null) { s.ekle(z, la, lo, g); continue; }
            t.ekle(z, la, lo, g);
            if (q.ekle(z, la, lo, g) && t.bitti()) { s = q.aday; an = i; oran = (int) Math.round(s.ilerleme * 100); }
        }
        return new int[] { t.savt, s == null ? -1 : s.savt, an, oran };
    }

    static void gecisler() {
        for (double g : new double[] { 4, 8, 14 }) {
            int tam = 0, durarak = 0, hizli = 0;
            for (int i = 0; i < 40; i++) {
                int[] o = umre(new Yol().tavaf(7.03, 24, 1.0).git(20, 16, 1).dur(300).git(60, -30, 1).dur(120).git(SAF[0], SAF[1], 1.1).dur(180).say(7, 1.2, 60), g, 500 + i);
                if (o[0] == 7 && o[1] == 7) tam++; else System.out.println("    tavaf " + o[0] + " sa'y " + o[1] + " geçiş " + o[2] + ". sn, yol %" + o[3]); if (o[3] <= 12) durarak++;
                o = umre(new Yol().tavaf(7.03, 24, 1.0).git(SAF[0], SAF[1], 1.3).dur(10).say(7, 1.4, 5), g, 900 + i);
                if (o[0] == 7 && o[1] == 7) hizli++;
            }
            int en = g > 10 ? 37 : 40; esit(tam >= en ? "iyi" : "kötü " + tam + "/40", "iyi", "baştan sona umre ±" + (int) g + " m: tavaf 7 + sa'y 7 (" + tam + "/40)"); esit(durarak >= 36 ? "iyi" : "kötü " + durarak, "iyi", "sa'ye Safâ'da dururken geçti ±" + (int) g + " m");
            esit(hizli >= en ? "iyi" : "kötü " + hizli + "/40", "iyi", "Safâ'da hiç beklemeden ±" + (int) g + " m (" + hizli + "/40)");
        }
        // Üst katta geniş daire, fazladan turlar: sa'y sanılmamalı
        for (double r : new double[] { 60, 100, 120, 135 }) { int yanlis = 0; for (int i = 0; i < 25; i++) for (double h : new double[] { 0.7, 1.2 }) if (umre(new Yol().tavaf(10.1, r, h), 8, 40 + i)[1] >= 0) yanlis++; esit(yanlis, 0, "üst kat tavafı r=" + (int) r + " m, 3 fazla tur: sa'y sanılmadı"); }
        // Başka kapıdan çıkıp gitmek, mescitte oturmak
        int y1 = 0, y2 = 0; for (int i = 0; i < 25; i++) { if (umre(new Yol().tavaf(7.1, 30, 1.1).git(-140, -40, 1.2).dur(600).git(-420, -160, 1.2), 10, 70 + i)[1] >= 0) y1++; if (umre(new Yol().tavaf(7.1, 30, 1.1).git(70, 10, 1).dur(1500).git(40, 90, 1).dur(900), 12, 170 + i)[1] >= 0) y2++; }
        esit(y1, 0, "başka kapıdan çıkınca sa'ye geçmedi"); esit(y2, 0, "mescitte otururken sa'ye geçmedi");
        // Tavaf bitmeden Safâ'dan geçmek
        esit(umre(new Yol().tavaf(5.5, 30, 1.1).git(SAF[0], SAF[1], 1.2).dur(200), 6, 3)[1], -1, "tavaf bitmeden Safâ'da durunca geçmedi");
    }

    /** Sayım yarıda kesilip kaydından sürdürülünce sonuç değişmemeli. */
    static void sureklilik() {
        int ayni = 0; Random r = new Random(5);
        for (int i = 0; i < 30; i++) {
            boolean say = i % 2 == 1; Yol y = say ? new Yol() : new Yol().tavaf(7.05, 26, 1.1); if (say) { y.e = SAF[0]; y.k = SAF[1]; y.dur(20).say(7, 1.2, 20); }
            int kes = 50 + r.nextInt(y.n.size() - 100); Sayac s = new Sayac(say ? Sayac.SAY : Sayac.TAVAF, 9);
            for (int j = 0; j < y.n.size(); j++) { if (j == kes) s = Sayac.halOku(s.tur, s.baslangic, s.halYaz()); s.ekle(j * 1000L, Sayac.KABE_LAT + (y.n.get(j)[1] + r.nextGaussian() * 4) / 110574, Sayac.KABE_LON + (y.n.get(j)[0] + r.nextGaussian() * 4) / CL, 6); }
            if (s.savt == 7) ayni++;
        }
        esit(ayni, 30, "yarıda kesilen sayım kaldığı yerden doğru sürdü");
        // Sa'y şavtı tepeye varınca sayılır; 45 m önceden "tamamlandı" demez
        Yol y = new Yol(); y.e = SAF[0]; y.k = SAF[1]; y.dur(20).say(7, 1.2, 20); Sayac s = new Sayac(Sayac.SAY, 9); double enErken = 0, L = Math.hypot(MER[0] - SAF[0], MER[1] - SAF[1]);
        for (int j = 0; j < y.n.size(); j++) { double[] q = y.n.get(j); if (s.ekle(j * 1000L, Sayac.KABE_LAT + (q[1] + r.nextGaussian() * 3) / 110574, Sayac.KABE_LON + (q[0] + r.nextGaussian() * 3) / CL, 5) > 0) { double t = ((q[0] - SAF[0]) * (MER[0] - SAF[0]) + (q[1] - SAF[1]) * (MER[1] - SAF[1])) / L; enErken = Math.max(enErken, s.savt % 2 == 1 ? L - t : t); } }
        esit(s.savt == 7 && enErken <= 20 ? "iyi" : "kötü " + s.savt + " / " + (int) enErken + " m", "iyi", "sa'y şavtı tepeye varınca sayıldı (en erken " + (int) enErken + " m kala)");
    }

    /** Kâbe'ye yakın ve GPS zayıfken: doğru sayım oranı yüksek kalmalı, fazla sayım neredeyse hiç olmamalı. */
    static void zorGps() {
        int dogru = 0, fazla = 0, n = 0;
        for (double r : new double[] { 14, 20, 28 }) for (double g : new double[] { 6, 10, 14 }) for (int i = 0; i < 60; i++) {
            Random u = new Random(i * 97 + (long) (r * 10 + g)); Yol y = new Yol(); y.tavaf(7.04, r, 0.7 + u.nextDouble() * 0.5).git(20, 16, 1).dur(90);
            int s = umre(y, g, i * 13 + (long) r)[0]; n++; if (s == 7) dogru++; if (s > 7) fazla++;
        }
        esit(dogru >= n * 0.88 ? "iyi" : "kötü", "iyi", "Kâbe'ye yakın, GPS zayıf: doğru sayım " + dogru + "/" + n); esit(fazla <= 1 ? "iyi" : "kötü " + fazla, "iyi", "Kâbe'ye yakın, GPS zayıf: fazla sayım " + fazla);
    }

    /** Konum 12-60 saniye kesilip dönünce (yarım turdan az yürünmüşken) tur ne kaybolmalı ne de fazladan sayılmalı. */
    static void kesinti() {
        int dogru = 0, n = 0, bosluk = 0;
        for (double r : new double[] { 13, 18, 26, 40 }) for (int i = 0; i < 60; i++) {
            Random u = new Random(i * 31 + (long) r); double h = 0.8 + u.nextDouble() * 0.5, a = 0, b = 0; Yol y = new Yol().tavaf(7.3, r, h); Sayac s = new Sayac(Sayac.TAVAF, 0); int bos = 0, sonra = 40 + u.nextInt(60);
            for (int j = 0; j < y.n.size(); j++) {
                a = a * 0.93 + u.nextGaussian() * 0.9; b = b * 0.93 + u.nextGaussian() * 0.9; if (--sonra == 0 && j < y.n.size() * 0.93) { bos = (int) Math.min(60, 12 + u.nextDouble() * Math.max(0, r * 3 / h - 12)); sonra = bos + 60 + u.nextInt(120); bosluk++; }
                if (bos > 0) { bos--; continue; } s.ekle((j + 1) * 1000L, Sayac.KABE_LAT + (y.n.get(j)[1] + b) / 110574, Sayac.KABE_LON + (y.n.get(j)[0] + a) / CL, 6);
            }
            n++; if (s.savt == 7) dogru++;
        }
        esit(dogru >= n * 0.99 ? "iyi" : "kötü", "iyi", "konum " + bosluk + " kez kesilip döndü: doğru sayım " + dogru + "/" + n);
    }

    /**
     * Aynı yürüyüşleri tarayıcı sürümüyle (sahte.js) karşılaştırmak için dosyaya yazar: altısı kesintisiz, üçü kısa, altısı uzun kesintili.
     * Ünlemle başlayan satırlar kullanıcının yaptıklarıdır (+1, -1, hizadayım, kaçıncı şavtta olduğu, sa'ye geç).
     */
    static void kiyasYaz(String dosya) throws Exception {
        final long T = 1700000000000L; int cevap = 0;
        try (java.io.PrintWriter w = new java.io.PrintWriter(dosya, "UTF-8")) {
            for (int i = 0; i < 15; i++) {
                Random r = new Random(i); int k = -1, bos = 0, bekle = 0; Yol y = new Yol().tavaf(7.05, 14 + i % 6 * 6, 1.0); if (i % 4 == 1) { List<double[]> g = new ArrayList<>(y.n.subList(380, 500)), z = new ArrayList<>(g); Collections.reverse(z); z.addAll(g); y.n.addAll(500, z); }      // iki dakika ters yönde, sonra yine ileri
                y.git(SAF[0], SAF[1], 1.2).dur(90).say(i > 8 ? 7 : 3, 1.3, 10); Sayac t = new Sayac(Sayac.TAVAF, T), s = null; Gecis q = new Gecis(t);
                w.println("yeni"); for (int j = 0; j < y.n.size(); j++) {
                    if (i > 5 && bos == 0 && r.nextInt(i > 8 ? 350 : 150) == 0) bos = 5 + r.nextInt(i > 8 ? 600 : 140); if (bos > 0) { bos--; continue; } k++;
                    double la = Sayac.KABE_LAT + (y.n.get(j)[1] + r.nextGaussian() * (2 + i % 9)) / 110574, lo = Sayac.KABE_LON + (y.n.get(j)[0] + r.nextGaussian() * (2 + i % 9)) / CL, h = 4 + r.nextInt(12) + (r.nextInt(40) == 0 ? 50 : 0); long z = 1000L * (j + 1) + T;
                    Sayac a = s != null ? s : t; String is = null;
                    if (k == 700 && s == null) { a.elle(1); is = "elle;1"; } else if (k == 760 && s == null) { a.elle(-1); is = "elle;-1"; } else if (k == 300 && i == 2) { a.buradanBasla(); is = "buradan"; }
                    else if (k == 1300 && i == 10 && s == null) { s = q.aday != null ? q.aday : q.yeniSay(z); is = "gec;" + z; }
                    else if (a.supheli() && ++bekle > 40) { int n = 1 + r.nextInt(i % 2 == 0 ? 8 : 4), c = r.nextInt(3); a.savtKur(n, c); is = "kur;" + n + ";" + c; bekle = 0; cevap++; }
                    if (is != null) w.println("!" + is);
                    if (s != null) s.ekle(z, la, lo, h); else { t.ekle(z, la, lo, h); if (q.ekle(z, la, lo, h) && t.bitti()) s = q.aday; }
                    a = s != null ? s : t; w.println(z + ";" + la + ";" + lo + ";" + h + ";" + a.tur + ";" + a.savt + ";" + a.basladi + ";" + a.ilerleme + ";" + a.supheliSn + ";" + a.supheliCok + ";" + a.bakiliyor() + ";" + a.hizada() + ";" + a.kesik(z + 60000) + ";" + (q.aday == null || s != null ? "" : q.aday.savt + "," + q.aday.supheliCok) + ";" + (a.uyari == null ? "" : a.uyari));
                }
            }
        }
        esit(cevap >= 10 ? "iyi" : "az: " + cevap, "iyi", "karşılaştırma dosyasında cevaplanan soru: " + cevap);
    }

    public static void main(String[] a) throws Exception {
        System.setOut(new java.io.PrintStream(System.out, true, "UTF-8"));
        if (a.length > 0) { kiyasYaz(a[0]); System.exit(hata == 0 ? 0 : 1); }      // yalnız karşılaştırma dosyası
        esit(Math.round(Sayac.HACER_YON), 105, "Hacerülesved yönü");
        // Hizada başlayıp tam 7 tur
        esit(tavaf(2, 7.05, 30, 0, 1, 5).savt, 7, "temiz 7 tur, 30 m");
        // Gürültülü GPS, farklı uzaklıklar
        for (double r : new double[] { 15, 25, 60, 150 }) {
            for (double g : new double[] { 3, 8, 12 }) {
                int dogru = 0;
                for (int i = 0; i < 20; i++) if (tavaf(2, 7.15, r, g, i * 31 + (long) r, g).savt == 7) dogru++;
                esit(dogru >= (r <= 15 && g >= 12 ? 14 : 19) ? "iyi" : "kötü " + dogru + "/20", "iyi", "gürültülü 7 tur r=" + r + " m, ±" + g + " m");
            }
        }
        // 6.9 tur: henüz 7 değil
        esit(tavaf(2, 6.9, 30, 3, 5, 5).savt, 6, "6.9 tur = 6");
        // Hizanın gerisinden başlayınca (faz 300) önce hizaya gelir, sonra 7 tur
        esit(tavaf(300, 7 + 60 / 360.0 + 0.05, 30, 3, 6, 5).savt, 7, "hizanın gerisinden başlama");
        // Ters yön sayılmaz
        Sayac ters = new Sayac(Sayac.TAVAF, 0);
        for (int i = 0; i < 2000; i++) { double[] p = Sayac.noktaYonde(Sayac.KABE_LAT, Sayac.KABE_LON, Sayac.HACER_YON - 2 + i * 2.5, 30); ters.ekle(i * 1000, p[0], p[1], 5); }
        esit(ters.savt, 0, "ters yönde tavaf sayılmaz");
        // GPS zayıf ölçümler sayılmaz
        esit(tavaf(2, 7.05, 30, 0, 7, 80).savt, 0, "±80 m GPS sayılmaz");
        // Elle düzeltme
        Sayac s = tavaf(2, 3.05, 30, 2, 8, 5);
        s.elle(+1); esit(s.savt, 4, "elle +1");
        s.elle(-2); esit(s.savt, 2, "elle -2");

        // Sa'y
        esit(Math.round(Sayac.mesafe(Sayac.SAFA_LAT, Sayac.SAFA_LON, Sayac.MERVE_LAT, Sayac.MERVE_LON)), 377, "Safâ-Merve arası (m)");
        esit(say(7, 0, 1, false).savt, 7, "temiz sa'y 7");
        for (int i = 0; i < 10; i++) esit(say(7, 12, 100 + i, false).savt, 7, "gürültülü sa'y ±12 m #" + i);
        esit(say(6, 8, 3, false).savt, 6, "6 ayak = 6");
        Sayac m = say(7, 3, 4, true);
        esit(m.savt, 6, "Merve'den başlayınca ilk ayak sayılmaz");

        gecisler();
        zorGps();
        kesinti();
        sureklilik();

        System.out.println(hata == 0 ? "\nHepsi tamam ✔" : "\n" + hata + " HATA");
        System.exit(hata == 0 ? 0 : 1);
    }
}
