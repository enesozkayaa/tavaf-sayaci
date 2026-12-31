'use strict';
// =============================================================
// VAKİT - Mekke'nin ezan vakitleri. İnternet gerekmez, telefonda hesaplanır; telefonun saat dilimi ne olursa olsun Mekke saatiyledir. Sayaca dokunmaz.
// Harem'deki ezanın uyduğu Ümmü'l-Kurâ takvimi: imsakta güneş ufkun 18,5° altında, ikindi asr-ı evvel, yatsı akşamdan 90 (ramazanda 120) dakika sonra.
// Yayımlanmış vakitlerle karşılaştırma: test/vakit-test.js
// =============================================================
const Vakit = (() => {
  const R = Math.PI / 180, ENLEM = 21.4225 * R, BOYLAM = 39.8262, DK = 6e4, SAAT = 36e5, GUN = 864e5, FARK = 3 * SAAT;
  const AD = ['Sabah', 'Güneş', 'Öğle', 'İkindi', 'Akşam', 'Yatsı'], EZAN = [0, 2, 3, 4, 5];
  // Takvime göre ramazanın ilk günü ve kaç gün sürdüğü (hilal gözlenince gerçek başlangıç bir gün oynayabilir)
  const RAMAZAN = ('2016-06-06:30 2017-05-27:29 2018-05-16:30 2019-05-06:29 2020-04-24:30 2021-04-13:30 2022-04-02:30 2023-03-23:29 2024-03-11:30 2025-03-01:29 2026-02-18:30 2027-02-08:29 2028-01-28:29 2029-01-16:29 2030-01-05:30 2030-12-26:29 2031-12-16:29 2032-12-04:30 2033-11-23:30 2034-11-12:30 2035-11-01:30 2036-10-21:29 2037-10-10:30 2038-09-30:29 ' +
    '2039-09-19:30 2040-09-08:29 2041-08-28:30 2042-08-17:30 2043-08-06:30 2044-07-26:29 2045-07-16:29 2046-07-05:30 2047-06-25:29 2048-06-13:30 2049-06-02:30 2050-05-22:30').split(' ').map(s => { const b = Date.parse(s.slice(0, 10) + 'T00:00:00Z') - FARK; return [b, b + s.slice(11) * GUN]; });

  // güneşin gök ekvatorundan açısı (radyan) ve saat düzeltmesi (dakika)
  function gunes(t) {
    const D = t / GUN + 2440587.5 - 2451545, T = D / 36525, M = (357.52911 + 35999.05029 * T) * R, L0 = 280.46646 + 36000.76983 * T, w = (125.04 - 1934.136 * T) * R;
    const L = (L0 + (1.914602 - 0.004817 * T) * Math.sin(M) + 0.019993 * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M) - 0.00569 - 0.00478 * Math.sin(w)) * R, e = (23.4392911 - 0.0130042 * T + 0.00256 * Math.cos(w)) * R, ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L)) / R;
    return { aci: Math.asin(Math.sin(e) * Math.sin(L)), fark: (((L0 - 0.0057183 - ra) % 360 + 540) % 360 - 180) * 4 };
  }
  // güneş h yüksekliğine ne zaman gelir? bas: Mekke'de o günün gece yarısı; yon: -1 sabah, 0 öğle, 1 öğleden sonra. ileri: güneşin yeri kaç saat sonrası için alınsın
  function an(bas, h, yon, ileri = 0) {
    let t = bas + (12 + yon * 6) * SAAT;
    for (let i = 0; i < 6; i++) {
      const g = gunes(t + ileri * SAAT); t = bas + (15 - BOYLAM / 15) * SAAT - g.fark * DK; if (!yon) continue;
      const y = typeof h === 'function' ? h(g.aci) : h * R; t += yon * Math.acos((Math.sin(y) - Math.sin(ENLEM) * Math.sin(g.aci)) / (Math.cos(ENLEM) * Math.cos(g.aci))) / R * 4 * DK;
    }
    return t;
  }
  const ikindi = aci => Math.atan(1 / (1 + Math.tan(Math.abs(ENLEM - aci))));      // gölge, boy kadar uzayınca

  // t anının Mekke'deki günü. v: imsak, güneş, öğle, ikindi, akşam, yatsı (ms)
  const bellek = new Map();
  function gun(t) {
    const bas = Math.floor((t + FARK) / GUN) * GUN - FARK; if (bellek.has(bas)) return bellek.get(bas); if (bellek.size > 8) bellek.clear();
    const yukari = x => bas + Math.ceil((x - bas) / DK) * DK, ramazan = RAMAZAN.some(([a, b]) => bas >= a && bas < b), aksam = yukari(an(bas, -0.833, 1));
    // Takvim vakti bir üst dakikaya, güneşin doğuşunu bir alt dakikaya yuvarlıyor; imsakta güneşin yerini 16 saat sonrası için alıyor (yayımlanmış günlerin hepsi böyle tutuyor)
    const g = { bas, ramazan, cuma: new Date(bas + FARK).getUTCDay() === 5, v: [yukari(an(bas, -18.5, -1, 16)), bas + Math.floor((an(bas, -0.833, -1) - bas) / DK) * DK, yukari(an(bas, 0, 0)), yukari(an(bas, ikindi, 1)), aksam, aksam + (ramazan ? 120 : 90) * DK] };
    bellek.set(bas, g); return g;
  }
  const adi = (g, i) => i === 2 && g.cuma ? 'Cuma' : AD[i];
  // t'den sonraki n ezan
  function ezanlar(t, n) { const L = []; for (let d = 0; L.length < n; d++) { const g = gun(t + d * GUN); for (const i of EZAN) if (g.v[i] > t && L.length < n) L.push({ ad: adi(g, i), t: g.v[i] }); } return L; }
  function sonEzan(t) { for (let d = 0; ; d++) { const g = gun(t - d * GUN); for (const i of [5, 4, 3, 2, 0]) if (g.v[i] <= t) return { ad: adi(g, i), t: g.v[i] }; } }

  // ---------- Yazılar ----------
  const saat = t => new Date(t + FARK).toISOString().slice(11, 16);
  // dakika aşağı yuvarlanır: 1:08:48 → 1 saat 8 dk
  const sure = (ms, dk = 'dk') => { const d = Math.floor(ms / DK), s = Math.floor(d / 60); return d < 1 ? '1 dakikadan az' : [s ? s + ' saat' : '', d % 60 ? `${d % 60} ${dk}` : ''].filter(Boolean).join(' '); };
  // ekrandaki satır. hal: '' | 'yakin' (son 10 dakika) | 'cok' (son 3 dakika) | 'girdi' (vakit gireli 20 dakika olmadı)
  function satir(t) {
    const s = sonEzan(t), gecen = t - s.t; if (gecen < 20 * DK) return { hal: 'girdi', ad: s.ad, t: s.t, gecen, yazi: s.ad + ' vakti girdi' };
    const e = ezanlar(t, 1)[0], kalan = e.t - t; return { hal: kalan < 4 * DK ? 'cok' : kalan < 11 * DK ? 'yakin' : '', ad: e.ad, t: e.t, kalan, yazi: `${e.ad} ezanına ${sure(kalan)}` };
  }
  // Hanefî'de tavaf namazının kılınmadığı vakitteysek ne zaman kılınacağı. Süreler Din İşleri Yüksek Kurulu'nun verdiği sınırların uzunu (güneş doğunca ve batmadan 40-50, öğleden önce 10 dakika)
  function kerahat(t) {
    const [imsak, gunes, ogle, ikindi, aksam] = gun(t).v;
    if (t >= imsak && t < gunes + 50 * DK) return `Şimdi kerahat vakti. Güneş doğup yükselince kıl (yaklaşık ${saat(gunes + 50 * DK)}).`;
    if (t >= ogle - 10 * DK && t < ogle) return `Şimdi kerahat vakti. Öğle girince kıl (${saat(ogle)}).`;
    if (t >= ikindi && t < aksam - 50 * DK) return `İkindi namazını kıldıysan akşam namazından sonra kıl (akşam ${saat(aksam)}).`;
    if (t >= aksam - 50 * DK && t < aksam) return `Şimdi kerahat vakti. Akşam namazından sonra kıl (akşam ${saat(aksam)}).`;
    return t >= aksam && t < aksam + 20 * DK ? 'Önce akşam namazının farzını, sonra tavaf namazını kıl.' : '';
  }
  return { gun, ezanlar, satir, kerahat, saat, sure, AD };
})();
if (typeof module === 'object' && module && module.exports) module.exports = Vakit;
