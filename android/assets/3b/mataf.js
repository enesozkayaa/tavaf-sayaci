'use strict';
// =============================================================
// MATAF - Kâbe, Hatîm, Makâm-ı İbrâhîm, revaklar, yeni mataf binası, minareler ve saat kulesi
// Ölçüler: uydu görüntüsü + yayımlanmış ölçüler (metre). Eksen: x = doğu, y = yukarı, z = güney.
// =============================================================
const Mataf = (() => {
  const S = typeof require === 'function' && typeof module === 'object' ? require('./sekil.js') : { Ag, sivriKemer };
  // ---------- Malzemeler ----------
  const MAL = {
    duvar: { k: 1, r: [0.70, 0.685, 0.645], p: 0.46, o: 0.5 }, mermer: { r: [0.76, 0.75, 0.72], p: 0.32 }, oyma: { k: 2, r: [0.72, 0.70, 0.655], p: 0.55, o: 1 / 1.5 },
    tas: { k: 3, r: [0.47, 0.375, 0.265], p: 0.8, o: 1 / 2.4 }, tasDuz: { r: [0.50, 0.405, 0.29], p: 0.75 }, kafes: { k: 4, r: [0.66, 0.64, 0.60], p: 0.5, o: 1 / 1.1 },
    altin: { r: [1.0, 0.70, 0.28], p: 0.24, m: 1 }, altinK: { k: 8, r: [1.0, 0.70, 0.28], p: 0.3, m: 1, o: 1 / 0.6 }, gumus: { r: [0.95, 0.94, 0.91], p: 0.42, m: 0.26 },
    kara: { r: [0.018, 0.014, 0.013], p: 0.18 }, granit: { k: 3, r: [0.27, 0.265, 0.255], p: 0.62, o: 1 / 1.7 }, siyahG: { r: [0.035, 0.04, 0.038], p: 0.14 },
    ic: { k: 1, r: [0.58, 0.56, 0.52], p: 0.5, o: 0.4 }, kubbe: { r: [0.80, 0.79, 0.76], p: 0.5 }, koyu: { r: [0.05, 0.046, 0.042], p: 0.7 },
    lamba: { r: [0.9, 0.9, 0.9], p: 0.4, e: 1 }, sicak: { r: [0.95, 0.85, 0.7], p: 0.4, e: 2 }, projektor: { r: [0.85, 0.85, 0.85], p: 0.3, e: 3 }, metal: { r: [0.62, 0.62, 0.62], p: 0.4, m: 1 },
    yesil: { r: [0.02, 0.10, 0.05], p: 0.35 }, fener: { r: [0.25, 0.55, 0.32], p: 0.2, e: 4 },
    otel: { k: 7, r: [0.50, 0.415, 0.315], p: 0.6, e: 6, o: 1 / 26 }, otelKoyu: { k: 7, r: [0.38, 0.34, 0.29], p: 0.55, e: 6, o: 1 / 26 }, otelDuz: { r: [0.54, 0.46, 0.355], p: 0.7 }, cati: { r: [0.16, 0.25, 0.22], p: 0.5 }, saat: { r: [0.8, 0.8, 0.78], p: 0.5, e: 5 }, saatCerceve: { r: [0.42, 0.33, 0.18], p: 0.45, e: 7 },
    dag: { k: 6, r: [0.30, 0.245, 0.19], p: 0.95, o: 1 / 60 }
  };

  // ---------- Kâbe köşeleri [doğu, kuzey] ----------
  const KOSE = { hacer: [7.48, -2.06], iraki: [1.01, 7.63], sami: [-7.56, 2.21], yemani: [-0.93, -7.78] };
  // Duvarlar (dışarıdan bakınca soldan sağa): 0 kapı, 1 Hatîm, 2 arka, 3 Rükn-i Yemânî–Hacerülesved
  const DUVAR = [['hacer', 'iraki'], ['iraki', 'sami'], ['sami', 'yemani'], ['yemani', 'hacer']].map(([a, b]) => { const A = KOSE[a], B = KOSE[b], x0 = A[0], z0 = -A[1], dx = B[0] - A[0], dz = -(B[1] - A[1]), L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L; return { x0, z0, ux, uz, nx: -uz, nz: ux, L, ad: a + '-' + b }; });
  DUVAR.forEach(d => { const mx = d.x0 + d.ux * d.L / 2, mz = d.z0 + d.uz * d.L / 2; if (d.nx * mx + d.nz * mz < 0) { d.nx = -d.nx; d.nz = -d.nz; } });
  const YUK = 13.1, ALT = 0.42;
  const nokta = (d, s, h, o = 0) => { const w = DUVAR[d]; return [w.x0 + w.ux * s + w.nx * o, h, w.z0 + w.uz * s + w.nz * o]; };
  // duvar yerel düzleminde (x sağa, y yukarı, z dışa) çizim: x ekseni duvar boyunca dışarıdan bakınca sağa
  const duvarda = (g, d, s, h, o, f) => { const w = DUVAR[d], p = nokta(d, s, h, o); g.don(p[0], p[1], p[2], Math.atan2(w.nx, w.nz), 1, f); };

  function kisve() {      // siyah örtü: her duvar ızgara; dalgalanmayı gölgelendirici yapar
    const P = [], N = [], U = [], M = [], I = [], nu = 48, nv = 40;
    DUVAR.forEach((w, d) => {
      const o = DUVAR[(d + 3) % 4], s = DUVAR[(d + 1) % 4], kos = (q) => { const x = w.nx + q.nx, z = w.nz + q.nz, l = Math.hypot(x, z), c = (w.nx * x + w.nz * z) / l; return [x / l / c, z / l / c]; }, k0 = kos(o), k1 = kos(s), b0 = P.length / 3;
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, t = u * u * (3 - 2 * u) * 0.35 + u * 0.65, sx = t * w.L, h = ALT + (YUK - ALT) * j / nv, a = Math.min(1, sx / 0.4), b = Math.min(1, (w.L - sx) / 0.4), q = a < 1 ? [k0, a] : b < 1 ? [k1, b] : [[w.nx, w.nz], 1], n = [q[0][0] * (1 - q[1]) + w.nx * q[1], q[0][1] * (1 - q[1]) + w.nz * q[1]]; P.push(w.x0 + w.ux * sx, h, w.z0 + w.uz * sx); N.push(n[0] * 80, 0, n[1] * 80, 0); U.push(sx, h); M.push(d, Math.min(255, sx / w.L * 255), 255, 0); }
      const ters = (w.uz * w.nx - w.ux * w.nz) > 0;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const q = b0 + j * (nu + 1) + i; ters ? I.push(q, q + nu + 1, q + nu + 2, q, q + nu + 2, q + 1) : I.push(q, q + 1, q + nu + 2, q, q + nu + 2, q + nu + 1); }
    });
    return { P: new Float32Array(P), N: Int8Array.from(N, x => Math.round(x)), U: new Float32Array(U), M: Uint8Array.from(M), I: new Uint16Array(I) };
  }

  const KAPI = { s: 2.95, en: 1.9, alt: 2.13, boy: 3.1 }, PERDE = { s0: 1.25, s1: 4.65, h0: 1.40, h1: 8.24 };
  function kabe() {
    const g = new S.Ag(); g.mal = MAL.granit;
    // taş gövde (örtünün açık yerlerinden görünür) ve dam
    DUVAR.forEach((w, d) => { duvarda(g, d, 0, 0, 0, () => g.levha([0, 0, 0], [w.L * (w.ux * Math.cos(Math.atan2(w.nx, w.nz)) - w.uz * Math.sin(Math.atan2(w.nx, w.nz)) > 0 ? 1 : -1), 0, 0], [0, 3.2, 0], 12, 4, [0, 0], w.ux * Math.cos(Math.atan2(w.nx, w.nz)) - w.uz * Math.sin(Math.atan2(w.nx, w.nz)) < 0)); });
    g.mal = MAL.mermer; const K = [0, 1, 2, 3].map(d => nokta(d, 0, YUK - 0.05)); g.cokgen(K[0][0] * K[1][2] - K[0][2] * K[1][0] > 0 ? K.reverse() : K, [0, 1, 0]);
    // şâzervan: örtünün bağlandığı eğimli mermer etek ve halkalar
    DUVAR.forEach((w, d) => {
      const a = Math.atan2(w.nx, w.nz), yon = w.ux * Math.cos(a) - w.uz * Math.sin(a) > 0 ? 1 : -1;
      duvarda(g, d, 0, 0, 0, () => { g.mal = MAL.mermer; const x0 = yon > 0 ? -0.42 : -w.L - 0.42, x1 = x0 + w.L + 0.84, dd = d === 1 ? 0.34 : 0.52, hh = d === 1 ? 0.24 : 0.40; g.levha([x0, 0, dd], [x1 - x0, 0, 0], [0, 0.10, 0], 14, 1); g.levha([x0, 0.10, dd], [x1 - x0, 0, 0], [0, hh - 0.10, -dd + 0.12], 14, 2); g.mal = MAL.mermer; g.levha([x0, hh, 0.12], [x1 - x0, 0, 0], [0, 0.06, -0.14], 14, 1);
        g.mal = MAL.altin; for (let i = 0; i < Math.floor(w.L / 1.05); i++) { const x = x0 + 0.42 + (i + 0.6) * w.L / Math.floor(w.L / 1.05); g.torna([[0.018, -0.045], [0.05, -0.03], [0.05, 0.03], [0.018, 0.045]], 6); g.don(x, hh - 0.06, 0.24, 0, 1, () => g.boru([-0.05, 0, 0], [0.05, 0, 0.02], 0.022, 6)); } });
    });
    // altın kapı (kabartma dokusu kisve dokusundan)
    const kw = DUVAR[0], ka = Math.atan2(kw.nx, kw.nz), kyon = kw.ux * Math.cos(ka) - kw.uz * Math.sin(ka) > 0 ? 1 : -1;
    duvarda(g, 0, KAPI.s, 0, 0, () => {
      const e = KAPI.en / 2, a = KAPI.alt, b = a + KAPI.boy; g.mal = MAL.altin;
      g.kutu(-e - 0.16, a - 0.12, -0.05, -e, b + 0.18, 0.13); g.kutu(e, a - 0.12, -0.05, e + 0.16, b + 0.18, 0.13); g.kutu(-e, b, -0.05, e, b + 0.18, 0.13); g.kutu(-e - 0.2, a - 0.2, -0.05, e + 0.2, a - 0.05, 0.2);
      g.mal = { k: 20, r: [1.0, 0.70, 0.28], p: 0.26, m: 1 }; g.levha([-e, a - 0.05, 0.04], [KAPI.en, 0, 0], [0, KAPI.boy + 0.05, 0], 1, 1); for (let i = 0; i < 4; i++) { const q = g.U.length - 8 + i * 2, x = [0, 1, 0, 1][i], y = [0, 0, 1, 1][i]; g.U[q] = (640 + x * 380) / 2048; g.U[q + 1] = (800 + (1 - y) * 620) / 2048; }
      g.mal = MAL.altin; for (const x of [-0.24, 0.24]) g.don(x, a + 1.42, 0.07, 0, 1, () => g.torna([[0.0, -0.05], [0.055, -0.03], [0.07, 0.01], [0.055, 0.05], [0, 0.07]], 10)); g.kutu(-0.3, a + 1.34, 0.04, 0.3, a + 1.46, 0.12);
    });
    // Hacerülesved: gümüş çerçeve, ortasında siyah taş (köşe açıortayına bakar)
    const kose = (d0, d1, f) => { const A = DUVAR[d0], B = DUVAR[d1], x = A.nx + B.nx, z = A.nz + B.nz, l = Math.hypot(x, z); f(Math.atan2(x, z), x / l, z / l); };
    kose(0, 3, (a, bx, bz) => { const p = nokta(0, 0, 0); g.don(p[0] - bx * 0.10, 1.32, p[2] - bz * 0.10, a, 1, () => {
      // gümüş mahfaza: kesiti [yarıçap, dışa çıkıntı]; dış kenarı köşenin iki yüzüne oturur
      const n = 36, H = [[0.132, 0.125], [0.138, 0.19], [0.155, 0.235], [0.185, 0.25], [0.215, 0.236], [0.228, 0.243], [0.30, 0.215], [0.36, 0.165], [0.385, 0.15], [0.40, 0.155], [0.425, 0.13], [0.44, 0.03]], duv = x => 0.11 - Math.sqrt(x * x + 0.002);
      const yer = (j, i) => { const [r, z] = H[j], t = i / n * 2 * Math.PI, x = Math.sin(t) * r, y = Math.cos(t) * r * 1.2, k = Math.max(0, Math.min(1, (r - 0.17) / 0.24)), w = k * k * (3 - 2 * k); return [x, y, z * (1 - w) + (duv(x) + (z - 0.03) * 0.55) * w]; }, fark = (a, b) => [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
      g.mal = MAL.gumus; const b0 = g.P.length / 3; for (let j = 0; j < H.length; j++) for (let i = 0; i < n; i++) { const q = yer(j, i), u = fark(yer(j, (i + n - 1) % n), yer(j, (i + 1) % n)), v = fark(yer(Math.max(0, j - 1), i), yer(Math.min(H.length - 1, j + 1), i)); let N = [v[1] * u[2] - v[2] * u[1], v[2] * u[0] - v[0] * u[2], v[0] * u[1] - v[1] * u[0]]; const l = Math.hypot(...N) || 1; g.nok(q[0], q[1], q[2], N[0] / l, N[1] / l, N[2] / l, q[0], q[1]); }
      for (let j = 0; j + 1 < H.length; j++) for (let i = 0; i < n; i++) { const q = b0 + j * n + i, r = b0 + j * n + (i + 1) % n; g.dort(q, r, r + n, q + n); }
      for (let i = 0; i < 18; i++) { const q = yer(7, i * 2); g.don(q[0], q[1], q[2] + 0.004, 0, 1, () => g.torna([[0, -0.012], [0.011, -0.006], [0.012, 0], [0.009, 0.008], [0, 0.012]], 6)); }      // perçinler
      g.mal = MAL.kara; const c0 = g.nok(0, 0, 0.125, 0, 0, 1), h = Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI, x = Math.sin(t) * 0.14, y = Math.cos(t) * 0.168; return g.nok(x, y, 0.145, -x * 1.6, -y * 1.6, 1); }); h.forEach((q, i) => g.ucg(c0, h[(i + 1) % n], q)); }); });
    // altınoluk: Hatîm tarafında damın kenarında
    duvarda(g, 1, DUVAR[1].L / 2, 12.78, 0, () => { g.mal = MAL.altin; const e = 0.16, L = 1.85; g.don(0, 0, 0, 0, 1, () => { const q = (z, y) => y - z * 0.09; const y0 = z => q(z, -0.12), y1 = z => q(z, 0.14);
      g.yuz([[-e, y0(0), 0], [-e, y0(L), L], [-e, y1(L), L], [-e, y1(0), 0]]); g.yuz([[e, y0(L), L], [e, y0(0), 0], [e, y1(0), 0], [e, y1(L), L]]); g.yuz([[-e, y0(0), 0], [e, y0(0), 0], [e, y0(L), L], [-e, y0(L), L]]); g.yuz([[-e + 0.03, y0(0) + 0.05, 0], [-e + 0.03, y0(L) + 0.05, L], [e - 0.03, y0(L) + 0.05, L], [e - 0.03, y0(0) + 0.05, 0]].reverse()); g.yuz([[-e, y1(L), L], [-e, y1(0), 0], [-e + 0.03, y1(0), 0], [-e + 0.03, y1(L), L]].reverse()); g.yuz([[e - 0.03, y1(L), L], [e - 0.03, y1(0), 0], [e, y1(0), 0], [e, y1(L), L]].reverse());
      g.kesme([[-0.21, y0(L) - 0.42], [0, y0(L) - 0.62], [0.21, y0(L) - 0.42], [0.24, y1(L) + 0.05], [-0.24, y1(L) + 0.05]], 0.03, L + 0.02); }); g.kutu(-0.3, -0.25, -0.02, 0.3, 0.24, 0.07); });
    return g.bitir();
  }

  // ---------- Hatîm (Hicr-i İsmail) ----------
  const hw = DUVAR[1], HO = nokta(1, hw.L / 2, 0), HA = Math.atan2(hw.nx, hw.nz), HATIM = { a: 5.45, b: 6.90, bos: 2.29, en: 1.5, yuk: 1.31 };
  function hatim() {
    const g = new S.Ag(), { a, b, bos, en, yuk } = HATIM, n = 44, yol = Array.from({ length: n + 1 }, (_, i) => { const t = Math.PI * i / n; return [Math.cos(t) * a, bos + Math.sin(t) * b]; });
    g.don(HO[0], 0, HO[2], HA, 1, () => {
      const N = yol.map((p, i) => { const A = yol[Math.max(0, i - 1)], B = yol[Math.min(n, i + 1)], dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz); return [dz / l, -dx / l]; });
      // kesit: dış taban çıkıntısı, gövde, yuvarlatılmış üst silme; [dışa uzaklık, yükseklik]
      const e = en / 2, K = [[e + 0.05, 0], [e + 0.05, 0.16], [e, 0.20], [e, 1.06], [e + 0.045, 1.10], [e + 0.045, 1.22], [e - 0.02, yuk], [-e + 0.02, yuk], [-e - 0.045, 1.22], [-e - 0.045, 1.10], [-e, 1.06], [-e, 0.20], [-e - 0.05, 0.16], [-e - 0.05, 0]];
      let v = 0; for (let k = 0; k + 1 < K.length; k++) { const A = K[k], B = K[k + 1], dr = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dr, dy), nr = dy / l, ny = -dr / l; g.mal = (k === 2 || k === 10) ? { ...MAL.duvar, r: [0.76, 0.75, 0.72], p: 0.3 } : MAL.mermer; const b0 = g.P.length / 3; let u = 0;
        yol.forEach((p, i) => { if (i) u += Math.hypot(p[0] - yol[i - 1][0], p[1] - yol[i - 1][1]); for (const q of [A, B]) g.nok(p[0] + N[i][0] * q[0], q[1], p[1] + N[i][1] * q[0], N[i][0] * nr, ny, N[i][1] * nr, u, v + (q === B ? l : 0)); });
        for (let i = 0; i < n; i++) { const q = b0 + i * 2; g.dort(q, q + 1, q + 3, q + 2); } v += l; }
      for (const i of [0, n]) { g.mal = MAL.mermer; const p = yol[i], s = i ? 1 : -1, q = K.map(k => [p[0] + N[i][0] * k[0], k[1], p[1] + N[i][1] * k[0]]); g.cokgen(q, [0, 0, -1]); g.cokgen([...q].reverse(), [0, 0, -1]); }
      // altın şerit ve fenerler
      g.mal = MAL.altin; { const b0 = g.P.length / 3; yol.forEach((p, i) => { for (const y of [1.12, 1.20]) g.nok(p[0] + N[i][0] * (e + 0.052), y, p[1] + N[i][1] * (e + 0.052), N[i][0], 0, N[i][1], i * 0.4, y); }); for (let i = 0; i < n; i++) { const q = b0 + i * 2; g.dort(q, q + 1, q + 3, q + 2); } }
      for (const t of [0.02, 0.25, 0.5, 0.75, 0.98]) { const i = Math.round(t * n), p = yol[i]; g.don(p[0], yuk, p[1], 0, 1, () => { g.mal = MAL.altin; g.torna([[0.17, 0], [0.17, 0.05], [0.07, 0.10], [0.05, 0.34], [0.13, 0.42], [0.15, 0.46]], 12); g.mal = MAL.fener; g.torna([[0.13, 0.46], [0.17, 0.62], [0.14, 0.82]], 12); g.mal = MAL.altin; g.torna([[0.165, 0.82], [0.15, 0.87], [0.06, 1.0], [0.025, 1.06], [0.035, 1.12], [0.012, 1.2], [0, 1.3]], 12); }); }
    });
    return g.bitir();
  }

  // ---------- Makâm-ı İbrâhîm ----------
  const MAKAM = { x: 14.7, z: -10.5, r: 1.15 };
  function makam() {
    const g = new S.Ag(), a = Math.atan2(-MAKAM.x, -MAKAM.z);
    g.don(MAKAM.x, 0, MAKAM.z, a, 1, () => {
      const o = { kose: true, a0: Math.PI / 8, a1: Math.PI * 2 + Math.PI / 8 }; g.mal = MAL.siyahG; g.torna([[1.02, 0], [1.02, 0.12], [0.94, 0.17], [0.94, 0.52], [1.0, 0.56], [1.0, 0.62], [0.6, 0.62]], 8, o);
      g.mal = MAL.altinK; g.torna([[0.80, 0.62], [0.80, 0.74], [0.72, 0.79], [0.72, 0.98], [0.66, 1.02]], 8, o); g.mal = { ...MAL.altin, r: [0.42, 0.30, 0.13], p: 0.12 }; g.torna([[0.60, 1.02], [0.60, 1.98]], 8, o);
      g.mal = MAL.altin; for (let i = 0; i < 8; i++) { const t = Math.PI / 8 + i * Math.PI / 4, x = Math.sin(t) * 0.655, z = Math.cos(t) * 0.655; g.boru([x, 1.0, z], [x, 2.0, z], 0.035, 8); const t2 = t + Math.PI / 4, x2 = Math.sin(t2) * 0.655, z2 = Math.cos(t2) * 0.655, L = (u, v) => [x + (x2 - x) * u, v, z + (z2 - z) * u]; for (const u of [0.25, 0.5, 0.75]) g.boru(L(u, 1.02), L(u, 1.98), 0.011, 5); for (const v of [1.26, 1.5, 1.74]) g.boru(L(0, v), L(1, v), 0.011, 5); }
      g.mal = MAL.altinK; g.torna([[0.70, 1.98], [0.78, 2.02], [0.78, 2.12], [0.70, 2.17], [0.62, 2.19]], 8, o); g.mal = MAL.altin; g.torna([[0.60, 2.19], [0.60, 2.27], [0.585, 2.40], [0.53, 2.53], [0.43, 2.64], [0.28, 2.72], [0.12, 2.77], [0.07, 2.80], [0.055, 2.86], [0.09, 2.92], [0.055, 2.98], [0.03, 3.02], [0.045, 3.07], [0.012, 3.12], [0, 3.13]], 20);
      const H = 14; for (let i = 0; i < H; i++) { const t = -0.35 + i / H * (Math.PI + 0.7), t2 = -0.35 + (i + 1) / H * (Math.PI + 0.7), c = 3.22; g.boru([Math.cos(t) * 0.09, c - Math.sin(t) * 0.09, 0], [Math.cos(t2) * 0.09, c - Math.sin(t2) * 0.09, 0], 0.014, 5); }
    });
    return g.bitir();
  }

  // ---------- Tarihî revak gözü: 1 birim = 4.6 m, ön yüz +z ----------
  const RG = 4.6, RD = 5.2;
  const dendan = (w, h) => [[-w * .5, 0], [w * .5, 0], [w * .5, h * .16], [w * .26, h * .24], [w * .26, h * .34], [w * .46, h * .44], [w * .40, h * .62], [w * .16, h * .74], [w * .10, h * .84], [0, h], [-w * .10, h * .84], [-w * .16, h * .74], [-w * .40, h * .62], [-w * .46, h * .44], [-w * .26, h * .34], [-w * .26, h * .24], [-w * .5, h * .16]];
  function sutun(g, r, h, sek = 14) { g.mal = MAL.mermer; g.kutu(-r * 1.6, 0, -r * 1.6, r * 1.6, 0.18, r * 1.6, '+x-x+y+z-z'); g.torna([[r * 1.45, 0.18], [r * 1.5, 0.26], [r * 1.2, 0.33], [r * 1.28, 0.38], [r, 0.46], [r * 0.97, h * 0.5], [r * 0.90, h - 0.62], [r * 1.05, h - 0.58], [r * 0.92, h - 0.53], [r * 1.05, h - 0.42], [r * 1.42, h - 0.16]], sek, { yum: 30 }); g.kutu(-r * 1.55, h - 0.16, -r * 1.55, r * 1.55, h, r * 1.55, '+x-x+z-z-y'); }
  function revak() {
    const g = new S.Ag(), f = S.sivriKemer(0.42, RG - 0.42, 3.45, 2.25), h = 6.55;
    for (const [z, on] of [[-0.42, 1], [-RD + 0.35, 0]]) for (const x of [0]) g.don(x, 0, z, 0, 1, () => sutun(g, on ? 0.25 : 0.24, 3.2, on ? 14 : 10));
    // ön kemer duvarı (iki renkli kemer taşları gölgelendiricide)
    g.don(0, 0, 0, 0, 1, () => { g.mal = MAL.tas; g.kemer({ w: RG, h, d: 0.8, xl: 0.42, xr: RG - 0.42, f, ns: 18, yb: 3.2, yatay: 2, ust: 3 }); });
    // kemer yüzünde kabartma şerit
    { const n = 20, X = i => 0.42 + (RG - 0.84) * (0.5 - 0.5 * Math.cos(Math.PI * i / n)), P = [[0.42, 3.2]]; for (let i = 0; i <= n; i++) P.push([X(i), f(X(i))]); P.push([RG - 0.42, 3.2]); g.mal = MAL.tasDuz; serit(g, P, 0.30, 0.055); }
    g.mal = MAL.oyma; g.don(RG / 2, 6.18, 0.045, 0, 1, () => { g.mal = { ...MAL.altin, p: 0.45 }; });
    g.mal = MAL.tasDuz; g.don(0, 5.55, 0.02, 0, 1, () => { disk(g, 0.40, 0.05, 20); }); g.don(RG, 5.55, 0.02, 0, 1, () => { disk(g, 0.40, 0.05, 20); });
    // silme ve dendanlar
    g.mal = MAL.tasDuz; g.kutu(0, h - 0.10, -0.75, RG, h + 0.04, 0.10, '+z-z+y-y'); g.kutu(0, h + 0.04, -0.75, RG, h + 0.26, 0.17, '+z-z+y-y', 0);
    const nd = 6; for (let i = 0; i < nd; i++) g.don((i + 0.5) * RG / nd, h + 0.26, 0.02, 0, 1, () => { g.mal = MAL.tasDuz; g.kesme(dendan(0.62, 0.86), 0.24, 0, true); });
    // arka kemer, çapraz kemer, tavan ve kubbe
    g.don(0, 0, -RD + 0.72, 0, 1, () => { g.mal = MAL.tas; g.kemer({ w: RG, h: h - 0.1, d: 0.6, xl: 0.42, xr: RG - 0.42, f, ns: 10, yb: 3.2, yatay: 1, ust: 1, arka: false }); });
    g.don(0.28, 0, -RD + 0.5, -Math.PI / 2, 1, () => { g.mal = MAL.tas; const u = RD - 1.1, f2 = S.sivriKemer(0.3, u - 0.3, 3.45, 2.1); g.kemer({ w: u, h: h - 0.1, d: 0.56, xl: 0.3, xr: u - 0.3, f: f2, ns: 10, yb: 3.2, yatay: 1, ust: 1 }); });
    const cx = RG / 2, cz = -RD / 2 - 0.15; g.mal = MAL.kubbe; g.levha([0, h + 0.04, -0.75], [RG, 0, 0], [0, 0, -RD + 0.35], 6, 6);
    g.don(cx, h, cz, 0, 1, () => { g.mal = MAL.kubbe; g.torna([[2.12, 0.04], [2.12, 0.42], [2.02, 0.48], [2.0, 0.62], [1.93, 0.98], [1.74, 1.38], [1.42, 1.76], [0.98, 2.08], [0.5, 2.30], [0.16, 2.42], [0.09, 2.50]], 22); g.mal = MAL.altin; g.torna([[0.09, 2.50], [0.12, 2.58], [0.05, 2.66], [0.10, 2.76], [0.03, 2.86], [0.05, 2.94], [0.012, 3.02], [0, 3.3]], 8); });
    // iç kubbe (alttan görünen) ve sarkan kandil
    g.don(cx, 0, cz, 0, 1, () => { const n = 16, k = 5, b0 = g.P.length / 3; g.mal = { ...MAL.kubbe, r: [0.72, 0.66, 0.56] }; for (let j = 0; j <= k; j++) { const a = j / k * Math.PI / 2, r = Math.cos(a) * 1.95, y = h - 0.1 + Math.sin(a) * 1.5; for (let i = 0; i <= n; i++) { const t = i / n * 2 * Math.PI; g.nok(Math.sin(t) * r, y, Math.cos(t) * r, -Math.sin(t) * Math.cos(a), -Math.sin(a), -Math.cos(t) * Math.cos(a), t, y); } } for (let j = 0; j < k; j++) for (let i = 0; i < n; i++) { const q = b0 + j * (n + 1) + i; g.dort(q, q + n + 1, q + n + 2, q + 1); }
      g.mal = { ...MAL.kubbe, r: [0.72, 0.66, 0.56] }; const b1 = g.P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n * 2 * Math.PI, sx = Math.sin(t), cc = Math.cos(t), kk = 1 / Math.max(Math.abs(sx), Math.abs(cc)); g.nok(sx * 1.95, h - 0.1, cc * 1.95, 0, -1, 0); g.nok(sx * kk * 2.3, h - 0.1, cc * kk * 2.35, 0, -1, 0); } for (let i = 0; i < n; i++) { const q = b1 + i * 2; g.dort(q, q + 2, q + 3, q + 1); }
      g.mal = MAL.metal; g.boru([0, 4.75, 0], [0, h + 1.2, 0], 0.012, 5); g.don(0, 4.2, 0, 0, 1, () => { g.mal = MAL.sicak; g.torna([[0, 0], [0.13, 0.05], [0.20, 0.2], [0.17, 0.36], [0.08, 0.48]], 10); g.mal = MAL.altin; g.torna([[0.11, 0.46], [0.12, 0.52], [0.03, 0.62], [0, 0.63]], 10); }); });
    return g.bitir();
  }
  function disk(g, r, k, n) { const b = g.nok(0, 0, k, 0, 0, 1), q = []; for (let i = 0; i < n; i++) { const t = i / n * 2 * Math.PI; q.push(g.nok(Math.cos(t) * r * 0.92, Math.sin(t) * r * 0.92, k, 0, 0, 1, Math.cos(t) * r, Math.sin(t) * r)); } for (let i = 0; i < n; i++) g.ucg(b, q[i], q[(i + 1) % n]); const H = z => (rr => Array.from({ length: n }, (_, i) => { const t = i / n * 2 * Math.PI; return [Math.cos(t) * rr, Math.sin(t) * rr, z]; })); const A = H(0)(r), B = H(k)(r * 0.92); for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.yuz([A[i], A[j], B[j], B[i]]); } }
  // açık yol boyunca (xy düzlemi) dışa kabarık şerit: yolun dış yanına w genişlik, k kalınlık
  function serit(g, P, w, k) {
    const N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; });
    for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], A = [a[0] + N[i][0] * w, a[1] + N[i][1] * w], B = [b[0] + N[i + 1][0] * w, b[1] + N[i + 1][1] * w]; g.yuz([[a[0], a[1], k], [b[0], b[1], k], [B[0], B[1], k], [A[0], A[1], k]]); g.yuz([[A[0], A[1], k], [B[0], B[1], k], [B[0], B[1], 0], [A[0], A[1], 0]]); g.yuz([[a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], k], [a[0], a[1], k]]); }
  }

  // ---------- Yeni mataf binası gözü: 13.2 m ----------
  const BG = 13.2;
  function kornisVeDam(g) {
    // içe doğru genişleyen oymalı saçak, korkuluk ve dam
    const h = 16.6; g.mal = MAL.duvar; g.kutu(0, h - 1.9, 0, BG, h - 1.75, 0.14, '+z+y-y'); g.mal = MAL.oyma; g.levha([0, h - 1.75, 0.03], [BG, 0, 0], [0, 1.45, 0], 6, 1); g.mal = MAL.mermer; g.kutu(0, h - 0.30, 0, BG, h, 0.30, '+z+y-y');
    g.mal = MAL.oyma; g.levha([0, h, 0.30], [BG, 0, 0], [0, 1.25, 1.75], 8, 3); g.mal = MAL.mermer; g.kutu(0, h + 1.25, 0.2, BG, h + 1.62, 2.12, '+z+y-y'); g.kutu(0, h + 1.62, 1.55, BG, h + 1.74, 2.0, '+z+y');
    g.mal = MAL.kafes; g.levha([0, h + 1.74, 1.86], [BG, 0, 0], [0, 1.05, 0], 4, 1); g.levha([BG, h + 1.74, 1.72], [-BG, 0, 0], [0, 1.05, 0], 4, 1); g.mal = MAL.mermer; g.kutu(0, h + 2.79, 1.62, BG, h + 2.95, 1.96, '+z-z+y-y'); for (let i = 0; i < 4; i++) g.kutu(i * BG / 4 - 0.14, h + 1.62, 1.58, i * BG / 4 + 0.14, h + 3.12, 1.99, '+z-z+y+x-x');
    // projektör direği
    g.don(BG / 2, h + 1.6, -0.4, 0, 1, () => { g.mal = MAL.metal; g.torna([[0.16, 0], [0.16, 0.5], [0.09, 0.6], [0.06, 7.6]], 8); for (const y of [6.2, 7.3]) { g.mal = MAL.metal; g.boru([-0.95, y, 0], [0.95, y, 0], 0.035, 6); for (const x of [-0.85, -0.28, 0.28, 0.85]) g.don(x, y, 0.06, 0, 1, () => { g.mal = MAL.metal; g.kutu(-0.17, -0.02, -0.10, 0.17, 0.26, 0.05, '+x-x+y-y-z'); g.mal = MAL.projektor; g.levha([-0.16, -0.01, 0.05], [0.32, 0, 0], [0, 0.26, 0.0]); }); } });
  }
  function icKat(g, y0, y1, d, nl) {   // kemerin arkasındaki kat: tavan, zemin, arka duvar, sütun ve lambalar
    g.mal = { ...MAL.ic, r: [0.34, 0.33, 0.30] }; g.levha([0, y0, 0], [BG, 0, 0], [0, 0, -d], 5, 5); g.mal = { ...MAL.ic, r: [0.36, 0.34, 0.30], k: 2, o: 1 / 3 }; g.levha([0, y1, -d], [BG, 0, 0], [0, 0, d], 6, 6); g.mal = { ...MAL.ic, r: [0.16, 0.15, 0.135] }; g.levha([0, y0, -d], [BG, 0, 0], [0, y1 - y0, 0], 6, 4);
    for (const z of [-d * 0.52]) g.don(0, y0, z, 0, 1, () => { g.mal = MAL.mermer; g.torna([[0.75, 0], [0.75, 0.5], [0.55, 0.6], [0.55, y1 - y0 - 1.0], [0.62, y1 - y0 - 0.9], [1.0, y1 - y0]], 10); });
    g.mal = MAL.lamba; for (let i = 0; i < nl; i++) for (let j = 0; j < 2; j++) g.don((i + 0.5) * BG / nl, y1 - 0.06, -d * (0.28 + 0.44 * j), 0, 1, () => { const q = Array.from({ length: 10 }, (_, k) => [Math.cos(k / 10 * 6.2832) * 0.30, 0, Math.sin(k / 10 * 6.2832) * 0.30]); g.cokgen(q, [0, -1, 0]); });
  }
  function madalyon(g, x, y, r) { g.don(x, y, 0.05, 0, 1, () => { g.mal = MAL.mermer; disk(g, r * 1.18, 0.10, 24); g.don(0, 0, 0.09, 0, 1, () => { g.mal = MAL.yesil; disk(g, r, 0.05, 24); g.mal = { ...MAL.altin, p: 0.4 }; for (const [a, b] of [[0.98, 0.90], [0.52, 0.48]]) { const n = 24, b0 = g.P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n * 6.28319; g.nok(Math.cos(t) * r * a, Math.sin(t) * r * a, 0.075, 0, 0, 1); g.nok(Math.cos(t) * r * b, Math.sin(t) * r * b, 0.075, 0, 0, 1); } for (let i = 0; i < n; i++) { const q = b0 + i * 2; g.dort(q, q + 2, q + 3, q + 1); } } for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; g.don(Math.cos(t) * r * 0.70, Math.sin(t) * r * 0.70, 0.05, 0, 1, () => disk(g, r * 0.12, 0.02, 8)); } }); }); }
  function binaA() {      // açık büyük kemerli göz (revağın arkasında)
    const g = new S.Ag(), xl = 1.45, xr = BG - 1.45, f = S.sivriKemer(xl, xr, 8.2, 5.4), h = 16.6; g.mal = MAL.duvar;
    g.kemer({ w: BG, h: h - 1.9, d: 1.5, xl, xr, f, ns: 22, yatay: 3, ust: 3, arka: false, mi: MAL.mermer });
    { const n = 26, X = i => xl + (xr - xl) * (0.5 - 0.5 * Math.cos(Math.PI * i / n)), P = [[xl, 7]]; for (let i = 0; i <= n; i++) P.push([X(i), f(X(i))]); P.push([xr, 7]); g.mal = MAL.oyma; serit(g, P, 0.62, 0.10); }
    madalyon(g, 0, 11.8, 0.78); madalyon(g, BG, 11.8, 0.78);
    // kemer alınlığında oymalı kafes: kemerin üst üçte biri
    { const fi = x => Math.max(11.3, 0), b0 = g.P.length / 3, n = 18; g.mal = MAL.kafes; for (let i = 0; i <= n; i++) { const x = xl + (xr - xl) * i / n, y = Math.max(fi(x), f(x)); g.nok(x, fi(x), -0.7, 0, 0, 1, x, fi(x)); g.nok(x, Math.max(fi(x), f(x)), -0.7, 0, 0, 1, x, y); } for (let i = 0; i < n; i++) { const q = b0 + i * 2; g.dort(q, q + 2, q + 3, q + 1); } g.mal = MAL.mermer; g.kutu(xl, 11.1, -0.95, xr, 11.32, -0.5, '+z-z-y+y'); }
    g.mal = MAL.mermer; g.kutu(xl, 6.1, -1.5, xr, 7.0, 0.02, '+z-y+y'); g.mal = MAL.kafes; g.levha([xl, 7.0, -0.35], [xr - xl, 0, 0], [0, 1.05, 0], 4, 1); g.mal = MAL.mermer; g.kutu(xl, 8.05, -0.45, xr, 8.2, -0.25, '+z-z+y-y');
    g.don(0, 0, -1.5, 0, 1, () => { icKat(g, 7.0, 15.4, 13, 4); icKat(g, 0.0, 6.1, 13, 5); }); kornisVeDam(g);
    return g.bitir();
  }
  function pencere(g, x, y, w, h, z = 0.02) {   // sivri kemerli pencere: derin çerçeve, koyu cam ve kafes
    const f = S.sivriKemer(-w / 2, w / 2, h - w * 0.55, w * 0.62), n = 12, X = i => -w / 2 + w * (0.5 - 0.5 * Math.cos(Math.PI * i / n)), P = [[-w / 2, 0]]; for (let i = 0; i <= n; i++) P.push([X(i), f(X(i))]); P.push([w / 2, 0]);
    g.don(x, y, z, 0, 1, () => { g.mal = MAL.mermer; serit(g, P, 0.15, 0.09); g.mal = { r: [0.02, 0.022, 0.025], p: 0.12 }; g.cokgen([[-w / 2, 0, 0.005], [w / 2, 0, 0.005], ...P.slice(1, -1).reverse().map(p => [p[0], p[1], 0.005])], [0, 0, 1]); g.mal = MAL.mermer; g.kutu(-w / 2 - 0.2, -0.16, 0, w / 2 + 0.2, 0, 0.16, '+z+y-y+x-x'); g.kutu(-0.025, 0, 0, 0.025, h * 0.98, 0.05, '+z+x-x'); g.kutu(-w / 2, h * 0.52, 0, w / 2, h * 0.52 + 0.05, 0.05, '+z+y-y'); });
  }
  function binaB() {      // doğu cephesi: sağır kemerler içinde pencereler
    const g = new S.Ag(), xl = 1.3, xr = BG - 1.3, f = S.sivriKemer(xl, xr, 9.6, 4.1), h = 16.6; g.mal = MAL.duvar;
    g.kemer({ w: BG, h: h - 1.9, d: 0.55, xl, xr, f, ns: 22, yatay: 3, ust: 3, arka: false, mi: MAL.mermer, yb: 5.9 }); { const n = 26, X = i => xl + (xr - xl) * (0.5 - 0.5 * Math.cos(Math.PI * i / n)), P = [[xl, 6.4]]; for (let i = 0; i <= n; i++) P.push([X(i), f(X(i))]); P.push([xr, 6.4]); g.mal = MAL.oyma; serit(g, P, 0.58, 0.10); }
    g.don(0, 0, -0.55, 0, 1, () => { g.mal = MAL.oyma; const b0 = g.P.length / 3, n = 20; for (let i = 0; i <= n; i++) { const x = xl + (xr - xl) * i / n; for (const y of [5.9, 8.5, f(x) + 0.02]) g.nok(x, y, 0, 0, 0, 1, x, y); } for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const q = b0 + i * 3 + j; g.dort(q, q + 3, q + 4, q + 1); }
      for (const x of [-2.35, 2.35]) pencere(g, BG / 2 + x, 6.9, 1.9, 2.75); for (const [x, hh] of [[-1.75, 1.75], [0, 2.1], [1.75, 1.75]]) pencere(g, BG / 2 + x, 10.75, 1.05, hh); });
    madalyon(g, 0, 11.9, 0.78); madalyon(g, BG, 11.9, 0.78); g.mal = MAL.mermer; g.kutu(0, 5.75, 0, BG, 6.05, 0.28, '+z+y-y');
    // zemin katı: iki geçit
    for (const x0 of [0, BG / 2]) g.don(x0, 0, 0, 0, 1, () => { g.mal = MAL.duvar; const w = BG / 2, f2 = S.sivriKemer(0.75, w - 0.75, 3.1, 1.9); g.kemer({ w, h: 5.9, d: 1.1, xl: 0.75, xr: w - 0.75, f: f2, ns: 14, yatay: 2, ust: 1, arka: false, mi: MAL.mermer }); });
    g.don(0, 0, -1.1, 0, 1, () => icKat(g, 0, 5.8, 13, 5)); kornisVeDam(g);
    return g.bitir();
  }

  // ---------- Minare ----------
  function minare() {
    const g = new S.Ag(), k = { kose: true, a0: Math.PI / 8, a1: Math.PI * 2 + Math.PI / 8 }, m = { ...MAL.duvar, r: [0.76, 0.75, 0.72], o: 0.25 };
    g.mal = m; g.torna([[5.6, 0], [5.6, 24], [5.2, 25], [5.2, 26.5]], 4, { kose: true, a0: Math.PI / 4, a1: Math.PI * 2.25 }); g.torna([[3.5, 26.5], [3.5, 27.5], [3.15, 28], [3.15, 44], [3.4, 44.6]], 8, k);
    const serefe = (y, r, R) => { g.mal = MAL.oyma; g.torna([[r, y - 2.4], [r + 0.35, y - 1.9], [r + 0.4, y - 1.6], [R - 0.5, y - 0.8], [R - 0.4, y - 0.55], [R, y]], 16, { yum: 10 }); g.mal = MAL.mermer; g.torna([[R + 0.1, y], [R + 0.1, y + 0.25], [R, y + 0.25]], 16, { yum: 10 }); g.mal = MAL.kafes; g.torna([[R, y + 0.25], [R, y + 1.35]], 16, { kose: true }); g.mal = MAL.mermer; g.torna([[R + 0.08, y + 1.35], [R + 0.08, y + 1.5], [R - 0.15, y + 1.5]], 16, { yum: 10 }); g.torna([[R, y + 0.26], [0.5, y + 0.26]], 16, { yum: 10 }); g.mal = MAL.projektor; for (let i = 0; i < 8; i++) g.don(0, y + 0.4, 0, i * Math.PI / 4 + 0.39, 1, () => g.kutu(-0.16, 0, R - 0.5, 0.16, 0.3, R - 0.3)); };
    serefe(47, 3.15, 4.7); g.mal = m; g.torna([[2.55, 47], [2.55, 63.5]], 16); g.mal = MAL.mermer; for (let i = 0; i < 16; i++) g.don(0, 0, 0, i * Math.PI / 8, 1, () => g.boru([0, 48.5, 2.6], [0, 62.5, 2.6], 0.17, 6)); serefe(66, 2.55, 3.8);
    g.mal = MAL.mermer; for (let i = 0; i < 8; i++) g.don(0, 0, 0, i * Math.PI / 4, 1, () => g.boru([0, 66, 1.75], [0, 73.5, 1.75], 0.24, 6)); g.mal = { ...m, r: [0.60, 0.58, 0.54] }; g.torna([[1.2, 66], [1.2, 74]], 12); g.mal = MAL.oyma; g.torna([[1.9, 73.4], [2.35, 74.3], [2.45, 74.9], [2.1, 75.1]], 16, { yum: 10 });
    g.mal = MAL.kubbe; g.torna([[1.75, 75.1], [1.85, 76], [1.98, 77.2], [1.9, 78.4], [1.55, 79.8], [1.0, 81.2], [0.5, 82.4], [0.28, 83.2]], 18); g.mal = MAL.altin; g.torna([[0.28, 83.2], [0.5, 83.8], [0.2, 84.3], [0.36, 84.8], [0.12, 85.3], [0.08, 86.6]], 10); for (let i = 0; i < 12; i++) { const t = -0.4 + i / 12 * (Math.PI + 0.8), u = -0.4 + (i + 1) / 12 * (Math.PI + 0.8); g.boru([Math.cos(t) * 0.75, 87.5 - Math.sin(t) * 0.75, 0], [Math.cos(u) * 0.75, 87.5 - Math.sin(u) * 0.75, 0], 0.10, 5); }
    return g.bitir();
  }

  // ---------- Uzak yapılar: saat kulesi, oteller, dağlar ----------
  function uzak() {
    const g = new S.Ag();
    const kule = (x, z, w, d, h, mal, cati) => { g.don(x, 0, z, 0, 1, () => { g.mal = mal; g.kutu(-w / 2, 0, -d / 2, w / 2, h, d / 2, '+x-x+z-z'); g.mal = MAL.otelDuz; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.kutu(a * w / 2 - 1.6, 0, b * d / 2 - 1.6, a * w / 2 + 1.6, h + 3, b * d / 2 + 1.6, '+x-x+z-z+y'); for (let i = 1; i < 4; i++) for (const s of [-1, 1]) { g.kutu(-w / 2 + i * w / 4 - 0.7, 0, s * d / 2 - 0.7, -w / 2 + i * w / 4 + 0.7, h, s * d / 2 + 0.7, '+x-x+z-z'); } g.kutu(-w / 2 - 0.8, h - 2, -d / 2 - 0.8, w / 2 + 0.8, h, d / 2 + 0.8, '+x-x+z-z+y-y'); g.kutu(-w / 2 - 0.5, h * 0.62, -d / 2 - 0.5, w / 2 + 0.5, h * 0.62 + 1.6, d / 2 + 0.5, '+x-x+z-z+y-y');
      if (cati) { g.mal = MAL.cati; const H = cati, a = [[-w / 2, h, d / 2], [w / 2, h, d / 2], [w / 2, h, -d / 2], [-w / 2, h, -d / 2]], b = a.map(p => [p[0] * 0.45, h + H, p[2] * 0.45]); for (let i = 0; i < 4; i++) g.yuz([a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]]); g.cokgen(b, [0, 1, 0]); } }); };
    // Ebrâcü'l-Beyt: taban blok, altı kule, ortada saat kulesi
    g.mal = MAL.otel; g.kutu(-105, 0, 300, 125, 62, 480, '+x-x+z-z'); g.mal = MAL.otelDuz; g.kutu(-107, 62, 298, 127, 66, 482, '+x-x+y+z-z-y');
    kule(-62, 322, 42, 40, 232, MAL.otel, 22); kule(88, 322, 42, 40, 232, MAL.otel, 22); kule(-82, 402, 40, 44, 250, MAL.otelKoyu, 20); kule(108, 402, 40, 44, 250, MAL.otelKoyu, 20); kule(-52, 462, 40, 36, 218, MAL.otel, 18); kule(84, 462, 40, 36, 218, MAL.otel, 18);
    g.don(21.5, 0, 401, 0, 1, () => {
      const w = 23; g.mal = MAL.otel; g.kutu(-w, 0, -w, w, 368, w, '+x-x+z-z'); g.mal = MAL.otelDuz; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.kutu(a * w - 3, 0, b * w - 3, a * w + 3, 376, b * w + 3, '+x-x+z-z+y'); for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { const x = -w + i * w / 3; g.kutu(x - 0.8, 60, s * w - 1, x + 0.8, 368, s * w + 1, '+x-x+z-z'); g.kutu(s * w - 1, 60, x - 0.8, s * w + 1, 368, x + 0.8, '+x-x+z-z'); }
      g.mal = MAL.saatCerceve; g.kutu(-26, 368, -26, 26, 378, 26, '+x-x+z-z-y+y'); g.kutu(-24.5, 378, -24.5, 24.5, 428, 24.5, '+x-x+z-z'); g.kutu(-27, 428, -27, 27, 436, 27, '+x-x+z-z-y+y'); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.don(a * 25, 0, b * 25, 0, 1, () => { g.mal = MAL.saatCerceve; g.torna([[3.6, 372], [3.6, 436], [4.4, 440], [3.2, 444], [2.2, 456], [0.6, 468], [0, 474]], 8, { yum: 10 }); });
      for (let i = 0; i < 4; i++) g.don(0, 403, 0, i * Math.PI / 2, 1, () => { g.mal = MAL.saat; const b = g.P.length / 3, n = 48; g.nok(0, 0, 24.9, 0, 0, 1, 0, 0); for (let k = 0; k <= n; k++) { const t = k / n * 6.283185; g.nok(Math.cos(t) * 21.5, Math.sin(t) * 21.5, 24.9, 0, 0, 1, Math.cos(t), Math.sin(t)); } for (let k = 0; k < n; k++) g.ucg(b, b + 1 + k, b + 2 + k); g.mal = MAL.saatCerceve; const b2 = g.P.length / 3; for (let k = 0; k <= n; k++) { const t = k / n * 6.283185; g.nok(Math.cos(t) * 21.5, Math.sin(t) * 21.5, 25.4, 0, 0, 1); g.nok(Math.cos(t) * 23.6, Math.sin(t) * 23.6, 25.0, 0, 0, 1); } for (let k = 0; k < n; k++) { const q = b2 + k * 2; g.dort(q, q + 1, q + 3, q + 2); } });
      g.mal = MAL.saatCerceve; g.torna([[25, 436], [23, 446], [15, 456], [13, 470], [14, 472], [11, 476], [9, 500], [9.6, 502], [6.6, 506], [4.6, 535], [5.4, 538], [3, 543], [1.6, 565], [1, 578]], 8, { yum: 10, a0: Math.PI / 8, a1: Math.PI * 2.125 }); g.mal = { ...MAL.altin, e: 7 }; for (let i = 0; i < 20; i++) { const t = -0.55 + i / 20 * (Math.PI + 1.1), u = -0.55 + (i + 1) / 20 * (Math.PI + 1.1); g.boru([Math.cos(t) * 9.5, 589 - Math.sin(t) * 9.5, 0], [Math.cos(u) * 9.5, 589 - Math.sin(u) * 9.5, 0], 1.3 * Math.sin(Math.PI * (i + 0.8) / 21) + 0.25, 6); }
    });
    // çevredeki oteller
    kule(-215, 250, 46, 38, 118, MAL.otel, 0); kule(-262, 180, 40, 40, 136, MAL.otelKoyu, 0); kule(-300, 90, 42, 60, 124, MAL.otel, 0); kule(-318, -20, 46, 60, 142, MAL.otelKoyu, 0); kule(-300, -130, 46, 46, 116, MAL.otel, 0); kule(-160, 300, 44, 36, 96, MAL.otelKoyu, 0); kule(190, 330, 50, 40, 74, MAL.otel, 0);
    // çevredeki kayalık tepeler
    g.mal = MAL.dag; const n = 72, k = 5, b0 = g.P.length / 3, ry = (i, j) => { const a = i / n * 6.283185, q = Math.sin(a * 3 + 1.3) * 0.5 + Math.sin(a * 7 + 0.4) * 0.3 + Math.sin(a * 17 + 2.0) * 0.14 + Math.sin(a * 31) * 0.07; return [620 + 90 * Math.sin(a * 2 + 0.7), Math.max(12, 88 + 62 * q + (Math.sin(a - 1.2) > 0 ? 26 : 0))]; };
    for (let i = 0; i <= n; i++) { const [r, h] = ry(i % n, 0), a = i / n * 6.283185; for (let j = 0; j <= k; j++) { const t = j / k, R = r + 170 * t, y = h * Math.pow(t, 0.75) * (1 + 0.08 * Math.sin(i * 2.3 + j * 1.7)); g.nok(Math.sin(a) * R, y - 6, Math.cos(a) * R, -Math.sin(a) * 0.75, 0.65, -Math.cos(a) * 0.75, a * 640, t * 190); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const q = b0 + i * (k + 1) + j; g.dort(q, q + 1, q + k + 2, q + k + 1); }
    return g.bitir();
  }

  // ---------- Dam (üst kattan tavaf edenler için) ve çevre köşe ayakları ----------
  // Avlu sekizgeni [doğu, kuzey]
  const AVLU = [[-4, 76.5], [34.25, 69], [47.75, -14.25], [37.25, -51], [4.25, -74.25], [-37.75, -66], [-76.75, -8.25], [-67.75, 37.5]];
  const KENAR = AVLU.map((a, i) => { const b = AVLU[(i + 1) % 8], dx = b[0] - a[0], dz = -(b[1] - a[1]), L = Math.hypot(dx, dz); return { x: a[0], z: -a[1], ux: dx / L, uz: dz / L, L, tur: (i === 1 || i === 2) ? 'B' : 'A' }; });
  const BK = 6.6;   // yeni bina, revağın bu kadar gerisinde
  function yerlesim() {
    const R = [], A = [], B = [], K = [];
    KENAR.forEach((k, i) => {
      // içe bakan yön: merkez tarafı. Göz yerel ekseni: x sağa (içeriden dışarı bakınca soldan sağa değişir), +z avluya
      let nx = k.uz, nz = -k.ux; if (nx * -(k.x + k.ux * k.L / 2) + nz * -(k.z + k.uz * k.L / 2) < 0) { nx = -nx; nz = -nz; }
      const aci = Math.atan2(nx, nz), c = Math.cos(aci), s = Math.sin(aci), rx = c, rz = -s, ileri = rx * k.ux + rz * k.uz > 0;      // yerel +x'in dünya yönü (rx, rz)
      const koy = (dizi, L, x0, z0, gen, geri) => { const n = Math.max(1, Math.round(L / gen)), w = L / n; for (let q = 0; q < n; q++) { const t = (ileri ? q : n - q) * w; const X = x0 + (ileri ? 1 : 0) * 0 + k.ux * (ileri ? q * w : (q + 1) * w) - nx * geri, Z = z0 + k.uz * (ileri ? q * w : (q + 1) * w) - nz * geri; dizi.push(X, 0, Z, w / gen, c, s, 1, (i * 13 + q * 7) % 16 / 16); } };
      if (k.tur === 'A') { koy(R, k.L, k.x, k.z, RG, 0); const uz = BK * Math.tan(Math.PI / 8); koy(A, k.L + uz * 2, k.x - k.ux * uz, k.z - k.uz * uz, BG, BK); } else koy(B, k.L, k.x, k.z, BG, 0);
      K.push([k.x, k.z]);
    });
    const M = [[28.75, 136.5, 1.0], [60.25, 129.75, 1.0], [-142, 35, 1.02], [-149, -7.5, 1.02], [-38.75, -171.75, 1.05], [-2.75, -178.5, 1.05], [114, -111, 1.0], [-214, -147, 1.0], [-196, -171.75, 1.0], [-167, 303, 1.5], [-209.75, 269, 1.5], [40, 350, 1.5]].flatMap(([e, n, o], i) => [e, 0, -n, o, 1, 0, o, i / 12]);
    return { revak: new Float32Array(R), binaA: new Float32Array(A), binaB: new Float32Array(B), minare: new Float32Array(M) };
  }
  function koseler() {   // sekizgenin köşelerindeki ayaklar ve dam döşemesi
    const g = new S.Ag();
    KENAR.forEach((k, i) => { const o = KENAR[(i + 7) % 8], r = Math.hypot(k.x, k.z), ux = k.x / r, uz = k.z / r; if (k.tur === 'A' || o.tur === 'A') { g.don(k.x, 0, k.z, Math.atan2(-ux, -uz), 1, () => { g.mal = MAL.tas; g.torna([[1.0, 0], [1.0, 6.55]], 8, { kose: true, a0: Math.PI / 8, a1: Math.PI * 2.125 }); g.mal = MAL.tasDuz; g.torna([[1.12, 6.5], [1.16, 6.82], [0.4, 6.82]], 8, { kose: true, a0: Math.PI / 8, a1: Math.PI * 2.125 }); g.mal = MAL.kubbe; g.torna([[0.95, 6.82], [0.9, 7.3], [0.6, 7.75], [0.15, 8.0]], 12); g.mal = MAL.altin; g.torna([[0.12, 8.0], [0.08, 8.2], [0, 8.6]], 6); }); }
      const q = k.tur === 'A' || o.tur === 'A' ? BK + 1.0 : 0.6; g.don(k.x + ux * q, 0, k.z + uz * q, Math.atan2(-ux, -uz), 1, () => { g.mal = MAL.duvar; g.torna([[1.9, 0], [1.9, 16.6], [2.2, 16.6], [3.4, 18.0], [3.4, 19.6], [2.6, 19.6]], 8, { kose: true, a0: Math.PI / 8, a1: Math.PI * 2.125 }); }); });
    // dam döşemesi: iç sekizgenden 112 m yarıçapa
    g.mal = { ...MAL.duvar, r: [0.74, 0.73, 0.70], o: 0.3 }; const n = 64, b0 = g.P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n * 6.283185, dx = Math.sin(t), dz = Math.cos(t); let r0 = 200; KENAR.forEach(k => { let nx = -k.uz, nz = k.ux, u = nx * k.x + nz * k.z; if (u < 0) { nx = -nx; nz = -nz; u = -u; } u += k.tur === 'A' ? BK : 0; const d = nx * dx + nz * dz; if (d > 1e-3) r0 = Math.min(r0, u / d); }); for (const r of [r0 + 0.2, (r0 + 112) / 2, 112]) g.nok(dx * r, 18.2, dz * r, 0, 1, 0, dx * r, dz * r); }
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) { const q = b0 + i * 3 + j; g.dort(q, q + 1, q + 4, q + 3); }
    g.mal = MAL.duvar; const b1 = g.P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n * 6.283185; for (const y of [0, 19.6]) g.nok(Math.sin(t) * 112, y, Math.cos(t) * 112, -Math.sin(t), 0, -Math.cos(t), t * 112, y); } for (let i = 0; i < n; i++) { const q = b1 + i * 2; g.dort(q, q + 1, q + 3, q + 2); }
    return g.bitir();
  }

  return { MAL, KOSE, DUVAR, YUK, ALT, KAPI, PERDE, HATIM, HO, HA, MAKAM, AVLU, KENAR, BK, RG, BG, nokta, kisve, kabe, hatim, makam, revak, binaA, binaB, minare, uzak, koseler, yerlesim };
})();
if (typeof module === 'object' && module && module.exports) module.exports = Mataf;
