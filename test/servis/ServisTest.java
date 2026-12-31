package io.github.enesozkayaa.tavafsayaci;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.*;
import android.location.LocationManager;
import android.os.*;
import android.speech.tts.TextToSpeech;
import java.io.File;
import java.nio.file.*;
import java.util.*;
import org.json.*;

/** Android servisinin ve köprünün gerçek kodunu bilgisayarda, sahte saat, konum, ses ve bildirimle çalıştırır. bash test/servis/test.sh */
public class ServisTest {
    static final Map<String, Object> AYAR = new HashMap<>(); static File klasor; static TakipServisi servis; static Ekran ekran; static MainActivity.Kopru A;
    static class Tercih implements SharedPreferences, SharedPreferences.Editor {
        @SuppressWarnings("unchecked") <T> T al(String k, T v) { return AYAR.containsKey(k) ? (T) AYAR.get(k) : v; }
        public Map<String, ?> getAll() { return AYAR; } public String getString(String k, String v) { return al(k, v); } public Set<String> getStringSet(String k, Set<String> v) { return v; } public int getInt(String k, int v) { return al(k, v); } public long getLong(String k, long v) { return al(k, v); } public float getFloat(String k, float v) { return al(k, v); } public boolean getBoolean(String k, boolean v) { return al(k, v); }
        public boolean contains(String k) { return AYAR.containsKey(k); } public Editor edit() { return this; } public void registerOnSharedPreferenceChangeListener(OnSharedPreferenceChangeListener l) { } public void unregisterOnSharedPreferenceChangeListener(OnSharedPreferenceChangeListener l) { }
        public Editor putString(String k, String v) { AYAR.put(k, v); return this; } public Editor putStringSet(String k, Set<String> v) { return this; } public Editor putInt(String k, int v) { AYAR.put(k, v); return this; } public Editor putLong(String k, long v) { AYAR.put(k, v); return this; } public Editor putFloat(String k, float v) { return this; } public Editor putBoolean(String k, boolean v) { AYAR.put(k, v); return this; }
        public Editor remove(String k) { AYAR.remove(k); return this; } public Editor clear() { AYAR.clear(); return this; } public boolean commit() { return true; } public void apply() { }
    }
    static Object sistem(String ad) { return ad.equals("location") ? new LocationManager() : ad.equals("notification") ? new NotificationManager() : ad.equals("vibrator") ? new Vibrator() : null; }
    static class Servis extends TakipServisi {
        @Override public Object getSystemService(String ad) { return sistem(ad); } @Override public SharedPreferences getSharedPreferences(String a, int m) { return new Tercih(); } @Override public File getFilesDir() { return klasor; }
        @Override public void startForeground(int no, Notification n, int tur) { new NotificationManager().notify(no, n); }
        boolean durdu = false;
        // telefon stopSelf'ten sonra servisi kapatır
        void kapandiysa(boolean d) { if (d && servis == this) { onDestroy(); servis = null; } }
    }
    static class Ekran extends MainActivity {
        @Override public Object getSystemService(String ad) { return sistem(ad); } @Override public SharedPreferences getSharedPreferences(String a, int m) { return new Tercih(); } @Override public File getFilesDir() { return klasor; } @Override public int checkSelfPermission(String s) { return 0; }
        @Override public ComponentName startForegroundService(Intent i) { return startService(i); }
        @Override public ComponentName startService(Intent i) { ana.post(() -> { if (servis == null) { servis = new Servis(); servis.onCreate(); } servis.onStartCommand(i, 0, 1); if (TakipServisi.aktif == null) ((Servis) servis).kapandiysa(true); }); return null; }
    }

    // ---------- Yürütme ----------
    static final double KX = 111320 * Math.cos(Math.toRadians(Sayac.KABE_LAT)), KY = 110574;
    static double[] yer(double e, double k) { return new double[] { Sayac.KABE_LAT + k / KY, Sayac.KABE_LON + e / KX }; }
    static final double[] SAF = { (Sayac.SAFA_LON - Sayac.KABE_LON) * KX, (Sayac.SAFA_LAT - Sayac.KABE_LAT) * KY }, MER = { (Sayac.MERVE_LON - Sayac.KABE_LON) * KX, (Sayac.MERVE_LAT - Sayac.KABE_LAT) * KY };
    static double[] daire(double tur, double r) { double a = Math.toRadians(Sayac.HACER_YON) - tur * 2 * Math.PI; return new double[] { r * Math.sin(a), r * Math.cos(a) }; }
    static double[] hat(double s) { int n = (int) Math.floor(s); double q = s - n, t = n % 2 == 1 ? 1 - q : q; return new double[] { SAF[0] + (MER[0] - SAF[0]) * t, SAF[1] + (MER[1] - SAF[1]) * t }; }
    static Random R; static double[] son = { 0, 0 }; static int ters = 0;
    interface Olcum { void ver(int i, double e, double k); }
    static final Olcum GPS = (i, e, k) -> { double[] p = yer(e + R.nextGaussian() * 1.5, k + R.nextGaussian() * 1.5); LocationManager.ver("gps", p[0], p[1], 6); }, YOK = (i, e, k) -> { };
    static void saniye(int i, double e, double k, Olcum o) { SystemClock.an += 1000; Handler.calistir(); son = new double[] { e, k }; o.ver(i, e, k); Handler.calistir(); Sayac s = TakipServisi.aktif; if (s != null && s.uyari != null && s.uyari.startsWith("Ters")) ters++; }
    static void tavaf(double a, double b, Olcum o) { int n = (int) Math.round((b - a) * 2 * Math.PI * 30 / 1.1); for (int i = 1; i <= n; i++) { double[] p = daire(a + (b - a) * i / n, 30); saniye(i, p[0], p[1], o); } }
    static void say(double a, double b, Olcum o) { int n = (int) Math.round((b - a) * 377 / 1.25); for (int i = 1; i <= n; i++) { double[] p = hat(a + (b - a) * i / n); saniye(i, p[0], p[1], o); } }
    static void git(double[] h, Olcum o) { double[] b = son; int n = (int) Math.hypot(h[0] - b[0], h[1] - b[1]); for (int i = 1; i <= n; i++) saniye(i, b[0] + (h[0] - b[0]) * i / n, b[1] + (h[1] - b[1]) * i / n, o); }
    static void dur(int sn, Olcum o) { double[] b = son; for (int i = 1; i <= sn; i++) saniye(i, b[0], b[1], o); }
    static JSONObject d() throws Exception { return new JSONObject(A.durum()); }
    static String soz() { String s = String.join(" | ", TextToSpeech.soylenen); TextToSpeech.soylenen.clear(); return s; }
    static String bildirim(int no) { Notification n = NotificationManager.acik.get(no); return n == null ? "yok" : n.baslik + " / " + n.yazi; }
    /** Kayıtları yazan iş parçacığı bitene kadar bekler. */
    static void yazilsin() throws Exception { java.lang.reflect.Field f = TakipServisi.class.getDeclaredField("yazici"); f.setAccessible(true); ((java.util.concurrent.ExecutorService) f.get(servis)).submit(() -> { }).get(); }
    /** Telefon uygulamayı habersiz kapattı: bellekteki her şey gider, dosyalar kalır. */
    static void oldur() throws Exception { yazilsin(); servis = null; TakipServisi.ornek = null; TakipServisi.aktif = TakipServisi.onceki = null; TakipServisi.sonBitenId = null; TakipServisi.deneme = TakipServisi.safada = false; LocationManager.bosalt(); Handler.bosalt(); TextToSpeech.soylenen.clear(); NotificationManager.acik.clear(); }
    static void sifirla(long tohum) throws Exception { if (servis != null) oldur(); AYAR.clear(); LocationManager.acik = true; LocationManager.bosalt(); Handler.bosalt(); soz(); NotificationManager.acik.clear(); R = new Random(tohum); klasor = Files.createTempDirectory(Paths.get("build/test"), "servis").toFile(); ekran = new Ekran(); A = ekran.new Kopru(); SystemClock.an += 100000; TakipServisi.saat = () -> 1800000000000L + SystemClock.an; }
    static void basla(String tur) { A.basla(tur, false); Handler.calistir(); son = tur.equals("say") ? SAF : daire(0, 30); }
    static int hata = 0; static void bak(boolean iyi, String ad, Object... ayrinti) { System.out.println((iyi ? "✔ " : "✘ ") + ad); if (!iyi) { hata++; for (Object o : ayrinti) System.out.println("     " + o); } }

    static final String KES = "Konum gelmiyor, sayamıyorum. Gelene kadar şaftını sen say.", SUP = "Sayım durmuştu. Kaçıncı şaftta olduğunu seç.", DON = "Konum geldi, sayım sürüyor.";

    public static void main(String[] a) throws Exception {
        System.setOut(new java.io.PrintStream(System.out, true, "UTF-8")); new File("build/test").mkdirs();
        Depo.tasi = (g, f) -> { for (int i = 0; i < 100; i++) try { Files.move(g.toPath(), f.toPath(), StandardCopyOption.REPLACE_EXISTING); return true; } catch (Exception e) { try { Thread.sleep(10); } catch (InterruptedException x) { return false; } } return false; };

        // 1) Kesintisiz umre: yalnız şavtları söyler, hiçbir şey sormaz
        sifirla(1); basla("tavaf"); tavaf(0, 7.03, GPS); String s = soz(), b = bildirim(7); JSONObject o = d();
        bak(s.equals("Birinci şaft tamamlandı. | İkinci şaft tamamlandı. | Üçüncü şaft tamamlandı. | Dördüncü şaft tamamlandı. | Beşinci şaft tamamlandı. | Altıncı şaft tamamlandı. | Yedinci şaft tamamlandı. Tavafın bitti. Allah kabul etsin.") && o.getInt("savt") == 7 && o.isNull("supheli") && b.startsWith("Tavaf: 7 / 7 / Tavafın bitti."), "kesintisiz tavaf: 7 şavt, gereksiz söz ya da soru yok", s, b, o);
        String tavafId = o.getString("baslangic"); git(new double[] { 22, 14 }, GPS); dur(200, GPS); git(SAF, GPS); dur(90, GPS); s = soz(); o = d(); b = bildirim(7);
        bak(s.equals("Safa'dasın. Say sayımı başladı.") && o.getString("tur").equals("say") && o.getInt("savt") == 0 && o.isNull("supheli") && o.getBoolean("geriAlinir"), "Safâ'da durunca sa'y sayımına geçti", s, o); bak(ters == 0, "tavafta ve Safâ'ya yürürken yersiz 'ters yön' uyarısı yok", ters);
        A.geriAl(); Handler.calistir(); dur(30, GPS); o = d(); bak(o.getString("tur").equals("tavaf") && o.getInt("savt") == 7 && !o.getBoolean("geriAlinir") && o.isNull("supheli"), "geri alınca tavaf 7'de sürüyor", o); A.sayeGec(); Handler.calistir(); soz();
        say(0, 7, GPS); dur(40, GPS); s = soz(); o = d(); bak(o.getInt("savt") == 7 && s.startsWith("Birinci şaft tamam. Merve'ye vardın. | İkinci şaft tamam. Safa'ya vardın.") && s.endsWith("saçını kestirmeyi unutma.") && bildirim(8).startsWith("Sa'yin bitti") && o.getLong("sacBekliyor") > 0, "sa'y 7 şavt, saç kesme hatırlatması çıktı", s, o, bildirim(8));
        A.bitir(); Handler.calistir(); o = d(); JSONArray k = new JSONArray(A.oturumlar()); bak(!o.getBoolean("calisiyor") && k.length() == 2 && k.getJSONObject(0).getInt("savt") == 7 && k.getJSONObject(1).getInt("savt") == 7 && servis == null, "bitince iki kayıt var (tavaf 7, sa'y 7)", k);

        // 2) Tavafta uzun kesinti: haber verir, dönünce sorar, cevapla doğru sürer
        sifirla(2); basla("tavaf"); tavaf(0, .6, GPS); soz(); int t0 = Vibrator.sayi; tavaf(.6, 1.6, YOK); s = soz(); b = bildirim(7); o = d(); bak(s.equals(KES) && b.equals("Tavaf: 0 / 7 / Konum gelmiyor, şu an saymıyor") && o.getInt("yas") > 100 && o.isNull("supheli") && Vibrator.sayi == t0 + 1, "konum kesilince bir kez söylüyor, bildirimde yazıyor", s, b, o);
        tavaf(1.6, 1.7, GPS); s = soz(); b = bildirim(7); o = d(); bak(s.equals(SUP) && b.equals("Tavaf: 0 / 7, kontrol et / Dokun, kaçıncı şavtta olduğunu seç") && !o.isNull("supheli") && o.getJSONObject("supheli").getInt("sn") > 100 && o.getJSONObject("supheli").getInt("enCok") >= 1, "konum dönünce kaçıncı şavtta olduğunu soruyor", s, b, o);
        tavaf(1.7, 2.1, GPS); s = soz(); bak(s.equals("Sayaçta 1 şaft var ama arada durmuştu. Doğrusunu telefondan seç."), "cevap gelmeden sayılan şavt kesinmiş gibi söylenmiyor", s);
        A.savtSec(3, 0); Handler.calistir(); o = d(); b = bildirim(7); bak(o.isNull("supheli") && o.getInt("savt") == 2 && b.equals("Tavaf: 2 / 7 / 3. şavttasın"), "cevap sayaca işleniyor", o, b);
        tavaf(2.1, 7.03, GPS); s = soz(); o = d(); bak(o.getInt("savt") == 7 && s.startsWith("Üçüncü şaft tamamlandı.") && s.endsWith("Allah kabul etsin."), "cevaptan sonra 7'ye kadar doğru sayıyor", s, o);

        // 3) Kısa kesinti: sormaz
        sifirla(3); basla("tavaf"); tavaf(0, .5, GPS); tavaf(.5, .68, YOK); tavaf(.68, 7.03, GPS); s = soz(); o = d(); bak(o.getInt("savt") == 7 && o.isNull("supheli") && !s.contains("durmuştu") && !s.contains("gelmiyor"), "kısa kesintide sormuyor, doğru sayıyor", s, o);

        // 4) GPS çok zayıf, ağ konumu iyi: ağla sayar. İyi GPS varken ağ kullanılmaz
        sifirla(4); basla("tavaf"); tavaf(0, 7.05, (i, e, n) -> { double[] p = yer(e + 90, n - 70); if (i % 2 == 0) LocationManager.ver("gps", p[0], p[1], 70); if (i % 6 == 0) { p = yer(e + R.nextGaussian() * 6, n + R.nextGaussian() * 6); LocationManager.ver("network", p[0], p[1], 20); } }); o = d(); s = soz(); bak(o.getInt("savt") == 7 && !s.contains("gelmiyor"), "GPS çok zayıfken iyi ağ konumuyla sayıyor", s, o);
        sifirla(5); basla("tavaf"); tavaf(0, 3.5, (i, e, n) -> { GPS.ver(i, e, n); double[] p = yer(200, 200); LocationManager.ver("network", p[0], p[1], 30); LocationManager.ver("network", p[0] + 1e-6 * i, p[1], 30, SystemClock.an - 30000); }); o = d(); bak(o.getInt("savt") == 3 && o.isNull("supheli") && o.getDouble("uzaklik") < 40, "iyi GPS varken yanlış ağ konumu sayıma karışmıyor", o);
        // 5) Ağ aynı yeri yineliyor (telefon yenisini bulamıyor): konum yok sayılır
        sifirla(6); basla("tavaf"); double[] don = yer(daire(.6, 30)[0], daire(.6, 30)[1]); tavaf(0, .6, GPS); soz(); tavaf(.6, 1.6, (i, e, n) -> { if (i % 5 == 0) LocationManager.ver("network", don[0], don[1], 25); }); s = soz(); tavaf(1.6, 1.7, GPS); b = soz(); bak(s.equals(KES) && b.equals(SUP), "hep aynı yeri yineleyen ağ konumuna kanmıyor", s, b);
        // 6) Telefonun sakladığı eski konum
        sifirla(7); basla("tavaf"); double[] eski = yer(daire(.4, 30)[0], daire(.4, 30)[1]); LocationManager.ver("gps", eski[0], eski[1], 5, SystemClock.an - 600000); o = d(); bak(o.getInt("noktaSayisi") == 0, "telefonun sakladığı 10 dakikalık eski konum sayılmıyor", o);
        // Konumun zamanını yanlış yazan telefonlar: bir saat geri, on dakika ileri
        for (long kay : new long[] { -3600000, 600000, -30000 }) { sifirla(17); basla("tavaf"); final long ky = kay; tavaf(-.05, 7.03, (i, e, n) -> { double[] p = yer(e + R.nextGaussian() * 1.5, n + R.nextGaussian() * 1.5); LocationManager.ver("gps", p[0], p[1], 6, SystemClock.an + ky); }); o = d(); s = soz(); bak(o.getInt("savt") == 7 && o.isNull("supheli") && !s.contains("gelmiyor") && !s.contains("durmuştu"), "konumun zamanını " + kay / 1000 + " sn yanlış yazan telefonda da sayıyor", s, o); }
        // 7) Konum hiç gelmiyor / telefonun konumu kapalı
        sifirla(8); basla("tavaf"); LocationManager.acik = false; dur(70, YOK); s = soz(); o = d(); bak(s.equals(KES) && !o.getBoolean("gpsAcik") && o.getInt("yas") >= 70, "konum baştan hiç gelmezse de söylüyor", s, o);
        LocationManager.acik = true; dur(20, (i, e, n) -> GPS.ver(i, 3000, 3000)); s = soz(); bak(!s.contains("durmuştu"), "Mekke'den uzakta (3 km) kaçıncı şavt diye sormuyor", s);

        // 8) Uygulama kesintide kapandı, kullanıcı "Devam et" dedi
        sifirla(9); basla("tavaf"); tavaf(0, 2.4, GPS); oldur(); SystemClock.an += 240000; o = d(); bak(!o.getBoolean("calisiyor") && o.getJSONObject("yarim").getInt("savt") == 2, "kapanan sayım ana sayfada bekliyor", o);
        A.devamEt(); Handler.calistir(); tavaf(3.9, 3.95, GPS); s = soz(); o = d(); bak(s.equals(SUP) && !o.isNull("supheli") && o.getInt("noktaSayisi") > 300, "devam edince arada geçen süreyi biliyor ve soruyor", s, o);
        A.savtSec(4, o.getBoolean("hizada") ? 2 : 0); tavaf(3.95, 7.03, GPS); o = d(); bak(o.getInt("savt") == 7, "cevaptan sonra 7'ye doğru varıyor", o);
        // Sayım ortasında telefonun saati bir saat düzeltildi
        sifirla(16); basla("tavaf"); tavaf(0, 2.5, GPS); TakipServisi.saat = () -> 1800003600000L + SystemClock.an; tavaf(2.5, 7.03, GPS); o = d(); s = soz(); bak(o.getInt("savt") == 7 && o.isNull("supheli") && !s.contains("durmuştu"), "telefonun saati değişince sayım etkilenmiyor", s, o);
        // 9) Şüphe cevaplanmadan kapandı: kayıtta kalır
        sifirla(10); basla("tavaf"); tavaf(0, .6, GPS); tavaf(.6, 1.9, YOK); tavaf(1.9, 1.95, GPS); oldur(); SystemClock.an += 5000; A.devamEt(); Handler.calistir(); o = d(); bak(!o.isNull("supheli"), "cevaplanmamış soru uygulama kapansa da kaybolmuyor", o);

        // 10) Uygulama Safâ yolunda kapandı: sa'ye başlamış olabileceği kaybolmaz
        sifirla(11); basla("tavaf"); tavaf(0, 7.03, GPS); git(SAF, GPS); say(0, .5, GPS); oldur(); SystemClock.an += 330000; soz(); A.devamEt(); Handler.calistir(); say(1.6, 2.0, GPS); dur(80, GPS); o = d(); s = soz(); bak(o.getString("tur").equals("say") && (!o.isNull("supheli") || o.getInt("savt") == 2), "sa'yin başında kapanıp açılınca sayı sessizce eksik kalmıyor", s, o);

        // 11) Sa'yde şüphe varken 7'ye geldi: 'saçını kes' demez; cevap ya da bitirme ile hatırlatır
        sifirla(12); basla("say"); dur(20, GPS); say(0, 4.4, GPS); say(4.4, 6.1, YOK); say(6.1, 6.9, GPS); o = d(); bak(!o.isNull("supheli") && !NotificationManager.acik.containsKey(8) && o.getLong("sacBekliyor") == 0, "sa'yde sayı şüpheliyken saç hatırlatılmıyor", o);
        soz(); A.savtSec(8, 0); Handler.calistir(); o = d(); bak(o.getInt("savt") == 7 && o.getLong("sacBekliyor") > 0 && NotificationManager.acik.containsKey(8), "'7 şavt bitti' cevabıyla hatırlatılıyor", o);
        sifirla(13); basla("say"); dur(20, GPS); say(0, 6.3, GPS); A.elle(1); Handler.calistir(); o = d(); bak(o.getInt("savt") == 7 && NotificationManager.acik.containsKey(8), "yedinci şavt elle eklenince de hatırlatılıyor", o);

        // 12) Deneme: konum kullanmaz, uyarmaz, kaydetmez
        sifirla(14); A.basla("tavaf", true); Handler.calistir(); long z = System.currentTimeMillis(); for (int i = 0; i < 400; i++) { double[] p = daire(i * 1.1 / 188.5, 30), q = yer(p[0], p[1]); A.simule(z + i * 1000L + (i > 200 ? 300000 : 0), q[0], q[1], 5); SystemClock.an += 200; Handler.calistir(); } SystemClock.an += 200000; Handler.calistir(); s = soz(); o = d(); A.bitir(); Handler.calistir();
        bak(o.isNull("supheli") && o.getInt("yas") == 0 && !s.contains("gelmiyor") && !s.contains("durmuştu") && new JSONArray(A.oturumlar()).length() == 0, "denemede uyarı da kayıt da yok", s, o);

        // 13) Sesi ve titreşimi kapatan sessiz kalır, soru ekranda yine çıkar
        sifirla(15); AYAR.put("sesli", false); AYAR.put("titresim", false); t0 = Vibrator.sayi; basla("tavaf"); tavaf(0, .6, GPS); tavaf(.6, 1.6, YOK); tavaf(1.6, 1.7, GPS); o = d(); bak(soz().isEmpty() && Vibrator.sayi == t0 && !o.isNull("supheli"), "ses ve titreşim kapalıysa sessizce soruyor", o);

        // 14) Mekke ezanı: 10 dakika kala bir kez söyler, şavt duyurusunun üstüne binmez, sayıma dokunmaz
        sifirla(18); basla("tavaf"); tavaf(0, 7.03, GPS); JSONObject sade = d();
        sifirla(18); long bas = TakipServisi.saat.getAsLong(), ezan = (bas + 342000 + 657000) / 60000 * 60000 + 60000; A.ezanlar((bas - 5000) + "=Öğle;" + ezan + "=İkindi;" + (ezan + 8000000) + "=Akşam"); basla("tavaf"); t0 = Vibrator.sayi;
        tavaf(0, 1.5, GPS); s = soz(); b = bildirim(7); long dk = ezan / 60000 + 180; String es = String.format(Locale.US, "%02d:%02d", dk / 60 % 24, dk % 60); bak(s.equals("Birinci şaft tamamlandı.") && b.equals("Tavaf: 1 / 7 / 2. şavttasın · İkindi ezanı " + es), "bildirimde sıradaki ezanın Mekke saati yazıyor", s, b, es);
        while (TakipServisi.saat.getAsLong() < ezan - 660000 - 30000) dur(1, GPS); double yol = 1.5; while (TakipServisi.saat.getAsLong() < ezan - 660000 - 4000) dur(1, GPS); soz();
        tavaf(yol, 7.03, GPS); s = soz(); o = d(); bak(s.startsWith("İkindi ezanına 10 dakika var. | İkinci şaft tamamlandı.") && s.indexOf("ezan") == s.lastIndexOf("ezan") && o.getInt("savt") == 7, "ezana 10 dakika kala bir kez söylüyor", s, o);
        sifirla(18); bas = TakipServisi.saat.getAsLong(); basla("tavaf"); A.ezanlar((bas + 342000 + 655000) + "=İkindi"); tavaf(0, 7.03, GPS); s = soz(); o = d();
        bak(s.startsWith("Birinci şaft tamamlandı. | İkinci şaft tamamlandı. | İkindi ezanına 10 dakika var. | Üçüncü şaft tamamlandı."), "şavt bitmek üzereyken bekliyor, önce şavtı söylüyor", s);
        bak(o.getInt("savt") == 7 && o.getInt("noktaSayisi") == sade.getInt("noktaSayisi") && o.getDouble("ilerleme") == sade.getDouble("ilerleme") && o.getDouble("uzaklik") == sade.getDouble("uzaklik"), "ezan haberi sayımı hiç değiştirmiyor", o, sade);
        sifirla(19); bas = TakipServisi.saat.getAsLong(); basla("tavaf"); A.ezanlar((bas + 700000) + "=Akşam"); tavaf(0, .5, GPS); s = soz(); oldur(); SystemClock.an += 5000; A.devamEt(); Handler.calistir(); tavaf(.55, .95, GPS); b = soz(); bak(s.equals("Akşam ezanına 10 dakika var.") && b.isEmpty(), "uygulama kapanıp açılınca aynı ezanı yeniden söylemiyor", s, b);
        sifirla(22); bas = TakipServisi.saat.getAsLong(); basla("tavaf"); ezan = (bas + 342000 + 60000) / 60000 * 60000 + 60000; A.ezanlar(ezan + "=Akşam;" + (ezan + 5400000) + "=Yatsı"); tavaf(0, 1.2, GPS); b = bildirim(7); while (TakipServisi.saat.getAsLong() < ezan + 6000) dur(1, GPS); s = bildirim(7); dk = ezan / 60000 + 270; es = String.format(Locale.US, "%02d:%02d", dk / 60 % 24, dk % 60);
        bak(b.contains("2. şavttasın · Akşam ezanı ") && s.contains("2. şavttasın · Yatsı ezanı " + es), "ezan okununca bildirimde sıradaki ezan yazıyor", b, s, es);
        sifirla(20); AYAR.put("sesli", false); AYAR.put("titresim", false); bas = TakipServisi.saat.getAsLong(); t0 = Vibrator.sayi; basla("tavaf"); A.ezanlar((bas + 700000) + "=Akşam"); tavaf(0, .9, GPS); bak(soz().isEmpty() && Vibrator.sayi == t0, "ses ve titreşim kapalıysa ezanda da sessiz");
        sifirla(21); bas = TakipServisi.saat.getAsLong(); basla("tavaf"); A.ezanlar((bas + 100000) + "=Akşam;bozuk;=;x=y"); tavaf(0, .9, GPS); s = soz(); bak(s.isEmpty() && d().getInt("savt") == 0, "2 dakikadan az kaldıysa söylemiyor, bozuk listeye takılmıyor", s);

        sifirla(0); for (File f : new File("build/test").listFiles((x, ad) -> ad.startsWith("servis"))) { for (File g : f.listFiles()) { if (g.isDirectory()) for (File h : g.listFiles()) h.delete(); g.delete(); } f.delete(); }
        System.out.println(hata == 0 ? "Hepsi tamam ✔" : hata + " sorun ✘"); System.exit(hata == 0 ? 0 : 1);
    }
}
