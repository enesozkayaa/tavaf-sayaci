import io.github.enesozkayaa.tavafsayaci.Gecis;
import io.github.enesozkayaa.tavafsayaci.Sayac;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Random;
import java.util.stream.IntStream;

/**
 * Konum kesilince sayı sessizce şaşmamalı: ya doğru kalmalı ya da kullanıcıya sorulmalı; doğru cevaptan sonra da doğru sürmeli.
 * Binlerce yapay yürüyüş: kesintiler, dönüşte sapan ilk ölçümler, seyrek ağ konumu, uygulamanın kapanıp kaydından açılması. test.sh çağırır.
 */
public class KesintiTest {
    static final double KX = 111320 * Math.cos(Math.toRadians(Sayac.KABE_LAT)), KY = 110574, HY = Math.toRadians(Sayac.HACER_YON);
    static final double[] SAF = { (Sayac.SAFA_LON - Sayac.KABE_LON) * KX, (Sayac.SAFA_LAT - Sayac.KABE_LAT) * KY }, MER = { (Sayac.MERVE_LON - Sayac.KABE_LON) * KX, (Sayac.MERVE_LAT - Sayac.KABE_LAT) * KY };
    static final String[] KOSUL = { "açık gökte kesinti", "dönüşte sapan ölçümler", "seyrek ağ konumu", "seyrek ağ ve kesinti", "karışık" };
    static final long T0 = 1700000000000L;
    static double ar(Random r, double a, double b) { return a + (b - a) * r.nextDouble(); }
    static double norm(double x) { return ((x % 1) + 1) % 1; }

    // ---------- Yürüyüşler. Her saniye: doğu, kuzey (m, Kâbe'ye göre), kaçıncı şavtta (tavaf 1-7, arada 0, sa'y 11-17, bitince 18), şavtın neresinde ----------
    static void daire(Random R, List<double[]> L, double r0, double son, boolean dursun) {
        double v0 = ar(R, .45, 1.5), v = v0, r = r0, f = -ar(R, 5, 25), dur = 0;
        while (f < son) {
            v += (v0 - v) * .05 + R.nextGaussian() * .05; if (dursun && R.nextDouble() < .001) dur = ar(R, 20, 200);
            if (dur > 0) dur--; else { r = Math.max(8.5, r + (r0 - r) * .02 + R.nextGaussian() * .12); f += Math.max(0, v) / r * 180 / Math.PI; }
            double a = HY - Math.toRadians(f); L.add(new double[] { r * Math.sin(a), r * Math.cos(a), Math.floor(f / 360) + 1, norm(f / 360) });
        }
    }
    static void hat(Random R, List<double[]> L, double son) {
        double v0 = ar(R, .8, 1.5), v = v0, s = 0, bekle = ar(R, 10, 90);
        while (s < son) {
            v += (v0 - v) * .05 + R.nextGaussian() * .04; double o = s % 1;
            if (bekle > 0) bekle--; else { double e = Math.floor(s); s += Math.max(.2, o > .2 && o < .36 ? v * 1.6 : v) / 378; if (Math.floor(s) > e) { s = Math.floor(s) + 1e-6; bekle = ar(R, 0, 60); } }
            double n = Math.floor(s), q = s - n, t = n % 2 == 1 ? 1 - q : q; L.add(new double[] { SAF[0] + (MER[0] - SAF[0]) * t, SAF[1] + (MER[1] - SAF[1]) * t, n + 11, q });
        }
    }
    static void git(List<double[]> L, double e1, double k1) { double[] n = L.get(L.size() - 1); int c = Math.max(1, (int) Math.hypot(e1 - n[0], k1 - n[1])); for (int i = 1; i <= c; i++) L.add(new double[] { n[0] + (e1 - n[0]) * i / c, n[1] + (k1 - n[1]) * i / c, 0, 0 }); }
    static void dur(List<double[]> L, double sn, double no) { double[] n = L.get(L.size() - 1); for (int i = 0; i < sn; i++) L.add(new double[] { n[0], n[1], no, 0 }); }
    static List<double[]> umre(Random R) {
        List<double[]> L = new ArrayList<>(); daire(R, L, ar(R, 18, R.nextBoolean() ? 40 : 110), 7.03 * 360, false); git(L, 22, 14); dur(L, ar(R, 60, 400), 0);
        if (R.nextBoolean()) { git(L, ar(R, 45, 85), ar(R, -40, 60)); dur(L, ar(R, 30, 500), 0); } git(L, SAF[0], SAF[1]); hat(R, L, 7); dur(L, 120, 18); return L;
    }

    /** Telefonun ölçtüğü: saniye, doğu, kuzey, hassasiyet. */
    static List<double[]> olc(Random R, List<double[]> L, int kosul) {
        List<double[]> O = new ArrayList<>(); int n = L.size(); boolean[] yok = new boolean[n]; double[] sap = new double[n], yon = new double[n];
        if (kosul != 2) for (int i = 0, k = 1 + R.nextInt(kosul == 0 ? 3 : 6); i < k; i++) {
            int g = (int) (R.nextBoolean() ? ar(R, 11, 60) : ar(R, 60, 600)), a = R.nextInt(Math.max(1, n - g - 60)); if (n < g + 100) continue; for (int j = a; j < a + g; j++) yok[j] = true;
            if (kosul == 1 || kosul == 4) { double e0 = Math.abs(R.nextGaussian()) * 28, y = ar(R, 0, 6.283), tau = ar(R, 4, 12); for (int j = a + g; j < Math.min(n, a + g + 50); j++) { double e = e0 * Math.exp(-(j - a - g) / tau); if (e > sap[j]) { sap[j] = e; yon[j] = y; } } }
        }
        boolean ag = kosul == 2 || kosul == 3; double gp = ag ? ar(R, 7, 14) : ar(R, 2.5, 6), ex = 0, ey = 0; int sonra = 0, mod = 0, modSure = 0;
        for (int i = 0; i < n; i++) {
            double[] p = L.get(i); if (!ag) { ex += -ex * .08 + R.nextGaussian() * gp * .4; ey += -ey * .08 + R.nextGaussian() * gp * .4; } if (yok[i]) continue;
            if (kosul == 4) { if (--modSure < 0) { mod = R.nextInt(3); modSure = (int) ar(R, 20, 200); } if (mod == 2) { if (sonra-- > 0) continue; sonra = (int) ar(R, 5, 25); double g2 = ar(R, 7, 14); O.add(new double[] { i, p[0] + R.nextGaussian() * g2, p[1] + R.nextGaussian() * g2, Math.min(38, g2 * 1.5 + ar(R, 0, 8)) }); continue; } }
            if (ag) { if (sonra-- > 0) continue; sonra = (int) ar(R, 4, 25); double k = Math.sqrt(.75) * gp; ex = ex * .5 + R.nextGaussian() * k; ey = ey * .5 + R.nextGaussian() * k; O.add(new double[] { i, p[0] + ex, p[1] + ey, Math.min(38, gp * 1.5 + ar(R, 0, 6)) }); }
            else O.add(new double[] { i, p[0] + ex + sap[i] * Math.sin(yon[i]), p[1] + ey + sap[i] * Math.cos(yon[i]), Math.max(4, gp * 1.6 + sap[i] * ar(R, .3, .9)) });
        }
        return O;
    }

    /** Servisin yaptığını yapar. cevapla: kullanıcı soruyu 6 saniyede okuyup doğru cevaplıyor. kapan: uygulama her uzun kesintide kapanıp kaydından açılıyor. Döner: tavaf, sa'y (-1 geçilmedi), sorulan (1 tavafta, 2 sa'yde). */
    static int[] say(List<double[]> L, List<double[]> O, int tur, boolean cevapla, boolean kapan) {
        Sayac ilk = new Sayac(tur, T0), s = ilk; Gecis q = tur == Sayac.TAVAF ? new Gecis(ilk) : null; int soru = 0; long sup = 0, son = T0;
        for (double[] m : O) {
            long z = T0 + (long) (m[0] + 1) * 1000; double la = Sayac.KABE_LAT + m[2] / KY, lo = Sayac.KABE_LON + m[1] / KX; double[] g = L.get((int) m[0]);
            if (kapan && z - son > 60000) { boolean t = s == ilk; Sayac y = Sayac.halOku(s.tur, s.baslangic, s.halYaz()); y.noktalar.addAll(s.noktalar); s = y; if (t) { ilk = s; if (q != null) q = new Gecis(s); } } son = z;
            boolean once = s.supheli(); s.ekle(z, la, lo, m[3]); if (q != null && s == ilk && q.ekle(z, la, lo, m[3]) && s.bitti()) { s = q.aday; once = false; }
            if (s.supheli() && !once) { sup = z; soru |= s == ilk && q != null ? 1 : 2; }
            if (cevapla && s.supheli() && z - sup >= 6000) {
                int no = (int) g[2]; if (s.tur == Sayac.SAY) { if (no > 10) s.savtKur(no - 10, 0); else s.supheliSil(); }
                else if (no >= 1 && no <= 7) s.savtKur(no, s.hizada() ? (g[3] < .5 ? 1 : 2) : 0); else if (no > 7 || g[0] * g[0] + g[1] * g[1] > 0 && m[0] > 100) s.savtKur(8, 0); else s.supheliSil();
            }
        }
        return new int[] { ilk.savt, s == ilk ? -1 : s.savt, soru };
    }

    /** "Ters yöne gidiyor gibisin": doğru yürüyene denmemeli, geri dönüp ters yürüyene denmeli. */
    static void tersYon(int kosul, int n) {
        int[][] X = IntStream.range(0, n).parallel().mapToObj(i -> {
            int[] c = new int[2]; for (int geri = 0; geri < 2; geri++) {
                Random R = new Random(i * 7919L + kosul * 31 + 555); List<double[]> L = new ArrayList<>(); daire(R, L, ar(R, 18, 110), 3.3 * 360, geri == 0); int don = L.size(); if (geri == 1) for (int j = don - 1, son = Math.max(0, don - 240); j >= son; j--) L.add(L.get(j));
                Sayac s = new Sayac(Sayac.TAVAF, T0); for (double[] m : olc(R, L, kosul)) { s.ekle(T0 + (long) (m[0] + 1) * 1000, Sayac.KABE_LAT + m[2] / KY, Sayac.KABE_LON + m[1] / KX, m[3]); if ((geri == 0 || m[0] > don) && s.uyari != null && s.uyari.startsWith("Ters")) c[geri] = 1; }
            }
            return c; }).toArray(int[][]::new);
        double yersiz = 0, yerinde = 0; for (int[] x : X) { yersiz += 100. * x[0] / n; yerinde += 100. * x[1] / n; } boolean iyi = yersiz <= 5 && yerinde >= (kosul < 2 ? 85 : 40); if (!iyi) hata++;
        System.out.printf(Locale.ROOT, "%s 'ters yön' uyarısı, %s: doğru yürüyene yersiz %%%.1f, dört dakika ters yürüyene %%%.0f%n", iyi ? "✔" : "✘", KOSUL[kosul], yersiz, yerinde);
    }

    static int hata = 0;
    static void satir(String ad, int n, long sessiz, double enCok, long soru, long cevapli, double cEnCok) {
        boolean iyi = sessiz <= n * enCok / 100 && cevapli <= n * cEnCok / 100; if (!iyi) hata++;
        System.out.printf(Locale.ROOT, "%s %s: %d yürüyüş, sormadan yanlış %d (%%%.2f), sorulan %%%d, doğru cevaptan sonra yanlış %d (%%%.2f)%n", iyi ? "✔" : "✘", ad, n, sessiz, 100. * sessiz / n, Math.round(100. * soru / n), cevapli, 100. * cevapli / n);
    }

    public static void main(String[] a) throws Exception {
        System.setOut(new java.io.PrintStream(System.out, true, "UTF-8")); final int N = a.length > 0 ? Integer.parseInt(a[0]) : 2500;
        // yarıçap aralığı (0: sa'y), izin verilen sessiz hata %, doğru cevaptan sonraki hata %. Kâbe'nin dibinde GPS payı turun kendisi kadar: uygulama orada ayrıca uyarır
        double[][] D = { { 9, 16, .9, 12 }, { 16, 45, .15, 1.6 }, { 45, 110, .05, .1 }, { 0, 0, .05, .2 } };
        for (double[] d : D) for (int kapan = 0; kapan < 2; kapan++) {
            final boolean kap = kapan > 0, sy = d[0] == 0; long sessiz = 0, soru = 0, cevap = 0; int n = 0;
            for (int k = 0; k < 5; k++) { final int kosul = k; int[][] X = IntStream.range(0, kap ? N / 2 : N).parallel().mapToObj(i -> {
                Random R = new Random(i * 7919L + kosul * 31 + (long) d[0] * 1009); List<double[]> L = new ArrayList<>(); double son = Math.floor(ar(R, 2, 7)) + ar(R, .3, .65); if (sy) hat(R, L, son); else daire(R, L, ar(R, d[0], d[1]), son * 360, true);
                List<double[]> O = olc(R, L, kosul); int g = (int) son, t = sy ? Sayac.SAY : Sayac.TAVAF, x[] = say(L, O, t, false, kap), c[] = say(L, O, t, true, kap); return new int[] { x[0] != g && x[2] == 0 ? 1 : 0, x[2] != 0 ? 1 : 0, c[0] != g ? 1 : 0 }; }).toArray(int[][]::new);
                n += X.length; for (int[] x : X) { sessiz += x[0]; soru += x[1]; cevap += x[2]; } }
            satir((sy ? "sa'y" : "tavaf " + (int) d[0] + "-" + (int) d[1] + " m") + (kap ? ", uygulama da kapandı" : ""), n, sessiz, d[2], soru, cevap, d[3]);
        }
        for (int k = 0; k < 5; k++) tersYon(k, N / 2);
        for (int k = 0; k < 5; k++) { final int kosul = k; int[][] X = IntStream.range(0, N).parallel().mapToObj(i -> {
            Random R = new Random(i * 7919L + kosul * 31 + 77); List<double[]> L = umre(R), O = olc(R, L, kosul); int[] x = say(L, O, Sayac.TAVAF, false, i % 3 == 0), c = say(L, O, Sayac.TAVAF, true, i % 3 == 0);
            return new int[] { x[0] != 7 && (x[2] & 1) == 0 || x[1] >= 0 && x[1] != 7 && (x[2] & 2) == 0 ? 1 : 0, x[2] != 0 ? 1 : 0, c[0] < 7 || c[1] != 7 ? 1 : 0 }; }).toArray(int[][]::new);
            long sessiz = 0, soru = 0, cevap = 0; for (int[] x : X) { sessiz += x[0]; soru += x[1]; cevap += x[2]; } satir("baştan sona umre, " + KOSUL[k], X.length, sessiz, .1, soru, cevap, .5); }
        System.out.println(hata == 0 ? "Hepsi tamam ✔" : hata + " sorun ✘"); System.exit(hata == 0 ? 0 : 1);
    }
}
