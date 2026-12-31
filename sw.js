// =============================================================
// Tavaf Sayacı - internetsiz açılma (tarayıcı ve iPhone ana ekranı)
// Dosya listesini araclar/cevrimdisi.js yazar; android/assets değişince onu çalıştır (derle.sh da çalıştırır).
// Her dosya özetiyle denetlenir: yarım ya da eski dosyayla karışık bir sürüm hiçbir zaman açılmaz.
// =============================================================
/* LISTE */
const SURUM = '0e76a28f90', DOSYALAR = {
  'android/assets/3b/dokuma.webp': '91a2db088fc5',
  'android/assets/3b/gok.js': '8f25ce6f4ff9',
  'android/assets/3b/golgeleme.js': '32920cecaa4d',
  'android/assets/3b/goruntu.js': '88e7cc421a85',
  'android/assets/3b/insan.bin': '02ae6141d9d1',
  'android/assets/3b/isik-mataf.bin': '5addc7d5cae2',
  'android/assets/3b/isik-mesa.bin': '826df205ebe0',
  'android/assets/3b/izci.js': 'fa1a12983c1a',
  'android/assets/3b/kalabalik.js': '72aaf9fd5bbd',
  'android/assets/3b/kisve.webp': 'c232674d5041',
  'android/assets/3b/kuslar.js': '59c72b8bacf6',
  'android/assets/3b/mataf.js': '67370725da37',
  'android/assets/3b/mesa.js': 'd9c7d5fa00b9',
  'android/assets/3b/motor.js': '05d080b863cb',
  'android/assets/3b/sahne.js': 'aff4c4c94828',
  'android/assets/3b/sekil.js': 'f9139be6cf61',
  'android/assets/3b/yer.js': '0a2f821f3aeb',
  'android/assets/app.js': '7f4d41af3b86',
  'android/assets/arkadas.js': 'f07d6534b369',
  'android/assets/deneme.js': '16439e8f32eb',
  'android/assets/dua.js': '62615d3150e1',
  'android/assets/harita.js': 'b24b5c6d9f89',
  'android/assets/ikon.png': '8189e289f539',
  'android/assets/index.html': 'f444c2e3bb39',
  'android/assets/ortak.js': '607fd75850cf',
  'android/assets/poster.jpg': '085a4f563dc5',
  'android/assets/rehber.js': 'ba59e672a26e',
  'android/assets/sahte.js': '12d2cea1ad91',
  'android/assets/style.css': '0845f62fd27d',
  'android/assets/tarayici.js': '48ecfac4d211',
  'android/assets/umre.js': 'fdb7cd7c660b',
  'android/assets/vakit.js': '104465c146db',
  'android/assets/yazi/Amiri-Bold.ttf': 'f6d598013a0a',
  'android/assets/yazi/Amiri-Regular.ttf': '72b2702e947f',
  'ikonlar/ikon-180.png': 'a7acbab7f96f',
  'ikonlar/ikon-192.png': 'cabbfba13e44',
  'ikonlar/ikon-kare-512.png': '898617d1250a',
  'iphone.html': '16a4a7e67a4e',
  'manifest.webmanifest': '3255a014ca8a',
};
/* SON */
const AD = 'tavaf-sayaci-' + SURUM, KOK = self.registration.scope, METIN = /\.(js|css|html|json|webmanifest)$/;
async function ozet(cevap, ad) {
  let b = new Uint8Array(await cevap.clone().arrayBuffer()); if (METIN.test(ad)) b = b.filter(x => x !== 13);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 6).map(x => x.toString(16).padStart(2, '0')).join('');
}
self.addEventListener('install', e => e.waitUntil((async () => {
  const yeni = await caches.open(AD);
  await Promise.all(Object.entries(DOSYALAR).map(async ([d, h]) => {
    let r = await caches.match(KOK + d);      // değişmeyen dosya önceki sürümden alınır, yeniden inmez
    if (!r || await ozet(r, d) !== h) { r = await fetch(KOK + d, { cache: 'no-cache' }); if (!r.ok || await ozet(r, d) !== h) throw new Error('Dosya uymuyor: ' + d); }
    await yeni.put(KOK + d, r);
  }));
})()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(a => a.startsWith('tavaf-sayaci-') && a !== AD).map(a => caches.delete(a)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'gec') self.skipWaiting(); });      // sayfa, sayım sürmüyorken söyler
self.addEventListener('fetch', e => {
  const u = e.request.url.split(/[?#]/)[0]; if (e.request.method !== 'GET' || !u.startsWith(KOK) || !(u.slice(KOK.length) in DOSYALAR)) return;      // APK ve sürüm bilgisi hep internetten
  e.respondWith(caches.open(AD).then(c => c.match(u)).then(r => r || fetch(e.request)));
});
