// Tarayıcı sürümündeki sayaç (sahte.js) telefondakiyle (Sayac.java, Gecis.java) aynı sonucu veriyor mu? test.sh çağırır.
const fs = require('fs'), yol = require('path'), { Sayac, Gecis, TAVAF } = require('../android/assets/sahte.js');
let t, s, g, i = 0, k = -1, n = 0, hata = 0;
for (const satir of fs.readFileSync(yol.join(__dirname, '../build/test/kiyas.txt'), 'utf8').trim().split(/\r?\n/)) {
  if (satir === 'yeni') { t = new Sayac(TAVAF, 5); s = null; g = new Gecis(); i = 0; k++; continue; }
  const [z, la, lo, h, tur, savt, bas, il] = satir.split(';'), a = [+z, +la, +lo, +h]; if (i === 700 && !s) t.elle(1); if (i === 760 && !s) t.elle(-1); if (i === 300 && k === 2) t.buradanBasla();
  if (s) s.ekle(...a); else { t.ekle(...a); if (g.ekle(...a) && t.bitti) s = g.aday; } const x = s || t; i++; n++;
  if (x.tur !== +tur || x.savt !== +savt || String(x.basladi) !== bas || Math.abs(x.ilerleme - il) > 1e-6) { if (!hata++) console.log('ilk fark: yürüyüş', k, 'adım', i, [x.tur, x.savt, x.basladi, x.ilerleme], satir); }
}
console.log((hata ? '✘ ' : '✔ ') + `telefon ve tarayıcı sayaçları aynı (${n} konum, ${hata} fark)`); process.exitCode = hata ? 1 : 0;
