package io.github.enesozkayaa.tavafsayaci;

import java.util.ArrayDeque;

/**
 * Tavaftan sonra Safâ'ya varıldığını konumdan anlar ve sa'y sayımını hazırlar (test/SayacTest.java ile sınanır).
 * Tavafın sayısına karışmaz: sa'y ayrı bir sayaçta ("aday") ilerler, emin olununca servis o sayaca geçer.
 *
 * Emin olmanın iki yolu var:
 *  - Safâ'da durmak: tepenin çevresinde BEKLE süresince yer değiştirmeden kalmak (dua ederken olduğu gibi)
 *  - Mes'â'da yürümek: Safâ'dan başlayıp yolun YOL kadarını hattan ayrılmadan yürümek
 * Üst katlarda geniş daireyle yapılan tavaf, yolun yarısına yakınını Mes'â ile aynı çizgide gider;
 * sınırlar o yürüyüşü sa'y sanmayacak kadar dardır.
 */
public class Gecis {
    static final long BEKLE = 60000;      // ms
    static final double YAN = 35;         // hattan en çok bu kadar uzak (m)
    static final double YAYILMA = 25;     // dururken ölçümler ortalamadan en çok bu kadar sapar (m)
    static final double DURMA = 12;       // beklemenin başı ile sonu arasındaki en büyük yer değişimi (m)
    static final double YOL = 0.62;

    public Sayac aday = null;
    /** Şu an Safâ'da duruyor. */
    public boolean safada = false;

    private final double[][] son = new double[Sayac.PENCERE][];
    private int sonSayi = 0;
    private final ArrayDeque<double[]> iz = new ArrayDeque<>();   // zaman, doğu, kuzey

    /** Yeni konum. Artık sa'y yapıldığından emin olunduğunda true döner. */
    public boolean ekle(long zaman, double lat, double lon, double hassasiyet) {
        if (hassasiyet > Sayac.EN_KOTU_HASSASIYET) { if (aday != null) aday.ekle(zaman, lat, lon, hassasiyet); return false; }
        son[sonSayi % Sayac.PENCERE] = Sayac.yerel(Sayac.SAFA_LAT, Sayac.SAFA_LON, lat, lon);
        sonSayi++;
        int n = Math.min(sonSayi, Sayac.PENCERE);
        double e = 0, k = 0;
        for (int i = 0; i < n; i++) { e += son[i][0] / n; k += son[i][1] / n; }
        double[] m = Sayac.yerel(Sayac.SAFA_LAT, Sayac.SAFA_LON, Sayac.MERVE_LAT, Sayac.MERVE_LON);
        double uzun = m[0] * m[0] + m[1] * m[1];
        double t = (e * m[0] + k * m[1]) / uzun, yan = Math.abs(e * m[1] - k * m[0]) / Math.sqrt(uzun);
        boolean tepede = yan <= YAN && t >= -0.10 && t <= Sayac.SAY_UC;
        if (aday == null) {
            if (!tepede) { bosalt(); return false; }
            aday = new Sayac(Sayac.SAY, zaman);
        }
        aday.ekle(zaman, lat, lon, hassasiyet);
        if (yan > 75 || t < -0.3) { aday = null; bosalt(); return false; }   // oradan ayrıldı
        if (tepede) iz.add(new double[] { zaman, e, k }); else iz.clear();
        while (!iz.isEmpty() && iz.peekFirst()[0] < zaman - BEKLE - 5000) iz.pollFirst();
        safada = duruyor(zaman);
        return safada || (aday.basladi && yan <= YAN && (t >= YOL || aday.savt > 0));
    }

    private void bosalt() { iz.clear(); safada = false; }

    private boolean duruyor(long zaman) {
        if (iz.size() < 8 || zaman - iz.peekFirst()[0] < BEKLE) return false;
        double t0 = iz.peekFirst()[0], uc = (zaman - t0) / 3.0;
        double[] o = new double[3], bas = new double[3], bit = new double[3];
        for (double[] p : iz) {
            topla(o, p);
            if (p[0] <= t0 + uc) topla(bas, p);
            if (p[0] >= zaman - uc) topla(bit, p);
        }
        if (bas[0] == 0 || bit[0] == 0) return false;
        if (Math.hypot(bas[1] / bas[0] - bit[1] / bit[0], bas[2] / bas[0] - bit[2] / bit[0]) > DURMA) return false;
        for (double[] p : iz) if (Math.hypot(p[1] - o[1] / o[0], p[2] - o[2] / o[0]) > YAYILMA) return false;
        return true;
    }
    private static void topla(double[] a, double[] p) { a[0]++; a[1] += p[1]; a[2] += p[2]; }
}
