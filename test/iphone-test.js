// Tarayıcı (iPhone) sürümü: sayfa yenilense, ekran kapansa sayı kaybolmuyor ve sessizce şaşmıyor mu? test.sh çağırır.
//   node test/iphone-test.js [sakla|bosluk-tavaf|bosluk-say|haber|yon]   (boşsa hepsi)
const fs = require('fs'), yol = require('path'), vm = require('vm'), KOD = fs.readFileSync(yol.join(__dirname, '../android/assets/sahte.js'), 'utf8'), { Sayac, TAVAF, SAY, yolYaz, yolAc } = require('../android/assets/sahte.js');
let hata = 0; const bak = (iyi, yazi) => { console.log((iyi ? '✔ ' : '✘ ') + yazi); if (!iyi) hata++; }, istek = process.argv[2], calis = (ad, is) => { if (!istek || istek === ad) is(); };
let tohum = 7; const R = () => { tohum = (tohum + 0x6D2B79F5) | 0; let t = Math.imul(tohum ^ (tohum >>> 15), 1 | tohum); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }, arasi = (a, b) => a + (b - a) * R(), N = () => Math.sqrt(-2 * Math.log(R() + 1e-12)) * Math.cos(2 * Math.PI * R());

// ---- küçük bir tarayıcı sekmesi ----
class Depo { constructor(sinir = 25e5) { this.m = new Map(); this.sinir = sinir; } get length() { return this.m.size; } key(i) { return [...this.m.keys()][i]; } getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } removeItem(k) { this.m.delete(k); } get boy() { let n = 0; for (const [k, v] of this.m) n += k.length + v.length; return n; } setItem(k, v) { v = String(v); if (this.boy - (this.m.has(k) ? this.m.get(k).length + k.length : 0) + k.length + v.length > this.sinir) throw new Error('QuotaExceededError'); this.m.set(k, v); } }
function sekme(depo, saat, ek = {}) {
  const din = {}, bek = new Map(), sozler = [], araliklar = []; let no = 0; const w = { console, Math, JSON, Promise, String, Object, document: { hidden: false, addEventListener: (o, f) => (din[o] = din[o] || []).push(f) }, localStorage: depo, performance: { now: () => saat.t }, setInterval: f => araliklar.push(f), setTimeout: () => 0, clearTimeout: () => { }, screen: { orientation: { angle: 0 } }, speechSynthesis: { speak(u) { sozler.push(u.m); }, cancel() { } }, SpeechSynthesisUtterance: function (m) { this.m = m; },
    addEventListener: (o, f) => (din[o] = din[o] || []).push(f), removeEventListener: (o, f) => { din[o] = (din[o] || []).filter(x => x !== f); }, navigator: { maxTouchPoints: 5, geolocation: { watchPosition: (c, h) => { bek.set(++no, [c, h]); return no; }, clearWatch: i => bek.delete(i), getCurrentPosition: () => { } } }, ...ek }; w.window = w; w.Date = class extends Date { static now() { return saat.t; } };
  vm.createContext(w); vm.runInContext(KOD, w); const A = w.Android; return { A, w, sozler, tik: () => araliklar.forEach(f => f()), durum: () => JSON.parse(A.durum()), olay: (o, e = {}) => (din[o] || []).slice().forEach(f => f(e)), gizle(h) { w.document.hidden = h; this.olay('visibilitychange'); }, konum: (la, lo, h) => { if (!w.document.hidden) for (const [c] of [...bek.values()]) c({ timestamp: saat.t, coords: { latitude: la, longitude: lo, accuracy: h } }); }, dinleyen: () => bek.size };
}
const T0 = 1.8e12, ayni = (a, b) => ['tur', 'savt', 'basladi', 'ilerleme', 'noktaSayisi', 'elle', 'guven', 'safada', 'geriAlinir'].every(k => a[k] === b[k]);

calis('sakla', () => {
  // telefondaki sınamanın yürüyüşleri (yapay umreler, bozuk GPS dahil)
  const Y = []; for (const s of fs.readFileSync(yol.join(__dirname, '../build/test/kiyas.txt'), 'utf8').trim().split(/\r?\n/)) { if (s === 'yeni') Y.push([]); else if (s[0] !== '!') Y[Y.length - 1].push(s.split(';').slice(0, 4).map(Number)); }
  Y.length = 6;      // sonrakilerde konum bilerek kesiliyor
  let fark = 0, yenileme = 0, nokta = 0, soru = 0;
  for (const P of Y) {
    const z0 = P[0][0], s1 = { t: T0 }, s2 = { t: T0 }, a = sekme(new Depo(), s1), d2 = new Depo(); let b = sekme(d2, s2); a.A.basla('tavaf', false); b.A.basla('tavaf', false);
    for (const [z, la, lo, h] of P) { s1.t = s2.t = T0 + 1000 + z - z0; a.konum(la, lo, h); if (R() < 0.012) { b = sekme(d2, s2); yenileme++; } b.konum(la, lo, h); nokta++; const x = a.durum(), y = b.durum(); if (!ayni(x, y)) { if (!fark++) console.log('ilk fark', nokta, x, y); } if (y.supheli) soru++; }
    a.A.bitir(); b.A.bitir(); const k = q => JSON.parse(q.A.oturumlar()).map(o => [o.tur, o.savt, o.noktaSayisi]).join('|'); if (k(a) !== k(b)) { fark++; console.log('kayıt farkı', k(a), k(b)); }
  }
  bak(!fark && !soru, `sayfa ${yenileme} kez yenilendi, ${nokta} konumun hepsinde sayı aynı (${fark} fark, ${soru} gereksiz soru)`);

  const P = Y[0].concat(Y[1]).map(p => [T0 + p[0], p[1], p[2], p[3], 3, 1]), k = yolYaz(P), g = yolAc(k); bak(g.length === P.length && g.every((p, i) => Math.abs(p[0] - P[i][0]) <= 50 && Math.abs(p[1] - P[i][1]) < 6e-7 && Math.abs(p[2] - P[i][2]) < 6e-7 && p[4] === 3 && p[5] === 1), `yol yazısı geri açılıyor (nokta başına ${(k.length / P.length).toFixed(1)} harf)`);
  bak(JSON.stringify(yolAc(yolYaz([[0, -33.5, -70.25, 0, 0, 0], [5e7, 60, 179.999999, 65000, -3, 1]]))) === '[[0,-33.5,-70.25,0,0,0],[50000000,60,179.999999,65000,-3,1]]', 'uç değerler de geri açılıyor');

  // depolama dar: eski yollar silinir, sayılar ve süren sayım kalır
  { const depo = new Depo(3e5), saat = { t: T0 }; depo.setItem('baskaUygulama', 'x'.repeat(2e5)); let iyi = true, b = sekme(depo, saat); const P = Y[0], TUR = 14; for (let u = 0; u < TUR; u++) { b.A.basla('tavaf', false); let i = 0; for (const [z, la, lo, h] of P) { saat.t += 1000; b.konum(la, lo, h); if (++i % 900 === 0) { const o = b.durum(); b = sekme(depo, saat); if (!ayni(o, b.durum())) iyi = false; } } b.A.bitir(); saat.t += 6e5; }
    const o = JSON.parse(b.A.oturumlar()), dolu = o.filter(x => JSON.parse(b.A.oturum(x.id)).noktalar.length).length; bak(iyi && o.length >= TUR && dolu >= 2 && dolu < o.length && depo.getItem('baskaUygulama').length === 2e5, `yer dolunca eski yol çizgileri siliniyor, ${o.length} kaydın sayısı duruyor (${dolu} tanesinin çizgisi var)`); }
  { const saat = { t: T0 }, b = sekme({ getItem() { throw 1; }, setItem() { throw 1; }, removeItem() { throw 1; }, get length() { throw 1; } }, saat); b.A.basla('tavaf', false); for (const [, la, lo, h] of Y[0]) { saat.t += 1000; b.konum(la, lo, h); } const a = sekme(new Depo(), { t: T0 }); a.A.basla('tavaf', false); bak(b.durum().noktaSayisi > 100 && b.durum().calisiyor, 'saklama hiç açılmasa da sayım sürüyor'); }

  // iki sekme: yalnız görünen sayar, sayı birinden ötekine geçer
  { const depo = new Depo(), saat = { t: T0 }, P = Y[0], a = sekme(depo, saat), ver = (s, i, j) => { for (const [, la, lo, h] of P.slice(i, j)) { saat.t += 1000; s.konum(la, lo, h); } }; a.A.basla('tavaf', false); ver(a, 0, 400); const o = a.durum(); a.gizle(true); const b = sekme(depo, saat), iyi1 = ayni(o, b.durum()); ver(b, 400, 800); const p = b.durum(); b.gizle(true); a.gizle(false); const iyi2 = ayni(p, a.durum()); ver(a, 800, 900); b.gizle(false); const iyi3 = ayni(a.durum(), b.durum()); ver(a, 900, 901); bak(iyi1 && iyi2 && iyi3 && !a.durum().calisiyor && b.durum().calisiyor && a.dinleyen() === 0 && b.dinleyen() === 1, 'iki sekmede yalnız son görünen sayıyor, sayı kaybolmuyor'); }
  { const depo = new Depo(), saat = { t: T0 }, a = sekme(depo, saat); a.A.basla('tavaf', false); for (const [, la, lo, h] of Y[0].slice(0, 600)) { saat.t += 1000; a.konum(la, lo, h); } const o = a.durum(); a.gizle(true); saat.t += 3e6; a.olay('pagehide'); const b = sekme(depo, saat), y = b.durum(); b.A.basla('tavaf', true); b.A.bitir(); const y2 = b.durum(), gizli = JSON.parse(b.A.oturumlar()).length; b.A.devamEt(); const s = b.durum(); b.A.bitir(); bak(!y.calisiyor && y.yarim && y.yarim.savt === o.savt && y2.yarim && gizli === 0 && ayni(o, s) && !b.durum().yarim && JSON.parse(b.A.oturumlar()).length === 1, 'uzun aradan sonra yarım sayım soruluyor, deneme onu bozmuyor, devam edince aynı sayı'); }
});

// ---- ekran kapalı kaldıysa: sayı yanlış çıkabilecek her durumda soruluyor mu? ----
const KA = { lat: 21.42251713, lon: 39.82618245 }, HA = { lat: 21.4224985, lon: 39.8262546 }, SF = { lat: 21.4217996, lon: 39.8274307 }, MR = { lat: 21.4251754, lon: 39.8271276 }, KX = 111320 * Math.cos(KA.lat * Math.PI / 180), KY = 110574, HY = Math.atan2((HA.lon - KA.lon) * KX, (HA.lat - KA.lat) * KY);
function yuruyus(tur) {      // her saniye için [enlem, boylam, gerçek şavt (1…), bölümün neresinde]
  const L = [], v0 = tur === TAVAF ? arasi(0.45, 1.5) : arasi(0.8, 1.5); let v = v0;
  if (tur === TAVAF) { const r0 = R() < 0.3 ? arasi(9, 16) : arasi(16, R() < 0.3 ? 110 : 45), son = (Math.floor(arasi(2, 7)) + arasi(0.3, 0.7)) * 360; let f = -arasi(5, 25), r = r0, dur = 0; while (f < son) { v += (v0 - v) * 0.05 + N() * 0.05; if (R() < 0.001) dur = arasi(20, 200); if (dur > 0) dur--; else { r = Math.max(8.5, r + (r0 - r) * 0.02 + N() * 0.12); f += Math.max(0, v) / r * 180 / Math.PI; } const a = HY - f * Math.PI / 180; L.push([KA.lat + r * Math.cos(a) / KY, KA.lon + r * Math.sin(a) / KX, Math.floor(f / 360) + 1, ((f / 360) % 1 + 1) % 1]); } }
  else { const son = Math.floor(arasi(2, 7)) + arasi(0.35, 0.65); let s = 0, bekle = arasi(10, 90); while (s < son) { v += (v0 - v) * 0.05 + N() * 0.04; const o = s % 1, yesil = o > 0.2 && o < 0.36; if (bekle > 0) bekle--; else { const e = Math.floor(s); s += Math.max(0.2, yesil ? v * 1.6 : v) / 378; if (Math.floor(s) > e) { s = Math.floor(s); bekle = arasi(0, 60); s += 1e-6; } } const n = Math.floor(s), q = s - n, t = n % 2 ? 1 - q : q; L.push([SF.lat + (MR.lat - SF.lat) * t, SF.lon + (MR.lon - SF.lon) * t, n + 1, q]); } }
  return L;
}
// GPS gürültüsü yürüyüşle birlikte bir kez üretilir: kesintili ve kesintisiz sayım aynı konumları görür
function gurultu(L) { const gp = arasi(2.5, 6), E = []; let ex = 0, ey = 0; for (let i = 0; i < L.length; i++) { ex += -ex * 0.08 + N() * gp * 0.4; ey += -ey * 0.08 + N() * gp * 0.4; E.push([ex, ey]); } return { gp, E }; }
// Sayacın kendisi KesintiTest.java'da sınanıyor (iki sayacın aynı olduğunu sahte-test.js denetliyor). Burada tarayıcı köprüsü: ekran a. saniyede kapanıp g saniye sonra açılıyor, yenile: arada sayfa da kapanıyor
function sina(tur, L, G, a, g, cevapla, yenile) {
  const depo = new Depo(), saat = { t: T0 }; let s = sekme(depo, saat), sup = 0, soru = 0; s.A.basla(tur === TAVAF ? 'tavaf' : 'say', false);
  for (let i = 0; i < L.length; i++) {
    saat.t = T0 + 1000 * (i + 1); if (i === a) s.gizle(true); if (i === a + g) { if (yenile) s = sekme(depo, saat); else s.gizle(false); } if (i >= a && i < a + g) continue; s.konum(L[i][0] + G.E[i][1] / KY, L[i][1] + G.E[i][0] / KX, Math.max(4, G.gp * 1.6));
    if (i < a || i % 3) continue; const d = s.durum(); if (d.supheli && !sup) { sup = saat.t; soru++; } if (cevapla && d.supheli && saat.t - sup >= 6000) s.A.savtSec(L[i][2], d.hizada ? (L[i][3] < 0.5 ? 1 : 2) : 0);      // kullanıcı soruyu okuyup cevaplıyor
  } return { fark: s.durum().savt - (L[L.length - 1][2] - 1), soru };
}
const kesintisiz = (tur, L, G) => { const s = new Sayac(tur, T0); L.forEach((p, i) => s.ekle(T0 + 1000 * (i + 1), p[0] + G.E[i][1] / KY, p[1] + G.E[i][0] / KX, Math.max(4, G.gp * 1.6))); return s.savt - (L[L.length - 1][2] - 1); };
for (const [is, ad, tur] of [['bosluk-tavaf', 'tavaf', TAVAF], ['bosluk-say', "sa'y", SAY]]) calis(is, () => {
    let n = 0, sessiz = 0, yanlis = 0, cevapli = 0, soru = 0; while (n < 36) {
      const L = yuruyus(tur), g = Math.round(R() < 0.5 ? arasi(6, 90) : arasi(90, 900)), G = gurultu(L); if (L.length < g + 80 || kesintisiz(tur, L, G)) continue; n++; const a = Math.floor(arasi(1, L.length - g - 60)), o = sina(tur, L, G, a, g, false, n % 2); if (o.fark) { yanlis++; if (!o.soru) sessiz++; } if (o.soru) { soru++; if (sina(tur, L, G, a, g, true, n % 2).fark) cevapli++; }
    }
    bak(!sessiz && soru > 8 && cevapli <= 1, `${ad}: ekran ${n} yürüyüşte 6 sn - 15 dk kapandı, yarısında sayfa da kapandı; ${yanlis} kez sayı şaşabilirdi, sormadan geçilen ${sessiz}; cevaptan sonra doğru ${soru - cevapli}/${soru}`);
});

// ---- konum kesilince ne söylüyor, saçını kes hatırlatması ne zaman çıkıyor? ----
calis('haber', () => {
  const daire = f => { const a = HY - f * 2 * Math.PI; return [KA.lat + 30 * Math.cos(a) / KY, KA.lon + 30 * Math.sin(a) / KX]; }, yol = s => { const n = Math.floor(s), q = s - n, t = n % 2 ? 1 - q : q; return [SF.lat + (MR.lat - SF.lat) * t, SF.lon + (MR.lon - SF.lon) * t]; };
  const kur = (tur, yer) => { const saat = { t: T0 }, s = sekme(new Depo(), saat); s.A.basla(tur, false); s.sozler.length = 0; let x = 0; return { s, git: (n, hiz, var_ = true, h = 6) => { for (let i = 0; i < n; i++) { saat.t += 1000; x += hiz; if (var_) s.konum(...yer(x), h); if (i % 5 === 0) s.tik(); } }, soz: () => s.sozler.splice(0).join(' | ') }; };
  const T = 1.1 / (60 * Math.PI), Y = 1.3 / 378, KES = 'Konum gelmiyor, sayamıyorum. Gelene kadar şaftını sen say.';
  { const k = kur('tavaf', daire); k.git(100, T); k.git(30, T, false); const bir = k.soz(); k.git(35, T); const iki = k.soz(); bak(!bir && !iki, '30 saniyelik kesintide boşuna uyarmıyor'); }
  { const k = kur('tavaf', daire); k.git(100, T); k.git(170, T, false); const bir = k.soz(), y = k.s.durum().yas; k.git(20, T); const iki = k.soz(), d = k.s.durum(); k.s.A.savtSec(2, 0); k.git(150, T); const uc = k.soz(); bak(bir === KES && y >= 160 && iki === 'Sayım durmuştu. Kaçıncı şaftta olduğunu seç.' && d.supheli && uc === 'İkinci şaft tamamlandı.' && !k.s.durum().supheli, 'uzun kesintide bir kez haber veriyor, dönünce soruyor, cevaptan sonra normal sürüyor'); if (bir !== KES) console.log({ bir, y, iki, uc, d }); }
  { const k = kur('tavaf', daire); k.git(100, T); k.git(170, T, false); k.soz(); k.git(180, T); const s = k.soz(); bak(/^Sayım durmuştu.*\| Sayaçta 1 şaft var ama arada durmuştu/.test(s), 'cevap gelmeden sayılan şavt kesinmiş gibi söylenmiyor'); if (!/Sayaçta 1/.test(s)) console.log(s); }
  { const k = kur('tavaf', daire); k.git(100, T); k.git(120, T, true, 80); const s = k.soz(), d = k.s.durum(); bak(s === KES && d.yas >= 115 && d.savt === 0, 'GPS çok zayıfken de (±80 m) sayamadığını söylüyor'); if (s !== KES) console.log(s, d.yas); }
  { const k = kur('say', yol); k.git(20, 0); k.git(Math.round(0.55 / Y), Y); k.git(170, 0, false); const a = k.soz(); k.git(15, Y); const b = k.soz(); bak(a === KES && (b === 'Konum geldi, sayım sürüyor.' || /^Sayım durmuştu/.test(b)), "sa'yde konum dönünce sayımın sürdüğünü ya da sorunu söylüyor"); }
  { const k = kur('say', yol); k.git(20, 0); k.git(Math.round(4.4 / Y), Y); k.git(500, Y, false); k.git(Math.round(2.2 / Y), Y); const d = k.s.durum(); k.s.A.savtSec(8, 0); const e = k.s.durum(); bak(d.supheli && !d.sacBekliyor && e.savt === 7 && e.sacBekliyor > 0, "sayı şüpheliyken 'saçını kes' demiyor, cevap verilince hatırlatıyor"); if (!d.supheli || !e.sacBekliyor) console.log(d, e); }
  { const k = kur('say', yol); k.git(20, 0); k.git(Math.round(6.3 / Y), Y); const a = k.s.durum().sacBekliyor; k.s.A.elle(1); const b = k.s.durum().sacBekliyor; bak(!a && b > 0, 'yedinci şavt elle eklenince de hatırlatıyor'); }
  // Mekke ezanı: 10 dakika kala bir kez, şavttan sonra; sayıma dokunmaz
  { const kos = (ez, ek = () => { }) => { const k = kur('tavaf', daire), b = T0; ek(k); if (ez) k.s.A.ezanlar(ez(b)); k.git(1290, T); return { s: k.soz(), d: k.s.durum(), k }; }, sade = kos(), a = kos(b => `${b - 5e3}=Öğle;${b + 9e5}=İkindi;${b + 9e6}=Akşam`), c = kos(b => `${b + 342e3 + 655e3}=İkindi`), kap = kos(b => `${b + 9e5}=İkindi`, k => { const d = JSON.parse(k.s.A.ayarlar()); d.sesli = d.titresim = false; k.s.A.ayarKaydet(JSON.stringify(d)); });
    bak(/İkindi ezanına 10 dakika var\./.test(a.s) && a.s.split('ezan').length === 2, 'ezana 10 dakika kala bir kez söylüyor'); if (a.s.split('ezan').length !== 2) console.log(a.s);
    bak(/^Birinci şaft tamamlandı\. \| İkinci şaft tamamlandı\. \| İkindi ezanına 10 dakika var\. \| Üçüncü/.test(c.s), 'şavt bitmek üzereyken bekliyor, önce şavtı söylüyor'); if (!/tamamlandı\. \| İkindi/.test(c.s)) console.log(c.s);
    bak([a, c, kap].every(x => ayni(x.d, sade.d) && x.d.uzaklik === sade.d.uzaklik) && sade.d.savt >= 7 && !kap.s && !/ezan/.test(sade.s), 'ezan haberi sayımı değiştirmiyor, ses kapalıysa söylemiyor'); }
  { const depo = new Depo(), saat = { t: T0 }, L = `${T0 + 7e5}=Akşam`, don = (s, i, j) => { for (; i < j; i++) { saat.t += 1000; s.konum(...daire(i * T), 6); if (i % 5 === 0) s.tik(); } }; let s = sekme(depo, saat); s.A.basla('tavaf', false); s.A.ezanlar(L); don(s, 1, 90); const a = s.sozler.filter(x => /ezan/.test(x)).length; s = sekme(depo, saat); s.A.ezanlar(L); don(s, 90, 160); const b = s.sozler.filter(x => /ezan/.test(x)).length, y = sekme(new Depo(), saat); y.A.basla('tavaf', true); y.A.ezanlar(`${saat.t + 5e5}=Akşam`); y.tik(); bak(a === 1 && b === 0 && !y.sozler.some(x => /ezan/.test(x)), 'sayfa yenilenince aynı ezanı yeniden söylemiyor, denemede hiç söylemiyor'); }
  // 2.2 ile başlamış, güncelleme sırasında süren sayım
  { const depo = new Depo(), saat = { t: T0 }; let s = sekme(depo, saat); s.A.basla('tavaf', false); for (let i = 1; i < 400; i++) { saat.t += 1000; s.konum(...daire(i * T), 6); } const o = s.durum(), d = JSON.parse(depo.getItem('tavafSayaciSuren')); for (const k of ['supheliSn', 'supheliCok', 'sonKonum', 'sonLat', 'sonLon', 'bekleyen', 'donus', 'kesit']) delete d.s[k]; for (const k of ['sonZaman', 'yolda', 'disari']) delete d.gecis[k]; d.sonOlcum = saat.t; d.gizli = 0; d.supheli = null; depo.setItem('tavafSayaciSuren', JSON.stringify(d)); s = sekme(depo, saat); saat.t += 1000; s.konum(...daire(400 * T), 6); const y = s.durum(); d.supheli = { sn: 200, enCok: 2 }; depo.setItem('tavafSayaciSuren', JSON.stringify(d)); const z = sekme(depo, saat).durum(); bak(y.savt === o.savt && !y.supheli && z.supheli && z.supheli.sn === 200, '2.2 ile başlamış sayım güncellemeden sonra şaşmadan sürüyor'); if (y.supheli) console.log(o, y); }
});

// ---- iPhone'un yön algılayıcısı ----
calis('yon', () => {
  const D = Math.PI / 180, cap = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], aci = x => Math.abs(((x % 360) + 540) % 360 - 180); let enCok = 0, egimHata = 0, n = 0, dik = 0, dikN = 0;
  // telefonun ekran açısı, kameranın baktığı yön ve eğim, elde hafif yana yatma verilince algılayıcının vereceği alfa, beta, gama ve pusula
  const olay = (ekran, yon, egim, yana, ref) => {
    const c = Math.cos(egim * D), b = [Math.sin(yon * D) * c, Math.cos(yon * D) * c, Math.sin(egim * D)], z = b.map(v => -v), u0 = [-Math.sin(yon * D) * b[2], -Math.cos(yon * D) * b[2], c], s0 = cap(u0, z), u = [0, 1, 2].map(k => u0[k] * Math.cos(yana * D) + s0[k] * Math.sin(yana * D)), g = cap(u, z), e = ekran * D;
    const x = [0, 1, 2].map(k => g[k] * Math.cos(e) + u[k] * Math.sin(e)), y = [0, 1, 2].map(k => u[k] * Math.cos(e) - g[k] * Math.sin(e));
    // R = Rz(alfa) Rx(beta) Ry(gama): y = R'nin 2. sütunu, 3. satır = (-cosβ sinγ, sinβ, cosβ cosγ)
    const beta = Math.asin(Math.max(-1, Math.min(1, y[2]))) / D, gama = Math.atan2(-x[2], z[2]) / D, alfa = Math.atan2(-y[0], y[1]) / D; return { alpha: ((alfa + ref) % 360 + 360) % 360, beta, gamma: gama, webkitCompassHeading: ((Math.atan2(y[0], y[1]) / D - 3.6) % 360 + 360) % 360, webkitCompassAccuracy: 8, yatay: Math.hypot(y[0], y[1]) };
  };
  for (const ekran of [0, 90, 270]) for (let i = 0; i < 150; i++) {
    const saat = { t: 1000 }, s = sekme(new Depo(), saat, { DeviceOrientationEvent: function () { } }); s.w.screen.orientation.angle = ekran; const yon = arasi(0, 360), egim = arasi(-75, 25), yana = arasi(-8, 8), ref = arasi(0, 360), gur = arasi(0, 5), o = olay(ekran, yon, egim, yana, ref); if (o.yatay < 0.35) { if (egim < -4 && egim > -18 && Math.abs(yana) < 2) { s.A.yonBasla(); for (let k = 0; k < 9; k++) { saat.t += 60; s.olay('deviceorientation', o); } dik = Math.max(dik, aci(+s.A.yon().split(',')[0] - yon)); dikN++; } continue; } n++; s.A.yonBasla();
    for (let k = 0; k < 60; k++) { saat.t += 60; s.olay('deviceorientation', Object.assign({}, o, { webkitCompassHeading: (o.webkitCompassHeading + N() * gur + 360) % 360 })); } const v = s.A.yon().split(',').map(Number); enCok = Math.max(enCok, aci(v[0] - yon) - gur * 0.8 - Math.abs(yana) * 1.6);      // yana yatırınca yön de o kadar kayar (Android'deki gibi)
    egimHata = Math.max(egimHata, Math.abs(v[1] - egim)); if (aci(v[0] - yon) > 20) console.log({ ekran, yon, egim, yana, v });
  }
  bak(dikN > 2 && dik < 5, `telefon dik tutulurken de yön geliyor (${dikN} duruş, en çok ${dik.toFixed(1)}°)`);
  bak(n > 200 && enCok < 3 && egimHata < 2, `iPhone pusulası: ${n} duruşta (dik, yatık, sağa sola çevrili) yön yana yatma payı dışında en çok ${Math.max(0, enCok).toFixed(1)}°, eğim ${egimHata.toFixed(1)}° şaşıyor`);
});
process.exitCode = hata ? 1 : 0; console.log(hata ? `${hata} sorun ✘` : 'Hepsi tamam ✔');
