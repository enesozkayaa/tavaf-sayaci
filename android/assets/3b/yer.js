'use strict';
// =============================================================
// YER - Kâbe ve Hatîm'in çevresindeki geçilmez alan, tavaf yönü (3B görüntü ve kalabalık için; sayaçtan bağımsız)
// Eksenler: x doğu, z güney, metre; başlangıç noktası Kâbe'nin ortası
// =============================================================
const Yer = (() => {
  const { sin, cos, hypot, atan2, PI, min, max, sqrt } = Math, HACER = 105.4;      // Hacerülesved'in yön açısı (kuzeyden saat yönünde)
  let G = null, E = [], DG = null;      // G: dışbükey sınır [x, z] saat yönünde; E: avlu kenarları [nx, nz, uzaklık, dam uzaklığı]; DG: dam kenarı
  const MAKAM = { x: 14.7, z: -10.5, r: 1.15 };
  function kur(noktalar, kenar = [], bk = 0) {
    E = kenar.map(k => { let nx = -k.uz, nz = k.ux, u = nx * k.x + nz * k.z; if (u < 0) { nx = -nx; nz = -nz; u = -u; } return [nx, nz, u, u + (k.tur === 'A' ? bk : 0)]; });
    DG = E.length ? zarf(E.map((a, i) => { const b = E[(i + 1) % E.length], q = a[0] * b[1] - a[1] * b[0]; return [(a[3] * b[1] - a[1] * b[3]) / q, (a[0] * b[3] - a[3] * b[0]) / q]; })) : null; return (G = zarf(noktalar));
  }
  function zarf(noktalar) {      // noktaları saran dışbükey çokgen
    const L = noktalar.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]), c = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), y = M => { const h = []; for (const p of M) { while (h.length > 1 && c(h[h.length - 2], h[h.length - 1], p) <= 1e-9) h.pop(); h.push(p); } h.pop(); return h; };
    const K = [...y(L), ...y(L.reverse())]; const o = [K[0]]; for (const p of K) if (hypot(p[0] - o[o.length - 1][0], p[1] - o[o.length - 1][1]) > 0.35) o.push(p); return o;
  }
  const S = { d: 0, nx: 0, nz: 0, x: 0, z: 0 };
  // en yakın sınır noktası: d uzaklık (içerideyse eksi), n dışa bakan yön
  const engel = (x, z) => sinirdan(G, x, z), damdan = (x, z) => sinirdan(DG, x, z).d;
  function sinirdan(G, x, z) {
    let en = 1e18, ex = 0, ez = 0, ic = true; const n = G.length; for (let i = 0; i < n; i++) { const a = G[i], b = G[(i + 1) % n], ux = b[0] - a[0], uz = b[1] - a[1], t = max(0, min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz))), px = a[0] + ux * t, pz = a[1] + uz * t, d = (x - px) ** 2 + (z - pz) ** 2; if (d < en) { en = d; ex = px; ez = pz; } if (ux * (z - a[1]) - uz * (x - a[0]) < 0) ic = false; }
    const l = sqrt(en), s = ic ? -1 : 1; S.d = l * s; S.x = ex; S.z = ez; if (l > 1e-6) { S.nx = (x - ex) / l * s; S.nz = (z - ez) / l * s; } else { const r = hypot(x, z) || 1; S.nx = x / r; S.nz = z / r; } return S;
  }
  const yon = (x, z) => (atan2(x, -z) * 180 / PI + 360) % 360;      // kuzeyden saat yönünde derece
  const faz = (x, z) => ((HACER - yon(x, z)) % 360 + 360) % 360;      // 0: Hacerülesved hizası, tavaf yönünde artar
  // bu hizada avlunun kenarı ve damın başladığı yer, Kâbe'nin ortasından kaç metre
  const kes = i => f => { const b = (HACER - f) * PI / 180, x = sin(b), z = -cos(b); let r = 200; for (const k of E) { const d = k[0] * x + k[1] * z; if (d > 1e-3) r = min(r, k[i] / d); } return r; }, kenarR = kes(2), damR = kes(3);
  // avlu kenarının köşeleri yuvarlatılmış hâli (görüntüdeki yürüyüş için)
  let T = null, eski = null; const kenarS = a => {
    if (eski !== E) { eski = E; const h = [...Array(360)].map((_, i) => kenarR(i)); T = h.map((_, i) => { let t = 0, w = 0; for (let j = -10; j <= 10; j++) { const g = 1 - Math.abs(j) / 11; t += h[(i + j + 360) % 360] * g; w += g; } return t / w; }); const f = max(...T.map((v, i) => v - h[i])); T = T.map(v => v - f); }
    a = ((a % 360) + 360) % 360; const i = Math.floor(a), k = a - i; return T[i] * (1 - k) + T[(i + 1) % 360] * k;
  };
  // dam kenarından w metre içeride dolaşan yolun Kâbe'nin ortasına uzaklığı
  const damYol = (f, w) => { const b = (HACER - f) * PI / 180, x = sin(b), z = -cos(b); let a = 30, c = 140; for (let i = 0; i < 20; i++) { const o = (a + c) / 2; if (damdan(x * o, z * o) < w) a = o; else c = o; } return c; };
  // 3B görüntü açılmadan da dua yerleri çalışsın: Kâbe ve Hatîm'in zemindeki izleri
  function hazirla() { const n = Object.values(Mataf.KOSE).map(k => [k[0], -k[1]]); for (const k of ['kabe', 'hatim']) { const g = Mataf[k](); for (let i = 0; i < g.P.length; i += 3) if (g.P[i + 1] < 1.2) n.push([g.P[i], g.P[i + 2]]); } kur(n, Mataf.KENAR, Mataf.BK); }
  return { kur, hazirla, engel, yon, faz, kenarR, damR, kenarS, damdan, damYol, MAKAM, HACER, get sinir() { return G; } };
})();
if (typeof module === 'object' && module && module.exports) module.exports = Yer;
