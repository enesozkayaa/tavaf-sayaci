package io.github.enesozkayaa.tavafsayaci;

import java.util.ArrayList;
import java.util.List;

/**
 * Tavaf ve sa'y şavtlarını GPS konumlarından sayar. Android'e bağlı değildir;
 * bilgisayarda da test edilebilir (test/SayacTest.java).
 *
 * Tavaf: Kâbe merkezine göre yön (açı) izlenir. Hacerülesved hizasından başlayıp
 *        Kâbe solda kalacak şekilde (saat yönünün tersine) her 360° bir şavttır.
 * Sa'y:  Safâ-Merve hattı üzerindeki ilerleme izlenir. Safâ'dan Merve'ye varış 1,
 *        Merve'den Safâ'ya dönüş 2 ... 7. şavt Merve'de biter.
 */
public class Sayac {
    public static final int TAVAF = 1, SAY = 2;

    // Konumlar (OpenStreetMap)
    public static final double KABE_LAT = 21.42251713, KABE_LON = 39.82618245;
    public static final double HACER_LAT = 21.4224985, HACER_LON = 39.8262546;
    public static final double SAFA_LAT = 21.4217996, SAFA_LON = 39.8274307;
    public static final double MERVE_LAT = 21.4251754, MERVE_LON = 39.8271276;
    /** Kâbe merkezinden Hacerülesved köşesine yön (derece, kuzeyden saat yönünde). */
    public static final double HACER_YON = yon(KABE_LAT, KABE_LON, HACER_LAT, HACER_LON);

    public static final double EN_KOTU_HASSASIYET = 40;  // metre; daha kötü ölçümler sayılmaz
    static final double ATLAMA_SINIRI = 90;              // bir ölçümde bundan büyük açı sıçraması gürültüdür
    static final double SAY_UC = 0.12;                   // hattın uçlarındaki %12 tepe alanı sayılır
    static final double SAY_YAN_SINIR = 90;              // hattan yana bu kadar metre uzak ölçümler sayılmaz

    public static class Nokta {
        public final long zaman; public final double lat, lon, hassasiyet; public final int savt; public final boolean sayildi;
        Nokta(long z, double la, double lo, double h, int s, boolean say) { zaman = z; lat = la; lon = lo; hassasiyet = h; savt = s; sayildi = say; }
    }

    public final int tur;
    public final long baslangic;
    public int savt = 0;            // tamamlanan şavt
    public boolean basladi = false; // tavafta Hacerülesved hizası geçildi mi / sa'yde Safâ'ya varıldı mı
    public double ilerleme = 0;     // şu anki şavtın ne kadarı bitti (0-1)
    public double sonHassasiyet = -1;
    public double sonUzaklik = -1;  // tavafta Kâbe'ye, sa'yde hatta uzaklık (m)
    public String uyari = null;     // ekranda gösterilecek kısa uyarı
    public int elleDuzeltme = 0;
    public final List<Nokta> noktalar = new ArrayList<>();

    // tavaf
    private Double oncekiFaz = null;
    // son birkaç konumun ortalaması (GPS dalgalanmasını yumuşatır)
    static final int PENCERE = 5;
    private final double[][] son = new double[PENCERE][];
    private int sonSayi = 0;
    private double toplam = 0;      // Hacerülesved hizasından beri dönülen açı (derece)
    // sa'y
    private int sonUc = 0;          // 0 yok, -1 Safâ, +1 Merve

    public Sayac(int tur, long baslangic) { this.tur = tur; this.baslangic = baslangic; }

    /** Yeni konum. Tamamlanan yeni şavt varsa onun numarasını, yoksa 0 döndürür. */
    public int ekle(long zaman, double lat, double lon, double hassasiyet) {
        sonHassasiyet = hassasiyet;
        int once = savt;
        boolean sayildi = hassasiyet <= EN_KOTU_HASSASIYET;
        if (sayildi) {
            if (tur == TAVAF) tavaf(lat, lon); else say(lat, lon);
        } else {
            uyari = "GPS zayıf (±" + Math.round(hassasiyet) + " m), bu ölçüm sayılmadı";
        }
        noktalar.add(new Nokta(zaman, lat, lon, hassasiyet, savt, sayildi));
        return savt > once ? savt : 0;
    }

    private void tavaf(double lat, double lon) {
        // Kâbe merkezli yerel düzlemde son PENCERE konumun ortalaması
        son[sonSayi % PENCERE] = yerel(KABE_LAT, KABE_LON, lat, lon);
        sonSayi++;
        int n0 = Math.min(sonSayi, PENCERE);
        double e = 0, k = 0;
        for (int i = 0; i < n0; i++) { e += son[i][0]; k += son[i][1]; }
        e /= n0; k /= n0;
        double d = Math.sqrt(e * e + k * k);
        sonUzaklik = d;
        if (d > 600) { uyari = "Kâbe'den çok uzaktasın (" + Math.round(d) + " m)"; return; }
        if (d < 3) { uyari = null; return; } // merkeze çok yakın: yön belirsiz
        // Hacerülesved hizasından saat yönünün tersine ilerleme (0-360)
        double faz = norm360(HACER_YON - norm360(Math.toDegrees(Math.atan2(e, k))));
        uyari = null;
        if (oncekiFaz == null) {
            oncekiFaz = faz;
            if (!basladi && faz < 40) { basladi = true; toplam = faz; }
            guncelleIlerleme();
            return;
        }
        double fark = norm180(faz - oncekiFaz);
        oncekiFaz = faz;
        if (Math.abs(fark) > ATLAMA_SINIRI) return; // gürültü
        if (!basladi) {
            // Hizayı ileri yönde geçti mi? (faz 360'tan 0'a döndü)
            if (fark > 0 && faz - fark < 0) { basladi = true; toplam = faz; }
            else if (fark < 0 && faz < 40 && faz - fark >= 40) { /* geri gidiyor */ }
            guncelleIlerleme();
            return;
        }
        toplam += fark;
        if (fark < -20) uyari = "Ters yöne gidiyor gibisin (Kâbe solunda kalmalı)";
        int n = (int) Math.floor(toplam / 360.0);
        if (n > savt) savt = n;
        guncelleIlerleme();
    }

    private void guncelleIlerleme() {
        if (tur == TAVAF) {
            if (!basladi) { ilerleme = 0; return; }
            double i = toplam / 360.0 - savt;
            ilerleme = Math.max(0, Math.min(1, i));
        }
    }

    private void say(double lat, double lon) {
        // Safâ'yı başlangıç kabul eden yerel düzlem (metre)
        double[] m = yerel(SAFA_LAT, SAFA_LON, MERVE_LAT, MERVE_LON);
        double[] p = yerel(SAFA_LAT, SAFA_LON, lat, lon);
        double uzun = m[0] * m[0] + m[1] * m[1];
        double t = (p[0] * m[0] + p[1] * m[1]) / uzun;       // 0 Safâ, 1 Merve
        double yan = Math.abs(p[0] * m[1] - p[1] * m[0]) / Math.sqrt(uzun);
        sonUzaklik = yan;
        if (yan > SAY_YAN_SINIR || t < -0.4 || t > 1.4) { uyari = "Mes'â'dan uzaktasın"; return; }
        uyari = null;
        int uc = t <= SAY_UC ? -1 : t >= 1 - SAY_UC ? 1 : 0;
        if (!basladi) {
            if (uc == -1) { basladi = true; sonUc = -1; }
            else if (uc == 1) uyari = "Sa'y Safâ'dan başlar. Safâ'ya gidince sayım başlayacak.";
        } else if (uc != 0 && uc != sonUc) {
            sonUc = uc;
            savt++;
        }
        if (basladi) ilerleme = Math.max(0, Math.min(1, sonUc == -1 ? t : 1 - t));
    }

    /** Elle düzeltme (+1 / -1). */
    public void elle(int fark) {
        int yeni = Math.max(0, savt + fark);
        int gercek = yeni - savt;
        savt = yeni;
        elleDuzeltme += gercek;
        if (tur == TAVAF) { toplam += gercek * 360.0; if (!basladi) { basladi = true; toplam = savt * 360.0; } }
        else if (gercek != 0) { if (!basladi) { basladi = true; } sonUc = (savt % 2 == 1) ? 1 : -1; }
        guncelleIlerleme();
    }

    /** "Şu an Hacerülesved hizasındayım" ya da "Safâ'dayım": sayımı buradan başlat. */
    public void buradanBasla() {
        basladi = true;
        if (tur == TAVAF) { toplam = savt * 360.0; } else { sonUc = (savt % 2 == 1) ? 1 : -1; }
        guncelleIlerleme();
    }

    public boolean bitti() { return savt >= 7; }

    // ---------- Geometri ----------
    public static double mesafe(double la1, double lo1, double la2, double lo2) {
        double r = Math.PI / 180, R = 6371000;
        double dLa = (la2 - la1) * r, dLo = (lo2 - lo1) * r;
        double h = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
        return 2 * R * Math.asin(Math.sqrt(h));
    }
    public static double yon(double la1, double lo1, double la2, double lo2) {
        double[] p = yerel(la1, lo1, la2, lo2);
        return norm360(Math.toDegrees(Math.atan2(p[0], p[1])));
    }
    /** (doğu, kuzey) metre */
    static double[] yerel(double la0, double lo0, double la, double lo) {
        double k = 111320.0;
        return new double[] { (lo - lo0) * k * Math.cos(Math.toRadians(la0)), (la - la0) * 110574.0 };
    }
    static double norm360(double a) { a %= 360; return a < 0 ? a + 360 : a; }
    static double norm180(double a) { a = norm360(a); return a > 180 ? a - 360 : a; }

    /** Kuzeyden saat yönünde a derece, r metre uzaktaki nokta (deneme modu ve testler için). */
    public static double[] noktaYonde(double la0, double lo0, double aci, double r) {
        double e = r * Math.sin(Math.toRadians(aci)), n = r * Math.cos(Math.toRadians(aci));
        return new double[] { la0 + n / 110574.0, lo0 + e / (111320.0 * Math.cos(Math.toRadians(la0))) };
    }
}
