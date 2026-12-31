package io.github.enesozkayaa.tavafsayaci;

import java.util.ArrayList;
import java.util.List;

/**
 * Tavaf ve sa'y şavtlarını GPS konumlarından sayar. Android'e bağlı değildir;
 * bilgisayarda da test edilebilir (test/SayacTest.java).
 *
 * Tavaf: Kâbe merkezine göre yön (açı) izlenir. Hacerülesved hizasından başlayıp
 *        Kâbe solda kalacak şekilde (saat yönünün tersine) her 360° bir şavttır.
 *        Açı ve dönüş hızı birlikte süzülür (Kalman): GPS saptığında, Kâbe'nin öbür yanına düşen
 *        ölçümler turu bozmasın diye her ölçüm uzaklığına ve hassasiyetine göre tartılır.
 * Sa'y:  Safâ-Merve hattı üzerindeki ilerleme izlenir. Safâ'dan Merve'ye varış 1,
 *        Merve'den Safâ'ya dönüş 2 ... 7. şavt Merve'de biter.
 * Kesinti: konum gelmediyse ya da uygulama kapandıysa ve arada şavt atlanmış olabilecekse sayı "şüpheli" olur;
 *        kullanıcıya kaçıncı şavtta olduğu sorulur (savtKur).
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
    static final double RAD = 180 / Math.PI;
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

    /** Konuma ne kadar güvenilebilir (0-1): Kâbe'ye yaklaştıkça ve GPS zayıfladıkça düşer. */
    public double guven = 1;

    // tavaf: son birkaç konumun ortalaması yalnız uzaklık göstergesi içindir
    static final int PENCERE = 5;
    private final double[][] son = new double[PENCERE][];
    private int sonSayi = 0;
    // tavaf süzgeci (derece): açı, hız, belirsizlikler, ortalama yarıçap ve hassasiyet
    private boolean var = false;
    private double fx = 0, fv = 0, fa = 0, fb = 0, fc = 0, fr = 0, fh = 0;
    private double kayma = 0;       // sayılan açı = fx - kayma
    private int hizala = 0;         // ilk konumda yapılacak hizalama: 1 "buradayım", 2 elle şavt eklendi
    private long ft = 0, turBasi = 0, tersSus = 0;      // tersSus: "ters yön" uyarısı bu zamana kadar verilmez
    private double enKisaTur = 0, enIleri = -1e9;       // enIleri: ulaşılan en ileri açı
    // sa'y
    private int sonUc = 0;          // 0 yok, -1 Safâ, +1 Merve
    // Tepeye varış: 45 m kala değil, tepeye gelince sayılır (erken "tamamlandı" sesi kimseyi yarı yoldan döndürmesin)
    private int varan = 0;                    // yaklaşılan uç
    private double enYakin, isaret;           // tepeye kalan en kısa yol (m)
    private long durma;                       // son yaklaşma zamanı
    private final double[] sonT = new double[PENCERE];
    private int sonTSayi = 0;
    // kesinti
    /** 0 değilse sayı şaşmış olabilir: toplam kesinti (sn) ve arada atılabilecek en çok şavt. */
    public int supheliSn = 0, supheliCok = 0;
    long sonKonum = 0;                        // işe yarar (hassasiyeti yeterli) son konumun zamanı
    double sonLat = 0, sonLon = 0;
    private double bekleyen = 0;              // bakılacak kesinti (sn)
    private long donus = 0;                   // kesintiden sonra sayım alanındaki ilk ölçümün zamanı
    private double[] kesit = { 0, 0, 0 };     // kesintiden hemen önceki durum (kesitAl)

    public Sayac(int tur, long baslangic) { this.tur = tur; this.baslangic = baslangic; }

    /** Yeni konum. Tamamlanan yeni şavt varsa onun numarasını, yoksa 0 döndürür. */
    public int ekle(long zaman, double lat, double lon, double hassasiyet) {
        sonHassasiyet = hassasiyet;
        int once = savt;
        boolean sayildi = hassasiyet <= EN_KOTU_HASSASIYET;
        if (sayildi) {
            kesintiBak(zaman, lat, lon);
            if (tur == TAVAF) tavaf(zaman, lat, lon, hassasiyet); else say(zaman, lat, lon, hassasiyet);
        } else {
            uyari = "GPS zayıf (±" + Math.round(hassasiyet) + " m), bu ölçüm sayılmadı";
            if (varan != 0 && varan != sonUc && zaman - durma >= 40000) vardi();     // tepede GPS iyice zayıfladıysa
        }
        noktalar.add(new Nokta(zaman, lat, lon, hassasiyet, savt, sayildi));
        return savt > once ? savt : 0;
    }

    private void tavaf(long zaman, double lat, double lon, double h) {
        double[] p = yerel(KABE_LAT, KABE_LON, lat, lon);
        son[sonSayi % PENCERE] = p;
        sonSayi++;
        int n0 = Math.min(sonSayi, PENCERE);
        double e = 0, k = 0;
        for (int i = 0; i < n0; i++) { e += son[i][0] / n0; k += son[i][1] / n0; }
        sonUzaklik = Math.sqrt(e * e + k * k);
        if (sonUzaklik > 600) { uyari = "Kâbe'den çok uzaktasın (" + Math.round(sonUzaklik) + " m)"; return; }
        uyari = null;
        double r = Math.sqrt(p[0] * p[0] + p[1] * p[1]);
        if (r < 1) return;           // tam merkez: yön belirsiz
        // Hacerülesved hizasından saat yönünün tersine açı (0-360)
        double faz = norm360(HACER_YON - Math.toDegrees(Math.atan2(p[0], p[1]))), s = Math.max(4, h * 0.7);
        if (!var) {
            var = true; ft = zaman; fr = r; fh = h; fv = 0; fx = faz > 180 ? faz - 360 : faz;
            fa = Math.pow(s * RAD / Math.max(6, r), 2); fb = 0; fc = Math.pow(1.2 * RAD / Math.max(9, r), 2);
            if (hizala > 0) { kayma = fx - savt * 360 - (hizala == 2 ? faz : 0); hizala = 0; }
            else if (!basladi && fx >= 0 && fx < 40) { basladi = true; turBasi = zaman; }
            guncelleIlerleme();
            return;
        }
        double ara = (zaman - ft) / 1000.0, dt = Math.max(0.05, Math.min(30, ara));
        ft = Math.max(ft, zaman);
        fr += (r - fr) * Math.min(1, dt / 25); fh += (h - fh) * Math.min(1, dt / 15);
        double R = Math.max(9, fr), m = RAD / R;             // m: 1 metre kaç derece
        double zor = Math.max(0, Math.min(1, (fh / R - 0.2) / 0.35));     // 0 rahat, 1 Kâbe'ye çok yakın ya da GPS zayıf
        guven = 1 - zor;
        // ileri taşı; uzun kesintide yürümeyi sürdürdüğü varsayılır: durmuş da olsa 300 dereceye kadar ilerlemiş de olsa doğru tura oturur
        // 7 şavt bittiyse hiçbir şey varsayılmaz: Safâ'ya geçerken 8. şavt sayılmasın
        fx += savt >= 7 && ara > 4 ? 0 : ara > 24 ? Math.min(125, Math.max(fv, 0.9 * m) * ara / 2) : fv * Math.min(12, dt);
        double q = Math.pow((0.35 - 0.25 * zor) * m, 2), t2 = dt * dt;
        double a = fa + 2 * fb * dt + fc * t2 + q * t2 * t2 / 4, b = fb + fc * dt + q * t2 * dt / 2, c = fc + q * t2;
        // ölçümle düzelt
        double o = s * (1.3 + 2.7 * zor) * RAD / Math.max(3, Math.min(r, R * 1.3)), S = a + o * o, g = a / S, hk = b / S, fark = norm180(faz - fx);
        fx += g * fark; fv += hk * fark;
        fa = (1 - g) * a; fb = (1 - g) * b; fc = c - hk * b;
        fv = Math.max(-(1.5 - zor) * m, Math.min(2.6 * m, fv));   // yürüyüş hızı sınırı
        if (!basladi) {
            // hizayı ileri yönde geçti mi?
            if (fx >= 0 && fx < 60) { basladi = true; turBasi = zaman; }
            else if (fx >= 180) fx -= 360; else if (fx < -180) fx += 360;
            guncelleIlerleme();
            return;
        }
        // Ters yön: GPS'in oynaması ya da kesintiden dönüşteki sapma değil, gerçekten geriye yürünmüş yol aranır
        if (ara > 24) tersSus = zaman + 30000;
        enIleri = zaman < tersSus ? fx : Math.max(enIleri, fx);
        if (savt < 7 && (enIleri - fx) / m > 20 + 1.5 * fh && fv / m < -0.2 && zor < 0.5) uyari = "Ters yöne gidiyor gibisin (Kâbe solunda kalmalı)";
        if (ara > 10) turBasi = 0;      // ölçüm kesildi: turun ne zaman başladığı bilinmiyor, süresine bakılmaz
        // hizayı 2 metre geçince say; bu sürede atılması imkânsız bir tur ise GPS kaymasıdır, sayma
        if (Math.floor((fx - kayma - 2 * m) / 360.0) > savt) {
            double sure = turBasi > 0 ? (zaman - turBasi) / 1000.0 : 1e9, yol = 2 * Math.PI * fr;
            if (sure < 2 * Math.PI * Math.max(8, fr * 0.7) / 2.2 || (enKisaTur > 0 && sure < 0.5 * enKisaTur && yol / sure > 1.3 && fr < 3 * fh)) kayma += 360;
            else { if (turBasi > 0) enKisaTur = enKisaTur > 0 ? Math.min(enKisaTur, sure) : sure; turBasi = ara > 10 ? 0 : zaman; savt++; }
        }
        guncelleIlerleme();
    }

    private void guncelleIlerleme() {
        if (tur == TAVAF) ilerleme = basladi && var ? Math.max(0, Math.min(1, (fx - kayma) / 360.0 - savt)) : 0;
    }

    private void vardi() { sonUc = varan; varan = 0; savt++; }

    private void say(long zaman, double lat, double lon, double h) {
        double[] hat = hatta(lat, lon);
        double t = hat[0], yan = hat[1], boy = hat[2];       // t: 0 Safâ, 1 Merve
        sonUzaklik = yan;
        if (yan > SAY_YAN_SINIR || t < -0.4 || t > 1.4) { uyari = "Mes'â'dan uzaktasın"; return; }
        uyari = null;
        int uc = t <= SAY_UC ? -1 : t >= 1 - SAY_UC ? 1 : 0;
        if (!basladi) {
            if (uc == -1) { basladi = true; sonUc = -1; }
            else if (uc == 1) uyari = "Sa'y Safâ'dan başlar. Safâ'ya gidince sayım başlayacak.";
        } else {
            sonT[sonTSayi++ % PENCERE] = t;
            if (uc != 0 && uc != sonUc && varan != uc) { varan = uc; enYakin = isaret = 1e9; durma = zaman; }
            if (varan != 0 && varan != sonUc) {
                int n = Math.min(sonTSayi, PENCERE);
                double o = 0;
                for (int i = 0; i < n; i++) o += sonT[i];
                o /= n;
                double kalan = (varan == 1 ? 1 - o : o) * boy;
                enYakin = Math.min(enYakin, kalan);
                if (kalan < isaret - 3) { isaret = kalan; durma = zaman; }
                // vardı, GPS tepeyi eksik gösterirken geri dönüyor ya da tepede duruyor
                if (kalan <= 10 + 0.8 * h || kalan - enYakin >= Math.max(10, 0.7 * h) || zaman - durma >= 25000) vardi();
            }
        }
        if (basladi) ilerleme = Math.max(0, Math.min(1, sonUc == -1 ? t : 1 - t));
    }

    // ---------- Kesinti ----------
    public boolean supheli() { return supheliCok > 0; }
    public void supheliSil() { supheliSn = supheliCok = 0; }
    /** Konum yeni döndü, arada şavt atlanıp atlanmadığına hâlâ bakılıyor. */
    public boolean bakiliyor() { return bekleyen > 0; }

    private void kesintiBak(long zaman, double lat, double lon) {
        double g = (zaman - (sonKonum > 0 ? sonKonum : baslangic)) / 1000.0;
        sonKonum = Math.max(sonKonum, zaman); sonLat = lat; sonLon = lon;
        if (donus > 0 && zaman - donus > 10000) { bekleyen = 0; donus = 0; }
        if (g > 10) { if (bekleyen == 0) kesit = kesitAl(); bekleyen += g; }
        if (bekleyen == 0) return;
        if (!basladi && kabeye(lat, lon) > 500) { bekleyen = 0; return; }      // uzakta ve sayım başlamamış: arada başlamış olamaz
        // Konum dönünce ilk ölçümler çok sapabilir: sayım alanındaki ilk 10 saniyenin ölçümlerinden biri bile şüpheliyse sorulur
        if (!alanda(lat, lon)) return;
        if (donus == 0) donus = zaman;
        int n = atlanan(bekleyen, lat, lon, kesit);
        if (n > 0) { supheliSn += (int) Math.round(bekleyen); supheliCok += n; bekleyen = 0; donus = 0; }
    }

    /** Kesintiye bakarken gereken durum: sayım başlamış mı; tavafta hizaya olan açı, sa'yde gidilen tepeye kalan yol; tavafta yarıçap. */
    private double[] kesitAl() {
        // tepeye varmış ama varış henüz sayılmamış olabilir: o zaman sıradaki tepe arkasındakidir
        double k = tur == TAVAF ? (var ? Math.abs(fx) : 0) : !basladi ? 0 : varan != 0 && varan != sonUc ? ilerleme : 1 - ilerleme;
        return new double[] { basladi ? 1 : 0, k, fr };
    }

    /** Tavaf ya da sa'y yapılan yerin içinde mi? */
    private boolean alanda(double lat, double lon) {
        if (tur == TAVAF) return kabeye(lat, lon) <= 160;
        double[] h = hatta(lat, lon);
        return h[1] <= SAY_YAN_SINIR && h[0] >= -0.4 && h[0] <= 1.4;
    }

    /**
     * Konum g saniye gelmediyse sayı şaşmış olabilir mi? Olabilirse arada atılabilecek en çok şavt, yoksa 0.
     * Tavafta 220 dereceden çok, sa'yde tepeye varıp dönmeye yetecek kadar yürünebildiyse sayaç bunu konumdan anlayamaz.
     * Tavaf başlamamışsa arada hizadan geçip buraya kadar yürümüş olabilir mi diye bakılır.
     */
    private int atlanan(double g, double lat, double lon, double[] k) {
        if (!(g > 10) || savt >= 7 || !alanda(lat, lon)) return 0;
        double yol = 1.9 * g;                 // en hızlı yürüyüş
        boolean basladi = k[0] > 0;
        if (tur == TAVAF) {
            double r = kabeye(lat, lon), R = Math.max(8, 0.75 * (k[2] > 0 ? Math.min(k[2], r) : r)), faz = norm360(HACER_YON - yon(KABE_LAT, KABE_LON, lat, lon));
            double yeter = basladi || faz < 40 || faz > 330 ? 3.8 : Math.min(3.8, 0.75 * (faz + k[1]) / RAD);
            return yol / R > yeter ? (int) Math.ceil(yol / (2 * Math.PI * R)) : 0;
        }
        double[] h = hatta(lat, lon);
        if (!basladi && h[0] <= SAY_UC && yol < 1.7 * h[2]) return 0;
        double kalan = k[1] * h[2];
        return yol > kalan + 30 ? (int) Math.ceil((yol - kalan) / h[2]) + 1 : 0;
    }

    /** Kaç saniyedir işe yarar konum gelmiyor? */
    public int yas(long simdi) { return (int) Math.max(0, (simdi - (sonKonum > 0 ? sonKonum : baslangic)) / 1000); }

    /** Konum gelmiyor ve arada şavt atlanabilecek kadar süre geçti: kullanıcıya haber verilir, şavtını kendi saysın. */
    public boolean kesik(long simdi) {
        int g = yas(simdi);
        return savt < 7 && g >= 45 && (sonKonum == 0 || atlanan(bekleyen + g, sonLat, sonLon, kesitAl()) > 0);
    }

    /** Hacerülesved hizasının dibinde mi (GPS payı kadar)? Orada "3. şavttayım" iki tura da uyar; hizayı geçip geçmediği de sorulur. */
    public boolean hizada() {
        return tur == TAVAF && var && Math.abs(norm180(fx)) < Math.max(10, Math.min(75, 3 * Math.max(3, 0.6 * fh) / Math.max(9, fr) * RAD));
    }

    /** Kullanıcı kaçıncı şavtta olduğunu söyledi (1 ... 7; 8: yedisi bitti). gecti: hizanın dibindeyse 1 geçti, 2 geçmedi; 0 sorulmadı. */
    public void savtKur(int n, int gecti) {
        elleDuzeltme += n - 1 - savt; savt = n - 1; basladi = true;
        if (tur == TAVAF) {
            turBasi = 0; double f = norm180(fx);
            if (var) kayma = fx - savt * 360.0 - (gecti == 0 ? norm360(f) : gecti == 1 ? Math.max(0, f) : 360 + Math.min(-1, f)); else hizala = 2;
        } else {
            sonUc = (savt % 2 == 1) ? 1 : -1; varan = 0;
            double t = sonKonum > 0 ? hatta(sonLat, sonLon)[0] : 0;
            if (sonKonum > 0) ilerleme = Math.max(0, Math.min(1, sonUc == -1 ? t : 1 - t));
        }
        supheliSil();
        guncelleIlerleme();
    }

    /** Elle düzeltme (+1 / -1). */
    public void elle(int fark) {
        supheliSil();      // sayıyı kullanıcı düzeltti
        int yeni = Math.max(0, savt + fark);
        int gercek = yeni - savt;
        if (gercek == 0) return;
        savt = yeni;
        elleDuzeltme += gercek;
        if (tur == TAVAF) {
            if (basladi) { if (var) kayma -= gercek * 360.0; }
            else {   // sayım başlamamıştı: içinde bulunulan şavt gerçek Hacerülesved hizasında bitsin
                basladi = true;
                if (var) { kayma = fx - savt * 360.0 - norm360(fx); turBasi = 0; } else hizala = 2;
            }
        } else { basladi = true; sonUc = (savt % 2 == 1) ? 1 : -1; varan = 0; }
        guncelleIlerleme();
    }

    /** "Şu an Hacerülesved hizasındayım" ya da "Tepedeyim": sayım buraya hizalanır; yarısı geçilmiş şavt tamamlanmış sayılır. */
    public void buradanBasla() {
        if (basladi && ilerleme > 0.5) { savt++; elleDuzeltme++; }
        basladi = true;
        if (tur == TAVAF) { if (var) { kayma = fx - savt * 360.0; turBasi = ft; } else hizala = 1; }
        else { sonUc = (savt % 2 == 1) ? 1 : -1; varan = 0; ilerleme = 0; }
        guncelleIlerleme();
    }

    public boolean bitti() { return savt >= 7; }

    /** Sayımın iç durumu (kayda yazılır; uygulama kapanırsa sayım kaldığı yerden sürdürülür). */
    public double[] halYaz() {
        return new double[] { savt, basladi ? 1 : 0, elleDuzeltme, sonUc, var ? 1 : 0, fx, fv, fa, fb, fc, fr, fh, kayma, hizala, ft, turBasi, enKisaTur, ilerleme,
            supheliSn, supheliCok, sonKonum, sonLat, sonLon, bekleyen, varan, enYakin, isaret, durma };
    }
    public static Sayac halOku(int tur, long baslangic, double[] h) {
        Sayac s = new Sayac(tur, baslangic);
        s.savt = (int) h[0]; s.basladi = h[1] > 0; s.elleDuzeltme = (int) h[2]; s.sonUc = (int) h[3]; s.var = h[4] > 0;
        s.fx = h[5]; s.fv = h[6]; s.fa = h[7]; s.fb = h[8]; s.fc = h[9]; s.fr = h[10]; s.fh = h[11];
        s.kayma = h[12]; s.hizala = (int) h[13]; s.ft = (long) h[14]; s.turBasi = (long) h[15]; s.enKisaTur = h[16]; s.ilerleme = h[17];
        if (h.length > 27) {      // 2.3'ten eski kayıtlarda yok
            s.supheliSn = (int) h[18]; s.supheliCok = (int) h[19]; s.sonKonum = (long) h[20]; s.sonLat = h[21]; s.sonLon = h[22]; s.bekleyen = h[23];
            s.varan = (int) h[24]; s.enYakin = h[25]; s.isaret = h[26]; s.durma = (long) h[27];
        }
        return s;
    }
    void noktaEkle(long z, double la, double lo, double h, int s, boolean say) {
        noktalar.add(new Nokta(z, la, lo, h, s, say));
        if (say && z > sonKonum) { sonKonum = z; sonLat = la; sonLon = lo; }      // eski kayıttan sürdürülüyorsa
    }

    // ---------- Geometri ----------
    /** Kâbe'nin ortasına uzaklık (m). */
    static double kabeye(double lat, double lon) { double[] p = yerel(KABE_LAT, KABE_LON, lat, lon); return Math.sqrt(p[0] * p[0] + p[1] * p[1]); }
    /** Safâ-Merve hattına göre: yolun neresinde (0 Safâ, 1 Merve), hattan kaç metre yanda, hattın boyu (m). */
    static double[] hatta(double lat, double lon) {
        double[] m = yerel(SAFA_LAT, SAFA_LON, MERVE_LAT, MERVE_LON), p = yerel(SAFA_LAT, SAFA_LON, lat, lon);
        double uzun = m[0] * m[0] + m[1] * m[1];
        return new double[] { (p[0] * m[0] + p[1] * m[1]) / uzun, Math.abs(p[0] * m[1] - p[1] * m[0]) / Math.sqrt(uzun), Math.sqrt(uzun) };
    }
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
