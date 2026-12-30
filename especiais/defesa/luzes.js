// A noite na cidade: a luz comum a tudo (lua com sombra, postes, lanterna e clarão do tiro) e os materiais. Veio do protótipo Zumbis Blood.
// QUAL: 0 completo, 1 celular (sem sombra desenhada), 2 aparelho lento (sem textura fina).
import * as T from "../../comum/tres/three.min.js?v=02de06fb7f";

export const LUA = new T.Vector3(-0.42, 0.66, 0.62).normalize(), FOLGA = 20;
const RUIDO = `
float h1(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
float h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
float ru2(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float ru(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
export const LUZ = `
uniform vec3 uCam,uFrente,uLan; uniform float uTempo,uClarao,uAmb,uLiga; uniform vec2 uTam; uniform sampler2D uPostes; uniform mat4 uVPLuz; uniform sampler2DShadow uSombra;
const vec3 LUA=vec3(${LUA.x.toFixed(5)},${LUA.y.toFixed(5)},${LUA.z.toFixed(5)}), NEVOA=vec3(.040,.052,.090);
${RUIDO}
vec2 noMapa(vec3 P){ return (P.xz+${FOLGA.toFixed(1)})/(uTam+${(FOLGA * 2).toFixed(1)}); }
float sombra(vec3 P, vec3 N){
#if QUAL==0
  vec4 q=uVPLuz*vec4(P+N*.04,1.); vec3 c=q.xyz*.5+.5; if(any(lessThan(c,vec3(0)))||any(greaterThan(c,vec3(1)))) return 1.; vec2 t=vec2(1./1536.); float z=c.z-.0014;
  return .25*(texture(uSombra,vec3(c.xy+t*vec2(-.7,-.3),z))+texture(uSombra,vec3(c.xy+t*vec2(.7,.3),z))+texture(uSombra,vec3(c.xy+t*vec2(-.3,.7),z))+texture(uSombra,vec3(c.xy+t*vec2(.3,-.7),z)));
#else
  return 1.;
#endif
}
vec3 tom(vec3 x){ x*=1.3; return pow(clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.),vec3(1./2.2)); }
float brilho(vec3 N, vec3 L, vec3 V, float liso){ float e=exp2(2.+liso*8.); return min(pow(max(dot(N,normalize(L+V)),0.),e)*(e+8.)*.04,3.); }
vec3 iluminar(vec3 P, vec3 N, vec3 alb, float liso, float esp, float sss){
  vec3 V=normalize(uCam-P), c=alb*uAmb*mix(vec3(.034,.036,.056),vec3(.075,.092,.150),N.y*.5+.5), lua=vec3(.24,.31,.50)*uAmb; float s=sombra(P,N), ndl=dot(N,LUA);
  c+=alb*lua*s*max((ndl+sss)/(1.+sss),0.)+lua*s*esp*brilho(N,LUA,V,liso)*step(0.,ndl);
  vec2 uv=noMapa(P), d=3./(uTam+${(FOLGA * 2).toFixed(1)}); float a=texture2D(uPostes,uv).r; vec2 g=vec2(texture2D(uPostes,uv+vec2(d.x,0.)).r-texture2D(uPostes,uv-vec2(d.x,0.)).r,texture2D(uPostes,uv+vec2(0.,d.y)).r-texture2D(uPostes,uv-vec2(0.,d.y)).r);
  vec3 L=normalize(vec3(g.x*4.,.62-smoothstep(3.,5.5,P.y),g.y*4.)), poste=vec3(1.75,1.05,.50)*a*a*1.7*(1.-smoothstep(4.,9.,P.y));
  c+=alb*poste*max((dot(N,L)+sss)/(1.+sss),0.)+poste*esp*brilho(N,L,V,liso)*.6;
  vec3 q=P-uLan; float r2=dot(q,q), r=sqrt(r2); vec3 l=q/max(r,.01); float cone=smoothstep(.86,.985,dot(l,uFrente)); vec3 lan=uLiga*vec3(1.9,1.8,1.55)*cone*cone/(1.+r2*.024)*smoothstep(38.,18.,r)*mix(.22,1.,smoothstep(.5,6.,r));
  c+=alb*lan*max((dot(N,-l)+sss*.5)/(1.+sss*.5),0.)+lan*esp*min(brilho(N,-l,V,liso),2.5)+alb*vec3(8.,4.6,3.6)*uClarao/(1.+r2*.35)*max(dot(N,-l)*.8+.2,0.);
  return c; }
vec3 nevoa(vec3 c, vec3 P){ return mix(NEVOA*uAmb*.8+vec3(.05,.03,.014)*texture2D(uPostes,noMapa(P)).r,c,exp(-length(P-uCam)*mix(.017,.004,step(1.,uAmb-1.8)))); }
vec3 relevo(vec3 N, vec3 P, float h){
#if QUAL==0
  vec3 a=dFdx(P), b=dFdy(P), x=cross(b,N), y=cross(N,a); float d=dot(a,x); vec3 g=sign(d)*(dFdx(h)*x+dFdy(h)*y); float m=abs(d)*.75, t=length(g); if(t>m) g*=m/max(t,1e-20)*.6; return normalize(abs(d)*N-g);
#else
  return N;
#endif
}`;
const POSICAO = `vec4 p=vec4(position,1.); vec3 n=normal;
#ifdef USE_INSTANCING
  p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
  p=modelMatrix*p; n=mat3(modelMatrix)*n;`;
const PELE = `uniform sampler2D uPoses; attribute vec4 aOsso,aPeso,iA,iB,iC; attribute vec3 iD; varying vec3 vP,vN,vR,vD; varying float vCab; flat varying vec4 vI; flat varying vec3 vCor;
void soma(inout vec4 a, inout vec4 b, inout vec4 c, float w, float o, float f){ if(w<=0.) return; int k=int(o+.5)*3, l=int(f+.5); a+=w*texelFetch(uPoses,ivec2(k,l),0); b+=w*texelFetch(uPoses,ivec2(k+1,l),0); c+=w*texelFetch(uPoses,ivec2(k+2,l),0); }
void corpo(){ vec3 r=position, n=normal; vR=r; vI=iC; vCor=iD;
  float k=smoothstep(1.495,1.565,r.y)*step(abs(r.x),.14); vec3 m=vec3(0.,1.84,.02), d=normalize(r-vec3(0.,1.69,.01)); vCab=k; vD=d;
  r+=n*(1.-k)*mix(.056,.030,smoothstep(.62,.72,length(vec2(abs(r.x)-.175,r.y-1.415))*step(.16,abs(r.x))));  // fofinho
  r=mix(r,m+d*vec3(.345,.32,.32)*iC.z,k); n=mix(n,d,k); if(iC.z<.05) r=mix(r,vec3(0.,1.54,0.),k);
  vec4 a=vec4(0),b=vec4(0),c=vec4(0), O=aOsso, W=aPeso; float f=iB.w; soma(a,b,c,W.x*(1.-f),O.x,iB.y); soma(a,b,c,W.y*(1.-f),O.y,iB.y); soma(a,b,c,W.z*(1.-f),O.z,iB.y); soma(a,b,c,W.w*(1.-f),O.w,iB.y);
  soma(a,b,c,W.x*f,O.x,iB.z); soma(a,b,c,W.y*f,O.y,iB.z); soma(a,b,c,W.z*f,O.z,iB.z); soma(a,b,c,W.w*f,O.w,iB.z);
  vec4 q=vec4(r,1.); vec3 P=vec3(dot(a,q),dot(b,q),dot(c,q)), N=vec3(dot(a.xyz,n),dot(b.xyz,n),dot(c.xyz,n));
  P.z-=max(iC.w,0.)*.16*P.y*step(-.5,iC.w); float de=max(-iC.w,0.); P*=vec3(1.+de*.7,1.-de*.96,1.+de*.7); // dor inclina para trás; derreter achata
  float s=sin(iA.w), co=cos(iA.w); vP=vec3(co*P.x+s*P.z,P.y,co*P.z-s*P.x)*iB.x+iA.xyz; vN=vec3(co*N.x+s*N.z,N.y,co*N.z-s*N.x); }`;

export class Luzes {
  /** piso 1: a TV vê de cima e não precisa da sombra desenhada. */
  constructor(L, nivel, piso = 0) {
    this.piso = piso; this.qual = Math.max(piso, nivel >= 3 ? 2 : nivel >= 1 ? 1 : 0); this.mats = []; this.lixo = [];
    this.u = { uCam: { value: new T.Vector3() }, uFrente: { value: new T.Vector3(0, 0, -1) }, uLan: { value: new T.Vector3() }, uTempo: { value: 0 }, uClarao: { value: 0 }, uAmb: { value: 1.45 }, uLiga: { value: 1 }, uTam: { value: new T.Vector2(L.larg, L.fundo) }, uPostes: { value: null }, uVPLuz: { value: new T.Matrix4() }, uSombra: { value: null } };
    const p = new T.DepthTexture(1536, 1536); p.compareFunction = T.LessEqualCompare; p.minFilter = p.magFilter = T.LinearFilter; this.alvo = new T.WebGLRenderTarget(1536, 1536, { depthTexture: p, depthBuffer: true }); this.u.uSombra.value = p; this.cam = new T.OrthographicCamera(-19, 19, 19, -19, 1, 90); this.fazem = [];
  }
  mat(vertexShader, fragmentShader, o = {}) { const { uniforms, defines, ...r } = o, m = new T.ShaderMaterial({ vertexShader, fragmentShader: LUZ + fragmentShader, uniforms: { ...this.u, ...uniforms }, defines: { QUAL: this.qual, ...defines }, ...r }); this.mats.push(m); return m; }
  /** Tudo que é de massinha ou de açúcar: montagens, bolo, a turma, chapéus, armas. */
  massa({ alfa = 1, perto = false, claro = 0 } = {}) {
    return this.mat(`varying vec3 vP,vN,vC; void main(){ ${POSICAO} vP=p.xyz; vN=n; vC=color;
#ifdef USE_INSTANCING_COLOR
  vC*=instanceColor;
#endif
  gl_Position=projectionMatrix*viewMatrix*p; ${perto ? "gl_Position.z=(-1.+(gl_Position.z/gl_Position.w+1.)*.04)*gl_Position.w;" : ""} }`,
    `varying vec3 vP,vN,vC; void main(){ vec3 N=normalize(vN), V=normalize(uCam-vP); vec3 c=iluminar(vP,N,vC*.85,.62,.16,.25)+vC*vec3(.14,.17,.26)*pow(1.-max(dot(N,V),0.),3.)+vC*${claro.toFixed(2)}; gl_FragColor=vec4(tom(${perto ? "c" : "nevoa(c,vP)"}),${alfa.toFixed(2)}); }`, { vertexColors: true, transparent: alfa < 1, depthWrite: alfa === 1 });
  }
  /** O corpo de doce. iC: receita, semente, cabeça, dor (negativo: derretendo). Receitas: 0 biscoito, 1 jujuba, 2 chocolate, 3 bengala, 4 marshmallow, 5 caramelo. */
  doce(poses) {
    this.poses = { uPoses: { value: poses } };
    return this.mat(PELE + "void main(){ corpo(); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }", `varying vec3 vP,vN,vR,vD; varying float vCab; flat varying vec4 vI; flat varying vec3 vCor;
float bolinha(vec3 p, float r, out float h){ vec3 i=floor(p), f=fract(p)-.5; h=h1(i+vI.y*7.); vec3 o=(vec3(h1(i+1.3),h1(i+2.7),h1(i+5.1))-.5)*.5; return smoothstep(r,r*.75,length(f-o))*step(.42,h); }
vec3 festa(float h){ h=fract(h*7.3); return h<.2?vec3(1.,.22,.30):h<.4?vec3(1.,.75,.10):h<.6?vec3(.20,.70,1.):h<.8?vec3(.35,.85,.35):vec3(1.,.45,.75); }
void main(){ vec3 R=vR, N=normalize(vN), V=normalize(uCam-vP), S=R+vI.y*17., c=vCor, alb=c; float t=vI.x, liso=.6, esp=.18, sss=.3, h=0., luz=0., q; bool cab=vCab>.5; float bx=abs(R.x);
  vec2 om=vec2(bx-.175,R.y-1.415); float ao=dot(om,vec2(.766,-.643)); bool memb=!cab&&ao>.02&&bx>.16&&R.y>.72&&abs(dot(om,vec2(.643,.766)))<.085;
#if QUAL<2
  float gr=ru(S*38.);
#else
  float gr=.5;
#endif
  vec3 creme=vec3(1.,.95,.88);
  if(t<.5){ alb=c*(.74+.42*gr); liso=.25; esp=.05; h=gr*.004; // biscoito com glacê
    float g=0.; if(memb) g=smoothstep(.016,.010,abs(ao-.47+.012*sin(R.y*90.+R.z*70.))); else if(!cab){ g=smoothstep(.016,.010,abs(R.y-.20+.014*sin(atan(R.z,bx-.1)*6.))); g=max(g,smoothstep(.014,.008,abs(R.y-.93+.012*sin(atan(R.x,R.z)*9.)))); } alb=mix(alb,creme,g); h+=g*.012; }
  else if(t<1.5){ sss=.9; liso=.85; esp=.5; luz=.10; alb=c*(.75+.35*R.y*.5); float b=step(.86,gr)*.5; alb+=b*.35; }  // jujuba
  else if(t<2.5){ liso=.85; esp=.42; alb=c; float b=0., k; b=bolinha(S*15.,.24,k); if(memb||cab&&vD.y<.45) b=0.; alb=mix(alb,festa(k),b); h=b*.008; } // chocolate com granulado
  else if(t<3.5){ float a=memb?ao*7.:cab?vD.y*1.6+atan(vD.x,vD.z)*.32:R.y*5.+R.x*3.; alb=mix(creme,c,smoothstep(.46,.54,abs(fract(a)*2.-1.))); liso=.85; esp=.4; } // bengala doce
  else if(t<4.5){ alb=mix(c,creme,.35+.25*gr); liso=.15; esp=.03; sss=.8; luz=.05; h=gr*.003; }
  else { sss=.7; liso=.92; esp=.55; luz=.08; alb=c*(.7+.5*smoothstep(-.2,.6,sin(R.y*26.+sin(R.x*20.)*1.5))); }
  if(!cab&&!memb&&R.z>0.&&(t<.5||t>3.5)) for(int i=0;i<3;i++){ q=smoothstep(.030,.024,length(vec2(R.x,R.y-1.32+float(i)*.12))); alb=mix(alb,festa(vI.y+float(i)*.37),q); h+=q*.014; esp=mix(esp,.4,q); } // botões
  if(cab&&vI.z>.05){ vec2 f=vD.xy; if(vD.z>0.){ // a cara: olhos grandes, bochechas e sorriso
      float bo=smoothstep(.17,.05,length(vec2(abs(f.x)-.60,f.y+.24))); alb=mix(alb,vec3(1.,.36,.42),bo*.55);
      vec2 e=vec2(abs(f.x)-.32,f.y-.10); float pis=step(.965,fract(uTempo*.23+vI.y*3.)), ol=length(e*vec2(1.,mix(.80,6.,pis))); float b=smoothstep(.215,.200,ol); alb=mix(alb,vec3(.96),b); esp=mix(esp,.5,b); h*=1.-b;
      alb=mix(alb,vec3(.03,.02,.04),smoothstep(.135,.120,length((e+vec2(.03*sign(f.x)*sign(f.x),.02))*vec2(1.,.85)))*(1.-pis)); alb=mix(alb,vec3(1.),smoothstep(.050,.036,length(vec2(f.x-.35*sign(f.x)-.02,f.y-.17)))*(1.-pis)); luz=mix(luz,.10,b);
      float d=length(vec2(f.x,(f.y+.18)*1.05)); float so=smoothstep(.035,.018,abs(d-.27))*step(f.y,-.27); float bc=smoothstep(.245,.225,d)*smoothstep(-.29,-.31,f.y); alb=mix(alb,vec3(.16,.03,.05),max(so,bc)); alb=mix(alb,vec3(1.,.42,.50),bc*smoothstep(-.37,-.41,f.y)); }
    if(t<2.5&&t>1.5){ float cal=smoothstep(.42,.46,vD.y+.10*sin(atan(vD.x,vD.z)*5.)); alb=mix(alb,vec3(1.,.72,.80),cal); h+=cal*.01; } }
  if(vI.z<.05&&vCab>.3) alb=creme;
  N=relevo(N,vP,h); vec3 l=iluminar(vP,N,alb,liso,esp,sss)+alb*(luz+.055); l+=alb*vec3(.42,.46,.62)*pow(1.-max(dot(N,V),0.),2.5); l+=vec3(.9,.55,.6)*max(vI.w,0.)*.22; gl_FragColor=vec4(tom(nevoa(l,vP)),1.); }`, { uniforms: this.poses });
  }
  predio() {
    return this.mat(`attribute vec3 iMin; attribute vec4 iMax,iCor; varying vec3 vP,vN; flat varying vec4 vC; flat varying float vM; void main(){ vP=mix(iMin,iMax.xyz,position+.5); vN=normal; vC=iCor; vM=iMax.w; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    `varying vec3 vP,vN; flat varying vec4 vC; flat varying float vM; void main(){ vec3 N=normalize(vN), alb=vC.rgb, emi=vec3(0); float liso=.2, esp=.04, h=0.;
  if(vM<3.5){ if(N.y>.5) alb=vec3(.62,.67,.76); else { float u=abs(N.x)>.5?vP.z:vP.x, y=vP.y, k=floor(vC.w), luzes=fract(vC.w)/.9, fl=floor(y/3.), co=floor(u/2.), fu=fract(u/2.), fv=fract(y/3.), perto=1.-smoothstep(12.,34.,length(vP-uCam)); bool conc=vC.b>vC.r, baixo=vM>1.5;
      if(!conc){ float ro=floor(y/.085), bx=u/.24+.5*mod(ro,2.); vec2 q=abs(vec2(fract(bx),fract(y/.085))-.5); float ju=max(smoothstep(.455,.49,q.x),smoothstep(.38,.47,q.y)); alb*=mix(1.,.72+.55*h2(vec2(floor(bx),ro)),perto); alb=mix(alb,vec3(.20,.18,.17),ju*.55*perto); h=-ju*.004*perto; }
      else { float pl=max(smoothstep(.485,.5,abs(fract(u/4.)-.5)),smoothstep(.49,.5,abs(fract(y/1.5)-.5))); alb*=(.86+.25*ru2(vec2(u,y)*1.7))*(1.-pl*.35); }
      alb*=.75+.35*ru2(vec2(u*.35,y*.5)); alb*=mix(.55,1.,smoothstep(0.,1.1,y)); float cv=smoothstep(.93,.95,fv); if(y>2.75){ alb=mix(alb,vec3(.23,.225,.23),cv); alb=mix(alb,vec3(.6,.66,.76),smoothstep(.985,.99,fv)); }
      vec4 j=vec4(.24,.76,.30,.78); bool tem=y>3.||h2(vec2(k+3.,co))<.62; if(baixo&&y>2.9) tem=false; bool vid=false;
      if(tem&&fu>j.x&&fu<j.y&&fv>j.z&&fv<j.w){ vec2 q=vec2((fu-j.x)/(j.y-j.x),(fv-j.z)/(j.w-j.z)); float mo=max(max(step(.93,q.x)+step(q.x,.07),step(.94,q.y)+step(q.y,.06)),max(step(abs(q.x-.5),.03),step(abs(q.y-.55),.02))), r=h2(vec2(k*1.7+fl*3.1,co+fl*7.)); vid=true;
        if(mo>.5) alb=vec3(.30,.30,.31); else if(r<(baixo?.45:luzes)){ vec3 lz=r<.04?vec3(.35,.55,.95):vec3(1.,.62,.27); emi=lz*.8*(.55+.45*q.y)*(.55+.45*smoothstep(.15,.5,abs(q.x-.5)+.1*r))*(.7+.6*fract(r*77.)); alb=vec3(.03); } else { alb=vec3(.018,.022,.030); liso=.9; esp=.55; vec3 rf=reflect(normalize(vP-uCam),N); emi=vec3(.020,.030,.050)*(1.+2.*max(rf.y,0.)); } }
      else if(tem&&fu>j.x-.03&&fu<j.y+.03&&fv>j.z-.045&&fv<=j.z) alb=vec3(.62,.68,.78); if(vid) h=0.; } }
  else if(vM<8.5){ liso=.8; esp=.55; float s=smoothstep(.30,.95,ru2(vP.xz*2.)*.6+ru2(vP.xz*9.)*.4+N.y*.62-.35); if(N.y>.5){ alb=mix(alb,vec3(.66,.71,.80),s); esp*=1.-s; } if(vP.y<.42) alb*=.6; }
  else if(vM<9.5){ liso=.95; esp=.9; emi=vec3(.02,.028,.045); float ge=smoothstep(1.10,.90,vP.y+ru2(vec2(vP.x+vP.z,vP.y)*14.)*.18); if(N.y<.5){ alb=mix(alb,vec3(.40,.44,.50),ge); esp*=1.-ge; } }
  else if(vM<10.5){ alb=mix(vec3(.95),vec3(.85,.05,.08),step(.5,fract(vP.y*2.2+(vP.x+vP.z)*1.6))); esp=.4; liso=.8; if(vP.y>3.9) alb=vec3(.6,.66,.76); }  // poste de bengala doce
  else if(vM<12.5){ emi=vec3(3.4,2.1,1.0); alb=vec3(0); }
  else { float ta=smoothstep(.44,.47,abs(fract(vP.y*3.3)-.5)); alb*=(.75+.4*ru2(vec2(vP.x+vP.z,vP.y)*vec2(3.,22.)))*(1.-ta*.6); if(N.y>.5) alb=mix(vec3(.62,.67,.76),alb,step(.72,ru2(vP.xz*3.))); }
  N=relevo(N,vP,h); gl_FragColor=vec4(tom(nevoa(iluminar(vP,N,alb,liso,esp,0.)+emi,vP)),1.); }`);
  }
  chao(tipos, perto) {
    return this.mat("varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }", `varying vec3 vP; uniform sampler2D uTipos,uPerto; void main(){ vec3 P=vP, N=vec3(0,1,0); vec2 uv=P.xz/uTam; bool den=uv.x>0.&&uv.y>0.&&uv.x<1.&&uv.y<1.; vec3 t=den?texture2D(uTipos,uv).rgb:vec3(1.,0.,0.); float cos_=den?texture2D(uPerto,uv).r:0.;
  float n=ru2(P.xz*1.3)*.6+ru2(P.xz*4.7)*.3+ru2(P.xz*17.)*.1, g=ru2(P.xz*60.); vec3 neve=vec3(.60,.65,.74)*(.80+.25*n), as=vec3(.052,.054,.064)*(.7+.6*g)*(.75+.5*n);
  vec2 p=P.xz/vec2(1.,.5); p.x+=.5*mod(floor(p.y),2.); vec2 q=abs(fract(p)-.5); float ju=max(smoothstep(.46,.49,q.x),smoothstep(.42,.48,q.y)); vec3 pe=vec3(.150,.120,.105)*(.7+.6*h2(floor(p)))*(.8+.4*n); pe=mix(pe,vec3(.045),ju*.7);
  float sujo=smoothstep(.50,.68,n+cos_*.30), sp=smoothstep(.62,.80,n+cos_*.22); vec3 alb=mix(as,neve*.8,sujo*.85); alb=mix(alb,mix(pe,neve*.8,sp*.8),t.g); float ag=smoothstep(.4,.6,t.b), molha=(1.-mix(sujo,sp,t.g)), esp=mix(.05,.34,molha), liso=mix(.25,.78,molha);
  float ra=smoothstep(.035,.0,abs(ru2(P.xz*.9+4.)-.5)); alb=mix(alb,mix(vec3(.10,.19,.27)*(.8+.4*n),vec3(.55,.68,.80),ra*.6+.25*smoothstep(.6,.8,n)),ag); esp=mix(esp,.7,ag); liso=mix(liso,.9,ag); alb*=1.-.38*smoothstep(.25,.9,cos_)*(1.-ag);
  N=relevo(N,P,mix(mix(g*.0018+n*.006,n*.05+g*.004,sujo),-ju*.006+n*.004,t.g)*(1.-ag)*exp(-length(P-uCam)*.06)); vec3 c=iluminar(P,N,alb,liso,esp,0.);
#if QUAL<2
  c+=step(.9965,h2(floor(P.xz*55.)))*sujo*(1.-ag)*exp(-length(P-uCam)*.12)*dot(c,vec3(1.2));
#endif
  gl_FragColor=vec4(tom(nevoa(c,P)),1.); }`, { uniforms: { uTipos: { value: tipos }, uPerto: { value: perto } } });
  }
  ceu() {
    return this.mat("varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }", `varying vec3 vD; void main(){ vec3 d=normalize(vD); float y=max(d.y,0.); vec3 c=mix(vec3(.060,.070,.130),vec3(.010,.014,.036),smoothstep(0.,.55,y)); float az=atan(d.x,d.z), b=max(0.,1.-abs(d.y-.40-.05*sin(az*2.))/.22), o=.5+.5*sin(az*3.+uTempo*.05), f=.6+.4*sin(az*17.+4.*ru2(vec2(az*4.,uTempo*.1))+d.y*18.);
  c+=vec3(.012,.095,.060)*b*b*o*f*1.8+vec3(.09,.02,.11)*b*o*f*smoothstep(.36,.62,d.y); float m=dot(d,LUA); c+=vec3(1.5,1.5,1.35)*smoothstep(.9985,.9988,m)*(.75+.3*ru(d*70.))+vec3(.09,.12,.19)*pow(max(m,0.),220.)+vec3(.03,.04,.07)*pow(max(m,0.),18.);
  vec3 g=floor(d*170.); float e=h1(g); if(e>.9975&&y>.06) c+=vec3(.75,.8,.95)*(e-.9975)*400.*smoothstep(.5,.1,length(fract(d*170.)-.5))*smoothstep(.06,.3,y); gl_FragColor=vec4(tom(mix(NEVOA*1.2,c,smoothstep(-.02,.20,d.y))),1.); }`, { side: T.BackSide, depthWrite: false });
  }
  neve() { return this.mat(`uniform vec3 uCam; uniform float uTempo; varying float vA; float hh(float n){ return fract(sin(n*127.1)*43758.5453); }
void main(){ float i=position.x; vec3 b=vec3(hh(i),hh(i+.31),hh(i+.67))*vec3(36.,14.,36.); float v=.9+hh(i+.11)*1.3; b+=vec3(sin(uTempo*.8+i)*.35+uTempo*.55,-uTempo*v,cos(uTempo*.6+i*1.7)*.3); vec3 o=uCam-vec3(18.,6.,18.), P=o+mod(b-o,vec3(36.,14.,36.)); gl_Position=projectionMatrix*viewMatrix*vec4(P,1.); gl_PointSize=clamp(30./gl_Position.w,1.,7.); vA=smoothstep(18.,6.,length(P-uCam))*smoothstep(.5,1.4,gl_Position.w); }`, "varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vec3(.78,.83,.94),vA*.6*smoothstep(1.,.3,r)); }", { transparent: true, depthWrite: false }); }
  /** Brilho redondo em volta dos postes, e o clarão na boca da arma (iM: lugar e tamanho). */
  halo(perto) { return this.mat(`varying vec2 q; varying float vD; uniform vec3 uCam; void main(){ q=position.xy*2.; vec4 m=instanceMatrix*vec4(0,0,0,1); float s=length(instanceMatrix[0].xyz); vD=length(m.xyz-uCam); vec4 v=viewMatrix*m; v.xy+=position.xy*s; gl_Position=projectionMatrix*v; ${perto ? "gl_Position.z=-.985*gl_Position.w;" : "gl_Position.z-=.002*gl_Position.w;"} }`,
    `varying vec2 q; varying float vD; void main(){ float r=length(q); ${perto ? "float a=atan(q.y,q.x)+uTempo*40., p=pow(max(0.,1.-r),1.6)*(.5+.9*pow(abs(sin(a*2.5)),3.))+pow(max(0.,1.-r*2.6),1.5); gl_FragColor=vec4(vec3(1.,.62,.72)*p*1.8*min(1.,uClarao*1.4),1.);" : "gl_FragColor=vec4(vec3(1.,.62,.28)*pow(max(1.-r,0.),2.6)*.45*exp(-vD*.016),1.);"} }`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending }); }
  /** As mãos de luva e a pistola de jujuba. uPecas: corpo, ferrolho, pente, mão esquerda. */
  mao() { this.pecas = [0, 1, 2, 3].map(() => new T.Matrix4()); return this.mat(`attribute vec2 aM; uniform mat4 uPecas[4]; uniform float uSoMao; varying vec3 vP,vN,vR; flat varying float vM; void main(){ vec4 p=uPecas[int(aM.x+.5)]*vec4(position,1.); vec3 n=mat3(uPecas[int(aM.x+.5)])*normal; vM=aM.y; vR=position; vP=p.xyz; vN=n; gl_Position=projectionMatrix*vec4(p.x,p.y,-p.z,1.); gl_Position.z=(-1.+(gl_Position.z/gl_Position.w+1.)*.04)*gl_Position.w; if(uSoMao>.5&&(aM.y<2.5||aM.y>4.5)) gl_Position=vec4(2.,2.,2.,1.); }`,
    `varying vec3 vP,vN,vR; flat varying float vM; void main(){ vec3 N=normalize(vN), a; float liso=.7, esp=.5, h=0., s=.3; float n=ru(vR*90.), m=ru(vR*500.);
  if(vM<.5){ a=vec3(.95,.92,.86); } else if(vM<1.5){ a=vec3(1.,.20,.42); liso=.88; esp=.8; s=.8; } else if(vM<2.5){ a=vec3(.20,.72,.95); liso=.85; s=.7; } else if(vM<3.5){ a=vec3(.80,.10,.12)*(.75+.35*m+.2*n); esp=.03; liso=.1; h=m*.0006; } else if(vM<4.5){ a=mix(vec3(.90,.88,.84),vec3(.16,.42,.72),step(.5,fract(vR.z*14.)))*(.7+.4*m); esp=.02; liso=.1; h=m*.001; } else a=vec3(1.,.8,.2);
  N=relevo(N,vP,h); vec3 V=normalize(-vP), L=normalize(vec3(-.35,.8,-.45)), l2=normalize(vec3(.5,.6,-.2)); float po=texture2D(uPostes,noMapa(uCam)).r; vec3 c=a*vec3(.16,.18,.26)*(N.y*.5+.8);
  c+=(a*max((dot(N,L)+s)/(1.+s),0.)+esp*brilho(N,L,V,liso)*.35)*(vec3(1.7,1.05,.5)*po*po*1.1+vec3(.42,.42,.46)); c+=(a*max(dot(N,l2),0.)+esp*brilho(N,l2,V,liso)*.4)*vec3(.28,.36,.56); vec3 q=vec3(.07,-.05,.62)-vP; c+=(a*max(dot(N,normalize(q)),0.)+esp*.15)*vec3(8.,4.4,3.6)*uClarao*.3/(.05+dot(q,q)); gl_FragColor=vec4(tom(c),1.); }`, { side: T.DoubleSide, uniforms: { uPecas: { value: this.pecas }, uSoMao: { value: 0 } } }); }

  // ---------- a sombra da lua ----------
  /** Quem faz sombra: a malha e o jeito dela (massa, doce ou predio). */
  faz(m, jeito) {
    this.escuro ??= {}; const V = { massa: `uniform mat4 uVPLuz; void main(){ ${POSICAO} gl_Position=uVPLuz*p; }`, doce: "uniform mat4 uVPLuz; " + PELE + "void main(){ corpo(); gl_Position=uVPLuz*vec4(vP,1.); }", predio: "uniform mat4 uVPLuz; attribute vec3 iMin; attribute vec4 iMax; void main(){ gl_Position=iMax.w>10.5&&iMax.w<12.5?vec4(2.,2.,2.,1.):uVPLuz*vec4(mix(iMin,iMax.xyz,position+.5),1.); }" };
    const e = (this.escuro[jeito] ??= new T.ShaderMaterial({ vertexShader: V[jeito], fragmentShader: "void main(){ gl_FragColor=vec4(1.); }", uniforms: { uVPLuz: this.u.uVPLuz, ...(jeito === "doce" ? this.poses : {}) }, side: T.DoubleSide })); this.fazem.push([m, e]); return m;
  }
  sombrear(r, cena, x, z) {
    if (this.qual) return; const c = this.cam, passo = 38 / 1536; c.position.set(x, 0, z).addScaledVector(LUA, 45); c.up.set(0, 1, 0); c.lookAt(x, 0, z); c.updateMatrixWorld(); const v = c.matrixWorldInverse; // anda de ponto em ponto, senão a sombra treme
    const o = new T.Vector3(0, 0, 0).applyMatrix4(v); c.left = -19 - (((o.x % passo) + passo) % passo) * -1; c.right = c.left + 38; c.bottom = -19 + (((o.y % passo) + passo) % passo); c.top = c.bottom + 38; c.updateProjectionMatrix(); this.u.uVPLuz.value.multiplyMatrices(c.projectionMatrix, v);
    const some = [], volta = [], faz = new Map(this.fazem); for (const m of cena.children) { const e = faz.get(m); if (e && m.visible) { volta.push([m, m.material]); m.material = e; } else if (m.visible) { some.push(m); m.visible = false; } }
    this.u.uSombra.value = null; r.setRenderTarget(this.alvo); r.clear(); r.render(cena, c); r.setRenderTarget(null); this.u.uSombra.value = this.alvo.depthTexture; for (const [m, a] of volta) m.material = a; for (const m of some) m.visible = true;
  }
  /** Aparelho lento: desenho mais simples. */
  nivel(n) { const q = Math.max(this.piso, n >= 3 ? 2 : n >= 1 ? 1 : 0); if (q === this.qual) return false; this.qual = q; for (const m of this.mats) { m.defines.QUAL = q; m.needsUpdate = true; } return true; }
  soltar() { for (const m of this.mats) m.dispose(); for (const m of Object.values(this.escuro ?? {})) m.dispose(); this.alvo.depthTexture.dispose(); this.alvo.dispose(); }
}
