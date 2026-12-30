'use strict';
// =============================================================
// İHRAMLI İNSANLARI ÜRETİR → android/assets/3b/insan.bin
//   node araclar/insan-pisir.js              : hepsi (işler ayrı işlemlerde aynı anda koşar)
//   node araclar/insan-pisir.js is e1y       : tek benzetim (iç kullanım)
//   node araclar/insan-pisir.js tip e1       : tek tipin birleştirilmesi (iç kullanım)
// Beden ölçüleri ve yürüyüş, yan klasörlerdeki oyunlarımızdan okunur (SahteHaydut, AlinYazisi, ZarenaSavaslari).
// İhram kumaşı fizikle hesaplanır: yer çekimi, esnemeyen iplikler, katlanma direnci, bedene çarpma, sürtünme.
// Çıktı: her tip için köşelerin kare kare yerleri (ekran kartında okunur), dört ayrıntı düzeyi.
// =============================================================
const fs = require('fs'), path = require('path'), v8 = require('v8'), os = require('os'), { spawn } = require('child_process');
const KOK = path.join(__dirname, '..'), MASA = path.join(KOK, '..'), ARA = path.join(KOK, 'build', 'insan'), SH = path.join(MASA, 'SahteHaydut', 'araclar', 'insan');
const B = require(path.join(SH, 'beden.js')), J0 = B.J;
const { sin, cos, sqrt, abs, min, max, PI, hypot, floor, round, atan2 } = Math;
let tohum = 7; const rnd = () => { tohum = (tohum * 16807) % 2147483647; return tohum / 2147483647; };
const kis = (x, a, b) => (x < a ? a : x > b ? b : x), yum = (a, b, x) => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, kar = (a, b, t) => a + (b - a) * t;
const top = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], cik = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], nok = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], car = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], bir = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, ay = p => [-p[0], p[1], p[2]];
const NB = 23, KARE = 48, CIK = 24;      // kemik, bir çevrimdeki ara duruş, dışa yazılan kare

// ================= Yürüyüş (SahteHaydut hareket motorundan yakalanır) =================
let H = null, IV = null;
function motor() {
  if (H) return H; const oku = a => fs.readFileSync(path.join(MASA, 'SahteHaydut', a), 'utf8'), eski = Math.random; Math.random = rnd;
  global.Kasaba = { ANIMLER: 'calis, ara, cevir, uzan, yirt, kes, dov, dok, cok, otur, kumar, tras, dans, besle, ye, yas, ver, dua, bicak, goster, eller, supur'.split(', '), it: (x, z) => ({ x, z }), KAT_Y: 3.6, zeminY: () => 0, icBina: () => null };
  IV = new Function(oku('insan-veri.js') + ';return InsanVeri;')(); const t0 = IV.tip[0], A = [J0.kalca, J0.bel, J0.gogus, J0.boyun, J0.bas, J0.kopru, J0.omuz, J0.dirsek, J0.elBilek, ay(J0.kopru), ay(J0.omuz), ay(J0.dirsek), ay(J0.elBilek), J0.uyluk, J0.diz, J0.bilek, J0.parmak, ay(J0.uyluk), ay(J0.diz), ay(J0.bilek), ay(J0.parmak), J0.dirsek, ay(J0.dirsek)];
  IV.tip[0] = { ...t0, boy: 1, s: 1, J: t0.J.map((p, i) => (i < NB ? A[i] : p)), hal: null }; global.Model = { veri: IV, KN: Object.fromEntries(IV.kemik.map((k, i) => [k, i])) };
  H = new Function(oku('hareket.js') + ';return Hareket;')(); motor.J = A; motor.geri = () => { Math.random = eski; }; return H;
}
const ATA = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 15, 0, 17, 18, 19, 6, 10];
function devrik(R) { const o = new Float64Array(R.length); for (let b = 0; b < R.length; b += 9) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[b + i * 3 + j] = R[b + j * 3 + i]; return o; }
let cevir = null;      // R satır mı sütun mu dizili? eklem uzunluklarından anlaşılır
function duzelt(R, P) {
  const J = motor.J; if (cevir === null) { const h = D => { let s = 0; for (let b = 1; b < NB; b++) { const a = ATA[b], d = cik(J[b], J[a]); for (let e = 0; e < 3; e++) s += abs(P[a * 3 + e] + D[a * 9 + e * 3] * d[0] + D[a * 9 + e * 3 + 1] * d[1] + D[a * 9 + e * 3 + 2] * d[2] - P[b * 3 + e]); } return s; }; cevir = h(devrik(R)) < h(R); }
  return cevir ? devrik(R) : R;
}
const kopyaPoz = k => { const R = Float64Array.from(k.R.subarray(0, NB * 9)), P = Float64Array.from(k.P.subarray(0, NB * 3)); return { R: duzelt(R, P), P }; };
function yuruyus(hiz) {
  const h = motor(), k = h.kur(0, false), dt = 1 / 240, L = []; h.sec(k, 1); let z = 0, on = 0, tur = 0, bas = 0; const kay = [];
  for (let i = 0; i < 240 * 14 && tur < 7; i++) { z += hiz * dt; h.ilerle(k, 0, 0, z, 0, dt); h.coz(k, dt, 0); if (k.faz < on - 0.5) { tur++; if (tur === 6) bas = i; if (tur === 7) { bas = i - bas; break; } } on = k.faz; if (tur === 6) kay.push([k.faz, kopyaPoz(k)]); }
  if (!kay.length) throw new Error('yürüyüş çevrimi bulunamadı'); const T = bas * dt;
  for (let f = 0; f < KARE; f++) { const u = f / KARE; let i = 0; while (i < kay.length - 1 && kay[i + 1][0] <= u) i++; const a = kay[i], b = kay[(i + 1) % kay.length], db = (b[0] + (i === kay.length - 1 ? 1 : 0)) - a[0], t = db > 1e-6 ? kis((u - a[0]) / db, 0, 1) : 0, R = a[1].R.map((v, q) => kar(v, b[1].R[q], t)), P = a[1].P.map((v, q) => kar(v, b[1].P[q], t)); L.push({ R, P }); }
  // çevrimin başı ile sonu arasındaki küçük farkı bütün çevrime yay
  const s = kay[kay.length - 1][1], g = kay[0][1]; let fark = 0; for (let q = 0; q < s.P.length; q++) fark = max(fark, abs(s.P[q] - g.P[q])); return { T, L: hiz * T, poz: L, fark };
}
function durus() { const h = motor(), k = h.kur(0, false); h.sec(k, 0); for (let i = 0; i < 360; i++) { h.ilerle(k, 0, 0, 0, 0, 1 / 60); h.coz(k, 1 / 60, 0); } return kopyaPoz(k); }
// --- kolu hedefe götür (iki kemikli) ---
const cerc = (y, z) => { const Y = bir(y), X = bir(car(Y, z)), Z = car(X, Y); return [X[0], Y[0], Z[0], X[1], Y[1], Z[1], X[2], Y[2], Z[2]]; }, carpT = (A, C) => { const o = new Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = A[i * 3] * C[j * 3] + A[i * 3 + 1] * C[j * 3 + 1] + A[i * 3 + 2] * C[j * 3 + 2]; return o; }, uyg = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
function kolKoy(p, sag, W, kutup, elYon, avuc) {
  const J = motor.J, a = sag ? 10 : 6, m = v => (sag ? ay(v) : v), S = [p.P[a * 3], p.P[a * 3 + 1], p.P[a * 3 + 2]], l1 = hypot(...cik(J[a + 1], J[a])), l2 = hypot(...cik(J[a + 2], J[a + 1])); let d = cik(W, S), D = min(hypot(...d), (l1 + l2) * 0.995); d = bir(d); const x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), h = sqrt(max(0, l1 * l1 - x * x)), k = bir(cik(kutup, d.map(v => v * nok(kutup, d)))), E = top(top(S, d, x), k, h), We = top(S, d, D), u = bir(cik(E, S)), f = bir(cik(We, E)), ku = m(B.kolY), fu = m(B.onY), h0 = bir(car(ku, fu)), h1 = bir(car(u, f));
  const koy = (b, R, P) => { p.R.set(R, b * 9); p.P.set(P, b * 3); }, Rk = carpT(cerc(u, h1), cerc(ku, h0)), Ro = carpT(cerc(f, h1), cerc(fu, h0)), n0 = sag ? ay(B.elN) : B.elN, Re = carpT(cerc(elYon, avuc), cerc(m(B.elA), n0)), Rt = carpT(cerc(f, avuc), cerc(fu, n0));
  koy(a, Rk, S); koy(a + 1, Ro, E); koy(sag ? 22 : 21, Rt, E); koy(a + 2, Re, We);
}
function duaPoz() { const p = durus(), P = p.P, om = (P[19] + P[31]) / 2; for (const s of [false, true]) { const g = s ? -1 : 1; kolKoy(p, s, [0.105 * g, om - 0.150, 0.325], [0.55 * g, -1, -0.10], bir([-0.16 * g, 0.80, 0.48]), [-0.05 * g, 0.42, -0.90]); } return p; }
function kiyamPoz() { const p = durus(); kolKoy(p, false, [0.085, 1.005, 0.150], [1, -0.7, -0.35], bir([-1, -0.05, 0.16]), [0, 0.05, -1]); kolKoy(p, true, [-0.060, 1.015, 0.185], [-1, -0.7, -0.35], bir([1, -0.05, 0.10]), [0, 0.05, -1]); return p; }

// ================= Beden ağı =================
const v8oku = (klasor, ad) => v8.deserialize(fs.readFileSync(path.join(MASA, klasor, 'araclar', 'insan', 'pisen', ad + '.v8')));
function govdeAc() {
  const D = path.join(MASA, 'ZarenaSavaslari'); global.atob = s => Buffer.from(s, 'base64').toString('latin1');
  const { Model } = new Function('module', fs.readFileSync(path.join(D, 'insan-veri.js'), 'utf8') + '\n' + fs.readFileSync(path.join(D, 'model.js'), 'utf8') + '\nreturn {Model};')(undefined), g = Model.al('govde'); return { P: Float32Array.from(g.P), N: Float32Array.from({ length: g.n * 3 }, (_, i) => g.N[floor(i / 3) * 4 + i % 3] / 32767), I: Uint32Array.from(g.I.subarray(0, g.u * 3)) };
}
const agirlik = (x, y, z, o) => { const L = B.agirlik(x, y, z, o).filter(e => e[1] > 0.004).sort((a, b) => b[1] - a[1]).slice(0, 4), s = L.reduce((t, e) => t + e[1], 0) || 1; return L.map(([k, w]) => [k, w / s]); };
function parca(m, o = {}) { const n = m.P.length / 3, w = new Array(n); for (let i = 0; i < n; i++) w[i] = agirlik(m.P[i * 3], m.P[i * 3 + 1], m.P[i * 3 + 2], o); return { P: Float32Array.from(m.P), N: Float32Array.from(m.N), I: Uint32Array.from(m.I), w }; }
function birlesik(L) { let n = 0, t = 0; for (const p of L) { n += p.P.length; t += p.I.length; } const o = { P: new Float32Array(n), N: new Float32Array(n), I: new Uint32Array(t), w: [], bas: [] }; let a = 0, b = 0; for (const p of L) { o.P.set(p.P, a); o.N.set(p.N, a); for (let i = 0; i < p.I.length; i++) o.I[b + i] = p.I[i] + a / 3; o.w.push(...p.w); o.bas.push(a / 3); a += p.P.length; b += p.I.length; } return o; }
// deriyi duruşa giydir
function giydir(m, poz) {
  const J = motor.J, n = m.w.length, P = new Float32Array(n * 3), N = new Float32Array(n * 3), { R, P: T } = poz;
  for (let i = 0; i < n; i++) { let x = 0, y = 0, z = 0, a = 0, b = 0, c = 0; const px = m.P[i * 3], py = m.P[i * 3 + 1], pz = m.P[i * 3 + 2], nx = m.N[i * 3], ny = m.N[i * 3 + 1], nz = m.N[i * 3 + 2]; for (const [k, w] of m.w[i]) { const q = k * 9, j = J[k], dx = px - j[0], dy = py - j[1], dz = pz - j[2]; x += w * (R[q] * dx + R[q + 1] * dy + R[q + 2] * dz + T[k * 3]); y += w * (R[q + 3] * dx + R[q + 4] * dy + R[q + 5] * dz + T[k * 3 + 1]); z += w * (R[q + 6] * dx + R[q + 7] * dy + R[q + 8] * dz + T[k * 3 + 2]); a += w * (R[q] * nx + R[q + 1] * ny + R[q + 2] * nz); b += w * (R[q + 3] * nx + R[q + 4] * ny + R[q + 5] * nz); c += w * (R[q + 6] * nx + R[q + 7] * ny + R[q + 8] * nz); } const l = hypot(a, b, c) || 1; P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z; N[i * 3] = a / l; N[i * 3 + 1] = b / l; N[i * 3 + 2] = c / l; }
  return { P, N };
}

// ================= Kumaş kesimi =================
// halka: [[açı°, x, y, z] …] açı 0 = sol (+x), 90 = ön, 180 = sağ, 270 = arka. Aradaki açılar yumuşak eğriyle tamamlanır.
function halkaDeger(h, a) { const n = h.length; let i = 0; while (i < n - 1 && h[i + 1][0] <= a) i++; const al = k => { const t = floor(k / n), q = h[((k % n) + n) % n]; return [q[0] + 360 * t, q[1], q[2], q[3]]; }; if (a < h[0][0]) i = -1; const p0 = al(i - 1), p1 = al(i), p2 = al(i + 1), p3 = al(i + 2), t = (a - p1[0]) / (p2[0] - p1[0]), o = [0, 0, 0]; for (let e = 0; e < 3; e++) { const m1 = (p2[e + 1] - p0[e + 1]) / (p2[0] - p0[0]) * (p2[0] - p1[0]), m2 = (p3[e + 1] - p1[e + 1]) / (p3[0] - p1[0]) * (p2[0] - p1[0]), t2 = t * t, t3 = t2 * t; o[e] = (2 * t3 - 3 * t2 + 1) * p1[e + 1] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[e + 1] + (t3 - t2) * m2; } return o; }
const kat = (p, q, r, s, t) => { const o = [0, 0, 0]; for (let e = 0; e < 3; e++) { const a = p[e], b = q[e], c = r[e], d = s[e]; o[e] = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); } return o; };
// noktalardan geçen eğriyi eşit aralıkla böl
function esBol(L, n) { const yol = []; for (let i = 0; i < L.length - 1; i++) for (let k = 0; k < 12; k++) yol.push(kat(L[max(i - 1, 0)], L[i], L[i + 1], L[min(i + 2, L.length - 1)], k / 12)); yol.push(L[L.length - 1]); const s = [0]; for (let i = 1; i < yol.length; i++) s.push(s[i - 1] + hypot(...cik(yol[i], yol[i - 1]))); const T = s[s.length - 1], o = []; let j = 0; for (let i = 0; i < n; i++) { const h = T * i / (n - 1); while (j < yol.length - 2 && s[j + 1] < h) j++; const t = (h - s[j]) / max(1e-9, s[j + 1] - s[j]); o.push([0, 1, 2].map(e => kar(yol[j][e], yol[j + 1][e], kis(t, 0, 1)))); } return { o, T }; }
// Tüp kumaş: N sütun (dolanır), M sıra. bol: sıra başına çevre çarpanları (halkalarla aynı sayıda). on: önde fazladan kumaş
function tup({ ad, mal, halka, N, M, bol, on = 0, uz = 1, kal = 0.0075, bag }) {
  const X = new Float64Array(N * M * 3), dik = [], C = new Float64Array(M), U = new Float32Array(N * M * 2); for (let c = 0; c < N; c++) { const a = c / N * 360, K = halka.map(h => halkaDeger(h, a)), { o, T } = esBol(K, M); dik.push(T * uz / (M - 1)); for (let r = 0; r < M; r++) X.set(o[r], (r * N + c) * 3); }
  const al = (r, c) => { const i = (r * N + (c + N) % N) * 3; return [X[i], X[i + 1], X[i + 2]]; }; for (let r = 0; r < M; r++) { let s = 0; for (let c = 0; c < N; c++) s += hypot(...cik(al(r, c), al(r, c + 1))); const q = r / (M - 1) * (bol.length - 1), i = min(bol.length - 2, floor(q)); C[r] = s * kar(bol[i], bol[i + 1], q - i); }
  const pay = Array.from({ length: N }, (_, c) => { const a = ((c / N * 360 - 90 + 540) % 360) - 180; return 1 + on * Math.exp(-a * a / 1800); }), pt = pay.reduce((s, v) => s + v, 0), k = [];
  for (let r = 0; r < M; r++) for (let c = 0; c < N; c++) { const i = r * N + c, y = r * N + (c + 1) % N, h = C[r] * pay[c] / pt; k.push([i, y, h, 1]); if (r < M - 1) { const d = dik[c], c1 = (c + 1) % N, h2 = (h + C[r + 1] * pay[c] / pt) / 2, q = hypot(h2, d); k.push([i, i + N, d, 1], [i, (r + 1) * N + c1, q, 0.10], [y, i + N, q, 0.10]); } k.push([i, r * N + (c + 2) % N, h * 2, -0.045]); if (r < M - 2) k.push([i, i + 2 * N, dik[c] * 2, -0.045]); let s = 0; for (let e = 0; e < c; e++) s += pay[e]; U[i * 2] = s / pt * C[M - 1]; U[i * 2 + 1] = r * dik[c]; }
  return { ad, mal, X, N, M, kapali: true, kisit: k, U, kal, enU: C[M - 1], bag: (r, c) => (bag ? bag(r, c) : r === 0), ust: 0 };
}
// Şerit kumaş: yol boyunca (M sıra), en yönü E(i), yarı genişlik g(i). genis: gerçek kumaş eni
function serit({ ad, mal, yol, en, gen, genis, N, M, uz = 1, kal = 0.0075, bag, altta }) {
  const { o, T } = esBol(yol, M), X = new Float64Array(N * M * 3), U = new Float32Array(N * M * 2), d = T * uz / (M - 1), h = genis / (N - 1), k = [], ara = (L, t) => { const q = t * (L.length - 1), i = min(L.length - 2, floor(q)), f = q - i; return Array.isArray(L[0]) ? [0, 1, 2].map(e => kar(L[i][e], L[i + 1][e], f)) : kar(L[i], L[i + 1], f); };
  for (let r = 0; r < M; r++) { const t = r / (M - 1), E = bir(ara(en, t)), g = ara(gen, t); for (let c = 0; c < N; c++) { const s = (c / (N - 1) - 0.5) * g, i = r * N + c; X.set(top(o[r], E, s), i * 3); U[i * 2] = c * h; U[i * 2 + 1] = r * d + 0.37; } }
  for (let r = 0; r < M; r++) for (let c = 0; c < N; c++) { const i = r * N + c; if (c < N - 1) k.push([i, i + 1, h, 1]); if (r < M - 1) k.push([i, i + N, d, 1]); if (c < N - 1 && r < M - 1) { const q = hypot(h, d); k.push([i, i + N + 1, q, 0.10], [i + 1, i + N, q, 0.10]); } if (c < N - 2) k.push([i, i + 2, h * 2, -0.045]); if (r < M - 2) k.push([i, i + 2 * N, d * 2, -0.045]); }
  return { ad, mal, X, N, M, kapali: false, kisit: k, U, kal, enU: genis, bag, altta };
}
// Bedenin yüzeyi: gövde alanına (y, açı) yönünden yaklaş
const yuzeyde = (y, a, b = 0.011, cx = 0, cz = -0.012) => { const dx = cos(a * PI / 180), dz = sin(a * PI / 180); let t = 0.34; for (let i = 0; i < 60; i++) { const d = B.govdeP(abs(cx + dx * t), y, cz + dz * t) - b; if (d < 0.0004) break; t -= d * 0.8; } return [cx + dx * t, y, cz + dz * t]; };
const yuzeyZ = (x, y, on, b = 0.012) => { let z = on ? 0.32 : -0.32; const s = on ? -1 : 1; for (let i = 0; i < 80; i++) { const d = B.govdeP(abs(x), y, z) - b; if (d < 0.0004) break; z += s * d * 0.8; if (abs(z) < 0.02) break; } return [x, y, z]; };
const elips = (y, xL, xR, on, ar, cz = 0) => [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(a => { const r = a * PI / 180, c = cos(r), s = sin(r); return [a, c * (c > 0 ? xL : xR), y, cz + s * (s > 0 ? on : ar)]; });
// --- Izar (belden aşağısı) ---
function izar() {
  const bel = Array.from({ length: 12 }, (_, i) => [i * 30, ...yuzeyde(1.065, i * 30, 0.012)]);
  return [tup({ ad: 'izar', mal: 1, N: 112, M: 32, on: 0.55, uz: 1.0, bol: [1.0, 1.02, 1.05, 1.08], halka: [bel, elips(0.94, 0.198, 0.198, 0.142, 0.176), elips(0.60, 0.232, 0.232, 0.20, 0.20), elips(0.265, 0.236, 0.236, 0.215, 0.215)] }),
    // üste gelen uç: önde sağdan sola kapanan kat
    serit({ ad: 'kapak', mal: 1, N: 22, M: 30, genis: 0.33, uz: 1.0, yol: [[0.055, 1.066, 0.128], [0.050, 0.94, 0.165], [0.040, 0.60, 0.222], [0.035, 0.285, 0.238]], en: [[1, 0, -0.35], [1, 0, -0.20], [1, 0, -0.05], [1, 0, 0]], gen: [0.24, 0.27, 0.31, 0.32], altta: 'izar', bag: (r, c) => r === 0 || c === 0 })];
}
// --- Rida, ıztıbâ: sağ omuz açık, sol omuz örtülü ---
function ridaIztiba(dua) {
  const F = (x, y) => yuzeyZ(x, y, true), A = (x, y) => yuzeyZ(x, y, false);
  const ust = [[0, 0.092, 1.535, -0.030], [30, ...F(0.075, 1.486)], [60, ...F(0.035, 1.442)], [90, ...F(-0.020, 1.402)], [120, ...F(-0.075, 1.362)], [150, ...F(-0.125, 1.325)], [168, -0.168, 1.296, 0.040], [180, -0.180, 1.285, -0.015], [192, -0.172, 1.292, -0.070], [210, ...A(-0.125, 1.325)], [240, ...A(-0.070, 1.375)], [270, ...A(-0.015, 1.425)], [300, ...A(0.035, 1.468)], [330, ...A(0.070, 1.505)]];
  const g1 = [[0, 0.272, 1.470, -0.022], [30, 0.235, 1.400, 0.090], [60, 0.135, 1.350, 0.142], [90, 0.020, 1.305, 0.150], [120, -0.075, 1.265, 0.140], [150, -0.150, 1.235, 0.090], [180, -0.196, 1.215, -0.012], [210, -0.155, 1.240, -0.120], [240, -0.080, 1.290, -0.162], [270, 0.015, 1.335, -0.172], [300, 0.125, 1.380, -0.165], [330, 0.230, 1.430, -0.110]];
  const g2 = dua ? [[0, 0.325, 1.230, 0.030], [25, 0.300, 1.262, 0.185], [45, 0.205, 1.262, 0.262], [62, 0.115, 1.195, 0.205], [90, 0.020, 1.110, 0.166], [120, -0.085, 1.080, 0.150], [150, -0.160, 1.075, 0.098], [180, -0.202, 1.070, -0.012], [210, -0.165, 1.080, -0.130], [240, -0.085, 1.095, -0.178], [270, 0.015, 1.105, -0.188], [300, 0.140, 1.120, -0.180], [330, 0.265, 1.160, -0.125]] : elips(1.13, 0.345, 0.200, 0.172, 0.186).map(h => (h[0] > 90 && h[0] < 270 ? [h[0], h[1], h[2] - 0.03, h[3] * 0.92] : h));
  const g3 = dua ? [[0, 0.355, 1.000, 0.055], [25, 0.330, 1.070, 0.215], [45, 0.225, 1.215, 0.305], [62, 0.120, 1.085, 0.225], [90, 0.020, 0.945, 0.186], [120, -0.085, 0.925, 0.166], [150, -0.165, 0.920, 0.105], [180, -0.208, 0.920, -0.012], [210, -0.170, 0.915, -0.135], [240, -0.085, 0.910, -0.186], [270, 0.015, 0.905, -0.200], [300, 0.145, 0.910, -0.190], [330, 0.285, 0.940, -0.130]] : elips(0.955, 0.368, 0.206, 0.190, 0.200).map(h => [h[0], h[1], h[2] - (h[0] > 180 ? 0.03 : 0), h[3]]);
  return [tup({ ad: 'rida', mal: 1, N: 128, M: 28, on: 0.15, uz: 1.0, bol: [1.0, 1.05, 1.10, 1.16], halka: [ust, g1, g2, g3] }),
    // omuzdan arkaya atılan uç
    serit({ ad: 'uc', mal: 1, N: 30, M: 50, genis: 0.46, uz: 1.0, yol: [[-0.105, 1.255, 0.158], [-0.020, 1.335, 0.166], [0.075, 1.440, 0.135], [0.142, 1.525, 0.030], [0.150, 1.515, -0.085], [0.135, 1.360, -0.198], [0.130, 1.170, -0.212], [0.130, 0.985, -0.218]], en: [[0.72, -0.69, 0.02], [0.76, -0.64, 0.05], [0.92, -0.34, 0.10], [1, -0.05, 0.05], [1, -0.05, -0.05], [1, 0, -0.10], [1, 0, -0.12], [1, 0, -0.12]], gen: [0.235, 0.225, 0.185, 0.165, 0.170, 0.215, 0.250, 0.270], altta: 'rida', bag: r => r === 0 })];
}
// --- Rida, iki omuz örtülü ---
function ridaOrtulu(kip) {
  const dua = kip === 'd', F = (x, y) => yuzeyZ(x, y, true), A = (x, y) => yuzeyZ(x, y, false);
  const ust = [[0, 0.094, 1.534, -0.034], [35, ...F(0.070, 1.480)], [62, ...F(0.034, 1.436)], [90, ...F(0, 1.405)], [118, ...F(-0.034, 1.436)], [145, ...F(-0.070, 1.480)], [180, -0.094, 1.534, -0.034], [215, -0.074, 1.545, -0.082], [270, 0, 1.532, -0.112], [325, 0.074, 1.545, -0.082]];
  const sim = L => { const o = [...L]; for (const h of L) if (h[0] > 270 || h[0] < 90) { const a = (540 - h[0]) % 360; o.push([a, -h[1], h[2], h[3]]); } return o.sort((x, y) => x[0] - y[0]); };
  const g1 = sim([[0, 0.274, 1.468, -0.022], [30, 0.236, 1.405, 0.090], [60, 0.128, 1.345, 0.146], [90, 0, 1.315, 0.156], [270, 0, 1.425, -0.170], [300, 0.125, 1.420, -0.166], [330, 0.232, 1.440, -0.110]]);
  const g2 = dua ? sim([[0, 0.325, 1.230, 0.030], [25, 0.300, 1.262, 0.185], [45, 0.205, 1.262, 0.262], [62, 0.115, 1.195, 0.205], [90, 0, 1.120, 0.170], [270, 0, 1.140, -0.190], [300, 0.140, 1.135, -0.184], [330, 0.265, 1.165, -0.125]]) : kip === 'n' ? sim([[0, 0.345, 1.150, 0.0], [30, 0.290, 1.140, 0.150], [60, 0.150, 1.140, 0.240], [90, 0, 1.140, 0.262], [270, 0, 1.140, -0.190], [300, 0.140, 1.140, -0.184], [330, 0.270, 1.145, -0.125]]) : elips(1.14, 0.350, 0.350, 0.178, 0.190);
  const g3 = dua ? sim([[0, 0.355, 0.985, 0.055], [25, 0.330, 1.060, 0.215], [45, 0.225, 1.215, 0.305], [62, 0.120, 1.075, 0.225], [90, 0, 0.930, 0.188], [270, 0, 0.900, -0.200], [300, 0.145, 0.905, -0.190], [330, 0.285, 0.935, -0.130]]) : kip === 'n' ? sim([[0, 0.350, 0.930, 0.0], [30, 0.300, 0.915, 0.170], [60, 0.160, 0.905, 0.255], [90, 0, 0.900, 0.275], [270, 0, 0.905, -0.200], [300, 0.145, 0.905, -0.190], [330, 0.285, 0.915, -0.130]]) : elips(0.935, 0.376, 0.376, 0.196, 0.202).map(h => [h[0], h[1], h[2] - (h[0] > 45 && h[0] < 135 ? 0.03 : 0), h[3]]);
  return [tup({ ad: 'rida', mal: 1, N: 132, M: 30, on: 0.12, uz: 1.0, bol: [1.0, 1.05, 1.10, 1.15], halka: [ust, g1, g2, g3] }),
    serit({ ad: 'uc', mal: 1, N: 30, M: 50, genis: 0.46, uz: 1.0, yol: [[-0.118, 1.270, 0.168], [-0.030, 1.350, 0.172], [0.072, 1.452, 0.138], [0.142, 1.528, 0.030], [0.152, 1.520, -0.085], [0.138, 1.360, -0.200], [0.132, 1.180, -0.214], [0.130, 1.015, -0.220]], en: [[0.72, -0.69, 0.02], [0.76, -0.64, 0.05], [0.92, -0.34, 0.10], [1, -0.05, 0.05], [1, -0.05, -0.05], [1, 0, -0.10], [1, 0, -0.12], [1, 0, -0.12]], gen: [0.235, 0.225, 0.185, 0.165, 0.170, 0.215, 0.250, 0.270], altta: 'rida', bag: r => r === 0 })];
}
// --- Hanım: uzun başörtüsü ve etek ---
function hanim(kip) {
  const dua = kip === 'd', n = kip === 'n';
  const sim = L => { const o = [...L]; for (const h of L) if (h[0] > 270 || h[0] < 90) { const a = (540 - h[0]) % 360; o.push([a, -h[1], h[2], h[3]]); } return o.sort((x, y) => x[0] - y[0]); };
  const g0 = sim([[0, 0.0700, 1.676, 0.034], [30, 0.0610, 1.622, 0.048], [60, 0.0350, 1.590, 0.066], [90, 0, 1.580, 0.074], [270, 0, 1.758, 0.080], [300, 0.0360, 1.752, 0.070], [330, 0.0620, 1.728, 0.048]]);
  const g1 = sim([[0, 0.1000, 1.668, -0.010], [30, 0.0860, 1.596, 0.020], [60, 0.0470, 1.556, 0.052], [90, 0, 1.542, 0.062], [270, 0, 1.838, -0.004], [300, 0.0510, 1.826, -0.008], [330, 0.0880, 1.768, -0.012]]);
  const g2 = sim([[0, 0.1340, 1.560, -0.030], [30, 0.1100, 1.505, 0.060], [60, 0.0600, 1.470, 0.112], [90, 0, 1.458, 0.126], [270, 0, 1.742, -0.142], [300, 0.0740, 1.720, -0.128], [330, 0.1170, 1.650, -0.086]]);
  const g3 = sim([[0, 0.2660, 1.480, -0.022], [30, 0.2320, 1.400, 0.095], [60, 0.1280, 1.345, 0.160], [90, 0, 1.325, 0.172], [270, 0, 1.480, -0.176], [300, 0.1220, 1.462, -0.170], [330, 0.2280, 1.465, -0.112]]);
  const g4 = dua ? sim([[0, 0.330, 1.225, 0.030], [25, 0.305, 1.262, 0.185], [45, 0.208, 1.266, 0.265], [62, 0.115, 1.195, 0.212], [90, 0, 1.130, 0.190], [270, 0, 1.170, -0.205], [300, 0.145, 1.165, -0.195], [330, 0.270, 1.180, -0.130]]) : n ? sim([[0, 0.345, 1.170, 0.0], [30, 0.290, 1.170, 0.160], [60, 0.150, 1.170, 0.250], [90, 0, 1.170, 0.270], [270, 0, 1.170, -0.205], [300, 0.145, 1.165, -0.195], [330, 0.275, 1.170, -0.130]]) : elips(1.17, 0.350, 0.350, 0.200, 0.206);
  const g5 = dua ? sim([[0, 0.365, 0.930, 0.055], [25, 0.340, 1.030, 0.215], [45, 0.228, 1.218, 0.306], [62, 0.122, 1.060, 0.232], [90, 0, 0.900, 0.212], [270, 0, 0.800, -0.230], [300, 0.160, 0.805, -0.215], [330, 0.300, 0.850, -0.145]]) : n ? sim([[0, 0.365, 0.860, 0.0], [30, 0.310, 0.850, 0.180], [60, 0.165, 0.840, 0.265], [90, 0, 0.835, 0.285], [270, 0, 0.800, -0.230], [300, 0.160, 0.805, -0.215], [330, 0.300, 0.830, -0.145]]) : elips(0.835, 0.385, 0.385, 0.225, 0.232);
  const bel = Array.from({ length: 12 }, (_, i) => [i * 30, ...yuzeyde(1.09, i * 30, 0.014)]);
  return [tup({ ad: 'etek', mal: 5, N: 112, M: 34, uz: 1.0, bol: [1.0, 1.08, 1.12, 1.14], halka: [bel, elips(0.94, 0.212, 0.212, 0.156, 0.186), elips(0.50, 0.285, 0.285, 0.262, 0.262), elips(0.035, 0.345, 0.345, 0.335, 0.335)] }),
    tup({ ad: 'ortu', mal: 4, N: 132, M: 50, uz: 1.0, bol: [1.0, 1.02, 1.06, 1.07, 1.12, 1.18], halka: [g0, g1, g2, g3, g4, g5] })];
}

// ================= Kumaş benzetimi =================
const HC = 0.05, HX = 30, HY = 42, HZ = 34, OX = -0.75, OY = -0.1, OZ = -0.85;
class Izgara {      // en yakın beden/kumaş köşesi araması
  constructor(n) { this.bas = new Int32Array(HX * HY * HZ); this.son = new Int32Array(n); this.kul = new Int32Array(n); this.k = 0; }
  kur(P, n) { const b = this.bas; for (let i = 0; i < this.k; i++) b[this.kul[i]] = 0; this.k = 0; for (let i = 0; i < n; i++) { const x = floor((P[i * 3] - OX) / HC), y = floor((P[i * 3 + 1] - OY) / HC), z = floor((P[i * 3 + 2] - OZ) / HC); if (x < 0 || y < 0 || z < 0 || x >= HX || y >= HY || z >= HZ) { this.son[i] = 0; continue; } const c = (y * HZ + z) * HX + x; if (!b[c]) this.kul[this.k++] = c; this.son[i] = b[c]; b[c] = i + 1; } }
  yakin(P, x, y, z, R2) { const b = this.bas, X = floor((x - OX) / HC), Y = floor((y - OY) / HC), Z = floor((z - OZ) / HC); let en = R2, bul = -1; for (let j = max(0, Y - 1); j <= min(HY - 1, Y + 1); j++) for (let k = max(0, Z - 1); k <= min(HZ - 1, Z + 1); k++) for (let i = max(0, X - 1); i <= min(HX - 1, X + 1); i++) for (let q = b[(j * HZ + k) * HX + i]; q; q = this.son[q - 1]) { const p = (q - 1) * 3, dx = P[p] - x, dy = P[p + 1] - y, dz = P[p + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < en) { en = d; bul = q - 1; } } return bul; }
}
function normalKumas(p, X, N) {      // ızgaralı kumaşın köşe normalleri (dışa bakar)
  const n = p.N, m = p.M, kp = p.kapali; for (let r = 0; r < m; r++) for (let c = 0; c < n; c++) { const i = (r * n + c) * 3, a = (r * n + (kp ? (c + 1) % n : min(n - 1, c + 1))) * 3, b = (r * n + (kp ? (c + n - 1) % n : max(0, c - 1))) * 3, u = (max(0, r - 1) * n + c) * 3, d = (min(m - 1, r + 1) * n + c) * 3, ax = X[a] - X[b], ay_ = X[a + 1] - X[b + 1], az = X[a + 2] - X[b + 2], dx = X[d] - X[u], dy = X[d + 1] - X[u + 1], dz = X[d + 2] - X[u + 2]; let x = ay_ * dz - az * dy, y = az * dx - ax * dz, z = ax * dy - ay_ * dx; const l = (sqrt(x * x + y * y + z * z) || 1) * (p.yon || 1); N[i] = x / l; N[i + 1] = y / l; N[i + 2] = z / l; }
}
// parcalar: kumaşlar; kareler: [{P,N}] beden (çevrimlik); poz: duruşlar; T: çevrim süresi; ruz: yürüyüş rüzgârı
function benzet(L, m, kareler, pozlar, T, hiz) {
  const F = kareler.length, nb = m.w.length, alt = F > 1 ? 10 : 8, dt = F > 1 ? T / F / alt : 1 / 420, G = 9.81 * dt * dt, J = motor.J, donuk = F === 1;
  // --- bağlı köşeler: bedenin o yerine tutunur (her karede yeri önceden bellidir) ---
  for (const p of L) {
    const n = p.N * p.M; p.n = n; p.V = new Float64Array(n * 3); p.Y = Float64Array.from(p.X); p.Nn = new Float64Array(n * 3); p.serbest = new Uint8Array(n).fill(1); p.pin = []; p.iz = new Izgara(n); normalKumas(p, p.X, p.Nn); let s = 0; for (let i = 0; i < n; i++) s += p.Nn[i * 3] * p.X[i * 3] + p.Nn[i * 3 + 2] * (p.X[i * 3 + 2] + 0.01); p.yon = s < 0 ? -1 : 1;
    for (let r = 0; r < p.M; r++) for (let c = 0; c < p.N; c++) if (p.bag && p.bag(r, c)) { const i = r * p.N + c; p.serbest[i] = 0; p.pin.push(i); }
    p.kI = Int32Array.from(p.kisit.flatMap(k => [k[0], k[1]])); p.kL = Float64Array.from(p.kisit.map(k => k[2])); p.kK = Float64Array.from(p.kisit.map(k => k[3]));
  }
  const g0 = kareler[0], izB = new Izgara(nb); izB.kur(g0.P, nb);
  for (const p of L) {
    if (p.altta) { const a = L.find(q => q.ad === p.altta); p.alt = a; p.ust2 = p.pin.map(i => { let en = 1e9, b = 0; for (let j = 0; j < a.n; j++) { const d = (a.X[j * 3] - p.X[i * 3]) ** 2 + (a.X[j * 3 + 1] - p.X[i * 3 + 1]) ** 2 + (a.X[j * 3 + 2] - p.X[i * 3 + 2]) ** 2; if (d < en) { en = d; b = j; } } return b; }); continue; }
    // ağırlık: en yakın deri köşesinden
    p.pinW = p.pin.map(i => { let en = 1e9, b = 0; for (let j = 0; j < nb; j++) { const d = (g0.P[j * 3] - p.X[i * 3]) ** 2 + (g0.P[j * 3 + 1] - p.X[i * 3 + 1]) ** 2 + (g0.P[j * 3 + 2] - p.X[i * 3 + 2]) ** 2; if (d < en) { en = d; b = j; } } return m.w[b].filter(([k]) => k < 6 || k === 9 || k === 6 || k === 10 || k >= 13); }); p.pinW = p.pinW.map(w => (w.length ? w : [[2, 1]]));
    if (p.kapali) { const w = p.pinW, n = w.length, h = 5; p.pinW = w.map((_, i) => { const o = {}; for (let q = -h; q <= h; q++) for (const [k, v] of w[(i + q + n) % n]) o[k] = (o[k] || 0) + v; const t = Object.values(o).reduce((a, b) => a + b, 0); return Object.entries(o).map(([k, v]) => [+k, v / t]); }); }
    p.pinF = pozlar.map(z => { const o = new Float64Array(p.pin.length * 3); p.pin.forEach((i, q) => { let x = 0, y = 0, zz = 0; for (const [k, w] of p.pinW[q]) { const R0 = pozlar[0].R, P0 = pozlar[0].P, b = k * 9, d = [p.X[i * 3] - P0[k * 3], p.X[i * 3 + 1] - P0[k * 3 + 1], p.X[i * 3 + 2] - P0[k * 3 + 2]], l = [R0[b] * d[0] + R0[b + 3] * d[1] + R0[b + 6] * d[2], R0[b + 1] * d[0] + R0[b + 4] * d[1] + R0[b + 7] * d[2], R0[b + 2] * d[0] + R0[b + 5] * d[1] + R0[b + 8] * d[2]], R = z.R; x += w * (R[b] * l[0] + R[b + 1] * l[1] + R[b + 2] * l[2] + z.P[k * 3]); y += w * (R[b + 3] * l[0] + R[b + 4] * l[1] + R[b + 5] * l[2] + z.P[k * 3 + 1]); zz += w * (R[b + 6] * l[0] + R[b + 7] * l[1] + R[b + 8] * l[2] + z.P[k * 3 + 2]); } o[q * 3] = x; o[q * 3 + 1] = y; o[q * 3 + 2] = zz; }); return o; });
  }
  const bP = Float64Array.from(g0.P), bN = Float64Array.from(g0.N), bE = Float64Array.from(g0.P);
  const carp = (p, P, N, E, iz, th, mu) => { const X = p.X, Y = p.Y; for (let i = 0; i < p.n; i++) { if (!p.serbest[i]) continue; const a = i * 3, x = X[a], y = X[a + 1], z = X[a + 2], b = iz.yakin(P, x, y, z, 0.0030); if (b < 0) continue; const q = b * 3, nx = N[q], ny = N[q + 1], nz = N[q + 2], d = (x - P[q]) * nx + (y - P[q + 1]) * ny + (z - P[q + 2]) * nz; if (d >= th || d < -0.045) continue; const c = min(th - d, 0.012); let X0 = x + nx * c, Y0 = y + ny * c, Z0 = z + nz * c, rx = X0 - Y[a] - (P[q] - E[q]), ry = Y0 - Y[a + 1] - (P[q + 1] - E[q + 1]), rz = Z0 - Y[a + 2] - (P[q + 2] - E[q + 2]); const rn = rx * nx + ry * ny + rz * nz; rx -= rn * nx; ry -= rn * ny; rz -= rn * nz; const l = sqrt(rx * rx + ry * ry + rz * rz), s = l > 1e-9 ? min(1, mu * c / l) : 0; X[a] = X0 - rx * s; X[a + 1] = Y0 - ry * s; X[a + 2] = Z0 - rz * s; } };
  const kayit = [], otur = donuk ? 1100 : 420, tam = donuk ? otur : otur + F * alt * 5; let surtunme = 0.6;
  for (let ad = 0; ad < tam; ad++) {
    // beden bu ana gelir
    let f = 0, u = 0; if (!donuk && ad >= otur) { const q = (ad - otur) / alt; f = floor(q); u = q - f; } const A = kareler[f % F], C = kareler[(f + 1) % F]; bE.set(bP); if (!donuk) for (let i = 0; i < nb * 3; i++) { bP[i] = A.P[i] + (C.P[i] - A.P[i]) * u; bN[i] = A.N[i] + (C.N[i] - A.N[i]) * u; } if (!donuk || !ad) izB.kur(bP, nb);
    const sus = ad < otur * 0.45 ? 0.975 : donuk ? 0.990 : 0.9965, ruz = donuk ? 0 : -hiz * dt;
    for (const p of L) {
      const X = p.X, Y = p.Y, V = p.V, S = p.serbest; if (ad) for (let i = 0; i < p.n; i++) if (S[i]) { const a = i * 3; for (let e = 0; e < 3; e++) { let v = (X[a + e] - Y[a + e]) * sus; if (e === 2) v += (ruz - v) * 0.0022; const en = 0.0105; V[a + e] = v > en ? en : v < -en ? -en : v; } }
      Y.set(X); for (let i = 0; i < p.n; i++) if (S[i]) { const a = i * 3; X[a] += V[a]; X[a + 1] += V[a + 1] - G; X[a + 2] += V[a + 2]; }
      if (p.alt) p.pin.forEach((i, q) => { const j = p.ust2[q] * 3, a = p.alt; for (let e = 0; e < 3; e++) X[i * 3 + e] = a.X[j + e] + a.Nn[j + e] * 0.008; }); else { const a = p.pinF[f % F], b = p.pinF[(f + 1) % F]; p.pin.forEach((i, q) => { for (let e = 0; e < 3; e++) X[i * 3 + e] = kar(a[q * 3 + e], b[q * 3 + e], u); }); }
      const I = p.kI, K = p.kL, kk = p.kK, nk = K.length; for (let tur = 0; tur < 2; tur++) for (let q = 0; q < nk; q++) { const a = I[q * 2], b = I[q * 2 + 1], wa = S[a], wb = S[b], w = wa + wb; if (!w) continue; const i = a * 3, j = b * 3, dx = X[j] - X[i], dy = X[j + 1] - X[i + 1], dz = X[j + 2] - X[i + 2], l = sqrt(dx * dx + dy * dy + dz * dz) || 1e-9; let k = kk[q]; if (k < 0) { if (l > K[q]) continue; k = -k; } const s = (l - K[q]) / l * k / w; X[i] += dx * s * wa; X[i + 1] += dy * s * wa; X[i + 2] += dz * s * wa; X[j] -= dx * s * wb; X[j + 1] -= dy * s * wb; X[j + 2] -= dz * s * wb; }
      carp(p, bP, bN, bE, izB, p.kal, surtunme); if (p.alt) carp(p, p.alt.X, p.alt.Nn, p.alt.Y, p.alt.iz, 0.0070, 0.85); for (let i = 0; i < p.n; i++) if (X[i * 3 + 1] < 0.006) X[i * 3 + 1] = 0.006;
      normalKumas(p, X, p.Nn); if (L.some(q => q.alt === p)) p.iz.kur(X, p.n);
    }
    if (!donuk && ad >= otur + F * alt * 3 && (ad - otur) % (alt * F / CIK) === 0) kayit.push(L.map(p => Float32Array.from(p.X)));
  }
  if (donuk) return [L.map(p => Float32Array.from(p.X))];
  // son iki çevrim birbirine eritilir: tekrar başlarken sıçrama olmaz
  return Array.from({ length: CIK }, (_, f) => { const u = yum(0, 1, f / CIK); return L.map((_, i) => { const a = kayit[f + CIK][i], b = kayit[f][i], o = new Float32Array(a.length); for (let q = 0; q < a.length; q++) o[q] = kar(a[q], b[q], u); return o; }); });
}

// ================= İşler =================
const ISLER = { e1y: { tip: 'e1', hiz: 1.05 }, e1k: { tip: 'e1', hiz: 2.9 }, e1d: { tip: 'e1', poz: 'd' }, e2y: { tip: 'e2', hiz: 1.0 }, e2k: { tip: 'e2', hiz: 2.9 }, e2d: { tip: 'e2', poz: 'd' }, e2n: { tip: 'e2', poz: 'n' }, k1y: { tip: 'k1', hiz: 0.98 }, k1d: { tip: 'k1', poz: 'd' }, k1n: { tip: 'k1', poz: 'n' } };
const dosya = ad => path.join(ARA, ad + '.v8');
function bedenKur(kadin) {
  motor(); const g = parca(govdeAc()), el = v8oku('SahteHaydut', kadin ? 'el_kadin' : 'el').map(p => parca(p.m)); const L = [g, ...el]; if (kadin) L.push(parca(v8oku('SahteHaydut', 'bas2')[0].m, { kolYok: 1 })); return birlesik(L);
}
function isYap(ad) {
  const s = ISLER[ad], t0 = Date.now(), kadin = s.tip === 'k1', m = bedenKur(kadin); let pozlar, T = 0, Ly = 0, fark = 0; if (s.hiz) { const y = yuruyus(s.hiz); pozlar = y.poz; T = y.T; Ly = y.L; fark = y.fark; } else pozlar = [s.poz === 'd' ? duaPoz() : kiyamPoz()];
  const kareler = pozlar.map(p => giydir(m, p)), L = s.tip === 'e1' ? [...izar(), ...ridaIztiba(s.poz === 'd')] : s.tip === 'e2' ? [...izar(), ...ridaOrtulu(s.poz)] : hanim(s.poz);
  // kumaş başlangıçta bedenin o anki duruşuna göre biraz kaydırılır (kalça yürürken alçalır)
  const dy = pozlar[0].P[7] - motor.J[2][1], dz = pozlar[0].P[8] - motor.J[2][2]; for (const p of L) for (let i = 0; i < p.X.length; i += 3) { const u = yum(0.2, 1.1, p.X[i + 1]); p.X[i + 1] += dy * u; p.X[i + 2] += dz * u; }
  const kum = benzet(L, m, kareler, pozlar, T, s.hiz || 0), adim = s.hiz ? KARE / CIK : 1;
  // iskelet bilgisi: baş dönüşü ve sağ kol eklemleri
  const kemik = kum.map((_, f) => { const p = pozlar[f * adim]; return { R: Array.from(p.R.subarray(36, 45)), P: Array.from(p.P.subarray(12, 15)), S: Array.from(p.P.subarray(30, 33)), E: Array.from(p.P.subarray(33, 36)) }; });
  let en = 0, NaNs = 0; kum.forEach(k => k.forEach(a => a.forEach(v => { if (!isFinite(v)) NaNs++; else en = max(en, abs(v)); }))); fs.mkdirSync(ARA, { recursive: true });
  fs.writeFileSync(dosya(ad), v8.serialize({ ad, T, L: Ly, beden: kum.map((_, f) => kareler[f * adim]), bI: m.I, bw: m.w, bRest: m.P, bas: m.bas, kum, par: L.map(p => ({ ad: p.ad, mal: p.mal, N: p.N, M: p.M, kapali: p.kapali, U: p.U, enU: p.enU, yon: p.yon })), kemik }));
  console.log(ad, ((Date.now() - t0) / 1000).toFixed(1) + ' sn', 'T', T.toFixed(3), 'çevrim boyu', Ly.toFixed(3), 'döngü farkı mm', (fark * 1000).toFixed(1), 'en uzak', en.toFixed(2), NaNs ? 'NaN ' + NaNs : '');
}

// ================= Birleştirme: görünmeyen yerler atılır, ayrıntı düzeyleri, ışık alma payı =================
const { kaba } = require(path.join(MASA, 'AlinYazisi', 'araclar', 'insan', 'kaba.js')), { bvh, YON, NR } = require('./isik-pisir.js');
// ızgara kumaş → çizilecek ağ (dikişte sütun yinelenir, uçlara kalınlık verilir)
function kumasAg(p) {
  const n = p.N, m = p.M, k = p.kapali ? n + 1 : n, es = [], U = [], I = []; for (let r = 0; r < m; r++) for (let c = 0; c < k; c++) { es.push(r * n + c % n); U.push(p.kapali && c === n ? p.enU : p.U[(r * n + c) * 2], p.U[(r * n + c % n) * 2 + 1]); }
  for (let r = 0; r < m - 1; r++) for (let c = 0; c < k - 1; c++) { const a = r * k + c, b = a + 1, d = a + k, e = d + 1; if (p.yon > 0) I.push(a, b, d, b, e, d); else I.push(a, d, b, b, d, e); }
  // kenar kalınlığı: [dış köşe, içeri kayma] ; ic >= 0 ise köşe = es köşesi - normal * ic
  const ic = new Array(es.length).fill(0), kenar = (L, ters) => { const b = es.length; L.forEach(v => { es.push(es[v]); ic.push(0.0065); U.push(U[v * 2], U[v * 2 + 1] + 0.006); }); for (let i = 0; i < L.length - 1; i++) { const a = L[i], c = L[i + 1], d = b + i, e = b + i + 1; if (ters !== (p.yon < 0)) I.push(a, c, d, c, e, d); else I.push(a, d, c, c, d, e); } };
  const sat = r => Array.from({ length: k }, (_, c) => r * k + c); kenar(sat(m - 1), false); kenar(sat(0), true); if (!p.kapali) { kenar(Array.from({ length: m }, (_, r) => r * k), false); kenar(Array.from({ length: m }, (_, r) => r * k + k - 1), true); } return { es: Int32Array.from(es), ic: Float32Array.from(ic), U: Float32Array.from(U), I: Uint32Array.from(I), n: es.length };
}
function normaller(P, I, n, es) { const N = new Float32Array(n * 3), g = es || Int32Array.from({ length: n }, (_, i) => i), T = new Float64Array(n * 3); for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (let e = 0; e < 3; e++) { const q = g[I[t + e]] * 3; T[q] += x; T[q + 1] += y; T[q + 2] += z; } } for (let i = 0; i < n; i++) { const q = g[i] * 3, l = hypot(T[q], T[q + 1], T[q + 2]) || 1; N[i * 3] = T[q] / l; N[i * 3 + 1] = T[q + 1] / l; N[i * 3 + 2] = T[q + 2] / l; } return N; }
const ucgenler = (P, I) => { const T = new Float64Array(I.length * 3); for (let i = 0; i < I.length; i++) { T[i * 3] = P[I[i] * 3]; T[i * 3 + 1] = P[I[i] * 3 + 1]; T[i * 3 + 2] = P[I[i] * 3 + 2]; } return T; };
function tipYap(tip) {
  const t0 = Date.now(), adlar = Object.keys(ISLER).filter(a => ISLER[a].tip === tip), K = adlar.map(a => v8.deserialize(fs.readFileSync(dosya(a)))), Y = K[0], kadin = tip === 'k1', kumA = Y.par.map(kumasAg), nBed = kadin ? Y.bas[3] : Y.bw.length;      // hanımda baş ayrı ağdır
  const bI = Y.bI.filter((_, i) => { const t = floor(i / 3) * 3; return Y.bI[t] < nBed && Y.bI[t + 1] < nBed && Y.bI[t + 2] < nBed; });
  // her kare için bütün köşeler: beden + kumaşlar
  const bas = [nBed]; kumA.forEach(a => bas.push(bas[bas.length - 1] + a.n)); const n = bas[bas.length - 1], kare = (k, f) => { const P = new Float32Array(n * 3), N = new Float32Array(n * 3); P.set(k.beden[f].P.subarray(0, nBed * 3)); N.set(k.beden[f].N.subarray(0, nBed * 3)); kumA.forEach((a, q) => { const X = k.kum[f][q], o = bas[q], p = new Float32Array(a.n * 3); for (let i = 0; i < a.n; i++) for (let e = 0; e < 3; e++) p[i * 3 + e] = X[a.es[i] * 3 + e]; const g = normaller(p, a.I, a.n, a.es); for (let i = 0; i < a.n * 3; i++) { P[o * 3 + i] = p[i] - g[i] * a.ic[floor(i / 3)]; N[o * 3 + i] = g[i]; } }); return { P, N }; };
  const kareler = K.map(k => k.kum.map((_, f) => kare(k, f))), Ik = kumA.map((a, q) => a.I.map(v => v + bas[q]));
  // görünmeyen üçgenler: dışarı bakan ışınların hepsi kumaşa çarpıyorsa
  const orn = K.flatMap((k, i) => (k.kum.length > 1 ? [0, 3, 6, 9, 12, 15, 18, 21].map(f => kareler[i][f]) : [kareler[i][0]])); const gizli = (I, dis) => { const T = I.length / 3, gor = new Uint8Array(T); for (const k of orn) { const D = new Uint32Array(dis.reduce((s, a) => s + a.length, 0)); let o = 0; dis.forEach(a => { D.set(a, o); o += a.length; }); const isin = bvh(ucgenler(k.P, D)); for (let t = 0; t < T; t++) { if (gor[t]) continue; const a = I[t * 3] * 3, b = I[t * 3 + 1] * 3, c = I[t * 3 + 2] * 3, m = [0, 1, 2].map(e => (k.P[a + e] + k.P[b + e] + k.P[c + e]) / 3), N = bir([0, 1, 2].map(e => k.N[a + e] + k.N[b + e] + k.N[c + e])), X = bir(car(N, abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), Z = car(X, N); for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1.6, 1.6], [-1.6, 1.6], [1.6, -1.6], [-1.6, -1.6]]) { const d = bir([N[0] + X[0] * u + Z[0] * v, N[1] + X[1] * u + Z[1] * v, N[2] + X[2] * u + Z[2] * v]), s = isin(m[0] + N[0] * 0.002, m[1] + N[1] * 0.002, m[2] + N[2] * 0.002, d[0], d[1], d[2], 0.6, false); if (s.i < 0) { gor[t] = 1; break; } } } } return I.filter((_, i) => gor[floor(i / 3)]); };
  const bG = gizli(bI, Ik), kG = Ik.map((I, q) => { const dis = Ik.filter((_, j) => j > q && Y.par[j].ad !== 'kapak' || (Y.par[q].ad === 'izar' && j === q + 1)); return dis.length ? gizli(I, dis) : I; });
  // kumaşın altında kalan deri 14 mm içeri çekilir: hareket ederken kumaştan dışarı çıkmaz
  { const kom = Array.from({ length: nBed }, () => new Set()); for (let t = 0; t < bI.length; t += 3) for (let e = 0; e < 3; e++) { kom[bI[t + e]].add(bI[t + (e + 1) % 3]); kom[bI[t + e]].add(bI[t + (e + 2) % 3]); }
    K.forEach((k, i) => { const F = k.kum.length, w = new Float32Array(nBed), fr = F > 1 ? [0, 5, 10, 15, 20] : [0], D = new Uint32Array(Ik.reduce((s, a) => s + a.length, 0)); let o = 0; Ik.forEach(a => { D.set(a, o); o += a.length; }); w.fill(1); for (const f of fr) { const q = kareler[i][f], isin = bvh(ucgenler(q.P, D)); for (let v = 0; v < nBed; v++) { if (!w[v]) continue; const a = v * 3, s = isin(q.P[a] - q.N[a] * 0.012, q.P[a + 1] - q.N[a + 1] * 0.012, q.P[a + 2] - q.N[a + 2] * 0.012, q.N[a], q.N[a + 1], q.N[a + 2], 0.10, false); if (s.i < 0) w[v] = 0; } }
      for (let tur = 0; tur < 2; tur++) { const y = Float32Array.from(w); for (let v = 0; v < nBed; v++) { let s = w[v]; for (const b of kom[v]) s = min(s, w[b]); y[v] = min(w[v], (s + w[v]) / 2); } w.set(y); }
      for (let f = 0; f < F; f++) { const q = kareler[i][f]; for (let v = 0; v < nBed; v++) for (let e = 0; e < 3; e++) q.P[v * 3 + e] -= q.N[v * 3 + e] * 0.014 * w[v]; } }); }
  // ayrıntı düzeyleri (köşeler ortak)
  const o0 = kareler[0][6].P, sirala = I => Array.from(I), topT = kG.reduce((s, a) => s + a.length / 3, 0), LOD = []; let sonB = sirala(bG), sonK = kG.map(sirala); for (const [hb, hk] of [[kadin ? 700 : 2300, kadin ? 3600 : 4300], [kadin ? 160 : 520, kadin ? 900 : 1000], [kadin ? 40 : 130, kadin ? 210 : 230]]) { sonB = kaba(o0, sonB, min(hb, sonB.length / 3), { esnek: 2 }); sonK = sonK.map((I, q) => kaba(o0, I, max(12, round(hk * kG[q].length / 3 / topT)), { esnek: 2 })); LOD.push([sonB, ...sonK].flat()); }
  // köşe sırası: uzak modelinkiler önce
  const yeni = new Int32Array(n).fill(-1), sira = [], sinir = []; for (const l of [2, 1, 0]) { for (const v of LOD[l]) if (yeni[v] < 0) { yeni[v] = sira.length; sira.push(v); } sinir[l] = sira.length; } const m = sira.length;
  // malzeme, desen yeri, kol payı
  const mal = new Uint8Array(m), U = new Float32Array(m * 2), kol = new Float32Array(n * 3), kp = L => { let a = 0, b = 0, c = 0; for (const [k, w] of L) { if (k === 10) a += w; if (k === 11) { a += w; b += w; } if (k === 22) { a += w; b += w; c += w * 0.5; } if (k === 12) { a += w; b += w; c += w; } if (k === 9) a += w * 0.45; } return [a, b, c]; };
  for (let i = 0; i < nBed; i++) kol.set(kp(Y.bw[i]), i * 3); const g0 = kareler[0][0]; { const iz = new Izgara(Y.bw.length); const bp = Float64Array.from(Y.beden[0].P); iz.kur(bp, Y.bw.length); for (let i = nBed; i < n; i++) { const b = iz.yakin(bp, g0.P[i * 3], g0.P[i * 3 + 1], g0.P[i * 3 + 2], 0.0060); if (b >= 0 && tip !== 'e1') { const d = hypot(g0.P[i * 3] - bp[b * 3], g0.P[i * 3 + 1] - bp[b * 3 + 1], g0.P[i * 3 + 2] - bp[b * 3 + 2]), s = yum(0.075, 0.015, d), q = kp(Y.bw[b]); kol.set(q.map(v => v * s), i * 3); } } for (let tur = 0; tur < 14; tur++) { const T = new Float32Array(n * 3), S = new Float32Array(n); for (const I of Ik) for (let t = 0; t < I.length; t += 3) for (let e = 0; e < 3; e++) { const a = I[t + e], b = I[t + (e + 1) % 3]; for (let q = 0; q < 3; q++) { T[a * 3 + q] += kol[b * 3 + q]; T[b * 3 + q] += kol[a * 3 + q]; } S[a]++; S[b]++; } for (let i = nBed; i < n; i++) if (S[i]) for (let q = 0; q < 3; q++) kol[i * 3 + q] = 0.5 * kol[i * 3 + q] + 0.5 * T[i * 3 + q] / S[i]; } }
  const aM = new Uint8Array(m * 4), rest = Y.bRest; sira.forEach((v, i) => { let q = -1; if (v >= nBed) { q = 0; while (v >= bas[q + 1]) q++; mal[i] = Y.par[q].mal; U[i * 2] = kumA[q].U[(v - bas[q]) * 2]; U[i * 2 + 1] = kumA[q].U[(v - bas[q]) * 2 + 1]; } else { mal[i] = kadin && rest[v * 3 + 1] < 0.4 ? 6 : 0; U[i * 2] = rest[v * 3] * 3; U[i * 2 + 1] = rest[v * 3 + 1] * 3; } for (let e = 0; e < 3; e++) aM[i * 4 + e] = round(kis(kol[v * 3 + e], 0, 1) * 255); });
  // ortam ışığı payı: kendi bedeninin ve yerin gölgelemesi (iki kare ortalaması)
  const aoYap = ks => { const ao = new Float32Array(m); for (const k of ks) { const isin = bvh(ucgenler(k.P, Uint32Array.from(LOD[0]))); sira.forEach((v, i) => { const N = [k.N[v * 3], k.N[v * 3 + 1], k.N[v * 3 + 2]], X = bir(car(N, abs(N[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), Z = car(X, N), p = [k.P[v * 3] + N[0] * 0.006, k.P[v * 3 + 1] + N[1] * 0.006, k.P[v * 3 + 2] + N[2] * 0.006]; let s = 0; for (let r = 0; r < NR; r += 2) { const d = YON[r], x = X[0] * d[0] + Z[0] * d[1] + N[0] * d[2], y = X[1] * d[0] + Z[1] * d[1] + N[1] * d[2], z = X[2] * d[0] + Z[2] * d[1] + N[2] * d[2], h = isin(p[0], p[1], p[2], x, y, z, 1.2, false); if (h.i < 0) s++; else s += 0.10 + 0.25 * min(1, h.t / 0.5); } ao[i] += s / (NR / 2) / ks.length; }); } return Uint8Array.from(ao, v => round(kis(v, 0, 1) * 255)); };
  const aC = new Uint8Array(m * 4); for (let i = 0; i < m; i++) { aC[i * 4] = mal[i]; }
  // köşe yerleri: 1/8000 m adımla; normal iki bayta sıkışır
  const klip = K.map((k, i) => { const F = k.kum.length, D = new Int16Array(F * m * 4); for (let f = 0; f < F; f++) sira.forEach((v, j) => { const q = kareler[i][f], o = (f * m + j) * 4; for (let e = 0; e < 3; e++) D[o + e] = round(q.P[v * 3 + e] * 8000 * (e === 1 ? 1 : 1)) ; let nx = q.N[v * 3], ny = q.N[v * 3 + 1], nz = q.N[v * 3 + 2]; const s = abs(nx) + abs(ny) + abs(nz) || 1; nx /= s; ny /= s; nz /= s; let ox = nx, oy = ny; if (nz < 0) { ox = (1 - abs(ny)) * (nx < 0 ? -1 : 1); oy = (1 - abs(nx)) * (ny < 0 ? -1 : 1); } D[o + 3] = ((round((ox * 0.5 + 0.5) * 255) & 255) | ((round((oy * 0.5 + 0.5) * 255) & 255) << 8)) << 16 >> 16; }); return { ad: k.ad.slice(2), kare: F, T: k.T, L: k.L, ao: aoYap(F > 1 ? [0, 6, 12, 18].map(f => kareler[i][f]) : [kareler[i][0]]), D, kemik: Float32Array.from(k.kemik.flatMap(b => [b.R[0], b.R[1], b.R[2], b.P[0], b.R[3], b.R[4], b.R[5], b.P[1], b.R[6], b.R[7], b.R[8], b.P[2], ...b.S, 0, ...b.E, 0])) }; });
  fs.writeFileSync(dosya('tip-' + tip), v8.serialize({ ad: tip, n: m, U, C: aC, M: aM, lod: LOD.map(L => Uint16Array.from(L.map(v => yeni[v]))), klip }));
  console.log('tip', tip, ((Date.now() - t0) / 1000).toFixed(1) + ' sn', 'köşe', m, sinir.join('/'), 'üçgen', LOD.map(l => l.length / 3).join('/'), 'gizli beden', ((1 - bG.length / bI.length) * 100).toFixed(0) + '%');
}

// ================= Başlar =================
const S_ = 'SahteHaydut', BASLAR = [
  { ad: 'e0', p: [[S_, 'bas0', 0], [S_, 'gozler', 3], [S_, 'sac_kisa', 2], [S_, 'sakal_top', 2], [S_, 'biyik_orta', 2]] },
  { ad: 'e1', p: [[S_, 'bas4', 0], [S_, 'gozler', 3], [S_, 'sakal_gur', 2], [S_, 'biyik_orta', 2]] },
  { ad: 'e2', p: [[S_, 'bas8', 0], [S_, 'gozler', 3], [S_, 'sac_kisa', 2]] },
  { ad: 'e3', p: [[S_, 'bas3', 0], [S_, 'gozler', 3], [S_, 'sac_yan', 2], [S_, 'sakal_top', 2], [S_, 'biyik_orta', 2]] },
  { ad: 'k0', kadin: 1, p: [[S_, 'bas2', 0], [S_, 'gozler', 3]] }, { ad: 'k1', kadin: 1, p: [[S_, 'bas9', 0], [S_, 'gozler', 3]] }];
function basYap() {
  const t0 = Date.now(), o = BASLAR.map(b => {
    const P = [], N = [], mal = [], paylar = []; for (const [kl, ad, ml] of b.p) for (const q of v8oku(kl, ad)) { const bs = P.length / 3; for (const v of q.m.P) P.push(v); for (const v of q.m.N) N.push(v); for (let i = 0; i < q.m.P.length / 3; i++) mal.push(ml); let I = Array.from(q.m.I, v => v + bs); if (b.kadin && ml === 0) I = I.filter((_, i) => { const t = floor(i / 3) * 3; return [0, 1, 2].some(e => { const v = I[t + e] * 3; return P[v + 2] > 0.018 && P[v + 1] > 1.56 && P[v + 1] < 1.775; }); }); paylar.push([ml, I]); }
    const yuz = (x, y, z) => (z > 0.05 && y > 1.60 && y < 1.73 ? 5 : 1), LOD = []; let son = paylar.map(p => p[1]); const T = son.map(I => I.length / 3); for (const [hy, hs, hg] of [[1700, 520, 160], [360, 110, 16], [70, 24, 0]]) { son = son.map((I, i) => { const ml = paylar[i][0], h = ml === 0 ? hy : ml === 3 ? hg : hs; return h ? kaba(P, I, min(h, T[i]), { esnek: 2, W: yuz }) : []; }); LOD.push(son.flat()); }
    const yeni = new Map(), sira = []; for (const l of [2, 1, 0]) for (const v of LOD[l]) if (!yeni.has(v)) { yeni.set(v, sira.length); sira.push(v); } const n = sira.length, isin = bvh(ucgenler(P, Uint32Array.from(LOD[0]))), C = new Uint8Array(n * 4), pP = new Int16Array(n * 4);
    sira.forEach((v, i) => { const N0 = bir([N[v * 3], N[v * 3 + 1], N[v * 3 + 2]]), X = bir(car(N0, abs(N0[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), Z = car(X, N0); let s = 0; for (let r = 0; r < NR; r += 2) { const d = YON[r], x = X[0] * d[0] + Z[0] * d[1] + N0[0] * d[2], y = X[1] * d[0] + Z[1] * d[1] + N0[1] * d[2], z = X[2] * d[0] + Z[2] * d[1] + N0[2] * d[2], h = isin(P[v * 3] + N0[0] * 0.003, P[v * 3 + 1] + N0[1] * 0.003, P[v * 3 + 2] + N0[2] * 0.003, x, y, z, 0.5, false); if (h.i < 0) s += y < -0.3 && P[v * 3 + 1] < 1.62 ? 0.5 : 1; else s += 0.15; } C[i * 4] = mal[v]; C[i * 4 + 1] = round(kis(s / (NR / 2), 0, 1) * 255); for (let e = 0; e < 3; e++) pP[i * 4 + e] = round(P[v * 3 + e] * 8000); let [nx, ny, nz] = N0; const q = abs(nx) + abs(ny) + abs(nz); nx /= q; ny /= q; nz /= q; let ox = nx, oy = ny; if (nz < 0) { ox = (1 - abs(ny)) * (nx < 0 ? -1 : 1); oy = (1 - abs(nx)) * (ny < 0 ? -1 : 1); } pP[i * 4 + 3] = ((round((ox * 0.5 + 0.5) * 255) & 255) | ((round((oy * 0.5 + 0.5) * 255) & 255) << 8)) << 16 >> 16; });
    console.log('baş', b.ad, 'köşe', n, 'üçgen', LOD.map(l => l.length / 3).join('/')); return { ad: b.ad, kadin: !!b.kadin, n, P: pP, C, lod: LOD.map(L => Uint16Array.from(L.map(v => yeni.get(v)))) };
  }); fs.writeFileSync(dosya('baslar'), v8.serialize(o)); console.log('başlar', ((Date.now() - t0) / 1000).toFixed(1) + ' sn');
}
// ================= Tek dosya =================
// Sıkışsın diye: her sayı önceki kareden farkı olarak, düşük ve yüksek baytları ayrı ayrı yazılır
function sik(D, n, F) { const o = new Uint8Array(D.length * 2), T = D.length; let y = 0; for (let e = 0; e < 4; e++) for (let i = 0; i < n; i++) for (let f = 0; f < F; f++) { const a = D[(f * n + i) * 4 + e]; let p; if (e === 3) p = 0; else p = f > 1 ? 2 * D[((f - 1) * n + i) * 4 + e] - D[((f - 2) * n + i) * 4 + e] : f ? D[((f - 1) * n + i) * 4 + e] : i ? D[(i - 1) * 4 + e] : 0; const v = e === 3 ? a & 65535 : (((a - p) << 1) ^ ((a - p) << 16 >> 31)) & 0x1ffff; o[y] = v & 255; o[T + y] = (v >> 8) & 255; y++; } return o; }
function yaz() {
  const bas = { tip: [], baslar: [], J: Array.from(J0.bas) }, V = []; let y = 0; const ekle = a => { const b = Buffer.from(a.buffer, a.byteOffset, a.byteLength), o = y; V.push(b); y += b.length; const k = (4 - y % 4) % 4; if (k) { V.push(Buffer.alloc(k)); y += k; } return [o, a.length]; };
  for (const t of ['e1', 'e2', 'k1']) { const d = v8.deserialize(fs.readFileSync(dosya('tip-' + t))); bas.tip.push({ ad: t, n: d.n, U: ekle(Int16Array.from(d.U, v => round(v * 4000))), C: ekle(d.C), M: ekle(d.M), lod: d.lod.map(ekle), klip: d.klip.map(k => ({ ad: k.ad, kare: k.kare, T: k.T, L: k.L, ao: ekle(k.ao), D: ekle(sik(k.D, d.n, k.kare)), kemik: ekle(k.kemik) })) }); }
  for (const b of v8.deserialize(fs.readFileSync(dosya('baslar')))) bas.baslar.push({ ad: b.ad, kadin: b.kadin, n: b.n, P: ekle(b.P), C: ekle(b.C), lod: b.lod.map(ekle) });
  let j = Buffer.from(JSON.stringify(bas)); while ((j.length + 4) % 4) j = Buffer.concat([j, Buffer.from(' ')]); const u = Buffer.alloc(4); u.writeUInt32LE(j.length); const o = Buffer.concat([u, j, ...V]); fs.writeFileSync(path.join(KOK, 'android', 'assets', '3b', 'insan.bin'), o); console.log('yazıldı insan.bin', (o.length / 1024).toFixed(0), 'KB, sıkışınca', (require('zlib').deflateRawSync(o).length / 1024).toFixed(0), 'KB');
}
const kos = a => new Promise(ok => { const c = spawn(process.execPath, [__filename, ...a], { stdio: ['ignore', 'pipe', 'pipe'] }); let s = ''; c.stdout.on('data', d => { s += d; }); c.stderr.on('data', d => { s += d; }); c.on('close', k => { console.log((k ? 'HATA ' : '') + s.trim().slice(0, 1200)); ok(!k); }); });
async function ana(ist) {
  const N = max(3, min(10, os.cpus().length - 4)), sira = (ist.length ? ist : Object.keys(ISLER)).map(a => ['is', a]); let iyi = true; const isci = L => Promise.all(Array.from({ length: N }, async () => { while (L.length) iyi = await kos(L.shift()) && iyi; }));
  await isci(sira); if (!iyi) process.exit(1); await isci([...['e1', 'e2', 'k1'].map(t => ['tip', t]), ['bas']]); if (!iyi) process.exit(1); yaz();
}
if (require.main === module) { const [k, ...a] = process.argv.slice(2); if (k === 'is') isYap(a[0]); else if (k === 'tip') tipYap(a[0]); else if (k === 'bas') basYap(); else if (k === 'yaz') yaz(); else ana(k ? [k, ...a] : []); }
module.exports = { motor, yuruyus, durus, giydir, bedenKur };
