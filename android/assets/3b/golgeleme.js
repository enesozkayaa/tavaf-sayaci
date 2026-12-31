'use strict';
// =============================================================
// GÖLGELENDİRİCİLER - ışık, malzeme, Kisve, mermer zemin, gökyüzü
// =============================================================
const Golgeleme = (() => {
  // Bütün yüzeylerin ortak ışık hesabı
  const ORTAK = `
#define PI 3.14159265
uniform vec3 uGoz, uGunes, uGunesR, uSH[9], uSis; uniform vec4 uGolgeB; uniform float uZaman, uGece;
uniform sampler2D tCevre; uniform sampler2DShadow tG0, tG1; uniform mat4 uG0, uG1;
float h1(float n){ return fract(sin(n)*43758.5453); }
vec4 h4(vec2 p){ vec4 q=vec4(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3)),dot(p,vec2(419.2,371.9)),dot(p,vec2(97.3,157.1))); return fract(sin(q)*43758.5453); }
vec3 sh(vec3 n){ return uSH[0]+uSH[1]*n.y+uSH[2]*n.z+uSH[3]*n.x+uSH[4]*n.x*n.y+uSH[5]*n.y*n.z+uSH[6]*(3.*n.z*n.z-1.)+uSH[7]*n.x*n.z+uSH[8]*(n.x*n.x-n.y*n.y); }
vec3 cevre(vec3 d,float pur){ return textureLod(tCevre,vec2(atan(d.z,d.x)/6.2831853,acos(clamp(d.y,-1.,1.))/PI),pur*5.5).rgb; }
vec3 cBRDF(vec3 F0,float r,float nv){ vec4 q=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y; vec2 b=vec2(-1.04,1.04)*a+q.zw; return F0*b.x+b.y; }
float pcf(sampler2DShadow t,vec3 s,float b){ float g=0.;
#ifdef GOLGE_IYI
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++) g+=texture(t,vec3(s.xy+vec2(x,y)*b,s.z)); return g/9.;
#else
  return (texture(t,vec3(s.xy+vec2(-.5,-.5)*b,s.z))+texture(t,vec3(s.xy+vec2(.5,-.5)*b,s.z))+texture(t,vec3(s.xy+vec2(-.5,.5)*b,s.z))+texture(t,vec3(s.xy+vec2(.5,.5)*b,s.z)))*.25;
#endif
}
float golge(vec3 P,vec3 N){
  if(uGolgeB.w<.5) return 1.;
  float v=1.; vec3 s=(uG0*vec4(P+N*.10,1.)).xyz*.5+.5; if(all(lessThan(abs(s.xy-.5),vec2(.495)))) v=pcf(tG0,vec3(s.xy,s.z-.0006),uGolgeB.x);
#ifdef YAKIN_GOLGE
  vec3 q=(uG1*vec4(P+N*.02,1.)).xyz*.5+.5; vec2 k=abs(q.xy-.5); if(max(k.x,k.y)<.495){ float y=pcf(tG1,vec3(q.xy,q.z-.0008),uGolgeB.y); v=min(v,mix(y,1.,smoothstep(.40,.495,max(k.x,k.y)))); }
#endif
  return v;
}
vec3 aoRenk(float a,vec3 r){ vec3 A=2.0404*r-.3324,B=-4.7951*r+.6417,C=2.7552*r+.6903; return max(vec3(a),((a*A+B)*a+C)*a); }
vec3 isikla(vec3 P,vec3 N,vec3 V,vec3 alb,float pur,float met,float ao,vec3 lamba){
  vec3 F0=mix(vec3(.04),alb,met),dif=alb*(1.-met),c=vec3(0.); float nv=clamp(dot(N,V),1e-3,1.),nl=dot(N,uGunes);
  if(nl>0.&&uGunesR.r>1e-4){ float g=golge(P,N); if(g>0.){ vec3 H=normalize(uGunes+V); float nh=max(dot(N,H),0.),vh=max(dot(V,H),0.),a=max(pur*pur,.006),a2=a*a,d=nh*nh*(a2-1.)+1.,D=a2/(PI*d*d),k=a*.5+.0001,vis=.25/((nl*(1.-k)+k)*(nv*(1.-k)+k)); vec3 F=F0+(1.-F0)*pow(1.-vh,5.); c+=(dif/PI+min(D*vis,40.)*F)*uGunesR*(nl*g); } }
  c+=dif*(max(sh(N),0.)*aoRenk(ao,alb)+lamba);
  float so=clamp(pow(nv+ao,exp2(-16.*pur-1.))-1.+ao,0.,1.); c+=(cevre(reflect(-V,N),pur)*so+lamba*.6)*cBRDF(F0,pur,nv);
  return c;
}
vec3 sisle(vec3 c,vec3 P){ float d=length(P-uGoz);
#ifdef IC_MEKAN
  return mix(c,uSis,1.-exp(-d*.0010));
#else
  return mix(c,uSis,1.-exp(-d*.00042));
#endif
}
mat3 teget(vec3 N,vec3 p,vec2 uv){ vec3 a=dFdx(p),b=dFdy(p); vec2 c=dFdx(uv),d=dFdy(uv); vec3 e=cross(b,N),f=cross(N,a),T=e*c.x+f*d.x,B=e*c.y+f*d.y; float k=inversesqrt(max(dot(T,T),dot(B,B))+1e-20); return mat3(T*k,B*k,N); }
`;
  const CIKIS = `
#ifdef TON
uniform vec3 uPoz; vec3 ton(vec3 c){ c*=uPoz*.80; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14); return pow(clamp(c,0.,1.),vec3(1./2.2)); }
#define CIK(c) vec4(ton(c),1.)
#else
#define CIK(c) vec4(min(c,vec3(200.)),1.)
#endif
`;

  // ---------- Malzeme dokuları (ekran kartında üretilir): xy = normal, z = renk çarpanı, w = pürüz ----------
  const MALZEME = `
#define PI 3.14159265
in vec2 vU; out vec4 o; uniform int uK; uniform float uB;
  float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5453); }
  float n(vec2 p,float t){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); vec2 a=mod(i,t),b=mod(i+1.,t); return mix(mix(h(a),h(vec2(b.x,a.y)),f.x),mix(h(vec2(a.x,b.y)),h(b),f.x),f.y); }
  float fb(vec2 p,float t){ float s=0.,a=.5; for(int i=0;i<6;i++){ s+=a*n(p,t); p*=2.; t*=2.; a*=.5; } return s; }
  float kut(vec2 p,vec2 b){ vec2 d=abs(p)-b; return length(max(d,0.))+min(max(d.x,d.y),0.); }
  float yildiz(vec2 p,float r){ float d=1e9; for(int i=0;i<4;i++){ float a=float(i)*.7853982; d=max(-1e9,min(d,1e9)); vec2 q=vec2(cos(a)*p.x+sin(a)*p.y,-sin(a)*p.x+cos(a)*p.y); d=min(d,1e9); } vec2 q=abs(p); float k1=max(q.x,q.y)-r,k2=(q.x+q.y)*.70710678-r; return min(k1,k2); }  // sekiz köşeli yıldız (iki kare)
  float cizg(float d,float w){ return smoothstep(w,w*.35,abs(d)); }
  // yükseklik (x) ve renk (y), pürüz (z)
  vec3 f(vec2 u){
    if(uK==0) return vec3(.02*fb(u*24.,24.),.97+.06*fb(u*6.,6.),1.);
    if(uK==1){ // mermer kaplama levhaları: 2 m karo, 1.0 x 0.66 m levha
      vec2 q=u*vec2(2.,3.); q.x+=.5*mod(floor(q.y),2.); vec2 id=mod(floor(q),vec2(2.,3.)),f=fract(q); vec2 e=min(f,1.-f)*vec2(1.,.667); float d=min(e.x,e.y),der=smoothstep(.0,.006,d); float v=fb(u*4.+h(id)*7.,4.),t=fb(u*8.+v*2.+h(id)*3.,8.); float dam=smoothstep(.035,.0,abs(t-.5))*.5; return vec3(der*.5+.01*v,(.93+.10*h(id+3.)-dam*.10+.05*(v-.5))*mix(.62,1.,der),.9+.3*v); }
    if(uK==2){ // oyma: iç içe sekiz köşeli yıldızlar
      vec2 p=fract(u)-.5,q=fract(u+.5)-.5; float a=yildiz(p,.30),b=yildiz(q,.30),d=min(abs(a),abs(b)); float g=max(cizg(d,.045),0.); g=max(g,cizg(abs(yildiz(p,.15)),.03)); g=max(g,cizg(abs(yildiz(q,.15)),.03)); g=max(g,cizg(abs(abs(p.x)-abs(p.y)),.028)*step(.02,min(a,b))); float ic=smoothstep(.07,.05,length(p)); g=max(g,ic); return vec3(g*1.6,mix(.80,1.02,g),1.); }
    if(uK==3){ // kesme taş: 2.4 m karo, 6 sıra
      vec2 q=u*vec2(3.,6.); q.x+=.5*mod(floor(q.y),2.)+.13*h(vec2(floor(q.y),7.)); vec2 id=mod(floor(q),vec2(3.,6.)),f=fract(q),e=min(f,1.-f)*vec2(.8,.4); float d=min(e.x,e.y),der=smoothstep(.0,.014,d),v=fb(u*10.,10.),w=fb(u*40.,40.); return vec3(der*.9+v*.35+w*.25,(.80+.36*h(id+1.))*(.86+.28*v)*mix(.55,1.,der),1.); }
    if(uK==4){ // kafes (müşebbek): oyuklar koyu
      vec2 p=fract(u*2.)-.5; vec2 r=fract(u*2.+.5)-.5; float d=min(min(abs(yildiz(p,.27)),abs(yildiz(r,.27))),min(abs(p.x),abs(p.y))); float g=smoothstep(.085,.045,d); return vec3(g*2.2,mix(.05,1.,g),mix(1.6,1.,g)); }
    if(uK==5){ // tavan süslemesi
      vec2 p=abs(fract(u)-.5); float k=max(p.x,p.y); float a=atan(fract(u.y)-.5,fract(u.x)-.5),r=length(fract(u)-.5); float g=cizg(k-.455,.012)+cizg(k-.40,.02)*.8; float ro=.10+.035*cos(a*8.); g+=smoothstep(.012,-.012,r-ro)*(.55+.45*cos(a*16.)*smoothstep(.0,.1,r)); g+=cizg(r-.165,.010)+cizg(r-.19-.02*cos(a*16.),.010); float bo=cizg(k-.4275,.02)*(.5+.5*sin((p.x+p.y)*88.)); g+=bo; g=clamp(g,0.,1.); return vec3(g*.9,g,1.); }
    if(uK==6){ // kaya
      float v=fb(u*6.,6.),w=fb(u*14.+v*2.,14.); float c=abs(fract(v*3.+w)-.5)*2.; return vec3(3.2*(v*.8+w*.4)-c*.35,.55+.9*w*v+.25*v,1.); }
    if(uK==7){ // otel cephesi: 8 x 8 pencere
      vec2 q=u*8.,id=mod(floor(q),8.),f=fract(q)-.5; float c=smoothstep(.02,.0,kut(f-vec2(0.,.02),vec2(.29,.33))-.03),k=smoothstep(.0,.03,abs(f.x)-.012); return vec3(-c*.8,mix(1.,.16+.10*h(id),c)*mix(.75,1.,k),mix(1.,.16,c)); }
    if(uK==8){ // altın kabartma
      vec2 p=fract(u)-.5,q=fract(u+.5)-.5; float r=length(p),a=atan(p.y,p.x),r2=length(q),b=atan(q.y,q.x); float g=smoothstep(.02,-.02,r-.28-.07*cos(a*8.))*(.6+.4*cos(r*40.)); g=max(g,smoothstep(.02,-.02,r2-.13-.05*cos(b*5.))); g=max(g,cizg(r-.42,.02)); return vec3(g*1.4,.86+.14*g,mix(1.35,.85,g)); }
    if(uK==9){ // zemin mermeri: beyaz Yunan mermeri, ince gri damar
      float v=fb(u*3.,3.),w=fb(u*6.+v*3.,6.),t=fb(u*5.+vec2(w,v)*2.5,5.); float d=smoothstep(.05,.0,abs(t-.5))*.7+smoothstep(.018,.0,abs(w-.47)); float k=fb(u*64.,64.); return vec3(.05*k+.12*v,.965+.05*(v-.5)*2.-d*.12*v,.9+.35*w+.3*k); }
    if(uK==10){ // kumaş: havlu ihram dokusu
      vec2 q=u*64.; float a=h(mod(floor(q),64.)),b=sin(q.x*PI)*sin(q.y*PI); return vec3(.30*abs(b)*(.6+.8*a)+.5*fb(u*5.,5.),.95+.08*a,1.); }
    // 11: koyu damarlı mermer (Mes'â duvar eteği)
    { float v=fb(u*3.,3.),w=fb(u*7.+v*4.,7.); float d=smoothstep(.06,.0,abs(w-.5)); vec2 q=u*vec2(2.,1.),fr=fract(q),e=min(fr,1.-fr)*vec2(.5,1.); float der=smoothstep(0.,.006,min(e.x,e.y)); return vec3(der*.4,(.55+.7*v+d*1.3)*mix(.4,1.,der),1.); }
  }
  void main(){ float e=1./uB; vec3 a=f(vU),b=f(vU+vec2(e,0.)),c=f(vU+vec2(0.,e)); vec2 g=vec2(a.x-b.x,a.x-c.x)*uB/128.; vec3 N=normalize(vec3(g,1.)); o=vec4(N.xy*.5+.5,clamp(a.y*.5,0.,1.),clamp(a.z*.5,0.,1.)); }`;

  // ---------- Yapılar ----------
  const DUNYA_VS = `in vec3 aP; in vec4 aN; in vec2 aU; in vec4 aC,aM,iA,iB; uniform mat4 uVP; uniform vec4 uKes;
  out vec3 vP,vN; out vec2 vU; out vec4 vC; out vec2 vI; flat out float vK,vE,vS;
  void main(){ vec3 p=aP*vec3(iA.w,iB.z,1.),n=aN.xyz/vec3(iA.w,iB.z,1.); p=vec3(iB.x*p.x+iB.y*p.z,p.y,-iB.y*p.x+iB.x*p.z)+iA.xyz; vN=vec3(iB.x*n.x+iB.y*n.z,n.y,-iB.y*n.x+iB.x*n.z);
    vP=p; vU=aU; vC=vec4(aC.rgb*aC.rgb,aC.a); vI=aM.zw; vK=floor(aM.x*255.+.5); vE=floor(aM.y*255.+.5); vS=iB.w; gl_Position=uVP*vec4(p,1.); }`;
  const DUNYA_FS = ORTAK + CIKIS + `in vec3 vP,vN; in vec2 vU; in vec4 vC; in vec2 vI; flat in float vK,vE,vS; out vec4 o;
  uniform sampler2DArray tMal; uniform sampler2D tKis; uniform vec3 uLamba[8]; uniform vec2 uSaat,uKesit; uniform float uYesil,uEzan;
  void main(){
    vec3 N=normalize(vN),V=normalize(uGoz-vP),alb=vC.rgb; float pur=vC.a,met=step(127.5,vK),k=mod(vK,128.),ao=vI.x; vec3 lam=uLamba[0]*vI.y*vI.y;
    vec3 isi=vec3(0.);
    if(k<12.){ vec4 m=texture(tMal,vec3(vU,k)); vec3 n=vec3(m.xy*2.-1.,0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy))); if(dot(n.xy,n.xy)>1e-4) N=normalize(teget(N,vP,vU)*n);
      if(k==5.){ float g=m.z*2.; alb=mix(alb,vec3(.62,.40,.15),g*.85); pur=mix(pur,.38,g); } else { alb*=m.z*2.; pur=clamp(pur*m.w*2.,.05,1.); if(k==4.) ao*=mix(.35,1.,clamp(m.z*2.,0.,1.)); }
#ifdef IC_MEKAN
      if(k==5.) lam+=uLamba[0]*.02;
#endif
#ifdef IC_MEKAN
      if(vE==6.){ isi=uLamba[6]*(.72+.28*smoothstep(1.5,5.5,vP.y)); alb=vec3(.05); }
#else
      if(vE==6.){ float c=smoothstep(.34,.24,m.z*2.); vec2 id=floor(vU*8.); float a=h1(dot(id,vec2(17.3,9.1))+floor(vP.x*.02)*3.); isi=uLamba[6]*c*step(.52,a)*(.35+a)*mix(vec3(1.,.72,.42),vec3(.9,.95,1.),step(.86,a)); isi+=alb*uLamba[7]*(1.-c); }
#endif
    }
#ifdef IC_MEKAN
    else { float a=texture(tKis,vU).r; alb=mix(alb,vec3(.86,.84,.74),a); isi=alb*uLamba[0]*.30; }
#else
    else { // altın kapı: kabartma Kisve dokusundan
      vec2 e=vec2(1./2048.,0.); float a=texture(tKis,vU).r; vec2 g=vec2(texture(tKis,vU+e.xy).r-a,texture(tKis,vU+e.yx).r-a)*vec2(1.,-1.); N=normalize(teget(N,vP,vU*vec2(1.,-1.))*vec3(-g*2.6,1.)); alb*=.72+.34*a; pur=mix(.36,.20,a); }
#endif
    if(vE==1.) isi=uLamba[1]; else if(vE==2.) isi=uLamba[2]; else if(vE==3.) isi=uLamba[3]; else if(vE==4.) isi=uLamba[4]; else if(vE==7.) isi=alb*uLamba[7];
#ifdef IC_MEKAN
    else if(vE==8.) isi=vec3(.05,1.,.27)*uLamba[4].g; else if(vE==9.) isi=vec3(.03,1.,.24)*uLamba[4].g*.16;
    else if(vE==5.){ vec2 p=vU*2.,g=abs(fract(p)-.5),q2=fract(p+.5)-.5; float cr=length(fract(p)-.5),yl=min(max(abs(q2.x),abs(q2.y)),(abs(q2.x)+abs(q2.y))*.7071); float ku=smoothstep(.020,.034,abs(cr-.40))*smoothstep(.018,.032,abs(yl-.20))*smoothstep(.012,.028,.5-max(g.x,g.y)); vec3 rn=yl<.20?vec3(.95,.60,.16):cr<.40?vec3(.10,.42,.26):vec3(.16,.32,.62); rn=mix(rn,vec3(.36,.44,.38),.52)*(.78+.34*h1(dot(floor(p*2.),vec2(7.1,13.7)))); isi=uLamba[6]*rn*ku*.8; alb=vec3(.03); pur=.3; }
#endif
    else if(vE==5.){ // saat kadranı: gerçek Mekke saati
      vec2 p=vU; float r=length(p),a=atan(p.x,p.y); float ci=smoothstep(.012,.0,abs(fract(a/6.2831853*12.+.5)-.5)*r*.5236-.018)*smoothstep(.74,.76,r)*smoothstep(.95,.93,r); float dk=smoothstep(.006,.0,abs(fract(a/6.2831853*60.+.5)-.5)*r*.1047-.006)*smoothstep(.87,.88,r)*smoothstep(.95,.94,r);
      vec2 s=vec2(sin(uSaat.x),cos(uSaat.x)),d=vec2(sin(uSaat.y),cos(uSaat.y)); float ka=step(abs(dot(p,vec2(s.y,-s.x))),.045*(1.-.5*dot(p,s)/.55))*step(-.12,dot(p,s))*step(dot(p,s),.55), kb=step(abs(dot(p,vec2(d.y,-d.x))),.032*(1.-.5*dot(p,d)/.84))*step(-.16,dot(p,d))*step(dot(p,d),.84); float sek=max(max(ci,dk),max(max(ka,kb),step(r,.06)));
      float halka=smoothstep(.985,.965,r); alb=mix(vec3(.80,.81,.78),vec3(.02,.07,.04),sek); isi=mix(uLamba[5],vec3(.02,.30,.10)*uLamba[5].g,sek)*halka; }
#ifndef IC_MEKAN
    // ezan vakti saat kulesinin tepesinde yanıp sönen beyaz ve yeşil ışıklar
    if(vE==7.&&uEzan>0.){ vec3 q=vP*.55; float a=h1(dot(floor(q),vec3(1.7,9.2,5.3))),r=length((fract(q)-.5)*(1.-abs(N))); isi+=uEzan*smoothstep(.36,.16,r)*step(.5,fract(a*9.7+uZaman*(.7+a*.8)))*mix(vec3(.08,1.6,.40),vec3(1.5,1.5,1.4),step(.5,fract(a*31.))); }
#endif
#ifdef IC_MEKAN
    lam+=vec3(.03,.62,.17)*uYesil*smoothstep(uKesit.x-3.,uKesit.x+3.,-vP.z)*smoothstep(uKesit.y+3.,uKesit.y-3.,-vP.z)*(.35+.65*vI.x);
#endif
    if(!gl_FrontFacing&&vE!=4.) N=-N;
    vec3 c=isikla(vP,N,V,alb,pur,met,ao,lam)+isi; o=CIK(sisle(c,vP)); }`;

  // ---------- Kisve ----------
  const KIS_ORT = `uniform float uRuzgar,uZaman;
  float kat(float s,float h,float w){ float y=clamp((h-.42)/12.68,0.,1.),q=1.-y,a=pow(q,1.25); float f=sin(s*5.3+w*2.1+.7*sin(h*.45+s*.8))*.50+sin(s*11.9+w*5.3+h*.22)*.24+sin(s*2.6-h*.16+w)*.50; float d=mix(.07,.30,q*q*.85+.15*q)+f*.021*(.18+a); d+=.006*sin(h*2.3+s*.7)*a; float r=uRuzgar*a*y*4.; d+=r*(.050*sin(s*.85+h*.62-uZaman*1.55+w)+.026*sin(s*2.1-h*1.25+uZaman*2.35+w*2.)+.010*sin(s*4.7+h*2.6-uZaman*4.1)); return d; }`;
  const KISVE_VS = KIS_ORT + `in vec3 aP; in vec4 aN,aM; in vec2 aU; uniform mat4 uVP; out vec3 vP,vN; out vec2 vU; flat out float vD;
  void main(){ float w=floor(aM.x*255.+.5); vec3 n=aN.xyz*1.5875; float d=kat(aU.x,aU.y,w); float kos=min(aM.y,1.-aM.y); d=mix(mix(.07,.24,pow(1.-clamp((aU.y-.42)/12.68,0.,1.),2.)),d,smoothstep(0.,.05,kos)); vP=aP+n*d; vN=n; vU=aU; vD=w; gl_Position=uVP*vec4(vP,1.); }`;
  const KISVE_FS = ORTAK + CIKIS + KIS_ORT.replace('uniform float uRuzgar,uZaman;', 'uniform float uRuzgar;') + `in vec3 vP,vN; in vec2 vU; flat in float vD; out vec4 o;
  uniform sampler2D tKis,tDok; uniform vec4 uL;   // duvar uzunlukları
  // işlemeler: atlas üzerindeki yer (x, y, 1/ölçek); yoksa x < 0
  vec3 isle(vec2 p,int d,float L){
    if(p.y>8.45&&p.y<9.40) return vec3(p.x/L*2048.,float(d)*162.+(9.40-p.y)*170.53,1.);
    if(d==0&&p.x>1.25&&p.x<4.65&&p.y>1.40&&p.y<8.24) return vec3((p.x-1.25)*185.,782.+(8.24-p.y)*185.09,1.09);
    float y=p.y-7.62; if(abs(y)>.5) return vec3(-1.);
    vec2 k; float m=L*.5;
    #define PANO(cx,n) k=vec2(p.x-(cx),y); if(abs(k.x)<1.36&&abs(k.y)<.332) return vec3(float(n)*512.+254.+k.x*184.,721.-k.y*184.,1.08);
    #define KANDIL(cx,n) k=vec2(p.x-(cx),y); if(abs(k.x)<.33&&abs(k.y)<.42) return vec3(1540.+float(n)*128.+62.+k.x*184.,867.-k.y*184.,1.08);
    #define KARE(cx) k=vec2(p.x-(cx),y); if(max(abs(k.x),abs(k.y))<.345) return vec3(1094.+k.x*184.,854.-k.y*184.,1.08);
    if(d==0){ KANDIL(.78,0) KANDIL(5.18,1) PANO(7.05,2) KANDIL(8.93,2) KARE(10.75) KANDIL(9.85,3) }
    else { KANDIL(m,d) PANO(m-1.95,d==1?0:d==2?1:3) PANO(m+1.95,d==1?1:d==2?3:0) KARE(.72) KARE(L-.72) if(L>10.5){ KANDIL(m-3.75,3) KANDIL(m+3.75,0) } }
    return vec3(-1.); }
  void main(){ int d=int(vD+.5); float L=uL[d],s=vU.x,h=vU.y;
    // açıklıklar: kapı perdesinin yarığı, Hacerülesved ve Rükn-i Yemânî köşeleri
    float yar=1.; if(d==0&&h<4.78&&h>.2){ float w=.03+.31*pow(clamp((4.78-h)/3.3,0.,1.),.8); yar=abs(s-2.95+.02*sin(h*3.))-w; if(yar<0.) discard; }
    float kc=1.; if(d==0||d==3){ float u=d==0?s:L-s; vec2 q=abs(vec2(u,h-1.38))-vec2(.62,.68)+.16; kc=length(max(q,0.))+min(max(q.x,q.y),0.)-.16; if(kc<0.) discard; } if(d==2||d==3){ float u=d==3?s:L-s; vec2 q=abs(vec2(u,h-1.25))-vec2(.50,.80)+.14; float k=length(max(q,0.))+min(max(q.x,q.y),0.)-.14; kc=min(kc,k); if(k<0.) discard; }
    vec3 N0=normalize(vN),T=normalize(cross(vec3(0.,1.,0.),N0)); float e=.02,a=kat(s,h,vD),y=smoothstep(0.,.05*L,min(s,L-s)); float ks=(kat(s+e,h,vD)-a)/e*y,kh=(kat(s,h+e,vD)-a)/e;
    // dikiş yerleri (98 cm'lik kumaş enleri)
    float dk=abs(fract(s/.98+.5)-.5)*.98,ppm=1./max(length(vec2(dFdx(s),dFdy(s))),1e-5); float dik=smoothstep(.012,0.,dk)*clamp(ppm*.02,0.,1.);
    vec2 g=vec2(ks,kh);
    vec2 du=vU*vec2(1./1.2,-1./.9); float yak=clamp(ppm/90.,0.,1.); vec2 p2=vec2(1./768.,1./576.); float j=texture(tDok,du).r,jx=texture(tDok,du+vec2(p2.x,0.)).r-j,jy=texture(tDok,du+vec2(0.,p2.y)).r-j;
    vec3 alb=mix(vec3(.0050,.0049,.0054),vec3(.0092,.0088,.0092),j*(.35+.65*yak)); float pur=mix(.60,.40,j*(.3+.7*yak)),met=0.; vec2 gd=vec2(jx,-jy)*.35*yak; float ao=1.-dik*.35;
    ao*=mix(.72,1.,smoothstep(.4,3.,h));
    vec3 A=isle(vU,d,L); vec2 gr=vec2(170./2048.);
    if(A.x>=0.){ vec2 uv=A.xy/2048.,dx=dFdx(vU)*vec2(1.,-1.)*gr*A.z,dy=dFdy(vU)*vec2(1.,-1.)*gr*A.z; float q=1./2048.; vec4 t=textureGrad(tKis,uv,dx,dy); float r1=textureGrad(tKis,uv+vec2(q,0.),dx,dy).r-t.r,r2=textureGrad(tKis,uv+vec2(0.,q),dx,dy).r-t.r;
      float alt=max(t.g,t.b),k2=smoothstep(.18,.62,alt); vec3 ren=mix(vec3(.96,.66,.27),vec3(.88,.86,.82),clamp(t.b-t.g*.2,0.,1.)); float iplik=.5+.5*sin((A.x+A.y)*2.4)*yak; alb=mix(alb,ren*(.74+.16*iplik),k2); met=k2*.92; pur=mix(pur,.40+.10*iplik,k2); gd=mix(gd,vec2(r1,-r2)*3.0,clamp(k2+.6*step(.02,t.r),0.,1.)); ao*=mix(1.,.55+.45*t.r,.5*k2); }
    float ks2=smoothstep(.055,.045,kc)+ (d==0?smoothstep(.045,.035,yar):0.); if(h<4.78||kc<.06){ ks2=clamp(ks2,0.,1.); alb=mix(alb,vec3(.95,.66,.28)*(.75+.25*sin((s+h)*160.)*yak),ks2); met=mix(met,.9,ks2); pur=mix(pur,.42,ks2); }
    vec3 N=normalize(N0-T*(g.x+gd.x)-vec3(0.,1.,0.)*(g.y+gd.y)); if(!gl_FrontFacing) N=-N; vec3 V=normalize(uGoz-vP);
    vec3 c=isikla(vP,N,V,alb,pur,met,ao,vec3(0.));
    // ipek parlaklığı: ışığa yakın açılarda yumuşak tüylenme
    float nv=clamp(dot(N,V),0.,1.); c+=sh(N)*pow(1.-nv,3.)*.030*ao*(1.-met)*(.6+.6*j); o=CIK(sisle(c,vP)); }`;

  // ---------- Mermer zemin ----------
  const ZEMIN_VS = `uniform mat4 uVP; uniform vec4 uAlan; uniform float uY; out vec3 vP; void main(){ vec2 q=vec2(float((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1:0),float((gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1:0)); vP=vec3(mix(uAlan.x,uAlan.z,q.x),uY,mix(uAlan.w,uAlan.y,q.y)); gl_Position=uVP*vec4(vP,1.); }`;
  const ZEMIN_FS = ORTAK + CIKIS + `in vec3 vP; out vec4 o; uniform sampler2DArray tMal; uniform sampler2D tYan,tZao; uniform vec2 uEkran; uniform float uYan,uIslak; uniform vec4 uKen[8]; uniform vec3 uLamba[8];
  void main(){ vec2 p=vP.xz; float r=length(p),b=atan(p.x,-p.y)/6.2831853+.5; vec3 V=normalize(uGoz-vP); float uz=length(uGoz-vP);
    // Kâbe'yi halka halka saran mermer döşeme
    float hal=floor(r/1.2),rm=(hal+.5)*1.2,ns=max(8.,floor(rm*6.2831853/.62/8.+.5)*8.),q=b*ns+.5*mod(hal,2.),id=mod(floor(q),ns); vec2 f=vec2(fract(q)*rm*6.2831853/ns,fract(r/1.2)*1.2),en=vec2(rm*6.2831853/ns,1.2);
    vec2 pa=normalize(p+1e-4),pt=vec2(-pa.y,pa.x); float fu=abs(dot(dFdx(p),pt))+abs(dot(dFdy(p),pt)),fv=abs(dot(dFdx(p),pa))+abs(dot(dFdy(p),pa)); vec2 kn=min(f,en-f); float der=max(smoothstep(.0022+fu*.75,.0022,kn.x)*min(1.,.0055/(fu+1e-5)),smoothstep(.0022+fv*.75,.0022,kn.y)*min(1.,.0055/(fv+1e-5)));
    vec4 h=h4(vec2(id,hal)); vec2 mu=vec2(dot(p,vec2(cos(h.x*6.3),sin(h.x*6.3))),dot(p,vec2(-sin(h.x*6.3),cos(h.x*6.3))))*.42+h.yz*5.; vec4 m=texture(tMal,vec3(mu,9.)); float yak=exp(-uz*.09);
    vec3 alb=vec3(.785,.782,.765)*(m.z*2.)*(.965+.07*h.y); alb=mix(alb,alb*vec3(1.,.985,.955),h.w*.6);
    // Hatîm içi hafif krem mermer
    float ao=1.; vec2 zu=p/52.+.5; if(abs(p.x)<26.&&abs(p.y)<26.) ao=mix(1.,texture(tZao,zu).r*1.06,smoothstep(26.,21.,max(abs(p.x),abs(p.y)))); ao=min(ao,1.);
    // revak altı: avlunun dışına çıktıkça kararır, lamba ışığı alır
    float dis=-1e3; for(int i=0;i<8;i++) dis=max(dis,dot(p,uKen[i].xy)-uKen[i].z); float ic=smoothstep(-.6,2.2,dis); ao*=mix(1.,.16,ic); vec3 lam=uLamba[0]*ic*.35;
    float leke=texture(tMal,vec3(p*.013,9.)).w; float pur=clamp((.115+.07*h.z)*(.7+m.w*.6)*(.75+leke*.5),.05,.5); float isl=uIslak*smoothstep(.45,.62,leke+.12*(h.w-.5)); pur=mix(pur,.035,isl); alb*=mix(1.,.80,isl);
    vec2 eg=(h.xw-.5)*.0052*(1.-isl)+(m.xy*2.-1.)*.05*yak*(1.-isl); vec3 N=normalize(vec3(eg.x,1.,eg.y));
    alb=mix(alb,vec3(.30,.29,.27),der*.62); pur=mix(pur,.6,der);
    float nv=clamp(dot(N,V),.001,1.); vec3 c=vec3(0.); float g=1.,nl=max(uGunes.y,0.);
    if(uGunesR.r>1e-4&&nl>0.){ g=golge(vP,vec3(0.,1.,0.))*(1.-ic); vec3 H=normalize(uGunes+V); float nh=max(dot(N,H),0.),a=max(pur*pur,.01),a2=a*a,dd=nh*nh*(a2-1.)+1.,F=.04+.96*pow(1.-max(dot(V,H),0.),5.); c+=alb/PI*uGunesR*nl*g+min(a2/(PI*dd*dd)*.25/max(nl*nv+.05,.05),30.)*F*uGunesR*nl*g; }
    c+=alb*(max(sh(vec3(0.,1.,0.)),0.)*ao+lam);
    float F=(.04+.96*pow(1.-nv,5.))*(1.-pur*.9)*(1.-der*.8); vec3 R=reflect(-V,N); vec3 ya=cevre(vec3(R.x,abs(R.y),R.z),pur+.12);
    if(uYan>0.){ vec2 s=gl_FragCoord.xy/uEkran+vec2(N.x*.9,N.z*.5)*.9*vec2(1.,1.)*min(1.,6./uz)-(N.xz-vec2(0.))*0.; float lod=pur*13.*mix(.45,1.,clamp(uz*.12,0.,1.)); vec3 t=textureLod(tYan,s,lod).rgb*.4+textureLod(tYan,s+vec2(0.,.010+pur*.05),lod+.6).rgb*.35+textureLod(tYan,s-vec2(0.,.010+pur*.05),lod+.6).rgb*.25; ya=mix(ya,t,uYan); }
    c+=ya*F*mix(1.,.5+.5*ao,.6); o=CIK(sisle(c,vP)); }`;

  // ---------- Mes'â zemini ----------
  const MESA_ZEMIN_FS = ORTAK + CIKIS + `in vec3 vP; out vec4 o; uniform sampler2DArray tMal; uniform sampler2D tYan,tZao; uniform vec2 uEkran,uKesit; uniform float uYan,uYesil; uniform vec3 uLamba[8]; uniform vec4 uOlcu;      // uOlcu: göz boyu, yarı en, koridor boyu, uç derinliği
  vec2 isik(vec2 p){ float D=uOlcu.x; if(p.y<=0.&&p.y>=-uOlcu.z){ float z=mod(p.y,D); if(p.x<0.) z=D-z; return texture(tZao,vec2(min(abs(p.x)/uOlcu.y,1.)*48.+.5,(1.-z/D)*16.+.5)/64.).rg; } float m=p.y>0.?0.:1.,z=m<.5?p.y:-uOlcu.z-p.y,x=m<.5?p.x:-p.x; return texture(tZao,vec2(clamp(x/uOlcu.y*.5+.5,0.,1.)*24.+.5,(1.-clamp(z/uOlcu.w,0.,1.))*16.+.5+20.*(m+1.))/64.).rg; }
  void main(){ vec2 p=vP.xz; vec3 V=normalize(uGoz-vP); float uz=length(uGoz-vP),ax=abs(p.x); vec2 en=vec2(.90,.60),q=p/en; q.x+=.5*mod(floor(q.y),2.); vec2 id=floor(q),f=fract(q)*en; float fu=fwidth(p.x),fv=fwidth(p.y); vec2 kn=min(f,en-f);
    float der=max(smoothstep(.0018+fu*.75,.0018,kn.x)*min(1.,.0045/(fu+1e-5)),smoothstep(.0018+fv*.75,.0018,kn.y)*min(1.,.0045/(fv+1e-5))); vec4 h=h4(id); vec4 m=texture(tMal,vec3(vec2(dot(p,vec2(cos(h.x*6.3),sin(h.x*6.3))),dot(p,vec2(-sin(h.x*6.3),cos(h.x*6.3))))*.42+h.yz*5.,9.)); float yak=exp(-uz*.09);
    vec3 alb=vec3(.73,.725,.705)*(m.z*2.)*(.96+.08*h.y); float cz=max(smoothstep(.05+fu,.05,abs(ax-1.25)),smoothstep(.05+fu,.05,abs(ax-15.6)))*min(1.,.1/(fu+1e-4)); alb=mix(alb,vec3(.045,.043,.042),cz);
    vec2 b=isik(p); float ao=b.x; vec3 lam=uLamba[0]*b.y*b.y; float zon=smoothstep(uKesit.x-4.,uKesit.x+3.,-p.y)*smoothstep(uKesit.y+4.,uKesit.y-3.,-p.y),ser=0.; for(int i=0;i<5;i++) ser+=exp(-abs(ax-(2.5+2.55*float(i)))*.55); lam+=vec3(.03,.62,.17)*uYesil*zon*(.35+.28*ser)*ao;
    float leke=texture(tMal,vec3(p*.017,9.)).w,pur=clamp((.10+.06*h.z)*(.7+m.w*.6)*(.75+leke*.5),.045,.5); vec2 eg=(h.xw-.5)*.0040+(m.xy*2.-1.)*.045*yak; vec3 N=normalize(vec3(eg.x,1.,eg.y)); alb=mix(alb,vec3(.28,.27,.25),der*.6); pur=mix(pur,.6,der);
    float nv=clamp(dot(N,V),.001,1.); vec3 c=alb*(max(sh(vec3(0.,1.,0.)),0.)*ao+lam); float F=(.075+.925*pow(1.-nv,4.))*(1.-pur*.8)*(1.-der*.8); vec3 R=reflect(-V,N),ya=cevre(vec3(R.x,abs(R.y),R.z),pur+.12);
    if(uYan>0.){ vec2 s=gl_FragCoord.xy/uEkran+vec2(N.x*.9,N.z*.5)*.9*min(1.,6./uz); float lod=pur*13.*mix(.45,1.,clamp(uz*.12,0.,1.)); vec3 t=textureLod(tYan,s,lod).rgb*.4+textureLod(tYan,s+vec2(0.,.010+pur*.05),lod+.6).rgb*.35+textureLod(tYan,s-vec2(0.,.010+pur*.05),lod+.6).rgb*.25; ya=mix(ya,t,uYan); }
    c+=ya*F*mix(1.,.5+.5*ao,.6); o=CIK(sisle(c,vP)); }`;

  // ---------- Gökyüzü ----------
  const GOK_FS = ORTAK + CIKIS + `in vec2 vU; out vec4 o; uniform mat4 uTersVP; uniform sampler2D tGok; uniform vec3 uAy; uniform vec2 uAyE; uniform vec3 uYildiz;
  float n2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h4(i).x,h4(i+vec2(1.,0.)).x,f.x),mix(h4(i+vec2(0.,1.)).x,h4(i+1.).x,f.x),f.y); }
  void main(){ vec4 q=uTersVP*vec4(vU*2.-1.,1.,1.); vec3 d=normalize(q.xyz/q.w-uGoz);
    float y=max(d.y,0.); vec3 c=textureLod(tGok,vec2(atan(d.z,d.x)/6.2831853,sqrt(asin(clamp(y,0.,1.))/(PI*.5))),0.).rgb;
    // çok ince yüksek bulut
    vec2 cu=d.xz/(y+.12)*1.4+uZaman*.0012; float b=n2(cu*vec2(1.,3.))*.5+n2(cu*vec2(2.3,6.)+4.)*.3+n2(cu*vec2(5.,13.)+9.)*.2; float inc=smoothstep(.60,1.05,b)*smoothstep(.02,.3,y); c+=inc*(uGunesR*.012*(1.+3.*pow(max(dot(d,uGunes),0.),8.))+c*.25);
    float cg=dot(d,uGunes); c+=uGunesR*(smoothstep(.999955,.99998,cg)*700.+exp((cg-1.)*5200.)*2.2+exp((cg-1.)*220.)*.075)*step(-.02,d.y);
    // ay: gerçek evresiyle
    float ca=dot(d,uAy); if(ca>.9998&&uAy.y>-.02){ vec3 sg=normalize(cross(uAy,vec3(0.,1.,0.))),yu=cross(sg,uAy); vec2 m=vec2(dot(d,sg),dot(d,yu))/.0062; float rr=dot(m,m); if(rr<1.){ vec3 n=vec3(m,sqrt(1.-rr)); float ev=uAyE.x; vec3 l=vec3(-sin(ev),0.,-cos(ev)); float gl=smoothstep(-.02,.12,dot(n,l)); float le=.72+.28*n2(m*3.+5.)+.18*n2(m*7.)-.15; c+=vec3(1.,.96,.88)*(gl*le*uAyE.y*smoothstep(1.,.86,rr)+.0004); } } c+=vec3(1.,.96,.9)*exp((ca-1.)*5000.)*uAyE.y*.02*step(0.,uAy.y);
    // yalnız en parlak yıldızlar (Harem'in ışığı öbürlerini boğar)
    if(uYildiz.x>0.){ vec3 e=vec3(d.x*cos(uYildiz.y)-d.y*sin(uYildiz.y),d.x*sin(uYildiz.y)+d.y*cos(uYildiz.y),d.z)*34.; vec3 id=floor(e); vec4 h=h4(id.xy+id.z*17.3); vec3 f=fract(e)-.5-(h.xyz-.5)*.6; float s=step(.965,h.w)*exp(-dot(f,f)*2600.); c+=vec3(.9,.95,1.)*s*uYildiz.x*(.5+.5*h.x)*smoothstep(.05,.3,y); }
    o=CIK(c); }`;
  const GOK_VS = `out vec2 vU; void main(){ vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.); vU=p*.5+.5; gl_Position=vec4(p,1.,1.); }`;

  const GOLGE_DUNYA_VS = `in vec3 aP; in vec4 iA,iB; uniform mat4 uVP; void main(){ vec3 p=aP*vec3(iA.w,iB.z,1.); p=vec3(iB.x*p.x+iB.y*p.z,p.y,-iB.y*p.x+iB.x*p.z)+iA.xyz; gl_Position=uVP*vec4(p,1.); }`;
  const GOLGE_FS = `void main(){}`;

  return { ORTAK, CIKIS, MALZEME, DUNYA_VS, DUNYA_FS, KISVE_VS, KISVE_FS, ZEMIN_VS, ZEMIN_FS, MESA_ZEMIN_FS, GOK_VS, GOK_FS, GOLGE_DUNYA_VS, GOLGE_FS, KATMAN: 12 };
})();
if (typeof module === 'object' && module && module.exports) module.exports = Golgeleme;
