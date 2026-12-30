// =============================================================
// Tarayıcıda deneme için sahte "Android" köprüsü.
// Telefonda (APK içinde) gerçek köprü olduğundan bu dosya hiçbir şey yapmaz.
// Sayma mantığı Sayac.java ve Gecis.java'nın aynısıdır (test/sahte-test.js ikisini karşılaştırır).
// =============================================================
const SahteSayac = (() => {
  const TAVAF = 1, SAY = 2, RAD = 180 / Math.PI, K = { lat: 21.42251713, lon: 39.82618245 }, H = { lat: 21.4224985, lon: 39.8262546 }, SF = { lat: 21.4217996, lon: 39.8274307 }, MR = { lat: 21.4251754, lon: 39.8271276 };
  const yerel = (la0, lo0, la, lo) => [(lo - lo0) * 111320 * Math.cos(la0 * Math.PI / 180), (la - la0) * 110574];
  const norm360 = a => { a %= 360; return a < 0 ? a + 360 : a; };
  const norm180 = a => { a = norm360(a); return a > 180 ? a - 360 : a; };
  const HACER_YON = (() => { const p = yerel(K.lat, K.lon, H.lat, H.lon); return norm360(Math.atan2(p[0], p[1]) * RAD); })(), PENCERE = 5;

  class Sayac {
    constructor(tur, baslangic) {
      Object.assign(this, { tur, baslangic, savt: 0, basladi: false, ilerleme: 0, sonHassasiyet: -1, sonUzaklik: -1, uyari: null, elleDuzeltme: 0, noktalar: [], guven: 1, son: [], sonUc: 0 });
      Object.assign(this, { var: false, fx: 0, fv: 0, fa: 0, fb: 0, fc: 0, fr: 0, fh: 0, kayma: 0, hizala: 0, ft: 0, turBasi: 0, enKisaTur: 0, tersSure: 0, varan: 0, enYakin: 0, isaret: 0, durma: 0, sonT: [0, 0, 0, 0, 0], sonTSayi: 0 });
    }
    ekle(zaman, lat, lon, h) {
      this.sonHassasiyet = h;
      const once = this.savt, sayildi = h <= 40;
      if (sayildi) this.tur === TAVAF ? this.tavaf(zaman, lat, lon, h) : this.say(zaman, lat, lon, h);
      else { this.uyari = `GPS zayıf (±${Math.round(h)} m), bu ölçüm sayılmadı`; if (this.varan !== 0 && this.varan !== this.sonUc && zaman - this.durma >= 40000) this.vardi(); }
      this.noktalar.push([zaman, lat, lon, Math.round(h), this.savt, sayildi ? 1 : 0]);
      return this.savt > once ? this.savt : 0;
    }
    tavaf(zaman, lat, lon, h) {
      const p = yerel(K.lat, K.lon, lat, lon); this.son.push(p); if (this.son.length > PENCERE) this.son.shift();
      this.sonUzaklik = Math.hypot(this.son.reduce((a, q) => a + q[0], 0) / this.son.length, this.son.reduce((a, q) => a + q[1], 0) / this.son.length);
      if (this.sonUzaklik > 600) { this.uyari = `Kâbe'den çok uzaktasın (${Math.round(this.sonUzaklik)} m)`; return; }
      this.uyari = null; const r = Math.sqrt(p[0] * p[0] + p[1] * p[1]); if (r < 1) return;
      const faz = norm360(HACER_YON - Math.atan2(p[0], p[1]) * RAD), s = Math.max(4, h * 0.7);
      if (!this.var) {
        this.var = true; this.ft = zaman; this.fr = r; this.fh = h; this.fv = 0; this.fx = faz > 180 ? faz - 360 : faz;
        this.fa = (s * RAD / Math.max(6, r)) ** 2; this.fb = 0; this.fc = (1.2 * RAD / Math.max(9, r)) ** 2;
        if (this.hizala > 0) { this.kayma = this.fx - this.savt * 360 - (this.hizala === 2 ? faz : 0); this.hizala = 0; }
        else if (!this.basladi && this.fx >= 0 && this.fx < 40) { this.basladi = true; this.turBasi = zaman; }
        return this.ilerlet();
      }
      const dt = Math.max(0.05, Math.min(30, (zaman - this.ft) / 1000)); this.ft = Math.max(this.ft, zaman);
      this.fr += (r - this.fr) * Math.min(1, dt / 25); this.fh += (h - this.fh) * Math.min(1, dt / 15);
      const R = Math.max(9, this.fr), m = RAD / R, zor = Math.max(0, Math.min(1, (this.fh / R - 0.2) / 0.35)); this.guven = 1 - zor;
      this.fx += this.fv * Math.min(12, dt);
      const q = ((0.35 - 0.25 * zor) * m) ** 2, t2 = dt * dt, a = this.fa + 2 * this.fb * dt + this.fc * t2 + q * t2 * t2 / 4, b = this.fb + this.fc * dt + q * t2 * dt / 2, c = this.fc + q * t2;
      const o = s * (1.3 + 2.7 * zor) * RAD / Math.max(3, Math.min(r, R * 1.3)), S = a + o * o, g = a / S, hk = b / S, fark = norm180(faz - this.fx);
      this.fx += g * fark; this.fv += hk * fark; this.fa = (1 - g) * a; this.fb = (1 - g) * b; this.fc = c - hk * b; this.fv = Math.max(-(1.5 - zor) * m, Math.min(2.6 * m, this.fv));
      if (!this.basladi) {
        if (this.fx >= 0 && this.fx < 60) { this.basladi = true; this.turBasi = zaman; } else if (this.fx >= 180) this.fx -= 360; else if (this.fx < -180) this.fx += 360;
        return this.ilerlet();
      }
      this.tersSure = this.fv / m < -0.35 ? this.tersSure + dt : 0; if (this.tersSure > 8) this.uyari = 'Ters yöne gidiyor gibisin (Kâbe solunda kalmalı)';
      if (Math.floor((this.fx - this.kayma - 2 * m) / 360) > this.savt) {
        const sure = this.turBasi > 0 ? (zaman - this.turBasi) / 1000 : 1e9, yol = 2 * Math.PI * this.fr;
        if (sure < 2 * Math.PI * Math.max(8, this.fr * 0.7) / 2.2 || (this.enKisaTur > 0 && sure < 0.5 * this.enKisaTur && yol / sure > 1.3 && this.fr < 3 * this.fh)) this.kayma += 360;
        else { if (this.turBasi > 0) this.enKisaTur = this.enKisaTur > 0 ? Math.min(this.enKisaTur, sure) : sure; this.turBasi = zaman; this.savt++; }
      }
      this.ilerlet();
    }
    ilerlet() { if (this.tur === TAVAF) this.ilerleme = this.basladi && this.var ? Math.max(0, Math.min(1, (this.fx - this.kayma) / 360 - this.savt)) : 0; }
    vardi() { this.sonUc = this.varan; this.varan = 0; this.savt++; }
    say(zaman, lat, lon, h) {
      const m = yerel(SF.lat, SF.lon, MR.lat, MR.lon), p = yerel(SF.lat, SF.lon, lat, lon), uzun = m[0] * m[0] + m[1] * m[1], t = (p[0] * m[0] + p[1] * m[1]) / uzun, yan = Math.abs(p[0] * m[1] - p[1] * m[0]) / Math.sqrt(uzun);
      this.sonUzaklik = yan; if (yan > 90 || t < -0.4 || t > 1.4) { this.uyari = "Mes'â'dan uzaktasın"; return; }
      this.uyari = null; const uc = t <= 0.12 ? -1 : t >= 0.88 ? 1 : 0;
      if (!this.basladi) { if (uc === -1) { this.basladi = true; this.sonUc = -1; } else if (uc === 1) this.uyari = "Sa'y Safâ'dan başlar. Safâ'ya gidince sayım başlayacak."; }
      else {
        this.sonT[this.sonTSayi++ % PENCERE] = t; if (uc !== 0 && uc !== this.sonUc && this.varan !== uc) { this.varan = uc; this.enYakin = this.isaret = 1e9; this.durma = zaman; }
        if (this.varan !== 0 && this.varan !== this.sonUc) {
          const n = Math.min(this.sonTSayi, PENCERE); let o = 0; for (let i = 0; i < n; i++) o += this.sonT[i]; o /= n; const kalan = (this.varan === 1 ? 1 - o : o) * Math.sqrt(uzun);
          this.enYakin = Math.min(this.enYakin, kalan); if (kalan < this.isaret - 3) { this.isaret = kalan; this.durma = zaman; }
          if (kalan <= 10 + 0.8 * h || kalan - this.enYakin >= Math.max(10, 0.7 * h) || zaman - this.durma >= 25000) this.vardi();
        }
      }
      if (this.basladi) this.ilerleme = Math.max(0, Math.min(1, this.sonUc === -1 ? t : 1 - t));
    }
    elle(f) {
      const yeni = Math.max(0, this.savt + f), g = yeni - this.savt; if (!g) return; this.savt = yeni; this.elleDuzeltme += g;
      if (this.tur === TAVAF) { if (this.basladi) { if (this.var) this.kayma -= g * 360; } else { this.basladi = true; if (this.var) { this.kayma = this.fx - this.savt * 360 - norm360(this.fx); this.turBasi = 0; } else this.hizala = 2; } }
      else { this.basladi = true; this.sonUc = this.savt % 2 ? 1 : -1; this.varan = 0; }
      this.ilerlet();
    }
    buradanBasla() {
      if (this.basladi && this.ilerleme > 0.5) { this.savt++; this.elleDuzeltme++; } this.basladi = true;
      if (this.tur === TAVAF) { if (this.var) { this.kayma = this.fx - this.savt * 360; this.turBasi = this.ft; } else this.hizala = 1; } else { this.sonUc = this.savt % 2 ? 1 : -1; this.varan = 0; this.ilerleme = 0; }
      this.ilerlet();
    }
    get bitti() { return this.savt >= 7; }
  }

  class Gecis {
    constructor() { this.aday = null; this.safada = false; this.son = []; this.iz = []; }
    ekle(zaman, lat, lon, h) {
      if (h > 40) { if (this.aday) this.aday.ekle(zaman, lat, lon, h); return false; }
      this.son.push(yerel(SF.lat, SF.lon, lat, lon)); if (this.son.length > PENCERE) this.son.shift(); const e = this.son.reduce((a, q) => a + q[0], 0) / this.son.length, k = this.son.reduce((a, q) => a + q[1], 0) / this.son.length;
      const m = yerel(SF.lat, SF.lon, MR.lat, MR.lon), uzun = m[0] * m[0] + m[1] * m[1], t = (e * m[0] + k * m[1]) / uzun, yan = Math.abs(e * m[1] - k * m[0]) / Math.sqrt(uzun), tepede = yan <= 35 && t >= -0.10 && t <= 0.12;
      if (!this.aday) { if (!tepede) { this.bosalt(); return false; } this.aday = new Sayac(SAY, zaman); }
      this.aday.ekle(zaman, lat, lon, h); if (yan > 75 || t < -0.3) { this.aday = null; this.bosalt(); return false; }
      if (tepede) this.iz.push([zaman, e, k]); else this.iz = []; while (this.iz.length && this.iz[0][0] < zaman - 65000) this.iz.shift();
      this.safada = this.duruyor(zaman); return this.safada || (this.aday.basladi && yan <= 35 && (t >= 0.62 || this.aday.savt > 0));
    }
    bosalt() { this.iz = []; this.safada = false; }
    duruyor(zaman) {
      const Z = this.iz; if (Z.length < 8 || zaman - Z[0][0] < 60000) return false; const t0 = Z[0][0], uc = (zaman - t0) / 3, ort = d => [d.reduce((a, p) => a + p[1], 0) / d.length, d.reduce((a, p) => a + p[2], 0) / d.length], bas = Z.filter(p => p[0] <= t0 + uc), bit = Z.filter(p => p[0] >= zaman - uc); if (!bas.length || !bit.length) return false;
      const A = ort(bas), B = ort(bit), O = ort(Z); return Math.hypot(A[0] - B[0], A[1] - B[1]) <= 12 && Z.every(p => Math.hypot(p[1] - O[0], p[2] - O[1]) <= 25);
    }
  }
  return { Sayac, Gecis, TAVAF, SAY };
})();

(function () {
  if (typeof window === 'undefined' || window.Android) return;
  const { Sayac, Gecis, TAVAF, SAY } = SahteSayac;

  // ---- kayıtlar (localStorage; olmazsa yalnız bellekte) ----
  const ANAHTAR = 'tavafSayaciSahte'; let bellek = null;
  const depo = () => { if (bellek) return bellek; try { return JSON.parse(localStorage.getItem(ANAHTAR)) || { oturumlar: {}, ayar: {} }; } catch (e) { return bellek = { oturumlar: {}, ayar: {} }; } };
  const yaz = d => { try { localStorage.setItem(ANAHTAR, JSON.stringify(d)); } catch (e) { bellek = d; } };
  function kaydet(s, deneme) {
    if (deneme) return null;      // yapay yürüyüş hiçbir zaman kaydedilmez
    const d = depo(), id = String(s.baslangic), y7 = s.noktalar.find(p => p[4] >= 7);
    d.oturumlar[id] = { id, tur: s.tur === TAVAF ? 'tavaf' : 'say', baslangic: s.baslangic, savt: s.savt, elle: s.elleDuzeltme, deneme, noktaSayisi: s.noktalar.length, bitis: s.noktalar.length ? s.noktalar[s.noktalar.length - 1][0] : s.baslangic, yedinci: y7 ? y7[0] : undefined, noktalar: s.noktalar.map(p => [p[0], +p[1].toFixed(7), +p[2].toFixed(7), p[3], p[4], p[5]]) };
    yaz(d); return id;
  }

  let aktif = null, onceki = null, gecis = null, otoKapali = false, deneme = false, sonBiten = null, izle = null, sayac = 0;
  const ayarlar = () => Object.assign({ titresim: true, sesli: true, zil: false, ekranAcik: false, otoSay: true }, depo().ayar);
  const ses = metin => { if (!ayarlar().sesli) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(metin.replace(/şavt/g, 'şaft').replace(/Sa'y/g, 'Say').replace(/Safâ/g, 'Safa')); u.lang = 'tr-TR'; speechSynthesis.speak(u); } catch (e) { /* ses yok */ } };
  const SIRA = ['', 'Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Altıncı', 'Yedinci', 'Sekizinci', 'Dokuzuncu'];
  function konumGeldi(t, la, lo, h) {
    if (!aktif) return; const s = aktif, n = s.ekle(t, la, lo, h);
    if (n) { ses(n === 7 ? 'Yedinci şavt tamamlandı. ' + (s.tur === TAVAF ? 'Tavafın bitti. Allah kabul etsin.' : "Sa'yin bitti. Allah kabul etsin. Umredeysen, ihramdan çıkmak için saçını kestirmeyi unutma.") : `${SIRA[n] || n + '.'} şavt tamamlandı.`); if (n === 7 && s.tur === SAY && !deneme) { const d = depo(); d.sac = Date.now(); yaz(d); } }
    if (s.tur === TAVAF) { gecis = gecis || new Gecis(); if (gecis.ekle(t, la, lo, h) && s.bitti && !otoKapali && ayarlar().otoSay) window.Android.sayeGec(); }
    else if (onceki) { onceki.ekle(t, la, lo, h); if (s.savt > 0) onceki = null; }
    if (++sayac % 60 === 0) kaydet(aktif, deneme);
  }

  window.Android = {
    sahte: true,
    durum() {
      const o = { calisiyor: !!aktif, deneme, sonBiten, izin: true, gpsAcik: true, geriAlinir: !!onceki, safada: !!(gecis && gecis.safada), sacBekliyor: depo().sac || 0 };
      if (aktif) Object.assign(o, { tur: aktif.tur === TAVAF ? 'tavaf' : 'say', savt: aktif.savt, basladi: aktif.basladi, ilerleme: aktif.ilerleme, guven: aktif.guven, hassasiyet: aktif.sonHassasiyet, uzaklik: aktif.sonUzaklik, uyari: aktif.uyari, baslangic: aktif.baslangic, elle: aktif.elleDuzeltme, noktaSayisi: aktif.noktalar.length });
      return JSON.stringify(o);
    },
    noktalar(bas) { return JSON.stringify(aktif ? aktif.noktalar.slice(bas) : []); },
    basla(tur, d) {
      this.bitir(); aktif = new Sayac(tur === 'say' ? SAY : TAVAF, Date.now()); deneme = !!d; onceki = null; gecis = null; otoKapali = false; sonBiten = null;
      if (!deneme && navigator.geolocation) izle = navigator.geolocation.watchPosition(p => konumGeldi(Date.now(), p.coords.latitude, p.coords.longitude, p.coords.accuracy), () => { }, { enableHighAccuracy: true });
    },
    bitir() {
      if (izle !== null) { navigator.geolocation.clearWatch(izle); izle = null; }
      if (aktif) sonBiten = kaydet(aktif, deneme);
      aktif = null; onceki = null; gecis = null; deneme = false;
    },
    devamEt() { }, yarimiKapat() { },
    sayeGec() {
      const t = aktif; if (!t || t.tur !== TAVAF) return; kaydet(t, deneme); const y = gecis && gecis.aday && gecis.aday.baslangic !== t.baslangic ? gecis.aday : new Sayac(SAY, Math.max(t.baslangic + 1, t.noktalar.length ? t.noktalar[t.noktalar.length - 1][0] : 0));
      onceki = t; gecis = null; aktif = y; ses(y.basladi ? "Safâ'dasın. Sa'y sayımı başladı." : "Sa'ye geçildi. Safâ'ya varınca sayım başlar.");
    },
    geriAl() { if (!onceki) return; this.oturumSil(String(aktif.baslangic)); otoKapali = true; aktif = onceki; onceki = null; gecis = null; },
    sacKesildi() { const d = depo(); delete d.sac; yaz(d); },
    elle(f) { aktif && aktif.elle(f); },
    buradanBasla() { aktif && aktif.buradanBasla(); },
    simule(t, la, lo, h) { if (aktif && deneme) konumGeldi(t, la, lo, h); },
    ayarlar() { return JSON.stringify(ayarlar()); },
    ayarKaydet(j) { const d = depo(); d.ayar = JSON.parse(j); yaz(d); },
    sesDene() { ses('Üçüncü şavt tamamlandı'); },
    oturumlar() { return JSON.stringify(Object.values(depo().oturumlar).sort((a, b) => b.baslangic - a.baslangic).map(o => { const k = Object.assign({}, o); delete k.noktalar; return k; })); },
    oturum(id) { return JSON.stringify(depo().oturumlar[id] || null); },
    oturumSil(id) { const d = depo(); delete d.oturumlar[id]; yaz(d); },
    izinVar() { return true; }, izinIste() { }, ayarlariAc() { }, gpsAyariAc() { }, donebilir() { },
    ekranAcik(a) {      // tarayıcıda her şey yalnız ekran açıkken sürer
      this._ek = a; if (!a) { if (this._uy) this._uy.release().catch(() => { }); this._uy = null; } else if (navigator.wakeLock && !document.hidden) navigator.wakeLock.request('screen').then(k => { if (this._uy) this._uy.release().catch(() => { }); this._uy = k; if (!this._ek) this.ekranAcik(false); }).catch(() => { });
      if (!this._ekD) { this._ekD = true; document.addEventListener('visibilitychange', () => { if (!document.hidden && this._ek) this.ekranAcik(true); }); }
    },
    kenarlar() { return '0,0,0,0'; },
    // telefonun baktığı yön (tarayıcı izin verirse)
    yonVar() { return 'ondeviceorientationabsolute' in window && navigator.maxTouchPoints > 0; },
    yonBasla() { if (this._y) return; this._y = e => { if (e.alpha == null) return; const a = e.alpha / RAD2, b = e.beta / RAD2, g = e.gamma / RAD2, cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g), d = -(cA * sG + sA * sB * cG) - cB * sA, k = -(sA * sG - cA * sB * cG) + cB * cA; this._yon = `${((Math.atan2(d, k) * RAD2) + 360) % 360},${Math.asin(Math.max(-1, Math.min(1, -cB * cG))) * RAD2},2`; }; window.addEventListener('deviceorientationabsolute', this._y); },
    yonDur() { if (this._y) window.removeEventListener('deviceorientationabsolute', this._y); this._y = null; this._yon = ''; },
    yon() { return this._yon || ''; },
    bellek() { return (navigator.deviceMemory || 4) * 1024; },
    surum() { return 'tarayıcı'; },
  };
  const RAD2 = 180 / Math.PI;
})();
if (typeof module === 'object' && module && module.exports) module.exports = SahteSayac;
