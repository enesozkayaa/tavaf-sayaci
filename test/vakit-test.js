// Mekke ezan vakitleri: hesap yayımlanmış takvimle aynı mı, satır doğru yazıyor mu?  node test/vakit-test.js
const Vakit = require('../android/assets/vakit.js'), { spawnSync } = require('child_process'), GUN = 864e5, DK = 6e4;
let hata = 0; const bak = (iyi, ad, ...ek) => { console.log((iyi ? '✔ ' : '✘ ') + ad); if (!iyi) { hata++; ek.forEach(e => console.log('    ', JSON.stringify(e))); } }, an = (g, s) => Date.parse(`${g}T${s}:00+03:00`);

// Yayımlanmış Mekke vakitleri: imsak, güneş, öğle, ikindi, akşam, yatsı. Öğleden sonrası 12 saatlik yazılı
const YAYIN = `
R 2023-03-23 05:06 06:22 12:28 03:53 06:33 08:33|03-24 05:05 06:21 12:28 03:53 06:33 08:33|03-25 05:04 06:20 12:27 03:52 06:34 08:34|03-26 05:03 06:19 12:27 03:52 06:34 08:34|03-27 05:02 06:18 12:27 03:52 06:34 08:34|03-28 05:01 06:17 12:26 03:52 06:35 08:35|03-29 05:00 06:16 12:26 03:51 06:35 08:35|03-30 04:59 06:16 12:26 03:51 06:35 08:35|03-31 04:58 06:15 12:25 03:51 06:36 08:36|04-01 04:57 06:14 12:25 03:50 06:36 08:36|04-02 04:56 06:13 12:25 03:50 06:36 08:36|04-03 04:55 06:12 12:25 03:50 06:37 08:37|04-04 04:54 06:11 12:24 03:50 06:37 08:37|04-05 04:53 06:10 12:24 03:49 06:37 08:37|04-06 04:52 06:09 12:24 03:49 06:38 08:38|04-07 04:51 06:08 12:23 03:49 06:38 08:38|04-08 04:50 06:07 12:23 03:48 06:38 08:38|04-09 04:49 06:07 12:23 03:48 06:38 08:38|04-10 04:48 06:06 12:23 03:47 06:39 08:39|04-11 04:47 06:05 12:22 03:47 06:39 08:39|04-12 04:46 06:04 12:22 03:47 06:39 08:39|04-13 04:45 06:03 12:22 03:46 06:40 08:40|04-14 04:44 06:02 12:22 03:46 06:40 08:40|04-15 04:43 06:01 12:21 03:46 06:40 08:40|04-16 04:42 06:01 12:21 03:45 06:41 08:41|04-17 04:41 06:00 12:21 03:45 06:41 08:41|04-18 04:40 05:59 12:21 03:44 06:42 08:42|04-19 04:40 05:58 12:20 03:44 06:42 08:42|04-20 04:39 05:57 12:20 03:44 06:42 08:42
- 2016-01-05 05:39 06:59 12:26 03:32 05:53 07:23|02-04 05:39 06:57 12:35 03:49 06:13 07:43|03-05 05:22 06:37 12:33 03:55 06:27 07:57|04-03 04:55 06:11 12:24 03:50 06:37 08:07|05-02 04:27 05:48 12:18 03:39 06:47 08:17|06-04 04:11 05:37 12:20 03:37 07:01 08:31|07-08 04:18 05:44 12:26 03:43 07:07 08:37|08-02 04:32 05:54 12:27 03:46 07:00 08:30|09-04 04:48 06:04 12:20 03:45 06:34 08:04|10-06 04:58 06:13 12:09 03:32 06:04 07:34|11-05 05:09 06:26 12:05 03:19 05:43 07:13|12-04 05:24 06:44 12:12 03:17 05:38 07:08
R 2019-05-26 04:14 05:39 12:18 03:33 06:57 08:57
R 2021-04-24 04:34 05:54 12:19 03:42 06:44 08:44
R 2024-03-17 05:11 06:27 12:29 03:54 06:31 08:31|03-20 05:08 06:24 12:29 03:53 06:32 08:32|03-29 04:59 06:16 12:26 03:51 06:35 08:35
- 2024-06-11 04:11 05:37 12:21 03:40 07:04 08:34
R 2025-03-01 05:25 06:41 12:33 03:55 06:25 08:25`;      // 2016: ummulqura.org.sa (Adhan kitaplığının sınama verisinden); ötekiler Suudi basınının yayımladığı günlük vakitler (almowaten.net, ajel.sa)
let gunSay = 0, say = 0, tam = 0, enCok = 0; const farkli = [], yanlisR = [];
for (const satir of YAYIN.trim().split('\n')) {
  const yil = satir.slice(2, 7); satir.slice(2).split('|').forEach((x, k) => {
    const [g0, ...S] = x.split(' '), g = k ? yil + g0 : g0, h = Vakit.gun(an(g, '12:00')); gunSay++; if (h.ramazan !== (satir[0] === 'R')) yanlisR.push(g);
    S.forEach((s, i) => { let [a, b] = s.split(':').map(Number); if (i > 2 && a < 12) a += 12; const d = Math.round((h.v[i] - h.bas) / DK) - (a * 60 + b); say++; enCok = Math.max(enCok, Math.abs(d)); if (d) farkli.push([g, Vakit.AD[i], d]); else tam++; });
  });
}
bak(enCok <= 1 && farkli.length <= 2, `yayımlanmış ${gunSay} günün ${say} vaktinden ${tam} tanesi dakikası dakikasına aynı, ötekiler ${enCok} dakika farklı`, farkli); if (farkli.length) console.log('    ' + farkli.map(f => f.join(' ')).join(', '));
bak(!yanlisR.length, 'ramazan günleri doğru (yatsı 90 yerine 120 dakika sonra)', yanlisR);

// takvim boyunca: sıra bozulmuyor, sıçrama yok, ramazan her yıl 29 ya da 30 gün
{ let kotu = 0, once = null, R = 0; const uz = []; for (let t = an('2026-01-01', '12:00'); t < an('2050-12-31', '12:00'); t += GUN) { const g = Vakit.gun(t); if (g.v.some((x, i) => i && x <= g.v[i - 1]) || g.v.some(x => !(x > g.bas && x < g.bas + GUN))) kotu++; if (once) for (let i = 0; i < 5; i++) if (Math.abs(g.v[i] - once.v[i] - GUN) > 2 * DK) kotu++; if (g.ramazan) R++; else if (R) { uz.push(R); R = 0; } once = g; } bak(!kotu && uz.length === 26 && uz.every(x => x === 29 || x === 30), '2026-2050 arasında bütün günler tutarlı', kotu, uz); }

// yazılar
bak(Vakit.sure(1 * 36e5 + 8 * DK + 48e3, 'dakika') === '1 saat 8 dakika' && Vakit.sure(59999) === '1 dakikadan az' && Vakit.sure(DK) === '1 dk' && Vakit.sure(42 * DK + 59999) === '42 dk' && Vakit.sure(2 * 36e5 + 5e3) === '2 saat', 'dakika aşağı yuvarlanıyor');
{ const S = (g, s) => Vakit.satir(an(g, s)), y = x => `${x.yazi} | ${Vakit.saat(x.t)} | ${x.hal}`, B = [['2016-01-05', '14:50', 'İkindi ezanına 42 dk | 15:32 | '], ['2016-01-05', '15:22', 'İkindi ezanına 10 dk | 15:32 | yakin'], ['2016-01-05', '15:21', 'İkindi ezanına 11 dk | 15:32 | '], ['2016-01-05', '15:29', 'İkindi ezanına 3 dk | 15:32 | cok'], ['2016-01-05', '15:32', 'İkindi vakti girdi | 15:32 | girdi'], ['2016-01-05', '15:52', 'Akşam ezanına 2 saat 1 dk | 17:53 | '], ['2016-01-08', '11:00', /^Cuma ezanına 1 saat 2\d dk \| 12:2\d \| $/], ['2016-01-05', '23:30', /^Sabah ezanına 6 saat \d+ dk \| 05:39 \| $/], ['2016-01-06', '00:10', /^Sabah ezanına 5 saat \d+ dk \| 05:39 \| $/]].map(([g, s, b]) => [y(S(g, s)), b]); bak(B.every(([a, b]) => typeof b === 'string' ? a === b : b.test(a)), 'satır, renk eşikleri, cuma ve gece yarısı doğru', B); const x = Vakit.satir(an('2016-01-05', '15:32') - 1); bak(x.yazi === 'İkindi ezanına 1 dakikadan az', "son dakikada '1 dakikadan az'", x); }
{ const L = Vakit.ezanlar(an('2026-12-31', '16:00'), 12); bak(L.length === 12 && L.every((e, i) => !i || e.t > L[i - 1].t) && L.map(e => e.ad).join(' ') === 'Akşam Yatsı Sabah Cuma İkindi Akşam Yatsı Sabah Öğle İkindi Akşam Yatsı', 'sıradaki ezanların listesi doğru', L.map(e => e.ad + ' ' + Vakit.saat(e.t))); }
// kerahat: 5 Ocak 2016 (05:39 06:59 12:26 15:32 17:53)
{ const k = s => Vakit.kerahat(an('2016-01-05', s)), B = [['05:38', /^$/], ['05:39', /Güneş doğup yükselince kıl \(yaklaşık 07:49\)/], ['07:48', /07:49/], ['07:49', /^$/], ['12:15', /^$/], ['12:16', /Öğle girince kıl \(12:26\)/], ['12:26', /^$/], ['15:31', /^$/], ['15:32', /^İkindi namazını kıldıysan akşam/], ['17:02', /^İkindi namazını kıldıysan/], ['17:03', /^Şimdi kerahat vakti\. Akşam namazından sonra kıl \(akşam 17:53\)/], ['17:53', /^Önce akşam namazının farzını/], ['18:13', /^$/]].map(([s, b]) => [s, k(s), b.test(k(s))]); bak(B.every(x => x[2]), 'tavaf namazı için kerahat vakitleri doğru', B.filter(x => !x[2])); }

// telefon başka ülkenin saatindeyken
if (!process.argv[2]) { const c = z => spawnSync(process.execPath, [__filename, 'yaz'], { env: { ...process.env, TZ: z } }).stdout.toString(), a = c('Asia/Riyadh'), b = ['America/Los_Angeles', 'Pacific/Auckland', 'Europe/Istanbul'].map(c); bak(a.includes('Akşam') && b.every(x => x === a), 'telefon hangi ülkenin saatinde olursa olsun sonuç aynı', a, ...b); }
else { console.log('----'); for (let i = 0; i < 40; i++) { const t = an('2026-12-31', '00:00') + i * 7 * 36e5; console.log(Vakit.satir(t).yazi, Vakit.saat(Vakit.satir(t).t), Vakit.kerahat(t)); } }
process.exitCode = hata ? 1 : 0; console.log(hata ? `${hata} sorun ✘` : 'Hepsi tamam ✔');
