'use strict';
// =============================================================
// KUŞLAR - avlunun üstünde dolanan güvercin sürüsü (kanat çırpar, süzülür, dönerken yana yatar)
// =============================================================
class Kuslar {
  constructor(S, n = 34) {
    const m = S.m, P = [], N = [], C = [], M = [], I = [], k = (x, y, z, u, c, w) => { P.push(x, y, z); N.push(0, u ? 127 : 90, 0, 0); C.push(c[0], c[1], c[2], 200); M.push(w, 0, 0, 0); return P.length / 3 - 1; }, gri = [150, 152, 158], koyu = [96, 98, 104], ak = [205, 205, 203];
    // gövde: burun, sırt, karın, kuyruk
    const b = k(0, 0, -0.17, 1, koyu, 0), sl = k(-0.045, 0, -0.03, 1, gri, 0), sg = k(0.045, 0, -0.03, 1, gri, 0), us = k(0, 0.045, -0.04, 1, gri, 0), al = k(0, -0.05, -0.02, 0, ak, 0), ar = k(0, 0, 0.12, 1, gri, 0), k1 = k(-0.06, 0, 0.24, 1, koyu, 0), k2 = k(0.06, 0, 0.24, 1, koyu, 0); I.push(b, sl, us, b, us, sg, b, al, sl, b, sg, al, us, sl, ar, us, ar, sg, al, ar, sl, al, sg, ar, ar, k1, k2);
    // kanatlar: dirsek ve uç ayrı ayrı bükülür
    for (const s of [-1, 1]) { const a = k(s * 0.03, 0.015, -0.09, 1, gri, 0), d = k(s * 0.03, 0.015, 0.05, 1, gri, 0), e = k(s * 0.17, 0.02, -0.12, 1, ak, 128), f = k(s * 0.16, 0.02, 0.05, 1, gri, 128), g = k(s * 0.36, 0.02, -0.03, 1, koyu, 255), h = k(s * 0.27, 0.02, 0.06, 1, koyu, 200); I.push(a, d, f, a, f, e, e, f, h, e, h, g); }
    this.a = m.ag({ P: new Float32Array(P), N: Int8Array.from(N), C: Uint8Array.from(C), M: Uint8Array.from(M), I: Uint16Array.from(I) });
    this.p = m.prog('kuş', `in vec3 aP; in vec4 aC,aM,iA,iB; uniform mat4 uVP; out vec3 vP,vR; out float vH;
    void main(){ float w=aM.x,f=iB.y,e=w*2.<1.?w*2.:1.; vec3 p=aP; float s=sign(p.x),a=f*.75*e+f*.45*max(0.,w*2.-1.); if(w>.01){ float r=abs(p.x)-.03; p.x=s*(.03+r*cos(a)); p.y+=r*sin(a); } float cr=cos(iB.z),sr=sin(iB.z); p=vec3(p.x*cr-p.y*sr,p.x*sr+p.y*cr,p.z); float c=cos(iA.w),q=sin(iA.w); p=vec3(p.x*c+p.z*q,p.y,-p.x*q+p.z*c)*1.15; vP=p+iA.xyz; vR=aC.rgb*aC.rgb*(.55+.45*iB.w); vH=aP.y; gl_Position=uVP*vec4(vP,1.); }`, Golgeleme.ORTAK + Golgeleme.CIKIS + `in vec3 vP,vR; in float vH; out vec4 o; void main(){ vec3 N=normalize(cross(dFdx(vP),dFdy(vP))),V=normalize(uGoz-vP); if(dot(N,V)<0.) N=-N; vec3 c=vR*(max(sh(N),0.)+uGunesR/PI*(max(dot(N,uGunes),0.)+.25*max(dot(-N,uGunes),0.))); o=CIK(sisle(c,vP)); }`, { TON: !m.hdr });
    let q = 99; const r = () => { q = (q * 48271) % 2147483647; return q / 2147483647; }; this.r = r; this.L = Array.from({ length: n }, (_, i) => ({ g: i % 3, o: [(r() - 0.5) * 9, (r() - 0.5) * 3.5, (r() - 0.5) * 9], f: r() * 6, h: 7 + r() * 2, s: 0, c: r(), y: 0 })); this.S = [{ r: 25, y: 19, w: 0.20, f: 0, m: 9 }, { r: 38, y: 27, w: -0.14, f: 2, m: -12 }, { r: 17, y: 23.5, w: 0.26, f: 4, m: 0 }]; this.v = new Float32Array(n * 8); this.t = 0;
  }
  guncelle(S, dt) {
    this.t += dt; const t = this.t; this.L.forEach((k, i) => { const g = this.S[k.g], a = g.f + g.w * t + 0.25 * Math.sin(t * 0.21 + g.f), R = g.r + 5 * Math.sin(t * 0.13 + g.f * 2), x = Math.sin(a) * R + g.m + k.o[0] + Math.sin(t * 0.7 + i) * 0.6, z = Math.cos(a) * R + k.o[2] + Math.cos(t * 0.6 + i * 2) * 0.6, y = g.y + 2.4 * Math.sin(t * 0.17 + g.f) + k.o[1] + Math.sin(t * 0.9 + i) * 0.35; const yon = a + (g.w > 0 ? Math.PI / 2 : -Math.PI / 2), suz = Math.sin(t * 0.35 + i * 1.7) > 0.25; k.s += ((suz ? 0 : 1) - k.s) * Math.min(1, dt * 2.5); k.f += dt * k.h * 6.28 * (0.25 + 0.75 * k.s); this.v.set([x, y, z, yon + Math.PI, 0, Math.sin(k.f) * k.s + 0.16 * (1 - k.s), (g.w > 0 ? 1 : -1) * 0.45, k.c], i * 8); });
  }
  ciz(S, VP, O) { if (S.h0.gece > 0.9 && S.kalite === 'dusuk') return; const m = S.m, gl = m.gl; gl.disable(gl.CULL_FACE); m.kullan(this.p, O, { uVP: VP }); m.ornekle(this.a, this.v, 2, true); m.ciz(this.a); gl.enable(gl.CULL_FACE); }
}
