'use strict';
// =============================================================
// ORTAK - arkadaşını bul, tarayıcı hattı (telefondaki Ortak.java'nın eşi; iPhone gibi uygulaması olmayanlar tarayıcıdan katılır)
// Aynı kodu yazanların konumu şifreli gider; şifre koddan türetilir, aradaki sunucu konumu da adı da okuyamaz.
// =============================================================
const OrtakAg = (() => {
  const HARF = 'ABCDEFGHJKLMNPRSTUVYZ23456789', BOY = 8, EN_COK = 29, RENK = 16, SUNUCU = ['wss://broker.hivemq.com:8884/mqtt', 'wss://broker.emqx.io:8084/mqtt'], Y = new TextEncoder(), O = new TextDecoder(), K = globalThis.crypto;
  const kodTemizle = k => [...String(k).toUpperCase()].filter(c => HARF.includes(c)).join(''), adTemizle = a => [...String(a)].filter(c => c >= ' ' && c !== '\x7f').join('').trim().slice(0, 20).trim() || 'Arkadaş', rast = n => K.getRandomValues(new Uint8Array(n)), onalti = (b, n) => [...b.slice(0, n)].map(x => x.toString(16).padStart(2, '0')).join('');
  const kodUret = () => { let s = ''; while (s.length < BOY) { const b = rast(1)[0]; if (b < 232) s += HARF[b % 29]; } return s; }, metre = (a, b, c, d) => Math.hypot((c - a) * 110574, (d - b) * 111320 * Math.cos((a + c) / 2 * Math.PI / 180));
  const hmac = async (a, v) => new Uint8Array(await K.subtle.sign('HMAC', await K.subtle.importKey('raw', a, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), Y.encode(v)));
  const ekle = (...p) => { const o = new Uint8Array(p.reduce((s, x) => s + x.length, 0)); let i = 0; for (const x of p) { o.set(x, i); i += x.length; } return o; }, metin = s => { const b = Y.encode(s); return ekle([b.length >> 8, b.length & 255], b); };
  const paket = (tur, ...p) => { const g = ekle(...p), b = [tur]; let n = g.length; do { const x = n & 127; n >>= 7; b.push(n ? x | 128 : x); } while (n); return ekle(b, g); };

  class Ag {
    // kur() bitince hazırdır; ac() ile bağlanır
    constructor(kod, ad, id = onalti(rast(6), 6), gorunus = 'e') { this.gorunus = gorunus === 'k' ? 'k' : 'e'; this.kod = kodTemizle(kod); this.ad = adTemizle(ad); this.id = id; this.uyeler = new Map(); this.ayrilan = new Map(); this.renk = -1; this.hazirOldu = 0; this.hat = []; this.h = -1; this.lat = this.lon = this.gLat = this.gLon = 0; this.sira = this.sonGonder = this.sonKonum = 0; this.durum = ''; this.hemen = false; this.acik = false; }
    async kur() {
      const t = new Uint8Array(await K.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: Y.encode('tavaf-sayaci/arkadas/1'), iterations: 100000 }, await K.subtle.importKey('raw', Y.encode(this.kod), 'PBKDF2', false, ['deriveBits']), 256));
      this.anahtar = await K.subtle.importKey('raw', await hmac(t, 'sifre'), 'AES-GCM', false, ['encrypt', 'decrypt']); this.konu = 'tavafsayaci/1/' + onalti(await hmac(t, 'konu'), 12); return this;
    }
    async sifrele(yazi) { const iv = rast(12); return ekle(iv, new Uint8Array(await K.subtle.encrypt({ name: 'AES-GCM', iv }, this.anahtar, Y.encode(yazi)))); }
    async coz(b) { try { return O.decode(await K.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, this.anahtar, b.slice(12))); } catch (e) { return null; } }

    yaz(tur) { this.sira = Math.max(this.sira + 1, Date.now()); return ['1', tur, this.id, this.sira, this.ad, this.durum, ...(this.h >= 0 ? [this.lat.toFixed(6), this.lon.toFixed(6), this.h.toFixed(0)] : ['', '', '']), this.gorunus, this.renk].join('\n'); }
    async geldi(b, simdi = Date.now()) {
      const m = await this.coz(b); if (m == null) return; const p = m.split('\n'), s = +p[3]; if (p.length < 9 || p[0] !== '1' || p[2] === this.id || !/^[0-9a-f]{12}$/.test(p[2]) || !(s > 0)) return; let u = this.uyeler.get(p[2]), selam = false;
      if ((u && s <= u.sira) || s <= this.ayrilan.get(p[2])) return; if (p[1] === 'H') { this.uyeler.delete(p[2]); this.ayrilan.set(p[2], s); return; } if (!u) { if (this.uyeler.size >= EN_COK) return; this.uyeler.set(p[2], u = { id: p[2] }); selam = true; }
      u.sira = s; u.ad = adTemizle(p[4]); u.durum = /^[ts]\d{0,2}$/.test(p[5]) ? p[5] : ''; u.geldi = simdi; u.gorunus = p[9] === 'k' ? 'k' : 'e'; u.renk = p[10] >= 0 ? Math.min(RENK - 1, +p[10]) : -1; const a = parseFloat(p[6]), o = parseFloat(p[7]), h = parseFloat(p[8]); if (Math.abs(a) <= 90 && Math.abs(o) <= 180 && h >= 0) { u.lat = a; u.lon = o; u.h = h; }
      if (this.renk >= 0 && [...this.uyeler.values()].some(x => x.renk === this.renk && x.id < this.id)) { const b = this.bosRenk(); if (b >= 0) { this.renk = b; this.hemen = true; } }
      if (selam || p[1] === 'S') { this.hemen = true; if (this.h >= 0) this.gonder('K', simdi); }
    }
    bosRenk() { const v = new Set([...this.uyeler.values()].map(u => u.renk)); for (let i = 0; i < RENK; i++) if (!v.has(i)) return i; return -1; }
    konum(simdi, la, lo, dogruluk, durum = '') {
      if (this.h < 0 || simdi - this.sonKonum > 15000) { this.lat = la; this.lon = lo; } else { const k = dogruluk <= 6 ? 0.55 : dogruluk <= 12 ? 0.42 : 0.28; this.lat += (la - this.lat) * k; this.lon += (lo - this.lon) * k; }
      this.h = Math.max(1, Math.min(999, dogruluk)); this.sonKonum = simdi; const degisti = durum !== this.durum, g = simdi - this.sonGonder; this.durum = durum; if (this.renk < 0 && this.hazirOldu && simdi - this.hazirOldu > 3000) { this.renk = this.bosRenk(); if (this.renk < 0) this.renk = parseInt(this.id.slice(-2), 16) % RENK; this.hemen = true; } if (this.hemen || degisti || g >= 12000 || (g >= Math.max(3500, this.uyeler.size * 450) && metre(this.lat, this.lon, this.gLat, this.gLon) >= 2.5)) this.gonder('K', simdi);
    }
    async gonder(tur, simdi) {
      if (tur === 'K') { this.sonGonder = simdi; this.hemen = false; this.gLat = this.lat; this.gLon = this.lon; } const m = this.yaz(tur); if (!this.acik) return;
      const b = await this.sifrele(m), y = paket(0x30, metin(this.konu), b); for (const h of this.hat) if (h.hazir) try { h.gon = Date.now(); h.s.send(y); } catch (e) { /* kapanmış */ }
    }
    ac() { this.acik = true; this.hat = SUNUCU.map(adres => ({ adres, hazir: false, s: null, bekle: 2 })); for (const h of this.hat) this.baglan(h); this.saat = setInterval(() => { for (const h of this.hat) if (h.s && h.s.readyState === 1) { if (Date.now() - h.son > 50000) h.s.close(); else if (Date.now() - h.son > 15000 || Date.now() - (h.gon || 0) > 30000) { h.gon = Date.now(); h.s.send(paket(0xC0)); } } }, 8000); }
    baglan(h) {
      if (!this.acik) return; let g = new Uint8Array(0), s; const yeniden = () => { if (h.s !== s) return; h.s = null; h.hazir = false; if (this.acik) { setTimeout(() => { if (!h.s) this.baglan(h); }, h.bekle * 1000); h.bekle = Math.min(30, h.bekle * 2); } };
      try { s = h.s = new WebSocket(h.adres, 'mqtt'); } catch (e) { return; } s.binaryType = 'arraybuffer'; h.son = Date.now(); s.onclose = yeniden; s.onerror = () => { try { s.close(); } catch (e) { /* kapalı */ } };
      s.onopen = () => s.send(paket(0x10, metin('MQTT'), [4, 2, 0, 60], metin('ts' + onalti(rast(8), 8))));
      s.onmessage = o => {
        h.son = Date.now(); g = ekle(g, new Uint8Array(o.data)); for (; ;) {
          let n = 0, k = 0, i = 1, b; do { if (i >= g.length) return; b = g[i++]; n |= (b & 127) << k; k += 7; } while (b & 128 && k < 28); if (n > 8192) return s.close(); if (g.length < i + n) return; const t = g[0], v = g.slice(i, i + n); g = g.slice(i + n);
          if (t === 0x20) { if (v[1]) return s.close(); s.send(paket(0x82, [0, 1], metin(this.konu), [0])); } else if (t === 0x90) { h.hazir = true; h.bekle = 2; this.hazirOldu = this.hazirOldu || Date.now(); this.hemen = true; this.gonder('S', Date.now()); } else if ((t & 0xF0) === 0x30) { const u = (v[0] << 8 | v[1]) + 2; if (u < n) this.geldi(v.slice(u)); }
        }
      };
    }
    // telefon sayfayı uyutup uyandırdıysa ölü bağlantıyı beklemeden yeniden kurar
    uyan() { if (this.acik) for (const h of this.hat) if (!h.s || h.s.readyState > 1 || Date.now() - h.son > 12000) { const e = h.s; h.s = null; h.hazir = false; h.bekle = 2; if (e) try { e.close(); } catch (x) { /* kapalı */ } this.baglan(h); } }
    async kapat() { if (!this.acik) return; await this.gonder('H', 0); this.acik = false; clearInterval(this.saat); for (const h of this.hat) if (h.s) h.s.close(); }
    get bagli() { return this.hat.some(h => h.hazir); }
    json(simdi = Date.now()) { return { acik: true, kod: this.kod, ad: this.ad, bagli: this.bagli, renk: this.renk, ben: this.h >= 0 ? { lat: this.lat, lon: this.lon, h: this.h, yas: simdi - this.sonKonum } : undefined, uyeler: [...this.uyeler.values()].map(u => ({ id: u.id, ad: u.ad, durum: u.durum, gorunus: u.gorunus, renk: u.renk, yas: simdi - u.geldi, lat: u.lat, lon: u.lon, h: u.h })) }; }
  }
  return { Ag, kodUret, kodTemizle, adTemizle, metre, BOY, SUNUCU };
})();

// ---------- Tarayıcıda telefon köprüsünün yerine geçen kısım ----------
(function () {
  if (typeof window === 'undefined' || !window.Android || !window.Android.sahte) return;
  const ANAHTAR = 'tavafSayaciOrtak', SURE = 12 * 36e5; let ag = null, izle = null, son = 0, saat = null, kayitli = 0;
  const oku = () => { try { return JSON.parse(localStorage.getItem(ANAHTAR)) || {}; } catch (e) { return {}; } }, yaz = d => { try { localStorage.setItem(ANAHTAR, JSON.stringify(d)); } catch (e) { /* saklanamıyor */ } };
  const durum = () => { const d = JSON.parse(window.Android.durum()); return d.calisiyor && !d.deneme && d.basladi ? (d.tur === 'say' ? 's' : 't') + Math.min(99, d.savt) : ''; };
  function dinle() {
    if (izle !== null) navigator.geolocation.clearWatch(izle); izle = null; if (!ag || !navigator.geolocation) return;
    izle = navigator.geolocation.watchPosition(p => { son = Date.now(); if (!ag) return; ag.konum(son, p.coords.latitude, p.coords.longitude, p.coords.accuracy, durum()); if (son - kayitli > 20000) { kayitli = son; const d = oku(); if (d.kod === ag.kod) yaz(Object.assign(d, { canli: son })); } }, e => { if (e.code === 1 && window.bildir) bildir('Konum izni verilmedi, arkadaşların seni göremez.', 6000); }, { enableHighAccuracy: true, maximumAge: 2000 });
  }
  document.addEventListener('visibilitychange', () => { if (ag && !document.hidden) { ag.uyan(); dinle(); } });
  Object.assign(window.Android, {
    ortakDurum() { if (ag) return JSON.stringify(ag.json()); const d = oku(); return JSON.stringify({ acik: false, ad: d.ad || '', yarim: d.kod && d.bitis > Date.now() ? d.kod : undefined }); },
    async ortakBasla(kod, ad, gorunus) {
      const e = oku(), k = OrtakAg.kodTemizle(kod); this.ortakBitir(); const a = ag = new OrtakAg.Ag(k || OrtakAg.kodUret(), ad, k && k === e.kod ? e.id : undefined, gorunus);      // aynı koda dönünce aynı kişi olarak görün
      const bitis = k && k === e.kod && e.bitis > Date.now() ? e.bitis : Date.now() + SURE; yaz({ kod: a.kod, id: a.id, ad: a.ad, bitis, gorunus, canli: Date.now() }); await a.kur(); if (ag !== a) return; a.ac(); clearTimeout(saat); saat = setTimeout(() => this.ortakBitir(), bitis - Date.now()); dinle();
    },
    ortakBitir() { if (izle !== null) { navigator.geolocation.clearWatch(izle); izle = null; } clearTimeout(saat); if (ag) { ag.kapat(); ag = null; } const d = oku(); yaz({ ad: d.ad }); },
    // sayfa yenilendiyse (son 3 dakika) paylaşım kaldığı yerden sürer
    ortakSurdur() { const d = oku(); if (ag || !d.kod || !(d.bitis > Date.now()) || !(Date.now() - d.canli < 18e4)) return false; this.ortakBasla(d.kod, d.ad, d.gorunus); return true; },
    davet() { return ''; },
    paylas(yazi) { if (navigator.share) navigator.share({ text: yazi }).catch(() => { }); else if (navigator.clipboard) navigator.clipboard.writeText(yazi).then(() => window.bildir && bildir('Kopyalandı')).catch(() => { }); }
  });
})();
if (typeof module === 'object' && module && module.exports) module.exports = OrtakAg;
