'use strict';
// =============================================================
// GÖRÜNTÜ - canlı kamera: yürüyüşü (Izci) insan gözünden gösterir. Sayıma karışmaz; açılmazsa uygulama haritayla çalışır.
// =============================================================
class Goruntu {
  static DOSYA = ['motor', 'gok', 'golgeleme', 'mesa', 'kalabalik', 'kuslar', 'sahne'];
  static SIRA = ['dusuk', 'orta', 'yuksek', 'ultra'];
  static KOR = 355.2;                       // koridorun gerçek yönü (Safâ'dan Merve'ye, kuzeyden derece)
  static ekranKarti() {
    try { const g = document.createElement('canvas').getContext('webgl2', { failIfMajorPerformanceCaveat: !/[?&]3b=1/.test(location.search) }); if (!g) return null; const u = g.getExtension('WEBGL_debug_renderer_info'), ad = String(g.getParameter(u ? u.UNMASKED_RENDERER_WEBGL : g.RENDERER)), k = g.getExtension('WEBGL_lose_context'); if (k) k.loseContext(); return ad; } catch (e) { return null; }
  }
  // telefonun gücüne göre başlangıç kalitesi (sonra akıcılığa göre kendiliğinden iner)
  static tahmin(ad, bellek) {
    const tel = /Android|iPhone|iPad/i.test(navigator.userAgent), n = +(/(\d{2,4})/.exec(ad) || [0, 0])[1]; let k = tel ? 'orta' : 'yuksek';
    if (/Adreno/i.test(ad)) k = n >= 730 ? 'yuksek' : n >= 618 ? 'orta' : 'dusuk'; else if (/Mali-G/i.test(ad)) k = n >= 710 ? 'yuksek' : n >= 600 || (n >= 76 && n < 100) || n === 68 ? 'orta' : 'dusuk'; else if (/Mali|PowerVR|Vivante/i.test(ad)) k = 'dusuk'; else if (/Xclipse|Apple/i.test(ad)) k = 'yuksek';
    return bellek && bellek < 3300 ? 'dusuk' : bellek && bellek < 5200 && k === 'yuksek' ? 'orta' : k;
  }

  constructor(tuval, perde) {
    this.tuval = tuval; this.perde = perde; this.S = null; this.izci = null; this.calisiyor = false; this.gercek = false; this.tanitim = true; this.er = true; this.bakis = 'kabe'; this.sap = [0, 0]; this.sapT = 0; this.yakinlik = 1; this.alan = [0, 0, 0, 0]; this.sensor = null; this.faz = 0; this.kosu = 0; this.adimFaz = 0; this.yon = null; this.egim = 6; this.fps = 0; this.dongu = t => this.kareYap(t); this.parmak();
    tuval.addEventListener('webglcontextlost', e => { e.preventDefault(); this.durdur(); this.S = null; if (this.koptu) this.koptu(); });
  }
  async ac({ taban = '3b/', kalite = 'orta', kisi, ilerle = () => { } }) {
    for (const d of Goruntu.DOSYA) if (!document.querySelector(`script[data-b="${d}"]`)) await new Promise((t, h) => { const s = document.createElement('script'); s.src = taban + d + '.js'; s.dataset.b = d; s.onload = t; s.onerror = () => h(new Error(d)); document.head.appendChild(s); });
    const S = new Sahne(this.tuval, { taban, kalite, kisi }); await S.yukle(ilerle); this.S = S; this.kapanis = 0; return this;
  }
  get kalite() { return this.S ? this.S.kalite : null; }
  kaliteVer(k) { if (this.S && this.S.kalite !== k) this.S.kaliteAyarla(k); this.yavas = 0; this.isin = 0; }
  kisiVer(n) { if (!this.S) return; this.S.sec.kisi = n; this.S.kalabalik.sayi(n ?? this.S.Q.kisi); }
  saatVer(t) { if (!this.S) return; this.S.sabitSaat = t; this.S.gokYenile(true); }

  // ---------- Neyi gösteriyoruz ----------
  // tanıtım: ana sayfada kendi kendine dolaşan kamera; sayım: izcinin yürüyüşü
  tanit(hemen) { return this.gec(null, 'mataf', hemen); }
  basla(izci, hemen) { return this.gec(izci, izci.tur === 'say' ? 'mesa' : 'mataf', hemen); }
  async gec(izci, yer, hemen) {      // hemen: ilk açılışta kararmadan
    this.sonra = izci; const is = () => { if (this.sonra !== izci) return; this.tanitim = !izci; if (izci) { this.izci = izci; if (izci.gecerli) izci.konumla(); } else { const z = this.gez = new Izci('tavaf'); z.f = 215; z.r = 20; } this.sap = [0, 0]; this.yon = null; this.S.yerSec(yer); };
    if (hemen) is(); else await this.karart(is);
  }
  async karart(is) {
    if (this.karariyor) { const o = this.sirada; this.sirada = () => { if (o) o(); is(); }; return; } this.karariyor = true; this.perde.classList.add('acik'); await new Promise(r => setTimeout(r, 280));
    do { const s = this.sirada; this.sirada = null; if (is) is(); is = s; } while (is); await new Promise(r => setTimeout(r, 120)); this.perde.classList.remove('acik'); this.karariyor = false;
  }

  // ---------- Döngü ----------
  baslat() { if (this.calisiyor || !this.S) return; this.calisiyor = true; this.son = performance.now(); this.isin = 0; this.raf = requestAnimationFrame(this.dongu); }
  durdur() { this.calisiyor = false; cancelAnimationFrame(this.raf); }
  // gerçek ibadette saniyede 30 kare yeter (pil ve ısı); denemede kalitenin üst sınırı
  get hedef() { return this.gercek ? 30 : this.S.Q.kare; }
  kareYap(t) {
    if (!this.calisiyor) return; this.raf = requestAnimationFrame(this.dongu); const ham = t - this.son, h = 1000 / this.hedef; if (ham < h - 4) return; this.son = t; const dt = Math.min(0.1, ham / 1000);
    this.S.boyutla(); this.kamera(dt); this.S.kare(dt); this.akicilik(ham, h); if (this.herKare) this.herKare(dt);
  }
  // akmıyorsa önce çözünürlük, sonra kalite iner
  akicilik(ham, h) {
    this.isin += ham; if (ham < 400) this.ort = this.ort ? this.ort + (ham - this.ort) * 0.05 : ham; this.fps = 1000 / this.ort; if (this.isin < 2500 || this.sabitKalite) return; const S = this.S; this.yavas = this.ort > h * 1.3 ? this.yavas + ham : Math.max(0, (this.yavas || 0) - ham); if (this.yavas < 2200) return; this.yavas = 0; this.isin = 800; this.ort = h;
    if (S.olcekK > 0.72) { S.olcekK *= 0.86; S.boyutla(true); } else { const i = Goruntu.SIRA.indexOf(S.kalite); if (i > 0) { S.kaliteAyarla(Goruntu.SIRA[i - 1]); if (this.kaliteDustu) this.kaliteDustu(S.kalite); } else if ((S.sec.kisi ?? 70) > 24) this.kisiVer(24); }
  }

  // ---------- Göz ----------
  kamera(dt) {
    const S = this.S, k = S.kam, mesa = S.yer === 'mesa', dar = S.w < S.h; let z = this.tanitim ? this.gez : this.izci; if (!z) return;
    if (this.tanitim) { z.v = 0.7; z.r = 28 + 3 * Math.sin(S.zaman / 47); z.f += z.v * dt / z.kol(); z.yer = z.yerBul(); }
    else { const y = z.adim(dt); if (z.atla && !this.karariyor) this.karart(() => { z.konumla(); this.yon = null; }); z.yer = y; }
    const p = z.yer, v = p.v, r = Math.hypot(p.x, p.z), yol = mesa ? p.yon : p.yon, zon = mesa && p.s > Mesa.YESIL[0] - 1 && p.s < Mesa.YESIL[1] + 1; this.zon = zon; const m = Math.min(3, z.m || 1);
    this.kosu += ((zon && this.er && v > 0.4 ? 1 : 0) - this.kosu) * Math.min(1, dt * 2.5); const K = this.kosu, hv = Math.min(1, v / 1.1);
    // adım: ayak yere bastıkça göz hafifçe iner kalkar; koşarken belirginleşir
    const adimBoyu = 0.68 + 0.34 * K; this.adimFaz += v * m * dt / adimBoyu * Math.PI; const a = this.adimFaz, zipla = Math.abs(Math.sin(a)) * (0.030 + 0.050 * K) * hv, yana = Math.cos(a) * (0.016 + 0.014 * K) * hv, sag = (yol + 90) * Math.PI / 180;
    k.x = p.x + Math.sin(sag) * yana; k.z = p.z - Math.cos(sag) * yana; k.y = (p.kat ? 19.93 : 1.63) + zipla - 0.02 * K; k.yat = Math.cos(a) * (0.12 + 0.35 * K) * hv;
    // bakış
    let bak = 0, eg = 0, hizli = 1.7;
    if (mesa) {
      eg = 1.5; const uc = p.s < 14 || p.s > Mesa.BOY - 14, w = uc && this.bakis !== 'yol' ? 1 - Math.min(1, v / 0.55) : 0; this.dur = (this.dur || 0) + (w - (this.dur || 0)) * Math.min(1, dt * 0.8); const kb = p.s < 100 ? -53.7 : -156.8; bak = -(((kb - yol) % 360 + 540) % 360 - 180) * this.dur; eg += 3.5 * this.dur;      // tepede durunca Kâbe yönüne döner
    } else {
      const f = ((z.f % 360) + 540) % 360 - 180, yumus = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; bak = this.tanitim ? (dar ? 84 : 66) : this.bakis === 'yol' ? 14 : p.kat ? (dar ? 74 : 58) : dar ? 70 : 52; eg = p.kat ? -7 : Math.max(3.5, Math.min(13, Math.atan2(3.55, Math.max(9, r - 6)) * 51));
      if (this.bakis !== 'yol' && !p.kat && !this.tanitim) { const w = yumus(-24, -8, f) * (1 - yumus(3, 13, f)) * 0.75, h = Math.atan2(7.48 - p.x, -(2.06 - p.z)) * 180 / Math.PI, g = ((yol - h) % 360 + 540) % 360 - 180; bak += (g - bak) * w; eg += (3 - eg) * w * 0.6; }      // hizada Hacerülesved'e döner
    }
    let Y = yol - bak, E = eg; this.temel = Y; const q = this.bakis === 'telefon' && this.sensor ? this.sensor() : null; if (q) { Y = q[0] - (mesa ? Goruntu.KOR : 0); E = Math.max(-55, Math.min(60, q[1])); hizli = 9; }
    if (this.sapT > 0) this.sapT -= dt; else { const g = Math.min(1, dt * 1.1); this.sap[0] -= this.sap[0] * g; this.sap[1] -= this.sap[1] * g; } Y += this.sap[0]; E += this.sap[1]; if (this.yon == null) { this.yon = Y; this.egim = E; } const g = this.sapT > 0 && !this.birakti ? 14 : hizli * Math.max(1, (z.m || 1) * 0.8); this.yon += (((Y - this.yon) % 360 + 540) % 360 - 180) * (1 - Math.exp(-dt * g)); this.egim += (E - this.egim) * (1 - Math.exp(-dt * g));
    k.yon = this.yon; k.egim = Math.max(-70, Math.min(75, this.egim)) + Math.sin(a * 2) * 0.25 * K * hv; k.fov = ((dar ? 70 : 54) + 5 * K) / this.yakinlik; k.ferah = this.tanitim ? 6 : 2.7; this.dostAdim(dt * m, mesa);
    // panellerin kapattığı yeri hesaba kat: görüntünün ortası boş alana gelsin
    const kay = Math.max(-0.5, Math.min(0.5, (this.alan[1] - this.alan[0]))); this.kayS = this.kayS == null ? kay : this.kayS + (kay - this.kayS) * Math.min(1, dt * 5); k.kay = this.kayS; const kx = this.alan[3] - this.alan[2]; this.kayX = this.kayX == null ? kx : this.kayX + (kx - this.kayX) * Math.min(1, dt * 5); k.jx = this.kayX;
    // kendi bedenin ve gölgen
    const Ka = S.kalabalik, ka = this.er ? 0 : 2; if (Ka) { const T = Ka.tip[ka], kl = v < 0.08 ? 'd' : K > 0.5 && T.klip.k ? 'k' : 'y', yw = Math.PI - yol * Math.PI / 180, C = T.klip[kl] || T.klip.y; this.faz = (this.faz + v * m * dt / ((C.L || 1.3) * 0.97) * C.kare) % C.kare; Ka.ben = p.kat ? null : { tip: ka, bas: this.er ? 1 : 4, tohum: 0.4, boy: this.er ? 0.97 : 0.92, x: p.x - Math.sin(yw) * 0.13, z: p.z - Math.cos(yw) * 0.13, yaw: yw, klip: T.klip[kl] ? kl : 'y', faz: kl === 'd' ? 0 : this.faz, don: 0, kol: 0 }; Ka.acik = (z.m || 1) < 5; }
    S.islak = 0.32 * S.h0.gece;
  }
  // ---------- Arkadaşlar: L = [{ id, lat, lon, no (renk sırası), kadin, eski }] ----------
  dostVer(L) {
    const K = this.dostM || (this.dostM = new Map()), v = new Set(); for (const u of L) { if (!(Math.abs(u.lat) <= 90)) continue; v.add(u.id); let d = K.get(u.id); if (!d) K.set(u.id, d = { id: u.id, v: 0, yaw: 0, faz: 0 }); d.lat = u.lat; d.lon = u.lon; d.no = u.no; d.kadin = u.kadin; d.eski = u.eski; } for (const id of [...K.keys()]) if (!v.has(id)) K.delete(id);
  }
  // konumdan sahnedeki yere: matafta x doğu, z güney; koridorda -z Safâ'dan Merve'ye
  sahneYeri(lat, lon, mesa) { const C = Math.cos(21.42251713 * Math.PI / 180) * 111320; if (!mesa) return [(lon - 39.82618245) * C, -(lat - 21.42251713) * 110574]; const a = (lon - 39.8274307) * C, b = (lat - 21.4217996) * 110574, M = Izci.M; return [a * M[1] - b * M[0], -(a * M[0] + b * M[1])]; }
  dostAdim(dt, mesa) {
    const K = this.dostM, Ka = this.S.kalabalik; if (!K || !K.size || this.tanitim) { if (Ka) Ka.dost = null; return; } const L = []; dt = Math.min(dt, 0.6);
    for (const d of K.values()) {
      let [hx, hz] = this.sahneYeri(d.lat, d.lon, mesa), ic; if (mesa) { ic = Math.abs(hx) < 32 && hz < 14 && hz > -Izci.L - 14; if (ic) hx = Math.max(-13, Math.min(13, hx)); } else { const e = Yer.engel(hx, hz); if (e.d < 1.2) { hx = e.x + e.nx * 1.2; hz = e.z + e.nz * 1.2; } ic = Yer.damdan(hx, hz) < -1; }
      if (d.mesa !== mesa || Math.hypot(hx - d.x, hz - d.z) > 45) { d.mesa = mesa; d.x = hx; d.z = hz; d.v = 0; } const f = 1 - Math.exp(-dt * 0.55), vx = (hx - d.x) * f, vz = (hz - d.z) * f, u = Math.hypot(vx, vz), en = 3 * dt, o = u > en ? en / u : 1; d.x += vx * o; d.z += vz * o;
      if (!mesa) { const e = Yer.engel(d.x, d.z); if (e.d < 0.8) { d.x = e.x + e.nx * 0.8; d.z = e.z + e.nz * 0.8; } } const v = dt > 0 ? u * o / dt : 0; d.v += (v - d.v) * Math.min(1, dt * 2); if (d.v > 0.25) { const y = Math.atan2(vx, vz), s = Math.atan2(Math.sin(y - d.yaw), Math.cos(y - d.yaw)); d.yaw += s * Math.min(1, dt * 3); }
      if (Ka && ic) { const tip = d.kadin ? 2 : 0, T = Ka.tip[tip], kl = d.v < 0.25 && T.klip.d ? 'd' : 'y', C = T.klip[kl]; d.faz = kl === 'd' ? 0 : (d.faz + d.v * dt / (C.L || 1.3) * C.kare) % C.kare; L.push({ x: d.x, z: d.z, yaw: d.yaw, boy: d.kadin ? -0.93 : -0.99, tip, bas: d.kadin ? 4 : 1, tohum: (d.no % 16 + 0.5) / 16, klip: kl, faz: d.faz, don: 0, kol: 0 }); }
    }
    if (Ka) Ka.dost = L;
  }
  // arkadaşların ekrandaki yeri: x, y (0-1; önünde ve görünürse), yan (görünmüyorsa -1 sol, 1 sağ), aci (bakış yönüne göre derece)
  dostEkran() {
    const S = this.S, K = this.dostM, o = []; if (!K || this.tanitim || !S || !S.VP) return o; const k = S.kam, V = S.VP;
    for (const d of K.values()) { if (d.x == null) continue; const dx = d.x - k.x, dz = d.z - k.z, y = (d.kadin ? 1.66 : 1.78), w = V[3] * d.x + V[7] * y + V[11] * d.z + V[15], X = (V[0] * d.x + V[4] * y + V[8] * d.z + V[12]) / w, Y = (V[1] * d.x + V[5] * y + V[9] * d.z + V[13]) / w, aci = ((Math.atan2(dx, -dz) * 180 / Math.PI - k.yon) % 360 + 540) % 360 - 180; o.push({ id: d.id, x: X * 0.5 + 0.5, y: 0.5 - Y * 0.5, on: w > 0.3, aci, u: Math.hypot(dx, dz) }); }
    return o;
  }
  // bir süre bu arkadaşa bak
  dostaDon(id) { const d = this.dostM && this.dostM.get(id), k = this.S && this.S.kam; if (!d || d.x == null || !k) return false; this.sap[0] = ((Math.atan2(d.x - k.x, -(d.z - k.z)) * 180 / Math.PI - this.temel) % 360 + 540) % 360 - 180; this.sap[1] = 0; this.sapT = 7; this.birakti = true; return true; }

  // parmakla etrafa bakma, iki parmakla yakınlaştırma; bırakınca bakış yerine döner
  parmak() {
    const t = this.tuval, P = new Map(); let ara = 0; const birak = e => { P.delete(e.pointerId); ara = 0; if (!P.size) this.birakti = true; };
    t.addEventListener('pointerdown', e => { try { t.setPointerCapture(e.pointerId); } catch (h) { /* yok say */ } P.set(e.pointerId, [e.clientX, e.clientY]); this.birakti = false; this.sapT = 8; ara = 0; });
    t.addEventListener('pointermove', e => {
      const o = P.get(e.pointerId); if (!o) return; const d = [e.clientX - o[0], e.clientY - o[1]]; P.set(e.pointerId, [e.clientX, e.clientY]); this.sapT = 8;
      if (P.size === 2) { const [a, b] = [...P.values()], m = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ara) this.yakinlik = Math.max(1, Math.min(3, this.yakinlik * m / ara)); ara = m; return; }
      const o2 = (this.S ? this.S.kam.fov || 70 : 70) / Math.max(300, t.clientHeight) * 1.15; this.sap[0] -= d[0] * o2; this.sap[1] = Math.max(-60, Math.min(65, this.sap[1] + d[1] * o2)); this.sap[0] = ((this.sap[0] % 360) + 540) % 360 - 180;
    });
    t.addEventListener('pointerup', birak); t.addEventListener('pointercancel', birak); t.addEventListener('dblclick', () => { this.yakinlik = this.yakinlik > 1.1 ? 1 : 1.8; }); t.addEventListener('wheel', e => { e.preventDefault(); this.yakinlik = Math.max(1, Math.min(3, this.yakinlik * Math.exp(-e.deltaY / 700))); }, { passive: false });
  }
}
