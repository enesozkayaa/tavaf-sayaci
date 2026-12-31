// Deneme yürüyüşlerinin baştan sona sınanması: node test/deneme-test.js [tavaf|say|umre] [temiz|kotu]
// Uygulamadaki zincirin aynısı: yapay konum -> sayaç -> görüntüdeki yürüyüş -> dua yeri. 7'şer şavt ve duaların sırası denetlenir.
const A = '../android/assets/', yol = require('path'), B = p => require(yol.join(__dirname, A, p));
Object.assign(global, B('3b/sekil.js')); const Mataf = global.Mataf = B('3b/mataf.js'), Yer = global.Yer = B('3b/yer.js'), { Izci } = B('3b/izci.js'), Rehber = B('rehber.js'), Deneme = B('deneme.js'), { Sayac, Gecis, TAVAF, SAY } = B('sahte.js');
const sn = Object.values(Mataf.KOSE).map(k => [k[0], -k[1]]); for (const k of ['kabe', 'hatim']) { const g = Mataf[k](); for (let i = 0; i < g.P.length; i += 3) if (g.P[i + 1] < 1.2) sn.push([g.P[i], g.P[i + 2]]); } Yer.kur(sn, Mataf.KENAR, Mataf.BK);
let hata = 0; const esit = (v, ad, ek = '') => { console.log((v ? '✔ ' : '✘ ') + ad + (ek !== '' ? ' (' + ek + ')' : '')); if (!v) hata++; };

function yuru(tur, kotu, hiz, tohum) {
  let q = tohum * 7919 + 1; const rnd = () => (q = (q * 48271) % 2147483647) / 2147483647, D = new Deneme(tur, kotu, 1e12, rnd); D.hiz = hiz;
  let s = new Sayac(tur === 'say' ? SAY : TAVAF, 1e12), g = s.tur === TAVAF ? new Gecis() : null, z = new Izci(tur === 'say' ? 'say' : 'tavaf'), k = '', sira = [], son = {}, atla = 0, gecti = null;
  for (let i = 0; i < 4e5 && !D.bitti; i++) {
    D.ilerle(1000 / 30, (t, la, lo, h) => { s.ekle(t, la, lo, h); z.olcum(t, la, lo, h, hiz); if (g && g.ekle(t, la, lo, h) && s.bitti) { son.tavaf = s.savt; gecti = Math.round(100 * (g.aday.ilerleme || 0)); s = g.aday; g = null; z = new Izci('say'); k = ''; } z.sayac(s.savt, s.basladi); });
    z.adim(1 / 30); if (z.atla) { z.konumla(); atla++; }
    const b = z.tur === 'say' ? Rehber.say({ basladi: s.basladi, savt: s.savt, s: z.yer.s, ayak: z.ayak }, k) : Rehber.tavaf({ basladi: s.basladi, savt: s.savt, faz: z.f }, k); if (b.k !== k) { k = b.k; sira.push(z.tur[0] + ':' + k + (b.n != null ? b.n + 1 : '')); }
  }
  son[s.tur === SAY ? 'say' : 'tavaf'] = s.savt; return { ...son, sira, atla, gecti, sure: Math.round((D.t - 1e12) / 1000) };
}
const T = ['t:niyet', 't:istilam']; for (let i = 1; i <= 7; i++) T.push(...(i > 1 ? ['t:istilam'] : []), 't:kapi', 't:savt' + i, 't:rabbena'); T.push('t:istilam', 't:makam');
const S = ['s:safa']; for (let i = 1; i <= 7; i++) S.push('s:savt' + i, 's:yesil', 's:savt' + i, i === 7 ? 's:son' : i % 2 ? 's:merve' : 's:safa');
const temiz = d => d.filter((x, i) => !(x === 't:istilam' && d[i + 1] === 't:makam') && x !== d[i - 1]).join(' ');
const [, , TUR, GPS] = process.argv;      // test.sh bölümleri aynı anda çalıştırır
for (const tur of ['tavaf', 'say', 'umre']) for (const kotu of [false, true]) {
  if ((TUR && TUR !== tur) || (GPS && (GPS === 'kotu') !== kotu)) continue;
  let tam = 0, sirali = 0, atla = 0, n = 25, o, kot = ''; for (let i = 1; i <= n; i++) { o = yuru(tur, kotu, [1, 3, 10][i % 3], i + (kotu ? 100 : 0)); const v = (tur === 'say' || o.tavaf === 7) && (tur === 'tavaf' || o.say === 7), b = temiz([...(tur === 'say' ? [] : T), ...(tur === 'tavaf' ? [] : S)]); if (v) tam++; if (temiz(o.sira) === b) sirali++; else if (!kot) kot = o.sira.join(' '); atla += o.atla; }
  const ad = `${tur}${kotu ? ' (kötü GPS)' : ''}: `; esit(tam >= n - (kotu ? 1 : 0), ad + "7'şer şavt doğru", tam + '/' + n); esit(sirali >= n - (kotu ? 6 : 0), ad + 'dualar doğru sırada çıktı', sirali + '/' + n); esit(atla <= (tur === 'umre' ? n : 0), ad + (tur === 'umre' ? 'görüntü yalnız Safâ\'ya geçerken karardı' : 'görüntü sıçramadı'), atla); if (kot && !kotu) console.log('    ' + kot);
  console.log(`    süre ${Math.round(o.sure / 60)} dk${o.gecti != null ? `, sa'ye geçiş yolun %${o.gecti}'inde` : ''}`);
}
console.log(hata ? `\n${hata} HATA` : '\nHepsi tamam ✔'); process.exitCode = hata ? 1 : 0;
