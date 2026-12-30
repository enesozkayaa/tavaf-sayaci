// =============================================================
// Tavaf Sayacı - küçük uydu haritası (kendi çizimimiz; ek kütüphane yok)
// Esri uydu karoları; internet yoksa kum rengi zemin üstüne çizimler yine görünür.
// =============================================================

const KABE = { lat: 21.42251713, lon: 39.82618245 };
const HACER = { lat: 21.4224985, lon: 39.8262546 };
const SAFA = { lat: 21.4217996, lon: 39.8274307 };
const MERVE = { lat: 21.4251754, lon: 39.8271276 };
const KABE_KOSELER = [[21.4225371, 39.8261095], [21.4224468, 39.8261735], [21.4224985, 39.8262546], [21.4225861, 39.8261922]];
const SAVT_RENK = ['#9a8f7a', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#5e35b1', '#d81b60', '#00897b', '#6d4c41'];

class Harita {
  constructor(tuval) {
    this.c = tuval;
    this.g = tuval.getContext('2d');
    this.lat = KABE.lat; this.lon = KABE.lon; this.zoom = 18.6;
    this.karolar = new Map();
    this.cizimler = () => {};
    this.takip = true; // konuma göre ortala
    this.enAz = 14;    // en uzak yakınlık
    this.oy = 0.5;     // haritanın ortası ekranın neresinde (panellerin arasındaki boşluk)
    this._olaylar();
    new ResizeObserver(() => this.boyutla()).observe(tuval);
    this.boyutla();
  }
  boyutla() {
    const o = window.devicePixelRatio || 1;
    const r = this.c.getBoundingClientRect();
    if (!r.width) return;
    this.c.width = Math.round(r.width * o); this.c.height = Math.round(r.height * o);
    this.o = o; this.w = r.width; this.h = r.height;
    this.ciz();
  }
  // Web Mercator: dünya pikseli (zoom'a göre)
  piksel(lat, lon, z = this.zoom) {
    const s = 256 * Math.pow(2, z);
    const x = (lon + 180) / 360 * s;
    const sin = Math.sin(lat * Math.PI / 180);
    const y = (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s;
    return [x, y];
  }
  ekrana(lat, lon) {
    const [x, y] = this.piksel(lat, lon), [cx, cy] = this.piksel(this.lat, this.lon);
    return [x - cx + this.w / 2, y - cy + this.h * this.oy];
  }
  ekrandan(px, py) {
    const [cx, cy] = this.piksel(this.lat, this.lon);
    const s = 256 * Math.pow(2, this.zoom);
    const x = cx + px - this.w / 2, y = cy + py - this.h * this.oy;
    const lon = x / s * 360 - 180;
    const n = Math.PI - 2 * Math.PI * y / s;
    return [180 / Math.PI * Math.atan(Math.sinh(n)), lon];
  }
  ortala(lat, lon, zoom) { this.lat = lat; this.lon = lon; if (zoom) this.zoom = zoom; this.ciz(); }
  karo(z, x, y) {
    const a = `${z}/${y}/${x}`;
    let k = this.karolar.get(a);
    if (!k) {
      k = new Image();
      k.crossOrigin = 'anonymous';
      k.onload = () => this.ciz();
      k.src = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${a}`;
      this.karolar.set(a, k);
      if (this.karolar.size > 300) this.karolar.delete(this.karolar.keys().next().value);
    }
    return k;
  }
  ciz() {
    if (!this.w) return;
    if (this._bekle) return;
    this._bekle = requestAnimationFrame(() => { this._bekle = null; this._ciz(); });
  }
  _ciz() {
    const g = this.g;
    g.setTransform(this.o, 0, 0, this.o, 0, 0);
    g.fillStyle = '#d9cdb2'; g.fillRect(0, 0, this.w, this.h);
    const z = Math.min(19, Math.floor(this.zoom));
    const olcek = Math.pow(2, this.zoom - z);
    const [cx, cy] = this.piksel(this.lat, this.lon, z);
    const sol = cx - this.w / 2 / olcek, ust = cy - this.h * this.oy / olcek;
    const x0 = Math.floor(sol / 256), y0 = Math.floor(ust / 256);
    const x1 = Math.floor((sol + this.w / olcek) / 256), y1 = Math.floor((ust + this.h / olcek) / 256);
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
      const k = this.karo(z, x, y);
      if (k.complete && k.naturalWidth) g.drawImage(k, (x * 256 - sol) * olcek, (y * 256 - ust) * olcek, 256 * olcek + 0.5, 256 * olcek + 0.5);
    }
    this.cizimler(g, this);
  }
  metrePiksel() { return Math.pow(2, this.zoom) * 256 / (40075016 * Math.cos(this.lat * Math.PI / 180)); }

  // Sabit çizimler: Kâbe, Hacerülesved hizası, Safâ ve Merve
  yerleriCiz(g, tur) {
    if (tur !== 'say') {
      // Hacerülesved hizası
      const [hx, hy] = this.ekrana(HACER.lat, HACER.lon), [kx, ky] = this.ekrana(KABE.lat, KABE.lon);
      const dx = hx - kx, dy = hy - ky, u = Math.hypot(dx, dy) || 1;
      const uzun = 140 * this.metrePiksel();
      g.save();
      g.strokeStyle = '#ffd54f'; g.lineWidth = 3; g.setLineDash([8, 6]);
      g.beginPath(); g.moveTo(hx, hy); g.lineTo(hx + dx / u * uzun, hy + dy / u * uzun); g.stroke();
      g.restore();
      g.fillStyle = '#1b1b1b'; g.strokeStyle = '#e8c15a'; g.lineWidth = 2;
      g.beginPath();
      KABE_KOSELER.forEach(([la, lo], i) => { const [x, y] = this.ekrana(la, lo); i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.closePath(); g.fill(); g.stroke();
      const [lx, ly] = [hx + dx / u * Math.min(uzun, 60), hy + dy / u * Math.min(uzun, 60)];
      this.etiket(g, 'Hacerülesved hizası', lx, ly - 10);
    }
    if (tur !== 'tavaf') {
      const r = 0.12 * 377 * this.metrePiksel();
      [[SAFA, 'Safâ'], [MERVE, 'Merve']].forEach(([p, ad]) => {
        const [x, y] = this.ekrana(p.lat, p.lon);
        g.fillStyle = '#ffd54f44'; g.strokeStyle = '#ffd54f'; g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
        this.etiket(g, ad, x, y);
      });
    }
  }
  // grubundan biri: kendi renginde nokta, üstünde adı
  kisiCiz(g, lat, lon, renk, ad, soluk, ben) {
    const [x, y] = this.ekrana(lat, lon), r = ben ? 8 : 10; if (x < -60 || y < -30 || x > this.w + 60 || y > this.h + 30) return; g.save(); g.globalAlpha = soluk ? 0.55 : 1;
    g.fillStyle = ben ? '#fff' : renk; g.strokeStyle = ben ? renk : '#fff'; g.lineWidth = ben ? 5 : 3; g.shadowColor = '#000a'; g.shadowBlur = 5; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); g.shadowBlur = 0;
    if (!ben) { g.font = 'bold 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 2; g.strokeStyle = '#0007'; g.strokeText([...ad][0].toLocaleUpperCase('tr'), x, y + 0.5); g.fillStyle = '#fff'; g.fillText([...ad][0].toLocaleUpperCase('tr'), x, y + 0.5); g.textBaseline = 'alphabetic'; } this.etiket(g, ad, x, y - r - 7); g.restore();
  }
  // hepsi sığacak biçimde ortala
  sigdir(P) {
    const X = P.map(p => this.piksel(p.lat, p.lon, 0)), a = [0, 1].map(i => Math.min(...X.map(p => p[i]))), b = [0, 1].map(i => Math.max(...X.map(p => p[i]))), z = Math.log2(Math.min((this.w - 110) / Math.max(1e-9, b[0] - a[0]), (this.h - 110) / Math.max(1e-9, b[1] - a[1])));
    const y = (0.5 - (a[1] + b[1]) / 512) * 2 * Math.PI; this.takip = false; this.ortala(Math.atan(Math.sinh(y)) * 180 / Math.PI, (a[0] + b[0]) / 512 * 360 - 180, Math.max(3, Math.min(19, z)));
  }
  etiket(g, yazi, x, y) {
    g.font = 'bold 13px system-ui, sans-serif'; g.textAlign = 'center';
    g.lineWidth = 4; g.strokeStyle = '#000a'; g.strokeText(yazi, x, y);
    g.fillStyle = '#fff'; g.fillText(yazi, x, y); g.textAlign = 'left';
  }
  // İz: [[t, lat, lon, hassasiyet, savt, sayildi], ...]; bitis: bu zamana kadar çiz
  izCiz(g, noktalar, bitis = Infinity) {
    let onceki = null;
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const n of noktalar) {
      if (n[0] > bitis) break;
      const [x, y] = this.ekrana(n[1], n[2]);
      if (onceki) {
        g.strokeStyle = n[5] ? SAVT_RENK[Math.min(n[4] + 1, SAVT_RENK.length - 1)] : '#9e9e9e88';
        g.lineWidth = 4;
        g.beginPath(); g.moveTo(onceki[0], onceki[1]); g.lineTo(x, y); g.stroke();
      }
      onceki = [x, y];
    }
    if (onceki) {
      g.fillStyle = '#fff'; g.strokeStyle = '#1565c0'; g.lineWidth = 4;
      g.beginPath(); g.arc(onceki[0], onceki[1], 7, 0, 7); g.fill(); g.stroke();
    }
  }

  _olaylar() {
    const dokunus = new Map();
    let onceki = null;
    this.c.addEventListener('pointerdown', e => { this.c.setPointerCapture(e.pointerId); dokunus.set(e.pointerId, [e.offsetX, e.offsetY]); onceki = null; this.takip = false; this.c.dispatchEvent(new Event('elle')); });
    this.c.addEventListener('pointermove', e => {
      if (!dokunus.has(e.pointerId)) return;
      const eski = dokunus.get(e.pointerId);
      dokunus.set(e.pointerId, [e.offsetX, e.offsetY]);
      if (dokunus.size === 1) {
        const [la, lo] = this.ekrandan(this.w / 2 - (e.offsetX - eski[0]), this.h * this.oy - (e.offsetY - eski[1]));
        this.lat = la; this.lon = lo; this.ciz();
      } else if (dokunus.size === 2) {
        const [a, b] = [...dokunus.values()];
        const m = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (onceki) this.zoom = Math.max(this.enAz, Math.min(21, this.zoom + Math.log2(m / onceki)));
        onceki = m; this.ciz();
      }
    });
    const birak = e => { dokunus.delete(e.pointerId); onceki = null; };
    this.c.addEventListener('pointerup', birak);
    this.c.addEventListener('pointercancel', birak);
    this.c.addEventListener('wheel', e => { e.preventDefault(); this.zoom = Math.max(this.enAz, Math.min(21, this.zoom - e.deltaY / 300)); this.ciz(); }, { passive: false });
  }
}
