package io.github.enesozkayaa.tavafsayaci;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;

/** Arkadaşını bul: kod, şifre ve mesaj denemeleri. "canli KOD AD SANİYE" ile gerçek sunucuda dener. */
public class OrtakTest {
    static int hata = 0;
    static void bak(String ad, boolean ok) { System.out.println((ok ? "✔ " : "✘ ") + ad); if (!ok) hata++; }
    static byte[] mesaj(Ortak o, char tur, double la, double lo) throws Exception {
        return o.sifrele("1\n" + tur + "\n" + o.id + "\n" + System.nanoTime() + "\n" + o.ad + "\nt3\n" + la + "\n" + lo + "\n6");
    }
    public static void main(String[] a) throws Exception {
        if (a.length > 0 && a[0].equals("canli")) { canli(a[1], a[2], Integer.parseInt(a[3])); return; }
        bak("kod temizlenir", Ortak.kodTemizle(" k7mp-4rtz ").equals("K7MP4RTZ") && Ortak.kodGecerli("k7mp 4rtz") && !Ortak.kodGecerli("K7MP4RT0"));
        boolean iyi = true; for (int i = 0; i < 2000; i++) iyi &= Ortak.kodGecerli(Ortak.kodUret()); bak("üretilen kodlar geçerli", iyi);
        bak("ad kısalır, satır sonu girmez", Ortak.adTemizle("  Ayşe\nTeyze 123456789012345  ").equals("AyşeTeyze 1234567890") && Ortak.adTemizle("").equals("Arkadaş"));
        long t = System.nanoTime(); Ortak x = new Ortak("K7MP4RTZ", "Enes", "00000000000a", "k"), y = new Ortak("k7mp-4rtz", "Ayşe \"A\"", "00000000000b", "k"), z = new Ortak("K7MP4RTY", "Yabancı", "00000000000c", "k");
        System.out.println("    üç anahtar " + (System.nanoTime() - t) / 1000000 + " ms");
        bak("aynı kod aynı kanal, başka kod başka kanal", x.konu.equals(y.konu) && !x.konu.equals(z.konu));
        byte[] b = mesaj(y, 'K', 21.4225, 39.8262); x.geldi(b, 1000); x.geldi(b, 2000);
        bak("mesaj bir kez işlenir", x.uyeListesi().size() == 1 && x.uyeListesi().get(0).geldi == 1000 && x.uyeListesi().get(0).yerVar);
        bak("yabancı kodla gelen okunamaz", z.coz(b) == null); z.geldi(b, 1); bak("yabancı eklenmez", z.uyeListesi().isEmpty());
        b[20] ^= 1; bak("bozulan mesaj reddedilir", x.coz(b) == null);
        x.geldi(mesaj(x, 'K', 21, 39), 5); bak("kendi mesajım eklenmez", x.uyeListesi().size() == 1);
        x.geldi(mesaj(y, 'K', 999, 39), 3000); bak("imkânsız konum alınmaz", x.uyeListesi().get(0).lat < 22);
        bak("ekrana giden yazı bozulmaz", x.json(4000).contains("\"ad\":\"Ayşe \\\"A\\\"\"") && x.json(4000).contains("\"durum\":\"t3\""));
        byte[] gec = mesaj(y, 'K', 21.4226, 39.8262); x.geldi(mesaj(y, 'H', 0, 0), 9); bak("ayrılan listeden çıkar", x.uyeListesi().isEmpty());
        x.geldi(gec, 10); bak("gecikmiş eski mesaj ayrılanı geri getirmez", x.uyeListesi().isEmpty());
        for (int i = 0; i < 34; i++) x.geldi(mesaj(new Ortak("K7MP4RTZ", "k" + i, String.format("0000000001%02x", i), "k"), 'K', 21, 39), 1); bak("en çok 30 kişilik grup", x.uyeListesi().size() == 29);
        // tarayıcı tarafı aynı kanalı ve şifreyi üretiyor mu: ortak-test.js okur
        StringBuilder h = new StringBuilder(); for (byte c : y.sifrele("1\nK\nmerhaba şavt")) h.append(String.format("%02x", c));
        Files.write(Paths.get("build/ortak.txt"), ("K7MP4RTZ\n" + x.konu + "\n" + h).getBytes(StandardCharsets.UTF_8));
        System.out.println(hata == 0 ? "\nHepsi tamam ✔" : "\n" + hata + " HATA ✘"); if (hata > 0) System.exit(1);
    }
    static void canli(String kod, String ad, int sn) throws Exception {
        int k = Math.abs(ad.hashCode() % 7); Ortak o = new Ortak(kod, ad, Ortak.kimlikUret(), k % 2 == 0 ? "k" : "e"); o.ac(); long t0 = System.currentTimeMillis();
        for (int i = 0; i < sn; i++) { o.konum(System.currentTimeMillis(), 21.42265 + k * 4e-5 + i * 6e-6, 39.8264 - k * 7e-5, 5, "t" + k); Thread.sleep(1000); if (i % 10 == 9) System.out.println(ad + " " + (System.currentTimeMillis() - t0) / 1000 + " sn " + ozet(o)); }
        o.kapat(); Thread.sleep(1500);
    }
    static String ozet(Ortak o) {
        java.util.TreeMap<String, Integer> m = new java.util.TreeMap<>(); for (Ortak.Uye u : o.uyeListesi()) m.put(u.ad + (u.yerVar ? "" : "(yersiz)"), u.renk);
        return "bağlı=" + o.bagli() + " rengim=" + o.json(0).replaceAll("(?s).*?\"renk\":(-?\\d+).*", "$1") + " ötekiler=" + m;
    }
}
