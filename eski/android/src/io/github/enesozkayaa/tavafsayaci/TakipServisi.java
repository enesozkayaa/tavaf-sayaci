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
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.speech.tts.TextToSpeech;

import java.util.Locale;

/**
 * Ekran kapalıyken de konumu izleyip şavtları sayan ön plan servisi.
 * Bildirim çubuğunda "Tavaf: 3 / 7" gibi sayıyı gösterir.
 */
public class TakipServisi extends Service implements LocationListener {
    public static final String BASLA = "basla", BITIR = "bitir";
    static final String KANAL = "takip";
    static final int BILDIRIM_NO = 7;

    /** Çalışan sayım (yoksa null). Ekran bunu okur. */
    static volatile Sayac aktif = null;
    static volatile boolean deneme = false;
    static volatile String sonBitenId = null;
    static TakipServisi ornek = null;

    private LocationManager konum;
    private TextToSpeech ses;
    private boolean sesHazir = false;
    private PowerManager.WakeLock uyanik;
    private int kayitSayaci = 0;
    private final Handler ana = new Handler(Looper.getMainLooper());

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
            aktif = new Sayac(tur, System.currentTimeMillis());
            sonBitenId = null;
            onPlanaGec();
            if (!deneme) konumuBaslat();
            uyanikTut(true);
        } else if (BITIR.equals(eylem)) {
            bitir();
        } else if (aktif == null) {
            stopSelf();
        }
        return START_NOT_STICKY;
    }

    private void onPlanaGec() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(KANAL) == null) {
            NotificationChannel k = new NotificationChannel(KANAL, "Tavaf / sa'y sayımı", NotificationManager.IMPORTANCE_LOW);
            k.setDescription("Sayım sürerken şavt sayısını gösterir");
            nm.createNotificationChannel(k);
        }
        Notification b = bildirim();
        if (Build.VERSION.SDK_INT >= 29) startForeground(BILDIRIM_NO, b, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION);
        else startForeground(BILDIRIM_NO, b);
    }

    private Notification bildirim() {
        Sayac s = aktif;
        String ad = s == null ? "Sayım" : (s.tur == Sayac.TAVAF ? "Tavaf" : "Sa'y");
        String baslik = s == null ? "Tavaf Sayacı" : ad + ": " + s.savt + " / 7" + (deneme ? " (deneme)" : "");
        String yazi;
        if (s == null) yazi = "";
        else if (s.bitti()) yazi = "7 şavt tamamlandı. Allah kabul etsin.";
        else if (!s.basladi) yazi = s.tur == Sayac.TAVAF ? "Hacerülesved hizasını geçince sayım başlar" : "Safâ'ya varınca sayım başlar";
        else yazi = (s.savt + 1) + ". şavttasın";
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
        try {
            if (konum.isProviderEnabled(LocationManager.NETWORK_PROVIDER))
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
        if (deneme) return;
        // GPS varken ağ konumunu (daha kaba) kullanma
        if (LocationManager.NETWORK_PROVIDER.equals(l.getProvider()) && sonGps > 0 && System.currentTimeMillis() - sonGps < 5000) return;
        if (LocationManager.GPS_PROVIDER.equals(l.getProvider())) sonGps = System.currentTimeMillis();
        konumGeldi(l.getTime(), l.getLatitude(), l.getLongitude(), l.hasAccuracy() ? l.getAccuracy() : 50);
    }
    private long sonGps = 0;

    /** Gerçek ya da deneme konumu. */
    void konumGeldi(long zaman, double lat, double lon, double hassasiyet) {
        Sayac s = aktif;
        if (s == null) return;
        int yeni;
        synchronized (s) { yeni = s.ekle(zaman, lat, lon, hassasiyet); }
        if (yeni > 0) haberVer(s, yeni);
        bildirimiGuncelle();
        if (++kayitSayaci % 15 == 0) Depo.kaydet(this, s, deneme);
    }

    static final String[] SIRA = { "", "Birinci", "İkinci", "Üçüncü", "Dördüncü", "Beşinci", "Altıncı", "Yedinci", "Sekizinci", "Dokuzuncu", "Onuncu" };

    void haberVer(Sayac s, int n) {
        SharedPreferences a = getSharedPreferences("ayar", MODE_PRIVATE);
        String sira = n < SIRA.length ? SIRA[n] : n + ".";
        String metin;
        if (n == 7) metin = "Yedinci şavt tamamlandı. " + (s.tur == Sayac.TAVAF ? "Tavafın bitti." : "Sa'yin bitti.") + " Allah kabul etsin.";
        else if (n > 7) metin = sira + " şavt. Yedi şavtı geçtin.";
        else if (s.tur == Sayac.SAY) metin = sira + " şavt tamam. " + (n % 2 == 1 ? "Merve'ye vardın." : "Safâ'ya vardın.");
        else metin = sira + " şavt tamamlandı.";
        if (a.getBoolean("titresim", true)) titret(n >= 7 ? new long[] { 0, 600, 200, 600, 200, 900 } : new long[] { 0, 350, 150, 350 });
        if (a.getBoolean("zil", false)) zil(n >= 7);
        if (a.getBoolean("sesli", true) && sesHazir) {
            // Konuşma motoru "şavt"ı harf harf okuyor (şe a ve te); okunuşu aynı olan "şaft" yazıyoruz.
            final String m = okunus(metin);
            ana.postDelayed(() -> ses.speak(m, TextToSpeech.QUEUE_FLUSH, null, "savt" + n), a.getBoolean("zil", false) ? 700 : 0);
        }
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
        if (s != null) sonBitenId = Depo.kaydet(this, s, deneme);
        aktif = null;
        uyanikTut(false);
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true);
        stopSelf();
    }

    @Override public void onDestroy() {
        if (aktif != null) Depo.kaydet(this, aktif, deneme);
        if (konum != null) { try { konum.removeUpdates(this); } catch (Exception e) { /* yok */ } }
        uyanikTut(false);
        if (ses != null) ses.shutdown();
        ornek = null;
        super.onDestroy();
    }

    // Eski Android sürümleri için boş gövdeler
    @Override public void onStatusChanged(String p, int s, Bundle b) { }
    @Override public void onProviderEnabled(String p) { }
    @Override public void onProviderDisabled(String p) { }
}
