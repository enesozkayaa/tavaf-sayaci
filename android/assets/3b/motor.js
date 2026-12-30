'use strict';
// =============================================================
// Tavaf Sayacı - 3B MOTOR
// WebGL2 üstüne küçük bir motor: dış kütüphane yok, internet gerekmez.
// Eksenler: x = doğu, y = yukarı, z = güney (metre). Merkez: Kâbe'nin ortası.
// =============================================================
const Mat = {
  kim: () => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]),
  carp(a, b, o = new Float32Array(16)) {
    for (let c = 0; c < 16; c += 4) for (let r = 0; r < 4; r++) o[c + r] = a[r] * b[c] + a[4 + r] * b[c + 1] + a[8 + r] * b[c + 2] + a[12 + r] * b[c + 3];
    return o;
  },
  // kx, ky: mercek kaydırma (ufku ekranda yukarı/aşağı alır, bina eğilmez)
  pers(fovy, en, n, f, kx = 0, ky = 0) {
    const t = 1 / Math.tan(fovy / 2), o = new Float32Array(16);
    o[0] = t / en; o[5] = t; o[8] = kx; o[9] = ky; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
    return o;
  },
  orto(w, h, n, f) { const o = new Float32Array(16); o[0] = 1 / w; o[5] = 1 / h; o[10] = 2 / (n - f); o[14] = (f + n) / (n - f); o[15] = 1; return o; },
  bak(g, h, u = [0, 1, 0]) {
    let zx = g[0] - h[0], zy = g[1] - h[1], zz = g[2] - h[2], l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx; l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return new Float32Array([xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0, -(xx * g[0] + xy * g[1] + xz * g[2]), -(yx * g[0] + yy * g[1] + yz * g[2]), -(zx * g[0] + zy * g[1] + zz * g[2]), 1]);
  },
  ters(m) {
    const o = new Float32Array(16), [a, b, c, d, e, f, g, h, i, j, k, l, p, q, r, s] = m;
    const A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g, G = i * q - j * p, H = i * r - k * p, I = i * s - l * p, J = j * r - k * q, K = j * s - l * q, L = k * s - l * r;
    const t = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
    o[0] = (f * L - g * K + h * J) * t; o[1] = (c * K - b * L - d * J) * t; o[2] = (q * F - r * E + s * D) * t; o[3] = (k * E - j * F - l * D) * t;
    o[4] = (g * I - e * L - h * H) * t; o[5] = (a * L - c * I + d * H) * t; o[6] = (r * C - p * F - s * B) * t; o[7] = (i * F - k * C + l * B) * t;
    o[8] = (e * K - f * I + h * G) * t; o[9] = (b * I - a * K - d * G) * t; o[10] = (p * E - q * C + s * A) * t; o[11] = (j * C - i * E - l * A) * t;
    o[12] = (f * H - e * J - g * G) * t; o[13] = (a * J - b * H + c * G) * t; o[14] = (q * B - p * D - r * A) * t; o[15] = (i * D - j * B + k * A) * t;
    return o;
  }
};

// Köşe kanalları her programda aynı yerde
const KANAL = { aP: 0, aN: 1, aU: 2, aC: 3, aM: 4, iA: 5, iB: 6, iC: 7, iD: 8 };

// GLSL'in smoothstep'i ters sınırlarda (a > b) belirsizdir; her ekran kartında aynı sonuç için kendi işlevimiz
const YUMUS = [['float', 'float'], ['float', 'vec2'], ['float', 'vec3'], ['vec2', 'vec2'], ['vec3', 'vec3']].map(([e, t]) => `${t} yumus(${e} a,${e} b,${t} x){ x=clamp((x-a)/(b-a+1e-7),0.,1.); return x*x*(3.-2.*x); }\n`).join('');

class Motor {
  constructor(tuval, sec = {}) {
    const gl = tuval.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!sec.sakla });
    if (!gl) throw new Error('Bu telefonda 3B görüntü (WebGL2) yok');
    this.gl = gl; this.tuval = tuval;
    this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    gl.getExtension('OES_texture_float_linear');
    this.aniz = gl.getExtension('EXT_texture_filter_anisotropic');
    this.anizMax = this.aniz ? gl.getParameter(this.aniz.MAX_TEXTURE_MAX_ANISOTROPY_EXT) : 1;
    const bilgi = gl.getExtension('WEBGL_debug_renderer_info');
    this.ekranKarti = bilgi ? String(gl.getParameter(bilgi.UNMASKED_RENDERER_WEBGL)) : '';
    this.maxDoku = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    this.msaaMax = gl.getParameter(gl.MAX_SAMPLES);
    this.bosVao = gl.createVertexArray();
    // örneksiz ağlar için sabit örnek değerleri
    gl.vertexAttrib4f(KANAL.iA, 0, 0, 0, 1); gl.vertexAttrib4f(KANAL.iB, 1, 0, 1, 0); gl.vertexAttrib4f(KANAL.iC, 0, 0, 0, 0); gl.vertexAttrib4f(KANAL.iD, 0, 0, 0, 0);
    this.p = null; this.cizim = 0; this.ucgen = 0;
  }

  // ---------- Program ----------
  prog(ad, vs, fs, tanim = {}) {
    const gl = this.gl, bas = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;precision highp sampler2DArray;precision highp sampler3D;\n' +
      Object.entries(tanim).filter(([, v]) => v !== false && v != null).map(([k, v]) => `#define ${k} ${v === true ? 1 : v}\n`).join('') + YUMUS;
    const yap = (tur, kod) => { const s = gl.createShader(tur); gl.shaderSource(s, bas + kod.replace(/smoothstep\(/g, 'yumus(')); gl.compileShader(s); return s; };
    const a = yap(gl.VERTEX_SHADER, vs), b = yap(gl.FRAGMENT_SHADER, fs), p = gl.createProgram();
    gl.attachShader(p, a); gl.attachShader(p, b);
    for (const k in KANAL) gl.bindAttribLocation(p, KANAL[k], k);
    gl.linkProgram(p);
    return { ad, p, a, b, u: null };
  }
  hazirla(pr) {   // bağlantı bitince uniform listesini çıkar
    const gl = this.gl;
    if (!gl.getProgramParameter(pr.p, gl.LINK_STATUS)) throw new Error(pr.ad + ': ' + (gl.getShaderInfoLog(pr.a) || '') + (gl.getShaderInfoLog(pr.b) || '') + (gl.getProgramInfoLog(pr.p) || ''));
    gl.deleteShader(pr.a); gl.deleteShader(pr.b);
    pr.u = {}; let birim = 0; gl.useProgram(pr.p); this.p = pr;
    const n = gl.getProgramParameter(pr.p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const a = gl.getActiveUniform(pr.p, i), ad = a.name.replace(/\[0\]$/, ''), y = gl.getUniformLocation(pr.p, a.name), o = { y, t: a.type, n: a.size };
      if (a.type === gl.SAMPLER_2D || a.type === gl.SAMPLER_2D_SHADOW || a.type === gl.SAMPLER_2D_ARRAY || a.type === gl.SAMPLER_3D || a.type === gl.INT_SAMPLER_2D) { o.b = birim++; gl.uniform1i(y, o.b); }
      pr.u[ad] = o;
    }
    return pr;
  }
  kullan(pr, ...gruplar) {
    const gl = this.gl;
    if (!pr.u) this.hazirla(pr);
    if (this.p !== pr) { gl.useProgram(pr.p); this.p = pr; }
    for (const g of gruplar) for (const k in g) {
      const a = pr.u[k]; if (!a) continue;
      const v = g[k];
      if (a.b !== undefined) { if (v) { gl.activeTexture(gl.TEXTURE0 + a.b); gl.bindTexture(v.h, v.t); } continue; }
      switch (a.t) {
        case gl.FLOAT: a.n > 1 ? gl.uniform1fv(a.y, v) : gl.uniform1f(a.y, v); break;
        case gl.FLOAT_VEC2: gl.uniform2fv(a.y, v); break;
        case gl.FLOAT_VEC3: gl.uniform3fv(a.y, v); break;
        case gl.FLOAT_VEC4: gl.uniform4fv(a.y, v); break;
        case gl.FLOAT_MAT4: gl.uniformMatrix4fv(a.y, false, v); break;
        case gl.FLOAT_MAT3: gl.uniformMatrix3fv(a.y, false, v); break;
        case gl.INT_VEC3: gl.uniform3iv(a.y, v); break;
        case gl.INT: case gl.BOOL: gl.uniform1i(a.y, v); break;
      }
    }
    return this;
  }

  // ---------- Ağ ----------
  ag(d) {
    const gl = this.gl, vao = gl.createVertexArray(), o = { vao, say: d.I ? d.I.length : d.P.length / 3, tampon: [], ornek: 0 };
    gl.bindVertexArray(vao);
    const koy = (ad, veri, n, tip, norm) => {
      if (!veri) return;
      const b = gl.createBuffer(); o.tampon.push(b);
      gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, veri, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(KANAL[ad]); gl.vertexAttribPointer(KANAL[ad], n, tip, norm, 0, 0);
    };
    koy('aP', d.P, 3, gl.FLOAT, false);
    if (d.N) koy('aN', d.N, 4, d.N instanceof Int8Array ? gl.BYTE : gl.SHORT, true);
    koy('aU', d.U, 2, gl.FLOAT, false);
    koy('aC', d.C, 4, gl.UNSIGNED_BYTE, true);
    koy('aM', d.M, 4, gl.UNSIGNED_BYTE, true);
    if (d.I) { const b = gl.createBuffer(); o.tampon.push(b); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d.I, gl.STATIC_DRAW); o.tip = d.I instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT; o.bayt = d.I.BYTES_PER_ELEMENT; }
    if (d.O) this.ornekle(o, d.O, d.kanal || 2);
    gl.bindVertexArray(null);
    return o;
  }
  // örnek (instance) verisi: her örnek için `k` tane vec4 (iA, iB, iC, iD)
  ornekle(a, veri, k = 2, canli = false) {
    const gl = this.gl;
    gl.bindVertexArray(a.vao);
    if (!a.ob) {
      a.ob = gl.createBuffer(); a.tampon.push(a.ob);
      gl.bindBuffer(gl.ARRAY_BUFFER, a.ob);
      for (let i = 0; i < k; i++) { const y = KANAL.iA + i; gl.enableVertexAttribArray(y); gl.vertexAttribPointer(y, 4, gl.FLOAT, false, k * 16, i * 16); gl.vertexAttribDivisor(y, 1); }
    } else gl.bindBuffer(gl.ARRAY_BUFFER, a.ob);
    gl.bufferData(gl.ARRAY_BUFFER, veri, canli ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    a.ornek = veri.length / (4 * k);
    gl.bindVertexArray(null);
    return a;
  }
  ciz(a, sayi = a.ornek, bas = 0, n = a.say) {
    if (a.ob && !sayi) return;
    const gl = this.gl; gl.bindVertexArray(a.vao); this.cizim++; this.ucgen += n / 3 * (sayi || 1);
    if (a.tip) { sayi ? gl.drawElementsInstanced(gl.TRIANGLES, n, a.tip, bas * a.bayt, sayi) : gl.drawElements(gl.TRIANGLES, n, a.tip, bas * a.bayt); }
    else sayi ? gl.drawArraysInstanced(gl.TRIANGLES, bas, n, sayi) : gl.drawArrays(gl.TRIANGLES, bas, n);
  }
  tamEkran() { const gl = this.gl; gl.bindVertexArray(this.bosVao); gl.drawArrays(gl.TRIANGLES, 0, 3); this.cizim++; }

  // ---------- Doku ----------
  doku(d) {
    const gl = this.gl, h = d.dizi ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, t = gl.createTexture(), kat = d.mip ? Math.floor(Math.log2(Math.max(d.w, d.h))) + 1 : 1;
    gl.bindTexture(h, t);
    const ic = d.ic || gl.RGBA8, fmt = d.fmt || gl.RGBA, tip = d.tip || gl.UNSIGNED_BYTE;
    if (d.resim) { gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !!d.ters); gl.texStorage2D(h, kat, ic, d.w, d.h); gl.texSubImage2D(h, 0, 0, 0, d.w, d.h, fmt, tip, d.resim); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); }
    else if (d.dizi) gl.texStorage3D(h, kat, ic, d.w, d.h, d.dizi);
    else { gl.texStorage2D(h, kat, ic, d.w, d.h); if (d.veri) gl.texSubImage2D(h, 0, 0, 0, d.w, d.h, fmt, tip, d.veri); }
    const suz = d.suz === 'yakin' ? gl.NEAREST : gl.LINEAR;
    gl.texParameteri(h, gl.TEXTURE_MIN_FILTER, d.mip ? gl.LINEAR_MIPMAP_LINEAR : suz); gl.texParameteri(h, gl.TEXTURE_MAG_FILTER, suz);
    gl.texParameteri(h, gl.TEXTURE_WRAP_S, d.tekrarS || d.tekrar ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(h, gl.TEXTURE_WRAP_T, d.tekrar ? gl.REPEAT : gl.CLAMP_TO_EDGE);
    if (d.karsilastir) { gl.texParameteri(h, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(h, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL); }
    if (d.aniz && this.aniz) gl.texParameterf(h, this.aniz.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(d.aniz, this.anizMax));
    if (d.mip && (d.resim || d.veri)) gl.generateMipmap(h);
    return { t, h, w: d.w, y: d.h, kat, ic, fmt, tip };
  }
  mip(d) { const gl = this.gl; gl.bindTexture(d.h, d.t); gl.generateMipmap(d.h); }
  sil(o) {
    const gl = this.gl; if (!o) return;
    if (o.f) { gl.deleteFramebuffer(o.f); if (o.ms) { gl.deleteFramebuffer(o.ms.f); gl.deleteRenderbuffer(o.ms.r); gl.deleteRenderbuffer(o.ms.d); } if (o.dr) gl.deleteRenderbuffer(o.dr); if (o.doku) gl.deleteTexture(o.doku.t); if (o.derin) gl.deleteTexture(o.derin.t); }
    else if (o.t) gl.deleteTexture(o.t);
    else if (o.vao) { gl.deleteVertexArray(o.vao); o.tampon.forEach(b => gl.deleteBuffer(b)); }
  }

  // ---------- Çizim hedefi (FBO) ----------
  hedef(d) {
    const gl = this.gl, o = { w: d.w, h: d.h, f: gl.createFramebuffer() }, ic = d.hdr && this.hdr ? gl.RGBA16F : gl.RGBA8, tip = d.hdr && this.hdr ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.f);
    if (d.golge) {
      o.derin = this.doku({ w: d.w, h: d.h, ic: gl.DEPTH_COMPONENT24, fmt: gl.DEPTH_COMPONENT, tip: gl.UNSIGNED_INT, karsilastir: true });
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, o.derin.t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
      return o;
    }
    o.doku = this.doku({ w: d.w, h: d.h, ic, tip, mip: d.mip });
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.doku.t, 0);
    let ms = Math.min(d.msaa || 0, this.msaaMax);
    if (ms > 1) {
      const n = gl.getInternalformatParameter(gl.RENDERBUFFER, ic, gl.SAMPLES); if (!n || !n.length) ms = 0; else ms = Math.min(ms, n[0]);
    }
    if (ms > 1) {
      o.ms = { f: gl.createFramebuffer(), r: gl.createRenderbuffer(), d: gl.createRenderbuffer() };
      gl.bindFramebuffer(gl.FRAMEBUFFER, o.ms.f);
      gl.bindRenderbuffer(gl.RENDERBUFFER, o.ms.r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, ic, d.w, d.h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, o.ms.r);
      gl.bindRenderbuffer(gl.RENDERBUFFER, o.ms.d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH_COMPONENT24, d.w, d.h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.ms.d);
    } else if (d.derinlik) {
      o.dr = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, o.dr); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, d.w, d.h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, o.dr);
    }
    o.kotu = gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE;
    return o;
  }
  hedefe(o, temizle = true) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, o ? (o.ms ? o.ms.f : o.f) : null);
    gl.viewport(0, 0, o ? o.w : this.tuval.width, o ? o.h : this.tuval.height);
    if (temizle) { gl.depthMask(true); gl.clearColor(0, 0, 0, 1); gl.clear(o && o.derin ? gl.DEPTH_BUFFER_BIT : gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); }
  }
  coz(o) {   // çoklu örneklemeyi (kenar yumuşatma) dokuya indir
    if (!o.ms) return; const gl = this.gl;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, o.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, o.f);
    gl.blitFramebuffer(0, 0, o.w, o.h, 0, 0, o.w, o.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, o.ms.f); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
  }
}

// ---------- Son işlem: parlama, ton, gren ----------
const TAM_VS = `out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1.); vU=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
class SonIslem {
  constructor(m) {
    this.m = m;
    this.pin = m.prog('parlama-in', TAM_VS, `in vec2 vU; out vec4 o; uniform sampler2D tA; uniform vec2 uB; uniform float uIlk;
      vec3 a(vec2 d){ vec3 c=textureLod(tA,vU+d*uB,0.).rgb; return min(c,vec3(60.)); }
      void main(){ vec3 c=a(vec2(0.))*4.+a(vec2(-1.,-1.))+a(vec2(1.,-1.))+a(vec2(-1.,1.))+a(vec2(1.,1.)); c/=8.;
        if(uIlk>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(uIlk,uIlk*3.,l)*.85+.15*smoothstep(uIlk*.3,uIlk,l); } o=vec4(c,1.); }`);
    this.pcik = m.prog('parlama-cik', TAM_VS, `in vec2 vU; out vec4 o; uniform sampler2D tA; uniform vec2 uB; uniform float uG;
      void main(){ vec3 c=vec3(0.); for(int i=0;i<8;i++){ float a=float(i)*.7853982; vec2 d=vec2(cos(a),sin(a)); c+=textureLod(tA,vU+d*uB*(i%2==0?1.:1.5),0.).rgb*(i%2==0?2.:1.); } o=vec4(c/12.*uG,1.); }`);
    this.son = m.prog('son', TAM_VS, `in vec2 vU; out vec4 o; uniform sampler2D tA,tB; uniform vec3 uPoz; uniform float uPar,uGren,uZaman,uKoyu,uSic; uniform vec2 uBoy;
      // film benzeri ton eğrisi (AgX yaklaşığı): parlak mermer yanmaz, siyah örtü ölmez
      vec3 egri(vec3 x){ vec3 x2=x*x,x4=x2*x2; return 15.5*x4*x2-40.14*x4*x+31.96*x4-6.868*x2*x+.4298*x2+.1191*x-.00232; }
      vec3 ton(vec3 c){ const mat3 G=mat3(.842479062253094,.0423282422610123,.0423756549057051,.0784335999999992,.878468636469772,.0784336,.0792237451477643,.0791661274605434,.879142973793104);
        c=G*c; c=clamp((log2(max(c,1e-10))+12.47393)/16.5,0.,1.); c=egri(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=pow(max(c,0.),vec3(1.22)); c=mix(vec3(l=dot(c,vec3(.2126,.7152,.0722))),c,1.28);
        const mat3 T=mat3(1.19687900512017,-.0528968517574562,-.0529716355144438,-.0980208811401368,1.15190312990417,-.0980434501171241,-.0990297440797205,-.0989611768448433,1.15107367264116); return clamp(T*c,0.,1.); }
      float g(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 c=textureLod(tA,vU,0.).rgb; if(uPar>0.) c+=textureLod(tB,vU,0.).rgb*uPar; c*=uPoz; vec2 q=vU-.5; q.x*=min(1.,uBoy.x/uBoy.y); c*=1.-uKoyu*dot(q,q);
        c*=vec3(1.+uSic,1.,1.-uSic); c=ton(c); float k=g(vU*uBoy+fract(uZaman)*61.7)-.5; c+=k*uGren*(1.-abs(dot(c,vec3(.333))*1.3-.45)); o=vec4(c+(g(vU*uBoy*1.7)-.5)/255.,1.); }`);
    this.kat = [];
  }
  boyut(w, h, parlama) {
    const m = this.m; this.kat.forEach(k => m.sil(k)); this.kat = [];
    if (!parlama || !m.hdr) return;
    let a = w >> 1, b = h >> 1; for (let i = 0; i < 6 && Math.min(a, b) > 6; i++) { this.kat.push(m.hedef({ w: a, h: b, hdr: true })); a >>= 1; b >>= 1; }
  }
  ciz(kaynak, o) {
    const m = this.m, gl = m.gl; gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND);
    let once = kaynak;
    const n = this.kat.length;
    for (let i = 0; i < n; i++) { const k = this.kat[i]; m.hedefe(k, false); m.kullan(this.pin, { tA: once.doku, uB: [1 / once.w, 1 / once.h], uIlk: i ? 0 : o.esik || 1 }); m.tamEkran(); once = k; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
    for (let i = n - 1; i > 0; i--) { const k = this.kat[i - 1], a = this.kat[i]; m.hedefe(k, false); m.kullan(this.pcik, { tA: a.doku, uB: [1 / a.w, 1 / a.h], uG: 0.82 }); m.tamEkran(); }
    gl.disable(gl.BLEND);
    m.hedefe(o.cikis || null, false);
    m.kullan(this.son, { tA: kaynak.doku, tB: n ? this.kat[0].doku : kaynak.doku, uPar: n ? (o.parlama ?? 0.05) : 0, uPoz: o.poz, uGren: o.gren ?? 0.02, uZaman: o.zaman, uKoyu: o.koyu ?? 0.35, uSic: o.sicak ?? 0, uBoy: [m.tuval.width, m.tuval.height] });
    m.tamEkran();
  }
}
if (typeof module === 'object' && module && module.exports) module.exports = { Mat, Motor, SonIslem };
