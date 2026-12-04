package io.github.enesozkayaa.tavafsayaci;

import android.Manifest;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.location.LocationManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

/** Ekran: uygulamanın arayüzü assets/ klasöründeki HTML'dir; Java ile "Android" köprüsünden konuşur. */
public class MainActivity extends Activity {
    WebView web;
    final Handler ana = new Handler(Looper.getMainLooper());

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        if (Build.VERSION.SDK_INT >= 21) getWindow().setStatusBarColor(Color.parseColor("#e9dfc9"));
        if (Build.VERSION.SDK_INT >= 23) getWindow().getDecorView().setSystemUiVisibility(android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        web = new WebView(this);
        WebSettings w = web.getSettings();
        w.setJavaScriptEnabled(true);
        w.setDomStorageEnabled(true);
        w.setAllowFileAccess(true);
        w.setMediaPlaybackRequiresUserGesture(false);
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Kopru(), "Android");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }

    @Override public void onBackPressed() {
        web.evaluateJavascript("window.geriTusu ? geriTusu() : false", sonuc -> {
            if (!"true".equals(sonuc)) MainActivity.super.onBackPressed();
        });
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.evaluateJavascript("window.uyandi && uyandi()", null);
    }

    @Override public void onRequestPermissionsResult(int k, String[] izinler, int[] sonuc) {
        web.evaluateJavascript("window.izinSonucu && izinSonucu()", null);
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
                if (s != null) {
                    synchronized (s) {
                        o.put("tur", s.tur == Sayac.TAVAF ? "tavaf" : "say");
                        o.put("savt", s.savt);
                        o.put("basladi", s.basladi);
                        o.put("ilerleme", s.ilerleme);
                        o.put("hassasiyet", s.sonHassasiyet);
                        o.put("uzaklik", s.sonUzaklik);
                        o.put("uyari", s.uyari == null ? JSONObject.NULL : s.uyari);
                        o.put("baslangic", s.baslangic);
                        o.put("elle", s.elleDuzeltme);
                        o.put("noktaSayisi", s.noktalar.size());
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
            if (Build.VERSION.SDK_INT >= 26) startForegroundService(i); else startService(i);
        }

        @JavascriptInterface public void bitir() {
            Intent i = new Intent(MainActivity.this, TakipServisi.class).setAction(TakipServisi.BITIR);
            startService(i);
        }

        @JavascriptInterface public void elle(int fark) {
            Sayac s = TakipServisi.aktif;
            if (s == null) return;
            synchronized (s) { s.elle(fark); }
        }

        @JavascriptInterface public void buradanBasla() {
            Sayac s = TakipServisi.aktif;
            if (s == null) return;
            synchronized (s) { s.buradanBasla(); }
        }

        @JavascriptInterface public void simule(double lat, double lon, double hassasiyet) {
            final TakipServisi t = TakipServisi.ornek;
            if (t == null || !TakipServisi.deneme) return;
            ana.post(() -> t.konumGeldi(System.currentTimeMillis(), lat, lon, hassasiyet));
        }

        @JavascriptInterface public String ayarlar() {
            SharedPreferences a = getSharedPreferences("ayar", MODE_PRIVATE);
            try {
                JSONObject o = new JSONObject();
                o.put("titresim", a.getBoolean("titresim", true));
                o.put("sesli", a.getBoolean("sesli", true));
                o.put("zil", a.getBoolean("zil", false));
                o.put("ekranAcik", a.getBoolean("ekranAcik", false));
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
