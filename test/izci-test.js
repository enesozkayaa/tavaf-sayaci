// Görüntüdeki yürüyüşün sınanması: node test/izci-test.js
// Yapay (gürültülü) konumlarla: sıçrama yok, geri yürüme yok, Kâbe / Hatîm / Makâm içinden geçme yok, tur ve ayak sayısı doğru, dualar doğru yerde
const A = '../android/assets/', yol = require('path'), B = p => require(yol.join(__dirname, A, p));
Object.assign(global, B('3b/sekil.js')); const Mataf = global.Mataf = B('3b/mataf.js'), Yer = global.Yer = B('3b/yer.js'), { Izci } = B('3b/izci.js'), Rehber = B('rehber.js');
const sn = Object.values(Mataf.KOSE).map(k => [k[0], -k[1]]); for (const k of ['kabe', 'hatim']) { const g = Mataf[k](); for (let i = 0; i < g.P.length; i += 3) if (g.P[i + 1] < 1.2) sn.push([g.P[i], g.P[i + 2]]); } Yer.kur(sn, Mataf.KENAR, Mataf.BK);
let hata = 0; const esit = (v, ad, ek = '') => { console.log((v ? '✔ ' : '✘ ') + ad + (ek !== '' ? ' (' + ek + ')' : '')); if (!v) hata++; };
let q = 7; const rnd = () => (q = (q * 48271) % 2147483647) / 2147483647, gs = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.2832 * rnd()), C = Math.cos(21.42251713 * Math.PI / 180) * 111320, enlem = (x, z) => [21.42251713 - z / 110574, 39.82618245 + x / C];
// birbirine bağlı (yavaş gezen) GPS hatası: gerçek telefona benzer
const sapma = s => { let a = 0, b = 0; return () => { a = a * 0.93 + gs() * s * 0.37; b = b * 0.93 + gs() * s * 0.37; return [a + gs() * s * 0.25, b + gs() * s * 0.25]; }; };

function tavaf(r0, g, m = 1, tur = 7) {
  const z = new Izci('tavaf'), e = sapma(g), dt = 1 / 30; let f = -20, t = 0, top = 0, enV = 0, geri = 0, ic = 9, mak = 9, atla = 0, son = null, sonY = null, donus = 0, bolge = new Set(), bz = '', degis = 0, fark = 0, basla = false, n = 0, pay = 99;
  while (f < tur * 360 + 10) { const r = r0 === 'dam' ? Yer.damYol(f, 7) : r0;
    f += 1.15 / r * 57.2958 * m / 30; t += dt * m; const w = (Yer.HACER - f) * Math.PI / 180, h = e; if (Math.floor(t) !== Math.floor(t - dt * m)) { const [a, b] = h(), P = enlem(Math.sin(w) * r + a, -Math.cos(w) * r + b); z.olcum(t * 1000, P[0], P[1], Math.max(4, g), m); }
    const y = z.adim(dt); if (!basla && z.gecerli) { basla = true; son = null; } if (z.atla) { if (process.env.IZLE) console.log('  atla', t.toFixed(0), 'f', f.toFixed(0), 'z.f', z.f.toFixed(0), 'hedef', z.hedef().toFixed(0), 'kat', z.kat, z.yeniKat, 'D', z.D.x.toFixed(1), 'birim', z.birim.toFixed(2)); z.konumla(); atla++; son = null; } if (son) { const d = Math.hypot(y.x - son[0], y.z - son[1]); enV = Math.max(enV, d / dt / m); if (z.f < son[2] - 1e-9) geri++; let dy = Math.abs(((y.yon - sonY) % 360 + 540) % 360 - 180); donus = Math.max(donus, dy / dt / m); }
    son = [y.x, y.z, z.f]; sonY = y.yon; if (y.kat) pay = Math.min(pay, Yer.damdan(y.x, y.z)); else { ic = Math.min(ic, Yer.engel(y.x, y.z).d); mak = Math.min(mak, Math.hypot(y.x - Yer.MAKAM.x, y.z - Yer.MAKAM.z)); } fark += Math.abs(z.f - f) * r / 57.3; n++;
    const b = Rehber.tavaf({ basladi: f > 0, savt: Math.max(0, Math.floor(f / 360)), faz: z.f }, bz); if (b.k !== bz) { degis++; bz = b.k; } bolge.add(b.k); }
  return { pay, tur: Math.round(z.f / 360 * 100) / 100, enV, geri, ic, mak, atla, donus, kat: z.kat, fark: fark / n, bolge, degis };
}
for (const [r, g, m] of [[11, 4, 1], [18, 6, 1], [25, 8, 1], [25, 8, 10], [40, 10, 3], ['dam', 8, 1], ['dam', 10, 10]]) {
  const o = tavaf(r, g, m), ad = `tavaf r=${r} m, ±${g} m, ${m}×: `; esit(Math.abs(o.tur - 7) < 0.12, ad + 'görüntü 7 tur attı', o.tur); esit(o.geri === 0 && o.atla <= (r === 'dam' ? 1 : 0), ad + 'geri yürüme ve sıçrama yok', o.atla); esit(o.enV < 3.2, ad + 'en yüksek hız', o.enV.toFixed(2) + ' m/sn'); esit(o.donus < 75, ad + 'bakış ani dönmüyor', o.donus.toFixed(0) + '°/sn');
  if (r !== 'dam') { esit(o.kat === 0 && o.ic > 0.9, ad + 'Kâbe ve Hatîm duvarına girmiyor', o.ic.toFixed(2) + ' m'); esit(o.mak > 1.9, ad + 'Makâm-ı İbrâhîm\'e çarpmıyor', o.mak.toFixed(2) + ' m'); } else { esit(o.kat === 1, ad + 'üst katta gösteriliyor'); esit(o.pay > 1.9, ad + 'dam kenarındaki korkuluğun içinde', o.pay.toFixed(2) + ' m'); } esit(o.fark < 9, ad + 'gerçek yere uzaklık ort.', o.fark.toFixed(1) + ' m'); esit(['istilam', 'kapi', 'rabbena', 'savt'].every(b => o.bolge.has(b)), ad + 'bütün dua yerleri çıktı', o.degis + ' değişim');
}
// sa'y
function say(g, m = 1) {
  const z = new Izci('say'), e = sapma(g), dt = 1 / 30, L = Izci.L; let s = 0, ay = 0, bekle = 12, t = 0, savt = 0, uc = -1, enV = 0, geri = 0, atla = 0, son = null, bz = '', yesil = 0, sira = [], fark = 0, n = 0, tas = 0, basla = false;
  while (ay < 7) {
    if (bekle > 0) bekle -= dt * m; else { const yz = s > 80 && s < 135, y = ay % 2 ? -1 : 1; s += y * (yz ? 2.3 : 1.2) * dt * m; if (y > 0 ? s >= L : s <= 0) { s = y > 0 ? L : 0; ay++; bekle = 14; } } t += dt * m;
    if (Math.floor(t) !== Math.floor(t - dt * m)) { const [a, b] = e(), ee = (39.8274307 - 39.82618245) * C + Izci.M[0] * s + a, nn = (21.4217996 - 21.42251713) * 110574 + Izci.M[1] * s + b, P = enlem(ee, -nn); z.olcum(t * 1000, P[0], P[1], Math.max(4, g), m); const k = z.S.x / L, u = k <= 0.12 ? -1 : k >= 0.88 ? 1 : 0; if (u && u !== uc) { uc = u; savt++; } z.sayac(savt, true); }
    const y = z.adim(dt); if (!basla && z.gecerli) { basla = true; son = null; } if (z.atla) { if (process.env.IZLE) console.log('  atla', t.toFixed(0), 's', s.toFixed(0), 'ay', ay, 'savt', savt, 'ayak', z.ayak, 'S', z.S.x.toFixed(0), 'q', z.q.toFixed(0), 'h', z.hedef().toFixed(0)); z.konumla(); atla++; son = null; } if (son) { enV = Math.max(enV, Math.hypot(y.x - son[0], y.z - son[1]) / dt / m); if (z.q < son[2] - 1e-9) geri++; } son = [y.x, y.z, z.q]; if (y.z > 9 || y.z < -L - 9) tas++; fark += Math.abs(y.s - s); n++;
    const b = Rehber.say({ basladi: true, savt, s: y.s, ayak: z.ayak }, bz); if (b.k !== bz) { bz = b.k; sira.push(b.k); if (b.k === 'yesil') yesil++; } }
  return { savt, ayak: z.ayak, enV, geri, atla, yesil, sira, tas, fark: fark / n };
}
for (const [g, m] of [[5, 1], [12, 1], [8, 10]]) { const o = say(g, m), ad = `sa'y ±${g} m, ${m}×: `; esit(o.savt === 7, ad + 'şavt', o.savt); esit(o.geri === 0 && o.atla === 0, ad + 'geri yürüme ve sıçrama yok', o.atla); esit(o.enV < 3.9, ad + 'en yüksek hız', o.enV.toFixed(2) + ' m/sn'); esit(o.yesil >= 7 && o.yesil <= 8, ad + 'yeşil ışık duası her şavtta', o.yesil); esit(o.tas === 0 && o.fark < 14, ad + 'koridorda kaldı, uzaklık ort.', o.fark.toFixed(1) + ' m'); if (m === 1 && g === 5) console.log('   ', o.sira.join(' ')); }
// Mekke dışında
{ const z = new Izci('tavaf'); z.olcum(1000, 41, 29, 5); z.adim(0.03); esit(z.uzak && !z.atla, 'Mekke dışındaki konum görüntüyü oynatmıyor'); }
console.log(hata ? `\n${hata} HATA` : '\nHepsi tamam ✔'); process.exitCode = hata ? 1 : 0;
