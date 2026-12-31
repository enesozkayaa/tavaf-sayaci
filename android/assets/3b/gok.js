'use strict';
// =============================================================
// GÖKYÜZÜ VE IŞIK - Mekke'nin gerçek saatine göre güneş, ay, gök rengi ve gece projektörleri
// Hava saçılması fizik formülleriyle hesaplanır (Rayleigh + toz + ozon); sonuç hem gökyüzünü çizer hem mermeri ve insanları aydınlatır.
// =============================================================
const Gok = (() => {
  const R = Math.PI / 180, ENLEM = 21.4225, BOYLAM = 39.8262, kis = (x, a, b) => Math.max(a, Math.min(b, x)), yum = (a, b, x) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mod = x => ((x % 360) + 360) % 360, sd = x => Math.sin(x * R), cd = x => Math.cos(x * R);

  // ---------- Güneş ve ay konumu (Mekke'den bakınca) ----------
  function yerel(ra, dec, d) {   // gök koordinatından ufuk koordinatına
    const M = 356.0470 + 0.9856002585 * d, w = 282.9404 + 4.70935e-5 * d, ut = ((d % 1) + 1) % 1 * 360, HA = M + w + 180 + ut + BOYLAM - ra;
    const y = Math.asin(sd(ENLEM) * sd(dec) + cd(ENLEM) * cd(dec) * cd(HA)) / R, az = Math.atan2(sd(HA), cd(HA) * sd(ENLEM) - Math.tan(dec * R) * cd(ENLEM)) / R + 180;
    return { y, az: mod(az) };
  }
  const gun = t => t / 864e5 + 2440587.5 - 2451543.5;
  const yonu = (y, az) => [cd(y) * sd(az), sd(y), -cd(y) * cd(az)];
  function gunes(t) {
    const d = gun(t), w = 282.9404 + 4.70935e-5 * d, e = 0.016709 - 1.151e-9 * d, M = mod(356.0470 + 0.9856002585 * d), E = M + e / R * sd(M) * (1 + e * cd(M)), x = cd(E) - e, y = Math.sqrt(1 - e * e) * sd(E), lon = Math.atan2(y, x) / R + w, ec = 23.4393 - 3.563e-7 * d;
    const xs = cd(lon), ys = sd(lon), ra = Math.atan2(ys * cd(ec), xs) / R, dec = Math.asin(ys * sd(ec)) / R; return { ...yerel(ra, dec, d), lon: mod(lon) };
  }
  function ay(t) {
    const d = gun(t), N = 125.1228 - 0.0529538083 * d, i = 5.1454, w = 318.0634 + 0.1643573223 * d, e = 0.0549, M = mod(115.3654 + 13.0649929509 * d);
    let E = M; for (let k = 0; k < 5; k++) E = E - (E - e / R * sd(E) - M) / (1 - e * cd(E));
    const x = cd(E) - e, y = Math.sqrt(1 - e * e) * sd(E), v = Math.atan2(y, x) / R; let lon = Math.atan2(sd(N) * cd(v + w) + cd(N) * sd(v + w) * cd(i), cd(N) * cd(v + w) - sd(N) * sd(v + w) * cd(i)) / R, lat = Math.asin(sd(v + w) * sd(i)) / R;
    const Ms = mod(356.0470 + 0.9856002585 * d), Ls = Ms + 282.9404 + 4.70935e-5 * d, Lm = N + w + M, D = Lm - Ls, F = Lm - N;
    lon += -1.274 * sd(M - 2 * D) + 0.658 * sd(2 * D) - 0.186 * sd(Ms) - 0.059 * sd(2 * M - 2 * D) - 0.057 * sd(M - 2 * D + Ms) + 0.053 * sd(M + 2 * D) + 0.046 * sd(2 * D - Ms) + 0.041 * sd(M - Ms) - 0.035 * sd(D) - 0.031 * sd(M + Ms);
    lat += -0.173 * sd(F - 2 * D) - 0.055 * sd(M - F - 2 * D) - 0.046 * sd(M + F - 2 * D) + 0.033 * sd(F + 2 * D);
    const ec = 23.4393 - 3.563e-7 * d, X = cd(lat) * cd(lon), Y = cd(lat) * sd(lon), Z = sd(lat), ra = Math.atan2(Y * cd(ec) - Z * sd(ec), X) / R, dec = Math.asin(Y * sd(ec) + Z * cd(ec)) / R;
    const g = gunes(t); return { ...yerel(ra, dec, d), evre: mod(lon - g.lon) };   // evre: 0 yeni ay, 180 dolunay
  }

  // ---------- Hava saçılması ----------
  const RG = 6360, RT = 6460, BR = [5.802e-3, 13.558e-3, 33.1e-3], OZ = [0.65e-3, 1.881e-3, 0.085e-3];
  const TOZ = [1.02, 0.96, 0.84];               // çöl tozu: mavi biraz daha çok soğurulur
  let BM = 7.2e-3, T = null, TB = 0; const NH = 24, NM = 64;
  const yog = h => [Math.exp(-h / 8), Math.exp(-h / 1.2), Math.max(0, 1 - Math.abs(h - 25) / 15)];
  const cikis = (r, mu, Rr) => { const b = r * mu; return -b + Math.sqrt(Math.max(0, b * b - r * r + Rr * Rr)); };
  function tablo() {
    if (TB === BM) return; TB = BM; T = new Float32Array(NH * NM * 3);
    for (let a = 0; a < NH; a++) for (let b = 0; b < NM; b++) {
      const h = 60 * (a / (NH - 1)) ** 2, mu = -0.25 + 1.25 * (b / (NM - 1)), r = RG + h, s = cikis(r, mu, RT), n = 32; let o = [0, 0, 0];
      for (let k = 0; k < n; k++) { const x = (k + 0.5) / n, ds = s / n, t = s * x, hh = Math.sqrt(r * r + t * t + 2 * r * mu * t) - RG; if (hh < 0) { o = [1e3, 1e3, 1e3]; break; } const y = yog(hh); for (let c = 0; c < 3; c++) o[c] += (BR[c] * y[0] + BM * 1.11 * (2 - TOZ[c]) * y[1] + OZ[c] * y[2]) * ds; }
      for (let c = 0; c < 3; c++) T[(a * NM + b) * 3 + c] = Math.exp(-o[c]);
    }
  }
  function gecis(h, mu, o) {
    const a = Math.sqrt(kis(h, 0, 60) / 60) * (NH - 1), b = kis((mu + 0.25) / 1.25, 0, 1) * (NM - 1), i = Math.min(NH - 2, a | 0), j = Math.min(NM - 2, b | 0), u = a - i, v = b - j, p = (i * NM + j) * 3;
    for (let c = 0; c < 3; c++) o[c] = (T[p + c] * (1 - v) + T[p + 3 + c] * v) * (1 - u) + (T[p + NM * 3 + c] * (1 - v) + T[p + NM * 3 + 3 + c] * v) * u;
    return o;
  }
  const E0 = [20, 19.4, 18.6];
  function gokRengi(dy, cosG, gy, o) {   // dy: bakış yönünün düşey bileşeni, cosG: güneşle açının kosinüsü, gy: güneşin düşey bileşeni
    const r0 = RG + 0.3, mu = Math.max(dy, 0.0005), s = cikis(r0, mu, RT), n = 14, g = 0.76, pr = 3 / (16 * Math.PI) * (1 + cosG * cosG), pm = 3 / (8 * Math.PI) * (1 - g * g) * (1 + cosG * cosG) / ((2 + g * g) * Math.pow(1 + g * g - 2 * g * cosG, 1.5));
    const od = [0, 0, 0], Tg = [0, 0, 0]; o[0] = o[1] = o[2] = 0; let t0 = 0;
    for (let k = 1; k <= n; k++) {
      const t1 = s * (k / n) ** 2.4, t = (t0 + t1) / 2, ds = t1 - t0; t0 = t1; const r = Math.sqrt(r0 * r0 + t * t + 2 * r0 * mu * t), h = r - RG, y = yog(h), ms = kis((r0 * gy + t * cosG) / r, -1, 1); gecis(h, ms, Tg);
      const cg = 0.5 + 0.5 * kis(gy * 4 + 0.35, -1, 1);
      for (let c = 0; c < 3; c++) { const sr = BR[c] * y[0], sm = BM * TOZ[c] * y[1], e = (sr + BM * 1.11 * (2 - TOZ[c]) * y[1] + OZ[c] * y[2]) * ds, Tv = Math.exp(-od[c] - e / 2); od[c] += e; o[c] += Tv * ds * E0[c] * (Tg[c] * (sr * pr + sm * pm) + (sr + sm) * 0.062 * cg * (0.35 + 0.65 * Tg[c]) * yum(-0.22, 0.1, gy)); }
    }
    return o;
  }

  // ---------- Küresel harmonik (yumuşak ortam ışığı) ----------
  const SHk = [0.282095, 0.488603, 0.488603, 0.488603, 1.092548, 1.092548, 0.315392, 1.092548, 0.546274], SHa = [1, 2 / 3, 2 / 3, 2 / 3, 0.25, 0.25, 0.25, 0.25, 0.25];
  const shT = (x, y, z) => [1, y, z, x, x * y, y * z, 3 * z * z - 1, x * z, x * x - y * y];
  function shKur(f) {
    const S = new Float64Array(27), nt = 16, np = 32, o = [0, 0, 0];
    for (let i = 0; i < nt; i++) { const y = 1 - (i + 0.5) / nt * 2, q = Math.sqrt(1 - y * y); for (let j = 0; j < np; j++) { const a = (j + 0.5) / np * 2 * Math.PI, x = Math.cos(a) * q, z = Math.sin(a) * q, b = shT(x, y, z), w = 4 * Math.PI / (nt * np); f(x, y, z, o); for (let k = 0; k < 9; k++) for (let c = 0; c < 3; c++) S[k * 3 + c] += o[c] * b[k] * SHk[k] * w; } }
    return Float32Array.from(S, (v, i) => { const k = (i / 3) | 0; return v * SHa[k] * SHk[k]; });      // sonuç: ışınlık / pi (doğrudan renk ile çarpılır)
  }
  const shOku = (S, x, y, z) => { const b = shT(x, y, z), o = [0, 0, 0]; for (let k = 0; k < 9; k++) for (let c = 0; c < 3; c++) o[c] += S[k * 3 + c] * b[k]; return o; };

  const GW = 96, GH = 48, CW = 128, CH = 64;
  // Projektörler: çatıdaki direkler (yön, yükseklik açısı)
  const PROJ = Array.from({ length: 14 }, (_, i) => { const a = (i * 360 / 14 + 7) * R, e = (19 + 9 * ((i * 7) % 3) / 2) * R; return [Math.cos(e) * Math.sin(a), Math.sin(e), -Math.cos(e) * Math.cos(a)]; });

  // t: gerçek zaman (ms). Hesap parça parça yapılabilir (Sahne her karede birkaç satır ilerletir), görüntü takılmaz
  function hesapla(t, sec) { const g = adimla(t, sec); for (; ;) { const a = g.next(); if (a.done) return a.value; } }
  function* adimla(t, sec = {}) {
    BM = sec.toz ?? 7.2e-3; tablo();
    const G = gunes(t), A = ay(t), gd = yonu(G.y, G.az), ad = yonu(A.y, A.az), gece = 1 - yum(-3, 5, G.y), o = [0, 0, 0];
    // güneş ışığı (hava içinden geçince sararır, kızarır)
    const Tg = gecis(0.3, gd[1] + 0.006, [0, 0, 0]), ufuk = yum(-0.6, 0.4, G.y), gR = [0, 1, 2].map(c => E0[c] * Tg[c] * ufuk);
    // gece: şehir ışığı göğü hafif aydınlatır; ay ışığı
    const ayG = yum(-1, 6, A.y) * (0.5 - 0.5 * cd(A.evre)) ** 1.6;
    const gokF = (x, y, z, q) => { gokRengi(Math.max(y, 0), x * gd[0] + y * gd[1] + z * gd[2], gd[1], q); const k = 1 - Math.max(0, y), s = 0.0021 * k * k * k + 0.00042; q[0] += s * 1.0; q[1] += s * 0.92; q[2] += s * 0.95; const am = 0.00016 * ayG; q[0] += am * 0.8; q[1] += am; q[2] += am * 1.4; return q; };
    // gökyüzü dokusu: ufka yakın yerler daha sık örneklenir
    const gok = new Float32Array(GW * GH * 4);
    for (let j = 0; j < GH; j++) { const e = ((j + 0.5) / GH) ** 2 * Math.PI / 2, y = Math.sin(e), q = Math.cos(e); for (let i = 0; i < GW; i++) { const a = (i + 0.5) / GW * 2 * Math.PI; gokF(Math.cos(a) * q, y, Math.sin(a) * q, o); const p = (j * GW + i) * 4; gok[p] = o[0]; gok[p + 1] = o[1]; gok[p + 2] = o[2]; gok[p + 3] = 1; } yield; }
    const gokOku = (x, y, z, q) => { const v = Math.sqrt(Math.asin(kis(y, 0, 1)) / (Math.PI / 2)) * GH - 0.5, u = (Math.atan2(z, x) / (2 * Math.PI) + 1) % 1 * GW - 0.5, j = kis(Math.round(v), 0, GH - 1), i = ((Math.round(u) % GW) + GW) % GW, p = (j * GW + i) * 4; q[0] = gok[p]; q[1] = gok[p + 1]; q[2] = gok[p + 2]; return q; };
    // yalnız gökten gelen ışınlık → zemin ve yapıların parlaklığı
    const S0 = shKur((x, y, z, q) => { if (y > 0) gokOku(x, y, z, q); else q[0] = q[1] = q[2] = 0; });
    yield; const EP = 0.105 * gece, projR = [1.0, 0.965, 0.9].map(k => k * EP);                       // projektör ışınlığı (yatay düzlemde)
    const yukari = shOku(S0, 0, 1, 0), dogru = Math.max(0, gd[1]);
    const zem = [0, 1, 2].map(c => 0.74 * (yukari[c] + (gR[c] * dogru + projR[c]) / Math.PI));    // beyaz mermerden yansıyan
    const isikli = (x, y, z, q) => {       // merkezden bakınca çevre: zemin, yapılar, gök
      if (y < -0.02) { const s = 0.86; q[0] = zem[0] * s; q[1] = zem[1] * s; q[2] = zem[2] * s; return q; }
      const ust = 0.30 + 0.04 * Math.sin(Math.atan2(z, x) * 3), kn = Math.hypot(x, z) || 1;
      if (y < ust) {
        const nx = -x / kn, nz = -z / kn, g = Math.max(0, nx * gd[0] + nz * gd[2]) * (gd[1] > 0.02 ? 1 : 0), s = shOku(S0, nx, 0.05, nz), dolu = y < 0.09 ? 0.45 : 0.72, f = 0.6 + 0.4 * kis((ust - y) / 0.05, 0, 1);
        for (let c = 0; c < 3; c++) q[c] = dolu * f * (s[c] + zem[c] * 0.42 + (gR[c] * g + projR[c] * 0.85) / Math.PI) * [1, 0.97, 0.91][c];
        q[0] += 0.012 * gece * (y < 0.09 ? 1 : 0.2); q[1] += 0.0085 * gece * (y < 0.09 ? 1 : 0.2); q[2] += 0.0045 * gece * (y < 0.09 ? 1 : 0.2);
        return q;
      }
      return gokOku(x, y, z, q);
    };
    const pg = 0.0011, pk = EP / (PROJ.reduce((s, p) => s + p[1], 0) * 2 * Math.PI * pg);     // her projektör küçük ve çok parlak bir leke
    const tam = (x, y, z, q) => { isikli(x, y, z, q); if (gece > 0) for (const p of PROJ) { const d = 1 - (x * p[0] + y * p[1] + z * p[2]); if (d < 0.02) { const k = pk * Math.exp(-d / pg); q[0] += k; q[1] += k * 0.965; q[2] += k * 0.9; } } return q; };
    const cevre = new Float32Array(CW * CH * 4);
    for (let j = 0; j < CH; j++) { const e = (j + 0.5) / CH * Math.PI, y = Math.cos(e), q = Math.sin(e); for (let i = 0; i < CW; i++) { const a = (i + 0.5) / CW * 2 * Math.PI, p = (j * CW + i) * 4; tam(Math.cos(a) * q, y, Math.sin(a) * q, o); cevre[p] = o[0]; cevre[p + 1] = o[1]; cevre[p + 2] = o[2]; cevre[p + 3] = 1; } if (j & 1) yield; }
    yield;
    const sh = shKur((x, y, z, q) => { isikli(x, y, z, q); return q; });
    // projektörlerin yumuşak ışığını ayrıca kat (küçük lekeler kaba örneklemede kaybolmasın)
    if (gece > 0) PROJ.forEach(p => { const b = shT(p[0], p[1], p[2]), w = pk * 2 * Math.PI * pg; for (let k = 0; k < 9; k++) for (let c = 0; c < 3; c++) sh[k * 3 + c] += w * [1, 0.965, 0.9][c] * b[k] * SHk[k] * SHk[k] * SHa[k]; });
    // pozlama: beyaz mermer ne yansın ne kararsın
    const Lz = zem[0] * 0.3 + zem[1] * 0.6 + zem[2] * 0.1, poz = 0.84 / Math.max(Lz, 1e-4) * (0.86 + 0.14 * (1 - gece));
    // beyaz ayarı: fotoğraf makinesi gibi mermeri beyaza yaklaştırır (gün batımında sıcaklığın bir kısmı kalır)
    const bk = 0.78 - 0.30 * yum(12, 1, G.y) * (1 - gece), bey = [0, 1, 2].map(c => Math.pow(zem[1] / zem[c], bk));
    return { t, gunes: G, ay: A, gd, ad, gR, gece, gok, GW, GH, cevre, CW, CH, sh, poz, bey, zem, projR, ayG, ufukR: gokOku(1, 0.02, 0, [0, 0, 0]).slice(), PROJ };
  }
  return { hesapla, adimla, gunes, ay, yonu, shKur, shOku, PROJ, SHk, SHa, shT };
})();
if (typeof module === 'object' && module && module.exports) module.exports = Gok;
