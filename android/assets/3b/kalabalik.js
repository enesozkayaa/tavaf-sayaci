'use strict';
// =============================================================
// KALABALIK - ihramlı insanlar: önceden hesaplanmış yürüyüş ve kumaş, birbirine ve sana çarpmadan akan topluluk
// =============================================================
const KisiGolge = (() => {
  const VS = `in vec3 aP; in vec4 aN; in vec2 aU; in vec4 aC,aM,iA,iB; uniform highp isampler2D tKonum; uniform highp sampler2D tKemik; uniform ivec3 uKlip; uniform vec3 uJ; uniform mat4 uVP;
  out vec3 vP,vN,vY; out vec2 vU; out float vA; flat out float vK,vS,vE,vD;
  vec3 oct(int w){ vec2 e=vec2(float(w&255),float((w>>8)&255))/127.5-1.; vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); float t=max(-n.z,0.); n.x+=n.x>=0.?-t:t; n.y+=n.y>=0.?-t:t; return n; }
  vec4 kem(int i,int a,int b,float k){ return mix(texelFetch(tKemik,ivec2(i,a),0),texelFetch(tKemik,ivec2(i,b),0),k); }
  vec3 rx(vec3 v,float a){ float c=cos(a),s=sin(a); return vec3(v.x,v.y*c+v.z*s,-v.y*s+v.z*c); }
  vec3 ry(vec3 v,float a){ float c=cos(a),s=sin(a); return vec3(v.x*c+v.z*s,v.y,-v.x*s+v.z*c); }
  void main(){ int F=uKlip.z,a=int(iB.x)%F,b=(a+1)%F; float k=fract(iB.x); vec3 p,n;
  #ifdef BAS
    vec4 r0=kem(0,a,b,k),r1=kem(1,a,b,k),r2=kem(2,a,b,k); vec3 q=ry(aP-uJ,iB.y*.30); vec3 m=ry(aN.xyz,iB.y*.30); p=vec3(dot(r0.xyz,q)+r0.w,dot(r1.xyz,q)+r1.w,dot(r2.xyz,q)+r2.w); n=vec3(dot(r0.xyz,m),dot(r1.xyz,m),dot(r2.xyz,m)); vY=aP; p=ry(p,iB.y); n=ry(n,iB.y);
  #else
    int x=gl_VertexID%uKlip.x,y=gl_VertexID/uKlip.x; ivec4 A=texelFetch(tKonum,ivec2(x,a*uKlip.y+y),0),B=texelFetch(tKonum,ivec2(x,b*uKlip.y+y),0); p=mix(vec3(A.xyz),vec3(B.xyz),k)/8000.; n=mix(oct(A.w),oct(B.w),k); vY=p; if(floor(aC.x*255.+.5)==5.) p.xz*=1.-.20*smoothstep(.60,.80,p.y);      // etek başörtüsünün altında kalsın
    if(iB.z>.001){ vec3 S=kem(3,a,b,k).xyz,E=kem(4,a,b,k).xyz; float e=iB.z*.80*aM.y,w=iB.z*1.90*aM.x; p=rx(p-E,e)+E; n=rx(n,e); p=rx(p-S,w)+S; n=rx(n,w); }
    float t=iB.y*smoothstep(.92,1.46,vY.y); p=ry(p,t); n=ry(n,t);
  #endif
    p*=abs(iA.w); vD=iA.w<0.?1.:0.; vS=fract(iB.w); vE=floor(iB.w); vP=ry(p,iA.z)+vec3(iA.x,0.,iA.y); vN=ry(n,iA.z); vU=aU; vK=floor(aC.x*255.+.5); vA=aC.y; gl_Position=uVP*vec4(vP,1.); }`;
  const FS = Golgeleme.ORTAK + Golgeleme.CIKIS + `in vec3 vP,vN,vY; in vec2 vU; in float vA; flat in float vK,vS,vE,vD; out vec4 o; uniform sampler2DArray tMal; uniform vec3 uDost[16]; uniform vec3 uLamba[8]; uniform float uYesil; uniform vec2 uKesit;
  vec3 sec(float h){ return h<.30?vec3(.50,.315,.225):h<.60?vec3(.405,.240,.158):h<.85?vec3(.270,.150,.094):vec3(.110,.060,.042); }
  void main(){ vec3 N=dot(vN,vN)>1e-5?normalize(vN):vec3(0.,1.,0.),V=normalize(uGoz-vP); if(!gl_FrontFacing) N=-N; float pur=.86,ao=vA,h2=h1(vS*917.3+3.1),h3=h1(vS*531.7+1.7); vec3 ten=sec(h1(vS*311.9)),alb=ten,ek=vec3(0.); float uz=length(uGoz-vP);
  #ifdef BAS
    vec3 sac=vE>=3.?vec3(.42,.41,.39)*(.6+.6*h2):h2<.55?vec3(.020,.016,.014):h2<.75?vec3(.050,.030,.019):vec3(.25,.24,.23);
    if(vK<.5){ vec3 y=vY; float yan=abs(y.x); alb*=.93+.14*h1(dot(floor(y*260.),vec3(1.,57.,113.))); pur=.60;
      float dud=length(vec3(y.x/.0265,(y.y-1.6365)/.0078,(y.z-.090)/.022)); alb=mix(alb*vec3(.88,.58,.54),alb,smoothstep(.75,1.05,dud));
      float yanak=length(vec3((yan-.045)/.024,(y.y-1.668)/.020,(y.z-.066)/.03)); alb*=mix(vec3(1.06,.90,.86),vec3(1.),smoothstep(.2,1.1,yanak));
      float kas=smoothstep(.0062,.0036,abs(y.y-(1.7145-.10*max(yan-.036,0.)+.05*(yan-.02))))*smoothstep(.010,.016,yan)*smoothstep(.054,.044,yan)*step(.045,y.z); alb=mix(alb,sac*1.1+ten*.06,kas*.86);
      float goz=length(vec2((yan-.0318)/.021,(y.y-1.6955)/.0125)); if(y.z>.03) alb*=mix(.70,1.,smoothstep(.5,1.25,goz));
      if(vE<4.){ float sak=smoothstep(1.678,1.655,y.y+max(0.,.012-abs(yan-.030))*.3)*smoothstep(.0,.045,y.z)*smoothstep(1.575,1.600,y.y)*smoothstep(.65,1.2,dud); alb=mix(alb,alb*.62+sac*.12,sak*.62); }
      ek=ten*vec3(.9,.28,.16)*.10; }
    else if(vK<2.5){ alb=sac*(.75+.5*h1(floor(vY.x*900.)+floor(vY.z*700.)*7.)); pur=.62; }
    else { vec3 c=vec3(sign(vY.x)*.0318,1.6955,.0705),d=normalize(vY-c); float g=d.z; alb=g>.972?vec3(.004):g>.885?vec3(.085,.040,.018):vec3(.52,.48,.45); pur=.10; ao*=.75; }
  #else
    if(vK<.5){ alb*=.95+.10*h1(dot(floor(vY*180.),vec3(1.,57.,113.))); pur=.66; ek=ten*vec3(.9,.28,.16)*.08; }
    else if(vK<1.5){ alb=vec3(.80,.795,.775)*(.95+.06*h3); if(uz<9.){ vec4 m=texture(tMal,vec3(vU*3.2,10.)); vec3 n=vec3((m.xy*2.-1.)*smoothstep(9.,4.,uz),0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy))); if(dot(n.xy,n.xy)>1e-5){ vec3 y=normalize(teget(N,vP,vU)*n); if(dot(y,N)>.05) N=y; } alb*=mix(1.,m.z*2.,smoothstep(9.,4.,uz)); } pur=.96; }
    else { float r=fract(vS*77.7); vec3 a=r<.34?vec3(.74,.73,.71):r<.56?vec3(.018,.018,.021):r<.68?vec3(.52,.42,.31):r<.80?vec3(.05,.07,.12):r<.90?vec3(.28,.27,.27):vec3(.20,.13,.10); float r2=fract(vS*191.3); alb=vK<4.5||r2<.55?a:vec3(.020,.020,.024); pur=.88; if(vK>5.5) alb*=.85; else if(uz<7.){ vec4 m=texture(tMal,vec3(vU*7.,10.)); alb*=mix(1.,.85+.3*m.z,smoothstep(7.,3.,uz)); } }      // ayak: etekle aynı renk çorap
    if(vD>.5&&vK>.5) alb=uDost[int(vS*15.99)]*(vK<5.5?1.:.55);      // arkadaşın kendi rengi
  #endif
    vec3 lam=vec3(0.);
  #ifdef IC_MEKAN
    lam=uLamba[0]*mix(.24,.88,N.y*.5+.5)*(.25+.75*ao); float yz=smoothstep(uKesit.x-3.,uKesit.x+3.,-vP.z)*smoothstep(uKesit.y+3.,uKesit.y-3.,-vP.z); lam+=vec3(.03,.62,.17)*uYesil*yz*(.25+.75*max(N.y,0.));
  #endif
    vec3 c=isikla(vP,N,V,alb,pur,0.,ao,lam); vec3 I=max(sh(N),0.); c+=ek*I*ao; if(uGunesR.r>1e-4){ float w=dot(N,uGunes); c+=ek*uGunesR*max(0.,.35-abs(w-.05))*.5*golge(vP+N*.02,N); }
    float nv=max(dot(N,V),0.); if(vK>.5&&vK<1.5) c+=alb*(I+lam)*ao*pow(1.-nv,3.)*.30; vec3 ust=(alb+.05)*(I+lam+uGunesR)*1.5; c=clamp(c,ust*.02,ust); o=CIK(sisle(c,vP)); }`;
  const LEKE_VS = `in vec4 iA; uniform mat4 uVP; out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*2.-1.; vU=p; gl_Position=uVP*vec4(iA.x+p.x*.62,.006,iA.y+p.y*.62,1.); }`;
  const LEKE_FS = `in vec2 vU; out vec4 o; void main(){ float r=dot(vU,vU),k=exp(-r*9.)*.52+exp(-r*3.2)*.26; k*=smoothstep(1.,.6,r); o=vec4(vec3(1.-k),1.); }`;
  return { VS, FS, LEKE_VS, LEKE_FS };
})();

class Kalabalik {
  constructor(S, b) {
    const m = S.m, gl = m.gl, dv = new DataView(b), n0 = dv.getUint32(0, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n0))), B0 = 4 + n0, al = (T, [o, n]) => new T(b, B0 + o, n); this.S = S; this.L = []; this.J = H.J;
    const lodAg = d => { const I = d.lod.map(l => al(Uint16Array, l)), t = new Uint16Array(I.reduce((s, a) => s + a.length, 0)); let o = 0; const lod = I.map(a => { t.set(a, o); const r = [o, a.length]; o += a.length; return r; }); return { I: t, lod }; };
    // sıkıştırılmış köşe yerlerini aç: [köşe][kare] sırasındaki farklar → kare kare dokuya
    const ac = (v, n, F, W, y) => { const E = new Int16Array(W * y * F * 4), T = v.length / 2; let q = 0; for (let e = 0; e < 4; e++) { let ilk = 0; for (let i = 0; i < n; i++) { let p1 = 0, p2 = 0; for (let f = 0; f < F; f++) { const z = v[q] | (v[T + q] << 8); q++; let a; if (e === 3) a = z; else { const d = (z >>> 1) ^ -(z & 1); a = d + (f > 1 ? 2 * p1 - p2 : f ? p1 : ilk); if (!f) ilk = a; p2 = p1; p1 = a; } E[(f * W * y + i) * 4 + e] = a; } } } return E; };
    this.tip = H.tip.map(t => {
      const { I, lod } = lodAg(t), U = Float32Array.from(al(Int16Array, t.U), v => v / 4000), C0 = al(Uint8Array, t.C), W = 1024, y = Math.ceil(t.n / W);
      const klip = {}; for (const k of t.klip) { const E = ac(al(Uint8Array, k.D), t.n, k.kare, W, y), C = C0.slice(), ao = al(Uint8Array, k.ao); for (let i = 0; i < t.n; i++) C[i * 4 + 1] = ao[i]; const a = m.ag({ P: new Float32Array(3), U, C, M: al(Uint8Array, t.M), I }); m.ornekle(a, new Float32Array(8), 2, true); gl.bindVertexArray(a.vao); gl.disableVertexAttribArray(0); gl.bindVertexArray(null); klip[k.ad] = { ad: k.ad, a, T: k.T, L: k.L, kare: k.kare, doku: m.doku({ w: W, h: y * k.kare, ic: gl.RGBA16I, fmt: gl.RGBA_INTEGER, tip: gl.SHORT, veri: E, suz: 'yakin' }), kemik: m.doku({ w: 5, h: k.kare, ic: gl.RGBA32F, tip: gl.FLOAT, veri: al(Float32Array, k.kemik), suz: 'yakin' }), u: [W, y, k.kare] }; }
      return { ad: t.ad, lod, klip };
    });
    this.baslar = H.baslar.map(t => { const { I, lod } = lodAg(t), Q = al(Int16Array, t.P), P = new Float32Array(t.n * 3), N = new Int8Array(t.n * 4); for (let i = 0; i < t.n; i++) { for (let e = 0; e < 3; e++) P[i * 3 + e] = Q[i * 4 + e] / 8000; const w = Q[i * 4 + 3]; let x = (w & 255) / 127.5 - 1, y = ((w >> 8) & 255) / 127.5 - 1; const z = 1 - Math.abs(x) - Math.abs(y), q = Math.max(-z, 0); x += x >= 0 ? -q : q; y += y >= 0 ? -q : q; const l = 127 / Math.hypot(x, y, z); N[i * 4] = x * l; N[i * 4 + 1] = y * l; N[i * 4 + 2] = z * l; } const a = m.ag({ P, N, C: al(Uint8Array, t.C), I }); m.ornekle(a, new Float32Array(8), 2, true); return { ad: t.ad, kadin: t.kadin, a, lod }; });
    const Q = { YAKIN_GOLGE: !!S.Q.yakin, GOLGE_IYI: S.kalite === 'yuksek' || S.kalite === 'ultra', TON: !m.hdr }, K = KisiGolge, dar = { ...Q, IC_MEKAN: true };
    this.p = { govde: m.prog('kişi', K.VS, K.FS, Q), bas: m.prog('kişi-baş', K.VS, K.FS, { ...Q, BAS: true }), govdeI: m.prog('kişi-iç', K.VS, K.FS, dar), basI: m.prog('kişi-baş-iç', K.VS, K.FS, { ...dar, BAS: true }), golge: m.prog('kişi-gölge', K.VS, Golgeleme.GOLGE_FS), golgeB: m.prog('kişi-gölge-baş', K.VS, Golgeleme.GOLGE_FS, { BAS: true }), leke: m.prog('leke', K.LEKE_VS, K.LEKE_FS) };
    this.kova = {}; this.tam = new Float32Array(8 * 1024); this.lekeA = { vao: gl.createVertexArray(), say: 4, tampon: [], ornek: 0 }; m.ornekle(this.lekeA, new Float32Array(8), 2, true); this.g = { b: new Int32Array(128 * 128), s: new Int32Array(1024) }; this.t = 0; this.ben = null; this.acik = true; let q = 20261230; this.r = () => { q = (q * 48271) % 2147483647; return q / 2147483647; };
  }
  sayi(n) { while (this.L.length < n) this.L.push(this.yeni(this.L.length)); this.L.length = n; }
  temizle() { this.L.length = 0; }
  yeni(no) {
    const r = this.r, kadin = r() < 0.36, tip = kadin ? 2 : r() < 0.55 ? 0 : 1, bs = kadin ? 4 + (r() < 0.25 ? 1 : 0) : Math.min(3, r() * 4 | 0), a = { no, tip, bas: bs, tohum: r() * 0.98 + 0.01, boy: (kadin ? 0.885 : 0.945) + (r() - 0.5) * 0.09, hk: 0.78 + 0.42 * r(), x: 0, z: 0, yaw: 0, v: 0, faz: r() * 24, don: 0, kol: 0, sx: 0, sz: 0, durgun: null, d0: 0, selam: r() < 0.85, bak: 0, bakH: 0, bakT: r() * 4, yon: 1 };
    if (this.S.yer === 'mesa') this.mesaYer(a, true); else {
      if (no % 9 === 4) { const i = (no / 9) | 0, sr = i % 3, su = ((i / 3) | 0), y = 50.9 + ((su % 2 ? -1 : 1) * Math.ceil(su / 2) * 0.95 + (r() - 0.5) * 0.25) / 27 * 57.3, R = 25.2 + sr * 1.45 + (r() - 0.5) * 0.2, w = y * Math.PI / 180; a.x = Math.sin(w) * R; a.z = -Math.cos(w) * R; a.yaw = Math.atan2(-a.x, -a.z); a.durgun = tip === 0 || r() < 0.35 ? 'd' : 'n'; }
      else { a.d0 = 0.9 + 17 * Math.pow(r(), 1.25); const w = r() * 6.2832; let R = 8; const dx = Math.sin(w), dz = -Math.cos(w); while (Yer.engel(dx * R, dz * R).d < a.d0) R += 0.25; a.x = dx * R; a.z = dz * R; }
    } return a;
  }
  // --- Safâ–Merve: iki yönlü akış; sağdan gidilir, yeşil ışıkta erkekler hızlanır ---
  mesaYer(a) {
    const r = this.r, k = this.S.kam, M = Mesa; a.yon = r() < 0.5 ? 1 : -1; a.q = 1.7 + r() * 13.4;
    if (a.no % 7 === 3) { const mv = r() < 0.5, h = (mv ? -156.8 : -53.7) * Math.PI / 180; a.durgun = 'd'; a.x = (r() - 0.5) * 30; const d = 2 + r() * 9; a.z = mv ? -M.BOY - d : d; a.yaw = Math.atan2(Math.sin(h), -Math.cos(h)) + (r() - 0.5) * 0.3; }
    else { a.x = a.yon * a.q; a.z = Math.max(-M.BOY - 1, Math.min(1, k.z + (r() - 0.5) * 150)); }
  }
  mesaAdim(a, S, dt) {
    const M = Mesa, k = S.kam, s = -a.z, er = a.tip < 2, zon = s > M.YESIL[0] - 1 && s < M.YESIL[1] + 1, kos = er && zon, hz = kos ? 2.15 + a.hk * 0.45 : a.hk * 1.12; a.kosu = (a.kosu || 0) + ((kos ? 1 : 0) - (a.kosu || 0)) * Math.min(1, dt * 3);
    if (a.yon > 0 && s > M.BOY + 2 + a.q * 0.35) a.yon = -1; else if (a.yon < 0 && s < -2 - a.q * 0.35) a.yon = 1; const uc = s < 1 || s > M.BOY - 1; let vx = Math.max(-1, Math.min(1, (a.yon * a.q - a.x) * 0.6)) * (uc ? 1 : 0.35), vz = a.yon > 0 ? -hz : hz; if (uc && Math.abs(a.yon * a.q - a.x) > 2) vz *= 0.25;
    if (Math.abs(a.x) < 0.9 && !uc) a.x = 0.9 * Math.sign(a.x || 1); const ax = Math.abs(a.x); if (ax > 15.4) a.x -= Math.sign(a.x) * (ax - 15.4); const d = a.z - k.z; if (Math.abs(d) > 78) { const y = !this.acik || Math.abs(d) > 95 ? k.z + (this.r() - 0.5) * 150 : k.z - Math.sign(d) * 76; if (y < 1 && y > -M.BOY - 1) { a.z = y; a.x = a.yon * a.q; a.vx = 0; } }
    a.don += (0.1 * Math.sin(this.t * 0.3 + a.no) - a.don) * Math.min(1, dt * 2); a.kol = 0; return { vx, vz, kos: a.kosu > 0.5 };
  }
  // kalabalığın hareketi: her insan kendi yolunda ve hızında yürür, önündekine ve sana çarpmaz
  guncelle(S, dt) {
    this.t += dt; const L = this.L, k = S.kam, g = this.g, n = L.length, B = g.b, N = 128, h = 1.1; dt = Math.min(dt, 0.05); B.fill(0); if (g.s.length < n + 1) g.s = new Int32Array(n + 64);
    const goz = (x, z) => ((Math.floor(z / h) & 127) * N + (Math.floor(x / h) & 127)); for (let i = 0; i < n; i++) { const a = L[i], c = goz(a.x, a.z); g.s[i] = B[c]; B[c] = i + 1; a.sx = a.sz = 0; }
    for (let i = 0; i < n; i++) { const a = L[i]; for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (let q = B[goz(a.x + u * h, a.z + v * h)]; q; q = g.s[q - 1]) { const j = q - 1; if (j <= i) continue; const b = L[j], dx = a.x - b.x, dz = a.z - b.z, d2 = dx * dx + dz * dz; if (d2 > 0.62 || d2 < 1e-8) continue; const d = Math.sqrt(d2), f = (0.787 - d) * 1.6, X = dx / d * f, Z = dz / d * f; a.sx += X; a.sz += Z; b.sx -= X; b.sz -= Z; if (d < 0.66) { const q = (0.66 - d) * 0.3; a.x += dx / d * q; a.z += dz / d * q; b.x -= dx / d * q; b.z -= dz / d * q; } } }      // kimse kimsenin içinden geçmez
    const fx = Math.sin(k.yon * Math.PI / 180), fz = -Math.cos(k.yon * Math.PI / 180), mesa = S.yer === 'mesa', R = k.ferah || 2.7, R0 = Math.max(0.95, R * 0.72 - 1.0);      // R: önünde bırakılan boşluk, R0: bundan yakına kimse gelmez
    for (const a of L) {
      const T = this.tip[a.tip], dx = a.x - k.x, dz = a.z - k.z, d = Math.hypot(dx, dz); let kx = 0, kz = 0; if (d < R && d > 1e-4) { const f = (R - d) / R, on = dx * fx + dz * fz, yn = -dx * fz + dz * fx; kx = dx / d * f * 1.6; kz = dz / d * f * 1.6; if (on > 0 && Math.abs(yn) < 0.8) { const s = yn < 0 ? -1 : 1; kx += -fz * s * f * 0.9; kz += fx * s * f * 0.9; } if (d < R0) { a.x += dx / d * (R0 - d); a.z += dz / d * (R0 - d); } }
      if (a.durgun) { a.v = 0; a.don += (0 - a.don) * Math.min(1, dt * 3); continue; }
      let vx, vz, kos = 0; if (mesa) { const o = this.mesaAdim(a, S, dt); vx = o.vx; vz = o.vz; kos = o.kos; }
      else { const e = Yer.engel(a.x, a.z), hz = a.hk * (a.tip === 2 ? 0.92 : 1), vr = Math.max(-0.35, Math.min(0.35, (a.d0 - e.d) * 0.5)); vx = e.nz * hz + e.nx * vr; vz = -e.nx * hz + e.nz * vr; if (e.d < 0.45) { a.x += e.nx * (0.45 - e.d); a.z += e.nz * (0.45 - e.d); } const M = Mataf.MAKAM, mx = a.x - M.x, mz = a.z - M.z, md = Math.hypot(mx, mz); if (md < 2.3) { vx += mx / md * (2.3 - md) * 1.4; vz += mz / md * (2.3 - md) * 1.4; }
        let f = Yer.faz(a.x, a.z); if (f > 180) f -= 360; const yk = a.selam ? smoo(-17, -7, f) * (1 - smoo(5, 15, f)) : 0; a.kol += (yk * (a.tip === 2 ? 0 : a.tip === 1 ? 0.78 : 1) - a.kol) * Math.min(1, dt * 3.2); a.bakT -= dt; if (a.bakT < 0) { a.bakT = 2 + this.r() * 5; a.bakH = this.r() < 0.45 ? 0.15 + this.r() * 0.5 : (this.r() - 0.5) * 0.3; } a.bak += (a.bakH - a.bak) * Math.min(1, dt * 1.8); a.don += (yk * 1.12 + (1 - yk) * a.bak * 0.5 - a.don) * Math.min(1, dt * 3); }
      vx += Math.max(-0.7, Math.min(0.7, a.sx)) + kx; vz += Math.max(-0.7, Math.min(0.7, a.sz)) + kz; const s = Math.hypot(vx, vz), en = kos ? 3.2 : 1.45; if (s > en) { vx *= en / s; vz *= en / s; } a.vx = (a.vx || 0) + (vx - (a.vx || 0)) * Math.min(1, dt * 4); a.vz = (a.vz || 0) + (vz - (a.vz || 0)) * Math.min(1, dt * 4); a.x += a.vx * dt; a.z += a.vz * dt; a.v = Math.hypot(a.vx, a.vz);
      if (a.v > 0.12) { const y = Math.atan2(a.vx, a.vz); let f = y - a.yaw; f = Math.atan2(Math.sin(f), Math.cos(f)); a.yaw += f * Math.min(1, dt * 5); } a.klip = kos && T.klip.k ? 'k' : 'y'; const K = T.klip[a.klip]; a.faz = (a.faz + a.v * dt / (K.L * a.boy) * K.kare) % K.kare;
    }
    // arkadaşının içinden de geçilmez
    if (this.dost) for (const b of this.dost) for (const a of L) { const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); if (d < 0.8 && d > 1e-4) { a.x += dx / d * (0.8 - d); a.z += dz / d * (0.8 - d); } }
    // çizim kovaları
    for (const q in this.kova) this.kova[q].n = 0; const Z = { dusuk: [0, 8], orta: [4.5, 14], yuksek: [8, 24], ultra: [15, 48] }[S.kalite] || [5, 15], ekle = (ad, a, kl, f) => { let q = this.kova[ad]; if (!q) q = this.kova[ad] = { v: new Float32Array(8 * 64), n: 0 }; if ((q.n + 1) * 8 > q.v.length) { const y = new Float32Array(q.v.length * 2); y.set(q.v); q.v = y; } q.v.set([a.x, a.z, a.yaw, a.boy, f, a.don, a.kol, a.tohum + a.bas % 4 + (a.tip === 2 ? 4 : 0)], q.n * 8); q.n++; };
    const lek = this.kova.leke || (this.kova.leke = { v: new Float32Array(8 * 64), n: 0 }); if (!this.acik) return;
    for (const a of L) {
      const d = Math.hypot(a.x - k.x, a.z - k.z), kl = a.durgun || a.klip || 'y', l = d < Z[0] ? 0 : d < Z[1] ? 1 : 2, f = a.durgun ? 0 : a.faz; if (S.gorunur(a.x, 0.9, a.z, 1.2)) { ekle('g' + a.tip + kl + l, a, kl, f); ekle('b' + a.bas + '.' + a.tip + kl + l, a, kl, f); if (d < 30) ekle('leke', a, kl, f); }
      if (S.ya && S.gorunur(a.x, -0.9, a.z, 1.2)) { const y = Math.min(2, l + 1); ekle('yg' + a.tip + kl + y, a, kl, f); if (d < 14) ekle('yb' + a.bas + '.' + a.tip + kl + y, a, kl, f); } if (d < 15 && S.Q.yakin) { const y = d < 7 ? 1 : 2; ekle('sg' + a.tip + kl + y, a, kl, f); ekle('sb' + a.bas + '.' + a.tip + kl + y, a, kl, f); }
    }
    if (this.dost) for (const a of this.dost) { const d = Math.hypot(a.x - k.x, a.z - k.z), l = d < Z[0] ? 0 : d < Z[1] ? 1 : 2; if (d < 0.7 || !S.gorunur(a.x, 0.9, a.z, 1.2)) continue; ekle('g' + a.tip + a.klip + l, a, a.klip, a.faz); ekle('b' + a.bas + '.' + a.tip + a.klip + l, a, a.klip, a.faz); if (d < 30) ekle('leke', a, a.klip, a.faz); if (d < 15 && S.Q.yakin) { const y = d < 7 ? 1 : 2; ekle('sg' + a.tip + a.klip + y, a, a.klip, a.faz); ekle('sb' + a.bas + '.' + a.tip + a.klip + y, a, a.klip, a.faz); } }
    if (this.ben) { const a = this.ben, l = S.kalite === 'dusuk' ? 1 : 0; ekle('g' + a.tip + a.klip + l, a, a.klip, a.faz); ekle('leke', a, a.klip, a.faz); if (S.Q.yakin) { ekle('sg' + a.tip + a.klip + 1, a, a.klip, a.faz); ekle('sb' + a.bas + '.' + a.tip + a.klip + 1, a, a.klip, a.faz); } }
  }
  kovaCiz(m, on, prG, prB, ortak) {
    for (const ad in this.kova) { const q = this.kova[ad]; if (!q.n || !ad.startsWith(on)) continue; const r = ad.slice(on.length), gv = r[0] === 'g', bs = r[0] === 'b'; if (!gv && !bs) continue; if (on === '' && ad === 'leke') continue; const l = +r[r.length - 1], kl = r[r.length - 2], ti = +r[r.length - 3], T = this.tip[ti], K = T.klip[kl], X = gv ? T : this.baslar[+r.slice(1, r.indexOf('.'))], [bas, n] = X.lod[l]; if (!n || !K) continue; m.kullan(gv ? prG : prB, ortak, { tKonum: K.doku, tKemik: K.kemik, uKlip: K.u, uJ: this.J }); const A = gv ? K.a : X.a; m.ornekle(A, q.v.subarray(0, q.n * 8), 2, true); m.ciz(A, q.n, bas, n); }
  }
  ciz(S, VP, O, yansi) { const m = S.m, gl = m.gl, ic = S.yer === 'mesa'; gl.disable(gl.CULL_FACE); this.kovaCiz(m, yansi ? 'y' : '', ic ? this.p.govdeI : this.p.govde, ic ? this.p.basI : this.p.bas, { ...O, uVP: VP, tMal: S.d.mal, uLamba: S.lamba, uYesil: S.yesil || 0, uKesit: S.kesit || [0, 0], uDost: Kalabalik.DOST }); gl.enable(gl.CULL_FACE); }
  golge(S) {
    const m = S.m, gl = m.gl, d = S.h0.gd, k = S.kam, R = 13, y = k.yon * Math.PI / 180, res = S.Q.yakin; let cx = k.x + Math.sin(y) * 7, cz = k.z - Math.cos(y) * 7; const ad = 2 * R / res * 8; cx = Math.round(cx / ad) * ad; cz = Math.round(cz / ad) * ad; const V = Mat.bak([cx + d[0] * 60, d[1] * 60, cz + d[2] * 60], [cx, 0, cz], Math.abs(d[1]) > 0.98 ? [0, 0, 1] : [0, 1, 0]); S.uG1 = Mat.carp(Mat.orto(R, R, 20, 100), V);
    m.hedefe(S.g1); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 2); this.kovaCiz(m, 's', this.p.golge, this.p.golgeB, { uVP: S.uG1 }); gl.disable(gl.POLYGON_OFFSET_FILL);
  }
  leke(S) { const q = this.kova.leke; if (!q || !q.n) return; const m = S.m, gl = m.gl; m.kullan(this.p.leke, { uVP: S.VP }); m.ornekle(this.lekeA, q.v.subarray(0, q.n * 8), 2, true); gl.enable(gl.BLEND); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); gl.depthMask(false); gl.bindVertexArray(this.lekeA.vao); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, q.n); m.cizim++; gl.disable(gl.BLEND); gl.depthMask(true); }
}
const smoo = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// Arkadaşların renkleri (ekrandaki oklar ve haritadaki noktalarla aynı): sRGB → doğrusal
Kalabalik.DOST = new Float32Array(48); if (typeof DOST_RENK !== 'undefined') Kalabalik.DOST.set(DOST_RENK.flatMap(r => [1, 3, 5].map(i => Math.pow(parseInt(r.slice(i, i + 2), 16) / 255, 2.2))));
