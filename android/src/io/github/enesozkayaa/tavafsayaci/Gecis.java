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
 *
 * Safâ'ya vardığı görülmeden konum kesildiyse kullanıcı arada sa'ye başlamış olabilir. O zaman sa'y sayacı
 * "şüpheli" başlar ve kaçıncı şavtta olduğu sorulur.
 */
public class Gecis {
    static final long BEKLE = 60000;      // ms
    static final double YAN = 35;         // hattan en çok bu kadar uzak (m)
    static final double YAYILMA = 25;     // dururken ölçümler ortalamadan en çok bu kadar sapar (m)
    static final double DURMA = 12;       // beklemenin başı ile sonu arasındaki en büyük yer değişimi (m)
    static final double YOL = 0.62;
    static final long AYRILMA = 30000;    // ms; konum dönünce ilk ölçümler çok sapabilir

    public Sayac aday = null;
    /** Şu an Safâ'da duruyor. */
    public boolean safada = false;

    private final double[][] son = new double[Sayac.PENCERE][];
    private int sonSayi = 0;
    private final ArrayDeque<double[]> iz = new ArrayDeque<>();   // zaman, doğu, kuzey
    // Safâ'ya varmadan önceki kesinti: son konumun zamanı ve yeri, bakılacak süre (sn), dönüş anı, bulunan şüphe
    private long sonZaman = 0, donus = 0;
    private double sonE = 0, sonK = 0, kesE = 0, kesK = 0, bekleyen = 0;
    private int bosSn = 0, bosCok = 0;
    // tek ölçüm sapmış olabilir: yolda yürüdüğüne ya da oradan ayrıldığına art arda ölçümlerle karar verilir
    private int yolda = 0, disari = 0;
    private long disAn = 0;

    /** Tavafla birlikte kurulur. Tavaf kaydından sürdürülüyorsa konumları yeniden oynatılır: Safâ'ya varmış, sa'ye başlamış olabilir. */
    public Gecis(Sayac tavaf) {
        double[] p = Sayac.yerel(Sayac.SAFA_LAT, Sayac.SAFA_LON, Sayac.KABE_LAT, Sayac.KABE_LON);
        sonZaman = tavaf.baslangic; sonE = p[0]; sonK = p[1];
        for (Sayac.Nokta n : tavaf.noktalar) ekle(n.zaman, n.lat, n.lon, n.hassasiyet);
    }

    /** Yeni konum. Artık sa'y yapıldığından emin olunduğunda true döner. */
    public boolean ekle(long zaman, double lat, double lon, double hassasiyet) {
        if (hassasiyet > Sayac.EN_KOTU_HASSASIYET) { if (aday != null) aday.ekle(zaman, lat, lon, hassasiyet); return false; }
        double[] p = Sayac.yerel(Sayac.SAFA_LAT, Sayac.SAFA_LON, lat, lon);
        if (aday == null && sonZaman > 0) kesintiBak(zaman, lat, lon);
        if (zaman - sonZaman > 10000) sonSayi = 0;      // eski yerler ortalamaya karışmasın, Safâ'ya varış kaçmasın
        sonZaman = zaman; sonE = p[0]; sonK = p[1];
        son[sonSayi % Sayac.PENCERE] = p;
        sonSayi++;
        int n = Math.min(sonSayi, Sayac.PENCERE);
        double e = 0, k = 0;
        for (int i = 0; i < n; i++) { e += son[i][0] / n; k += son[i][1] / n; }
        double[] m = Sayac.yerel(Sayac.SAFA_LAT, Sayac.SAFA_LON, Sayac.MERVE_LAT, Sayac.MERVE_LON);
        double uzun = m[0] * m[0] + m[1] * m[1];
        double t = (e * m[0] + k * m[1]) / uzun, yan = Math.abs(e * m[1] - k * m[0]) / Math.sqrt(uzun);
        boolean tepede = yan <= YAN && t >= -0.10 && t <= Sayac.SAY_UC;
        if (yan <= (aday == null ? 45 : 75) && t >= -0.3) disari = 0; else if (disari++ == 0) disAn = zaman;
        boolean ayrildi = disari >= 3 && zaman - disAn >= AYRILMA;
        if (aday == null) {
            if (ayrildi) bosSn = bosCok = 0;      // Mes'â'da değil, sa'ye başlamamış
            if (!tepede) { bosalt(); return false; }
            aday = yeniSay(zaman);
        }
        aday.ekle(zaman, lat, lon, hassasiyet);
        if (ayrildi) { aday = null; bosalt(); return false; }   // oradan ayrıldı
        if (tepede) iz.add(new double[] { zaman, e, k }); else iz.clear();
        while (!iz.isEmpty() && iz.peekFirst()[0] < zaman - BEKLE - 5000) iz.pollFirst();
        safada = duruyor(zaman);
        yolda = aday.basladi && yan <= YAN && (t >= YOL || aday.savt > 0) ? yolda + 1 : 0;
        return safada || yolda >= 2;      // tek ölçüm sapmış olabilir
    }

    /** Yeni sa'y sayacı (geçiş düğmesi de bunu kullanır). */
    public Sayac yeniSay(long baslangic) {
        Sayac s = new Sayac(Sayac.SAY, baslangic);
        s.supheliSn = bosSn; s.supheliCok = bosCok; bosSn = bosCok = 0;
        return s;
    }

    private void kesintiBak(long zaman, double lat, double lon) {
        double g = (zaman - sonZaman) / 1000.0;
        if (donus > 0 && zaman - donus > 10000) { bekleyen = 0; donus = 0; }
        if (g > 10) { if (bekleyen == 0) { kesE = sonE; kesK = sonK; } bekleyen += g; donus = zaman; }
        if (bekleyen == 0) return;
        double[] h = Sayac.hatta(lat, lon);
        double yol = 1.9 * bekleyen - Math.hypot(kesE, kesK);      // önce Safâ'ya gitmesi gerekir
        if (h[1] > Sayac.SAY_YAN_SINIR || h[0] < -0.4 || h[0] > 1.4 || yol <= (h[0] <= Sayac.SAY_UC ? 1.7 * h[2] : Math.max(30, 0.7 * h[0] * h[2]))) return;
        bosSn += (int) Math.round(bekleyen); bosCok += (int) Math.ceil(yol / h[2]) + 1;
        bekleyen = 0; donus = 0; disari = 0;      // buradan ayrılıp ayrılmadığına yeniden bakılır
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
