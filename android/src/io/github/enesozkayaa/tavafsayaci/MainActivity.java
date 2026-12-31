package io.github.enesozkayaa.tavafsayaci;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.hardware.GeomagneticField;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.InputStream;
import java.util.Collections;
import java.util.Locale;

/** Ekran: uygulamanın arayüzü assets/ klasöründeki HTML'dir; Java ile "Android" köprüsünden konuşur. */
public class MainActivity extends Activity implements SensorEventListener {
    /** Uygulamanın kendi dosyaları bu adresten sunulur (internete çıkmaz; file:// adresinde 3B dokular açılmaz). */
    static final String KOK = "https://appassets.androidplatform.net/assets/";
    private volatile String kenar = "0,0,0,0";      // üst, sağ, alt, sol boşluk (CSS pikseli)
    private volatile String yonu = "";              // telefonun baktığı yön: "derece,eğim,doğruluk"
    private SensorManager algilayici; private boolean yonAcik = false;
    WebView web;
    final Handler ana = new Handler(Looper.getMainLooper());

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b); if (b == null) davetAl(getIntent());
        getWindow().setStatusBarColor(Color.TRANSPARENT);
        getWindow().setNavigationBarColor(Color.TRANSPARENT);
        if (Build.VERSION.SDK_INT >= 28) getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        getWindow().getDecorView().setBackgroundColor(Color.parseColor("#0e0c09"));
        getWindow().getDecorView().setOnApplyWindowInsetsListener((v, i) -> {
            float o = getResources().getDisplayMetrics().density; int ust = i.getSystemWindowInsetTop(), sag = i.getSystemWindowInsetRight(), alt = i.getSystemWindowInsetBottom(), sol = i.getSystemWindowInsetLeft();
            if (Build.VERSION.SDK_INT >= 28 && i.getDisplayCutout() != null) { ust = Math.max(ust, i.getDisplayCutout().getSafeInsetTop()); sag = Math.max(sag, i.getDisplayCutout().getSafeInsetRight()); sol = Math.max(sol, i.getDisplayCutout().getSafeInsetLeft()); }
            kenar = Math.round(ust / o) + "," + Math.round(sag / o) + "," + Math.round(alt / o) + "," + Math.round(sol / o);
            if (web != null) web.evaluateJavascript("window.kenarDegisti && kenarDegisti()", null);
            return i;
        });
        sayfaKur(false);
    }

    /** guvenli: görüntü motoru çöktüyse sayfa 3B olmadan açılır. */
    private void sayfaKur(boolean guvenli) {
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#0e0c09"));
        WebSettings w = web.getSettings();
        w.setJavaScriptEnabled(true);
        w.setDomStorageEnabled(true);
        w.setAllowFileAccess(false);
        w.setTextZoom(100);
        w.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (!u.startsWith(KOK)) return null;
                String yol = r.getUrl().getPath().substring("/assets/".length());
                try {
                    InputStream in = getAssets().open(yol);
                    WebResourceResponse c = new WebResourceResponse(tur(yol), yol.matches(".*\\.(html|js|css|json|txt)$") ? "utf-8" : null, in);
                    c.setResponseHeaders(Collections.singletonMap("Cache-Control", "no-cache"));
                    return c;
                } catch (Exception e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Yok", Collections.<String, String>emptyMap(), new java.io.ByteArrayInputStream(new byte[0])); }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                if (u.startsWith(KOK)) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, r.getUrl())); } catch (Exception e) { /* tarayıcı yok */ }
                return true;
            }
            // Görüntü bölümü çökerse ya da sistem onu kapatırsa uygulama (ve sayım) kapanmasın: sayfa yeniden kurulur
            @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail ayrinti) {
                if (v != web) return true;
                web = null; yonDurdur();
                ((android.view.ViewGroup) v.getParent()).removeView(v); v.destroy();
                sayfaKur(true);
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Kopru(), "Android");
        setContentView(web);
        web.loadUrl(KOK + "index.html" + (guvenli ? "?guvenli=1" : ""));
    }

    static String tur(String yol) {
        String u = yol.substring(yol.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        switch (u) {
            case "html": return "text/html"; case "js": return "text/javascript"; case "css": return "text/css";
            case "json": return "application/json"; case "txt": return "text/plain"; case "png": return "image/png";
            case "jpg": return "image/jpeg"; case "webp": return "image/webp"; case "svg": return "image/svg+xml";
            case "ttf": return "font/ttf"; case "woff2": return "font/woff2";
            default: return "application/octet-stream";
        }
    }

    // ---------- Telefonun baktığı yön (yalnız ekranda "Telefonla bak" seçiliyken) ----------
    private void yonBaslat() {
        if (algilayici == null) algilayici = (SensorManager) getSystemService(SENSOR_SERVICE);
        Sensor s = algilayici == null ? null : algilayici.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR);
        if (s == null || yonAcik) return;
        yonAcik = algilayici.registerListener(this, s, SensorManager.SENSOR_DELAY_GAME);
    }
    private void yonDurdur() { if (yonAcik) algilayici.unregisterListener(this); yonAcik = false; yonu = ""; }
    private final float[] R = new float[9];
    private final float sapma = new GeomagneticField((float) Sayac.KABE_LAT, (float) Sayac.KABE_LON, 300, System.currentTimeMillis()).getDeclination();
    @Override public void onSensorChanged(SensorEvent e) {
        SensorManager.getRotationMatrixFromVector(R, e.values);
        // arka kameranın baktığı yön (-z); telefon yatırıldıkça üst kenarının yönü ağır basar
        int d = getWindowManager().getDefaultDisplay().getRotation();
        float ux = d == android.view.Surface.ROTATION_90 ? 1 : d == android.view.Surface.ROTATION_270 ? -1 : 0, uy = d == android.view.Surface.ROTATION_0 ? 1 : d == android.view.Surface.ROTATION_180 ? -1 : 0;
        double dogu = -R[2] + R[0] * ux + R[1] * uy, kuzey = -R[5] + R[3] * ux + R[4] * uy, yukari = -R[8];
        double y = (Math.toDegrees(Math.atan2(dogu, kuzey)) + sapma + 360) % 360, p = Math.toDegrees(Math.asin(Math.max(-1, Math.min(1, yukari))));
        yonu = String.format(Locale.ROOT, "%.1f,%.1f,%d", y, p, e.accuracy);
    }
    @Override public void onAccuracyChanged(Sensor s, int d) { }

    @Override public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript("window.geriTusu ? geriTusu() : false", sonuc -> {
            if (!"true".equals(sonuc)) MainActivity.super.onBackPressed();
        });
    }

    private volatile String davet = "";
    private void davetAl(Intent i) {
        Uri u = i == null || (i.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0 ? null : i.getData();
        if (u == null || !"tavafsayaci".equals(u.getScheme()) || u.isOpaque()) return;
        String k = Ortak.kodTemizle(u.getQueryParameter("kod")); if (k.length() == Ortak.KOD_BOY) davet = k;
    }
    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i); setIntent(i); davetAl(i);
        if (web != null) web.evaluateJavascript("window.davetGeldi && davetGeldi()", null);
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.evaluateJavascript("window.uyandi && uyandi()", null);
    }

    @Override protected void onPause() {
        super.onPause();
        yonDurdur();
        if (web != null) web.evaluateJavascript("window.uyudu && uyudu()", null);
    }

    @Override protected void onDestroy() {
        yonDurdur();
        if (web != null) { WebView v = web; web = null; ((android.view.ViewGroup) v.getParent()).removeView(v); v.destroy(); }
        super.onDestroy();
    }

    @Override public void onRequestPermissionsResult(int k, String[] izinler, int[] sonuc) {
        if (web != null) web.evaluateJavascript("window.izinSonucu && izinSonucu()", null);
    }

    boolean konumIzni() {
        return Build.VERSION.SDK_INT < 23 || checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED;
    }

    /** JavaScript'ten çağrılan fonksiyonlar. */
    class Kopru {
        @JavascriptInterface public String durum() {
            try {
                JSONObject o = new JSONObject();
                Sayac s = TakipServisi.aktif;
                o.put("calisiyor", s != null);
                o.put("deneme", TakipServisi.deneme);
                o.put("sonBiten", TakipServisi.sonBitenId);
                o.put("izin", konumIzni());
                LocationManager lm = (LocationManager) getSystemService(Context.LOCATION_SERVICE);
                o.put("gpsAcik", lm != null && lm.isProviderEnabled(LocationManager.GPS_PROVIDER));
                o.put("geriAlinir", TakipServisi.onceki != null);
                o.put("safada", TakipServisi.safada);
                SharedPreferences a = getSharedPreferences("ayar", MODE_PRIVATE);
                o.put("sacBekliyor", a.getLong("sacBekliyor", 0));
                String yarim = s == null ? a.getString("suruyor", null) : null;
                if (yarim != null) {
                    JSONObject y = new JSONObject(Depo.oku(MainActivity.this, yarim)); y.remove("noktalar"); y.remove("hal");
                    o.put("yarim", y);
                }
                if (s != null) {
                    synchronized (s) {
                        o.put("tur", s.tur == Sayac.TAVAF ? "tavaf" : "say");
                        o.put("savt", s.savt);
                        o.put("basladi", s.basladi);
                        o.put("ilerleme", s.ilerleme);
                        o.put("guven", s.guven);
                        o.put("hassasiyet", s.sonHassasiyet);
                        o.put("uzaklik", s.sonUzaklik);
                        o.put("uyari", s.uyari == null ? JSONObject.NULL : s.uyari);
                        o.put("baslangic", s.baslangic);
                        o.put("elle", s.elleDuzeltme);
                        o.put("noktaSayisi", s.noktalar.size());
                        boolean gercek = !TakipServisi.deneme;
                        o.put("supheli", gercek && s.supheli() ? new JSONObject().put("sn", s.supheliSn).put("enCok", s.supheliCok) : JSONObject.NULL);
                        o.put("hizada", s.hizada());
                        o.put("yas", gercek ? s.yas(TakipServisi.simdi()) : 0);
                    }
                }
                return o.toString();
            } catch (Exception e) { return "{}"; }
        }

        @JavascriptInterface public String noktalar(int bas) {
            Sayac s = TakipServisi.aktif;
            try { return s == null ? "[]" : Depo.noktalar(s, bas).toString(); } catch (Exception e) { return "[]"; }
        }

        @JavascriptInterface public void basla(String tur, boolean deneme) {
            Intent i = new Intent(MainActivity.this, TakipServisi.class).setAction(TakipServisi.BASLA)
                .putExtra("tur", "say".equals(tur) ? Sayac.SAY : Sayac.TAVAF).putExtra("deneme", deneme);
            if (Build.VERSION.SDK_INT >= 26 && !deneme) startForegroundService(i); else startService(i);
        }

        /** Telefonun kapattığı sayımı kaydından sürdürür. */
        @JavascriptInterface public void devamEt() {
            String id = getSharedPreferences("ayar", MODE_PRIVATE).getString("suruyor", null);
            if (id == null || TakipServisi.aktif != null) return;
            Intent i = new Intent(MainActivity.this, TakipServisi.class).setAction(TakipServisi.DEVAM).putExtra("id", id);
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
        }
        @JavascriptInterface public void yarimiKapat() { getSharedPreferences("ayar", MODE_PRIVATE).edit().remove("suruyor").apply(); }

        /** Sayfanın hesapladığı Mekke ezan vakitleri; servis ekran kapalıyken de buradan okur. */
        @JavascriptInterface public void ezanlar(String liste) { getSharedPreferences("ayar", MODE_PRIVATE).edit().putString("ezanlar", liste).apply(); }

        @JavascriptInterface public void sayeGec() { final TakipServisi t = TakipServisi.ornek; if (t != null) ana.post(t::sayeGec); }
        @JavascriptInterface public void geriAl() { final TakipServisi t = TakipServisi.ornek; if (t != null) ana.post(t::geriAl); }

        /** Saç kesildi: hatırlatma kapanır. */
        @JavascriptInterface public void sacKesildi() {
            getSharedPreferences("ayar", MODE_PRIVATE).edit().remove("sacBekliyor").apply();
            ((android.app.NotificationManager) getSystemService(NOTIFICATION_SERVICE)).cancel(TakipServisi.HATIRLATMA_NO);
        }

        // ---------- Arkadaşını bul ----------
        @JavascriptInterface public String ortakDurum() { return OrtakServisi.durum(MainActivity.this); }
        /** kod boşsa yeni kod üretilir. */
        @JavascriptInterface public void ortakBasla(String kod, String ad, String gorunus) { if (konumIzni()) OrtakServisi.basla(MainActivity.this, kod, ad, gorunus); }
        @JavascriptInterface public void ortakBitir() {
            OrtakServisi.ayar(MainActivity.this).edit().remove("kod").remove("id").remove("bitis").apply();
            stopService(new Intent(MainActivity.this, OrtakServisi.class));
        }
        /** Davet bağlantısından gelen kod (bir kez okunur); katılmak için kullanıcı yine düğmeye basar. */
        @JavascriptInterface public String davet() { String k = davet; davet = ""; return k; }
        @JavascriptInterface public void paylas(String yazi) {
            ana.post(() -> { try { startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, yazi), "Kodu gönder")); } catch (Exception e) { /* paylaşacak uygulama yok */ } });
        }

        @JavascriptInterface public String kenarlar() { return kenar; }
        @JavascriptInterface public void yonBasla() { ana.post(MainActivity.this::yonBaslat); }
        @JavascriptInterface public void yonDur() { ana.post(MainActivity.this::yonDurdur); }
        @JavascriptInterface public String yon() { return yonu; }
        @JavascriptInterface public boolean yonVar() {
            SensorManager m = (SensorManager) getSystemService(SENSOR_SERVICE);
            return m != null && m.getDefaultSensor(Sensor.TYPE_ROTATION_VECTOR) != null;
        }
        /** Sayım ekranında telefon yan çevrilebilir. */
        @JavascriptInterface public void donebilir(boolean ac) {
            ana.post(() -> setRequestedOrientation(ac ? ActivityInfo.SCREEN_ORIENTATION_USER : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT));
        }
        /** Telefonun belleği (MB): görüntü kalitesi seçilirken bakılır. */
        @JavascriptInterface public int bellek() {
            android.app.ActivityManager.MemoryInfo m = new android.app.ActivityManager.MemoryInfo();
            ((android.app.ActivityManager) getSystemService(ACTIVITY_SERVICE)).getMemoryInfo(m);
            return (int) (m.totalMem / 1048576);
        }

        @JavascriptInterface public void bitir() {
            Intent i = new Intent(MainActivity.this, TakipServisi.class).setAction(TakipServisi.BITIR);
            startService(i);
        }

        @JavascriptInterface public void elle(int fark) {
            Sayac s = TakipServisi.aktif;
            if (s == null) return;
            boolean tamamdi;
            synchronized (s) { tamamdi = s.bitti() && !s.supheli(); s.elle(fark); }
            kaydet(tamamdi);
        }

        /** Konum kesintisinden sonra kullanıcının söylediği şavt (1: birinci şavtta ... 8: yedisi bitti; 0: henüz başlamadı). gecti: hizanın dibindeyse 1 geçti, 2 geçmedi; 0 sorulmadı. */
        @JavascriptInterface public void savtSec(int n, int gecti) {
            Sayac s = TakipServisi.aktif;
            if (s == null) return;
            boolean tamamdi;
            synchronized (s) { tamamdi = s.bitti() && !s.supheli(); if (n > 0) s.savtKur(n, gecti); else s.supheliSil(); }
            kaydet(tamamdi);
        }

        @JavascriptInterface public void buradanBasla() {
            Sayac s = TakipServisi.aktif;
            if (s == null) return;
            boolean tamamdi;
            synchronized (s) { tamamdi = s.bitti() && !s.supheli(); s.buradanBasla(); }
            kaydet(tamamdi);
        }
        private void kaydet(boolean tamamdi) { final TakipServisi t = TakipServisi.ornek; if (t != null) ana.post(() -> t.duzeltildi(tamamdi)); }

        /** Deneme yolu: zaman, hızlandırılmış denemenin kendi saatidir. */
        @JavascriptInterface public void simule(double zaman, double lat, double lon, double hassasiyet) {
            final TakipServisi t = TakipServisi.ornek;
            if (t == null || !TakipServisi.deneme) return;
            ana.post(() -> { if (TakipServisi.deneme) t.konumGeldi((long) zaman, lat, lon, hassasiyet); });
        }

        @JavascriptInterface public String ayarlar() {
            SharedPreferences a = getSharedPreferences("ayar", MODE_PRIVATE);
            try {
                JSONObject o = new JSONObject();
                o.put("titresim", a.getBoolean("titresim", true));
                o.put("sesli", a.getBoolean("sesli", true));
                o.put("zil", a.getBoolean("zil", false));
                o.put("ekranAcik", a.getBoolean("ekranAcik", false));
                o.put("otoSay", a.getBoolean("otoSay", true));
                return o.toString();
            } catch (Exception e) { return "{}"; }
        }

        @JavascriptInterface public void ayarKaydet(String json) {
            try {
                JSONObject o = new JSONObject(json);
                getSharedPreferences("ayar", MODE_PRIVATE).edit()
                    .putBoolean("titresim", o.optBoolean("titresim", true))
                    .putBoolean("sesli", o.optBoolean("sesli", true))
                    .putBoolean("zil", o.optBoolean("zil", false))
                    .putBoolean("otoSay", o.optBoolean("otoSay", true))
                    .putBoolean("ekranAcik", o.optBoolean("ekranAcik", false)).apply();
            } catch (Exception e) { /* yok say */ }
        }

        @JavascriptInterface public void sesDene() {
            TakipServisi t = TakipServisi.ornek;
            if (t != null) { ana.post(t::dene); return; }
            // servis yoksa yalnızca titreşimi dene
            ana.post(() -> {
                try {
                    android.os.Vibrator v = (android.os.Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                    if (Build.VERSION.SDK_INT >= 26) v.vibrate(android.os.VibrationEffect.createWaveform(new long[] { 0, 350, 150, 350 }, -1));
                } catch (Exception e) { /* yok */ }
            });
        }

        @JavascriptInterface public String oturumlar() { return Depo.liste(MainActivity.this); }
        @JavascriptInterface public String oturum(String id) { return Depo.oku(MainActivity.this, id); }
        @JavascriptInterface public void oturumSil(String id) { Depo.sil(MainActivity.this, id); }

        @JavascriptInterface public boolean izinVar() { return konumIzni(); }

        @JavascriptInterface public void izinIste() {
            ana.post(() -> {
                if (Build.VERSION.SDK_INT >= 33) requestPermissions(new String[] { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION, Manifest.permission.POST_NOTIFICATIONS }, 1);
                else if (Build.VERSION.SDK_INT >= 23) requestPermissions(new String[] { Manifest.permission.ACCESS_FINE_LOCATION, Manifest.permission.ACCESS_COARSE_LOCATION }, 1);
            });
        }

        @JavascriptInterface public void ayarlariAc() {
            ana.post(() -> startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getPackageName()))));
        }

        @JavascriptInterface public void gpsAyariAc() {
            ana.post(() -> startActivity(new Intent(Settings.ACTION_LOCATION_SOURCE_SETTINGS)));
        }

        @JavascriptInterface public void ekranAcik(boolean ac) {
            ana.post(() -> {
                if (ac) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface public String surum() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return "?"; }
        }
    }
}
