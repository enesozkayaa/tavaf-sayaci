'use strict';
// =============================================================
// SAHNE - her şeyi bir araya getirir: yükleme, kamera, gölge, yansıma, kalite, çizim döngüsü
// İki yer vardır: 'mataf' (Kâbe'nin çevresi) ve 'mesa' (Safâ–Merve koridoru)
// =============================================================
const KALITE = {
  dusuk: { olcek: 0.62, enCok: 0.9e6, msaa: 2, golge: 1024, yakin: 0, yansima: 0, parlama: false, kisi: 70, kare: 30, goz: 14 },
  orta: { olcek: 0.8, enCok: 1.5e6, msaa: 4, golge: 1536, yakin: 1024, yansima: 0.33, parlama: true, kisi: 170, kare: 30, goz: 26 },
  yuksek: { olcek: 1, enCok: 2.4e6, msaa: 4, golge: 2048, yakin: 1536, yansima: 0.5, parlama: true, kisi: 320, kare: 60, goz: 44 },
  ultra: { olcek: 1, enCok: 5e6, msaa: 4, golge: 4096, yakin: 2048, yansima: 0.6, parlama: true, kisi: 520, kare: 60, goz: 75 }
};
const ikiliYukle = url => new Promise((tamam, hata) => { const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'arraybuffer'; x.onload = () => x.response && x.response.byteLength ? tamam(x.response) : hata(new Error('Yüklenemedi: ' + url)); x.onerror = () => hata(new Error('Yüklenemedi: ' + url)); x.send(); });
const resimYukle = url => new Promise((tamam, hata) => { const r = new Image(); r.onload = () => tamam(r); r.onerror = () => hata(new Error('Yüklenemedi: ' + url)); r.src = url; });
const UZAK_G = new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 9, 9, 1]), AYNA = new Float32Array([1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

class Sahne {
  constructor(tuval, sec = {}) {
    this.sec = { taban: '3b/', kalite: 'orta', ...sec };
    this.m = new Motor(tuval, sec); this.tuval = tuval;
    this.kam = { x: 22, y: 1.65, z: 0, yon: 0, egim: 6, fov: 0, kay: 0 };
    this.zaman = 0; this.saatFark = 0; this.sabitSaat = null; this.ruzgar = 0.55; this.islak = 0; this.yer = 'mataf'; this.poz = 0; this.yesil = 0; this.ezan = 0; this.kesit = [0, 0];
    this.kalabalik = null; this.kuslar = null; this.olcekK = 1; this.kaliteAyarla(this.sec.kalite, true);
  }
  get Q() { return KALITE[this.kalite]; }
  kaliteAyarla(ad, ilk) {
    this.kalite = KALITE[ad] ? ad : 'orta'; this.olcekK = 1; if (ilk) return;
    this.golgeKur(); this.boyutla(true); this.gokT = 0; if (this.kalabalik) this.kalabalik.sayi(this.sec.kisi ?? this.Q.kisi);
  }

  // ---------- Yükleme ----------
  async yukle(ilerle = () => { }) {
    const m = this.m, gl = m.gl, T = this.sec.taban, G = Golgeleme; ilerle(0.05);
    const [kis, dok, isik, isikM, ins] = await Promise.all([resimYukle(T + 'kisve.webp'), resimYukle(T + 'dokuma.webp'), ikiliYukle(T + 'isik-mataf.bin'), ikiliYukle(T + 'isik-mesa.bin'), ikiliYukle(T + 'insan.bin')]); ilerle(0.2);
    this.isik = { mataf: this.isikAc(isik), mesa: this.isikAc(isikM) };
    this.d = { kis: m.doku({ w: kis.width, h: kis.height, resim: kis, mip: true, aniz: 8 }), dok: m.doku({ w: dok.width, h: dok.height, resim: dok, mip: true, tekrar: true, aniz: 8 }) };
    // malzeme dokularını ekran kartında üret
    const B = this.kalite === 'dusuk' ? 256 : 512, mal = m.doku({ w: B, h: B, dizi: G.KATMAN, mip: true, tekrar: true, aniz: this.kalite === 'dusuk' ? 4 : 16 }), f = gl.createFramebuffer(), pm = m.prog('malzeme', TAM_VS, G.MALZEME);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, B, B); gl.disable(gl.DEPTH_TEST);
    for (let k = 0; k < G.KATMAN; k++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, mal.t, 0, k); m.kullan(pm, { uK: k, uB: B }); m.tamEkran(); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); gl.deleteProgram(pm.p); m.p = null; m.mip(mal); this.d.mal = mal; ilerle(0.4);
    this.d.gok = m.doku({ w: 96, h: 48, ic: gl.RGBA16F, tip: gl.FLOAT, tekrarS: true }); this.d.cevre = m.doku({ w: 128, h: 64, ic: gl.RGBA16F, tip: gl.FLOAT, mip: true, tekrarS: true });
    const yak = { YAKIN_GOLGE: !!this.Q.yakin, GOLGE_IYI: this.kalite === 'yuksek' || this.kalite === 'ultra', TON: !m.hdr }, ic = { TON: !m.hdr, IC_MEKAN: true };
    this.p = { dunya: m.prog('dünya', G.DUNYA_VS, G.DUNYA_FS, yak), kisve: m.prog('kisve', G.KISVE_VS, G.KISVE_FS, yak), zemin: m.prog('zemin', G.ZEMIN_VS, G.ZEMIN_FS, yak), gok: m.prog('gök', G.GOK_VS, G.GOK_FS, { TON: !m.hdr }), golge: m.prog('gölge', G.GOLGE_DUNYA_VS, G.GOLGE_FS), kisGolge: m.prog('kisve-gölge', G.KISVE_VS, G.GOLGE_FS), mesa: m.prog('mesâ', G.DUNYA_VS, G.DUNYA_FS, ic), mesaZ: m.prog('mesâ-zemin', G.ZEMIN_VS, G.MESA_ZEMIN_FS, ic) };
    if (m.hdr) this.son = new SonIslem(m); ilerle(0.45); this.kalabalik = new Kalabalik(this, ins); if (typeof Kuslar !== 'undefined') this.kuslar = new Kuslar(this);
    await this.bekle(); this.matafKur(); ilerle(0.7); await this.bekle();
    for (const o of [this.p, this.kalabalik.p]) for (const k in o) { m.hazirla(o[k]); await this.bekle(); } ilerle(0.95);
    this.kalabalik.sayi(this.sec.kisi ?? this.Q.kisi); this.golgeKur(); this.boyutla(true); this.gokYenile(true); ilerle(1); return this;
  }
  bekle() { return new Promise(r => setTimeout(r, 0)); }
  isikAc(b) { const n = new DataView(b).getUint32(0, true), bas = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = {}; for (const k in bas) o[k] = new Uint8Array(b, 4 + n + bas[k][0], bas[k][1]); return o; }
  // geometri + pişmiş ışık → ekran kartı ağı
  agKur(L, ad, g, O) { L = L[ad]; if (L && L.length === g.P.length / 3 * 2) for (let i = 0; i < L.length / 2; i++) { g.M[i * 4 + 2] = L[i * 2]; g.M[i * 4 + 3] = L[i * 2 + 1]; } else if (L) console.warn('ışık verisi eski: ' + ad); if (O) { g.O = O; g.kanal = 2; } return this.m.ag(g); }
  diziKur(L, D, a, ad, g, v, yar, yuk, kay) { a[ad] = this.agKur(L, ad, g, v); D[ad] = { v, yar, yuk, kay, g: new Float32Array(v.length), n: 0 }; }
  matafKur() {
    const M = Mataf, y = M.yerlesim(), a = this.a = {}, L = this.isik.mataf, sn = Object.values(M.KOSE).map(k => [k[0], -k[1]]);
    for (const k of ['kabe', 'hatim', 'makam', 'uzak', 'koseler']) { const g = M[k](); if (k === 'hatim' || k === 'kabe') for (let i = 0; i < g.P.length; i += 3) if (g.P[i + 1] < 1.2) sn.push([g.P[i], g.P[i + 2]]); a[k] = this.agKur(L, k, g); } Yer.kur(sn, M.KENAR, M.BK); a.kisve = this.m.ag(M.kisve());
    this.dizi = {}; for (const [k, yar, yuk, kay] of [['revak', 4.2, 4, 2.3], ['binaA', 13, 12, 6.6], ['binaB', 13, 12, 6.6], ['minare', 46, 44, 0]]) this.diziKur(L, this.dizi, a, k, M[k](), y[k], yar, yuk, kay);
    this.d.zao = this.m.doku({ w: 256, h: 256, ic: this.m.gl.R8, fmt: this.m.gl.RED, veri: L.zemin, mip: true });
    this.uKen = new Float32Array(32); M.KENAR.forEach((k, i) => { let nx = -k.uz, nz = k.ux, u = nx * k.x + nz * k.z; if (u < 0) { nx = -nx; nz = -nz; u = -u; } this.uKen.set([nx, nz, u, 0], i * 4); });
  }
  // Safâ–Merve koridoru ilk girişte kurulur
  mesaKur() {
    if (this.b) return; const M = Mesa, y = M.yerlesim(), b = this.b = {}, L = this.isik.mesa, m = this.m, gl = m.gl, D = this.diziM = {};
    this.diziKur(L, D, b, 'goz', M.goz(), y.goz, 11.5, 4, 0); this.diziKur(L, D, b, 'gozU', M.goz(true), y.goz, 11.5, 4, 0); this.diziKur(L, D, b, 'orta', M.orta(), y.orta, 5.5, 3.5, 0); this.diziKur({}, D, b, 'yesil', M.yesil(), y.yesil, 9.5, 5, 0); this.diziKur({}, D, b, 'levha', M.levha(), y.levha, 13, 6, 0); this.diziKur(L, D, b, 'safa', M.uc(false), y.safa, 34, 8, 0); this.diziKur(L, D, b, 'merve', M.uc(true), y.merve, 34, 8, 0);
    const Z = new Uint8Array(64 * 64 * 2); let t = 0; [[L.zemin, 49, 0], [L.safaZ, 25, 20], [L.merveZ, 25, 40]].forEach(([v, w, y0]) => { for (let j = 0; j < 17; j++) for (let i = 0; i < w; i++) { const o = ((y0 + j) * 64 + i) * 2, q = (j * w + i) * 2; Z[o] = v[q]; Z[o + 1] = v[q + 1]; if (!y0) t += (v[q + 1] / 255) ** 2 / (49 * 17); } }); this.zeminO = t;
    this.d.zaoM = m.doku({ w: 64, h: 64, ic: gl.RG8, fmt: gl.RG, veri: Z }); this.d.yazi = this.yaziKur();
  }
  // tabela ve ayet yazıları (yazı tipi uygulamanın içindedir)
  yaziKur() {
    const t = document.createElement('canvas'); t.width = 1024; t.height = 1024; const c = t.getContext('2d'), F = this.sec.yazi || 'Amiri, "Traditional Arabic", serif'; c.fillStyle = '#000'; c.fillRect(0, 0, 1024, 1024); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; const yaz = (s, x, y, b, en, dir, ag = '') => { c.direction = dir; let p = b; do { c.font = `${ag} ${p}px ${F}`; p -= 2; } while (c.measureText(s).width > en && p > 10); c.fillText(s, x, y); };
    // doku alttan üste okunur: 1. çeyrek altta
    const B = 256, sat = i => B * i + B / 2; [['بداية الصفا', 'SAFA START'], ['بداية المروة', 'MARWA START']].forEach(([a, l], i) => { const y = 1024 - sat(i); yaz(a, 740, y - 8, 118, 470, 'rtl', 'bold'); yaz(l, 268, y, 76, 440, 'ltr', 'bold'); c.fillRect(498, y - 60, 5, 120); }); yaz('إِنَّ ٱلصَّفَا وَٱلۡمَرۡوَةَ مِن شَعَآئِرِ ٱللَّهِ', 512, 1024 - sat(2) - 6, 128, 930, 'rtl'); c.lineWidth = 5; c.strokeStyle = '#fff'; for (let i = 0; i < 3; i++) c.strokeRect(14, 1024 - B * (i + 1) + 14, 996, B - 28);
    return this.m.doku({ w: 1024, h: 1024, resim: t, ters: true, mip: true, aniz: 8 });
  }
  yerSec(yer) { if (this.yer === yer) return; this.yer = yer; if (yer === 'mesa') this.mesaKur(); this.gokT = 0; this.poz = 0; if (this.kalabalik) { this.kalabalik.temizle(); this.kalabalik.sayi(this.sec.kisi ?? this.Q.kisi); } this.gokYenile(true); }

  // ---------- Çizim hedefleri ----------
  golgeKur() { const m = this.m, q = this.Q; if (this.g0) m.sil(this.g0); if (this.g1) m.sil(this.g1); this.g0 = m.hedef({ w: q.golge, h: q.golge, golge: true }); this.g1 = m.hedef({ w: q.yakin || 16, h: q.yakin || 16, golge: true }); this.g0T = 0; m.hedefe(this.g1); }
  boyutla(zorla) {
    const t = this.tuval, q = this.Q, dpr = Math.min(window.devicePixelRatio || 1, 3), cw = t.clientWidth || 360, ch = t.clientHeight || 640; let k = dpr * q.olcek; const px = cw * ch * k * k; if (px > q.enCok) k *= Math.sqrt(q.enCok / px); k *= this.olcekK;
    const w = Math.max(64, Math.round(cw * k / 2) * 2), h = Math.max(64, Math.round(ch * k / 2) * 2); if (!zorla && this.w === w && this.h === h) return; this.w = w; this.h = h; t.width = w; t.height = h; const m = this.m;
    m.sil(this.hd); m.sil(this.ya); this.hd = this.ya = null;
    if (m.hdr) { this.hd = m.hedef({ w, h, hdr: true, derinlik: true, msaa: q.msaa }); if (this.hd.kotu) { m.sil(this.hd); this.hd = m.hedef({ w, h, hdr: true, derinlik: true }); } this.son.boyut(w, h, q.parlama); }
    else this.hd = m.hedef({ w, h, derinlik: true, msaa: q.msaa });
    if (q.yansima) this.ya = m.hedef({ w: Math.max(64, w * q.yansima | 0), h: Math.max(64, h * q.yansima | 0), hdr: true, derinlik: true, mip: true });
  }

  // ---------- Gün ışığı: Mekke'nin o anki saati ----------
  simdi() { return this.sabitSaat != null ? this.sabitSaat : Date.now() + this.saatFark; }
  gokYenile(zorla) {
    const t = this.simdi(), f = Math.abs(t - (this.gokT || 0)); if (zorla || f > 6e5) { this.gokIs = null; this.gokT = t; return this.gokKur(t, Gok.hesapla(t), zorla); }
    // saat ilerledikçe ışık yenilenir; hesap karelere bölünür, yürüyüş takılmaz
    if (!this.gokIs) { if (f < 45000) return; this.gokT = t; this.gokIs = Gok.adimla(t); } const bas = performance.now(); let a; do a = this.gokIs.next(); while (!a.done && performance.now() - bas < 3); if (a.done) { this.gokIs = null; this.gokKur(this.gokT, a.value); }
  }
  gokKur(t, h, zorla) {
    const m = this.m, gl = m.gl, g = h.gece, L = new Float32Array(24), k = (i, r, s) => L.set([r[0] * s, r[1] * s, r[2] * s], i * 3), d = new Date(t + 108e5); this.h0 = h; const sa = d.getUTCHours() % 12 + d.getUTCMinutes() / 60; this.saat = [sa / 12 * 2 * Math.PI, d.getUTCMinutes() / 60 * 2 * Math.PI]; this.lamba = L; this.g0T = 0;
    if (this.yer === 'mesa') { this.mesaIsik(h, k); if (!this.poz || zorla) this.poz = h.poz; return; }
    gl.bindTexture(gl.TEXTURE_2D, this.d.gok.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 96, 48, gl.RGBA, gl.FLOAT, h.gok); this.cevreYaz(h.cevre);
    k(0, [1, 0.86, 0.62], 0.125); k(1, [1, 0.93, 0.80], 0.9); k(2, [1, 0.74, 0.42], 0.75); k(3, [1, 0.97, 0.92], 0.05 + 42 * g); k(4, [0.35, 1, 0.55], 0.02 + 0.30 * g); k(5, [0.72, 1, 0.80], 0.004 + 0.10 * g); k(6, [1, 0.95, 0.9], 0.055 * g); k(7, [1, 0.80, 0.52], 0.030 * g);
    if (!this.poz || zorla) this.poz = h.poz;
  }
  cevreYaz(v) { const gl = this.m.gl; gl.bindTexture(gl.TEXTURE_2D, this.d.cevre.t); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, 64, gl.RGBA, gl.FLOAT, v); gl.generateMipmap(gl.TEXTURE_2D); }
  // koridorun ışığı: tavandaki lambalar, pencerelerden gelen gün ışığı, yansımalar için sade bir çevre
  mesaIsik(h, k) {
    const g = h.gece, guc = 1, E = new Float32Array(128 * 64 * 4), gun = 1 - g; for (let j = 0; j < 64; j++) { const v = Math.cos((j + 0.5) / 64 * Math.PI); for (let i = 0; i < 128; i++) { const a = (i + 0.5) / 128 * 2 * Math.PI, o = (j * 128 + i) * 4; let r, q = 1; if (v > 0.12) { const s = v > 0.35 ? 1 : 0.7, l = (i % 8 < 2 && j % 6 < 2 && v > 0.3) ? 5 : 0; r = 0.17 * s + l * 0.4; } else if (v > -0.12) { r = 0.13 + 0.16 * gun * Math.max(0, Math.abs(Math.cos(a)) - 0.5); q = 0.98; } else r = 0.20; E[o] = r; E[o + 1] = r * 0.93 * q; E[o + 2] = r * 0.83 * q; E[o + 3] = 1; } }
    this.cevreYaz(E); const S = new Float32Array(27); S[0] = 0.018; S[1] = 0.0175; S[2] = 0.0165; h.sh = S; h.gd = [0, -1, 0]; h.gR = [0, 0, 0]; const zem = 0.77 * (guc * this.zeminO + 0.018); h.poz = 0.86 / zem; h.bey = [1.0, 0.985, 0.985]; h.ufukR = [zem * 0.62, zem * 0.60, zem * 0.56];
    k(0, [1, 0.93, 0.82], guc); k(1, [1, 0.94, 0.84], 5.2); k(2, [1, 0.86, 0.66], 2.6); k(4, [0.1, 1, 0.3], 1.9); k(6, [0.98, 1, 1.03], 0.05 + 0.85 * Math.pow(gun, 0.6)); this.yesil = 0.42; this.kesit = Mesa.YESIL; this.icPoz = h.poz;
  }
  golgeCiz() {
    const h = this.h0, m = this.m, gl = m.gl; this.gunesVar = this.yer === 'mataf' && h.gd[1] > 0.01 && h.gR[0] > 0.01;
    if (this.g0T || !this.gunesVar) return; this.g0T = 1; const d = h.gd, V = Mat.bak([d[0] * 900, d[1] * 900, d[2] * 900], [0, 0, 0], Math.abs(d[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0]); this.uG0 = Mat.carp(Mat.orto(88, 88, 100, 1700), V);
    m.hedefe(this.g0); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); const u = { uVP: this.uG0 }; m.kullan(this.p.golge, u);
    for (const k of ['kabe', 'hatim', 'makam', 'uzak', 'koseler']) m.ciz(this.a[k]); for (const k in this.dizi) { const D = this.dizi[k]; if (D.n !== D.v.length / 8) { m.ornekle(this.a[k], D.v, 2, true); D.n = D.v.length / 8; } m.ciz(this.a[k]); }
    m.kullan(this.p.kisGolge, { uVP: this.uG0, uRuzgar: this.ruzgar, uZaman: this.zaman }); m.ciz(this.a.kisve); gl.disable(gl.POLYGON_OFFSET_FILL);
  }

  // ---------- Kamera ----------
  kamera() {
    const k = this.kam, en = this.w / this.h, fov = (k.fov || (en < 1 ? 73 : 55)) * Math.PI / 180, y = k.yon * Math.PI / 180, e = k.egim * Math.PI / 180, r = (k.yat || 0) * Math.PI / 180, f = [Math.sin(y) * Math.cos(e), Math.sin(e), -Math.cos(y) * Math.cos(e)], sg = [Math.cos(y), 0, Math.sin(y)], up = [sg[0] * Math.sin(r), Math.cos(r), sg[2] * Math.sin(r)];
    this.goz = [k.x, k.y, k.z]; this.V = Mat.bak(this.goz, [k.x + f[0], k.y + f[1], k.z + f[2]], up); this.P = Mat.pers(fov, en, 0.12, 1600, k.jx || 0, -(k.kay || 0) + (k.jy || 0)); this.VP = Mat.carp(this.P, this.V); this.tersVP = Mat.ters(this.VP); this.ileri = f;
  }
  // görüş alanı dışındaki yapı gözlerini ele
  ele() {
    const v = this.VP, D = []; for (let i = 0; i < 2; i++) for (const s of [1, -1]) { const p = [v[3] + s * v[i], v[7] + s * v[4 + i], v[11] + s * v[8 + i], v[15] + s * v[12 + i]], l = Math.hypot(p[0], p[1], p[2]); D.push(p.map(x => x / l)); }
    this.duzlem = D; const mesa = this.yer === 'mesa', L = mesa ? this.diziM : this.dizi, A = mesa ? this.b : this.a, kz = this.kam.z, Y = this.Q.goz;
    for (const k in L) { const d = L[k]; let n = 0; for (let i = 0; i < d.v.length; i += 8) { const x = d.v[i], z = d.v[i + 2], c = d.v[i + 4], s = d.v[i + 5]; let X, Z; if (mesa) { const uc = k === 'safa' || k === 'merve'; Z = z + c * (uc ? 12.5 : 3.12); X = uc || k === 'orta' || k === 'levha' ? 0 : c * 9.6; if (k === 'goz' || k === 'gozU') { const u = Math.abs(Z - kz) < Y; if (u !== (k === 'goz')) continue; } } else { const yx = d.kay * d.v[i + 3]; X = x + c * yx; Z = z - s * yx; } if (D.every(p => p[0] * X + p[1] * d.yuk + p[2] * Z + p[3] > -d.yar * (mesa ? 1.02 : 1.35))) { d.g.set(d.v.subarray(i, i + 8), n * 8); n++; } } this.m.ornekle(A[k], d.g.subarray(0, n * 8), 2, true); d.n = n; }
  }
  gorunur(x, y, z, r) { return this.duzlem.every(p => p[0] * x + p[1] * y + p[2] * z + p[3] > -r); }

  // ---------- Çizim ----------
  ortakU(goz) { const h = this.h0; return { uGoz: goz, uGunes: h.gd, uGunesR: this.gunesVar ? h.gR : [0, 0, 0], uSH: h.sh, uSis: h.ufukR, uGolgeB: [1 / this.Q.golge, 1 / (this.Q.yakin || 16), 0, this.gunesVar ? 1 : 0], uZaman: this.zaman, uGece: h.gece, tCevre: this.d.cevre, tG0: this.g0.derin, tG1: this.g1.derin, uG0: this.uG0 || Mat.kim(), uG1: this.uG1 || UZAK_G, uPoz: this.h0.bey.map(b => b * this.poz) }; }
  yapilar(VP, goz, yansi) {
    const m = this.m, gl = m.gl, O = this.ortakU(goz), a = this.a; gl.enable(gl.CULL_FACE); gl.frontFace(yansi ? gl.CW : gl.CCW);
    if (this.kalabalik) this.kalabalik.ciz(this, VP, O, yansi);
    if (this.yer === 'mesa') { const b = this.b; m.kullan(this.p.mesa, O, { uVP: VP, tMal: this.d.mal, tKis: this.d.yazi, uLamba: this.lamba, uSaat: this.saat, uYesil: this.yesil, uKesit: this.kesit }); m.ciz(b.goz); m.ciz(b.gozU); m.ciz(b.orta); m.ciz(b.yesil); m.ciz(b.levha); m.ciz(b.safa); m.ciz(b.merve); gl.disable(gl.CULL_FACE); return; }
    m.kullan(this.p.kisve, O, { uVP: VP, uRuzgar: this.ruzgar, tKis: this.d.kis, tDok: this.d.dok, uL: Mataf.DUVAR.map(d => d.L) }); gl.disable(gl.CULL_FACE); m.ciz(a.kisve); gl.enable(gl.CULL_FACE);
    m.kullan(this.p.dunya, O, { uVP: VP, tMal: this.d.mal, tKis: this.d.kis, uLamba: this.lamba, uSaat: this.saat, uYesil: 0, uKesit: [0, 0], uEzan: this.ezan * (1.3 + 2.2 * this.h0.gece) / this.poz });
    m.ciz(a.kabe); if (this.gorunur(-6, 1, -8, 9)) m.ciz(a.hatim); if (!yansi || this.gorunur(14.7, 1, -10.5, 3)) m.ciz(a.makam); m.ciz(a.revak); m.ciz(a.koseler); m.ciz(a.binaA); m.ciz(a.binaB); m.ciz(a.minare); if (!yansi || this.Q.yansima > 0.4) m.ciz(a.uzak);
    if (this.kuslar && !yansi) this.kuslar.ciz(this, VP, O); gl.disable(gl.CULL_FACE);
  }
  gokCiz(VP, ters, goz) { if (this.yer === 'mesa') return; const h = this.h0, m = this.m, gl = m.gl, O = this.ortakU(goz); gl.disable(gl.CULL_FACE); gl.depthMask(false); m.kullan(this.p.gok, O, { uTersVP: ters, tGok: this.d.gok, uAy: h.ad, uAyE: [h.ay.evre * Math.PI / 180, 0.02 + 0.22 * h.gece], uYildiz: [0.012 * h.gece, h.t / 864e5 * 6.2832 % 6.2832, 0] }); m.tamEkran(); gl.depthMask(true); }
  zeminCiz(VP, goz) {
    const m = this.m, gl = m.gl, O = this.ortakU(goz), Y = { uVP: VP, uY: 0, tMal: this.d.mal, tYan: this.ya ? this.ya.doku : this.d.cevre, uYan: this.ya ? 0.92 : 0, uEkran: [this.w, this.h], uLamba: this.lamba };
    if (this.yer === 'mesa') m.kullan(this.p.mesaZ, O, Y, { uAlan: [-Mesa.EN, -Mesa.BOY - Mesa.UCD, Mesa.EN, Mesa.UCD], tZao: this.d.zaoM, uYesil: this.yesil, uKesit: this.kesit, uOlcu: [Mesa.D, Mesa.EN, Mesa.BOY, Mesa.UCD] }); else m.kullan(this.p.zemin, O, Y, { uAlan: [-130, -130, 130, 130], tZao: this.d.zao, uIslak: this.islak, uKen: this.uKen });
    gl.disable(gl.CULL_FACE); gl.bindVertexArray(m.bosVao); gl.drawArrays(gl.TRIANGLES, 0, 6); m.cizim++;
  }
  kare(dt) {
    const m = this.m, gl = m.gl; dt = Math.min(dt, 0.1); this.zaman += dt; m.cizim = 0; m.ucgen = 0; this.gokYenile(); this.poz += (this.h0.poz - this.poz) * Math.min(1, dt * 1.5);
    this.golgeCiz(); this.kamera(); this.ele(); if (this.kalabalik) this.kalabalik.guncelle(this, dt); if (this.kuslar && this.yer === 'mataf') this.kuslar.guncelle(this, dt);
    if (this.kalabalik && this.Q.yakin && this.gunesVar) this.kalabalik.golge(this);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND);
    const g = this.goz; if (this.ya) { const VPy = Mat.carp(this.VP, AYNA), gy = [g[0], -g[1], g[2]]; m.hedefe(this.ya); this.yapilar(VPy, gy, true); this.gokCiz(VPy, Mat.ters(VPy), gy); m.mip(this.ya.doku); }
    m.hedefe(this.hd); this.yapilar(this.VP, g, false); this.zeminCiz(this.VP, g); if (this.kalabalik) this.kalabalik.leke(this); this.gokCiz(this.VP, this.tersVP, g);
    const ic = this.yer === 'mesa', gc = ic ? 0.4 : this.h0.gece; m.coz(this.hd); if (m.hdr) this.son.ciz(this.hd, { poz: this.h0.bey.map(b => b * this.poz * (this.pozE || 1)), zaman: this.zaman, esik: (ic ? 1.7 : 1.15) / this.poz, parlama: 0.045 + 0.035 * gc, gren: 0.012 + 0.014 * gc, koyu: 0.28, sicak: 0.006, cikis: this.cikis }); else { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.hd.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST); }
  }
}
