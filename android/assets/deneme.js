'use strict';
// =============================================================
// DENEME - Mekke'de yürüyormuş gibi yapay konum üretir. Sanal saatle çalışır: her sanal saniyede bir konum.
// Eksenler: x doğu, z güney (metre, ortası Kâbe).
// =============================================================
class Deneme {
  static BX = 111320 * Math.cos(21.42251713 * Math.PI / 180);
  static SAFA = [129.4, 79.3]; static MERVE = [97.9, -293.9];
  constructor(tur, kotu = false, t0 = Date.now(), rasgele = Math.random) { this.yol = Deneme[tur](); this.kotu = kotu; this.t = t0; this.hiz = 1; this.birikim = 0; this.n = [0, 0]; this.dur = false; this.bitti = false; this.r = rasgele; }
  gauss() { return Math.sqrt(-2 * Math.log(1 - this.r())) * Math.cos(6.2832 * this.r()); }
  // geçen gerçek süre kadar ilerler; ver(zaman, enlem, boylam, ±metre)
  ilerle(ms, ver) {
    if (this.dur || this.bitti) return; this.birikim += ms * this.hiz;
    while (this.birikim >= 1000) {
      this.birikim -= 1000; const y = this.yol.next(); if (y.done) { this.bitti = true; return; } this.t += 1000; this.yer = y.value;
      const s = this.kotu ? 5.5 : 1.6, a = 0.93, b = Math.sqrt(1 - a * a) * s; this.n[0] = this.n[0] * a + b * this.gauss(); this.n[1] = this.n[1] * a + b * this.gauss();      // sapma gerçekte olduğu gibi yavaş yavaş değişir
      ver(this.t, 21.42251713 - (y.value[1] + this.n[1]) / 110574, 39.82618245 + (y.value[0] + this.n[0]) / Deneme.BX, this.kotu ? 12 : 5);
    }
  }

  // ---------- Yollar (saniyede bir nokta) ----------
  static *bekle(p, sn) { for (let i = 0; i < sn; i++) yield p; }
  static *git(a, b, hiz) { const u = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(u / hiz)); for (let i = 1; i <= n; i++) yield [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]; }
  static daire(f, r) { const b = (105.4 - f) * Math.PI / 180; return [r * Math.sin(b), -r * Math.cos(b)]; }
  static *tavaf(son = 12) {
    let f = -15, i = 0; const r = f => 23.4 + 2.2 * Math.sin(f / 170) + 0.7 * Math.sin(f / 43); yield* Deneme.bekle(Deneme.daire(f, r(f)), 5);
    while (f < 2520 + son) { const v = 1.05 + 0.14 * Math.sin(i++ / 19); f += v / r(f) * 57.3; yield Deneme.daire(f, r(f)); }
    if (son < 20) yield* Deneme.bekle(Deneme.daire(f, r(f)), 20);
  }
  static *say(basta = 12) {
    const S = Deneme.SAFA, M = Deneme.MERVE, L = Math.hypot(M[0] - S[0], M[1] - S[1]), e = [(M[0] - S[0]) / L, (M[1] - S[1]) / L], p = (s, y) => [S[0] + e[0] * s - e[1] * y, S[1] + e[1] * s + e[0] * y];
    yield* Deneme.bekle(p(1, 3), basta);
    for (let k = 0; k < 7; k++) {
      let u = 1; const t = k % 2 ? -1 : 1, yer = u => p(t > 0 ? u : L - u, t * Math.min(7.6, u * 0.8)); while (u < L - 1) { const s = t > 0 ? u : L - u; u += s > 79 && s < 136 ? 2.2 : 1.25; yield yer(Math.min(u, L - 1)); }
      yield* Deneme.bekle(yer(L - 1), k === 6 ? 25 : 9);
    }
  }
  static *umre() {
    yield* Deneme.tavaf(51); const n = Deneme.daire(51, 27); yield* Deneme.git(Deneme.daire(51, 23), n, 0.8); yield* Deneme.bekle(n, 45);       // Makâm'ın arkasında namaz
    yield* Deneme.git(n, Deneme.SAFA, 1.35); yield* Deneme.say(80);                                                                        // Safâ'ya geç, Kâbe'ye dönüp dua et
  }
}
if (typeof module === 'object' && module && module.exports) module.exports = Deneme;
