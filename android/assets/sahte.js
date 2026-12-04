// =============================================================
// Tarayıcıda deneme için sahte "Android" köprüsü.
// Telefonda (APK içinde) gerçek köprü olduğundan bu dosya hiçbir şey yapmaz.
// Sayma mantığı Sayac.java'nın aynısıdır.
// =============================================================
(function () {
  if (window.Android) return;

  const TAVAF = 1, SAY = 2;
  const yerel = (la0, lo0, la, lo) => [(lo - lo0) * 111320 * Math.cos(la0 * Math.PI / 180), (la - la0) * 110574];
  const norm360 = a => { a %= 360; return a < 0 ? a + 360 : a; };
  const norm180 = a => { a = norm360(a); return a > 180 ? a - 360 : a; };
  const yonu = (la1, lo1, la2, lo2) => { const p = yerel(la1, lo1, la2, lo2); return norm360(Math.atan2(p[0], p[1]) * 180 / Math.PI); };
  const HACER_YON = yonu(KABE.lat, KABE.lon, HACER.lat, HACER.lon);

  class Sayac {
    constructor(tur, baslangic) {
      Object.assign(this, { tur, baslangic, savt: 0, basladi: false, ilerleme: 0, sonHassasiyet: -1, sonUzaklik: -1, uyari: null, elleDuzeltme: 0, noktalar: [] });
      this.oncekiFaz = null; this.son = []; this.toplam = 0; this.sonUc = 0;
    }
    ekle(zaman, lat, lon, h) {
      this.sonHassasiyet = h;
      const once = this.savt, sayildi = h <= 40;
      if (sayildi) this.tur === TAVAF ? this.tavaf(lat, lon) : this.say(lat, lon);
      else this.uyari = `GPS zayıf (±${Math.round(h)} m), bu ölçüm sayılmadı`;
      this.noktalar.push([zaman, lat, lon, Math.round(h), this.savt, sayildi ? 1 : 0]);
      return this.savt > once ? this.savt : 0;
    }
    tavaf(lat, lon) {
      this.son.push(yerel(KABE.lat, KABE.lon, lat, lon));
      if (this.son.length > 5) this.son.shift();
      const e = this.son.reduce((a, p) => a + p[0], 0) / this.son.length;
      const k = this.son.reduce((a, p) => a + p[1], 0) / this.son.length;
      const d = Math.hypot(e, k);
      this.sonUzaklik = d;
      if (d > 600) { this.uyari = `Kâbe'den çok uzaktasın (${Math.round(d)} m)`; return; }
      if (d < 3) { this.uyari = null; return; }
      const faz = norm360(HACER_YON - norm360(Math.atan2(e, k) * 180 / Math.PI));
      this.uyari = null;
      if (this.oncekiFaz === null) {
        this.oncekiFaz = faz;
        if (!this.basladi && faz < 40) { this.basladi = true; this.toplam = faz; }
        return this.ilerlet();
      }
      const fark = norm180(faz - this.oncekiFaz);
      this.oncekiFaz = faz;
      if (Math.abs(fark) > 90) return;
      if (!this.basladi) {
        if (fark > 0 && faz - fark < 0) { this.basladi = true; this.toplam = faz; }
        return this.ilerlet();
      }
      this.toplam += fark;
      if (fark < -20) this.uyari = 'Ters yöne gidiyor gibisin (Kâbe solunda kalmalı)';
      const n = Math.floor(this.toplam / 360);
      if (n > this.savt) this.savt = n;
      this.ilerlet();
    }
    ilerlet() {
      if (this.tur !== TAVAF) return;
      this.ilerleme = this.basladi ? Math.max(0, Math.min(1, this.toplam / 360 - this.savt)) : 0;
    }
    say(lat, lon) {
      const m = yerel(SAFA.lat, SAFA.lon, MERVE.lat, MERVE.lon), p = yerel(SAFA.lat, SAFA.lon, lat, lon);
      const uzun = m[0] * m[0] + m[1] * m[1];
      const t = (p[0] * m[0] + p[1] * m[1]) / uzun;
      const yan = Math.abs(p[0] * m[1] - p[1] * m[0]) / Math.sqrt(uzun);
      this.sonUzaklik = yan;
      if (yan > 90 || t < -0.4 || t > 1.4) { this.uyari = "Mes'â'dan uzaktasın"; return; }
      this.uyari = null;
      const uc = t <= 0.12 ? -1 : t >= 0.88 ? 1 : 0;
      if (!this.basladi) {
        if (uc === -1) { this.basladi = true; this.sonUc = -1; }
        else if (uc === 1) this.uyari = "Sa'y Safâ'dan başlar. Safâ'ya gidince sayım başlayacak.";
      } else if (uc !== 0 && uc !== this.sonUc) { this.sonUc = uc; this.savt++; }
      if (this.basladi) this.ilerleme = Math.max(0, Math.min(1, this.sonUc === -1 ? t : 1 - t));
    }
    elle(f) {
      const yeni = Math.max(0, this.savt + f), g = yeni - this.savt;
      this.savt = yeni; this.elleDuzeltme += g;
      if (this.tur === TAVAF) { this.toplam += g * 360; if (!this.basladi) { this.basladi = true; this.toplam = this.savt * 360; } }
      else if (g) { this.basladi = true; this.sonUc = this.savt % 2 ? 1 : -1; }
      this.ilerlet();
    }
    buradanBasla() {
      this.basladi = true;
      if (this.tur === TAVAF) this.toplam = this.savt * 360; else this.sonUc = this.savt % 2 ? 1 : -1;
      this.ilerlet();
    }
  }

  // ---- kayıtlar (localStorage) ----
  const ANAHTAR = 'tavafSayaciSahte';
  const depo = () => { try { return JSON.parse(localStorage.getItem(ANAHTAR)) || { oturumlar: {}, ayar: {} }; } catch { return { oturumlar: {}, ayar: {} }; } };
  const yaz = d => localStorage.setItem(ANAHTAR, JSON.stringify(d));
  function kaydet(s, deneme) {
    const d = depo(), id = String(s.baslangic);
    d.oturumlar[id] = { id, tur: s.tur === TAVAF ? 'tavaf' : 'say', baslangic: s.baslangic, savt: s.savt, elle: s.elleDuzeltme, deneme, noktaSayisi: s.noktalar.length, bitis: s.noktalar.length ? s.noktalar[s.noktalar.length - 1][0] : s.baslangic, noktalar: s.noktalar };
    yaz(d); return id;
  }

  let aktif = null, deneme = false, sonBiten = null, izle = null;
  const ses = metin => { try { const u = new SpeechSynthesisUtterance(metin.replace(/şavt/g, 'şaft')); u.lang = 'tr-TR'; speechSynthesis.speak(u); } catch { } };
  const SIRA = ['', 'Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Altıncı', 'Yedinci', 'Sekizinci', 'Dokuzuncu'];
  function konumGeldi(t, la, lo, h) {
    if (!aktif) return;
    const n = aktif.ekle(t, la, lo, h);
    if (n && depo().ayar.sesli !== false) ses(n === 7 ? 'Yedinci şavt tamamlandı. Allah kabul etsin.' : `${SIRA[n] || n + '.'} şavt tamamlandı`);
    if (aktif.noktalar.length % 15 === 0) kaydet(aktif, deneme);
  }

  window.Android = {
    sahte: true,
    durum() {
      const o = { calisiyor: !!aktif, deneme, sonBiten, izin: true, gpsAcik: true };
      if (aktif) Object.assign(o, { tur: aktif.tur === TAVAF ? 'tavaf' : 'say', savt: aktif.savt, basladi: aktif.basladi, ilerleme: aktif.ilerleme, hassasiyet: aktif.sonHassasiyet, uzaklik: aktif.sonUzaklik, uyari: aktif.uyari, baslangic: aktif.baslangic, elle: aktif.elleDuzeltme, noktaSayisi: aktif.noktalar.length });
      return JSON.stringify(o);
    },
    noktalar(bas) { return JSON.stringify(aktif ? aktif.noktalar.slice(bas) : []); },
    basla(tur, d) {
      aktif = new Sayac(tur === 'say' ? SAY : TAVAF, Date.now()); deneme = !!d; sonBiten = null;
      if (!deneme && navigator.geolocation) izle = navigator.geolocation.watchPosition(p => konumGeldi(Date.now(), p.coords.latitude, p.coords.longitude, p.coords.accuracy), () => { }, { enableHighAccuracy: true });
    },
    bitir() {
      if (izle !== null) { navigator.geolocation.clearWatch(izle); izle = null; }
      if (aktif) sonBiten = kaydet(aktif, deneme);
      aktif = null; deneme = false;
    },
    elle(f) { aktif && aktif.elle(f); },
    buradanBasla() { aktif && aktif.buradanBasla(); },
    simule(la, lo, h) { if (aktif && deneme) konumGeldi(Date.now(), la, lo, h); },
    ayarlar() { return JSON.stringify(Object.assign({ titresim: true, sesli: true, zil: false, ekranAcik: false }, depo().ayar)); },
    ayarKaydet(j) { const d = depo(); d.ayar = JSON.parse(j); yaz(d); },
    sesDene() { ses('Üçüncü şavt tamamlandı'); },
    oturumlar() {
      return JSON.stringify(Object.values(depo().oturumlar).sort((a, b) => b.baslangic - a.baslangic).map(o => { const k = { ...o }; delete k.noktalar; return k; }));
    },
    oturum(id) { return JSON.stringify(depo().oturumlar[id] || null); },
    oturumSil(id) { const d = depo(); delete d.oturumlar[id]; yaz(d); },
    izinVar() { return true; },
    izinIste() { },
    ayarlariAc() { alert('Telefonda burada uygulama ayarları açılır.'); },
    gpsAyariAc() { },
    ekranAcik() { },
    surum() { return 'tarayıcı'; },
  };
})();
