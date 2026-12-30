'use strict';
// =============================================================
// MES'Â - Safâ ile Merve arasındaki koridor (sa'y yeri)
// Eksenler: -z yönü Safâ'dan Merve'ye, x sağ yan, y yukarı; başlangıç noktası Safâ çizgisinin ortası, metre
// Koridor D boyunda gözlere bölünür; her göz iki yarımdır (ikincisi 180° döner), ortada iki yolu ayıran sütun sırası vardır.
// =============================================================
const Mesa = (() => {
  const S = typeof require === 'function' && typeof module === 'object' ? require('./sekil.js') : { Ag, sivriKemer };
  const D = 6.24, SAY = 60, BOY = D * SAY, EN = 19.2, TAV = 7.62, YOL = 7.6, YESIL = [80, 135], UCD = 25;      // YESIL: Safâ'dan uzaklık (yaklaşık yer)
  const MAL = {
    mermer: { r: [0.74, 0.725, 0.69], p: 0.26 }, levha: { k: 1, r: [0.73, 0.715, 0.68], p: 0.28, o: 0.5 }, gri: { r: [0.56, 0.55, 0.53], p: 0.20 }, oyma: { k: 2, r: [0.75, 0.735, 0.70], p: 0.5, o: 1 / 1.3 },
    kahve: { k: 11, r: [0.135, 0.062, 0.045], p: 0.12, o: 0.8 }, siyah: { r: [0.03, 0.03, 0.032], p: 0.14 }, altin: { r: [1.0, 0.70, 0.30], p: 0.28, m: 1 }, altinK: { k: 8, r: [1.0, 0.71, 0.32], p: 0.32, m: 1, o: 1 / 0.6 },
    tavan: { r: [0.80, 0.775, 0.72], p: 0.62 }, sus: { k: 5, r: [0.80, 0.775, 0.72], p: 0.6, o: 1 }, lamba: { r: [0.9, 0.9, 0.9], p: 0.4, e: 1 }, sicak: { r: [0.95, 0.9, 0.8], p: 0.4, e: 2 }, cam: { r: [0.30, 0.33, 0.35], p: 0.1, e: 6 },
    kasa: { r: [0.05, 0.055, 0.05], p: 0.35 }, led: { r: [0.05, 0.5, 0.2], p: 0.3, e: 8 }, ledS: { r: [0.05, 0.35, 0.15], p: 0.3, e: 9 }, kaya: { k: 6, r: [0.27, 0.185, 0.125], p: 0.82, o: 1 / 5 }, celik: { r: [0.75, 0.75, 0.74], p: 0.22, m: 1 }, yazi: { k: 13, r: [0.02, 0.17, 0.09], p: 0.35 }, zemin: { r: [0.75, 0.745, 0.73], p: 0.2 }, kubbe: { k: 5, r: [0.78, 0.74, 0.66], p: 0.6, o: 1 }, vitray: { r: [0.3, 0.3, 0.3], p: 0.2, e: 5 }
  };
  // ---------- Sütun: koyu kaide, mermer gövde, altın bilezikli oymalı başlık ----------
  function sutun(g, x, z, uz) {
    g.don(x, 0, z, 0, 1, () => {
      if (uz) { g.mal = MAL.kahve; g.kutu(-0.56, 0, -0.56, 0.56, 1.25, 0.56, '+x-x+z-z+y'); g.mal = MAL.gri; g.torna([[0.40, 1.25], [0.36, 5.3], [0.62, 6.3]], 8); g.mal = MAL.mermer; g.kutu(-0.66, 6.3, -0.66, 0.66, 6.74, 0.66, '+x-x+z-z'); return; }
      g.mal = MAL.siyah; g.kutu(-0.64, 0, -0.64, 0.64, 0.12, 0.64, '+x-x+z-z+y'); g.mal = MAL.kahve; g.pahli(-0.56, 0.12, -0.56, 0.56, 1.22, 0.56, 0.03); g.mal = MAL.mermer; g.pahli(-0.60, 1.22, -0.60, 0.60, 1.32, 0.60, 0.025);
      g.mal = MAL.altin; g.torna([[0.47, 1.32], [0.49, 1.36], [0.47, 1.41], [0.42, 1.43]], 20); g.mal = MAL.gri; g.torna([[0.42, 1.43], [0.40, 1.55], [0.385, 3.2], [0.365, 5.02]], 20); g.mal = MAL.altin; g.torna([[0.365, 5.02], [0.415, 5.05], [0.415, 5.13], [0.375, 5.16]], 20);
      g.mal = MAL.oyma; g.torna([[0.375, 5.16], [0.38, 5.42], [0.43, 5.70], [0.52, 5.96], [0.64, 6.16]], 20, { uo: 1 }); g.mal = MAL.altin; g.torna([[0.64, 6.16], [0.665, 6.19], [0.665, 6.24], [0.64, 6.27]], 20);
      g.mal = MAL.mermer; g.pahli(-0.70, 6.26, -0.70, 0.70, 6.46, 0.70, 0.03); g.mal = MAL.oyma; g.kutu(-0.60, 6.46, -0.60, 0.60, 6.74, 0.60, '+x-x+z-z');
    });
  }
  // ---------- Yan duvar gözü: koyu kaide, oymalı kemer içinde pencere (0..D boyunca, yüzü +z) ----------
  function duvar(g, uz) {
    const w = D; if (uz) { g.mal = MAL.kahve; g.levha([0, 0, 0], [w, 0, 0], [0, 1.5, 0]); g.mal = MAL.levha; g.levha([0, 1.5, 0], [w, 0, 0], [0, TAV - 1.5, 0], 1, 2); g.mal = MAL.cam; g.levha([w / 2 - 1.25, 2.35, 0.02], [2.5, 0, 0], [0, 3.3, 0]); return; }
    g.mal = MAL.kahve; g.levha([0, 0, 0.05], [w, 0, 0], [0, 1.5, 0], 6, 2); g.mal = MAL.siyah; g.kutu(0, 0, 0, w, 0.14, 0.09, '+z+y'); g.mal = MAL.altin; g.kutu(0, 1.5, 0, w, 1.555, 0.085, '+z+y-y');
    const xl = w / 2 - 1.75, xr = w / 2 + 1.75, f = S.sivriKemer(xl, xr, 4.45, 1.75); g.mal = MAL.levha; g.kemer({ w, h: TAV, d: 0.55, xl, xr, f, ns: 18, yb: 1.55, yatay: 2, ust: 2, arka: false, mi: MAL.mermer });
    { const n = 18, X = i => xl + (xr - xl) * (0.5 - 0.5 * Math.cos(Math.PI * i / n)), P = [[xl, 1.56]]; for (let i = 0; i <= n; i++) P.push([X(i), f(X(i))]); P.push([xr, 1.56]); g.mal = MAL.altinK; const q = (k, e, z) => { const a = P[Math.max(0, k - 1)], b = P[Math.min(P.length - 1, k + 1)]; let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; return [P[k][0] + nx / l * e, P[k][1] + ny / l * e, z]; }; for (let k = 0; k + 1 < P.length; k++) { g.yuz([q(k, 0, 0.03), q(k + 1, 0, 0.03), q(k + 1, 0.16, 0.03), q(k, 0.16, 0.03)]); g.yuz([q(k, 0.16, 0.03), q(k + 1, 0.16, 0.03), q(k + 1, 0.16, 0), q(k, 0.16, 0)]); } }
    // kafes ve ışıklı cam
    g.mal = MAL.cam; g.levha([xl, 1.55, -0.5], [xr - xl, 0, 0], [0, 4.7, 0], 1, 1); g.mal = MAL.mermer; for (const x of [xl + 0.03, w / 2 - 0.62, w / 2 + 0.56, xr - 0.09]) g.kutu(x, 1.55, -0.5, x + 0.06, 5.9, -0.40, '+z+x-x'); for (const y of [1.55, 3.0, 4.45]) g.kutu(xl, y, -0.5, xr, y + 0.07, -0.40, '+z+y-y');
  }
  // ---------- Tavan gözü: kademeli kaset, altın çıta, ortada süs, köşelerde gömme lamba ----------
  function kaset(g, x0, x1, z0, z1, uz, avize) {
    const y0 = TAV, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, h = (e, y) => [[x0 + e, y, z1 - e], [x0 + e, y, z0 + e], [x1 - e, y, z0 + e], [x1 - e, y, z1 - e]];
    if (uz) { g.mal = MAL.tavan; g.levha([x0, y0 + 0.2, z0], [x1 - x0, 0, 0], [0, 0, z1 - z0], 1, 2); g.mal = MAL.lamba; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.levha([cx + a * (x1 - x0) * 0.30 - 0.2, y0 + 0.17, cz + b * (z1 - z0) * 0.32 - 0.2], [0.4, 0, 0], [0, 0, 0.4]); return; }
    const kat = (a, b) => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.yuz([a[i], a[j], b[j], b[i]]); } }; g.mal = MAL.tavan; kat(h(0, y0), h(0, y0 + 0.16)); kat(h(0, y0 + 0.16), h(0.22, y0 + 0.16)); g.mal = MAL.altin; kat(h(0.22, y0 + 0.16), h(0.26, y0 + 0.20)); g.mal = MAL.tavan; kat(h(0.26, y0 + 0.20), h(0.40, y0 + 0.36));
    const a = x1 - x0 - 0.8, b = z1 - z0 - 0.8, nb = Math.max(1, Math.round(b / a)); g.mal = { ...MAL.sus, o: 1 }; { const b0 = g.P.length / 3, nu = 4, nv = 6; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) g.nok(x0 + 0.4 + a * i / nu, y0 + 0.36, z0 + 0.4 + b * j / nv, 0, -1, 0, i / nu, j / nv * nb); for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b0 + j * (nu + 1) + i; g.dort(q, q + 1, q + nu + 2, q + nu + 1); } }
    for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lx = cx + i * (x1 - x0) * 0.33, lz = cz + j * (z1 - z0) * 0.36; g.don(lx, 0, lz, 0, 1, () => { g.mal = MAL.altin; g.torna([[0.13, y0 + 0.345], [0.17, y0 + 0.335], [0.18, y0 + 0.36]].reverse(), 12); g.mal = MAL.lamba; const K = []; for (let q = 0; q < 12; q++) { const t = -q / 12 * 2 * Math.PI; K.push([Math.cos(t) * 0.135, y0 + 0.345, Math.sin(t) * 0.135]); } g.cokgen(K.reverse(), [0, -1, 0]); }); }
    if (avize) g.don(cx, 0, cz, 0, 1, () => { g.mal = MAL.altin; g.boru([0, y0 + 0.36, 0], [0, 6.72, 0], 0.016, 6); g.torna([[0.02, 6.74], [0.10, 6.70], [0.30, 6.62], [0.33, 6.58], [0.33, 6.52]].reverse(), 16); g.mal = MAL.sicak; g.torna([[0.02, 6.20], [0.13, 6.235], [0.24, 6.33], [0.315, 6.52]], 16); g.mal = MAL.altin; g.torna([[0.0, 6.13], [0.035, 6.16], [0.02, 6.20]], 8); });
  }
  const SIRA = [[0.45, 4.05], [4.55, 8.35], [8.85, 12.65], [13.15, 16.45], [16.95, EN]];
  // ---------- Yarım göz (x: 0 orta .. EN dış duvar, z: 0..D) ----------
  function goz(uz, zemin) {
    const g = new S.Ag(), D2 = D; sutun(g, 16.7, 0, uz);
    // kirişler
    g.mal = MAL.tavan; if (uz) { g.kutu(0, 6.74, -0.36, EN, TAV + 0.2, 0.36, '-y+z-z'); for (const x of [4.3, 8.6, 12.9, 16.7]) g.kutu(x - 0.25, 7.05, 0.36, x + 0.25, TAV + 0.2, D2 - 0.36, '-y+x-x'); }
    else {
      g.kutu(0, 6.74, -0.40, EN, TAV + 0.16, 0.40, '-y+z-z', 0.35); g.mal = MAL.altin; for (const s of [1, -1]) g.kutu(0, 6.80, s > 0 ? 0.40 : -0.418, EN, 6.845, s > 0 ? 0.418 : -0.40, s > 0 ? '+z+y-y' : '-z+y-y'); g.mal = MAL.altinK; g.levha([0.8, 6.735, -0.2], [15, 0, 0], [0, 0, 0.4], 6, 1);
      for (const x of [4.3, 8.6, 12.9, 16.7]) { g.mal = MAL.tavan; g.kutu(x - 0.25, 7.05, 0.40, x + 0.25, TAV + 0.16, D2 - 0.40, '-y+x-x', 0.35); g.mal = MAL.altin; g.kutu(x - 0.262, 7.10, 0.40, x - 0.25, 7.135, D2 - 0.40, '-x+y-y'); g.kutu(x + 0.25, 7.10, 0.40, x + 0.262, 7.135, D2 - 0.40, '+x+y-y'); }
    }
    SIRA.forEach(([a, b], i) => kaset(g, a, b, 0.40, D2 - 0.40, uz, i === 1 || i === 3)); g.mal = MAL.tavan; g.levha([0, TAV, 0.4], [0.45, 0, 0], [0, 0, D2 - 0.8]);
    g.don(EN, 0, 0, -Math.PI / 2, 1, () => duvar(g, uz)); const n = g.P.length / 3, t = g.I.length;
    if (zemin) { g.mal = MAL.zemin; g.levha([0, 0, D2], [EN, 0, 0], [0, 0, -D2], 48, 16); } const o = g.bitir(); o.gercek = [n, t]; return o;
  }
  // ---------- İki yolu ayıran orta sıra (sütun, alçak mermer korkuluk, pirinç küpeşte) ----------
  function orta() {
    const g = new S.Ag(); sutun(g, 0, 0, false); g.mal = MAL.kahve; g.kutu(-0.16, 0.10, 0.56, 0.16, 0.62, D - 0.56, '+x-x+y', 0.5); g.mal = MAL.siyah; g.kutu(-0.20, 0, 0.56, 0.20, 0.10, D - 0.56, '+x-x+y'); g.mal = MAL.mermer; g.kutu(-0.20, 0.62, 0.56, 0.20, 0.69, D - 0.56, '+x-x+y-y'); g.mal = MAL.altin; g.boru([0, 0.98, 0.56], [0, 0.98, D - 0.56], 0.028, 10); for (let i = 0; i < 5; i++) { const z = 0.9 + i * (D - 1.8) / 4; g.boru([0, 0.69, z], [0, 0.98, z], 0.016, 6); }
    return g.bitir();
  }
  // ---------- Yeşil ışık: altın çubuklarla asılı koyu kasalar içinde uzayan yeşil şeritler ----------
  function yesil() {
    const g = new S.Ag(); for (const x of [2.5, 5.05, 7.6, 10.15, 12.7]) { g.mal = MAL.kasa; g.kutu(x - 0.15, 5.98, 0, x + 0.15, 6.14, D, '+x-x+y'); g.kutu(x - 0.15, 5.98, 0, x - 0.085, 5.981, D, '-y'); g.kutu(x + 0.085, 5.98, 0, x + 0.15, 5.981, D, '-y'); g.mal = MAL.led; g.levha([x - 0.085, 5.984, 0], [0.17, 0, 0], [0, 0, D], 1, 2); g.mal = MAL.ledS; g.kutu(x - 0.154, 6.0, 0, x + 0.154, 6.028, D, '+x-x'); g.mal = MAL.altin; for (const z of [0.9, D - 0.9]) g.boru([x, 6.14, z], [x, TAV + 0.2, z], 0.012, 6); }
    // sütunlardaki yeşil çizgiler
    for (const x of [16.7]) { g.mal = MAL.led; g.kutu(x - 0.58, 1.5, -0.05, x - 0.43, 4.9, 0.05, '-x+z-z'); } return g.bitir();
  }
  // ---------- Uçlar: kubbe altı, tepenin kayası, vitraylı duvar. z = 0 çizgisi, dışarı +z ----------
  function uc(merve, zemin) {
    const g = new S.Ag(), Z = UCD, kz = 12.2, R = 9.0; for (const [s, a] of [[1, -Math.PI / 2], [-1, Math.PI / 2]]) for (let i = 0; i < 4; i++) g.don(s * EN, 0, s > 0 ? i * D : (i + 1) * D, a, 1, () => duvar(g, false)); for (const x of [-10.6, 10.6]) for (const z of [1.2, 23.2]) sutun(g, x, z, false); for (const x of [-16.7, 0, 16.7]) if (x) sutun(g, x, 0, false);
    // karşı duvar: üç büyük vitraylı kemer
    g.don(EN, 0, Z, Math.PI, 1, () => { const w = EN * 2 / 3; for (let i = 0; i < 3; i++) g.don(i * w, 0, 0, 0, 1, () => { const xl = 1.6, xr = w - 1.6, f = S.sivriKemer(xl, xr, 3.4, 3.4); g.mal = MAL.levha; g.kemer({ w, h: TAV + 0.2, d: 0.7, xl, xr, f, ns: 26, yb: 0, yatay: 3, ust: 2, arka: false, mi: MAL.mermer }); g.mal = MAL.kahve; g.kutu(0, 0, 0, xl, 1.5, 0.06, '+z+y+x'); g.kutu(xr, 0, 0, w, 1.5, 0.06, '+z+y-x'); g.kutu(xl, 0, -0.5, xr, 1.2, -0.3, '+z+y'); g.mal = MAL.vitray; const b0 = g.P.length / 3; g.levha([xl, 1.2, -0.45], [xr - xl, 0, 0], [0, 5.7, 0], 1, 1); for (let q = b0; q < g.P.length / 3; q++) { g.U[q * 2] = (q - b0) % 2 * 5; g.U[q * 2 + 1] = q - b0 > 1 ? 3 : 0; } g.mal = MAL.altinK; const n = 26, X = k => xl + (xr - xl) * (0.5 - 0.5 * Math.cos(Math.PI * k / n)); for (let k = 0; k < n; k++) { const a = [X(k), f(X(k))], b = [X(k + 1), f(X(k + 1))], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy), nx = -dy / l * 0.24, ny = dx / l * 0.24; g.yuz([[a[0], a[1], 0.04], [b[0], b[1], 0.04], [b[0] + nx, b[1] + ny, 0.04], [a[0] + nx, a[1] + ny, 0.04]]); } }); });
    // yuvarlak açıklıklı tavan
    { g.mal = MAL.tavan; const n = 64, y = TAV + 0.05, kare = t => { const c = Math.cos(t), s = Math.sin(t), k = Math.min(EN / Math.max(1e-6, Math.abs(c)), (s > 0 ? Z - kz : kz) / Math.max(1e-6, Math.abs(s))); return [c * k, y, kz + s * k]; }, da = (t, r, yy) => [Math.cos(t) * r, yy, kz + Math.sin(t) * r]; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI, b = (i + 1) / n * 2 * Math.PI, p0 = da(a, R + 0.5, y), p1 = da(b, R + 0.5, y), k0 = kare(a), k1 = kare(b), m0 = [(p0[0] + k0[0]) / 2, y, (p0[2] + k0[2]) / 2], m1 = [(p1[0] + k1[0]) / 2, y, (p1[2] + k1[2]) / 2]; g.yuz([p0, m0, m1, p1]); g.yuz([m0, k0, k1, m1]); } g.mal = MAL.altinK; g.don(0, 0, kz, 0, 1, () => { g.torna([[R + 0.5, y - 0.01], [R + 0.42, y - 0.10], [R + 0.08, y - 0.10], [R, y]].reverse(), 64); });
      // kasnak ve kubbe (içten görünür)
      g.don(0, 0, kz, 0, 1, () => { g.mal = MAL.levha; g.torna([[R, 12.4], [R, 10.6], [R, y]], 48, { uo: 1 }); g.mal = MAL.altin; g.torna([[R - 0.12, 12.62], [R - 0.16, 12.5], [R, 12.4]], 48); g.mal = MAL.cam; for (let i = 0; i < 16; i++) { const t = (i + 0.5) / 16 * 2 * Math.PI, w = 0.62; const p = (dt, yy) => [Math.sin(t + dt) * (R - 0.05), yy, Math.cos(t + dt) * (R - 0.05)]; g.yuz([p(w / R, 8.6), p(-w / R, 8.6), p(-w / R, 11.2), p(w / R, 11.2)]); } const P = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI / 2; P.push([(R - 0.12) * Math.cos(t), 12.62 + 8.6 * Math.sin(t)]); } g.mal = { ...MAL.kubbe, o: 1 / 2.4 }; g.torna(P.reverse(), 48, { yum: 60 }); g.mal = MAL.sicak; g.torna([[R - 0.5, 12.40], [R - 0.62, 12.36], [R - 0.62, 12.30], [R - 0.5, 12.28]].reverse(), 48); });
      // büyük avize
      g.don(0, 0, kz, 0, 1, () => { g.mal = MAL.altin; g.boru([0, 21.1, 0], [0, 10.4, 0], 0.03, 8); for (const [r, yy] of [[2.3, 9.1], [1.5, 9.9], [0.8, 10.6]]) { g.mal = MAL.altin; g.torna([[r - 0.06, yy], [r, yy - 0.07], [r + 0.06, yy], [r, yy + 0.07], [r - 0.06, yy]], 40); const n = Math.round(r * 9); g.mal = MAL.sicak; for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI; g.don(Math.sin(t) * r, yy + 0.06, Math.cos(t) * r, 0, 1, () => g.torna([[0.035, 0], [0.065, 0.07], [0.05, 0.16], [0, 0.24]], 7)); } g.mal = MAL.altin; for (let i = 0; i < 6; i++) { const t = i / 6 * 2 * Math.PI; g.boru([Math.sin(t) * r, yy, Math.cos(t) * r], [0, yy + 1.1, 0], 0.008, 4); } } }); }
    // tepeden kalan doğal kaya, önünde pirinç korkuluk
    { let q = merve ? 77 : 31; const r = () => { q = (q * 16807) % 2147483647; return q / 2147483647; }, T = Array.from({ length: 400 }, r), nz = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = x - X, b = y - Y, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), f = (i, j) => T[((i % 20) + 20) % 20 * 20 + ((j % 20) + 20) % 20]; return f(X, Y) * (1 - u) * (1 - v) + f(X + 1, Y) * u * (1 - v) + f(X, Y + 1) * (1 - u) * v + f(X + 1, Y + 1) * u * v; }; const nu = 60, nv = 30, W = merve ? 6.4 : 9.6, cx = merve ? 5.2 : 0, z0 = 13.4, z1 = 23.4, yk = merve ? 2.0 : 3.0, b0 = g.P.length / 3, H = [], X = [];
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu * 2 - 1, v = j / nv, x = cx + u * W, z = z0 + v * (z1 - z0); let k = Math.max(0, 1 - Math.pow(Math.abs(u), 3.2)) * Math.min(1, v * 3.2 + 0.0) * Math.min(1, (1 - v) * 6); k = Math.pow(k, 0.55); let h = k * yk * (0.45 + 0.75 * nz(x * 0.42 + 3, z * 0.42)) + k * (nz(x * 1.3, z * 1.3) - 0.5) * 0.95 + k * (Math.abs(nz(x * 2.9, z * 2.4) - 0.5)) * 0.65 + k * (nz(x * 6, z * 6) - 0.5) * 0.16; h = Math.floor(h * 3.2) / 3.2 * 0.45 + h * 0.55; H.push(Math.max(-0.02, h)); X.push([x + k * (nz(x * 2 + 9, z * 2) - 0.5) * 0.35, z + k * (nz(x * 2, z * 2 + 9) - 0.5) * 0.35]); }
      g.mal = MAL.kaya; for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, p = k => [X[k][0], H[k], X[k][1]], A = p(a), B = p(a + 1), C = p(a + nu + 2), E = p(a + nu + 1); if (Math.max(A[1], B[1], C[1], E[1]) < 0.03) continue; const uv = k => [k[0] + k[1] * 0.4, k[2] + k[1]]; g.yuz([A, E, C], [uv(A), uv(E), uv(C)]); g.yuz([A, C, B], [uv(A), uv(C), uv(B)]); }
      g.mal = MAL.siyah; g.kutu(-EN, 0, 12.6, EN, 0.22, 12.85, '+z-z+y'); g.mal = MAL.celik; for (const y of [0.55, 0.88, 1.18]) g.boru([-EN, y, 12.72], [EN, y, 12.72], y > 1 ? 0.034 : 0.016, 8); for (let x = -18; x <= 18; x += 1.8) g.boru([x, 0.22, 12.72], [x, 1.18, 12.72], 0.022, 6); }
    // tabela
    g.mal = MAL.kasa; g.kutu(-3.1, 5.1, -0.10, 3.1, 6.1, 0.10, '+x-x+y-y'); for (const s of [1, -1]) { g.mal = MAL.yazi; const b0 = g.P.length / 3; g.levha(s > 0 ? [-3.1, 5.1, 0.10] : [3.1, 5.1, -0.10], [s * 6.2, 0, 0], [0, 1.0, 0]); const v = merve ? 1 : 0; [[0, v], [1, v], [0, v + 1], [1, v + 1]].forEach(([a, b], i) => { g.U[(b0 + i) * 2] = a; g.U[(b0 + i) * 2 + 1] = b / 4; }); } g.mal = MAL.altin; for (const x of [-2.6, 2.6]) g.boru([x, 6.1, 0], [x, TAV, 0], 0.02, 6);
    const n = g.P.length / 3, t = g.I.length; if (zemin) { g.mal = MAL.zemin; g.levha([-EN, 0, Z], [EN * 2, 0, 0], [0, 0, -Z], 24, 16); } const o = g.bitir(); o.gercek = [n, t]; return o;
  }
  // asılı ayet levhası (iki yola enine)
  function levha() { const g = new S.Ag(); for (const cx of [YOL + 0.9, -YOL - 0.9]) for (const s of [1, -1]) { g.mal = MAL.yazi; const b0 = g.P.length / 3; g.levha(s > 0 ? [cx - 3.4, 5.35, 0.05] : [cx + 3.4, 5.35, -0.05], [s * 6.8, 0, 0], [0, 1.1, 0]); [[0, 2], [1, 2], [0, 3], [1, 3]].forEach(([a, b], i) => { g.U[(b0 + i) * 2] = a; g.U[(b0 + i) * 2 + 1] = b / 4; }); g.mal = MAL.altin; g.kutu(cx - 3.44, 5.31, -0.05, cx + 3.44, 5.35, 0.05, '+z-z-y+y'); g.kutu(cx - 3.44, 6.45, -0.05, cx + 3.44, 6.49, 0.05, '+z-z-y+y'); for (const x of [-2.9, 2.9]) g.boru([cx + x, 6.49, 0], [cx + x, 6.8, 0], 0.014, 6); } return g.bitir(); }

  // Yerleşim: örnek başına 8 sayı [x, y, z, ölçek, cos, sin, yükseklik ölçeği, tohum]
  function yerlesim() {
    const A = [], O = [], Y = [], L = []; for (let i = 0; i < SAY; i++) { const z = -(i + 1) * D; A.push(0, 0, z, 1, 1, 0, 1, i); A.push(0, 0, z + D, 1, -1, 0, 1, i + 0.5); O.push(0, 0, z, 1, 1, 0, 1, i); const s = (i + 0.5) * D; if (s > YESIL[0] && s < YESIL[1]) { Y.push(0, 0, z, 1, 1, 0, 1, i); Y.push(0, 0, z + D, 1, -1, 0, 1, i); } if (i % 15 === 7) L.push(0, 0, z, 1, 1, 0, 1, i); }
    O.push(0, 0, -BOY - D + 0.0, 1, 1, 0, 1, 99); return { goz: new Float32Array(A), orta: new Float32Array(O), yesil: new Float32Array(Y), levha: new Float32Array(L), safa: new Float32Array([0, 0, 0, 1, 1, 0, 1, 0]), merve: new Float32Array([0, 0, -BOY, 1, -1, 0, 1, 0]) };
  }
  // ---------- Işık pişirme (yalnız araçta çalışır) ----------
  function pisirme({ pisir, merkez, parca }) {
    const PI = Math.PI, gn = goz(false, true), gu = goz(true, true), or = orta(), L0 = merkez(gn, 1).map(p => [p[0], p[1] - 0.06, p[2], 7]).concat(merkez(gn, 2).flatMap(p => [[p[0], 7.12, p[2], 2.2], [p[0], p[1], p[2], 4]])), kopya = []; for (const k of [-2, -1, 0, 1, 2]) { if (k) kopya.push([0, 0, k * D, 0]); kopya.push([0, 0, (k + 1) * D, PI]); }
    const kes = (o, g) => { const n = g.gercek[0]; return o.slice(0, n * 2); }, ayar = { ic: true, zemin: () => 0, acik: () => 0, lambaUst: 4 };
    const pn = pisir('göz', gn, { ...ayar, kopya, lamba: L0, ek: [[or, 0, 0, 0, 0], [or, 0, 0, D, 0], [or, 0, 0, -D, 0]] }); parca.goz = kes(pn, gn); parca.zemin = pn.slice(gn.gercek[0] * 2);
    const pu = pisir('göz uzak', gu, { ...ayar, kopya, lamba: L0 }); parca.gozU = kes(pu, gu);
    const lo = []; for (const k of [-2, -1, 0, 1, 2]) for (const l of L0) { lo.push([l[0], l[1], l[2] + k * D, l[3]], [-l[0], l[1], (k + 1) * D - l[2], l[3]]); } const ekG = []; for (const k of [-1, 0]) ekG.push([gn, 0, 0, k * D, 0], [gn, 0, 0, (k + 1) * D, PI]); parca.orta = pisir('orta', or, { ...ayar, lamba: lo, ek: ekG });
    for (const [ad, m] of [['safa', false], ['merve', true]]) { const u = uc(m, true), lu = merkez(u, 2).filter((_, i) => i % 2 === 0).map(p => [p[0], p[1], p[2], 3.2]); for (const x of [-13, 13]) for (const z of [4, 9, 15, 20]) lu.push([x, 7.4, z, 30]); for (const l of L0) lu.push([l[0], l[1], l[2] - D, l[3]], [-l[0], l[1], -l[2], l[3]]); const q = pisir(ad, u, { ...ayar, lamba: lu }); parca[ad] = kes(q, u); parca[ad + 'Z'] = q.slice(u.gercek[0] * 2); }
  }
  return { MAL, D, SAY, BOY, EN, TAV, YOL, YESIL, UCD, goz, orta, yesil, uc, levha, yerlesim, pisirme };
})();
if (typeof module === 'object' && module && module.exports) module.exports = Mesa;
