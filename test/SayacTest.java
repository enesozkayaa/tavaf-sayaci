import io.github.enesozkayaa.tavafsayaci.Sayac;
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

    public static void main(String[] a) throws Exception {
        System.setOut(new java.io.PrintStream(System.out, true, "UTF-8"));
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

        System.out.println(hata == 0 ? "\nHepsi tamam ✔" : "\n" + hata + " HATA");
        System.exit(hata == 0 ? 0 : 1);
    }
}
