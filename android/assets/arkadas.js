'use strict';
// =============================================================
// ARKADAŞ - aynı kodu yazan grubun yeri: "Arkadaşını bul" sayfası, canlı görüntüdeki oklar, haritadaki noktalar.
// Konumu telefondaki OrtakServisi (tarayıcıda ortak.js) taşır; şavt sayımına hiç karışmaz.
// =============================================================
// herkesin rengi ayrıdır ve bütün telefonlarda aynıdır (Ortak.java RENK = 16)
const DOST_RENK = ['#ff6d00', '#2979ff', '#d500f9', '#00c853', '#ff1744', '#ffd600', '#00b8d4', '#8d6e63', '#ff80ab', '#6200ea', '#aeea00', '#1de9b6', '#c51162', '#ffab40', '#3d5afe', '#90a4ae'];

const Arkadas = (() => {
  const SITE = 'https://enesozkayaa.github.io/tavaf-sayaci/android/assets/index.html', ESKI = 60000, KX = 111320 * Math.cos(21.42251713 * Math.PI / 180), KZ = 110574;
  const YON = ['kuzeyde', 'kuzeydoğuda', 'doğuda', 'güneydoğuda', 'güneyde', 'güneybatıda', 'batıda', 'kuzeybatıda'], TARAF = ['önünde', 'sağ önünde', 'sağında', 'sağ arkanda', 'arkanda', 'sol arkanda', 'solunda', 'sol önünde'];
  let d = {}, L = [], taniyor = null, ornek = null, bekleyen = null, ozet = '', harita = null, sigdi = '', cizilen = '', B = null; const oge = new Map(), satir = new Map();

  // ---------- Yazılar ----------
  const kodYaz = k => k.slice(0, 4) + ' ' + k.slice(4), renk = u => DOST_RENK[u.renk >= 0 ? u.renk : 15], aciya = a => ((a % 360) + 540) % 360 - 180;
  const uzaklik = m => m < 10 ? 'çok yakında' : m < 1000 ? Math.round(m / 5) * 5 + ' m' : (m / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' km';
  const once = ms => ms < 60000 ? Math.round(ms / 1000) + ' sn önce' : ms < 36e5 ? Math.round(ms / 60000) + ' dk önce' : Math.round(ms / 36e5) + ' sa önce';
  const nerede = s => { if (!s) return ''; const n = +s.slice(1), t = s[0] === 't'; return n >= 7 ? (t ? 'Tavafı tamamladı' : "Sa'yi tamamladı") : `${t ? 'Tavafta' : "Sa'yde"}, ${n + 1}. şavt`; };
  const yer = (ben, u) => { if (!ben || u.lat == null) return; const x = (u.lon - ben.lon) * 111320 * Math.cos((u.lat + ben.lat) / 2 * Math.PI / 180), y = (u.lat - ben.lat) * KZ; u.m = Math.hypot(x, y); u.b = (Math.atan2(x, y) * 180 / Math.PI + 360) % 360; };
  const basHarf = ad => [...ad][0].toLocaleUpperCase('tr'), telefonYonu = () => { const y = String(A.yon()).split(',').map(Number); return y.length === 3 && y.every(isFinite) ? y[0] : null; };

  // ---------- Grubun son durumu ----------
  function yenile() {
    if (typeof A === 'undefined') return; let ben;
    if (ornek) { const s = iz[iz.length - 1]; ben = s && { lat: s[1], lon: s[2] }; L = ornek.filter(o => o.u.lat != null).map(o => o.u); } else {
      const o = d; d = ekran === 'e-sayim' && oynatici() ? {} : json(A.ortakDurum()) || {};      // yapay yürüyüşte gerçek grup gösterilmez
      L = (d.acik && d.uyeler) || []; ben = d.ben;
      // gelen giden
      const v = new Map(L.map(u => [u.id, u.ad])); if (d.acik && taniyor && o.kod === d.kod) { for (const [id, ad] of v) if (!taniyor.has(id)) bildir(`${ad} gruba katıldı`, 4000); for (const [id, ad] of taniyor) if (!v.has(id)) bildir(`${ad} gruptan ayrıldı`, 4000); } taniyor = d.acik && d.kod ? v : null;
      if (ekran === 'e-ana') { const y = kartYazi(); if (y !== ozet) { ozet = y; anaYenile(); } }
    }
    for (const u of L) { yer(ben, u); u.eski = u.yas > ESKI; } if (canli()) G.dostVer(ekran === 'e-sayim' && izci && !izci.uzak ? L.map(u => ({ id: u.id, lat: u.lat, lon: u.lon, no: u.renk >= 0 ? u.renk : 15, kadin: u.gorunus === 'k' })) : []);
    const s = $('#btnArkadas b'); s.textContent = L.length || ''; s.hidden = !L.length; if (ekran === 'e-sayim') alan(); if (ekran === 'e-arkadas') sayfaCiz();
  }

  // ---------- Sayfa ----------
  function sayfa() { const a = $('#gAd'); if (!a.value) a.value = (json(A.ortakDurum()) || {}).ad || ''; sigdi = ''; if (!harita) { harita = new Harita($('#harita3')); harita.enAz = 3; harita.cizimler = (g, h) => { h.yerleriCiz(g); haritaCiz(g, h); }; } yenile(); }
  function sayfaCiz() {
    const acik = !!d.acik, k = $('#grupKapali'), g = $('#grupAcik'); if (k.hidden !== acik) { k.hidden = acik; $('#e-arkadas').scrollTop = 0; } g.hidden = !acik; if (!acik) return;
    const yk = telefonYonu(), ben = d.ben, r = L.length; $('#grupKod').textContent = d.kod ? kodYaz(d.kod) : 'Hazırlanıyor'; const e = $('#grupDurum'); e.textContent = d.bagli ? 'Bağlı' : 'Bağlanıyor'; e.className = 'etiket ' + (d.bagli ? 'iyi' : 'orta');
    $('#grupNot').textContent = !d.bagli ? 'İnternet yoksa arkadaşların seni göremez. Bağlanınca kendiliğinden sürer.' : !r ? 'Kodu yazan herkes burada görünecek.' : '';
    const sira = [{ id: 'ben', ad: d.ad, renk: d.renk, ben: true, yas: ben ? ben.yas : 0, h: ben && ben.h }, ...L.slice().sort((a, b) => a.ad.localeCompare(b.ad, 'tr') || (a.id < b.id ? -1 : 1))], v = new Set(sira.map(u => u.id)); for (const [id, x] of satir) if (!v.has(id)) { x.remove(); satir.delete(id); }
    for (const [i, u] of sira.entries()) {
      let x = satir.get(u.id); if (!x) { x = document.createElement('button'); x.className = 'dost-satir'; x.innerHTML = '<i class="dost-top"></i><span><b></b><small></small></span><span class="dost-uz"><b></b><small></small></span><svg class="dost-yon"><use href="#i-ok"/></svg>'; x.onclick = () => { const p = x.u.ben ? d.ben : x.u; if (p && p.lat != null) { sigdi = 'elle'; harita.ortala(p.lat, p.lon, Math.max(18, harita.zoom)); $('#harita3').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } }; satir.set(u.id, x); $('#dostListe').append(x); } x.u = u; x.style.order = i;
      const [ad, alt] = x.querySelectorAll('span:not(.dost-uz) > *'), [uz, yn] = x.querySelectorAll('.dost-uz > *'), ok = x.querySelector('.dost-yon'), y = (o, m) => { if (o.textContent !== m) o.textContent = m; }; x.style.setProperty('--r', renk(u)); y(x.querySelector('.dost-top'), basHarf(u.ad)); y(ad, u.ben ? `${u.ad} (sen)` : u.ad); x.classList.toggle('eski', !!u.eski);
      if (u.ben) { y(alt, !ben ? 'Konumun bekleniyor, açık havada daha çabuk bulunur' : u.yas > ESKI ? `Konumun ${once(u.yas)} alındı` : `Konumun paylaşılıyor, ±${Math.round(u.h)} m`); y(uz, ''); y(yn, ''); ok.style.visibility = 'hidden'; continue; }
      y(alt, u.lat == null ? 'Konumu bekleniyor' : u.eski ? `Son görülme ${once(u.yas)}` : nerede(u.durum) || `Konumu ±${Math.round(u.h)} m`); y(uz, u.m == null ? '' : uzaklik(u.m)); const yakin = u.m == null || u.m < 10; y(yn, yakin ? '' : yk == null ? YON[Math.round(u.b / 45) % 8] : TARAF[Math.round(((u.b - yk + 360) % 360) / 45) % 8]); ok.style.visibility = yakin ? 'hidden' : ''; if (!yakin) { const a = aciya(u.b - (yk || 0)); x.a = x.a == null ? a : x.a + aciya(a - x.a); ok.style.transform = `rotate(${x.a}deg)`; }
    }
    const P = [ben, ...L].filter(p => p && p.lat != null), im = P.length + d.kod; if (harita.w && sigdi !== 'elle' && im !== sigdi) { sigdi = im; sigdir(); } else { const z = JSON.stringify(P.map(p => [p.lat, p.lon, p.eski])); if (z !== cizilen) { cizilen = z; harita.ciz(); } }
  }
  function sigdir() { const P = [d.ben, ...L].filter(p => p && p.lat != null); if (P.length) harita.sigdir(P); else harita.ciz(); }
  function basla(kod) {
    const ad = $('#gAd').value.trim(), k = kod == null ? '' : OrtakAg.kodTemizle(kod); if (!ad) { $('#gAd').focus(); return bildir('Önce adını yaz'); } if (kod != null && k.length !== OrtakAg.BOY) { $('#gKod').focus(); return bildir('Kod 8 harf ve rakamdan oluşur'); }
    document.activeElement && document.activeElement.blur(); if (!A.izinVar()) { bekleyen = [k, ad]; A.izinIste(); return; } if (durumAl().gpsAcik === false) { bildir('Telefonun konumu kapalı', 5000, 'Aç', () => A.gpsAyariAc()); return; } ac(k, ad);
  }
  const ac = (k, ad) => { bekleyen = null; taniyor = null; sigdi = ''; A.ortakBasla(k, ad, gor.ben === 'kadin' ? 'k' : 'e'); setTimeout(yenile, 60); };
  async function bitir() { if (await soru('Paylaşım dursun mu?', 'Arkadaşların seni, sen de onları göremezsin.', [['Durdur', 1, 'tehlike'], ['Vazgeç', 0]])) { A.ortakBitir(); $('#gKod').value = ''; setTimeout(() => { yenile(); if (ekran === 'e-ana') anaYenile(); }, 80); } }
  const gonder = () => A.paylas(`Tavafta birbirimizi kaybetmeyelim. Tavaf Sayacı'nda Arkadaş bölümünü aç, bu kodu yaz: ${kodYaz(d.kod)}\nYa da bağlantıya dokun: ${SITE}#kod=${d.kod}`);

  // ---------- Ana sayfadaki kart ----------
  const kartYazi = () => d.acik ? L.length ? L.slice().sort((a, b) => (a.m ?? 1e9) - (b.m ?? 1e9)).slice(0, 4).map(u => u.m == null ? u.ad : `${u.ad} ${uzaklik(u.m)}`).join(', ') + (L.length > 4 ? ` ve ${L.length - 4} kişi daha` : '') : 'Arkadaşın bekleniyor' : d.yarim ? 'yarim' : '';
  function kart(ekle) {      // yazılar başkalarından geldiği için HTML'e çevrilmez
    const k = m => m.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`); d = json(A.ortakDurum()) || {}; L = (d.acik && d.uyeler) || []; for (const u of L) yer(d.ben, u); ozet = kartYazi();
    if (d.acik) ekle('Grubunla paylaşım açık', k(ozet), ['Göster', 'grup', 'altin'], ['Durdur', 'grupBitir']); else if (d.yarim) ekle('Konum paylaşımın kapanmış', `Grubun: ${k(kodYaz(d.yarim))}. Arkadaşların seni göremiyor.`, ['Yeniden aç', 'grupDevam', 'altin'], ['Bitir', 'grupUnut']);
  }

  // ---------- Haritadaki noktalar ----------
  function haritaCiz(g, h) { for (const u of L) if (u.lat != null) h.kisiCiz(g, u.lat, u.lon, renk(u), u.ad, u.eski); if (!ornek && ekran === 'e-arkadas' && d.ben) h.kisiCiz(g, d.ben.lat, d.ben.lon, renk(d), 'Sen', false, true); }

  // ---------- Canlı görüntüdeki oklar ----------
  // B: panellerin arasında kalan boş alan; ar: sağdaki düğmeler
  function alan() {
    const u = $('#uyariYazi'), a = $('#sayAlt').getBoundingClientRect(), s = $('#sayUst').getBoundingClientRect(), k = $('#araclar').getBoundingClientRect(), yan = innerWidth > innerHeight && a.left > innerWidth * 0.3;
    B = { s: 8, u: (u.hidden ? s.bottom : u.getBoundingClientRect().bottom) + 8, g: (yan ? a.left : innerWidth) - 8, a: (yan ? k.top : a.top) - 8, ar: yan ? null : { s: k.left - 6, a: k.bottom + 6 } };
  }
  const sagSinir = y => B.ar && y < B.ar.a ? B.ar.s : B.g;
  function yeniOge(u) { const e = document.createElement('div'); e.className = 'dost'; e.innerHTML = '<u></u><i></i><button><b></b><small></small></button>'; [e.cizgi, e.ok, e.yazi] = e.children; e.yazi.onclick = () => { if (G && G.dostaDon(u.id)) return; }; e.dy = 0; $('#dostlar').append(e); return e; }
  // Kâbe, ikinizin arasında mı (matafta)
  const arkada = u => { if (sd.tur === 'say' || !G || !G.S) return false; const k = G.S.kam, x = (u.lon - 39.82618245) * KX - k.x, z = -(u.lat - 21.42251713) * KZ - k.z, m = x * x + z * z; if (m < 200) return false; const t = -(k.x * x + k.z * z) / m; return t > 0.1 && t < 0.95 && Math.hypot(k.x + x * t, k.z + z * t) < 5.6; };
  function kare(dt) {
    const K = $('#dostlar'), goster = ekran === 'e-sayim' && canli() && !haritaAcik && L.length > 0; if (K.hidden === goster) K.hidden = !goster; if (!goster || !B) return;
    const E = new Map(G.dostEkran().map(p => [p.id, p])), W = innerWidth, H = innerHeight, v = new Set(), dolu = [], yanlar = [[], []], on = []; const cok = L.length * 47 > B.a - B.u;      // hepsi bir kenara sığmayacaksa kutular küçülür
    for (const u of L) {
      const p = E.get(u.id); if (!p) continue; v.add(u.id); let e = oge.get(u.id); if (!e) oge.set(u.id, e = yeniOge(u)); e.p = p; const ark = e.on && !cok && !u.eski && arkada(u), alt = u.eski ? once(u.yas) : (u.m == null ? '' : uzaklik(u.m)) + (ark ? ', Kâbe\'nin arkasında' : '');
      const im = [u.ad, alt, u.renk, u.eski, cok].join('|'); if (e.im !== im) { e.im = im; e.style.setProperty('--r', renk(u)); e.classList.toggle('eski', !!u.eski); e.classList.toggle('kisa', cok); e.yazi.children[0].textContent = u.ad; e.yazi.children[1].textContent = alt; e.g = e.yazi.offsetWidth; e.b = e.yazi.offsetHeight; }
      const x = p.x * W, y = p.y * H; e.on = p.on && x > B.s && x < (B.ar && y - 30 - e.b < B.ar.a ? B.ar.s : B.g) && y < B.a + 40; if (e.on) { e.x0 = x; e.y0 = Math.max(B.u + e.b + 26, Math.min(B.a, y - 5)); on.push(e); } else { if (e.sag == null || Math.abs(p.aci) < 160) e.sag = p.aci < 0 ? 0 : 1; yanlar[e.sag].push(e); }      // tam arkadayken iki kenar arasında gidip gelmesin
    }
    for (const [id, e] of oge) if (!v.has(id)) { e.remove(); oge.delete(id); }
    // görüntünün dışında kalanlar kenarda, dönülecek yönde
    yanlar.forEach((Y, sag) => {
      const n = Y.length, boy = B.a - B.u, adim = Math.min(cok ? 32 : 47, boy / Math.max(1, n)), orta = sag && B.ar ? (B.ar.a + B.a) / 2 : B.u + boy * 0.6; let y = Math.min(B.a - adim * (n - 0.5), Math.max(B.u + adim / 2, orta - adim * (n - 1) / 2));      // sağda önce düğmelerin altı dolar
      for (const e of Y) { const k = sag ? Math.min(sagSinir(y - 20), sagSinir(y + 20)) : B.s; e.tx = sag ? k - 24 - e.g : k + 24; e.ty = y - e.b / 2; e.ox = sag ? k - 11 : k + 11; e.oy = y; e.oa = sag ? -90 : 90; dolu.push([e.tx, e.ty, e.tx + e.g, e.ty + e.b]); y += adim; }
    });
    // görünenler: ok başının üstünde, ad onun üstünde; üst üste gelen adlar yukarı kayar
    on.sort((a, b) => a.p.u - b.p.u);
    for (const e of on) {
      const k = sagSinir(e.y0 - 30 - e.b); e.tx = Math.max(B.s, Math.min(k - e.g, e.x0 - e.g / 2)); let y = e.y0 - 26 - e.b; for (let n = 0; n < 12; n++) { const c = dolu.find(q => e.tx < q[2] + 3 && e.tx + e.g > q[0] - 3 && y < q[3] + 3 && y + e.b > q[1] - 3); if (!c) break; y = c[1] - e.b - 4; } y = Math.max(y, e.tx + e.g > (B.ar ? B.ar.s : 1e9) ? B.ar.a : B.u); e.ty = y; dolu.push([e.tx, y, e.tx + e.g, y + e.b]); e.ox = e.x0; e.oy = e.y0 - 12; e.oa = 0;
    }
    const f = 1 - Math.exp(-dt * 12);
    for (const e of oge.values()) {
      if (e.x == null || document.hidden) { e.x = e.tx; e.y = e.ty; e.kx = e.ox; e.ky = e.oy; e.ka = e.oa; } const c = e.on && e.once ? 1 : f; e.once = e.on; e.x += (e.tx - e.x) * c; e.y += (e.ty - e.y) * f; e.kx += (e.ox - e.kx) * c; e.ky += (e.oy - e.ky) * c; e.ka += (e.oa - e.ka) * f;
      e.yazi.style.transform = `translate(${e.x.toFixed(1)}px,${e.y.toFixed(1)}px)`; e.ok.style.transform = `translate(${e.kx.toFixed(1)}px,${e.ky.toFixed(1)}px) rotate(${e.ka.toFixed(0)}deg)`; const u = e.on ? e.ky - 8 - (e.y + e.b) : 0; e.cizgi.style.transform = `translate(${e.kx.toFixed(1)}px,${(e.y + e.b).toFixed(1)}px) scaleY(${Math.max(0, u).toFixed(1)})`;
    }
  }

  // ---------- Deneme: örnek arkadaşlar (ad, kaç saniye önde/arkada, Kâbe'ye uzaklık oranı, renk, görünüş) ----------
  const ORNEK = [['Ayşe', 13, 1.13, 0, 'k'], ['Mehmet', -16, 0.93, 1, 'e'], ['Zeynep', 58, 1.3, 2, 'k'], ['Ali', 34, 0.96, 3, 'e']];
  function ornekBasla(tur, kotu) {
    taniyor = null; ornek = ORNEK.map(([ad, sn, o, r, g], i) => {
      const D = new Deneme(tur, kotu), u = { id: 'ornek' + i, ad, renk: r, gorunus: g, durum: '', yas: 0, h: 5 }, ver = (t, la, lo) => { let x = (lo - 39.82618245) * KX, z = -(la - 21.42251713) * KZ; if (Math.hypot(x, z) < 75) { x *= o; z *= o; } else { x += (o - 1) * 14; z += (o - 1) * 9; } u.lat = 21.42251713 - z / KZ; u.lon = 39.82618245 + x / KX; };
      D.ilerle(Math.max(1, sn) * 1000 + 1, ver); return { D, u, ver, bekle: Math.max(0, -sn) * 1000 };
    }); yenile();
  }
  function ornekIlerle(ms, hiz) { if (ornek) for (const o of ornek) { let s = ms * hiz; if (o.bekle > 0) { const b = Math.min(o.bekle, s); o.bekle -= b; s -= b; } o.D.ilerle(s, o.ver); } }
  function ornekBitir() { ornek = null; L = []; yenile(); }

  function kur() {
    $('#btnGrupKur').onclick = () => basla(); $('#btnGrupKatil').onclick = () => basla($('#gKod').value); $('#gKod').onkeydown = e => { if (e.key === 'Enter') basla($('#gKod').value); }; $('#gAd').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); }; $('#btnKodGonder').onclick = gonder; $('#btnGrupBitir').onclick = bitir; $('#btnSigdir').onclick = () => { sigdi = ''; sayfaCiz(); };
    $('#gKod').oninput = e => { const k = OrtakAg.kodTemizle(e.target.value).slice(0, 8); if (k.length === 8) e.target.value = kodYaz(k); }; $('#harita3').addEventListener('elle', () => { sigdi = 'elle'; });
    $('#btnArkadas').onclick = () => { if (ornek) bildir('Bunlar örnek arkadaş. Kendi grubunu ana sayfadaki Arkadaş bölümünden kurarsın.', 5000); else goster('e-arkadas'); };
    Object.assign(ISLER, { grup: () => goster('e-arkadas'), grupBitir: bitir, grupDevam: () => ac(d.yarim, d.ad || 'Arkadaş'), grupUnut: () => { A.ortakBitir(); setTimeout(anaYenile, 80); } }); let n = 0; setInterval(() => { if (uyanik && !document.hidden && (ekran === 'e-arkadas' || ++n % 3 === 0)) Arkadas.yenile(); }, 200);
    // davet bağlantısı: kod yazılı gelir, katılmak için yine düğmeye basılır
    const adres = () => { const k = (location.hash.match(/kod=([^&]+)/) || [])[1]; if (k) history.replaceState(null, '', location.pathname + location.search); return k; };
    window.davetGeldi = () => davet(A.davet()); davet(A.davet() || adres()); addEventListener('hashchange', () => davet(adres()));      // sayfa açıkken bağlantıya dokunulunca sayfa yeniden açılmaz
  }
  function davet(kod) {
    const k = OrtakAg.kodTemizle(kod || ''); if (k.length !== OrtakAg.BOY) return; $('#gKod').value = kodYaz(k); $('#btnGrupKatil').classList.add('altin'); $('#btnGrupKur').classList.remove('altin'); goster('e-arkadas'); if (d.acik && d.kod !== k) bildir('Zaten bir gruptasın. Yeni gruba geçmek için önce paylaşımı durdur.', 6000);
    const u = $('#grupUygulama'); u.hidden = !(TARAYICI && /Android/.test(navigator.userAgent)); u.href = `intent://grup?kod=${k}#Intent;scheme=tavafsayaci;package=io.github.enesozkayaa.tavafsayaci;S.browser_fallback_url=${encodeURIComponent('https://enesozkayaa.github.io/tavaf-sayaci/')};end`;
  }
  // buradaki bir aksilik sayım ekranını durdurmasın
  const o = { kur, yenile, sayfa, kart, kare, alan, haritaCiz, ornekBasla, ornekIlerle, ornekBitir, izinGeldi: () => { if (bekleyen && A.izinVar()) ac(...bekleyen); } };
  for (const k in o) { const f = o[k]; o[k] = (...a) => { try { return f(...a); } catch (e) { console.warn('arkadaş', k, e); } }; } return o;
})();
