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
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.VibrationEffect;
import android.os.Vibrator;

import java.util.Locale;

/**
 * Arkadaşını bul: ekran kapalıyken de konumu kodu bilen arkadaşlara gönderir.
 * Şavt sayan servisten ayrıdır; burada bir aksilik olursa sayım etkilenmez. Paylaşım sürerken bildirim hep görünür.
 */
public class OrtakServisi extends Service implements LocationListener {
    static final String BASLA = "basla", BITIR = "bitir", KANAL = "paylasim";
    static final int BILDIRIM_NO = 9;
    static final long SURE = 12 * 60 * 60 * 1000L;      // unutulursa kendiliğinden biter
    private static volatile Ortak ortak = null;
    private static volatile boolean kuruluyor = false;
    private int nesil = 0;                              // durdurulan ya da değiştirilen grubun hattı sonradan açılmasın

    private final Handler ana = new Handler(Looper.getMainLooper());
    private LocationManager konum;
    private PowerManager.WakeLock uyanik;
    private long sonGps = 0;
    private int kisi = 0, sayi = 0;
    private String sonYazi = "";
    private final Runnable sureDoldu = this::bitir;

    static SharedPreferences ayar(Context c) { return c.getSharedPreferences("arkadas", MODE_PRIVATE); }

    static String durum(Context c) {
        Ortak o = ortak; long simdi = System.currentTimeMillis();
        if (o != null) return o.json(simdi);
        SharedPreferences a = ayar(c); String kod = a.getString("kod", null);
        String son = "{\"acik\":" + kuruluyor + ",\"ad\":" + Ortak.tirnak(a.getString("ad", ""));
        if (kod != null && a.getLong("bitis", 0) > simdi) son += (kuruluyor ? ",\"kod\":" : ",\"yarim\":") + Ortak.tirnak(kod);
        return son + (kuruluyor ? ",\"bagli\":false,\"uyeler\":[]}" : "}");
    }
    static void basla(Context c, String kod, String ad, String gorunus) {
        String k = Ortak.kodTemizle(kod); SharedPreferences a = ayar(c);
        if (k.isEmpty()) k = Ortak.kodUret(); else if (!Ortak.kodGecerli(k)) return;
        String id = k.equals(a.getString("kod", null)) ? a.getString("id", null) : null;      // aynı koda dönünce aynı kişi olarak görün
        a.edit().putString("kod", k).putString("ad", Ortak.adTemizle(ad)).putString("gorunus", gorunus).putString("id", id != null ? id : Ortak.kimlikUret()).putLong("bitis", System.currentTimeMillis() + SURE).apply();
        kuruluyor = true;
        Intent i = new Intent(c, OrtakServisi.class).setAction(BASLA);
        try { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); } catch (Exception e) { kuruluyor = false; }
    }

    @Override public IBinder onBind(Intent i) { return null; }

    @Override public int onStartCommand(Intent niyet, int bayrak, int no) {
        if (niyet != null && BASLA.equals(niyet.getAction())) {
            try { onPlanaGec(); } catch (Exception e) { kuruluyor = false; stopSelf(); return START_NOT_STICKY; }
            baslat();
        } else bitir();
        return START_NOT_STICKY;
    }

    private void baslat() {
        final Ortak eski = ortak; ortak = null; if (eski != null) eski.kapat();
        final SharedPreferences a = ayar(this); final String kod = a.getString("kod", ""), ad = a.getString("ad", ""), id = a.getString("id", ""), gor = a.getString("gorunus", "e");
        kisi = 0; final int n = ++nesil;
        new Thread(() -> {      // şifreyi koddan türetmek yarım saniye kadar sürer
            Ortak o = null; try { o = new Ortak(kod, ad, id, gor); } catch (Exception e) { /* şifre kurulamadı */ }
            final Ortak yeni = o; ana.post(() -> { if (n != nesil) return; if (yeni != null) { yeni.ac(); ortak = yeni; } kuruluyor = false; });
        }, "arkadas-kur").start();
        ana.removeCallbacks(sureDoldu); ana.postDelayed(sureDoldu, SURE);
        try {
            if (uyanik == null) { uyanik = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "tavafsayaci:arkadas"); uyanik.setReferenceCounted(false); }
            uyanik.acquire(SURE);
        } catch (Exception e) { /* yok say */ }
        konumuBaslat();
    }

    @SuppressWarnings("MissingPermission")
    private void konumuBaslat() {
        konum = (LocationManager) getSystemService(LOCATION_SERVICE);
        try { konum.removeUpdates(this); } catch (Exception e) { /* yok */ }
        try { konum.requestLocationUpdates(LocationManager.GPS_PROVIDER, 2000, 0, this, Looper.getMainLooper()); } catch (Exception e) { /* izin ya da GPS yok */ }
        try { if (konum.isProviderEnabled(LocationManager.NETWORK_PROVIDER)) konum.requestLocationUpdates(LocationManager.NETWORK_PROVIDER, 5000, 0, this, Looper.getMainLooper()); } catch (Exception e) { /* yok */ }
    }

    @Override public void onLocationChanged(Location l) {
        try { konumGeldi(l); } catch (Exception e) { /* paylaşımdaki bir aksilik sayımı durdurmasın */ }
    }
    private void konumGeldi(Location l) {
        long simdi = System.currentTimeMillis(); boolean gps = LocationManager.GPS_PROVIDER.equals(l.getProvider());
        if (gps) sonGps = simdi; else if (simdi - sonGps < 10000) return;      // GPS varken kaba ağ konumu kullanılmaz
        Ortak o = ortak; if (o == null) return;
        Sayac s = TakipServisi.aktif; String d = s == null || TakipServisi.deneme || !s.basladi ? "" : (s.tur == Sayac.TAVAF ? "t" : "s") + Math.min(99, s.savt);
        o.konum(simdi, l.getLatitude(), l.getLongitude(), l.hasAccuracy() ? l.getAccuracy() : 50, d);
        int n = o.uyeListesi().size(); if (n > kisi && TakipServisi.aktif == null) titret();      // sayım sürerken titreşim yalnız şavt içindir
        boolean degisti = n != kisi; kisi = n;
        if (degisti || ++sayi % 5 == 0) bildirimiGuncelle();
    }

    private void titret() {
        try {
            Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE); long[] d = { 0, 120, 90, 120 };
            if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(d, -1)); else v.vibrate(d, -1);
        } catch (Exception e) { /* titreşim yok */ }
    }

    // ---------- Bildirim: paylaşım sürdükçe görünür, oradan durdurulabilir ----------
    private void onPlanaGec() {
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(KANAL) == null) {
            NotificationChannel k = new NotificationChannel(KANAL, "Konum paylaşımı", NotificationManager.IMPORTANCE_LOW);
            k.setDescription("Konumun arkadaşınla paylaşılırken görünür"); nm.createNotificationChannel(k);
        }
        Notification b = bildirim(sonYazi = yazi());
        if (Build.VERSION.SDK_INT >= 29) startForeground(BILDIRIM_NO, b, ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION); else startForeground(BILDIRIM_NO, b);
    }
    private String yazi() {
        Ortak o = ortak; double[] ben = o == null ? null : o.yerim(); StringBuilder b = new StringBuilder();
        if (o != null) for (Ortak.Uye u : o.uyeListesi()) {
            if (b.length() > 0) b.append(", ");
            b.append(u.ad); if (ben != null && u.yerVar) b.append(' ').append(uzaklik(Ortak.metre(ben[0], ben[1], u.lat, u.lon)));
        }
        String k = ayar(this).getString("kod", "");
        return b.length() > 0 ? b.toString() : "Arkadaşın bekleniyor. Kod: " + (k.length() == 8 ? k.substring(0, 4) + " " + k.substring(4) : k);
    }
    static String uzaklik(double m) { return m < 10 ? "çok yakında" : m < 1000 ? Math.round(m / 5) * 5 + " m" : String.format(new Locale("tr", "TR"), "%.1f km", m / 1000); }
    private Notification bildirim(String yazi) {
        int f = PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT;
        PendingIntent ac = PendingIntent.getActivity(this, 2, new Intent(this, MainActivity.class).setFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), f);
        PendingIntent dur = PendingIntent.getService(this, 3, new Intent(this, OrtakServisi.class).setAction(BITIR), f);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, KANAL) : new Notification.Builder(this);
        return b.setContentTitle("Konumun arkadaşınla paylaşılıyor").setContentText(yazi).setSmallIcon(R.drawable.bildirim).setOngoing(true).setOnlyAlertOnce(true).setShowWhen(false)
            .setContentIntent(ac).addAction(new Notification.Action.Builder(null, "Durdur", dur).build()).build();
    }
    private void bildirimiGuncelle() {
        String y = yazi(); if (y.equals(sonYazi)) return; sonYazi = y;
        try { ((NotificationManager) getSystemService(NOTIFICATION_SERVICE)).notify(BILDIRIM_NO, bildirim(y)); } catch (Exception e) { /* izin yok */ }
    }

    private void bitir() {
        nesil++; kuruluyor = false; Ortak o = ortak; ortak = null; if (o != null) o.kapat();
        ayar(this).edit().remove("kod").remove("id").remove("bitis").apply();
        if (Build.VERSION.SDK_INT >= 24) stopForeground(STOP_FOREGROUND_REMOVE); else stopForeground(true);
        stopSelf();
    }

    @Override public void onDestroy() {
        nesil++; ana.removeCallbacks(sureDoldu); kuruluyor = false; Ortak o = ortak; ortak = null; if (o != null) o.kapat();
        if (konum != null) try { konum.removeUpdates(this); } catch (Exception e) { /* yok */ }
        try { if (uyanik != null && uyanik.isHeld()) uyanik.release(); } catch (Exception e) { /* yok say */ }
        super.onDestroy();
    }

    // Eski Android sürümleri için boş gövdeler
    @Override public void onStatusChanged(String p, int s, Bundle b) { }
    @Override public void onProviderEnabled(String p) { }
    @Override public void onProviderDisabled(String p) { }
}
