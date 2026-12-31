'use strict';
// =============================================================
// TAVAF SAYACI - tarayıcı sürümü (iPhone). Android uygulamasında hiçbir şey yapmaz.
// iPhone, ekran kapanınca ya da başka uygulamaya geçilince sayfayı durdurur. Bunun için:
//  - ekran açık tutulur, cepte yanlış dokunmayı önleyen "Cep modu" vardır
//  - sayfa durduysa sayı sessizce sürdürülmez, kaçıncı şavtta olduğu sorulur (app.js, savtSor)
//  - ana ekrana eklenir ve internetsiz açılır (sw.js)
// =============================================================
const Tarayici = (() => {
  if (!window.Android || !window.Android.sahte) return null;
  const U = navigator.userAgent, IOS = /iPhone|iPad|iPod/.test(U) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), ANDROID = /Android/.test(U), TELEFON = IOS || ANDROID, EVDE = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  const s = U.match(/ OS (\d+)_(\d+)/), SURUM = IOS && s ? +s[1] + s[2] / 100 : 99, GOMULU = IOS && !EVDE && !/Safari\//.test(U), acilis = performance.now();
  const EKRANSIZ = !navigator.wakeLock || (IOS && EVDE && SURUM < 18.04);      // ekran açık tutulamıyor (ana ekrandan açılınca iOS 18.4 gerekir)
  const OTO = EVDE && SURUM >= 16.04 && SURUM < 18.04 ? "Bu iOS sürümünde ekranı açık tutma yalnız Safari'de çalışır. iPhone'unu güncelle ya da sayımı Safari'de aç." : 'Bu telefonda uygulama ekranı açık tutamıyor. Sayımdan önce Ayarlar > Ekran ve Parlaklık > Otomatik Kilit bölümünde en uzun süreyi seç.';
  const sayiyor = () => !!durumAl().calisiyor, grupta = () => !!(json(A.ortakDurum()) || {}).acik;

  // ---------- Ana sayfa kartı, sayıma başlarken hatırlatma ----------
  function kart(ekle) {
    if (GOMULU) return ekle("Bağlantıyı Safari'de aç", 'Başka bir uygulamanın içindeki pencerede konum ve ekranı açık tutma çalışmayabilir.', ['Adresi kopyala', 'adres', 'altin']);
    if (TELEFON && EKRANSIZ) return ekle('Ekran kendiliğinden kapanabilir', OTO, ...(IOS ? [['iPhone rehberi', 'rehberIos']] : [])); if (gor.tarayiciTamam || EVDE) return;
    if (IOS) ekle('Ana ekranına ekle', 'Uygulama gibi açılır, internet olmadan da sayar.', ['Nasıl yapılır?', 'rehberIos', 'altin'], ['Şimdi değil', 'tarayici']);
    else if (ANDROID) ekle('Android uygulamasını kur', 'Ekran kapalıyken de sayar. Tarayıcı, ekran kapanınca sayamaz.', ['İndirme sayfası', 'indir', 'altin'], ['Şimdi değil', 'tarayici']);
    else ekle('Bilgisayardasın', 'Görüntüye, dualara ve Denemeye buradan bakabilirsin. Saymak için telefon gerekir.', ['Anladım', 'tarayici']);
  }
  async function basla() {
    if (!TELEFON) return true; const ek = EKRANSIZ ? '\n\n' + OTO : '';
    if (gor.ekranSoz && !ek) { setTimeout(() => bildir('Ekranı kilitleme. Cebine koyarken Cep düğmesine bas.', 6000), 900); return true; }
    if (!await soru('Ekran açık kalacak', `Tarayıcı, ekran kapanınca sayamaz. Yan düğmeyle kilitleme, başka uygulamaya geçme.\n\nTelefonu cebine koyarken sayım ekranındaki Cep düğmesine bas. Ekran kararır, dokunmalar kilitlenir, sayım sürer.${ek}`, [['Anladım, başla', 1, 'altin'], ['Vazgeç', 0]])) return false; gor.ekranSoz = true; gorYaz(); return true;
  }

  const uyari = d => d.ekranKapanabilir && d.savt < 7 ? 'Ekran kendiliğinden kapanabilir, ara ara dokun.' : '';

  // ---------- Cep modu: kara ekran, dokunma kilidi ----------
  let sonU = '', sonSavt = -1, losZ = null; const parlat = () => { const k = $('#kilit'); k.classList.remove('los'); clearTimeout(losZ); losZ = setTimeout(() => k.classList.add('los'), 12000); };
  function cepYaz(u, savt) { if (u !== sonU || savt !== sonSavt) { sonU = u; sonSavt = savt; parlat(); } }      // yazıyı app.js yazar; değişince ekran aydınlanır
  function cepAc() { gor.cep = true; gorYaz(); $('#kilit').hidden = false; gorCalis(); sonSavt = -1; kilitYaz(kaynak.durum()); parlat(); }
  function cepKapat() { gor.cep = false; gorYaz(); $('#kilit').hidden = true; clearTimeout(losZ); gorCalis(); if (ekran === 'e-sayim') sayimYenile(); }
  function cepKur() {
    const k = $('#kilit'), ic = k.firstElementChild, parmak = new Set(); $('#btnKilitAc').remove(); $('#btnKilit span').textContent = 'Cep'; $('#btnKilit').setAttribute('aria-label', 'Cep modu: ekranı karart ve kilitle'); $('#btnKilit').onclick = cepAc;
    ic.insertAdjacentHTML('beforeend', '<div id="cepKay"><span>Açmak için sağa kaydır</span><button aria-label="Kilidi açmak için sağa kaydır"><svg><use href="#i-geri"/></svg></button></div><small>Böyle cebine koy, yan düğmeye basma</small>');
    const yol = $('#cepKay'), top = yol.lastElementChild; let x0 = null, no = null, git = 0, en = 1; const ayarla = x => { git = x; top.style.transform = `translateX(${x}px)`; yol.style.setProperty('--git', x / en); }, birak = () => { x0 = null; top.style.transition = ''; ayarla(0); };
    k.addEventListener('pointerdown', e => { parmak.add(e.pointerId); if (parmak.size > 1) birak(); parlat(); }, true); for (const o of ['pointerup', 'pointercancel']) addEventListener(o, e => parmak.delete(e.pointerId), true);
    top.addEventListener('pointerdown', e => { if (parmak.size > 1) return; top.setPointerCapture(no = e.pointerId); en = yol.clientWidth - top.offsetWidth - 8; x0 = e.clientX; top.style.transition = 'none'; });
    top.addEventListener('pointermove', e => { if (x0 !== null && e.pointerId === no) ayarla(sinir(0, en, e.clientX - x0)); }); top.addEventListener('pointerup', () => { const tam = x0 !== null && git > en * 0.85; birak(); if (tam) cepKapat(); }); top.addEventListener('pointercancel', birak); top.addEventListener('keydown', e => { if (e.key === 'Enter') cepKapat(); });
    k.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); k.addEventListener('contextmenu', e => e.preventDefault());
    setInterval(() => { if (!k.hidden) ic.style.transform = `translate(${Math.round(Math.random() * 24 - 12)}px, ${Math.round((Math.random() - 0.5) * (innerHeight > 560 ? 60 : 14))}px)`; }, 60000);      // aynı yer uzun süre yanık kalmasın
    if (gor.cep) setTimeout(() => { if (sayiyor() && ekran === 'e-sayim') cepAc(); else { gor.cep = false; gorYaz(); } });      // cepteyken sayfa yenilendiyse kilit de geri gelir
  }

  // ---------- Telefonu çevirince görüntü dönsün: iPhone izni yalnız dokunma sırasında verir ----------
  function yonIzni() {
    if (gor.bakis !== 'telefon') return; A.yonIste().then(oldu => {
      if (oldu) return void setTimeout(() => { if (gor.bakis === 'telefon' && ekran === 'e-sayim' && canli() && !A.yon()) bildir('Yön okunamadı. Telefonu biraz öne yatır, havada sekiz çizer gibi gezdir.', 7000); }, 3500); if (gor.bakis !== 'telefon') return; gor.bakis = 'kabe'; gorYaz(); bakisKur(); bildir("Hareket izni verilmedi. İzin için uygulamayı kapatıp yeniden aç, Telefon bakışını seç.", 7000);
    });
  }

  // ---------- İnternetsiz açılma ve güncelleme ----------
  function cevrimdisi() {
    const S = navigator.serviceWorker; if (!S || !isSecureContext) return; const bosta = () => !sayiyor() && !grupta() && ekran === 'e-ana' && !soru.kapat && performance.now() - acilis < 12000, gec = w => { if (w && bosta()) w.postMessage('gec'); };      // yeni sürüm yalnız boştayken devreye girer
    let vardi = !!S.controller; S.addEventListener('controllerchange', () => { if (vardi) { if (bosta()) location.reload(); } else if (TELEFON && ekran === 'e-ana') bildir('Artık internetsiz de açılır', 6000); vardi = true; });
    S.register('../../sw.js', { scope: '../../', updateViaCache: 'none' }).then(r => {
      setTimeout(() => gec(r.waiting), 2000);      // sayfa yüklenirken söylenirse tarayıcı geçişi dakikalarca erteleyebiliyor
      r.addEventListener('updatefound', () => { const w = r.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && S.controller) gec(w); }); });
    }).catch(() => { });
  }

  let tekrar = 0;
  function kur() {
    document.body.classList.toggle('evde', EVDE); cepKur(); cevrimdisi(); A.ortakSurdur();
    document.addEventListener('visibilitychange', () => { if (document.hidden) return; window.uyandi(); if (gHal === 'kapali' && gor.kalite !== 'kapali' && !GUVENLI && tekrar++ < 3) gorAc(); });      // iPhone arkadayken görüntüyü kapatabilir
    addEventListener('click', () => { if (ekran === 'e-sayim' ? gor.bakis === 'telefon' && canli() : ekran === 'e-arkadas' && grupta()) A.yonIste(); });
    const git = u => { if (sayiyor()) return bildir('Önce süren sayımı bitir'); location.href = u; }, izin = window.izinSonucu;
    Object.assign(ISLER, { rehberIos: () => git('../../iphone.html'), indir: () => git('../../'), adres: () => { const a = location.origin + location.pathname; navigator.clipboard ? navigator.clipboard.writeText(a).then(() => bildir("Kopyalandı. Safari'yi aç, adres çubuğuna yapıştır.", 5000), () => prompt('Adres', a)) : prompt('Adres', a); } });
    window.izinSonucu = () => { izin(); if (!A.izinVar()) soru('Konum izni kapalı', IOS ? "Uygulamayı kapatıp yeniden aç, sorulunca izin ver. Sorulmazsa: Ayarlar > Gizlilik ve Güvenlik > Konum Servisleri açık olsun, listede Safari'ye izin ver." : 'Adres çubuğundaki site ayarlarından konuma izin ver, sonra sayfayı yenile.', [['Tamam', 0, 'altin']]); };
    // ayarlar sayfasında yalnız burada işe yarayanlar kalsın
    $('#aTitresim').closest('label').hidden = !navigator.vibrate; $('#aEkran').closest('label').hidden = true; const p = $('#btnUygulamaAyar').closest('.kutu'); p.hidden = !TELEFON;
    p.innerHTML = IOS ? `<h3>iPhone'da kullanım</h3><p class="not">Sayım sürerken ekran açık kalmalı. Yan düğmeyle kilitlersen ya da başka uygulamaya geçersen sayım durur, dönünce şavtını sorar. Cebine koyarken Cep modunu kullan.</p><button class="dugme tam" data-is="rehberIos">iPhone rehberi</button>` : '<h3>Android uygulaması</h3><p class="not">Uygulama ekran kapalıyken de sayar. Tarayıcı, ekran kapanınca sayamaz.</p><button class="dugme tam" data-is="indir">İndirme sayfası</button>';
    $('#grupTarayici').textContent = IOS ? `Ekran açıkken paylaşılır, Cep modunda da sürer. Ekranı kilitlersen arkadaşların seni son görüldüğün yerde görür.${EVDE ? '' : " Uygulamayı ana ekranına eklediysen kodu orada yaz; davet bağlantısı Safari'de açılır."}` : 'Tarayıcıda yalnız bu sayfa açıkken paylaşılır. Android uygulaması ekran kapalıyken de paylaşır.';
  }
  return { kur, kart, basla, uyari, cepYaz, yonIzni, acikKalsin: () => sayiyor() || grupta() };
})();
