package io.github.enesozkayaa.tavafsayaci;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ServiceInfo;
import android.location.Location;
import android.location.LocationListener;
import android.location.LocationManager;
import android.media.AudioManager;
import android.media.ToneGenerator;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.speech.tts.TextToSpeech;

import java.util.Locale;

/**
 * Ekran kapalıyken de konumu izleyip şavtları sayan ön plan servisi.
 * Bildirim çubuğunda "Tavaf: 3 / 7" gibi sayıyı gösterir.
 * Konum kesilirse söyler; dönünce arada şavt atlanmış olabilecekse kaçıncı şavtta olduğunu sorar (Sayac.supheli).
 */
public class TakipServisi extends Service implements LocationListener {
    public static final String BASLA = "basla", BITIR = "bitir", DEVAM = "devam";
    static final String KANAL = "takip", KANAL2 = "hatirlatma";
    static final int BILDIRIM_NO = 7, HATIRLATMA_NO = 8;

    /** Çalışan sayım (yoksa null). Ekran bunu okur. */
    static volatile Sayac aktif = null;
    static volatile boolean deneme = false;
    static volatile String sonBitenId = null;
    static TakipServisi ornek = null;
    /** Sa'ye geçildiyse önceki tavaf: ilk sa'y şavtına kadar o da sayılmaya devam eder ki "Geri al" kayıpsız olsun. */
    static volatile Sayac onceki = null;
    /** Tavaf bitmeden Safâ'da duruluyor (ekranda öneri göstermek için). */
    static volatile boolean safada = false;
    private Gecis gecis = null;
    private boolean otoKapali = false;     // kullanıcı geçişi geri aldı: bu tavafta bir daha kendiliğinden geçme
    private final java.util.concurrent.ExecutorService yazici = java.util.concurrent.Executors.newSingleThreadExecutor();

    private LocationManager konum;
    private TextToSpeech ses;
    private boolean sesHazir = false;
    private PowerManager.WakeLock uyanik;
    private int kayitSayaci = 0;
    private final Handler ana = new Handler(Looper.getMainLooper());

    // Zaman: sayım ortasında telefonun saati düzeltilse de şaşmasın diye telefonun açılışından beri geçen süreyle ölçülür
    private static long saatFark = 0;
    static java.util.function.LongSupplier saat = System::currentTimeMillis;      // telefonun saati (sınamada değiştirilir)
    static long simdi() { return saatFark + SystemClock.elapsedRealtime(); }
    private long dinlemeBasi = 0, sonGps = 0, sonIyi = 0;      // dinlemeye başlama; son iyi GPS konumu; son iyi konum
    private double agLat = 0, agLon = 0;                       // son ağ konumu
    private long sonGelis = 0; private int zamansiz = 0;       // zamanı hep geride kalan GPS konumları
    private boolean kayip = false;                             // konumun kesildiği kullanıcıya söylendi
    private long sozAn = 0, ezanYazili = 0;                    // son söz ne zaman söylendi, bildirimde hangi ezan yazıyor

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public void onCreate() {
        super.onCreate();
        ornek = this;
        ses = new TextToSpeech(this, durum -> {
            if (durum == TextToSpeech.SUCCESS) {
                int s = ses.setLanguage(new Locale("tr", "TR"));
                sesHazir = s != TextToSpeech.LANG_MISSING_DATA && s != TextToSpeech.LANG_NOT_SUPPORTED;
            }
        });
    }

    @Override public int onStartCommand(Intent niyet, int bayrak, int no) {
        String eylem = niyet == null ? null : niyet.getAction();
        if (BASLA.equals(eylem)) {
            int tur = niyet.getIntExtra("tur", Sayac.TAVAF);
            deneme = niyet.getBooleanExtra("deneme", false);
            saatFark = saat.getAsLong() - SystemClock.elapsedRealtime();
            yeniSayim(new Sayac(tur, simdi()));
        } else if (DEVAM.equals(eylem)) {
            Sayac s = Depo.yukle(this, String.valueOf(niyet.getStringExtra("id")));
            deneme = false;
            saatFark = saat.getAsLong() - SystemClock.elapsedRealtime();
            yeniSayim(s != null ? s : new Sayac(Sayac.TAVAF, simdi()));
        } else if (BITIR.equals(eylem)) {
            bitir();
        } else if (aktif == null) {
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    private void yeniSayim(Sayac s) {
        aktif = s; onceki = null; gecis = s.tur == Sayac.TAVAF ? new Gecis(s) : null; otoKapali = false; safada = false; sonBitenId = null;
        kayip = false; dinlemeBasi = simdi(); sonGps = sonIyi = sonGelis = 0; zamansiz = 0; agLat = agLon = 0;
        ana.removeCallbacks(nabiz);
        if (!deneme) ana.postDelayed(nabiz, 5000);
        suruyor(s);
        kanalKur();
        if (deneme) bildirimiGuncelle(); else onPlanaGec();      // denemede konum kullanılmaz, izin de gerekmez
        if (konum != null) { try { konum.removeUpdates(this); } catch (Exception e) { /* yok */ } }
        if (!deneme) konumuBaslat();
        uyanikTut(true);
    }

    /** Süren sayımın kimliği: telefon uygulamayı kapatırsa açılışta "kaldığın yerden devam et" denebilsin. */
    private void suruyor(Sayac s) {
        SharedPreferences.Editor e = getSharedPreferences("ayar", MODE_PRIVATE).edit();
        if (s != null && !deneme) e.putString("suruyor", String.valueOf(s.baslangic)); else e.remove("suruyor");
        e.apply();
    }

    private void kanalKur() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(KANAL) == null) {
            NotificationChannel k = new NotificationChannel(KANAL, "Tavaf / sa'y sayımı", NotificationManager.IMPORTANCE_LOW);
            k.setDescription("Sayım sürerken şavt sayısını gösterir");
            nm.createNotificationChannel(k);
        }
    }

    private void onPlanaGec() {
        Notification b = bildirim();
        if (Build.VERSION.SDK_INT >= 29) startForeground(BILDIRIM_NO, b, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
        else startForeground(BILDIRIM_NO, b);
    }

    private Notification bildirim() {
        Sayac s = aktif;
        String ad = s == null ? "Sayım" : (s.tur == Sayac.TAVAF ? "Tavaf" : "Sa'y");
        boolean suphe = s != null && !deneme && s.supheli();
        String baslik = s == null ? "Tavaf Sayacı" : ad + ": " + s.savt + " / 7" + (deneme ? " (deneme)" : suphe ? ", kontrol et" : "");
        String yazi;
        if (s == null) yazi = "";
        else if (suphe) yazi = "Dokun, kaçıncı şavtta olduğunu seç";
        else if (kayip && !s.bitti()) yazi = "Konum gelmiyor, şu an saymıyor";
        else if (s.bitti() && s.tur == Sayac.TAVAF && otoSay()) yazi = "Tavafın bitti. Safâ'ya varınca sa'y sayımı kendiliğinden başlar.";
        else if (s.bitti()) yazi = "7 şavt tamamlandı. Allah kabul etsin.";
        else if (!s.basladi) yazi = s.tur == Sayac.TAVAF ? "Hacerülesved hizasını geçince sayım başlar" : "Safâ'ya varınca sayım başlar";
        else yazi = (s.savt + 1) + ". şavttasın" + ezanYazi();
        Intent ac = new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 0, ac, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder nb = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, KANAL) : new Notification.Builder(this);
        nb.setContentTitle(baslik).setContentText(yazi).setSmallIcon(R.drawable.bildirim)
          .setOngoing(true).setOnlyAlertOnce(true).setContentIntent(pi).setShowWhen(false);
        if (s != null && s.basladi && !s.bitti()) nb.setProgress(700, (int) Math.round((s.savt + s.ilerleme) * 100), false);
        return nb.build();
    }

    private void bildirimiGuncelle() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        try { nm.notify(BILDIRIM_NO, bildirim()); } catch (Exception e) { /* izin yok */ }
    }

    @SuppressWarnings("MissingPermission")
    private void konumuBaslat() {
        konum = (LocationManager) getSystemService(LOCATION_SERVICE);
        try {
            konum.requestLocationUpdates(LocationManager.GPS_PROVIDER, 1000, 0, this, Looper.getMainLooper());
        } catch (Exception e) { /* izin yok ya da GPS yok */ }
        try {      // telefonun konumu şu an kapalıysa da istenir, açılınca gelir
            konum.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 2000, 0, this, Looper.getMainLooper());
        } catch (Exception e) { /* yok */ }
    }

    private void uyanikTut(boolean ac) {
        try {
            if (ac && uyanik == null) {
                PowerManager pm = (PowerManager) getSystemService(POWER_SERVICE);
                uyanik = pm.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "tavafsayaci:takip");
                uyanik.acquire(3 * 60 * 60 * 1000L);
            } else if (!ac && uyanik != null) { if (uyanik.isHeld()) uyanik.release(); uyanik = null; }
        } catch (Exception e) { /* yok say */ }
    }

    @Override public void onLocationChanged(Location l) {
        if (deneme || aktif == null) return;
        double la = l.getLatitude(), lo = l.getLongitude(), h = l.hasAccuracy() ? l.getAccuracy() : 50;
        long an = simdi(), z = l.getElapsedRealtimeNanos() > 0 ? Math.min(an, saatFark + l.getElapsedRealtimeNanos() / 1000000) : an;
        boolean iyi = h <= Sayac.EN_KOTU_HASSASIYET, gps = LocationManager.GPS_PROVIDER.equals(l.getProvider());
        if (gps) {      // Konumun zamanını yanlış yazan telefon: GPS canlı akarken zamanı hep geride kalıyorsa geldiği an esas alınır
            if (an - z <= 20000) zamansiz = 0; else if (an - sonGelis >= 500) zamansiz++;
            sonGelis = an; if (zamansiz >= 5) z = an;
        }
        if (z < dinlemeBasi - 5000) return;                    // telefonun sakladığı eski konum
        if (gps) { if (iyi) sonGps = z; }
        else {
            // İyi GPS varken ağ konumu (daha kaba) kullanılmaz. Ağ yenisini bulamayınca aynı yeri yineler, o da konum sayılmaz
            if (z - sonGps < 5000 || (la == agLat && lo == agLon)) return;
            agLat = la; agLon = lo;
        }
        if (iyi ? z < sonIyi : z - sonIyi < 5000) return;      // geç gelen eski konum; iyisi varken zayıf ölçüm
        if (iyi) sonIyi = z;
        konumGeldi(z, la, lo, h);
    }

    /** Gerçek ya da deneme konumu. */
    void konumGeldi(long zaman, double lat, double lon, double hassasiyet) {
        Sayac s = aktif;
        if (s == null) return;
        int yeni; boolean once, suphe, bakiliyor;
        synchronized (s) { once = s.supheli(); yeni = s.ekle(zaman, lat, lon, hassasiyet); suphe = !deneme && s.supheli(); bakiliyor = s.bakiliyor(); }
        if (suphe && !once) { kayip = false; dikkat("Sayım durmuştu. Kaçıncı şavtta olduğunu seç."); }
        else if (yeni > 0 && suphe) dikkat("Sayaçta " + yeni + " şavt var ama arada durmuştu. Doğrusunu telefondan seç.");      // şüpheli sayı kesinmiş gibi söylenmez
        else if (yeni > 0) { haberVer(s, yeni); if (yeni == 7) sacHatirlat(); }
        if (kayip && hassasiyet <= Sayac.EN_KOTU_HASSASIYET && !bakiliyor) { kayip = false; if (yeni == 0) soyle("Konum geldi, sayım sürüyor.", "konum", 0); }
        if (s.tur == Sayac.TAVAF) safayaBak(s, zaman, lat, lon, hassasiyet);
        else {
            Sayac o = onceki;
            if (o != null) { synchronized (o) { o.ekle(zaman, lat, lon, hassasiyet); } if (s.savt > 0) onceki = null; }
        }
        bildirimiGuncelle();
        if (yeni > 0 || suphe != once || ++kayitSayaci % 15 == 0) kaydetArkada();
    }

    /** Konum hiç gelmezse de haber verilsin diye birkaç saniyede bir bakar. */
    private final Runnable nabiz = new Runnable() {
        @Override public void run() {
            Sayac s = aktif;
            if (s == null || deneme) return;
            long z = simdi(); boolean kesik;
            synchronized (s) { kesik = !s.supheli() && z - dinlemeBasi > 45000 && s.kesik(z); }
            if (kesik && !kayip) { kayip = true; dikkat("Konum gelmiyor, sayamıyorum. Gelene kadar şavtını sen say."); bildirimiGuncelle(); }
            try { ezanaBak(s); } catch (RuntimeException e) { /* ezan haberi hiçbir durumda sayımı durdurmasın */ }
            ana.postDelayed(this, 5000);
        }
    };

    /** Sayıyı kullanıcı düzeltti ya da kaçıncı şavtta olduğunu söyledi. tamamdi: önceden de 7 şavt bitmişti. */
    void duzeltildi(boolean tamamdi) {
        if (!tamamdi) sacHatirlat();
        bildirimiGuncelle(); kaydetArkada();
    }

    void kaydetArkada() {
        final Sayac s = aktif; final boolean d = deneme;
        if (s != null) yazici.execute(() -> { if (aktif == s) Depo.kaydet(TakipServisi.this, s, d); });
    }

    // ---------- Tavaftan sa'ye geçiş ----------
    boolean otoSay() { return !otoKapali && getSharedPreferences("ayar", MODE_PRIVATE).getBoolean("otoSay", true); }

    private void safayaBak(Sayac s, long zaman, double lat, double lon, double hassasiyet) {
        boolean emin = gecis.ekle(zaman, lat, lon, hassasiyet);
        safada = gecis.safada;
        if (emin && s.bitti() && otoSay()) sayeGec();
    }

    /** Tavafı kaydedip sa'y sayımına geçer (kendiliğinden ya da düğmeyle). */
    void sayeGec() {
        Sayac t = aktif;
        if (t == null || t.tur != Sayac.TAVAF) return;
        Depo.kaydet(this, t, deneme);
        Sayac y = gecis.aday != null && gecis.aday.baslangic != t.baslangic ? gecis.aday : gecis.yeniSay(Math.max(t.baslangic + 1, t.noktalar.isEmpty() ? 0 : t.noktalar.get(t.noktalar.size() - 1).zaman));
        onceki = t; gecis = null; safada = false; aktif = y;
        suruyor(y);
        uyanikTut(false); uyanikTut(true);
        SharedPreferences a = getSharedPreferences("ayar", MODE_PRIVATE);
        if (a.getBoolean("titresim", true)) titret(new long[] { 0, 200, 120, 200, 120, 500 });
        soyle(y.supheli() && !deneme ? "Sa'y sayımına geçildi ama arada konum kesilmişti. Kaçıncı şavtta olduğunu seç." : y.basladi ? "Safâ'dasın. Sa'y sayımı başladı." : "Sa'ye geçildi. Safâ'ya varınca sayım başlar.", "gecis", 0);
        bildirimiGuncelle(); kaydetArkada();
    }

    /** Yanlış geçişi geri alır: tavaf hiç bölünmemiş gibi sürer. */
    void geriAl() {
        Sayac t = onceki, y = aktif;
        if (t == null || y == null) return;
        otoKapali = true; onceki = null; gecis = new Gecis(t); aktif = t;
        suruyor(t);
        yazici.execute(() -> Depo.sil(TakipServisi.this, String.valueOf(y.baslangic)));
        bildirimiGuncelle(); kaydetArkada();
    }

    // ---------- Sa'yden sonra saç kesme hatırlatması ----------
    /** Sayı şüpheliyken hatırlatılmaz; cevap verilince ya da sayım bitirilince hatırlatılır. */
    private void sacHatirlat() {
        Sayac s = aktif;
        if (deneme || s == null || s.tur != Sayac.SAY || !s.bitti() || s.supheli()) return;
        getSharedPreferences("ayar", MODE_PRIVATE).edit().putLong("sacBekliyor", System.currentTimeMillis()).apply();
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(KANAL2) == null) {
            NotificationChannel k = new NotificationChannel(KANAL2, "Sa'yden sonra hatırlatma", NotificationManager.IMPORTANCE_DEFAULT);
            k.setDescription("Umrede ihramdan çıkmak için saç kesmeyi hatırlatır");
            nm.createNotificationChannel(k);
        }
        String yazi = "Umredeysen saçını tıraş et ya da kısalt; ihramdan böyle çıkarsın. O zamana kadar ihram yasakları sürer.";
        Intent ac = new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        PendingIntent pi = PendingIntent.getActivity(this, 1, ac, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, KANAL2) : new Notification.Builder(this);
        b.setContentTitle("Sa'yin bitti, saçını kesmeyi unutma").setContentText(yazi).setStyle(new Notification.BigTextStyle().bigText(yazi))
            .setSmallIcon(R.drawable.bildirim).setContentIntent(pi).setAutoCancel(true);
        try { nm.notify(HATIRLATMA_NO, b.build()); } catch (Exception e) { /* izin yok */ }
    }

    static final String[] SIRA = { "", "Birinci", "İkinci", "Üçüncü", "Dördüncü", "Beşinci", "Altıncı", "Yedinci", "Sekizinci", "Dokuzuncu", "Onuncu" };

    void haberVer(Sayac s, int n) {
        SharedPreferences a = getSharedPreferences("ayar", MODE_PRIVATE);
        String sira = n < SIRA.length ? SIRA[n] : n + ".";
        String metin;
        if (n == 7) metin = "Yedinci şavt tamamlandı. " + (s.tur == Sayac.TAVAF ? "Tavafın bitti. Allah kabul etsin." : "Sa'yin bitti. Allah kabul etsin. Umredeysen, ihramdan çıkmak için saçını kestirmeyi unutma.");
        else if (n > 7) metin = sira + " şavt. Yedi şavtı geçtin.";
        else if (s.tur == Sayac.SAY) metin = sira + " şavt tamam. " + (n % 2 == 1 ? "Merve'ye vardın." : "Safâ'ya vardın.");
        else metin = sira + " şavt tamamlandı.";
        if (a.getBoolean("titresim", true)) titret(n >= 7 ? new long[] { 0, 600, 200, 600, 200, 900 } : new long[] { 0, 350, 150, 350 });
        if (a.getBoolean("zil", false)) zil(n >= 7);
        soyle(metin, "savt" + n, a.getBoolean("zil", false) ? 700 : 0);
    }

    /** Sayının şaşmış olabileceğini ya da konumun gelmediğini haber verir. */
    private void dikkat(String metin) {
        SharedPreferences a = getSharedPreferences("ayar", MODE_PRIVATE);
        if (a.getBoolean("titresim", true)) titret(new long[] { 0, 700, 250, 700 });
        if (a.getBoolean("zil", false)) zil(false);
        soyle(metin, "dikkat", a.getBoolean("zil", false) ? 700 : 0);
    }

    // ---------- Mekke'nin sıradaki ezanı. Vakitleri sayfa hesaplar (vakit.js), burada yalnız saate bakılır; sayıma dokunmaz ----------
    /** "zaman=ad;zaman=ad…" listesindeki ilk gelecek ezan: { zaman, ad } ya da null. */
    private String[] siradakiEzan(long an) {
        for (String p : getSharedPreferences("ayar", MODE_PRIVATE).getString("ezanlar", "").split(";")) {
            int i = p.indexOf('=');
            try { if (i > 0 && Long.parseLong(p.substring(0, i)) > an) return new String[] { p.substring(0, i), p.substring(i + 1) }; } catch (NumberFormatException e) { /* bozuk kayıt */ }
        }
        return null;
    }

    private String ezanYazi() {
        String[] e = deneme ? null : siradakiEzan(saat.getAsLong());
        ezanYazili = e == null ? 0 : Long.parseLong(e[0]);
        if (e == null) return "";
        long dk = ezanYazili / 60000 + 180;      // Mekke saati
        return String.format(Locale.US, " · %s ezanı %02d:%02d", e[1], dk / 60 % 24, dk % 60);
    }

    /** Ezana 10 dakika kala bir kez, kısa haber. Şavt duyurusu önceliklidir: az önce bir söz söylendiyse ya da şavt bitmek üzereyse bekler. */
    private void ezanaBak(Sayac s) {
        long an = saat.getAsLong();
        String[] e = siradakiEzan(an);
        long t = e == null ? 0 : Long.parseLong(e[0]), kalan = t - an; boolean bitiyor;
        if (ezanYazili != 0 && ezanYazili != t) { ezanYazili = t; bildirimiGuncelle(); }      // ezan okundu, bildirimde sıradaki yazsın
        if (e == null) return;
        SharedPreferences a = getSharedPreferences("ayar", MODE_PRIVATE);
        if (kalan >= 660000 || kalan < 120000 || a.getLong("ezanSoylenen", 0) == t || simdi() - sozAn < 12000) return;
        synchronized (s) { bitiyor = !s.bitti() && s.ilerleme > 0.94; }
        if (bitiyor && kalan > 480000) return;
        a.edit().putLong("ezanSoylenen", t).apply();
        if (a.getBoolean("titresim", true)) titret(new long[] { 0, 120, 160, 120 });
        if (a.getBoolean("zil", false)) zil(false);
        soyle(e[1] + " ezanına " + kalan / 60000 + " dakika var.", "ezan", a.getBoolean("zil", false) ? 700 : 0);
    }

    private void soyle(String metin, String kimlik, long gecikme) {
        sozAn = simdi();
        if (!sesHazir || !getSharedPreferences("ayar", MODE_PRIVATE).getBoolean("sesli", true)) return;
        // Konuşma motoru "şavt"ı harf harf okuyor (şe a ve te); okunuşu aynı olan "şaft" yazıyoruz.
        final String m = okunus(metin);
        ana.postDelayed(() -> { if (ses != null) ses.speak(m, TextToSpeech.QUEUE_FLUSH, null, kimlik); }, gecikme);
    }

    /** Sesli okuma için yazımı okunuşa çevirir (ekrandaki yazı değişmez). */
    static String okunus(String metin) {
        return metin.replace("şavt", "şaft").replace("Sa'y", "Say").replace("Safâ", "Safa");
    }

    void titret(long[] desen) {
        try {
            Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(desen, -1)); else v.vibrate(desen, -1);
        } catch (Exception e) { /* titreşim yok */ }
    }

    void zil(boolean uzun) {
        try {
            ToneGenerator t = new ToneGenerator(AudioManager.STREAM_NOTIFICATION, 90);
            t.startTone(uzun ? ToneGenerator.TONE_CDMA_ALERT_CALL_GUARD : ToneGenerator.TONE_PROP_ACK, uzun ? 900 : 400);
            ana.postDelayed(t::release, 1200);
        } catch (Exception e) { /* ses yok */ }
    }

    /** Ayarlar ekranındaki "dene" düğmesi için. */
    void dene() {
        Sayac s = aktif != null ? aktif : new Sayac(Sayac.TAVAF, 0);
        haberVer(s, 3);
    }

    void bitir() {
        Sayac s = aktif;
        if (konum != null) { try { konum.removeUpdates(this); } catch (Exception e) { /* yok */ } }
        ana.removeCallbacks(nabiz);
        if (s != null) { sonBitenId = Depo.kaydet(this, s, deneme); if (s.supheli()) { s.supheliSil(); sacHatirlat(); } }
        aktif = null; onceki = null; gecis = null; safada = false;
        suruyor(null);
        uyanikTut(false);
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true);
        ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(BILDIRIM_NO);
        stopSelf();
    }

    @Override public void onDestroy() {
        ana.removeCallbacks(nabiz);
        if (aktif != null) Depo.kaydet(this, aktif, deneme);
        if (konum != null) { try { konum.removeUpdates(this); } catch (Exception e) { /* yok */ } }
        uyanikTut(false);
        if (ses != null) { ses.shutdown(); ses = null; }
        yazici.shutdown();
        ornek = null; aktif = null; onceki = null;
        super.onDestroy();
    }

    // Eski Android sürümleri için boş gövdeler
    @Override public void onStatusChanged(String p, int s, Bundle b) { }
    @Override public void onProviderEnabled(String p) { }
    @Override public void onProviderDisabled(String p) { }
}
