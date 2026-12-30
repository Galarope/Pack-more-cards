// All colour maths is done directly in sRGB: textures are uploaded untouched and written out untouched.
const COMMON = /* glsl */`
precision highp float;
float hash(vec2 p){ p=fract(p*vec2(234.34,435.345)); p+=dot(p,p+34.23); return fract(p.x*p.y); }
vec2 hash2(vec2 p){ return vec2(hash(p),hash(p+17.3)); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+7.1; a*=.5; } return s; }
vec3 hue(float h){ return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.); }
vec3 irid(float t){ return .55+.45*cos(6.2832*(t+vec3(0.,.33,.67))); }
// x: distance to cell border, y: cell id
vec2 voro(vec2 p){ vec2 n=floor(p),f=fract(p),mr; float md=8.,id=0.; vec2 mg;
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=vec2(i,j),o=hash2(n+g),r=g+o-f; float d=dot(r,r); if(d<md){md=d;mr=r;mg=g;id=hash(n+g+3.1);} }
  md=8.; for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 g=mg+vec2(i,j),o=hash2(n+g),r=g+o-f; if(dot(mr-r,mr-r)>.00001) md=min(md,dot(.5*(mr+r),normalize(r-mr))); }
  return vec2(md,id); }
float rrect(vec2 uv,float r){ vec2 q=abs((uv-.5)*vec2(1.,1.4))-vec2(.5,.7)+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
`;

const TANGENT_VERT = /* glsl */`
varying vec2 vUv; varying vec3 vV;
void main(){ vUv=uv; vec3 cam=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz; vV=cam-position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;

export const cardFront = {
  vertexShader: TANGENT_VERT,
  fragmentShader: COMMON + /* glsl */`
uniform sampler2D tBg,tSub,tPrint; uniform float uFinish,uRar,uTime,uSeed,uLit,uFull; uniform vec3 uCol;
varying vec2 vUv; varying vec3 vV;
vec3 cosmos(vec2 p,vec2 par){
  float n=fbm(p*3.+par*.6+uTime*.03+uSeed), m=fbm(p*5.-par*.9+n*1.6-uTime*.02);
  vec3 c=mix(vec3(.04,.01,.12),vec3(.38,.08,.62),smoothstep(.25,.75,n)); c=mix(c,vec3(.05,.65,.85),smoothstep(.45,.85,m)*.75); c=mix(c,vec3(1.,.35,.65),smoothstep(.55,.9,n*m*2.)*.7);
  for(int k=1;k<=3;k++){ float s=float(k); vec2 q=p*(9.+s*7.)-par*(1.6/s)*4.+s*13.; vec2 i=floor(q),o=hash2(i+uSeed)*.7+.15; float d=length(fract(q)-o); float tw=.5+.5*sin(uTime*(1.+hash(i)*3.)+hash(i+4.)*6.3); c+=smoothstep(.09,.0,d)*step(.55,hash(i+9.))*(.4+tw); }
  return c;
}
void main(){
  float d=rrect(vUv,.055); float aa=fwidth(d); float a=1.-smoothstep(-aa,0.,d); if(a<.02) discard;
  vec3 v=normalize(vV); vec2 par=v.xy/max(v.z,.4);
  float ph=dot(par,vec2(.9,.7));
  vec2 bu=.5+(vUv-.5)*.93-par*.07, su=vUv+par*.03;
  bool isNeg=uFinish>3.5&&uFinish<4.5, isCos=uFinish>4.5||uRar>6.5;
  vec3 bg=texture2D(tBg,bu).rgb; vec4 sub=texture2D(tSub,su);
  if(isNeg){ float g=.006+.02*length(par); bg=vec3(texture2D(tBg,bu+vec2(g,0)).r,bg.g,texture2D(tBg,bu-vec2(g,0)).b); vec4 s1=texture2D(tSub,su+vec2(g,0)),s2=texture2D(tSub,su-vec2(g,0)); sub=vec4(s1.r,sub.g,s2.b,max(sub.a,max(s1.a,s2.a))); }
  if(isCos){ vec3 cs=cosmos(vUv*vec2(1.,1.4)-par*.12,par); bg=uRar>6.5&&uFinish<4.5?mix(bg,cs+bg*.6,.75):mix(cs,cs+bg*.35,.35); }
  // finish on the scene layer
  if(uFinish>.5&&uFinish<1.5){ float t=vUv.x*.7+vUv.y+ph*1.6; float b=pow(.5+.5*sin(t*11.),2.); float br=.85+.15*sin((vUv.x*1.4-vUv.y)*420.); bg=mix(bg,bg*.45+irid(t*1.3)*.62*br,.35+.5*b); }
  float sh=texture2D(tSub,vUv+vec2(-.02,.026)-par*.02).a; bg*=1.-.36*sh;
  // slow light behind the best cards
  if(uRar>3.5){ vec2 q=(vUv-vec2(.5,.55))*vec2(1.,1.4); vec2 a2=normalize(q+.0001); float r=smoothstep(.42,.85,noise(a2*4.5+uTime*.12)*.6+noise(a2*11.-uTime*.09)*.45); bg+=mix(vec3(1.,.93,.78),irid(vUv.y*.6+ph+uTime*.05),step(5.5,uRar)*.7)*r*.42*smoothstep(.85,.1,length(q)); }
  vec4 pr=texture2D(tPrint,vUv); if(uRar>3.5){ float w=smoothstep(.72,.95,min(pr.r,min(pr.g,pr.b)))*step(.17,vUv.y); pr.rgb=mix(pr.rgb,pr.rgb*(.62+.62*(uRar>4.5?irid(vUv.x*.7+ph*1.3+uTime*.05):vec3(1.,.86,.58)*(.75+.5*sin(vUv.x*5.+ph*9.)))),w*.8); }
  if(uFull<.5) bg=mix(bg,pr.rgb,pr.a);
  vec3 c=mix(bg,sub.rgb,sub.a);
  if(isCos){ float e=sub.a-texture2D(tSub,su+vec2(.008,.008)).a+sub.a-texture2D(tSub,su-vec2(.008,.008)).a; c+=irid(uTime*.15+vUv.y)*max(e,0.)*.8; if(uFinish>4.5) c=mix(c,c*irid(vUv.y*.8+ph*1.5+uTime*.08)*1.5,sub.a*.38); }
  if(uFinish>1.5&&uFinish<2.5){ vec2 w=voro(vUv*vec2(9.,12.6)+uSeed); float f=pow(.5+.5*cos(w.y*6.283+ph*13.+dot(vUv,vec2(2.,3.))),5.); vec3 r=irid(w.y*.7+ph*1.4+vUv.y); float art=1.-.6*max(sub.a,pr.a); c=mix(c,c*.72+r*.5,.5*art); c+=r*f*.7*art; c+=smoothstep(.05,.0,w.x)*.16; }
  // border
  float inB=smoothstep(-.024-aa,-.024+aa,d)*uFull; vec3 bc=uCol;
  float mb=.5+.5*sin((vUv.x*.8+vUv.y*1.3+ph*1.8)*7.);
  if(uRar<5.5) bc=mix(uCol*.72,uCol*1.15+.22,pow(mb,2.));
  if(uRar>5.5&&uRar<6.5) bc=mix(uCol,irid(vUv.y*.8+vUv.x*.4+ph+uTime*.06)*.4+.68,.7);
  if(uRar>6.5) bc=irid(vUv.y*.9+vUv.x*.6+ph*1.2+uTime*.14)*1.08;
  c=mix(c,bc,inB); if(uFull>.5) c=mix(c,pr.rgb,pr.a*(1.-inB));
  // finishes that take over the whole card
  if(uFinish>2.5&&uFinish<3.5){ float l=dot(c,vec3(.3,.55,.15)); l=pow(l,.85); float st=noise(vec2(vUv.x*3.+vUv.y*2.,(vUv.y-vUv.x*.4)*160.))*.12; float g=l*.84+st+.24*pow(mb,2.); vec3 gd=mix(vec3(.20,.07,.01),vec3(.80,.44,.05),smoothstep(.0,.42,g)); gd=mix(gd,vec3(1.,.80,.28),smoothstep(.35,.72,g)); gd=mix(gd,vec3(1.,.98,.80),smoothstep(.72,1.12,g)); c=gd; }
  if(isNeg){ c=1.-c; c=mix(c,c.gbr,.35); c*=.93+.07*sin(vUv.y*620.); c=pow(max(c,0.),vec3(1.12)); float gl=step(.985,noise(vec2(floor(vUv.y*46.),floor(uTime*7.)))); c=mix(c,c.brg,gl); }
  // gloss
  float s=vUv.x*.85+vUv.y*.55-.7+ph*1.7; float gl=exp(-s*s*60.)*.30+exp(-pow(s-.16,2.)*600.)*.18; if(uFinish>.5) gl*=1.15; if(uFull<.5) gl*=1.-.72*pr.a*(1.-sub.a); c+=gl*(1.-.55*smoothstep(.5,1.,dot(c,vec3(.333))));
  if(uFinish>.5||uRar>3.5){ vec2 q=vUv*vec2(26.,36.); vec2 i=floor(q); float r=hash(i+uSeed); float tw=pow(max(0.,sin(r*40.+ph*16.+uTime*1.4)),28.); vec2 o=fract(q)-.5; float st=smoothstep(.2,.0,length(o)); c+=st*tw*step(.86,r)*.9; }
  c+=(hash(vUv*913.+uSeed)-.5)*.035;
  c*=uLit; gl_FragColor=vec4(c,a);
}`,
};

export const cardBackS = {
  vertexShader: TANGENT_VERT,
  fragmentShader: COMMON + /* glsl */`
uniform sampler2D tMap; uniform float uTime,uGlow,uCrack,uLit; uniform vec3 uHint; varying vec2 vUv; varying vec3 vV;
void main(){
  float d=rrect(vUv,.055); float aa=fwidth(d); float a=1.-smoothstep(-aa,0.,d); if(a<.02) discard;
  vec3 v=normalize(vV); float ph=dot(v.xy/max(v.z,.4),vec2(.9,.7));
  vec3 c=texture2D(tMap,vUv).rgb; float s=vUv.x*.85+vUv.y*.55-.7+ph*1.7; c+=exp(-s*s*50.)*.14*uLit; c*=uLit;
  float rim=smoothstep(-.17,0.,d); c=mix(c,uHint,rim*rim*uGlow*.9); c+=uHint*rim*rim*rim*uGlow*.6;
  if(uCrack>0.){ vec2 q=(vUv-.5)*vec2(1.,1.4); vec2 w=voro(q*7.+3.); float reach=smoothstep(uCrack*1.05,uCrack*1.05-.25,length(q)+w.y*.18); float e=smoothstep(.075,.0,w.x)*reach; c=mix(c,vec3(1.),e*.85); c+=uHint*(smoothstep(.32,.0,w.x)*reach*.9); }
  gl_FragColor=vec4(c,a);
}`,
};

export const edge = {
  vertexShader: `varying vec3 vN; void main(){ vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `uniform vec3 uCol; uniform float uLit; varying vec3 vN; void main(){ gl_FragColor=vec4(uCol*(.7+.3*vN.y)*uLit,1.); }`,
};

export const pack = {
  vertexShader: /* glsl */`
uniform float uTear,uDir,uPart,uBulge; varying vec2 vUv; varying vec3 vW; varying mat3 vM;
void main(){ vUv=uv; vec3 p=position; p.z*=uBulge;
  float t=uDir>0.?uv.x:1.-uv.x; float d=max(0.,uTear*1.04-t);
  if(uPart>.5){ p.z+=d*d*1.9+d*.12; p.y+=d*d*.75+d*.06; p.x-=uDir*d*d*.55; }
  else { p.z*=1.+.5*d*smoothstep(.7,.92,uv.y); }
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vM=mat3(modelMatrix); gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: COMMON + /* glsl */`
uniform sampler2D tMap; uniform float uTier,uTear,uDir,uPart,uTime,uLucky,uSeed,uSide,uLeak,uLit,uHot; uniform vec3 uHint; varying vec2 vUv; varying vec3 vW; varying mat3 vM;
float ht(vec2 u){ float e=min(u.y,1.-u.y); float pil=pow(max(sin(3.1416*u.x),0.),.55)*pow(max(sin(3.1416*clamp((u.y-.07)/.86,0.,1.)),0.),.5);
  float fold=sin(u.x*38.+3.*noise(u*4.+uSeed))*exp(-max(e-.07,0.)*16.)*.013; float cr=(noise(u*vec2(4.,6.)+uSeed)-.5)*.055+(noise(u*vec2(9.,13.)+uSeed+4.)-.5)*.012; return pil*.42+fold+cr*(1.15-pil*.45); }
vec3 env(vec3 r){ float up=r.y*.5+.5; vec3 c=mix(vec3(.16,.13,.24),vec3(.92,.93,1.),smoothstep(.15,.95,up)); c+=smoothstep(.34,.0,abs(r.x-.42))*smoothstep(-.6,.4,r.y)*.75; c+=smoothstep(.30,.0,abs(r.x+.55))*.6; c+=smoothstep(.30,.0,abs(r.y-.66))*.3; return c; }
void main(){
  vec2 u=vUv; float x=u.x; float line=.905+.004*sin(x*70.+uSeed)+.010*(noise(vec2(x*26.,uSeed))-.5);
  float t=uDir>0.?x:1.-x; float torn=step(t,uTear*1.04);
  float saw=abs(fract(x*46.)-.5)*.011; if(u.y<saw||u.y>1.-saw) discard;
  if(uPart>.5){ if(u.y<line) discard; } else if(u.y>line) discard;
  float e=.0035; float h=ht(u); vec3 n=vec3((ht(u-vec2(e,0))-ht(u+vec2(e,0)))/(2.*e)*.42,(ht(u-vec2(0,e))-ht(u+vec2(0,e)))/(2.*e)*.28,1.);
  float crimp=step(u.y,.072)+step(.93,u.y); if(crimp>.5) n=vec3(sin(x*250.)*.55,sin(u.y*40.)*.1,1.);
  n=normalize(vM*(normalize(n)*vec3(1.,1.,uSide))); vec3 v=normalize(cameraPosition-vW); vec3 r=reflect(-v,n);
  vec4 lb=texture2D(tMap,uSide>0.?u:vec2(1.-u.x,u.y)); vec3 E=env(r); float ed=dot(n,normalize(vec3(-.4,.7,.75)));
  vec3 metal=vec3(.80,.82,.88); float gloss=.34,sp=1.;
  vec3 ir=irid(r.x*.7+r.y*.5+u.y*.9+u.x*.3);
  if(uTier<.5){ metal=vec3(.90,.89,.90); gloss=.17; }
  else if(uTier<1.5){ metal=vec3(.82,.85,.92)*(.55+.75*E); gloss=.36; }
  else if(uTier<2.5){ metal=vec3(1.,.76,.22)*(.45+.85*E); gloss=.42; }
  else if(uTier<3.5){ metal=mix(vec3(.9),ir*1.25,.72)*(.6+.6*E); gloss=.42; }
  else { metal=(vec3(.05,.03,.09)+ir*ir*.85)*(.35+.9*E); gloss=.34; vec2 q=u*vec2(26.,39.); vec2 i=floor(q); metal+=smoothstep(.16,.0,length(fract(q)-hash2(i)*.6-.2))*step(.7,hash(i+2.))*(.6+.6*sin(uTime*2.+hash(i)*20.)); }
  if(uTier<.5) metal*=.62+.45*ed;
  vec3 pr=lb.rgb*(.66+.44*ed); if(uTier>1.5) pr=mix(pr,pr*(.6+.7*E),.5); if(uTier>2.5&&uTier<3.5) pr=mix(pr,pr*.7+ir*.4,.18);
  vec3 c=mix(metal,pr,lb.a); float spec=pow(max(dot(E,vec3(.333))-.6,0.),1.2)*(uTier<.5?.3:.75); c+=spec*gloss*mix(1.25,.45,lb.a); c+=gloss*.18*pow(1.-max(dot(n,v),0.),3.);
  if(uLucky>.5){ float s=fract((u.x*.6+u.y)*.7-uTime*.42); c+=vec3(1.,.86,.4)*exp(-pow((s-.5)*9.,2.))*.75; vec2 q=u*vec2(12.,18.); vec2 i=floor(q); float tw=pow(max(0.,sin(uTime*2.4+hash(i)*30.)),14.); vec2 o=fract(q)-.5; c+=vec3(1.,.9,.6)*smoothstep(.2,.0,length(o))*tw*step(.6,hash(i+1.)); }
  if(uHot>.01){ float f=fbm(vec2(u.x*5.,u.y*4.-uTime*1.4)); c=mix(c,mix(vec3(1.,.25,.05),vec3(1.,.85,.25),f),uHot*smoothstep(.95,.1,u.y+f*.5)*.75); }
  float dl=abs(u.y-line); if(torn>.5){ c=mix(c,vec3(1.),smoothstep(.0065,.003,dl)); if(uPart<.5) c+=uHint*exp(-dl*22.)*uLeak*1.7; }
  c*=uLit; gl_FragColor=vec4(c,1.);
}`,
};

export const backdrop = {
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,1.,1.); }`,
  fragmentShader: COMMON + /* glsl */`
uniform sampler2D tA,tB; uniform vec3 uDeep,uDeep2,uRay; uniform vec2 uPar; uniform float uMix,uDark,uBurst,uTime,uAsp,uSide,uSheet; varying vec2 vUv;
vec3 pic(sampler2D t,float z){ vec2 u=vUv-.5; float ia=1.7778; if(uAsp>ia) u.y*=ia/uAsp; else u.x*=uAsp/ia; float near=1.35-vUv.y; u=u*(.93-z)+uPar*.016*near+vec2(sin(uTime*.05),cos(uTime*.043))*.006*near+.5; return texture2D(t,u,.6).rgb; }
void main(){
  float m=0.; vec3 deep=uDeep; vec3 c=pic(tA,uMix*.05); if(uMix>0.){ m=smoothstep(0.,1.,uMix); c=mix(c,pic(tB,.05*(1.-m)),m); deep=mix(uDeep,uDeep2,m); }
  float v=uSide*(smoothstep(.40,.0,vUv.x)+smoothstep(.60,1.,vUv.x))*.62*smoothstep(1.15,.1,vUv.y)+smoothstep(.34,.0,vUv.y)*.34+smoothstep(.80-.18*(1.-uSide),1.,vUv.y)*(.5+.25*(1.-uSide)); c=mix(c,deep*.72,min(v,.86));
  vec2 p=(vUv-.5)*vec2(uAsp,1.)*1.6; float r=length(p); vec2 a2=normalize(p+.0001);
  float g=dot(c,vec3(.3,.55,.15)); float sh=smoothstep(.4,.85,noise(a2*4.+uTime*.16)*.62+noise(a2*10.-uTime*.13)*.42);
  vec3 dc=deep*.22+vec3(g)*.055+uRay*(.42*exp(-r*2.3)*(.35+uBurst)+uBurst*sh*.7*exp(-r*.95));
  c=mix(c,dc,uDark); c+=(hash(vUv*777.+fract(uTime))-.5)*.02; gl_FragColor=vec4(c,1.);
}`,
};

export const glow = {
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: COMMON + /* glsl */`uniform vec3 uCol; uniform float uAmt,uTime,uKind; varying vec2 vUv;
void main(){ vec2 p=(vUv-.5)*2.; float r=length(p); float a;
  if(uKind<.5){ a=pow(max(0.,1.-r),2.2); }
  else if(uKind<1.5){ vec2 a2=normalize(p+.0001); float k=smoothstep(.42,.9,noise(a2*5.+uTime*.2)*.6+noise(a2*13.-uTime*.17)*.45)*1.2; a=k*pow(max(0.,1.-r),1.3)*smoothstep(.08,.3,r); }
  else { a=smoothstep(.80,.97,r)*smoothstep(1.,.975,r)*.8; }
  gl_FragColor=vec4(uCol*a*uAmt,1.); }`,
};

export const confetti = {
  vertexShader: `varying vec3 vC; varying float vS; void main(){ vC=instanceColor; vec3 n=normalize(mat3(instanceMatrix)*vec3(0.,0.,1.)); vS=abs(dot(n,normalize(vec3(.3,.6,.75)))); gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }`,
  fragmentShader: `varying vec3 vC; varying float vS; void main(){ gl_FragColor=vec4(vC*(.55+.6*vS)+pow(vS,14.)*.55,1.); }`,
};
export const spark = {
  vertexShader: `attribute float aS; attribute vec3 aC; varying vec3 vC; uniform float uPx; void main(){ vC=aC; vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=aS*uPx/-m.z; }`,
  fragmentShader: `varying vec3 vC; void main(){ vec2 p=gl_PointCoord*2.-1.; float a=pow(max(0.,1.-length(p)),2.); gl_FragColor=vec4(vC*a,1.); }`,
};
