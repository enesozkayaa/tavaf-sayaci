package io.github.enesozkayaa.tavafsayaci;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.SecretKeySpec;
import javax.net.ssl.SSLParameters;
import javax.net.ssl.SSLSocket;
import javax.net.ssl.SSLSocketFactory;

/**
 * Arkadaşını bul: aynı kodu yazan telefonların konumunu şifreli olarak birbirine iletir (assets/ortak.js'in eşi).
 * Şifre koddan türetilir; aradaki sunucu ne konumu ne adı okuyabilir. Şavt sayımından tamamen ayrıdır.
 * Android'e bağlı değildir, bilgisayarda da denenebilir (test/OrtakTest.java).
 */
final class Ortak {
    /** Karışan harfler (I, O, 0, 1) ve Türkçe klavyede zor bulunanlar yok. */
    static final String HARF = "ABCDEFGHJKLMNPRSTUVYZ23456789";
    static final int KOD_BOY = 8, EN_COK = 29, TUR_SAYISI = 100000, RENK = 16;
    static String[] SUNUCU = { "broker.hivemq.com", "broker.emqx.io" };     // aynı anda ikisi: biri susarsa öteki çalışır
    static int KAPI = 8883;

    static final class Uye { String id, ad, durum = "", gorunus = "e"; double lat, lon, h; long geldi, sira; int renk = -1; boolean yerVar; }

    final String kod, ad, id, konu, gorunus;
    private final byte[] anahtar;
    private final Map<String, Uye> uyeler = new LinkedHashMap<>();
    private final Map<String, Long> ayrilan = new LinkedHashMap<>();      // ayrılanın gecikmiş eski mesajı onu geri getirmesin
    private final List<Hat> hatlar = new ArrayList<>();
    private final ExecutorService posta = Executors.newSingleThreadExecutor();
    private final SecureRandom rasgele = new SecureRandom();
    private volatile boolean acik = false;

    // kendi yerim (gönderilmeden önce hafifçe yumuşatılır)
    private double lat, lon, h = -1, gLat, gLon;
    private long sonKonum, sonGonder, sira;
    private String durum = "";
    private boolean hemen = false;
    private int renk = -1;                 // grupta herkesin rengi ayrı ve her telefonda aynı: boş olanı seçerim, çakışırsa kimliği büyük olan değiştirir
    private long hazirOldu = 0;

    Ortak(String kod, String ad, String id, String gorunus) throws Exception {
        this.kod = kodTemizle(kod); this.ad = adTemizle(ad); this.id = id; this.gorunus = "k".equals(gorunus) ? "k" : "e";
        byte[] t = turet(this.kod);
        this.anahtar = hmac(t, "sifre".getBytes(StandardCharsets.UTF_8));
        this.konu = "tavafsayaci/1/" + onalti(hmac(t, "konu".getBytes(StandardCharsets.UTF_8)), 12);
    }

    // ---------- Kod ve şifre ----------
    static String kodUret() {
        SecureRandom r = new SecureRandom(); StringBuilder b = new StringBuilder();
        for (int i = 0; i < KOD_BOY; i++) b.append(HARF.charAt(r.nextInt(HARF.length())));
        return b.toString();
    }
    static String kimlikUret() { byte[] b = new byte[6]; new SecureRandom().nextBytes(b); return onalti(b, 6); }
    static String kodTemizle(String k) {
        StringBuilder b = new StringBuilder();
        for (char c : String.valueOf(k).toUpperCase(Locale.ROOT).toCharArray()) if (HARF.indexOf(c) >= 0) b.append(c);
        return b.toString();
    }
    static boolean kodGecerli(String k) { return kodTemizle(k).length() == KOD_BOY; }
    static String adTemizle(String a) {
        StringBuilder b = new StringBuilder();
        for (char c : String.valueOf(a).toCharArray()) if (c >= ' ' && c != 127) b.append(c);
        String s = b.toString().trim();
        if (s.length() > 20) s = s.substring(0, 20).trim();
        return s.isEmpty() ? "Arkadaş" : s;
    }
    /** PBKDF2-HMAC-SHA256: kodu deneyerek bulmayı yavaşlatır. (Android 7'de hazırı olmadığı için elle.) */
    static byte[] turet(String kod) throws Exception {
        Mac m = Mac.getInstance("HmacSHA256"); m.init(new SecretKeySpec(kod.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        m.update("tavaf-sayaci/arkadas/1".getBytes(StandardCharsets.UTF_8)); m.update(new byte[] { 0, 0, 0, 1 });
        byte[] u = m.doFinal(), t = u.clone();
        for (int i = 1; i < TUR_SAYISI; i++) { u = m.doFinal(u); for (int j = 0; j < 32; j++) t[j] ^= u[j]; }
        return t;
    }
    private static byte[] hmac(byte[] a, byte[] v) throws Exception { Mac m = Mac.getInstance("HmacSHA256"); m.init(new SecretKeySpec(a, "HmacSHA256")); return m.doFinal(v); }
    static String onalti(byte[] b, int n) { StringBuilder s = new StringBuilder(); for (int i = 0; i < n; i++) s.append(String.format(Locale.ROOT, "%02x", b[i] & 255)); return s.toString(); }

    byte[] sifrele(String yazi) throws Exception {
        byte[] iv = new byte[12]; rasgele.nextBytes(iv);
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); c.init(Cipher.ENCRYPT_MODE, new SecretKeySpec(anahtar, "AES"), new GCMParameterSpec(128, iv));
        byte[] s = c.doFinal(yazi.getBytes(StandardCharsets.UTF_8)), o = new byte[12 + s.length];
        System.arraycopy(iv, 0, o, 0, 12); System.arraycopy(s, 0, o, 12, s.length); return o;
    }
    /** Kodu bilmeyenin gönderdiği ya da bozulmuş mesaj: null. */
    String coz(byte[] b) {
        try {
            Cipher c = Cipher.getInstance("AES/GCM/NoPadding"); c.init(Cipher.DECRYPT_MODE, new SecretKeySpec(anahtar, "AES"), new GCMParameterSpec(128, b, 0, 12));
            return new String(c.doFinal(b, 12, b.length - 12), StandardCharsets.UTF_8);
        } catch (Exception e) { return null; }
    }

    // ---------- Mesajlar: tür (K konum, S selam, H ayrıldım), kimlik, sıra, ad, durum, enlem, boylam, hata payı, görünüş (e/k), renk ----------
    private String yaz(char tur) {
        sira = Math.max(sira + 1, System.currentTimeMillis());
        return "1\n" + tur + "\n" + id + "\n" + sira + "\n" + ad + "\n" + durum + "\n"
            + (h >= 0 ? String.format(Locale.ROOT, "%.6f\n%.6f\n%.0f", lat, lon, h) : "\n\n") + "\n" + gorunus + "\n" + renk;
    }
    void geldi(byte[] b, long simdi) {
        String m = coz(b); if (m == null) return;
        String[] p = m.split("\n", -1);
        if (p.length < 9 || !"1".equals(p[0]) || p[2].equals(id) || !p[2].matches("[0-9a-f]{12}")) return;
        try {
            long s = Long.parseLong(p[3]); boolean selam = false;
            synchronized (uyeler) {
                Uye u = uyeler.get(p[2]); Long ay = ayrilan.get(p[2]);
                if ((u != null && s <= u.sira) || (ay != null && s <= ay)) return;      // aynısı öteki sunucudan da geldi
                if ("H".equals(p[1])) { uyeler.remove(p[2]); if (ayrilan.size() > 200) ayrilan.clear(); ayrilan.put(p[2], s); return; }
                if (u == null) { if (uyeler.size() >= EN_COK) return; u = new Uye(); u.id = p[2]; uyeler.put(u.id, u); selam = true; }
                u.sira = s; u.ad = adTemizle(p[4]); u.durum = p[5].matches("[ts]\\d{0,2}") ? p[5] : ""; u.geldi = simdi; u.gorunus = p.length > 9 && "k".equals(p[9]) ? "k" : "e"; u.renk = p.length > 10 ? Math.max(-1, Math.min(RENK - 1, Integer.parseInt(p[10]))) : -1;
                if (!p[6].isEmpty()) {
                    double a = Double.parseDouble(p[6]), o = Double.parseDouble(p[7]), e = Double.parseDouble(p[8]);
                    if (Math.abs(a) <= 90 && Math.abs(o) <= 180) { u.lat = a; u.lon = o; u.h = e; u.yerVar = true; }
                }
            }
            synchronized (this) {
                boolean ayni = false; for (Uye u : uyeListesi()) ayni |= renk >= 0 && u.renk == renk && u.id.compareTo(id) < 0;
                if (ayni) { int yeni = bosRenk(); if (yeni >= 0) { renk = yeni; hemen = true; } }
            }
            if (selam || "S".equals(p[1])) synchronized (this) { hemen = true; if (h >= 0) gonder('K', simdi); }      // yeni gelen beni hemen görsün
        } catch (NumberFormatException e) { /* bozuk mesaj */ }
    }

    private int bosRenk() {
        boolean[] v = new boolean[RENK]; for (Uye u : uyeListesi()) if (u.renk >= 0) v[u.renk] = true;
        for (int i = 0; i < RENK; i++) if (!v[i]) return i; return -1;
    }

    /** Telefonun yeni konumu. Yürürken birkaç saniyede bir, dururken daha seyrek gönderilir. */
    synchronized void konum(long simdi, double la, double lo, double dogruluk, String yeniDurum) {
        if (h < 0 || simdi - sonKonum > 15000) { lat = la; lon = lo; }
        else { double k = dogruluk <= 6 ? 0.55 : dogruluk <= 12 ? 0.42 : 0.28; lat += (la - lat) * k; lon += (lo - lon) * k; }
        h = Math.max(1, Math.min(999, dogruluk)); sonKonum = simdi;
        boolean degisti = !yeniDurum.equals(durum); durum = yeniDurum;
        if (renk < 0 && hazirOldu > 0 && simdi - hazirOldu > 3000) { renk = bosRenk(); if (renk < 0) renk = (id.hashCode() & 0x7fffffff) % RENK; hemen = true; }      // önce ötekileri duy, sonra boş rengi al
        long g = simdi - sonGonder;
        if (hemen || degisti || g >= 12000 || (g >= Math.max(3500, uyeler.size() * 450L) && metre(lat, lon, gLat, gLon) >= 2.5)) gonder('K', simdi);
    }
    private void gonder(char tur, long simdi) {
        if (tur == 'K') { sonGonder = simdi; hemen = false; gLat = lat; gLon = lon; }
        final String m = yaz(tur);
        if (!acik) return;
        try { posta.execute(() -> { try { byte[] b = sifrele(m); for (Hat t : hatlar) t.yayinla(b); } catch (Exception e) { /* sonraki konumda yeniden denenir */ } }); } catch (java.util.concurrent.RejectedExecutionException e) { /* kapanıyor */ }
    }
    static double metre(double a, double b, double c, double d) {
        double y = (c - a) * 110574, x = (d - b) * 111320 * Math.cos((a + c) / 2 * Math.PI / 180); return Math.hypot(x, y);
    }

    // ---------- Aç / kapat ----------
    void ac() {
        acik = true;
        for (String s : SUNUCU) { Hat t = new Hat(s); hatlar.add(t); Thread i = new Thread(t, "arkadas-" + s); i.setDaemon(true); i.start(); }
    }
    void kapat() {
        if (!acik) return;
        synchronized (this) { gonder('H', 0); }
        try { posta.execute(() -> { acik = false; for (Hat t : hatlar) t.birak(); }); } catch (java.util.concurrent.RejectedExecutionException e) { /* zaten kapanıyor */ }
        posta.shutdown();
    }
    boolean bagli() { for (Hat t : hatlar) if (t.hazir) return true; return false; }

    /** Ekranın okuduğu durum (assets/arkadas.js). */
    String json(long simdi) {
        StringBuilder b = new StringBuilder("{\"acik\":true,\"kod\":" + tirnak(kod) + ",\"ad\":" + tirnak(ad) + ",\"bagli\":" + bagli() + ",\"renk\":" + renk);
        synchronized (this) { if (h >= 0) b.append(String.format(Locale.ROOT, ",\"ben\":{\"lat\":%.6f,\"lon\":%.6f,\"h\":%.0f,\"yas\":%d}", lat, lon, h, simdi - sonKonum)); }
        b.append(",\"uyeler\":["); boolean ilk = true;
        synchronized (uyeler) {
            for (Uye u : uyeler.values()) {
                if (!ilk) b.append(','); ilk = false;
                b.append("{\"id\":").append(tirnak(u.id)).append(",\"ad\":").append(tirnak(u.ad)).append(",\"durum\":").append(tirnak(u.durum)).append(",\"gorunus\":\"").append(u.gorunus).append("\",\"renk\":").append(u.renk).append(",\"yas\":").append(simdi - u.geldi);
                if (u.yerVar) b.append(String.format(Locale.ROOT, ",\"lat\":%.6f,\"lon\":%.6f,\"h\":%.0f", u.lat, u.lon, u.h));
                b.append('}');
            }
        }
        return b.append("]}").toString();
    }
    static String tirnak(String s) {
        StringBuilder b = new StringBuilder("\"");
        for (char c : s.toCharArray()) { if (c == '"' || c == '\\') b.append('\\').append(c); else if (c < ' ' || c == '\u2028' || c == '\u2029') b.append(String.format(Locale.ROOT, "\\u%04x", (int) c)); else b.append(c); }
        return b.append('"').toString();
    }
    List<Uye> uyeListesi() { synchronized (uyeler) { return new ArrayList<>(uyeler.values()); } }
    synchronized double[] yerim() { return h < 0 ? null : new double[] { lat, lon }; }

    // ---------- Sunucu hattı: küçük bir MQTT 3.1.1 istemcisi (TLS üzerinden) ----------
    private static byte[] paket(int tur, byte[]... parca) {
        int n = 0; for (byte[] p : parca) n += p.length;
        ByteArrayOutputStream o = new ByteArrayOutputStream(); o.write(tur);
        int k = n; do { int b = k & 127; k >>= 7; o.write(k > 0 ? b | 128 : b); } while (k > 0);
        for (byte[] p : parca) o.write(p, 0, p.length); return o.toByteArray();
    }
    private static byte[] metin(String s) { byte[] b = s.getBytes(StandardCharsets.UTF_8), o = new byte[b.length + 2]; o[0] = (byte) (b.length >> 8); o[1] = (byte) b.length; System.arraycopy(b, 0, o, 2, b.length); return o; }

    private final class Hat implements Runnable {
        final String adres; volatile boolean hazir = false; private volatile Socket s; private OutputStream o; private volatile long gonderdi;
        Hat(String adres) { this.adres = adres; }

        @Override public void run() {
            int bekle = 2;
            while (acik) {
                try { baglan(); bekle = 2; oku(); } catch (Throwable e) { /* bağlantı koptu: aşağıda yeniden denenir */ }
                hazir = false; birak();
                if (!acik) return;
                try { Thread.sleep(bekle * 1000L); } catch (InterruptedException e) { return; }
                bekle = Math.min(30, bekle * 2);
            }
        }
        private void baglan() throws Exception {
            Socket d = new Socket(); s = d; d.connect(new InetSocketAddress(adres, KAPI), 12000); d.setSoTimeout(15000);
            SSLSocket q = (SSLSocket) ((SSLSocketFactory) SSLSocketFactory.getDefault()).createSocket(d, adres, KAPI, true);
            SSLParameters p = q.getSSLParameters(); p.setEndpointIdentificationAlgorithm("HTTPS"); q.setSSLParameters(p);      // sunucunun kimliği denetlenir
            q.setSoTimeout(15000); q.startHandshake(); s = q; q.setTcpNoDelay(true); o = q.getOutputStream();
            yolla(paket(0x10, metin("MQTT"), new byte[] { 4, 2, 0, 60 }, metin("ts" + onalti(rastgele(8), 8))));
        }
        private byte[] rastgele(int n) { byte[] b = new byte[n]; rasgele.nextBytes(b); return b; }
        private void oku() throws Exception {
            DataInputStream g = new DataInputStream(new BufferedInputStream(s.getInputStream())); long son = System.nanoTime();
            while (acik) {
                int t;
                try { t = g.readUnsignedByte(); } catch (SocketTimeoutException e) {
                    if (System.nanoTime() - son > 50e9) throw e;
                    yolla(paket(0xC0)); continue;                                // sessizlikte yokla: internet değiştiyse hat buradan anlaşılır
                }
                int n = 0, k = 0, b; do { b = g.readUnsignedByte(); n |= (b & 127) << k; k += 7; } while ((b & 128) != 0 && k < 28);
                if (n > 8192) throw new IOException("büyük paket");
                byte[] v = new byte[n]; g.readFully(v); son = System.nanoTime(); if (son - gonderdi > 30e9) yolla(paket(0xC0));
                if (t == 0x20) { if (n < 2 || v[1] != 0) throw new IOException("ret"); yolla(paket(0x82, new byte[] { 0, 1 }, metin(konu), new byte[] { 0 })); }
                else if (t == 0x90) { hazir = true; synchronized (Ortak.this) { if (hazirOldu == 0) hazirOldu = System.currentTimeMillis(); hemen = true; gonder('S', System.currentTimeMillis()); } }
                else if ((t & 0xF0) == 0x30 && n > 2) { int u = ((v[0] & 255) << 8 | (v[1] & 255)) + 2; if (u < n) { byte[] y = new byte[n - u]; System.arraycopy(v, u, y, 0, y.length); geldi(y, System.currentTimeMillis()); } }
            }
        }
        private synchronized void yolla(byte[] b) throws IOException { gonderdi = System.nanoTime(); o.write(b); o.flush(); }
        void yayinla(byte[] b) { if (hazir) try { yolla(paket(0x30, metin(konu), b)); } catch (Exception e) { birak(); } }
        void birak() { hazir = false; Socket q = s; if (q != null) try { q.close(); } catch (Exception e) { /* kapalı */ } }
    }
}
