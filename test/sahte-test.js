// Tarayıcı sürümündeki sayaç (sahte.js) telefondakiyle (Sayac.java, Gecis.java) aynı sonucu veriyor mu? test.sh çağırır.
const fs = require('fs'), yol = require('path'), { Sayac, Gecis, TAVAF } = require('../android/assets/sahte.js');
let t, s, g, k = -1, n = 0, hata = 0, soru = 0, ters = 0, once = false;
for (const satir of fs.readFileSync(yol.join(__dirname, '../build/test/kiyas.txt'), 'utf8').trim().split(/\r?\n/)) {
  if (satir === 'yeni') { t = new Sayac(TAVAF, 17e11); s = null; g = new Gecis(t); k++; continue; }
  if (satir[0] === '!') { const [is, a, b] = satir.slice(1).split(';'), x = s || t; if (is === 'elle') x.elle(+a); else if (is === 'buradan') x.buradanBasla(); else if (is === 'kur') x.savtKur(+a, +b); else if (is === 'gec') s = g.aday || g.yeniSay(+a); else throw new Error(satir); continue; }
  const [z, la, lo, h, tur, savt, bas, il, sn, cok, bak, hiza, kesik, aday, uyari] = satir.split(';'), a = [+z, +la, +lo, +h];
  if (s) s.ekle(...a); else { t.ekle(...a); if (g.ekle(...a) && t.bitti) s = g.aday; } const x = s || t; n++; if (x.supheli && !once) soru++; once = x.supheli;
  const biz = [x.tur, x.savt, x.basladi, x.supheliSn, x.supheliCok, x.bakiliyor, x.hizada, x.kesik(+z + 60000), !g.aday || s ? '' : g.aday.savt + ',' + g.aday.supheliCok, x.uyari || ''].join(';'); if (/^Ters/.test(uyari)) ters++;
  if (biz !== [tur, savt, bas, sn, cok, bak, hiza, kesik, aday, uyari].join(';') || Math.abs(x.ilerleme - il) > 1e-6) { if (!hata++) console.log('ilk fark: yürüyüş', k, biz, x.ilerleme, satir); }
}
const kotu = hata || soru < 10 || ters < 50; console.log((kotu ? '✘ ' : '✔ ') + `telefon ve tarayıcı sayaçları aynı (${n} konum, ${soru} şüphe, ${ters} ters yön uyarısı, ${hata} fark)`); process.exitCode = kotu ? 1 : 0;
