// =============================================================
// Tavaf Sayacı - ekranlar
// Sayımı telefondaki arka plan servisi yapar; bu sayfa sadece gösterir.
// =============================================================
const A = window.Android;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const json = s => { try { return JSON.parse(s); } catch { return null; } };

const AD = { tavaf: 'Tavaf', say: "Sa'y" };
const YERLI = (la0, lo0, la, lo) => [(lo - lo0) * 111320 * Math.cos(la0 * Math.PI / 180), (la - la0) * 110574];
const HACER_YONU = (() => { const p = YERLI(KABE.lat, KABE.lon, HACER.lat, HACER.lon); return (Math.atan2(p[0], p[1]) * 180 / Math.PI + 360) % 360; })();

let ekran = 'e-ana';
let ayar = json(A.ayarlar()) || {};
let bekleyenTur = null;

// ---------- Ekranlar ----------
function goster(id) {
  $$('.ekran').forEach(e => e.hidden = e.id !== id);
  ekran = id;
  window.scrollTo(0, 0);
  if (id === 'e-sayim') { sayimBasla(); A.ekranAcik(!!ayar.ekranAcik); }
  else { sayimDur(); A.ekranAcik(false); }
  if (id === 'e-ana') anaYenile();
  if (id === 'e-kayitlar') kayitlariGoster();
  if (id === 'e-ayarlar') ayarlariGoster();
  if (id !== 'e-kayit') oynatDur();
}
const GERI = { 'e-kayit': 'e-kayitlar', 'e-kayitlar': 'e-ana', 'e-ayarlar': 'e-ana', 'e-deneme': 'e-ana' };
$$('.geri').forEach(b => b.onclick = () => goster(GERI[ekran] || 'e-ana'));

// Android geri tuşu: true dönerse uygulama kapanmaz
window.geriTusu = () => {
  if (!$('#kilit').hidden) return true;
  if (GERI[ekran]) { goster(GERI[ekran]); return true; }
  return false; // ana sayfa ya da sayım: uygulama arka plana gider, sayım sürer
};
window.uyandi = () => {
  ayar = json(A.ayarlar()) || ayar;
  const d = json(A.durum()) || {};
  if (d.calisiyor && ekran !== 'e-sayim') goster('e-sayim');
  else if (ekran === 'e-ana') anaYenile();
};
window.izinSonucu = () => {
  anaYenile();
  if (bekleyenTur && A.izinVar()) { const t = bekleyenTur; bekleyenTur = null; baslat(t); }
};

function bildir(yazi, sure = 2500) {
  const b = $('#bildiri');
  b.textContent = yazi; b.hidden = false;
  clearTimeout(bildir.z); bildir.z = setTimeout(() => b.hidden = true, sure);
}

// ---------- Ana sayfa ----------
function anaYenile() {
  const d = json(A.durum()) || {};
  $('#izinKutu').hidden = d.izin !== false;
  $('#gpsKutu').hidden = d.izin === false || d.gpsAcik !== false;
}
$('#btnIzin').onclick = () => A.izinIste();
$('#btnGps').onclick = () => A.gpsAyariAc();
$$('[data-basla]').forEach(b => b.onclick = () => baslat(b.dataset.basla));
$('#btnKayitlar').onclick = () => goster('e-kayitlar');
$('#btnDeneme').onclick = () => goster('e-deneme');
$('#btnAyarlar').onclick = () => goster('e-ayarlar');

function baslat(tur) {
  if (!A.izinVar()) { bekleyenTur = tur; A.izinIste(); anaYenile(); bildir('Önce konum iznini ver'); return; }
  const d = json(A.durum()) || {};
  if (d.gpsAcik === false) { anaYenile(); bildir('Telefonun konumu (GPS) kapalı'); return; }
  if (d.calisiyor) { goster('e-sayim'); return; }
  A.basla(tur, false);
  iz = []; sonBaslangic = null;
  setTimeout(() => goster('e-sayim'), 150);
}

// ---------- Sayım ekranı ----------
const harita = new Harita($('#harita'));
let iz = [], sonBaslangic = null, sonDurum = {}, sayimZaman = null, simZaman = null;

harita.cizimler = (g, h) => { h.yerleriCiz(g, sonDurum.tur); h.izCiz(g, iz); };
$('#btnOrtala').onclick = () => {
  harita.takip = true;
  const s = iz[iz.length - 1];
  if (s) harita.ortala(s[1], s[2]); else haritaBaslangic(sonDurum.tur);
};
function haritaBaslangic(tur) {
  if (tur === 'say') harita.ortala((SAFA.lat + MERVE.lat) / 2, (SAFA.lon + MERVE.lon) / 2, 17.4);
  else harita.ortala(KABE.lat, KABE.lon, 18.6);
}

function sayimBasla() { sayimDur(); sayimYenile(); sayimZaman = setInterval(sayimYenile, 1000); }
function sayimDur() { clearInterval(sayimZaman); sayimZaman = null; }

function sayimYenile() {
  const d = json(A.durum()) || {};
  if (!d.calisiyor) {
    // sayım bitmiş (bildirimden ya da başka yerden)
    sayimDur(); simDur();
    if (ekran === 'e-sayim') { if (d.sonBiten) kayitAc(d.sonBiten); else goster('e-ana'); }
    return;
  }
  if (d.baslangic !== sonBaslangic) {
    iz = []; sonBaslangic = d.baslangic; harita.takip = true; haritaBaslangic(d.tur);
  }
  const yeni = json(A.noktalar(iz.length)) || [];
  if (yeni.length) iz.push(...yeni);
  const onceki = sonDurum;
  sonDurum = d;
  if (onceki.baslangic === d.baslangic && d.savt > onceki.savt && d.savt <= 7) bildir(d.savt === 7 ? '🎉 7. şavt tamamlandı!' : `✔ ${d.savt}. şavt tamamlandı`);

  $('#sayimAd').textContent = AD[d.tur] || 'Sayım';
  $('#kilitAd').textContent = AD[d.tur] || '';
  $('#denemeEtiket').hidden = !d.deneme;
  $('#btnHiza').textContent = d.tur === 'say' ? '🎯 Tepedeyim, buradan say' : '🎯 Hizadayım, buradan say';

  // GPS etiketi
  const g = $('#gpsEtiket');
  const h = d.hassasiyet;
  g.className = 'etiket ' + (h < 0 || h == null ? '' : h <= 10 ? 'iyi' : h <= 25 ? 'orta' : 'kotu');
  g.textContent = h < 0 || h == null ? 'GPS …' : `GPS ±${Math.round(h)} m`;

  // sayı ve halka
  const savt = d.savt || 0;
  $('#sayi').textContent = savt;
  $('#kilitSayi').textContent = savt;
  const oran = Math.min(1, (savt + (d.basladi && savt < 7 ? d.ilerleme : 0)) / 7);
  $('#halkaDolu').style.strokeDashoffset = 553 * (1 - oran);
  $('#halka').classList.toggle('bitti', savt >= 7);

  // durum yazısı
  let yazi;
  if (!d.noktaSayisi) yazi = d.deneme ? 'Deneme yolu başlıyor…' : '🛰️ GPS bekleniyor… (açık havada daha hızlı bulur)';
  else if (!d.basladi) yazi = d.tur === 'say' ? "Safâ'ya git, sayım orada başlar" : 'Hacerülesved hizasına gel; geçince sayım başlar';
  else if (savt >= 7) yazi = savt > 7 ? `${savt} şavt sayıldı (7'yi geçti)` : '7 şavt tamamlandı 🤲';
  else if (d.tur === 'say') yazi = `${savt + 1}. şavt: ${savt % 2 ? "Merve → Safâ" : "Safâ → Merve"} (%${Math.round(d.ilerleme * 100)})`;
  else yazi = `${savt + 1}. şavttasın (%${Math.round(d.ilerleme * 100)})`;
  $('#durumYazi').textContent = yazi;
  $('#uyariYazi').hidden = !d.uyari;
  $('#uyariYazi').textContent = d.uyari ? '⚠️ ' + d.uyari : '';

  const bk = $('#bittiKutu');
  bk.hidden = savt < 7;
  if (savt >= 7) bk.innerHTML = d.tur === 'say'
    ? "<b>Allah kabul etsin! 🤲</b><br>Sa'yin bitti. Umredeysen saçını <b>tıraş ettir ya da kısalt</b> (Hanefî'de en az başın dörtte biri, bir parmak boğumu kadar); böylece ihramdan çıkarsın.<br>Kaydı saklamak için <b>Bitir</b>'e bas."
    : "<b>Allah kabul etsin! 🤲</b><br>Tavafın bitti. Uygun bir yerde (mümkünse Makâm-ı İbrâhîm'in arkasında) <b>2 rekât tavaf namazı</b> kıl — Hanefî'de vâciptir; kerahat vaktiyse vakit çıkınca kılarsın. Sonra zemzem iç. Umredeysen sırada sa'y var.<br>Kaydı saklamak için <b>Bitir</b>'e bas.";

  if (harita.takip && iz.length) { const s = iz[iz.length - 1]; harita.ortala(s[1], s[2]); }
  else harita.ciz();
}

$('#btnArti').onclick = () => { A.elle(1); sayimYenile(); bildir('+1 eklendi'); };
$('#btnEksi').onclick = () => { A.elle(-1); sayimYenile(); bildir('−1 çıkarıldı'); };
$('#btnHiza').onclick = () => {
  const say = sonDurum.tur === 'say';
  if (!confirm(say ? "Şu an Safâ ya da Merve tepesinde misin? Sayım buradan devam edecek." : 'Şu an Hacerülesved hizasında mısın? Sayım tam buradan başlayacak.')) return;
  A.buradanBasla(); sayimYenile();
};
$('#btnBitir').onclick = () => {
  const s = sonDurum.savt || 0;
  if (s < 7 && !confirm(`Daha ${s} şavt sayıldı. Sayımı bitirip kaydedeyim mi?`)) return;
  simDur();
  A.bitir();
  setTimeout(() => { const d = json(A.durum()) || {}; d.sonBiten ? kayitAc(d.sonBiten) : goster('e-ana'); }, 400);
};
harita.c.addEventListener('elle', () => { });

// ---------- Kilit (cep modu) ----------
$('#btnKilit').onclick = () => { $('#kilit').hidden = false; };
(() => {
  const b = $('#btnKilitAc'), dolgu = document.createElement('i');
  b.appendChild(dolgu);
  let bas = null, z = null;
  const birak = () => { bas = null; cancelAnimationFrame(z); dolgu.style.width = '0'; };
  b.addEventListener('pointerdown', e => {
    e.preventDefault(); bas = performance.now();
    const adim = () => {
      if (bas === null) return;
      const o = Math.min(1, (performance.now() - bas) / 1200);
      dolgu.style.width = o * 100 + '%';
      if (o >= 1) { birak(); $('#kilit').hidden = true; } else z = requestAnimationFrame(adim);
    };
    adim();
  });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(o => b.addEventListener(o, birak));
  b.addEventListener('contextmenu', e => e.preventDefault());
})();

// ---------- Deneme modu ----------
$$('[data-deneme]').forEach(b => b.onclick = () => {
  const d = json(A.durum()) || {};
  if (d.calisiyor) { bildir('Önce süren sayımı bitir'); goster('e-sayim'); return; }
  const tur = b.dataset.deneme;
  A.basla(tur, true);
  iz = []; sonBaslangic = null;
  simBaslat(tur, $('#dKotu').checked);
  setTimeout(() => goster('e-sayim'), 150);
});

function* tavafYolu() {
  const r = 30, adim = 1.3;
  for (let faz = -25; faz < 7 * 360 + 25; faz += adim / r * 180 / Math.PI) {
    const b = (HACER_YONU - faz) * Math.PI / 180, rr = r + 3 * Math.sin(faz / 47);
    yield [KABE.lat + rr * Math.cos(b) / 110574, KABE.lon + rr * Math.sin(b) / (111320 * Math.cos(KABE.lat * Math.PI / 180))];
  }
}
function* sayYolu() {
  const adim = 2.5 / 377;
  for (let ayak = 0; ayak < 7; ayak++) {
    const ileri = ayak % 2 === 0;
    for (let t = -0.04; t <= 1.04; t += adim) {
      const u = ileri ? t : 1 - t;
      yield [SAFA.lat + (MERVE.lat - SAFA.lat) * u, SAFA.lon + (MERVE.lon - SAFA.lon) * u];
    }
  }
}
function simBaslat(tur, kotu) {
  simDur();
  const yol = tur === 'say' ? sayYolu() : tavafYolu();
  const sapma = kotu ? 12 : 2, hassas = kotu ? 14 : 5;
  const cl = Math.cos(KABE.lat * Math.PI / 180);
  simZaman = setInterval(() => {
    const n = yol.next();
    if (n.done) { simDur(); return; }
    const a = Math.random() * Math.PI * 2, m = Math.sqrt(Math.random()) * sapma;
    A.simule(n.value[0] + m * Math.cos(a) / 110574, n.value[1] + m * Math.sin(a) / (111320 * cl), hassas);
  }, 100);
}
function simDur() { clearInterval(simZaman); simZaman = null; }

// ---------- Kayıtlar ----------
const tarihYaz = t => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const saatYaz = t => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
function sureYaz(ms) {
  const s = Math.round(ms / 1000), d = Math.floor(s / 60), sn = s % 60;
  return d ? `${d} dk ${sn} sn` : `${sn} sn`;
}

function kayitlariGoster() {
  const liste = json(A.oturumlar()) || [];
  const ul = $('#kayitListe');
  if (!liste.length) { ul.innerHTML = '<li class="bos" style="display:block;cursor:default">Henüz kayıt yok. Bir tavaf ya da sa\'y bitirince burada görünür.</li>'; return; }
  ul.innerHTML = liste.map(o => `
    <li data-id="${o.id}">
      <span class="ikon">${o.tur === 'say' ? '⛰️' : '🕋'}</span>
      <span class="orta-k"><b>${AD[o.tur] || ''}${o.deneme ? ' · deneme' : ''}</b>
        <small>${tarihYaz(o.baslangic)} · ${sureYaz((o.bitis || o.baslangic) - o.baslangic)}${o.elle ? ` · elle ${o.elle > 0 ? '+' : ''}${o.elle}` : ''}</small></span>
      <span class="sayi">${o.savt}/7</span>
    </li>`).join('');
  ul.querySelectorAll('li[data-id]').forEach(li => li.onclick = () => kayitAc(li.dataset.id));
}

const harita2 = new Harita($('#harita2'));
let kayit = null, kayitBitis = Infinity, oynatZaman = null;
harita2.cizimler = (g, h) => { if (!kayit) return; h.yerleriCiz(g, kayit.tur); h.izCiz(g, kayit.noktalar, kayitBitis); };

function kayitAc(id) {
  kayit = json(A.oturum(String(id)));
  if (!kayit) { goster('e-kayitlar'); return; }
  kayit.noktalar = kayit.noktalar || [];
  goster('e-kayit');
  $('#kayitBaslik').textContent = `${kayit.tur === 'say' ? '⛰️' : '🕋'} ${AD[kayit.tur]} · ${kayit.savt}/7`;
  $('#zamanCubuk').value = 1000;
  kayitBitis = Infinity;
  zamanYaz();
  sigdir();
  // şavt süreleri
  const n = kayit.noktalar, satir = [];
  let onceT = n.length ? n[0][0] : kayit.baslangic;
  for (let k = 1; k <= Math.max(kayit.savt, 0); k++) {
    const p = n.find(x => x[4] >= k);
    if (!p) break;
    satir.push(`<li><i style="background:${SAVT_RENK[Math.min(k, SAVT_RENK.length - 1)]}"></i><span>${k}. şavt</span><b>${sureYaz(p[0] - onceT)}</b></li>`);
    onceT = p[0];
  }
  const elle = kayit.elle ? `<li><span>✋ Elle düzeltme: ${kayit.elle > 0 ? '+' : ''}${kayit.elle}</span></li>` : '';
  $('#savtListe').innerHTML = (satir.join('') || '<li><span>Hiç şavt sayılmamış.</span></li>') + elle +
    `<li><span class="not">Başlangıç ${tarihYaz(kayit.baslangic)} · toplam ${sureYaz((kayit.bitis || kayit.baslangic) - kayit.baslangic)} · ${n.length} konum${kayit.deneme ? ' · deneme' : ''}</span></li>`;
}
function sigdir() {
  const n = kayit.noktalar;
  if (!n.length) { kayit.tur === 'say' ? harita2.ortala((SAFA.lat + MERVE.lat) / 2, (SAFA.lon + MERVE.lon) / 2, 17.4) : harita2.ortala(KABE.lat, KABE.lon, 18.6); return; }
  let a = Infinity, b = -Infinity, c = Infinity, d = -Infinity;
  n.forEach(p => { a = Math.min(a, p[1]); b = Math.max(b, p[1]); c = Math.min(c, p[2]); d = Math.max(d, p[2]); });
  const la = (a + b) / 2, lo = (c + d) / 2;
  const [gen, yuk] = YERLI(a, c, b, d);
  const w = harita2.w || 340, h = harita2.h || 400;
  const m = Math.max(gen / w, yuk / h, 0.05) * 1.25; // metre / piksel
  const zoom = Math.log2(40075016 * Math.cos(la * Math.PI / 180) / (256 * m));
  harita2.ortala(la, lo, Math.max(15, Math.min(20, zoom)));
}
function zamanYaz() {
  const n = kayit.noktalar;
  if (!n.length) { $('#zamanYazi').textContent = 'Bu kayıtta konum yok.'; return; }
  const t0 = n[0][0], t1 = n[n.length - 1][0];
  const v = +$('#zamanCubuk').value;
  kayitBitis = v >= 1000 ? Infinity : t0 + (t1 - t0) * v / 1000;
  const son = [...n].reverse().find(p => p[0] <= kayitBitis) || n[0];
  $('#zamanYazi').textContent = `${saatYaz(son[0])} · ${son[4]} şavt tamamlanmıştı · ±${son[3]} m`;
  harita2.ciz();
}
$('#zamanCubuk').oninput = () => { oynatDur(); zamanYaz(); };
$('#btnOynat').onclick = () => {
  if (oynatZaman) { oynatDur(); return; }
  const c = $('#zamanCubuk');
  if (+c.value >= 1000) c.value = 0;
  $('#btnOynat').textContent = '⏸';
  oynatZaman = setInterval(() => {
    c.value = Math.min(1000, +c.value + 4);
    zamanYaz();
    if (+c.value >= 1000) oynatDur();
  }, 60);
};
function oynatDur() { clearInterval(oynatZaman); oynatZaman = null; $('#btnOynat').textContent = '▶'; }
$('#btnKayitSil').onclick = () => {
  if (!kayit || !confirm('Bu kayıt kalıcı olarak silinsin mi?')) return;
  A.oturumSil(String(kayit.id)); kayit = null; goster('e-kayitlar');
};

// ---------- Ayarlar ----------
const AYAR_KUTU = { aTitresim: 'titresim', aSesli: 'sesli', aZil: 'zil', aEkran: 'ekranAcik' };
function ayarlariGoster() {
  ayar = json(A.ayarlar()) || ayar;
  Object.entries(AYAR_KUTU).forEach(([id, k]) => $('#' + id).checked = !!ayar[k]);
  $('#surumYazi').textContent = `Tavaf Sayacı · sürüm ${A.surum()} ·Kayıtlar yalnızca bu telefonda saklanır.`;
}
Object.entries(AYAR_KUTU).forEach(([id, k]) => $('#' + id).onchange = e => {
  ayar[k] = e.target.checked;
  A.ayarKaydet(JSON.stringify(ayar));
});
$('#btnDene').onclick = () => { A.sesDene(); bildir('Seçtiğin uyarılar deneniyor'); };
$('#btnUygulamaAyar').onclick = () => A.ayarlariAc();

// ---------- Açılış ----------
(() => {
  const d = json(A.durum()) || {};
  if (d.calisiyor) goster('e-sayim'); else goster('e-ana');
})();
