'use strict';
// =============================================================
// ŞEKİL ÜRETİCİ - yapıları köşe köşe kuran yardımcılar (tarayıcıda da Node'da da çalışır)
// Malzeme: { k: doku katmanı, r: [r,g,b] doğrusal renk, p: pürüz, m: metal mi, e: ışıma türü, o: metre başına doku tekrarı }
// Köşe kanalları: aC = renk (karekök) + pürüz, aM = katman/metal, ışıma, kapanma (ortam ışığı), lamba ışığı
// =============================================================
class Ag {
  constructor() { this.P = []; this.N = []; this.U = []; this.C = []; this.M = []; this.I = []; this.T = null; this.mal = null; this.kap = 1; }
  // --- dönüşüm yığını (konum + düşey dönme + ölçek) ---
  don(x, y, z, aci = 0, ol = 1, f) { const e = this.T, c = Math.cos(aci), s = Math.sin(aci); this.T = { x, y, z, c, s, ol, ust: e }; f(this); this.T = e; return this; }
  _uyg(p, yon) {
    for (let t = this.T; t; t = t.ust) { let [x, y, z] = p; if (!yon) { x *= t.ol; y *= t.ol; z *= t.ol; } p = [t.c * x + t.s * z, y, -t.s * x + t.c * z]; if (!yon) { p[0] += t.x; p[1] += t.y; p[2] += t.z; } }
    return p;
  }
  nok(x, y, z, nx, ny, nz, u = 0, v = 0) {
    const m = this.mal, p = this._uyg([x, y, z]), n = this._uyg([nx, ny, nz], true), i = this.P.length / 3;
    this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2]); const o = m.o || 1; this.U.push(u * o, v * o);
    this.C.push(Math.sqrt(m.r[0]) * 255, Math.sqrt(m.r[1]) * 255, Math.sqrt(m.r[2]) * 255, (m.p ?? 0.5) * 255);
    this.M.push((m.k || 0) + (m.m ? 128 : 0), m.e || 0, this.kap * 255, 0);
    return i;
  }
  ucg(a, b, c) { this.I.push(a, b, c); }
  dort(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
  // Düzlem parça: köşe o, kenarlar a ve b (vektör), bölme nu x nv; normal = a x b. Doku ölçüsü metre.
  levha(o, a, b, nu = 1, nv = 1, uv0 = [0, 0], ters = false) {
    const la = Math.hypot(...a), lb = Math.hypot(...b); let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; const l = Math.hypot(...n) || 1; n = n.map(x => x / l * (ters ? -1 : 1));
    const b0 = this.P.length / 3;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const s = i / nu, t = j / nv; this.nok(o[0] + a[0] * s + b[0] * t, o[1] + a[1] * s + b[1] * t, o[2] + a[2] * s + b[2] * t, n[0], n[1], n[2], uv0[0] + la * s, uv0[1] + lb * t); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b0 + j * (nu + 1) + i; ters ? this.dort(q, q + nu + 1, q + nu + 2, q + 1) : this.dort(q, q + 1, q + nu + 2, q + nu + 1); }
    return this;
  }
  // Kutu: köşeden köşeye. yuz: çizilecek yüzler ('+x-x+y-y+z-z'), b: metre başına en az bölme
  kutu(x0, y0, z0, x1, y1, z1, yuz = '+x-x+y-y+z-z', b = 0) {
    const X = x1 - x0, Y = y1 - y0, Z = z1 - z0, n = d => b ? Math.max(1, Math.round(d * b)) : 1;
    if (yuz.includes('+z')) this.levha([x0, y0, z1], [X, 0, 0], [0, Y, 0], n(X), n(Y), [x0, y0]);
    if (yuz.includes('-z')) this.levha([x1, y0, z0], [-X, 0, 0], [0, Y, 0], n(X), n(Y), [-x1, y0]);
    if (yuz.includes('+x')) this.levha([x1, y0, z1], [0, 0, -Z], [0, Y, 0], n(Z), n(Y), [-z1, y0]);
    if (yuz.includes('-x')) this.levha([x0, y0, z0], [0, 0, Z], [0, Y, 0], n(Z), n(Y), [z0, y0]);
    if (yuz.includes('+y')) this.levha([x0, y1, z1], [X, 0, 0], [0, 0, -Z], n(X), n(Z), [x0, -z1]);
    if (yuz.includes('-y')) this.levha([x0, y0, z0], [X, 0, 0], [0, 0, Z], n(X), n(Z), [x0, z0]);
    return this;
  }
  // Pahlı kutu: kenarları ışık alsın diye köşeler kırık (metre)
  pahli(x0, y0, z0, x1, y1, z1, p = 0.02) {
    const c = [(x0 + x1) / 2, (z0 + z1) / 2], hx = (x1 - x0) / 2, hz = (z1 - z0) / 2;
    const h = (e, y) => [[-hx + e, y, hz], [hx - e, y, hz], [hx, y, hz - e], [hx, y, -hz + e], [hx - e, y, -hz], [-hx + e, y, -hz], [-hx, y, -hz + e], [-hx, y, hz - e]];
    this.don(c[0], 0, c[1], 0, 1, () => { this.halka([h(p, y0), h(p, y1 - p)]); const u = h(p, y1 - p), q = u.map(([x, , z]) => [x - Math.sign(x) * p * 0.8, y1, z - Math.sign(z) * p * 0.8]); this.halka([u, q]); this.cokgen(q, [0, 1, 0]); });
    return this;
  }
  // Kapalı halkaları birbirine bağla (düz gölgeli yüzler)
  halka(H) {
    const n = H[0].length;
    for (let k = 0; k + 1 < H.length; k++) { let u = 0; for (let i = 0; i < n; i++) { const a = H[k][i], b = H[k][(i + 1) % n], c = H[k + 1][(i + 1) % n], d = H[k + 1][i], w = Math.hypot(b[0] - a[0], b[2] - a[2]); this.yuz([a, b, c, d], [[u, a[1]], [u + w, b[1]], [u + w, c[1]], [u, d[1]]]); u += w; } }
    return this;
  }
  yuz(K, uv) {   // 3 ya da 4 köşeli düz yüz
    const [a, b, c] = K, d = K[3] || a, e1 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], e2 = K.length > 3 ? [d[0] - b[0], d[1] - b[1], d[2] - b[2]] : [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
    const s = K.length > 3 ? 1 : 1; let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; if (K.length === 3) { const f = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; n = [f[1] * e1[2] - f[2] * e1[1], f[2] * e1[0] - f[0] * e1[2], f[0] * e1[1] - f[1] * e1[0]]; }
    const l = Math.hypot(...n) || 1; n = n.map(x => x / l * s);
    const q = K.map((k, i) => this.nok(k[0], k[1], k[2], n[0], n[1], n[2], uv ? uv[i][0] : k[0], uv ? uv[i][1] : k[2]));
    K.length > 3 ? this.dort(...q) : this.ucg(...q); return this;
  }
  cokgen(K, n) { const q = K.map(k => this.nok(k[0], k[1], k[2], n[0], n[1], n[2], k[0], Math.abs(n[1]) > 0.5 ? k[2] : k[1])); for (let i = 1; i + 1 < q.length; i++) this.ucg(q[0], q[i], q[i + 1]); return this; }
  // Torna: profil [[r, y], …] y ekseni etrafında döner. yum: bu açıdan (derece) yumuşak kırıklar düzleşmez. sek: bölme, a0-a1: yay
  torna(prof, sek = 24, { yum = 38, a0 = 0, a1 = Math.PI * 2, uo = 1, kose = false } = {}) {
    const n = prof.length, yn = []; for (let i = 0; i + 1 < n; i++) { const dr = prof[i + 1][0] - prof[i][0], dy = prof[i + 1][1] - prof[i][1], l = Math.hypot(dr, dy) || 1; yn.push([dy / l, -dr / l]); }
    const es = Math.cos(yum * Math.PI / 180); let vv = 0;
    for (let i = 0; i + 1 < n; i++) {
      const a = prof[i], b = prof[i + 1], N = yn[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue;
      const na = i > 0 && N[0] * yn[i - 1][0] + N[1] * yn[i - 1][1] > es ? [N[0] + yn[i - 1][0], N[1] + yn[i - 1][1]] : N, nb = i + 2 < n && N[0] * yn[i + 1][0] + N[1] * yn[i + 1][1] > es ? [N[0] + yn[i + 1][0], N[1] + yn[i + 1][1]] : N;
      const L1 = Math.hypot(...na), L2 = Math.hypot(...nb), rr = Math.max(a[0], b[0]);
      if (kose) { for (let s = 0; s < sek; s++) { const q = [s, s + 1].map(t => a0 + (a1 - a0) * t / sek), pt = (r, y, t) => [Math.sin(t) * r, y, Math.cos(t) * r]; const w = 2 * rr * Math.sin((q[1] - q[0]) / 2); this.yuz([pt(a[0], a[1], q[0]), pt(a[0], a[1], q[1]), pt(b[0], b[1], q[1]), pt(b[0], b[1], q[0])], [[s * w, vv], [s * w + w, vv], [s * w + w, vv + l], [s * w, vv + l]]); } vv += l; continue; }
      const b0 = this.P.length / 3;
      for (let s = 0; s <= sek; s++) { const t = a0 + (a1 - a0) * s / sek, S = Math.sin(t), C = Math.cos(t), u = t * rr * uo; this.nok(S * a[0], a[1], C * a[0], S * na[0] / L1, na[1] / L1, C * na[0] / L1, u, vv); this.nok(S * b[0], b[1], C * b[0], S * nb[0] / L2, nb[1] / L2, C * nb[0] / L2, u, vv + l); }
      for (let s = 0; s < sek; s++) { const q = b0 + s * 2; this.dort(q, q + 2, q + 3, q + 1); }
      vv += l;
    }
    return this;
  }
  // Kemerli duvar: x 0..w, y 0..h, ön yüz z=0 (dışa +z), kalınlık d geriye. açıklık xl..xr, kemer eğrisi f(x) (üst sınır).
  // on/arka: ön ve arka yüz çizilsin mi; ns: kemer bölmesi; mi: kemer içi malzemesi
  kemer({ w, h, d, xl, xr, f, ns = 16, on = true, arka = true, mi, yb = 0, yatay = 3, ust = 3 }) {
    const X = []; for (let i = 0; i <= ns; i++) { const t = i / ns; X.push(xl + (xr - xl) * (0.5 - 0.5 * Math.cos(Math.PI * t))); }
    const yuzler = (z, s) => {
      const n = [0, 0, s], el = (x0, x1, y0a, y0b, y1, nx, ny) => { const b0 = this.P.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const a = i / nx, x = x0 + (x1 - x0) * a, yy = y0a + (y0b - y0a) * a, y = yy + (y1 - yy) * j / ny; this.nok(x, y, z, ...n, x * s, y); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = b0 + j * (nx + 1) + i; s > 0 ? this.dort(q, q + 1, q + nx + 2, q + nx + 1) : this.dort(q, q + nx + 1, q + nx + 2, q + 1); } };
      if (xl > 0) el(0, xl, yb, yb, h, 1, yatay * 2); if (xr < w) el(xr, w, yb, yb, h, 1, yatay * 2);
      for (let i = 0; i < ns; i++) el(X[i], X[i + 1], f(X[i]), f(X[i + 1]), h, 1, ust);
    };
    if (on) yuzler(0, 1); if (arka) yuzler(-d, -1);
    const e = this.mal; if (mi) this.mal = mi;
    // kemer içi (intrados) ve ayak iç yüzleri: normaller açıklığa bakar
    const K = [[xl, yb]]; const y0 = f(xl); for (let i = 0; i <= ns; i++) K.push([X[i], f(X[i])]); K.push([xr, yb]);
    const NN = K.map((k, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(K.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; });
    NN[0] = [1, 0]; NN[1] = [1, 0]; NN[K.length - 2] = [-1, 0]; NN[K.length - 1] = [-1, 0];
    let u = 0; const b0 = this.P.length / 3, nz = 2;
    K.forEach((k, i) => { if (i) u += Math.hypot(k[0] - K[i - 1][0], k[1] - K[i - 1][1]); for (let j = 0; j <= nz; j++) this.nok(k[0], k[1], -d * j / nz, NN[i][0], NN[i][1], 0, u, d * j / nz); });
    for (let i = 0; i + 1 < K.length; i++) for (let j = 0; j < nz; j++) { const q = b0 + i * (nz + 1) + j; this.dort(q, q + 1, q + nz + 2, q + nz + 1); }
    this.mal = e; return this;
  }
  // Kalınlığı olan düz kesme (dendan, plaka): K = [[x,y],…] saat yönünün tersine, z 0..-d
  kesme(K, d, z = 0, sim = false) {   // sim: sağ-sol simetrik ve girintili şekil (dendan) → yatay dilimlerle örülür
    if (sim) { const n = K.length, m = n / 2 | 0; for (let i = 0; i < m; i++) { const l0 = K[(n - i) % n], r0 = K[i + 1], l1 = K[n - i - 1], r1 = K[i + 2] || K[m + 1]; for (const s of [1, -1]) { const zz = s > 0 ? z : z - d, q = [l0, r0, r1, l1].map(k => [k[0], k[1], zz]); if (i === m - 1) this.yuz(s > 0 ? [q[0], q[1], q[2]] : [q[1], q[0], q[2]]); else this.yuz(s > 0 ? q : [q[1], q[0], q[3], q[2]]); } } }
    else { this.cokgen(K.map(k => [k[0], k[1], z]), [0, 0, 1]); this.cokgen([...K].reverse().map(k => [k[0], k[1], z - d]), [0, 0, -1]); }
    for (let i = 0; i < K.length; i++) { const a = K[i], b = K[(i + 1) % K.length]; this.yuz([[a[0], a[1], z - d], [b[0], b[1], z - d], [b[0], b[1], z], [a[0], a[1], z]]); }
    return this;
  }
  boru(a, b, r, sek = 8) {   // iki nokta arası silindir
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), z = d.map(x => x / l), y = Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    let x = [y[1] * z[2] - y[2] * z[1], y[2] * z[0] - y[0] * z[2], y[0] * z[1] - y[1] * z[0]]; const lx = Math.hypot(...x); x = x.map(q => q / lx); const w = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const b0 = this.P.length / 3;
    for (let s = 0; s <= sek; s++) { const t = s / sek * Math.PI * 2, c = Math.cos(t), i = Math.sin(t), n = [0, 1, 2].map(e => x[e] * c + w[e] * i); for (const [p, v] of [[a, 0], [b, l]]) this.nok(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r, n[0], n[1], n[2], t * r, v); }
    for (let s = 0; s < sek; s++) { const q = b0 + s * 2; this.dort(q, q + 2, q + 3, q + 1); }
    return this;
  }
  bitir() {
    const n = this.P.length / 3, N = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) { const l = Math.hypot(this.N[i * 3], this.N[i * 3 + 1], this.N[i * 3 + 2]) || 1; for (let e = 0; e < 3; e++) N[i * 4 + e] = Math.round(this.N[i * 3 + e] / l * 127); }
    return { P: new Float32Array(this.P), N, U: new Float32Array(this.U), C: Uint8Array.from(this.C, x => Math.max(0, Math.min(255, Math.round(x)))), M: Uint8Array.from(this.M, x => Math.max(0, Math.min(255, Math.round(x)))), I: n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I) };
  }
}
// Sivri (iki merkezli) kemer eğrisi: x -> üst sınır yüksekliği. ob: üzengi yüksekliği, yk: kemer yüksekliği
const sivriKemer = (xl, xr, ob, yk) => { const c = (xl + xr) / 2, a = (xr - xl) / 2, R = (a * a + yk * yk) / (2 * a); return x => { const t = Math.min(a, Math.abs(x - c)), k = R - a; return ob + Math.sqrt(Math.max(0, R * R - (t + k) * (t + k))); }; };
if (typeof module === 'object' && module && module.exports) module.exports = { Ag, sivriKemer };
