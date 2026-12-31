'use strict';
// =============================================================
// TAVAF SAYACI - ekranlar
// Sayımı telefondaki arka plan servisi yapar; bu sayfa yalnızca gösterir.
// 3B görüntü sayacın kaydettiği konumları izler, sayıma hiç karışmaz; açılamazsa uygulama haritayla çalışır.
// =============================================================
const A = window.Android, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const json = s => { try { return JSON.parse(s); } catch (e) { return null; } };
const sinir = (a, b, x) => Math.max(a, Math.min(b, x)), simge = ad => `<svg><use href="#i-${ad}"/></svg>`;
const AD = { tavaf: 'Tavaf', say: "Sa'y" }, GUVENLI = /[?&]guvenli=1/.test(location.search), TARAYICI = !!A.sahte;

let depo = {}; try { depo = json(localStorage.getItem('gorunum')) || {}; } catch (e) { /* saklanamıyor */ }
const gor = Object.assign({ kalite: 'oto', kisi: true, ben: 'er', tema: 'oto', ar: true, ok: true, an: true, boy: 1, bakis: 'kabe', cekmece: 'yarim', saat: 'simdi', dost: true }, depo);
const gorYaz = () => { try { localStorage.setItem('gorunum', JSON.stringify(gor)); } catch (e) { /* saklanamıyor */ } };
let ayar = json(A.ayarlar()) || {}, ekran = 'e-ana', bekleyenTur = null; const durumAl = () => json(A.durum()) || {};

// ---------- Ekranlar arası geçiş ----------
function goster(id) {
  $$('.ekran').forEach(e => e.hidden = e.id !== id); ekran = id; $('#' + id).scrollTop = 0; const s = id === 'e-sayim';
  if (s) { sayimDur(); sayimYenile(); if (ekran === id) sayimZ = setInterval(sayimYenile, oynatici() ? 200 : 700); } else sayimDur(); if (ekran !== id) return;
  A.ekranAcik(s ? !!ayar.ekranAcik || !!oynatici() || TARAYICI : id === 'e-arkadas' || (TARAYICI && Tarayici.acikKalsin())); A.donebilir(s); if (s) bakisKur(); else if (id === 'e-arkadas') A.yonBasla(); else A.yonDur();
  if (id === 'e-ana') anaYenile(); if (id === 'e-kayitlar') kayitlariGoster(); if (id === 'e-ayarlar') ayarlariGoster(); if (id === 'e-dualar') dualariGoster(); if (id === 'e-rehber') rehberGoster(); if (id === 'e-deneme') denemeGoster(); if (id === 'e-arkadas') Arkadas.sayfa(); if (id !== 'e-kayit') oynatDur();
  sahneSec(); alanOlc();
}
const geriHedef = () => ekran === 'e-kayit' ? 'e-kayitlar' : durumAl().calisiyor || izleme ? 'e-sayim' : 'e-ana';
$$('.geri').forEach(b => b.onclick = () => goster(geriHedef())); $$('[data-git]').forEach(b => b.onclick = () => goster(b.dataset.git));

// Telefonun çağırdığı işlevler
window.geriTusu = () => {      // true: uygulama kapanmasın
  if (!$('#kilit').hidden) return true; if (soru.kapat) { soru.kapat(0); return true; }
  if (ekran === 'e-sayim') { if (haritaAcik && canli()) { haritaGoster(false); return true; } if (gor.cekmece === 'tam') { cekmeceAyarla('yarim'); return true; } if (oynatici()) { oynaticiKapat(); return true; } return false; }
  if (ekran !== 'e-ana') { goster(geriHedef()); return true; } return false;
};
let uyanik = true;
window.uyandi = () => { uyanik = true; ezanVer(); ayar = json(A.ayarlar()) || ayar; if (ekran === 'e-ana') { if (durumAl().calisiyor) goster('e-sayim'); else anaYenile(); } else if (ekran === 'e-sayim') { sayimYenile(); bakisKur(); } else if (ekran === 'e-arkadas') A.yonBasla(); Arkadas.yenile(); gorCalis(); };
window.uyudu = () => { uyanik = false; gorCalis(); };
window.izinSonucu = () => { anaYenile(); Arkadas.izinGeldi(); if (bekleyenTur && A.izinVar()) { const t = bekleyenTur; bekleyenTur = null; baslat(t); } };
window.kenarDegisti = () => { const k = String(A.kenarlar()).split(',').map(Number), y = document.documentElement.style; if (k.length === 4 && k.some(x => x > 0)) ['--ust', '--sag', '--altk', '--sol'].forEach((ad, i) => y.setProperty(ad, k[i] + 'px')); requestAnimationFrame(alanOlc); };

// ---------- Kısa bildirim, soru, büyük yazı ----------
function bildir(yazi, sure = 2600, dugme, is) { const b = $('#bildiri'); b.textContent = yazi; if (dugme) { const d = document.createElement('button'); d.textContent = dugme; d.onclick = () => { b.hidden = true; is(); }; b.append(d); } b.hidden = false; clearTimeout(bildir.z); bildir.z = setTimeout(() => b.hidden = true, sure); }
function soru(ad, yazi, dugmeler) {      // dugmeler: [yazı, değer, sınıf]; vazgeçince 0
  return new Promise(t => {
    const k = $('#soru'); $('#soruAd').textContent = ad; $('#soruYazi').textContent = yazi; soru.kapat = v => { k.hidden = true; soru.kapat = null; t(v); };
    $('#soruDugme').classList.toggle('iki', dugmeler.length > 4); $('#soruDugme').replaceChildren(...dugmeler.map(([y, v, s = '']) => { const b = document.createElement('button'); b.className = 'dugme ' + s; b.textContent = y; b.onclick = () => soru.kapat(v); return b; })); k.hidden = false; k.onclick = e => { if (e.target === k) soru.kapat(0); };
  });
}
function olay(yazi, alt = '') { const o = $('#olay'); o.innerHTML = yazi + (alt ? `<small>${alt}</small>` : ''); o.hidden = true; void o.offsetWidth; o.hidden = false; clearTimeout(olay.z); olay.z = setTimeout(() => o.hidden = true, 3200); }

// ---------- 3B görüntü ----------
let G = null, gHal = 'yok', kart = null, bosta = 0; const canli = () => gHal === 'hazir';
async function gorAc() {
  if (gHal === 'yukleniyor' || canli()) return; try { kart = gor.kalite === 'kapali' || GUVENLI ? null : Goruntu.ekranKarti(); } catch (e) { kart = null; } if (!kart) return gorKapat();
  gHal = 'yukleniyor'; document.body.classList.remove('uc-yok'); const yz = $('#yukleniyor');
  try {
    const eski = $('#sahne'), t = eski.cloneNode(); eski.replaceWith(t); G = new Goruntu(t, $('#perde')); G.koptu = () => { gorKapat(); bildir('Canlı görüntü kapandı, sayım sürüyor', 4000); }; G.kaliteDustu = k => { if (gor.kalite === 'oto') { gor.otoK = k; gorYaz(); } }; G.er = gor.ben !== 'kadin'; G.bakis = gor.bakis; G.herKare = dt => Arkadas.kare(dt);
    await Promise.all([document.fonts.load('700 40px Amiri'), document.fonts.load('400 40px Amiri')]).catch(() => { });
    await G.ac({ kalite: gor.kalite === 'oto' ? gor.otoK || Goruntu.tahmin(kart, A.bellek()) : gor.kalite, kisi: gor.kisi ? undefined : 0, ilerle: o => yz.textContent = `Görüntü hazırlanıyor %${Math.round(o * 100)}` });
    G.sabitKalite = gor.kalite !== 'oto'; gHal = 'hazir'; yz.textContent = ''; saatUygula(); haritaGoster(false); sahneSec(true); document.body.classList.add('uc-acik'); alanOlc(); if (ekran === 'e-sayim') bakisKur();
  } catch (e) { console.warn('3B açılamadı', e); gorKapat(); }
}
function gorKapat() { gHal = 'kapali'; if (G) G.durdur(); G = null; $('#yukleniyor').textContent = ''; document.body.classList.add('uc-yok'); document.body.classList.remove('uc-acik'); haritaGoster(true); temaUygula(); if (ekran === 'e-ana') anaYenile(); }
function sahneSec(ilk) { if (!canli()) return; G.gercek = !oynatici(); if (ekran === 'e-sayim' && izci) { if (ilk || G.tanitim || G.izci !== izci) G.basla(izci, ilk); } else if (ekran === 'e-ana' && (ilk || !G.tanitim)) G.tanit(ilk); gorCalis(); }
// yalnız görünürken döner; ana sayfada bir süre dokunulmazsa pil için durur
function gorCalis() { if (!canli()) return; const s = ekran === 'e-sayim'; (s ? !haritaAcik : ekran === 'e-ana' && performance.now() - bosta < 150000) && uyanik && !document.hidden && $('#kilit').hidden ? G.baslat() : G.durdur(); }
addEventListener('pointerdown', () => { bosta = performance.now(); gorCalis(); }, true); document.addEventListener('visibilitychange', gorCalis); setInterval(() => { gorCalis(); temaUygula(); if (ekran === 'e-ana') { mekkeSaati(); kuleIsigi(); } }, 15000);
// panellerin kapattığı kenarlar (üst, alt, sol, sağ): görüntünün ortası boş alana gelsin
function alanOlc() {
  const s = ekran === 'e-sayim', e = $(s ? '#sayAlt' : '#anaAlt').getBoundingClientRect(), u = s ? $('#sayUst').getBoundingClientRect() : { bottom: 70 }, H = innerHeight, W = innerWidth, yan = W > H && e.left > W * 0.3, a = yan ? [0, 0, 0, (W - e.left) / W] : [u.bottom / H, Math.max(0, H - e.top) / H, 0, 0];
  if (G) G.alan = a; const k = document.documentElement.style; if (s) { harita.oy = (1 + a[0] - a[1]) / 2; k.setProperty('--ustAlt', Math.round(u.bottom) + 'px'); } else k.removeProperty('--ustAlt');
}
addEventListener('resize', alanOlc);
// görüntünün saati: gerçekte Mekke'nin şimdiki saati, kayıtta o günkü saat. Deneme seçilen saatten başlayıp ilerler; öğle ve akşam, ezana 14 dakika kala başlar (vakit yürürken girer)
function saatBul(ad) { const v = Vakit.gun(Date.now()).v; return ad === 'sabah' ? v[1] + 68 * 6e4 : ad === 'ogle' ? v[2] - 14 * 6e4 : ad === 'aksam' ? v[4] - 14 * 6e4 : ad === 'gece' ? v[5] + 2 * 36e5 : Date.now(); }
const sahneAn = () => denemeN ? denemeN.sahne + denemeN.t : izleme ? izleme.saat() : Date.now();
function saatUygula() { if (canli()) { G.saatVer(oynatici() ? sahneAn() : null); temaUygula(); kuleIsigi(); } }
function temaUygula() { let gece; if (gor.tema !== 'oto') gece = gor.tema === 'koyu'; else if (canli()) gece = G.S.h0.gece > 0.45; else { const s = new Date(Date.now() + 108e5).getUTCHours(); gece = s < 6 || s >= 18; } document.body.classList.toggle('koyu', gece); }

// ---------- Ana sayfa ----------
const mekkeSaati = () => { $('#mekke').textContent = 'Mekke\'de saat ' + new Date().toLocaleTimeString('tr-TR', { timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit' }); };
function anaYenile() {
  mekkeSaati(); const d = durumAl(), k = [], ekle = (ad, yazi, ...d) => k.push(`<div class="panel"><b>${ad}</b><p>${yazi}</p><div class="yan">${d.map(([y, is, s = '']) => `<button class="dugme ${s}" data-is="${is}">${y}</button>`).join('')}</div></div>`);
  if (d.izin === false) ekle('Konum izni gerekiyor', 'Sayım GPS ile yapılır. Sen bir grupla paylaşmadıkça konumun bu telefondan çıkmaz.', ['İzin ver', 'izin', 'altin']); else if (d.gpsAcik === false) ekle('Telefonun konumu kapalı', 'Sayım için konumu (GPS) aç.', ['Konum ayarını aç', 'gps', 'altin']);
  Arkadas.kart(ekle);
  if (d.yarim) ekle(`Yarım kalan ${d.yarim.tur === 'say' ? "sa'y" : 'tavaf'}: ${d.yarim.savt}/7`, d.yarim.baska ? 'Bu sayım başka bir pencerede açık. Devam edersen buradan sürer.' : 'Sayım kapanmış. Kaldığın yerden sürdürebilirsin.', ['Devam et', 'devam', 'altin'], ['Bitir ve kaydet', 'yarimKapat']);
  if (d.sacBekliyor) ekle('Saçını kestirdin mi?', 'Umredeysen saçını tıraş edene ya da kısaltana kadar ihram yasakları sürer.', ['Kestirdim', 'sac', 'altin'], ['Yasakları gör', 'yasaklar']);
  if (gHal === 'kapali' && gor.kalite !== 'kapali') ekle('Canlı görüntü açılamadı', 'Sayaç, harita ve dualar çalışıyor.', ['Yeniden dene', 'gorAc']);
  if (TARAYICI) Tarayici.kart(ekle);
  $('#kartlar').innerHTML = k.slice(0, 2).join(''); requestAnimationFrame(alanOlc);
}
// servis başlayana kadar bekler (telefonda birkaç yüz milisaniye sürer)
function baslayinca(is, n = 0) { if (durumAl().calisiyor) return is(); if (n > 60) { bildir('Sayım başlatılamadı'); return anaYenile(); } setTimeout(() => baslayinca(is, n + 1), 60); }
const ISLER = {
  izin: () => A.izinIste(), gps: () => A.gpsAyariAc(), devam: () => { ezanVer(); A.devamEt(); baslayinca(() => goster('e-sayim')); }, yarimKapat: () => { A.yarimiKapat(); setTimeout(anaYenile, 200); }, gorAc: () => { if (GUVENLI) location.search = ''; else gorAc(); }, tarayici: () => { gor.tarayiciTamam = true; gorYaz(); anaYenile(); },
  sac: () => { if (!oynatici()) A.sacKesildi(); sacTamam = true; if (ekran === 'e-sayim') duaCiz(); else { anaYenile(); bildir('İhramdan çıktın. Allah kabul etsin.', 4000); } }, yasaklar: () => { rehberSec = 'yasaklar'; goster('e-rehber'); },
  sayeGec: () => { A.sayeGec(); setTimeout(sayimYenile, 60); }, geriAl: () => { A.geriAl(); bildir('Tavaf sayımına dönüldü'); setTimeout(sayimYenile, 60); }
};
addEventListener('click', e => { const b = e.target.closest('[data-is]'); if (b) ISLER[b.dataset.is](); }); $$('[data-basla]').forEach(b => b.onclick = () => baslat(b.dataset.basla));
async function baslat(tur) {
  const d = durumAl(); if (d.calisiyor) return goster('e-sayim'); if (!A.izinVar()) { bekleyenTur = tur; A.izinIste(); return anaYenile(); } if (d.gpsAcik === false) { anaYenile(); return bildir('Telefonun konumu kapalı'); }
  if (d.yarim && !await soru('Yarım kalan sayım var', `${AD[d.yarim.tur]} ${d.yarim.savt}/7 olarak kaydedilip yenisi başlatılsın mı?`, [['Yenisini başlat', 1, 'altin'], ['Vazgeç', 0]])) return; if (TARAYICI && !await Tarayici.basla()) return; ezanVer(); A.basla(tur, false); baslayinca(() => goster('e-sayim'));
}

// ---------- Sayım ekranı ----------
const telefon = { durum: durumAl, noktalar: n => json(A.noktalar(n)) || [] }, harita = new Harita($('#harita'));
let kaynak = telefon, izci = null, iz = [], sd = {}, sBas = null, sayimZ = null, haritaAcik = false, denemeN = null, izleme = null, sacTamam = false, sonYesil = -1; const oynatici = () => denemeN || izleme;
harita.cizimler = (g, h) => { h.yerleriCiz(g, sd.tur); h.izCiz(g, iz); Arkadas.haritaCiz(g, h); };
const haritaBasla = tur => tur === 'say' ? harita.ortala((SAFA.lat + MERVE.lat) / 2, (SAFA.lon + MERVE.lon) / 2, 17.4) : harita.ortala(KABE.lat, KABE.lon, 18.6);
$('#btnOrtala').onclick = () => { harita.takip = true; const s = iz[iz.length - 1]; if (s) harita.ortala(s[1], s[2]); else haritaBasla(sd.tur); };
function haritaGoster(a) { haritaAcik = a || !canli(); $('#haritaKutu').hidden = !haritaAcik; if (haritaAcik) $('#dostlar').hidden = true; $('#btnHarita').classList.toggle('secili', haritaAcik); $('#btnHarita').hidden = $('#btnBakis').hidden = !canli(); gorCalis(); if (haritaAcik) harita.ciz(); }
$('#btnHarita').onclick = () => haritaGoster(!haritaAcik);
function sayimDur() { clearInterval(sayimZ); sayimZ = null; }
function sayimYeni(d) {
  const o = sd; iz = []; sBas = d.baslangic; izci = new Izci(d.tur); dk = { k: '', simdi: '', elle: null }; harita.takip = true; haritaBasla(d.tur); sonYesil = -1; sacTamam = false; $('#denetim').hidden = !oynatici(); $('#eylem').hidden = !!oynatici(); yerlerCiz(d.tur); sd = d; bakisKur();
  if (o.calisiyor && o.tur === 'tavaf' && d.tur === 'say') { olay("Sa'y sayımı", 'Tavafın 7 şavtla tamamlandı'); if (d.geriAlinir) bildir("Sa'ye geçildi", 15000, 'Geri al', ISLER.geriAl); }
}
function sayimYenile() {
  if (!uyanik && sBas) return; const d = kaynak.durum(), o = sd;
  if (!d.calisiyor) { sayimDur(); sd = {}; sBas = null; if (ekran === 'e-sayim') { if (denemeN) oynaticiKapat(); else if (d.sonBiten) kayitAc(d.sonBiten); else goster('e-ana'); } return; }
  const yeniSayim = d.baslangic !== sBas; if (yeniSayim) sayimYeni(d); const yeni = kaynak.noktalar(iz.length), hiz = oynatici() ? oynatici().hiz : 1; for (const p of yeni) iz.push(p); for (const p of yeni.slice(-150)) izci.olcum(p[0], p[1], p[2], p[3], hiz);
  izci.sayac(d.savt, d.basladi); if (yeni.length > 40 || !G || !G.calisiyor) izci.konumla(); if (yeniSayim) sahneSec(); sd = d;
  if (!yeniSayim && d.savt > o.savt && d.savt <= 7) { if (d.supheli) olay(`Sayaçta ${d.savt} şavt`, 'Arada durmuştu, şavtını kontrol et'); else if (d.savt === 7) { olay(d.tur === 'say' ? "Sa'yin tamamlandı" : 'Tavafın tamamlandı', 'Allah kabul etsin'); if (gor.cekmece === 'kapali') cekmeceAyarla('yarim'); } else olay(`${d.savt}. şavt tamamlandı`); }
  if (oynatici() && canli()) { G.S.sabitSaat = sahneAn(); temaUygula(); }
  ustYaz(d); kilitYaz(d); try { vakitYaz(); } catch (e) { console.error(e); } if (d.supheli && !oynatici() && !soru.kapat && $('#kilit').hidden && performance.now() > sorSonra) savtSor(d); duaYenile(); if (haritaAcik) { const s = iz[iz.length - 1]; if (harita.takip && s) harita.ortala(s[1], s[2]); else harita.ciz(); }
}
function ustYaz(d) {
  const say = d.tur === 'say', savt = d.savt || 0, bit = savt >= 7, h = d.hassasiyet, g = $('#gpsEtiket'), y = Math.round((d.ilerleme || 0) * 100), yok = h == null || h < 0, uzak = izci.uzak && !d.basladi, oy = oynatici();
  $('#sayimAd').textContent = $('#kilitAd').textContent = AD[d.tur]; $('#sayi').textContent = $('#kilitSayi').textContent = savt; $('#halkaDolu').style.strokeDashoffset = 276.5 * (1 - Math.min(1, (savt + (d.basladi && !bit ? d.ilerleme : 0)) / 7)); $('#halka').classList.toggle('tamam', bit);
  g.className = 'etiket ' + (yok ? '' : h <= 10 ? 'iyi' : h <= 25 ? 'orta' : 'kotu'); g.textContent = yok ? 'GPS yok' : `GPS ±${Math.round(h)} m`; const e = $('#denemeEtiket'); e.hidden = !oy; e.textContent = izleme ? 'Kayıt' : 'Deneme'; $('#btnHiza span').textContent = say ? 'Tepedeyim' : 'Hizadayım';
  $('#durumYazi').textContent = !d.noktaSayisi ? (oy ? 'Başlıyor' : 'GPS bekleniyor, açık havada daha çabuk bulur') : bit && !d.supheli ? (savt > 7 ? `${savt} şavt sayıldı, 7'yi geçti` : '7 şavt tamamlandı') : uzak ? "Mekke'den uzaktasın" : d.supheli ? `Sayaçta ${savt} şavt var, doğru olmayabilir` : !d.basladi ? (say ? "Safâ'ya çık, sayım orada başlar" : 'Hacerülesved hizasını geçince sayım başlar') : say ? `${savt + 1}. şavt, ${savt % 2 ? "Merve'den Safâ'ya" : "Safâ'dan Merve'ye"}` : `${savt + 1}. şavttasın, %${y}`;
  let u = d.uyari || ''; if (uzak && !oy) u = 'Nasıl göründüğüne ana sayfadaki Deneme bölümünden bakabilirsin.'; else if (!say && d.safada && !bit && d.basladi) u = `Safâ'dasın ama tavafta ${savt} şavt sayıldı. Eksik sayıldıysa +1 ile düzelt.`; else if (!u && !say && d.basladi && !bit && d.guven < 0.3) u = "Kâbe'ye çok yakınsın ve GPS zayıf, sayı şaşabilir. Sen de aklında tut.";
  u = kesintiYazi(d) || (TARAYICI && !oy && Tarayici.uyari(d)) || u;
  const k = $('#uyariYazi'); if (k.hidden === !!u || (u && k.textContent !== u)) { k.hidden = !u; k.textContent = u; }
}
// Kilit ekranında (tarayıcıda Cep modunda) da görünür; uyarı varsa rengi değişir
function kilitYaz(d) { const k = $('#kilit'), e = $('#cepYazi'); if (k.hidden) return; const u = oynatici() ? '' : d.supheli ? 'Sayım durmuştu. Kilidi aç, şavtını seç.' : d.izin === false ? 'Konum izni yok, saymıyor.' : kesintiYazi(d) || (TARAYICI && Tarayici.uyari(d)) || '', y = u || $('#durumYazi').textContent; if (e.textContent !== y) e.textContent = y; k.classList.toggle('dikkat', !!u); if (TARAYICI) Tarayici.cepYaz(u, d.savt); }

// ---------- Konum kesildiyse: kaçıncı şavt? Arada şavt atlanmış olabilecekse sayı sessizce sürdürülmez, sorulur ----------
let sorSonra = 0; const gecenSure = sn => sn < 90 ? `${Math.max(10, Math.round(sn / 10) * 10)} saniye` : sn < 5400 ? `${Math.round(sn / 60)} dakika` : `${Math.round(sn / 3600)} saat`;
const kesintiYazi = d => oynatici() ? '' : d.supheli ? `Sayım ${gecenSure(d.supheli.sn)} durmuştu. Şavtını seçmek için dokun.` : d.izin === false ? '' : d.gpsAcik === false && d.yas > 10 ? 'Telefonun konumu kapalı, saymıyor. Açmak için dokun.' : d.noktaSayisi && d.yas > 25 && d.savt < 7 ? (d.hassasiyet > 40 ? 'GPS zayıf, şu an saymıyor.' : 'Konum gelmiyor, şu an saymıyor.') : '';
async function savtSor(d) {
  const say = d.tur === 'say', n = d.savt, enCok = d.supheli.enCok, sn = gecenSure(d.supheli.sn), D = d.basladi ? [] : [['Henüz başlamadım', -1]]; sorSonra = performance.now() + 60000;
  for (let i = Math.max(1, n); i <= Math.min(7, n + 1 + enCok); i++) D.push([`${i}. şavt${say ? (i % 2 ? ", Merve'ye doğru" : ", Safâ'ya doğru") : ''}${d.basladi && i === n + 1 ? ' (sayaçtaki)' : ''}`, i]); if (n + enCok >= 7) D.push([`7 şavt bitti${n >= 7 ? ' (sayaçtaki)' : ''}`, 8]);
  const v = await soru('Şavtını kontrol et', `${TARAYICI ? `Sayım ${sn} durmuştu. Ekran kapanmış ya da konum kesilmiş olabilir.` : `Konum ${sn} gelmedi, arada şavt atlamış olabilirim.`} Şu an kaçıncı şavttasın?\n\n${say ? 'Emin değilsen az olanı seç.' : "Emin değilsen: umre ya da hac tavafı Hanefî'ye göre yeniden yapılır, diğer tavaflarda az olan sayı esas alınır."}`, D); if (!v) return;
  let gecti = 0; if (v > 0 && v < 8 && !say && durumAl().hizada) { gecti = await soru('Hacerülesved hizasını geçtin mi?', `Tam hizanın yanındasın. ${v}. şavta yeni mi başladın, yoksa bitirmek üzere misin?`, [[`Geçtim, ${v}. şavtın başındayım`, 1], [`Geçmedim, ${v}. şavtı bitiriyorum`, 2]]); if (!gecti) return; }
  if (!durumAl().calisiyor) return; sorSonra = 0; A.savtSec(Math.max(0, v), gecti); if (v !== 8) sd.savt = durumAl().savt; sayimYenile(); bildir(v < 0 ? (say ? "Safâ'ya varınca sayım başlar" : 'Hizayı geçince sayım başlar') : v === 8 ? '7 şavt tamamlandı' : `${v}. şavttan sürüyor`, 4000);
}
$('#uyariYazi').onclick = () => { const d = durumAl(); if (oynatici()) return; if (d.supheli) savtSor(d); else if (d.gpsAcik === false) A.gpsAyariAc(); };
$('#btnArti').onclick = () => { A.elle(1); sayimYenile(); bildir('1 şavt eklendi'); }; $('#btnEksi').onclick = () => { A.elle(-1); sayimYenile(); bildir('1 şavt çıkarıldı'); };
$('#btnHiza').onclick = async () => { const say = sd.tur === 'say'; if (await soru(say ? 'Tepede misin?' : 'Hizada mısın?', say ? 'Safâ ya da Merve tepesindeysen sayım buradan sürer.' : 'Hacerülesved hizasındaysan şavt tam buradan başlatılır.', [['Evet, buradayım', 1, 'altin'], ['Vazgeç', 0]])) { A.buradanBasla(); sayimYenile(); } };
$('#btnBitir').onclick = async () => { const s = sd.savt || 0; if (s < 7 && !await soru(`${s} şavt sayıldı`, "Sayım 7'ye ulaşmadı. Yine de bitirip kaydedeyim mi?", [['Saymaya devam et', 0, 'altin'], ['Bitir ve kaydet', 1, 'tehlike']])) return; A.bitir(); setTimeout(sayimYenile, 400); };

// ---------- Mekke'nin sıradaki ezanı. Sayaçtan yalnız okur, sayıma hiçbir şey yazmaz ----------
let vakitAcik = false, vakitHal = null, vakitBoy = 0; const metin = (s, y) => { const e = $(s); if (e && e.textContent !== y) e.textContent = y; };
// ezan yaklaşınca haber verecek olan arka plan servisidir (tarayıcıda sahte.js); vakitler ona buradan gider
function ezanVer() { try { A.ezanlar(Vakit.ezanlar(Date.now(), 12).map(e => `${e.t}=${e.ad}`).join(';')); } catch (e) { console.error(e); } }      // haber verilemese de sayım başlasın
// ezan okunurken saat kulesinin ışıkları yanar (ilk 5 dakika)
function kuleIsigi(v = Vakit.satir(sahneAn())) { if (canli()) G.S.ezan = v.hal === 'girdi' && v.gecen < 3e5 ? 1 : 0; }
// bitmiş şavtların süresine göre ezan kaçıncı şavta denk gelir?
function ezanSavt(kalan) {
  const n = sd.savt, f = sd.ilerleme || 0, z = [], L = []; if (!sd.basladi || sd.supheli || !(n >= 1 && n < 7)) return ''; for (const p of iz) if (z[p[4]] === undefined) z[p[4]] = p[0];
  // şavtı elle düzeltince arada ölçülmemiş şavtlar kalır: yalnız iki ucu da bilinenlerin ortancası alınır (namaz molası verilen şavt da böylece tahmini bozmaz)
  for (let i = 1; i < n; i++) if (z[i] && z[i + 1]) L.push(z[i + 1] - z[i]); const tur = L.length ? L.sort((a, b) => a - b)[(L.length - 1) >> 1] : n === 1 && z[1] && f > 0.35 ? (iz[iz.length - 1][0] - z[1]) / f : 0; if (!(tur > 9e4 && tur < 24e5)) return '';
  const v = n + f + kalan / tur, ad = sd.tur === 'say' ? "sa'yin" : 'tavafın'; return v > 7.3 ? `Bu hızla ${ad} ezandan önce biter` : v > 6.8 ? `Bu hızla ${ad} ezana yakın biter` : `Bu hızla ezan ${Math.floor(v) + 1}. şavtta okunur`;
}
const kerahatYazi = () => izleme ? 'Kerahat vaktiyse çıkmasını bekle.' : Vakit.kerahat(sahneAn()) || 'Şimdi kerahat vakti değil.';
function vakitYaz() {
  const t = sahneAn(), v = Vakit.satir(t), girdi = v.hal === 'girdi', e = $('#vakit'); kuleIsigi(v); e.hidden = !!izleme; $('#vakitler').hidden = !vakitAcik || !!izleme; if (izleme) return; metin('#kerahat', kerahatYazi());
  const alt = girdi ? ((sd.savt || 0) < 7 ? 'Ara verirsen kaldığın yerden sürdürebilirsin' : '') : v.kalan < 18e5 || vakitAcik ? ezanSavt(v.kalan) : ''; metin('#vakitAd', v.yazi); metin('#vakitSaat', (v.yazi.length > 22 ? '' : 'Mekke ') + Vakit.saat(v.t)); metin('#vakitAlt', alt); $('#vakitAlt').hidden = !alt; metin('#kilitVakit', `${v.yazi} (${Vakit.saat(v.t)})`); $('#kilitVakit').className = v.hal;
  if (v.hal !== vakitHal) { e.className = 'vakit ' + v.hal; if (vakitHal !== null && v.hal) e.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 1600, iterations: 2, easing: 'ease-in-out' }); vakitHal = v.hal; }
  if (vakitAcik) { const g = Vakit.gun(v.t), h = g.v.map((x, i) => `<span class="${x === v.t ? 'sira' : x < t ? 'gecti' : ''}">${i === 2 && g.cuma ? 'Cuma' : Vakit.AD[i]}<b>${Vakit.saat(x)}</b></span>`).join('') + `<p>Mekke, ${new Date(v.t).toLocaleDateString('tr-TR', { timeZone: 'Asia/Riyadh', day: 'numeric', month: 'long', weekday: 'long' })}. Ümmü'l-Kurâ takvimine göre telefonunda hesaplanır.</p>`, k = $('#vakitler'); if (k.dataset.h !== h) { k.dataset.h = h; k.innerHTML = h; } }
  const boy = $('#sayUst').offsetHeight; if (boy !== vakitBoy) { vakitBoy = boy; alanOlc(); }
}
$('#vakit').onclick = () => { vakitAcik = !vakitAcik; $('#vakit').setAttribute('aria-expanded', vakitAcik); vakitYaz(); };

// ---------- Bakış yönü ----------
const BAKIS = { kabe: ['Kâbe', "Kâbe'ye bakıyor"], yol: ['Yol', 'Yürüdüğün yöne bakıyor'], telefon: ['Telefon', 'Telefonu çevirdiğin yöne bakıyor'] };
function bakisKur() {
  if (!canli()) return; if (gor.bakis === 'telefon' && !A.yonVar()) gor.bakis = 'kabe'; G.bakis = gor.bakis; $('#btnBakis span').textContent = BAKIS[gor.bakis === 'kabe' && sd.tur === 'say' ? 'yol' : gor.bakis][0];
  if (gor.bakis === 'telefon' && ekran === 'e-sayim') { A.yonBasla(); G.sensor = () => { const y = String(A.yon()).split(',').map(Number); return y.length === 3 && y.every(isFinite) ? y : null; }; } else { A.yonDur(); G.sensor = null; }
}
$('#btnBakis').onclick = () => { const s = [...(sd.tur === 'say' ? [] : ['kabe']), 'yol', ...(A.yonVar() ? ['telefon'] : [])], i = s.indexOf(gor.bakis); if (s.length > 1) { gor.bakis = s[(i + 1) % s.length]; gorYaz(); bakisKur(); if (TARAYICI) Tarayici.yonIzni(); } bildir(s.length > 1 ? BAKIS[gor.bakis][1] : 'Etrafa bakmak için görüntüyü parmağınla kaydır'); };

// ---------- Dua kartı ----------
let dk = { k: '', simdi: '', elle: null };      // k: şu anki yer, simdi: şu anki bölüm, elle: kullanıcının seçtiği bölüm
const bolumler = tur => {
  const B = DUA[tur], s = B.savt.map((b, i) => ['savt' + (i + 1), `${i + 1}. şavt`, b]);
  return tur === 'say' ? [['safa', 'Safâ', B.safa], ...s, ['yesil', 'Yeşil ışık', B.yesil], ['merve', 'Merve', B.merve], ['son', 'Bitince', B.son]] : [['niyet', 'Başlangıç', B.niyet], ['istilam', 'İstilâm', B.istilam], ...s, ['kapi', 'Kapı', B.kapi], ['rabbena', 'Rabbenâ', B.rabbena], ['makam', 'Namaz', B.makam], ['zemzem', 'Zemzem', B.zemzem]];
};
const duaKart = k => { const x = DUA.d[k]; return `<article class="dua">${gor.ar ? `<p class="ar" lang="ar">${x.ar}</p>` : ''}${gor.ok ? `<p class="ok">${x.ok}</p>` : ''}${gor.an ? `<p class="an">${x.an}</p>` : ''}${x.ayet ? `<span class="ayet">${x.ayet}</span>` : ''}</article>`; };
const bolumHtml = (b, once) => { const d = b.d.map(duaKart); d.splice(once ? 0 : 1, 0, b.not ? `<p class="bilgi-not">${b.not}</p>` : ''); return d.join(''); };      // sayım ekranında önce dua görünür
function yerlerCiz(tur) { $('#yerler').innerHTML = bolumler(tur).map(([id, ad]) => `<button data-yer="${id}">${ad}</button>`).join(''); $$('#yerler button').forEach(b => b.onclick = () => { dk.elle = b.dataset.yer === dk.simdi ? null : b.dataset.yer; if (gor.cekmece === 'kapali') cekmeceAyarla('yarim'); duaCiz(); }); }
$('#btnSimdi').onclick = () => { dk.elle = null; duaCiz(); };
function duaYenile() {
  const d = sd, gec = izci.gecerli && !izci.uzak, r = d.tur === 'say' ? Rehber.say({ basladi: d.basladi, savt: d.savt, s: gec ? izci.yer.s : (d.savt % 2 ? 1 - d.ilerleme : d.ilerleme) * Rehber.BOY, ayak: gec ? izci.ayak : d.savt }, dk.k) : Rehber.tavaf({ basladi: d.basladi, savt: d.savt, faz: gec ? izci.f : d.ilerleme * 360 }, dk.k), id = r.k === 'savt' ? 'savt' + (r.n + 1) : r.k;
  if (id === dk.simdi) return; dk.k = r.k; dk.simdi = id; if (r.k === 'yesil' && sonYesil !== izci.ayak) { sonYesil = izci.ayak; if (gor.ben !== 'kadin' && gec) olay('Yeşil ışıklar', 'Hızlı ve canlı yürü'); } duaCiz();
}
function duaCiz() {
  const L = bolumler(sd.tur || 'tavaf'), id = dk.elle || dk.simdi, b = (L.find(x => x[0] === id) || L[0])[2], s = (L.find(x => x[0] === dk.simdi) || L[0])[2], Y = $('#yerler'), D = $('#duaAlan');
  $('#duaYer').textContent = dk.elle ? 'Sen seçtin' + (b.yer ? ', ' + b.yer : '') : b.yer || 'Yürürken okunabilir'; $('#duaAd').textContent = b.ad; $('#btnSimdi').hidden = !dk.elle; $('#btnSimdi').textContent = `Bulunduğun yere dön: ${s.ad}`;
  $$('#yerler button').forEach(x => { x.classList.toggle('secili', x.dataset.yer === id); x.classList.toggle('burada', x.dataset.yer === dk.simdi); if (x.dataset.yer === id) Y.scrollTo({ left: x.offsetLeft - Y.clientWidth / 2 + x.offsetWidth / 2, behavior: 'smooth' }); });
  D.innerHTML = (dk.elle ? '' : bittiHtml(id)) + bolumHtml(b) + (id === 'makam' && !dk.elle ? bolumHtml(DUA.tavaf.zemzem) : ''); D.scrollTop = 0; D.animate([{ opacity: 0 }, { opacity: 1 }], 260);
}
function bittiHtml(id) {
  if (id === 'makam') return `<div class="bitti"><h3>Tavafın tamamlandı</h3><ol><li>Omzunu ört, iki rekât tavaf namazı kıl. <span id="kerahat">${kerahatYazi()}</span></li><li>Zemzem iç, dua et.</li><li>Umredeysen Safâ'ya geç. ${ayar.otoSay === false ? 'Oraya varınca düğmeye bas.' : "Orada durunca sa'y sayımı kendiliğinden başlar."}</li></ol>${izleme ? '' : `<button class="dugme altin tam" data-is="sayeGec">Sa'y sayımına geç</button>`}</div>`;
  if (id !== 'son') return ''; if (sacTamam) return '<div class="bitti"><h3>İhramdan çıktın</h3><p>Umren tamamlandı. Allah kabul etsin.</p></div>';
  return `<div class="bitti"><h3>Şimdi saçını kes</h3><p>Umredeysen Harem bölgesinden çıkmadan saçını tıraş et ya da en az dörtte birinden parmak ucu kadar kısalt. Kadınlar ucundan parmak ucu kadar keser. O zamana kadar ihram yasakları sürer.</p><div class="yan"><button class="dugme altin" data-is="sac">Kestirdim</button><button class="dugme" data-is="yasaklar">Yasakları gör</button></div></div>`;
}
// Çekmece: tutamaca dokununca ya da kaydırınca kapalı / yarım / tam
const CEK = ['kapali', 'yarim', 'tam'];
function cekmeceAyarla(c) { gor.cekmece = c; gorYaz(); const k = $('#cekmece'); k.style.height = ''; k.className = 'panel cekmece ' + c; alanOlc(); setTimeout(alanOlc, 300); }
{
  const t = $('#tutamac'), k = $('#cekmece'); let y0 = null, h0 = 0, oynadi = false; t.addEventListener('pointerdown', e => { t.setPointerCapture(e.pointerId); y0 = e.clientY; h0 = k.offsetHeight; oynadi = false; });
  t.addEventListener('pointermove', e => { if (y0 === null) return; const f = y0 - e.clientY; if (Math.abs(f) > 6) oynadi = true; if (oynadi) { k.style.transition = 'none'; k.style.height = sinir(74, innerHeight * 0.76, h0 + f) + 'px'; } });
  const birak = e => { if (y0 === null) return; const f = y0 - e.clientY, i = CEK.indexOf(gor.cekmece); y0 = null; k.style.transition = ''; cekmeceAyarla(!oynadi ? (i === 1 ? 'tam' : 'yarim') : CEK[sinir(0, 2, i + (Math.abs(f) < 30 ? 0 : Math.sign(f) * (Math.abs(f) > innerHeight * 0.36 ? 2 : 1)))]); }; t.addEventListener('pointerup', birak); t.addEventListener('pointercancel', birak);
}

// ---------- Kilit (cepteyken yanlış dokunmayı önler; tarayıcıda yerini Cep modu alır) ----------
$('#btnKilit').onclick = () => { $('#kilit').hidden = false; kilitYaz(kaynak.durum()); gorCalis(); };
{
  const b = $('#btnKilitAc'), dolgu = document.createElement('i'); b.append(dolgu); let bas = null, z = null; const birak = () => { bas = null; cancelAnimationFrame(z); dolgu.style.width = '0'; };
  b.addEventListener('pointerdown', e => { e.preventDefault(); bas = performance.now(); const adim = () => { if (bas === null) return; const o = Math.min(1, (performance.now() - bas) / 1100); dolgu.style.width = o * 100 + '%'; if (o >= 1) { birak(); $('#kilit').hidden = true; gorCalis(); if (ekran === 'e-sayim') sayimYenile(); } else z = requestAnimationFrame(adim); }; adim(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(o => b.addEventListener(o, birak)); b.addEventListener('contextmenu', e => e.preventDefault());
}

// ---------- Deneme (yapay yürüyüş) ve kaydı yeniden izleme ----------
$$('[data-deneme]').forEach(b => b.onclick = () => denemeBasla(b.dataset.deneme, $('#dKotu').checked));
function denemeGoster() { $$('#saatler button').forEach(b => { b.classList.toggle('secili', b.dataset.saat === gor.saat); b.onclick = () => { gor.saat = b.dataset.saat; gorYaz(); denemeGoster(); }; }); $('#dDost').checked = gor.dost; $('#dDost').onchange = e => { gor.dost = e.target.checked; gorYaz(); }; }
function denemeBasla(tur, kotu, hiz = 1) {
  if (durumAl().calisiyor) { bildir('Önce süren sayımı bitir'); return goster('e-sayim'); } A.basla(tur === 'say' ? 'say' : 'tavaf', true);
  baslayinca(() => {
    const D = denemeN = new Deneme(tur, kotu); D.sahne = saatBul(gor.saat) - D.t; sBas = null; sd = {}; let son = performance.now(); hizSec(hiz); $('#btnDuraklat').textContent = 'Duraklat'; saatUygula(); goster('e-sayim'); if (gor.dost) Arkadas.ornekBasla(tur, kotu);
    D.z = setInterval(() => { const t = performance.now(), ms = Math.min(1500, t - son); son = t; if (!uyanik || document.hidden || soru.kapat) return; D.ilerle(ms, (z, la, lo, h) => A.simule(z, la, lo, h)); if (!D.dur) Arkadas.ornekIlerle(ms, D.hiz); if (D.bitti && !D.haber) { D.haber = true; bildir('Deneme bitti', 4000); } }, 50);
  });
}
function hizSec(h) { oynatici().hiz = h; $$('#hizlar button').forEach(b => b.classList.toggle('secili', +b.dataset.hiz === h)); }
$$('#hizlar button').forEach(b => b.onclick = () => { if (oynatici()) hizSec(+b.dataset.hiz); }); $('#btnDuraklat').onclick = () => { const o = oynatici(); if (!o) return; o.dur = !o.dur; $('#btnDuraklat').textContent = o.dur ? 'Sürdür' : 'Duraklat'; }; $('#btnDeneBitir').onclick = () => oynaticiKapat();
function oynaticiKapat() { const D = denemeN, I = izleme; if (!D && !I) return; clearInterval((D || I).z); denemeN = izleme = null; kaynak = telefon; Arkadas.ornekBitir(); if (D) A.bitir(); sd = {}; sBas = null; $('#olay').hidden = $('#bildiri').hidden = true; saatUygula(); goster(I ? 'e-kayit' : 'e-ana'); }
function izle(k) {      // kayıtlı yürüyüşü 3B yeniden oynatır; sayaca dokunmaz
  const N = k.noktalar, S = new SahteSayac.Sayac(k.tur === 'say' ? SahteSayac.SAY : SahteSayac.TAVAF, k.baslangic); let i = 0, saat = N[0][0], son = performance.now(); if (durumAl().calisiyor) return bildir('Önce süren sayımı bitir'); const I = izleme = { hiz: 3, dur: false, saat: () => saat };
  I.z = setInterval(() => { const t = performance.now(), ms = Math.min(1500, t - son); son = t; if (I.dur || !uyanik) return; saat += ms * I.hiz; while (i < N.length && (N[i][0] <= saat || N[i][0] - saat > 15000)) { saat = Math.max(saat, N[i][0]); S.ekle(N[i][0], N[i][1], N[i][2], N[i][3]); i++; } if (i >= N.length && !I.haber) { I.haber = true; bildir('Kayıt bitti', 4000); } }, 50);
  kaynak = { durum: () => ({ calisiyor: true, tur: k.tur, baslangic: k.baslangic, savt: i ? N[i - 1][4] : 0, basladi: S.basladi || (i > 0 && N[i - 1][4] > 0), ilerleme: S.ilerleme, guven: 1, hassasiyet: i ? N[i - 1][3] : -1, noktaSayisi: i, uyari: null }), noktalar: b => N.slice(b, i) }; sBas = null; sd = {}; hizSec(3); $('#btnDuraklat').textContent = 'Duraklat'; saatUygula(); goster('e-sayim');
}

// ---------- Dualar ve rehber ----------
let duaSec = 'tavaf', rehberSec = 'adimlar'; const BOYLAR = [1, 1.2, 1.45, 0.88];
$$('#duaSekme button').forEach(b => b.onclick = () => { duaSec = b.dataset.s; dualariGoster(); });
$$('#duaGoster button').forEach(b => b.onclick = () => { const g = b.dataset.g, a = $$('#duaListe details').map(x => x.open); if (g === 'boy') gor.boy = BOYLAR[(BOYLAR.indexOf(gor.boy) + 1) % 4]; else { gor[g] = !gor[g]; if (!gor.ar && !gor.ok && !gor.an) gor[g] = true; } gorYaz(); dualariGoster(); $$('#duaListe details').forEach((x, i) => x.open = a[i]); });
function dualariGoster() {
  document.documentElement.style.setProperty('--boy', gor.boy); $$('#duaSekme button').forEach(b => b.classList.toggle('secili', b.dataset.s === duaSec)); $$('#duaGoster button').forEach(b => b.classList.toggle('secili', b.dataset.g !== 'boy' && !!gor[b.dataset.g])); $('#duaSerbest').textContent = DUA.SERBEST;
  $('#duaListe').innerHTML = bolumler(duaSec).map(([, , b]) => `<details class="kutu"><summary><span>${b.ad}<small>${b.yer || 'Yürürken okunabilir'}</small></span></summary><div class="ic">${bolumHtml(b, 1)}</div></details>`).join('');
}
$$('#rehberSekme button').forEach(b => b.onclick = () => { rehberSec = b.dataset.r; rehberGoster(); });
const liste = (d, s) => d.length ? `<ul class="liste ${s}">${d.map(x => `<li>${x}</li>`).join('')}</ul>` : '';
function rehberGoster() {
  $$('#rehberSekme button').forEach(b => b.classList.toggle('secili', b.dataset.r === rehberSec)); const Y = UMRE.yasaklar, acilir = (bas, ic, ac) => `<details class="kutu"${ac ? ' open' : ''}><summary>${bas}</summary><div class="ic">${ic}</div></details>`, p = d => d.map(x => `<p>${x}</p>`).join('');
  const ic = { adimlar: () => UMRE.adimlar.map((a, i) => acilir(`<span class="no">${i + 1}</span><span>${a.ad}<small>${a.kisa}</small></span>`, p(a.yazi) + a.dua.map(duaKart).join(''), !i)).join(''), sorular: () => UMRE.sorular.map(s => acilir(`<span>${s.s}</span>`, p(s.c))).join(''),
    yasaklar: () => `<p class="giris">${Y.giris}</p>` + Y.gruplar.map(g => acilir(simge(g.simge) + `<span>${g.ad}</span>`, '<h4>Yasak</h4>' + liste(g.yasak, 'yasak') + (g.serbest.length ? '<h4>Serbest</h4>' + liste(g.serbest, 'serbest') : '') + '<h4>Yapılırsa</h4>' + liste(g.ceza, 'ceza'))).join('') + `<div class="kutu"><dl class="terim">${Y.terimler.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl></div>` };
  $('#rehberIc').innerHTML = ic[rehberSec]() + `<div class="kutu"><h3>Kaynaklar</h3>${UMRE.kaynaklar.map(([a, k, u]) => `<p class="not"><a href="${u}" target="_blank" rel="noopener">${a}</a>, ${k}</p>`).join('')}<p class="not">Özet bilgidir, Hanefî mezhebine göre yazıldı. Kendi durumun için din görevlisine sor.</p></div>`;
}

// ---------- Kayıtlar ----------
const tarihYaz = t => new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }), saatYaz = t => new Date(t).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }), sureBul = o => (o.yedinci || o.bitis || o.baslangic) - o.baslangic;
const sureYaz = ms => { const s = Math.round(ms / 1000), d = Math.floor(s / 60); return d >= 60 ? `${Math.floor(d / 60)} sa ${d % 60} dk` : d ? `${d} dk ${s % 60} sn` : `${s} sn`; };
function kayitlariGoster() {
  const l = json(A.oturumlar()) || [], satir = o => `<button class="satir-kart" data-id="${o.id}">${simge(o.tur === 'say' ? 'tepe' : 'kabe')}<span><b>${AD[o.tur]}</b><small>${tarihYaz(o.baslangic)}, ${sureYaz(sureBul(o))}</small></span><em>${o.savt}/7</em></button>`, g = l.filter(o => !o.deneme), d = l.filter(o => o.deneme);
  $('#kayitListe').innerHTML = (g.map(satir).join('') || '<p class="bos">Henüz kayıt yok. Bitirdiğin tavaf ve sa\'y burada görünür.</p>') + (d.length ? `<details class="kutu"><summary>Denemeler (${d.length})</summary><div class="ic">${d.map(satir).join('')}</div></details>` : ''); $$('#kayitListe [data-id]').forEach(b => b.onclick = () => kayitAc(b.dataset.id));
}
const harita2 = new Harita($('#harita2')); let kayit = null, kayitBitis = Infinity, oynatZ = null; harita2.cizimler = (g, h) => { if (!kayit) return; h.yerleriCiz(g, kayit.tur); h.izCiz(g, kayit.noktalar, kayitBitis); };
function kayitAc(id) {
  kayit = json(A.oturum(String(id))); if (!kayit) return goster('e-kayitlar'); const n = kayit.noktalar = kayit.noktalar || [], s = []; goster('e-kayit'); $('#kayitBaslik').textContent = `${AD[kayit.tur]} ${kayit.savt}/7`; $('#zamanCubuk').value = 1000; kayitBitis = Infinity; $('#btnIzle').hidden = !canli() || n.length < 20; zamanYaz(); requestAnimationFrame(sigdir);
  let once = n.length ? n[0][0] : kayit.baslangic; for (let k = 1; k <= kayit.savt; k++) { const p = n.find(x => x[4] >= k); if (!p) break; s.push(`<li><i style="background:${SAVT_RENK[Math.min(k, SAVT_RENK.length - 1)]}"></i><span>${k}. şavt</span><b>${sureYaz(p[0] - once)}</b></li>`); once = p[0]; }
  $('#savtListe').innerHTML = (s.join('') || '<li><span>Sayılan şavt yok.</span></li>') + (kayit.elle ? `<li><span>Elle düzeltme: ${kayit.elle > 0 ? '+' : ''}${kayit.elle}</span></li>` : '') + `<li><span class="not">${tarihYaz(kayit.baslangic)}, toplam ${sureYaz(sureBul(kayit))}</span></li>`;
}
function sigdir() {
  if (!kayit) return; const n = kayit.noktalar; if (!n.length) return kayit.tur === 'say' ? harita2.ortala((SAFA.lat + MERVE.lat) / 2, (SAFA.lon + MERVE.lon) / 2, 17.4) : harita2.ortala(KABE.lat, KABE.lon, 18.6); let a = 99, b = -99, c = 999, d = -999; for (const p of n) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); c = Math.min(c, p[2]); d = Math.max(d, p[2]); }
  const la = (a + b) / 2, m = Math.max((d - c) * 103650 / (harita2.w || 340), (b - a) * 110574 / (harita2.h || 400), 0.05) * 1.25; harita2.ortala(la, (c + d) / 2, sinir(15, 20, Math.log2(40075016 * Math.cos(la * Math.PI / 180) / (256 * m))));
}
function zamanYaz() { const n = kayit.noktalar; if (!n.length) { $('#zamanYazi').textContent = 'Bu kayıtta konum yok.'; return; } const t0 = n[0][0], t1 = n[n.length - 1][0], v = +$('#zamanCubuk').value; kayitBitis = v >= 1000 ? Infinity : t0 + (t1 - t0) * v / 1000; let s = n[0]; for (const p of n) { if (p[0] > kayitBitis) break; s = p; } $('#zamanYazi').textContent = `${saatYaz(s[0])}, ${s[4]} şavt tamamlanmıştı`; harita2.ciz(); }
$('#zamanCubuk').oninput = () => { oynatDur(); zamanYaz(); }; $('#btnOynat').onclick = () => { if (oynatZ) return oynatDur(); const c = $('#zamanCubuk'); if (+c.value >= 1000) c.value = 0; $('#btnOynat').classList.add('oynuyor'); oynatZ = setInterval(() => { c.value = Math.min(1000, +c.value + 4); zamanYaz(); if (+c.value >= 1000) oynatDur(); }, 60); };
function oynatDur() { clearInterval(oynatZ); oynatZ = null; $('#btnOynat').classList.remove('oynuyor'); }
$('#btnIzle').onclick = () => { if (kayit) izle(kayit); }; $('#btnKayitSil').onclick = async () => { if (!kayit || !await soru('Kayıt silinsin mi?', 'Bu yürüyüşün kaydı kalıcı olarak silinir.', [['Vazgeç', 0], ['Sil', 1, 'tehlike']])) return; A.oturumSil(String(kayit.id)); kayit = null; goster('e-kayitlar'); };

// ---------- Ayarlar ----------
const KUTU = { aTitresim: 'titresim', aSesli: 'sesli', aZil: 'zil', aEkran: 'ekranAcik', aOtoSay: 'otoSay' }, KALITE_AD = { dusuk: 'düşük', orta: 'orta', yuksek: 'yüksek', ultra: 'en yüksek' };
function ayarlariGoster() {
  ayar = json(A.ayarlar()) || ayar; for (const k in KUTU) $('#' + k).checked = !!ayar[KUTU[k]]; $('#gKalite').value = gor.kalite; $('#gKisi').checked = gor.kisi; $('#gBen').value = gor.ben; $('#gTema').value = gor.tema;
  $('#kaliteNot').textContent = canli() ? `Şu an ${KALITE_AD[G.kalite]}` : gHal === 'kapali' ? 'Şu an harita gösteriliyor' : ''; $('#surumYazi').textContent = `Tavaf Sayacı ${A.surum()}. Kayıtların yalnızca bu telefonda durur. Arapça yazı tipi: Amiri (SIL OFL 1.1).`;
}
for (const k in KUTU) $('#' + k).onchange = e => { ayar[KUTU[k]] = e.target.checked; A.ayarKaydet(JSON.stringify(ayar)); };
$('#gKalite').onchange = e => { gor.kalite = e.target.value; if (gor.kalite === 'oto') delete gor.otoK; gorYaz(); if (gor.kalite === 'kapali') gorKapat(); else if (canli()) { G.sabitKalite = gor.kalite !== 'oto'; G.S.olcekK = 1; G.kaliteVer(gor.kalite === 'oto' ? Goruntu.tahmin(kart, A.bellek()) : gor.kalite); } else gorAc(); ayarlariGoster(); };
$('#gKisi').onchange = e => { gor.kisi = e.target.checked; gorYaz(); if (canli()) G.kisiVer(gor.kisi ? undefined : 0); }; $('#gBen').onchange = e => { gor.ben = e.target.value; gorYaz(); if (canli()) G.er = gor.ben !== 'kadin'; }; $('#gTema').onchange = e => { gor.tema = e.target.value; gorYaz(); temaUygula(); };
$('#btnDene').onclick = () => { A.sesDene(); bildir('Seçtiğin uyarılar deneniyor'); }; $('#btnUygulamaAyar').onclick = () => A.ayarlariAc(); $('#btnUygulamaAyar').hidden = TARAYICI;

// ---------- Açılış ----------
document.documentElement.style.setProperty('--boy', gor.boy); Yer.hazirla(); window.kenarDegisti(); temaUygula(); cekmeceAyarla(gor.cekmece === 'tam' ? 'yarim' : gor.cekmece); $('#grupTarayici').hidden = !TARAYICI; if (TARAYICI) Tarayici.kur(); ezanVer(); goster(durumAl().calisiyor ? 'e-sayim' : 'e-ana'); Arkadas.kur(); gorAc();
