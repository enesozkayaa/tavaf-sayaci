// Kisve'deki ve dualardaki âyetleri Kur'an metniyle karşılaştırır: node araclar/ayet-denetle.js
// Kur'an metni: Desktop\KuranWidget\android\assets\veri\kuran.json (QuranEnc). Harekeler ve elif yazımı (Mushaf/yeni yazım farkı) yok sayılır, harf iskeleti birebir tutmalıdır.
const fs = require('fs'), path = require('path');
const sade = s => s.normalize('NFC').replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200c-\u200f\ufeff]/g, '').replace(/[اأإآٱءئؤ]/g, '').replace(/[ىيی]/g, 'ي').replace(/ة/g, 'ه').replace(/[^\u0621-\u064A]/g, '');
const ham = JSON.parse(fs.readFileSync(require('path').join(__dirname, '../../KuranWidget/android/assets/veri/kuran.json'), 'utf8'));
const metinler = []; (function gez(o, yol) { if (typeof o === 'string') { if (/[\u0621-\u064A]/.test(o)) metinler.push(o); return; } if (o && typeof o === 'object') for (const k in o) gez(o[k], yol + '/' + k); })(ham, '');
const kuran = metinler.map(sade).join(''), iskelet = s => s.replace(/[يو]/g, ''), kuran2 = iskelet(kuran);   // Mushaf yazımı: إبرهم / إبراهيم, ترضىها / ترضاها gibi farklar
const varMi = s => kuran.includes(sade(s)) || kuran2.includes(iskelet(sade(s)));
module.exports = { sade, kuran, varMi };
if (require.main === module) {
  let kotu = 0; const bak = (ad, s) => { const v = varMi(s); if (!v) { kotu++; console.log('✘', ad, s); } };
  console.log('Kur\'an metni:', metinler.length, 'parça,', kuran.length, 'harf');
  const Y = require('./kisve-yazi.js'), besmele = 'بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ ';
  Y.kusak.forEach((s, i) => bak('kuşak ' + i, s.replace(besmele, ''))); Y.pano.forEach((s, i) => bak('pano ' + i, s)); Y.perde.forEach((s, i) => bak('perde ' + i, s.replace('|', ' '))); bak('ihlâs', Y.ihlas.join(' ').split(' وَلَمْ يَكُنْ')[0]);   // 4. âyet kaynak dosyada yok
  const d = path.join(__dirname, '../android/assets/dua.js');
  if (fs.existsSync(d)) { const D = new Function(fs.readFileSync(d, 'utf8') + ';return DUA;')(); let n = 0; const gez = o => { if (Array.isArray(o)) o.forEach(gez); else if (o && typeof o === 'object') { if (o.ayet && o.ar) { n++; bak('dua ' + o.ayet, o.ar); } Object.values(o).forEach(gez); } }; gez(D); console.log('duadaki âyet sayısı:', n); }
  console.log(kotu ? kotu + ' uyuşmayan var' : 'Hepsi tamam ✔'); process.exitCode = kotu ? 1 : 0;
}
