'use strict';
// =============================================================
// İZCİ - konum ölçümlerinden akıcı bir yürüyüş üretir. YALNIZ GÖRÜNTÜ İÇİNDİR; şavt sayımına karışmaz.
// Ölçümler süzülür (Kalman), görüntü yürüyüş hızıyla sınırlı olarak onu izler; Kâbe'nin, Hatîm'in ve Makâm'ın içinden geçmez.
// Eksenler matafta: x doğu, z güney (metre, ortası Kâbe). Koridorda: -z Safâ'dan Merve'ye, x sağ.
// =============================================================
// 1 boyutlu süzgeç: konum + hız
class Suzgec {
  constructor(ivme) { this.ivme = ivme; this.var = false; this.x = 0; this.v = 0; }
  kur(x, r) { this.var = true; this.x = x; this.v = 0; this.a = r * r; this.b = 0; this.c = 1.5 * 1.5; }
  olc(z, r, dt, k = 1) {   // k: metreden bu eksenin birimine çevirme
    if (!this.var) return this.kur(z, r); const q = (this.ivme * k) ** 2; this.x += this.v * dt; const a = this.a + 2 * this.b * dt + this.c * dt * dt + q * dt ** 4 / 4, b = this.b + this.c * dt + q * dt ** 3 / 2, c = this.c + q * dt * dt, S = a + r * r, g = a / S, h = b / S, f = z - this.x;
    this.x += g * f; this.v += h * f; this.a = (1 - g) * a; this.b = (1 - g) * b; this.c = c - h * b;
  }
}

class Izci {
  static YAY = 24;                                   // koridor ucundaki dönüşün uzunluğu (m)
  static PAY = 2.1;                                  // Kâbe ve Hatîm duvarına en az uzaklık (m)
  constructor(tur = 'tavaf') { this.sifirla(tur); }
  sifirla(tur) {
    this.tur = tur; this.t = 0; this.yas = 0; this.m = 1; this.uzak = false; this.gecerli = false; this.v = 0; this.atla = false; this.aykiri = 0;
    if (tur === 'tavaf') { this.F = new Suzgec(0.35); this.R = new Suzgec(0.10); this.D = new Suzgec(0.10); this.f = -14; this.r = 24; this.kat = 0; this.katS = 0; this.bitti = false; }
    else { this.S = new Suzgec(0.40); this.ayak = 0; this.uc = -99; this.q = 0; this.savt = 0; this.basladi = false; }
    this.yer = this.yerBul(); return this;
  }

  // ---------- Yeni konum ölçümü (t: ölçümün saati, denemede sanal saat; h: ± metre, m: deneme hızı) ----------
  olcum(t, lat, lon, h, m = 1) {
    if (h > 40) return; const dt = this.t ? Math.max(0.05, Math.min(30, (t - this.t) / 1000)) : 1, C = Math.cos(21.42251713 * Math.PI / 180) * 111320; this.t = t; this.m = m;
    if (this.tur === 'tavaf') {
      const x = (lon - 39.82618245) * C, z = -(lat - 21.42251713) * 110574, r = Math.hypot(x, z); this.uzak = r > 320; if (this.uzak || r < 3) return; const s = Math.max(3.5, h * 0.75), k = 57.3 / Math.max(9, this.R.var ? this.R.x : r), faz = Yer.faz(x, z);
      if (!this.F.var) { this.F.kur(faz > 180 ? faz - 360 : faz, s * k); this.R.kur(r, s); this.D.kur(Yer.damdan(x, z), s); this.kat = r > Yer.damR(faz) + 9 ? 1 : 0; this.konumla(); this.gecerli = true; this.yas = 0; return; }
      const f = ((faz - this.F.x) % 360 + 540) % 360 - 180; if (Math.abs(f) > 75) { if (++this.aykiri < 5) return; this.F.kur(this.F.x + f, s * k); } this.aykiri = 0;
      this.F.olc(this.F.x + f, s * k, dt, k); this.R.olc(r, s * 1.6, dt); this.D.olc(Yer.damdan(x, z), s * 1.6, dt); if (this.F.v > 3 * k) this.F.v = 3 * k; if (this.F.v < -1.2 * k) this.F.v = -1.2 * k;
      // üst kat: Kâbe'den avlunun kenarını aşacak kadar uzakta dönülüyorsa görüntü dama çıkar
      const d = this.D.x; this.katS = this.kat ? (d < -14 && this.R.x < 50 ? this.katS + dt : 0) : d > 7 && !this.bitti ? this.katS + dt : Math.max(0, this.katS - dt * 2); const kat = this.katS > 22 ? 1 - this.kat : this.kat; if (kat !== this.kat) { this.yeniKat = kat; this.katS = 0; this.atla = true; }
    } else {
      const L = Izci.L, p = [(lon - 39.8274307) * C, (lat - 21.4217996) * 110574], M = Izci.M, s0 = p[0] * M[0] + p[1] * M[1], yan = Math.abs(p[0] * M[1] - p[1] * M[0]); this.uzak = yan > 90 || s0 < -0.4 * L || s0 > 1.4 * L; if (this.uzak) return; const s = Math.max(-5, Math.min(L + 5, s0)), n = Math.max(3.5, h * 0.75);
      if (!this.S.var) { this.S.kur(s, n); this.ayak = this.savt; this.uc = -99; this.konumla(); this.gecerli = true; this.yas = 0; return; }
      if (Math.abs(s - this.S.x) > 60) { if (++this.aykiri < 5) return; this.S.kur(s, n); } this.aykiri = 0; this.S.olc(s, n, dt); this.S.v = Math.max(-3.6, Math.min(3.6, this.S.v));
      // yön değişimi: uca varınca ya da belirgin geri dönünce
      const y = this.ayak % 2 ? -1 : 1, il = y > 0 ? this.S.x : L - this.S.x; this.uc = Math.max(this.uc, il); const geri = this.uc - il, ters = this.basladi && this.savt % 2 !== this.ayak % 2;
      if (ters && (il > L - 7 || (geri > 12 && this.S.v * y < -0.2) || geri > 28)) { this.ayak++; this.uc = -99; }
    }
    this.gecerli = true; this.yas = 0;
  }
  // sayacın durumu (yalnız okunur): sa'yde hangi yöne gidildiği, tavafın bitip bitmediği buradan bilinir
  sayac(savt, basladi) { this.bitti = savt >= 7; if (this.tur === 'say') { this.savt = savt; this.basladi = basladi; if (Math.abs(savt - this.ayak) > 1) { this.ayak = savt; this.uc = -99; this.atla = this.gecerli; } } }

  // hedef: süzülmüş ölçümün şimdiki yeri (kısa süre ileri taşınır)
  hedef() {
    const u = Math.min(this.yas, 2.5); if (this.tur === 'tavaf') return this.F.var ? this.F.x + this.F.v * u : this.f;
    const L = Izci.L, y = this.ayak % 2 ? -1 : 1, s = this.S.var ? this.S.x + this.S.v * u : 0; return this.ayak * (L + Izci.YAY) + Math.max(-3, Math.min(L + 1, y > 0 ? s : L - s));
  }
  hedefHiz() { return this.tur === 'tavaf' ? (this.F.var ? this.F.v * this.kol() : 0) : this.S.var ? this.S.v * (this.ayak % 2 ? -1 : 1) : 0; }
  kol() { return this.birim || 1; }      // 1 birim ilerleme kaç metre (yerBul ölçer)
  konumla() { if (this.yeniKat != null) { this.kat = this.yeniKat; this.yeniKat = null; } const h = this.hedef(); if (this.tur === 'tavaf') { this.f = h; if (this.R.var) this.r = this.yanHedef(); } else this.q = h; this.v = Math.max(0, Math.min(2.4, this.hedefHiz())); this.atla = false; this.yer = this.yerBul(); }
  yanHedef() { return this.kat ? Math.max(2.1, Math.min(20, this.D.x)) : Math.max(7, Math.min(50, this.R.x)); }     // damda kenardan, aşağıda Kâbe'nin ortasından uzaklık

  // ---------- Her karede: görüntüdeki yürüyüşü ilerlet ----------
  adim(dt) {
    dt = Math.min(dt, 0.1) * this.m; this.yas += dt; const k = this.kol(); let fark = (this.hedef() - (this.tur === 'tavaf' ? this.f : this.q)) * k, hv = this.hedefHiz(); if (this.yas > 6) hv = 0;
    if (this.gecerli && (this.tur === 'say' ? fark > Izci.YAY + 60 || fark < -80 : Math.abs(fark) > (this.kat ? 48 : 34))) this.atla = true;      // çok geride kalındıysa yürümek yerine karartarak geç
    const olu = 1.6; fark -= Math.max(-olu, Math.min(olu, fark)); if (hv < 0.3 && fark === 0) hv = 0; const en = this.tur === 'say' ? 3.3 : 2.4, is = Math.max(0, Math.min(en, hv + fark * 0.32)), a = 1.3 * dt; this.v += Math.max(-a * 1.5, Math.min(a, is - this.v)); if (this.v < 0.02) this.v = 0;
    if (this.tur === 'tavaf') { this.f += this.v * dt / k; if (this.R.var) { const h = this.yanHedef(), f = h - this.r, e = Math.min(0.5, 0.12 + this.v * 0.3) * dt; this.r += Math.max(-e, Math.min(e, f * Math.min(1, dt * 0.5))); } } else this.q += this.v * dt;
    return (this.yer = this.yerBul());
  }

  // ilerlemeden yere: {x, z, yon (kuzeyden saat yönünde derece), kat, s}
  nokta(p) {
    if (this.tur === 'tavaf') {
      const b = (Yer.HACER - p) * Math.PI / 180, dx = Math.sin(b), dz = -Math.cos(b); let r = this.r;
      if (!this.kat) { // Makâm-ı İbrâhîm'in yanından dolan
        const M = Yer.MAKAM, rm = Math.hypot(M.x, M.z), fm = Yer.faz(M.x, M.z), ac = Math.abs(((p - fm) % 360 + 540) % 360 - 180) * Math.PI / 180 * rm, y = r - rm; if (ac > 8 || !this.yan) this.yan = y < 0 ? -1 : 1; if (ac < 7) { const t = 1 - ac / 7, g = t * t * (3 - 2 * t), en = M.r + 1.25, u = this.yan * y; if (u < en) r += this.yan * (en - u) * g; }
        { let a = 2, c = 24; for (let i = 0; i < 18; i++) { const o = (a + c) / 2; if (Yer.engel(dx * o, dz * o).d < Izci.PAY) a = o; else c = o; } r = 0.5 * (r + c + Math.sqrt((r - c) ** 2 + 0.8)); }   // duvarlara pay bırakan yumuşak sınır
        const k = Yer.kenarS(p) - 2.4; r = 0.5 * (r + k - Math.sqrt((r - k) ** 2 + 0.8)); } else r = Yer.damYol(p, r);
      return [dx * r, dz * r];
    }
    const L = Izci.L, T = L + Izci.YAY, n = Math.floor(p / T), w = p - n * T, y = ((n % 2) + 2) % 2 ? -1 : 1, X = 7.6; if (w <= L) return [y * X, -(y > 0 ? w : L - w)]; const a = (w - L) / Izci.YAY * Math.PI, u = X * Math.sin(a); return [y * X * Math.cos(a), y > 0 ? -L - u : u];
  }
  yerBul() {
    const p = this.tur === 'tavaf' ? this.f : this.q, e = this.tur === 'tavaf' ? 0.6 : 0.4, a = this.nokta(p), b = this.nokta(p + e), c = this.nokta(p - e), o = this.yer || {}; this.birim = Math.max(0.02, Math.hypot(b[0] - c[0], b[1] - c[1]) / (2 * e)); o.x = a[0]; o.z = a[1]; o.yon = (Math.atan2(b[0] - c[0], -(b[1] - c[1])) * 180 / Math.PI + 360) % 360; o.kat = this.kat || 0; o.v = this.v; o.s = this.tur === 'say' ? -a[1] : 0; o.ilerle = p; o.ucta = this.tur === 'say' && (o.s < 6 || o.s > Izci.L - 6); return o;
  }
}
{ // Safâ–Merve doğrultusu (doğu, kuzey) ve uzunluğu
  const C = Math.cos(21.4217996 * Math.PI / 180) * 111320, m = [(39.8271276 - 39.8274307) * C, (21.4251754 - 21.4217996) * 110574], l = Math.hypot(m[0], m[1]); Izci.L = l; Izci.M = [m[0] / l, m[1] / l];
}
if (typeof module === 'object' && module && module.exports) module.exports = { Izci, Suzgec };
