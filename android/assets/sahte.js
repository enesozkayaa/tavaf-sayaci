// =============================================================
// Tarayıcıda (iPhone, bilgisayar) "Android" köprüsünün yerine geçer: konumu alır, sayar, saklar, haber verir.
// Telefonda (APK içinde) gerçek köprü olduğundan bu dosya hiçbir şey yapmaz.
// Sayma mantığı Sayac.java ve Gecis.java'nın aynısıdır (test/sahte-test.js ikisini karşılaştırır).
// =============================================================
const SahteSayac = (() => {
  const TAVAF = 1, SAY = 2, RAD = 180 / Math.PI, K = { lat: 21.42251713, lon: 39.82618245 }, H = { lat: 21.4224985, lon: 39.8262546 }, SF = { lat: 21.4217996, lon: 39.8274307 }, MR = { lat: 21.4251754, lon: 39.8271276 };
  const yerel = (la0, lo0, la, lo) => [(lo - lo0) * 111320 * Math.cos(la0 * Math.PI / 180), (la - la0) * 110574];
  const norm360 = a => { a %= 360; return a < 0 ? a + 360 : a; };
  const norm180 = a => { a = norm360(a); return a > 180 ? a - 360 : a; };
  const kabeye = (la, lo) => { const p = yerel(K.lat, K.lon, la, lo); return Math.sqrt(p[0] * p[0] + p[1] * p[1]); };
  const hatta = (la, lo) => { const m = yerel(SF.lat, SF.lon, MR.lat, MR.lon), p = yerel(SF.lat, SF.lon, la, lo), u = m[0] * m[0] + m[1] * m[1]; return [(p[0] * m[0] + p[1] * m[1]) / u, Math.abs(p[0] * m[1] - p[1] * m[0]) / Math.sqrt(u), Math.sqrt(u)]; };      // yolun neresinde, kaç metre yanda, boyu
  const HACER_YON = (() => { const p = yerel(K.lat, K.lon, H.lat, H.lon); return norm360(Math.atan2(p[0], p[1]) * RAD); })(), PENCERE = 5;

  class Sayac {
    constructor(tur, baslangic) {
      Object.assign(this, { tur, baslangic, savt: 0, basladi: false, ilerleme: 0, sonHassasiyet: -1, sonUzaklik: -1, uyari: null, elleDuzeltme: 0, noktalar: [], guven: 1, son: [], sonUc: 0 });
      Object.assign(this, { var: false, fx: 0, fv: 0, fa: 0, fb: 0, fc: 0, fr: 0, fh: 0, kayma: 0, hizala: 0, ft: 0, turBasi: 0, enKisaTur: 0, tersSus: 0, enIleri: -1e9, varan: 0, enYakin: 0, isaret: 0, durma: 0, sonT: [0, 0, 0, 0, 0], sonTSayi: 0 });
      Object.assign(this, { supheliSn: 0, supheliCok: 0, sonKonum: 0, sonLat: 0, sonLon: 0, bekleyen: 0, donus: 0, kesit: [0, 0, 0] });      // kesinti
    }
    ekle(zaman, lat, lon, h) {
      this.sonHassasiyet = h;
      const once = this.savt, sayildi = h <= 40;
      if (sayildi) { this.kesintiBak(zaman, lat, lon); this.tur === TAVAF ? this.tavaf(zaman, lat, lon, h) : this.say(zaman, lat, lon, h); }
      else { this.uyari = `GPS zayıf (±${Math.round(h)} m), bu ölçüm sayılmadı`; if (this.varan !== 0 && this.varan !== this.sonUc && zaman - this.durma >= 40000) this.vardi(); }
      this.noktalar.push([zaman, lat, lon, Math.round(h), this.savt, sayildi ? 1 : 0]);
      return this.savt > once ? this.savt : 0;
    }
    tavaf(zaman, lat, lon, h) {
      const p = yerel(K.lat, K.lon, lat, lon); this.son.push(p); if (this.son.length > PENCERE) this.son.shift();
      this.sonUzaklik = Math.hypot(this.son.reduce((a, q) => a + q[0], 0) / this.son.length, this.son.reduce((a, q) => a + q[1], 0) / this.son.length);
      if (this.sonUzaklik > 600) { this.uyari = `Kâbe'den çok uzaktasın (${Math.round(this.sonUzaklik)} m)`; return; }
      this.uyari = null; const r = Math.sqrt(p[0] * p[0] + p[1] * p[1]); if (r < 1) return;
      const faz = norm360(HACER_YON - Math.atan2(p[0], p[1]) * RAD), s = Math.max(4, h * 0.7);
      if (!this.var) {
        this.var = true; this.ft = zaman; this.fr = r; this.fh = h; this.fv = 0; this.fx = faz > 180 ? faz - 360 : faz;
        this.fa = (s * RAD / Math.max(6, r)) ** 2; this.fb = 0; this.fc = (1.2 * RAD / Math.max(9, r)) ** 2;
        if (this.hizala > 0) { this.kayma = this.fx - this.savt * 360 - (this.hizala === 2 ? faz : 0); this.hizala = 0; }
        else if (!this.basladi && this.fx >= 0 && this.fx < 40) { this.basladi = true; this.turBasi = zaman; }
        return this.ilerlet();
      }
      const ara = (zaman - this.ft) / 1000, dt = Math.max(0.05, Math.min(30, ara)); this.ft = Math.max(this.ft, zaman);
      this.fr += (r - this.fr) * Math.min(1, dt / 25); this.fh += (h - this.fh) * Math.min(1, dt / 15);
      const R = Math.max(9, this.fr), m = RAD / R, zor = Math.max(0, Math.min(1, (this.fh / R - 0.2) / 0.35)); this.guven = 1 - zor;
      // ileri taşı; uzun kesintide yürümeyi sürdürdüğü varsayılır: durmuş da olsa 300 dereceye kadar ilerlemiş de olsa doğru tura oturur
      // 7 şavt bittiyse hiçbir şey varsayılmaz: Safâ'ya geçerken 8. şavt sayılmasın
      this.fx += this.savt >= 7 && ara > 4 ? 0 : ara > 24 ? Math.min(125, Math.max(this.fv, 0.9 * m) * ara / 2) : this.fv * Math.min(12, dt);
      const q = ((0.35 - 0.25 * zor) * m) ** 2, t2 = dt * dt, a = this.fa + 2 * this.fb * dt + this.fc * t2 + q * t2 * t2 / 4, b = this.fb + this.fc * dt + q * t2 * dt / 2, c = this.fc + q * t2;
      const o = s * (1.3 + 2.7 * zor) * RAD / Math.max(3, Math.min(r, R * 1.3)), S = a + o * o, g = a / S, hk = b / S, fark = norm180(faz - this.fx);
      this.fx += g * fark; this.fv += hk * fark; this.fa = (1 - g) * a; this.fb = (1 - g) * b; this.fc = c - hk * b; this.fv = Math.max(-(1.5 - zor) * m, Math.min(2.6 * m, this.fv));
      if (!this.basladi) {
        if (this.fx >= 0 && this.fx < 60) { this.basladi = true; this.turBasi = zaman; } else if (this.fx >= 180) this.fx -= 360; else if (this.fx < -180) this.fx += 360;
        return this.ilerlet();
      }
      // Ters yön: GPS'in oynaması ya da kesintiden dönüşteki sapma değil, gerçekten geriye yürünmüş yol aranır
      if (ara > 24) this.tersSus = zaman + 30000; this.enIleri = zaman < this.tersSus ? this.fx : Math.max(this.enIleri, this.fx);
      if (this.savt < 7 && (this.enIleri - this.fx) / m > 20 + 1.5 * this.fh && this.fv / m < -0.2 && zor < 0.5) this.uyari = 'Ters yöne gidiyor gibisin (Kâbe solunda kalmalı)';
      if (ara > 10) this.turBasi = 0;      // ölçüm kesildi: turun ne zaman başladığı bilinmiyor, süresine bakılmaz
      if (Math.floor((this.fx - this.kayma - 2 * m) / 360) > this.savt) {
        const sure = this.turBasi > 0 ? (zaman - this.turBasi) / 1000 : 1e9, yol = 2 * Math.PI * this.fr;
        if (sure < 2 * Math.PI * Math.max(8, this.fr * 0.7) / 2.2 || (this.enKisaTur > 0 && sure < 0.5 * this.enKisaTur && yol / sure > 1.3 && this.fr < 3 * this.fh)) this.kayma += 360;
        else { if (this.turBasi > 0) this.enKisaTur = this.enKisaTur > 0 ? Math.min(this.enKisaTur, sure) : sure; this.turBasi = ara > 10 ? 0 : zaman; this.savt++; }
      }
      this.ilerlet();
    }
    ilerlet() { if (this.tur === TAVAF) this.ilerleme = this.basladi && this.var ? Math.max(0, Math.min(1, (this.fx - this.kayma) / 360 - this.savt)) : 0; }
    vardi() { this.sonUc = this.varan; this.varan = 0; this.savt++; }
    say(zaman, lat, lon, h) {
      const [t, yan, boy] = hatta(lat, lon); this.sonUzaklik = yan; if (yan > 90 || t < -0.4 || t > 1.4) { this.uyari = "Mes'â'dan uzaktasın"; return; }
      this.uyari = null; const uc = t <= 0.12 ? -1 : t >= 0.88 ? 1 : 0;
      if (!this.basladi) { if (uc === -1) { this.basladi = true; this.sonUc = -1; } else if (uc === 1) this.uyari = "Sa'y Safâ'dan başlar. Safâ'ya gidince sayım başlayacak."; }
      else {
        this.sonT[this.sonTSayi++ % PENCERE] = t; if (uc !== 0 && uc !== this.sonUc && this.varan !== uc) { this.varan = uc; this.enYakin = this.isaret = 1e9; this.durma = zaman; }
        if (this.varan !== 0 && this.varan !== this.sonUc) {
          const n = Math.min(this.sonTSayi, PENCERE); let o = 0; for (let i = 0; i < n; i++) o += this.sonT[i]; o /= n; const kalan = (this.varan === 1 ? 1 - o : o) * boy;
          this.enYakin = Math.min(this.enYakin, kalan); if (kalan < this.isaret - 3) { this.isaret = kalan; this.durma = zaman; }
          if (kalan <= 10 + 0.8 * h || kalan - this.enYakin >= Math.max(10, 0.7 * h) || zaman - this.durma >= 25000) this.vardi();
        }
      }
      if (this.basladi) this.ilerleme = Math.max(0, Math.min(1, this.sonUc === -1 ? t : 1 - t));
    }
    // ---------- Kesinti: konum gelmediyse ve arada şavt atlanmış olabilecekse sayı "şüpheli" olur, kaçıncı şavtta olduğu sorulur ----------
    get supheli() { return this.supheliCok > 0; }
    supheliSil() { this.supheliSn = this.supheliCok = 0; }
    get bakiliyor() { return this.bekleyen > 0; }      // konum yeni döndü, hâlâ bakılıyor
    kesintiBak(zaman, lat, lon) {
      const g = (zaman - (this.sonKonum || this.baslangic)) / 1000; this.sonKonum = Math.max(this.sonKonum, zaman); this.sonLat = lat; this.sonLon = lon;
      if (this.donus > 0 && zaman - this.donus > 10000) this.bekleyen = this.donus = 0;
      if (g > 10) { if (!this.bekleyen) this.kesit = this.kesitAl(); this.bekleyen += g; } if (!this.bekleyen) return;
      if (!this.basladi && kabeye(lat, lon) > 500) { this.bekleyen = 0; return; }      // uzakta ve sayım başlamamış: arada başlamış olamaz
      // Konum dönünce ilk ölçümler çok sapabilir: sayım alanındaki ilk 10 saniyenin ölçümlerinden biri bile şüpheliyse sorulur
      if (!this.alanda(lat, lon)) return; this.donus = this.donus || zaman; const n = this.atlanan(this.bekleyen, lat, lon, this.kesit);
      if (n > 0) { this.supheliSn += Math.round(this.bekleyen); this.supheliCok += n; this.bekleyen = this.donus = 0; }
    }
    // başlamış mı; tavafta hizaya olan açı, sa'yde gidilen tepeye kalan yol (varışı henüz sayılmadıysa sıradaki tepeye); tavafta yarıçap
    kesitAl() { return [this.basladi ? 1 : 0, this.tur === TAVAF ? (this.var ? Math.abs(this.fx) : 0) : !this.basladi ? 0 : this.varan !== 0 && this.varan !== this.sonUc ? this.ilerleme : 1 - this.ilerleme, this.fr]; }
    alanda(lat, lon) { if (this.tur === TAVAF) return kabeye(lat, lon) <= 160; const h = hatta(lat, lon); return h[1] <= 90 && h[0] >= -0.4 && h[0] <= 1.4; }
    // Konum g saniye gelmediyse arada atılabilecek en çok şavt; atlanmış olamazsa 0.
    // Tavafta 220 dereceden çok, sa'yde tepeye varıp dönmeye yetecek kadar yürünebildiyse sayaç bunu konumdan anlayamaz.
    // Tavaf başlamamışsa arada hizadan geçip buraya kadar yürümüş olabilir mi diye bakılır.
    atlanan(g, lat, lon, k) {
      if (!(g > 10) || this.savt >= 7 || !this.alanda(lat, lon)) return 0; const yol = 1.9 * g;      // en hızlı yürüyüş
      if (this.tur === TAVAF) {
        const p = yerel(K.lat, K.lon, lat, lon), r = kabeye(lat, lon), R = Math.max(8, 0.75 * (k[2] > 0 ? Math.min(k[2], r) : r)), faz = norm360(HACER_YON - Math.atan2(p[0], p[1]) * RAD), yeter = k[0] || faz < 40 || faz > 330 ? 3.8 : Math.min(3.8, 0.75 * (faz + k[1]) / RAD);
        return yol / R > yeter ? Math.ceil(yol / (2 * Math.PI * R)) : 0;
      }
      const h = hatta(lat, lon); if (!k[0] && h[0] <= 0.12 && yol < 1.7 * h[2]) return 0; const kalan = k[1] * h[2]; return yol > kalan + 30 ? Math.ceil((yol - kalan) / h[2]) + 1 : 0;
    }
    yas(simdi) { return Math.max(0, Math.floor((simdi - (this.sonKonum || this.baslangic)) / 1000)); }      // kaç saniyedir işe yarar konum gelmiyor
    // Konum gelmiyor ve arada şavt atlanabilecek kadar süre geçti: haber verilir, kullanıcı şavtını kendi saysın
    kesik(simdi) { const g = this.yas(simdi); return this.savt < 7 && g >= 45 && (!this.sonKonum || this.atlanan(this.bekleyen + g, this.sonLat, this.sonLon, this.kesitAl()) > 0); }
    // Hacerülesved hizasının dibinde mi (GPS payı kadar)? Orada "3. şavttayım" iki tura da uyar: biri biten, biri yeni başlayan. Hizayı geçip geçmediği de sorulur.
    get hizada() { return this.tur === TAVAF && this.var && Math.abs(norm180(this.fx)) < Math.max(10, Math.min(75, 3 * Math.max(3, 0.6 * this.fh) / Math.max(9, this.fr) * RAD)); }
    // Kullanıcı kaçıncı şavtta olduğunu söyledi (1 … 7; 8: yedisi bitti). gecti: hizanın dibindeyse 1 geçti, 2 geçmedi; 0 sorulmadı.
    savtKur(n, gecti) {
      this.elleDuzeltme += n - 1 - this.savt; this.savt = n - 1; this.basladi = true;
      if (this.tur === TAVAF) { this.turBasi = 0; const f = norm180(this.fx); if (this.var) this.kayma = this.fx - this.savt * 360 - (!gecti ? norm360(f) : gecti === 1 ? Math.max(0, f) : 360 + Math.min(-1, f)); else this.hizala = 2; }
      else { this.sonUc = this.savt % 2 ? 1 : -1; this.varan = 0; if (this.sonKonum > 0) { const t = hatta(this.sonLat, this.sonLon)[0]; this.ilerleme = Math.max(0, Math.min(1, this.sonUc === -1 ? t : 1 - t)); } }
      this.supheliSil(); this.ilerlet();
    }
    elle(f) {
      this.supheliSil(); const yeni = Math.max(0, this.savt + f), g = yeni - this.savt; if (!g) return; this.savt = yeni; this.elleDuzeltme += g;
      if (this.tur === TAVAF) { if (this.basladi) { if (this.var) this.kayma -= g * 360; } else { this.basladi = true; if (this.var) { this.kayma = this.fx - this.savt * 360 - norm360(this.fx); this.turBasi = 0; } else this.hizala = 2; } }
      else { this.basladi = true; this.sonUc = this.savt % 2 ? 1 : -1; this.varan = 0; }
      this.ilerlet();
    }
    buradanBasla() {
      if (this.basladi && this.ilerleme > 0.5) { this.savt++; this.elleDuzeltme++; } this.basladi = true;
      if (this.tur === TAVAF) { if (this.var) { this.kayma = this.fx - this.savt * 360; this.turBasi = this.ft; } else this.hizala = 1; } else { this.sonUc = this.savt % 2 ? 1 : -1; this.varan = 0; this.ilerleme = 0; }
      this.ilerlet();
    }
    get bitti() { return this.savt >= 7; }
  }

  class Gecis {
    // t: tavaf. Kaydından sürdürülüyorsa konumları yeniden oynatılır: Safâ'ya varmış, sa'ye başlamış olabilir
    constructor(t) {
      Object.assign(this, { aday: null, safada: false, son: [], iz: [], sonZaman: 0, sonE: 0, sonK: 0, kesE: 0, kesK: 0, bekleyen: 0, donus: 0, bosSn: 0, bosCok: 0, yolda: 0, disari: 0, disAn: 0 });
      if (t) { this.sonZaman = t.baslangic; [this.sonE, this.sonK] = yerel(SF.lat, SF.lon, K.lat, K.lon); for (const n of t.noktalar) this.ekle(n[0], n[1], n[2], n[3]); }
    }
    ekle(zaman, lat, lon, h) {
      if (h > 40) { if (this.aday) this.aday.ekle(zaman, lat, lon, h); return false; }
      const p = yerel(SF.lat, SF.lon, lat, lon); if (!this.aday && this.sonZaman > 0) this.kesintiBak(zaman, lat, lon); if (zaman - this.sonZaman > 10000) this.son = [];      // eski yerler ortalamaya karışmasın
      this.sonZaman = zaman; [this.sonE, this.sonK] = p; this.son.push(p); if (this.son.length > PENCERE) this.son.shift(); const e = this.son.reduce((a, q) => a + q[0], 0) / this.son.length, k = this.son.reduce((a, q) => a + q[1], 0) / this.son.length;
      const m = yerel(SF.lat, SF.lon, MR.lat, MR.lon), uzun = m[0] * m[0] + m[1] * m[1], t = (e * m[0] + k * m[1]) / uzun, yan = Math.abs(e * m[1] - k * m[0]) / Math.sqrt(uzun), tepede = yan <= 35 && t >= -0.10 && t <= 0.12;
      if (yan <= (this.aday ? 75 : 45) && t >= -0.3) this.disari = 0; else if (this.disari++ === 0) this.disAn = zaman; const ayrildi = this.disari >= 3 && zaman - this.disAn >= 30000;      // tek ölçüm sapmış olabilir
      if (!this.aday) { if (ayrildi) this.bosSn = this.bosCok = 0; if (!tepede) { this.bosalt(); return false; } this.aday = this.yeniSay(zaman); }
      this.aday.ekle(zaman, lat, lon, h); if (ayrildi) { this.aday = null; this.bosalt(); return false; }
      if (tepede) this.iz.push([zaman, e, k]); else this.iz = []; while (this.iz.length && this.iz[0][0] < zaman - 65000) this.iz.shift();
      this.safada = this.duruyor(zaman); this.yolda = this.aday.basladi && yan <= 35 && (t >= 0.62 || this.aday.savt > 0) ? this.yolda + 1 : 0; return this.safada || this.yolda >= 2;
    }
    // yeni sa'y sayacı (geçiş düğmesi de bunu kullanır): Safâ'ya vardığı görülmeden konum kesildiyse sa'ye başlamış olabilir, şüpheli başlar
    yeniSay(baslangic) { const s = new Sayac(SAY, baslangic); s.supheliSn = this.bosSn; s.supheliCok = this.bosCok; this.bosSn = this.bosCok = 0; return s; }
    kesintiBak(zaman, lat, lon) {
      const g = (zaman - this.sonZaman) / 1000; if (this.donus > 0 && zaman - this.donus > 10000) this.bekleyen = this.donus = 0;
      if (g > 10) { if (!this.bekleyen) { this.kesE = this.sonE; this.kesK = this.sonK; } this.bekleyen += g; this.donus = zaman; } if (!this.bekleyen) return;
      const h = hatta(lat, lon), yol = 1.9 * this.bekleyen - Math.hypot(this.kesE, this.kesK);      // önce Safâ'ya gitmesi gerekir
      if (h[1] > 90 || h[0] < -0.4 || h[0] > 1.4 || yol <= (h[0] <= 0.12 ? 1.7 * h[2] : Math.max(30, 0.7 * h[0] * h[2]))) return;
      this.bosSn += Math.round(this.bekleyen); this.bosCok += Math.ceil(yol / h[2]) + 1; this.bekleyen = this.donus = this.disari = 0;
    }
    bosalt() { this.iz = []; this.safada = false; }
    duruyor(zaman) {
      const Z = this.iz; if (Z.length < 8 || zaman - Z[0][0] < 60000) return false; const t0 = Z[0][0], uc = (zaman - t0) / 3, ort = d => [d.reduce((a, p) => a + p[1], 0) / d.length, d.reduce((a, p) => a + p[2], 0) / d.length], bas = Z.filter(p => p[0] <= t0 + uc), bit = Z.filter(p => p[0] >= zaman - uc); if (!bas.length || !bit.length) return false;
      const A = ort(bas), B = ort(bit), O = ort(Z); return Math.hypot(A[0] - B[0], A[1] - B[1]) <= 12 && Z.every(p => Math.hypot(p[1] - O[0], p[2] - O[1]) <= 25);
    }
  }

  // ---------- Yürünen yolun kısa yazısı ----------
  // Her nokta bir öncekinden farkıyla yazılır, nokta başına yaklaşık 4 harf (iPhone tarayıcıya az yer verir). Süre 0,1 sn, yer 0,1 m incelikte.
  const HARF = (() => { let s = ''; for (let i = 35; i < 126; i++) if (i !== 92 && i !== 124) s += String.fromCharCode(i); return s; })(), TB = 44, AYNI = HARF[88];      // ilk 44 harf sayının son hanesi, sonraki 44 devamı var demek
  const sayiYaz = v => { let z = v < 0 ? -2 * v - 1 : 2 * v, m = ''; while (z >= TB) { m += HARF[TB + z % TB]; z = Math.floor(z / TB); } return m + HARF[z]; };
  function yolYaz(N) {
    let o = [0, 0, 0, 0, 0, 0], m = ''; for (const p of N) { const q = [Math.round(p[0] / 100), Math.round(p[1] * 1e6), Math.round(p[2] * 1e6), Math.round(p[3]), p[4], p[5]], f = q.map((v, i) => v - o[i]); m += sayiYaz(f[0]) + sayiYaz(f[1]) + sayiYaz(f[2]) + (f[3] || f[4] || f[5] ? sayiYaz(f[3]) + sayiYaz(f[4]) + sayiYaz(f[5]) : AYNI); o = q; } return m;
  }
  function yolAc(m) {
    const N = [], o = [0, 0, 0, 0, 0, 0]; let i = 0; const al = () => { let z = 0, c = 1, h; while ((h = HARF.indexOf(m[i++])) >= TB) { z += (h - TB) * c; c *= TB; } z += h * c; return z % 2 ? -(z + 1) / 2 : z / 2; };
    while (i < m.length) { for (let k = 0; k < 3; k++) o[k] += al(); if (m[i] === AYNI) i++; else for (let k = 3; k < 6; k++) o[k] += al(); N.push([o[0] * 100, o[1] / 1e6, o[2] / 1e6, o[3], o[4], o[5]]); } return N;
  }

  // ---------- Telefonun baktığı yön ----------
  // yon: ekranın üst kenarı ile arka kameranın yönünün birleşimi (telefon yatık da dik de tutulsa doğru), egim: yukarı/aşağı,
  // ust: telefonun üst kenarının yönü (iPhone pusulası bunu verir), yatay: üst kenar ne kadar yatay (1 düz, 0 dimdik)
  function yonHesap(alfa, beta, gama, ekran) {
    const [a, b, g, e] = [alfa, beta, gama, ekran].map(x => (x || 0) / RAD), cA = Math.cos(a), sA = Math.sin(a), cB = Math.cos(b), sB = Math.sin(b), cG = Math.cos(g), sG = Math.sin(g), sE = Math.sin(e), cE = Math.cos(e);
    const x = [cA * cG - sA * sB * sG, sA * cG + cA * sB * sG], y = [-sA * cB, cA * cB], z = [cA * sG + sA * sB * cG, sA * sG - cA * sB * cG, cB * cG];
    return { yon: norm360(Math.atan2(x[0] * sE + y[0] * cE - z[0], x[1] * sE + y[1] * cE - z[1]) * RAD), egim: Math.asin(Math.max(-1, Math.min(1, -z[2]))) * RAD, ust: norm360(Math.atan2(y[0], y[1]) * RAD), yatay: Math.hypot(y[0], y[1]) };
  }
  return { Sayac, Gecis, TAVAF, SAY, yolYaz, yolAc, yonHesap };
})();

(function () {
  if (typeof window === 'undefined' || window.Android) return;
  const { Sayac, Gecis, TAVAF, SAY, yolYaz, yolAc, yonHesap } = SahteSayac, json = m => { try { return JSON.parse(m); } catch (e) { return null; } }, aci180 = a => ((a % 360) + 540) % 360 - 180;

  // ---- saklama (localStorage; olmazsa yalnız bellekte) ----
  const ANAHTAR = 'tavafSayaciSahte', YOL = 'tavafSayaciYol:', SUREN = 'tavafSayaciSuren', SAHIP = 'tavafSayaciSahip', ben = Math.random().toString(36).slice(2); let bellek = null;
  const oku = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, sil = k => { try { localStorage.removeItem(k); } catch (e) { /* yok */ } };
  function koy(k, v) {      // yer kalmadıysa en eski yürüyüşlerin yol çizgisini siler; sayılar ve süren sayım kalır
    for (; ;) {
      try { localStorage.setItem(k, v); return true; } catch (e) {
        let eski = null; try { for (let i = 0; i < localStorage.length; i++) { const a = localStorage.key(i); if (a.startsWith(YOL) && a !== k && !(aktif && a === YOL + aktif.baslangic) && (!eski || a < eski)) eski = a; } } catch (e2) { /* hiç açılmıyor */ } if (!eski) return false; sil(eski);
      }
    }
  }
  function depo() {
    if (bellek) return bellek; const d = json(oku(ANAHTAR)) || {}; d.oturumlar = d.oturumlar || {}; d.ayar = d.ayar || {}; bellek = d;
    let eski = false; for (const o of Object.values(d.oturumlar)) if (o.noktalar) { koy(YOL + o.id, yolYaz(o.noktalar)); delete o.noktalar; eski = true; } if (eski) yaz(d); return d;      // eski sürümün kayıtları
  }
  const yaz = d => { bellek = d; koy(ANAHTAR, JSON.stringify(d)); };
  addEventListener('storage', e => { if (e.key === ANAHTAR) bellek = null; });
  function kaydet(s, deneme) {
    if (deneme) return null;      // yapay yürüyüş hiçbir zaman kaydedilmez
    const d = depo(), id = String(s.baslangic), N = s.noktalar, y7 = N.find(p => p[4] >= 7); koy(YOL + id, yolYaz(N));
    d.oturumlar[id] = { id, tur: s.tur === TAVAF ? 'tavaf' : 'say', baslangic: s.baslangic, savt: s.savt, elle: s.elleDuzeltme, deneme, noktaSayisi: N.length, bitis: N.length ? N[N.length - 1][0] : s.baslangic, yedinci: y7 ? y7[0] : undefined };
    yaz(d); return id;
  }

  let aktif = null, onceki = null, gecis = null, otoKapali = false, deneme = false, sonBiten = null, izle = null, yazili = 0, sahipli = false;
  let sonCevap = 0, dinleBas = 0, gizliBas = 0, kayip = false, izinRed = false;      // kayip: konumun kesildiği kullanıcıya söylendi
  const ayarlar = () => Object.assign({ titresim: true, sesli: true, zil: false, ekranAcik: false, otoSay: true }, depo().ayar);

  // ---- süren sayım: her ölçümde saklanır; sayfa yenilense, telefon sayfayı kapatsa da kaldığı yerden sürer ----
  const sahipOl = () => { sahipli = koy(SAHIP, ben) && oku(SAHIP) === ben; }, baskasinda = () => { if (!sahipli) return false; const s = oku(SAHIP); if (s === null) sahipOl(); return s !== null && s !== ben; };
  const duz = s => { const o = Object.assign({}, s); delete o.noktalar; return o; }, canlandir = (o, N) => { const s = Object.assign(new Sayac(o.tur, o.baslangic), o, { noktalar: N }); for (let i = N.length - 1; !s.sonKonum && i >= 0; i--) if (N[i][5]) [s.sonKonum, s.sonLat, s.sonLon] = N[i]; return s; };      // eski kayıtta son konum yazmıyor
  const surenOku = () => { const d = json(oku(SUREN)); return d && d.s && d.s.baslangic ? d : null; };
  function surenYaz() {
    if (!aktif || deneme) return; if (baskasinda()) { birak(); aktif = onceki = gecis = null; return; }      // sayımı başka sekme aldı, burada durur
    const N = aktif.noktalar; if (N.length - yazili >= 60) { kaydet(aktif); yazili = N.length; }
    koy(SUREN, JSON.stringify({ t: gizliBas || Date.now(), s: duz(aktif), yazili, kuyruk: yolYaz(N.slice(yazili)), gecis: gecis && Object.assign({}, gecis, { aday: gecis.aday && { s: duz(gecis.aday), yol: yolYaz(gecis.aday.noktalar) } }), onceki: onceki && duz(onceki), otoKapali }));
  }
  function geriYukle(d) {
    const yol = s => yolAc(oku(YOL + s.baslangic) || ''), bas = yol(d.s).slice(0, d.yazili); aktif = canlandir(d.s, bas.concat(yolAc(d.kuyruk || ''))); yazili = bas.length; deneme = false; sonBiten = null;
    if (d.supheli) { aktif.supheliSn = d.supheli.sn; aktif.supheliCok = d.supheli.enCok; }      // 2.2'nin kaydı
    gecis = aktif.tur !== TAVAF ? null : d.gecis && d.gecis.sonZaman ? Object.assign(new Gecis(), d.gecis, { aday: d.gecis.aday && canlandir(d.gecis.aday.s, yolAc(d.gecis.aday.yol)) }) : new Gecis(aktif); onceki = d.onceki ? canlandir(d.onceki, yol(d.onceki)) : null;
    otoKapali = !!d.otoKapali; kayip = false;
  }
  const surdur = d => { geriYukle(d); sahipOl(); surenYaz(); dinle(); };
  const taban = () => { if (deneme) return; kaydet(aktif); yazili = aktif.noktalar.length; surenYaz(); };

  // ---- konum ----
  const birak = () => { if (izle !== null) navigator.geolocation.clearWatch(izle); izle = null; };
  function dinle(tekrar) {
    birak(); if (!aktif || deneme || !navigator.geolocation) return; sonCevap = Date.now(); if (!tekrar) dinleBas = sonCevap;
    izle = navigator.geolocation.watchPosition(p => {
      const t = Date.now(), yas = t - p.timestamp; sonCevap = t; izinRed = false; if (yas > 15000 && yas < 864e5) return;      // iPhone sayfaya dönünce önce eski bir konumu verebiliyor
      konumGeldi(t, p.coords.latitude, p.coords.longitude, p.coords.accuracy);
    }, e => { if (e.code === 1) izinRed = true; }, { enableHighAccuracy: true });
  }
  function konumGeldi(t, la, lo, h) {
    if (!aktif) return; const s = aktif, once = s.supheli, n = s.ekle(t, la, lo, h), sup = !deneme && s.supheli;
    if (sup && !once) { kayip = false; haberVer('Sayım durmuştu. Kaçıncı şavtta olduğunu seç.'); }
    else if (n && sup) haberVer(`Sayaçta ${n} şavt var ama arada durmuştu. Doğrusunu telefondan seç.`);      // şüpheli sayı kesinmiş gibi söylenmez
    else if (n) { haberVer(n === 7 ? 'Yedinci şavt tamamlandı. ' + (s.tur === TAVAF ? 'Tavafın bitti. Allah kabul etsin.' : "Sa'yin bitti. Allah kabul etsin. Umredeysen, ihramdan çıkmak için saçını kestirmeyi unutma.") : `${SIRA[n] || n + '.'} şavt tamamlandı.`); if (n === 7) sacYaz(); }
    if (kayip && h <= 40 && !s.bakiliyor) { kayip = false; if (!n) ses('Konum geldi, sayım sürüyor.'); }
    if (s.tur === TAVAF) { if (gecis.ekle(t, la, lo, h) && s.bitti && !otoKapali && ayarlar().otoSay) window.Android.sayeGec(); }
    else if (onceki) { onceki.ekle(t, la, lo, h); if (s.savt > 0) onceki = null; }
    surenYaz();
  }
  // Sa'y bitti: saç kesme hatırlatılır. Sayı şüpheliyken hatırlatılmaz, cevap verilince ya da sayım bitirilince hatırlatılır.
  function sacYaz() { if (deneme || !aktif || aktif.tur !== SAY || aktif.savt < 7 || aktif.supheli) return; const d = depo(); d.sac = Date.now(); yaz(d); }
  function uyan() {
    if (document.hidden) { gizliBas = gizliBas || Date.now(); surenYaz(); return; }
    if (aktif && !deneme && gizliBas && Date.now() - gizliBas > 108e5) { surenYaz(); birak(); aktif = onceki = gecis = null; gizliBas = 0; }      // 3 saatten uzun kapalı kaldı: sürdürmez, ana sayfada sorar
    gizliBas = 0; ekranTut(); if (zilAg && zilAg.state !== 'running') zilAg.resume().catch(() => { });
    if (deneme) return; const d = surenOku(); if (aktif && baskasinda()) { if (d) surdur(d); else { birak(); aktif = onceki = gecis = null; } } else if (aktif) dinle(); else ilkSurdur();      // görünen sekme sayar
  }
  // son 20 dakikada kesildiyse kendiliğinden sürer, eskiyse ana sayfada sorulur
  function ilkSurdur() { const d = !aktif && !document.hidden && surenOku(); if (d && Date.now() - d.t < 12e5) surdur(d); }
  document.addEventListener('visibilitychange', uyan); addEventListener('pageshow', e => { if (e.persisted) uyan(); }); addEventListener('pagehide', () => surenYaz());
  setInterval(() => {
    if (!aktif || deneme || document.hidden) return; const t = Date.now(); if (t - sonCevap > 30000) dinle(true);      // konum gelmez olduysa yeniden iste
    if (!kayip && !aktif.supheli && t - dinleBas > 45000 && aktif.kesik(t)) { kayip = true; haberVer('Konum gelmiyor, sayamıyorum. Gelene kadar şavtını sen say.'); }
    ezanaBak(t);
  }, 5000);

  // ---- haber: ses, zil, titreşim ----
  const SIRA = ['', 'Birinci', 'İkinci', 'Üçüncü', 'Dördüncü', 'Beşinci', 'Altıncı', 'Yedinci', 'Sekizinci', 'Dokuzuncu']; let sonSoz = null, zilAg = null, sozAn = 0;
  function ses(metin) {
    sozAn = Date.now();
    if (!ayarlar().sesli) return; try { const S = speechSynthesis; if (sonSoz && (S.speaking || S.pending)) S.cancel(); if (S.paused) S.resume(); const u = sonSoz = new SpeechSynthesisUtterance(metin.replace(/şavt/g, 'şaft').replace(/Sa'y/g, 'Say').replace(/Safâ/g, 'Safa')); u.lang = 'tr-TR'; S.speak(u); } catch (e) { /* ses yok */ }
  }
  function zilHazirla() { if (!ayarlar().zil || zilAg) return; try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; zilAg = new (window.AudioContext || window.webkitAudioContext)(); zilAg.resume().catch(() => { }); } catch (e) { zilAg = null; } }
  function zil() {
    if (!ayarlar().zil || !zilAg) return; try { const t = zilAg.currentTime; for (const [f, g, s] of [[880, 0.24, 1.7], [1318, 0.11, 1.2], [2637, 0.04, 0.6]]) { const o = zilAg.createOscillator(), k = zilAg.createGain(); o.frequency.value = f; k.gain.setValueAtTime(1e-4, t); k.gain.exponentialRampToValueAtTime(g, t + 0.02); k.gain.exponentialRampToValueAtTime(1e-4, t + s); o.connect(k); k.connect(zilAg.destination); o.start(t); o.stop(t + s); } } catch (e) { /* ses yok */ }
  }
  function haberVer(metin) { if (ayarlar().titresim && navigator.vibrate) navigator.vibrate([250, 120, 250]); zil(); ses(metin); }
  // Mekke ezanına 10 dakika kala bir kez, kısa haber. Vakitleri sayfa hesaplayıp verir; sayıma dokunmaz. Şavt duyurusu önceliklidir: az önce bir söz söylendiyse ya da şavt bitmek üzereyse bekler
  let ezanlar = [];
  function ezanaBak(t) {
    const e = ezanlar.find(x => x[0] > t), k = e ? e[0] - t : 0, d = depo(); if (!e || k >= 66e4 || k < 12e4 || d.ezan === e[0] || Math.abs(t - sozAn) < 12000 || (k > 48e4 && aktif.savt < 7 && aktif.ilerleme > 0.94)) return;
    d.ezan = e[0]; yaz(d); if (ayarlar().titresim && navigator.vibrate) navigator.vibrate([120, 160, 120]); zil(); ses(`${e[1]} ezanına ${Math.floor(k / 6e4)} dakika var.`);
  }
  // iPhone ilk sesi yalnız dokunma sırasında açar: ilk dokunuşta sessiz bir söz söylenir
  addEventListener('click', () => { try { speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); } catch (e) { /* ses yok */ } }, { once: true, capture: true });

  // ---- ekranı açık tutma (iPhone: Safari'de iOS 16.4, ana ekrandan açılınca 18.4 ve sonrası) ----
  let ekranIste = false, ekranKilit = null, ekranOlmadi = false;
  async function ekranTut() {
    if (!ekranIste) { const k = ekranKilit; ekranKilit = null; if (k) k.release().catch(() => { }); return; } if (document.hidden || ekranKilit) return;
    try {
      const k = await navigator.wakeLock.request('screen'); if (!ekranIste || ekranKilit) return void k.release().catch(() => { }); ekranKilit = k; ekranOlmadi = false;
      k.addEventListener('release', () => { if (ekranKilit === k) { ekranKilit = null; if (!document.hidden) setTimeout(ekranTut, 1500); } });
    } catch (e) { if (!document.hidden) ekranOlmadi = true; }
  }
  addEventListener('click', () => { if (ekranIste && !ekranKilit) ekranTut(); }, true);      // iPhone ilk izni yalnız dokunma sırasında verir

  // ---- telefonun baktığı yön ----
  // iPhone'da alfa'nın sıfırı rastgeledir: dönüş oradan, kuzey pusuladan (webkitCompassHeading) alınır. İzin yalnız dokunma sırasında istenebilir.
  const YE = typeof DeviceOrientationEvent === 'undefined' ? null : DeviceOrientationEvent, IZINLI = !!YE && typeof YE.requestPermission === 'function', YON_OLAY = 'ondeviceorientationabsolute' in window ? 'deviceorientationabsolute' : 'deviceorientation', SAPMA = 3.6;      // Mekke'de pusula kuzeyi gerçek kuzeyin doğusunda
  let yonAcik = false, yonIzin = !IZINLI, yonRed = false, yonBekler = null, yonDeger = '', yonFark = null, yonT = 0, yonKaba = true;
  function yonOlay(e) {
    if (e.alpha == null) return; const a = screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : window.orientation || 0, q = yonHesap(e.alpha, e.beta, e.gamma, a), p = e.webkitCompassHeading; let y = q.yon + SAPMA, g = 2;
    if (typeof p === 'number') {
      // dimdik tutulan telefonda pusula güvenilmez; hiç yön yokken yine de kabaca başlatılır, telefon biraz yatınca düzelir
      const d = e.webkitCompassAccuracy, t = performance.now(), iyi = q.yatay > 0.3; if (p >= 0 && !(d < 0) && (iyi || (yonKaba && q.yatay > 0.05 && Math.abs(aci180(q.ust - q.yon)) < 90))) { if (iyi && yonKaba) { yonKaba = false; yonFark = null; } const f = aci180(p - q.ust); yonFark = yonFark === null ? f : aci180(yonFark + aci180(f - yonFark) * Math.min(1, (t - yonT) / 1500)); yonT = t; } if (yonFark === null) return; y += yonFark; g = d > 25 ? 1 : 2;
    } else if (YON_OLAY === 'deviceorientation' && !e.absolute) return;
    yonDeger = `${((y % 360) + 360) % 360},${q.egim},${g}`;
  }
  const yonDinle = () => { removeEventListener(YON_OLAY, yonOlay); if (yonAcik && yonIzin) addEventListener(YON_OLAY, yonOlay); };
  function yonIste() {
    if (yonIzin || yonRed || !IZINLI) return Promise.resolve(yonIzin); if (yonBekler) return yonBekler;
    return yonBekler = YE.requestPermission().then(s => { yonIzin = s === 'granted'; yonRed = s === 'denied'; yonDinle(); return yonIzin; }, () => false).then(s => { yonBekler = null; return s; });
  }

  window.Android = {
    sahte: true,
    durum() {
      const d = depo(), o = { calisiyor: !!aktif, deneme, sonBiten, izin: !izinRed, gpsAcik: true, geriAlinir: !!onceki, safada: !!(gecis && gecis.safada), sacBekliyor: d.sac || 0, supheli: aktif && !deneme && aktif.supheli ? { sn: aktif.supheliSn, enCok: aktif.supheliCok } : null, hizada: !!aktif && aktif.hizada, ekranKapanabilir: ekranOlmadi, yas: aktif && !deneme ? aktif.yas(Date.now()) : 0 };
      if (aktif) Object.assign(o, { tur: aktif.tur === TAVAF ? 'tavaf' : 'say', savt: aktif.savt, basladi: aktif.basladi, ilerleme: aktif.ilerleme, guven: aktif.guven, hassasiyet: aktif.sonHassasiyet, uzaklik: aktif.sonUzaklik, uyari: izinRed && !deneme ? 'Konum izni verilmedi, sayamıyorum.' : aktif.uyari, baslangic: aktif.baslangic, elle: aktif.elleDuzeltme, noktaSayisi: aktif.noktalar.length });
      else { const y = surenOku(); if (y) o.yarim = { tur: y.s.tur === TAVAF ? 'tavaf' : 'say', savt: y.s.savt, baslangic: y.s.baslangic, baska: Date.now() - y.t < 15000 }; }
      return JSON.stringify(o);
    },
    noktalar(bas) { return JSON.stringify(aktif ? aktif.noktalar.slice(bas) : []); },
    basla(tur, d) {
      if (!d) this.yarimiKapat(); this.bitir(); aktif = new Sayac(tur === 'say' ? SAY : TAVAF, Date.now()); gecis = aktif.tur === TAVAF ? new Gecis(aktif) : null; deneme = !!d; otoKapali = kayip = false; sonBiten = null; yazili = 0; if (deneme) return;
      izinRed = false; sahipOl(); surenYaz(); dinle(); zilHazirla(); ses(tur === 'say' ? "Sa'y sayımı hazır." : 'Tavaf sayımı hazır.'); if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
    },
    bitir() {
      birak(); if (aktif) { sonBiten = kaydet(aktif, deneme); if (aktif.supheli) { aktif.supheliSil(); sacYaz(); } if (!deneme) sil(SUREN); }
      aktif = null; onceki = null; gecis = null; deneme = false;
    },
    devamEt() { const d = !aktif && surenOku(); if (d) surdur(d); },
    yarimiKapat() { const d = !aktif && surenOku(); if (!d) return; geriYukle(d); kaydet(aktif); sil(SUREN); aktif = onceki = gecis = null; },
    sayeGec() {
      const t = aktif; if (!t || t.tur !== TAVAF) return; kaydet(t, deneme); const y = gecis.aday && gecis.aday.baslangic !== t.baslangic ? gecis.aday : gecis.yeniSay(Math.max(t.baslangic + 1, t.noktalar.length ? t.noktalar[t.noktalar.length - 1][0] : 0));
      onceki = t; gecis = null; aktif = y; yazili = 0; taban(); ses(y.supheli && !deneme ? "Sa'y sayımına geçildi ama arada konum kesilmişti. Kaçıncı şavtta olduğunu seç." : y.basladi ? "Safâ'dasın. Sa'y sayımı başladı." : "Sa'ye geçildi. Safâ'ya varınca sayım başlar.");
    },
    geriAl() { if (!onceki) return; const id = String(aktif.baslangic); otoKapali = true; aktif = onceki; onceki = null; gecis = new Gecis(aktif); if (!deneme) this.oturumSil(id); taban(); },
    sacKesildi() { const d = depo(); delete d.sac; yaz(d); },
    elle(f) { if (!aktif) return; const tamam = aktif.savt >= 7 && !aktif.supheli; aktif.elle(f); if (!tamam) sacYaz(); surenYaz(); },
    buradanBasla() { if (!aktif) return; const tamam = aktif.savt >= 7 && !aktif.supheli; aktif.buradanBasla(); if (!tamam) sacYaz(); surenYaz(); },
    // kesintiden sonra kullanıcının söylediği şavt (1: birinci şavtta … 8: yedisi bitti; 0: henüz başlamadı). gecti: hizanın dibindeyse 1 geçti, 2 geçmedi; 0 sorulmadı
    savtSec(n, gecti) { if (!aktif) return; if (n > 0) aktif.savtKur(n, gecti); else aktif.supheliSil(); sacYaz(); surenYaz(); },
    ezanlar(l) { ezanlar = l.split(';').map(x => { const [t, ad] = x.split('='); return [+t, ad]; }); },
    simule(t, la, lo, h) { if (aktif && deneme) konumGeldi(t, la, lo, h); },
    ayarlar() { return JSON.stringify(ayarlar()); },
    ayarKaydet(j) { const d = depo(); d.ayar = JSON.parse(j); yaz(d); },
    sesDene() { zilHazirla(); haberVer('Üçüncü şavt tamamlandı'); },
    oturumlar() { const sn = aktif && !deneme ? String(aktif.baslangic) : (surenOku() || { s: {} }).s.baslangic; return JSON.stringify(Object.values(depo().oturumlar).filter(o => o.id !== String(sn)).sort((a, b) => b.baslangic - a.baslangic)); },
    oturum(id) { const o = depo().oturumlar[id]; return JSON.stringify(o ? Object.assign({}, o, { noktalar: yolAc(oku(YOL + id) || '') }) : null); },
    oturumSil(id) { const d = depo(); delete d.oturumlar[id]; sil(YOL + id); yaz(d); },
    izinVar() { return !izinRed; },
    izinIste() { if (navigator.geolocation) navigator.geolocation.getCurrentPosition(() => { izinRed = false; if (window.izinSonucu) window.izinSonucu(); }, e => { izinRed = e.code === 1; if (window.izinSonucu) window.izinSonucu(); }, { enableHighAccuracy: true, timeout: 20000 }); },
    ayarlariAc() { }, gpsAyariAc() { }, donebilir() { },
    ekranAcik(a) { ekranIste = !!a; ekranTut(); },
    kenarlar() { return '0,0,0,0'; },
    yonVar() { return navigator.maxTouchPoints > 0 && !yonRed && (IZINLI || 'ondeviceorientationabsolute' in window); },
    yonIste,
    yonBasla() { if (yonAcik) return; yonAcik = true; yonFark = null; yonKaba = true; yonDinle(); },
    yonDur() { yonAcik = false; yonDeger = ''; yonDinle(); },
    yon() { return yonDeger; },
    bellek() { return (navigator.deviceMemory || 4) * 1024; },
    surum() { return '2.4, tarayıcı'; },
  };
  ilkSurdur();
})();
if (typeof module === 'object' && module && module.exports) module.exports = SahteSayac;
