// Every surface in the workshop is described here once, and used twice:
// by the live 3D, and by the ray tracer that takes over when things are still.

export const NOISE=`
float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec3 h33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;

export const LIB=NOISE+`
uniform highp sampler3D uNz;
// the same noise from a lookup, for detail too fine to need exactness
float nt(vec3 x){vec3 i=floor(x),f=fract(x);return texture(uNz,(i+f*f*(3.-2.*f)+.5)/128.).r;}
struct Wd{vec3 a,b,k0,k1;float s,f,age,dir;};
struct Mt{vec3 c,e;float r,m,k,h;}; // colour, glow, roughness, metal, lacquer coat, height
uniform float uLit,uShut;
uniform sampler2D uMark;
// Kanawa tsugi, in each half's own space: x runs up the post, y across it, z through it.
// J: half its length, K: half the wedge hole, U: depth of the tongues, F: the slope's height
// at its tip, Y: where a tongue steps back, Z: half the tab that shows on the face.
const float jJ=1.4,jK=.12,jU=.16,jF=.05,jY=-.17,jZ=.17,FOOT=2.15,TOP=3.6;

// Timber. x: darkness, y: height, z: knot, w: crack
vec4 wd(vec3 p,Wd W){
  vec3 q=p+W.s;
  vec2 c=p.yz+vec2(.78,.5)+.34*(vec2(ns(q*vec3(.55,.5,.5)),ns(q.xzy*vec3(.5,.5,.5)+7.))-.5);
  float r=length(c),kn=0.,kr=0.;
  // a knot is a branch: a cone running out from the heart of the tree, with the grain bending round it
  for(int i=0;i<2;i++){
    vec3 kk=i==0?W.k0:W.k1;vec2 d=vec2(cos(kk.y),sin(kk.y));float al=max(dot(c,d),0.);
    vec3 o=vec3((p.x-kk.x)*.72-al*.12,c-d*al);float e=length(o),R=kk.z*(.55+.5*al);
    r+=.2*exp(-e*e/(R*R*5.));float k=1.-smoothstep(R*.8,R*1.12,e);
    kn=max(kn,k);kr=mix(kr,e/R,k);
  }
  float a=r*W.f+.3*ns(q*vec3(.8,2.6,2.6)),f=fract(a),late=smoothstep(.25,.9,f)*(1.-smoothstep(.93,1.,f));
  late*=.55+.6*h3(vec3(floor(a),W.s,3.));
  float fib=nt(q*vec3(2.2,60.,60.))*.55+nt(q*vec3(5.,130.,130.))*.45;
  float pore=smoothstep(.66,.95,nt(q*vec3(1.7,62.,62.)+11.))*(.35+.65*(1.-late));
  float w=late*.58+(fib-.5)*.34+pore*.24+(ns(q*vec3(.5,1.6,1.6))-.4)*.34;
  float kw=.62+.3*sin(kr*13.+2.*ns(q*6.))+.35*smoothstep(.72,1.,kr);
  w=mix(w,kw,kn);
  float cr=0.;
  if(W.age>0.){vec3 cq=vec3(q.x*.1,q.yz*3.2)+3.;float n0=ns(cq),e=.03;
    vec2 g=vec2(ns(cq+vec3(0,e,0))-n0,ns(cq+vec3(0,0,e))-n0)/e*3.2;
    float gl=abs(p.z)>abs(p.y)?abs(g.x):abs(g.y),l=abs(n0-.5)/max(gl,.8); // slope along the face, so a crack never smears
    cr=(1.-smoothstep(.003,.012,l))*smoothstep(.9,2.,gl)*smoothstep(.42,.6,ns(q*vec3(.7,1.3,1.3)+20.))*W.age;}
  return vec4(clamp(w,0.,1.),late*.5+fib*.22-pore*.4-cr*3.+kn*.25*sin(kr*13.),kn,cr);
}

float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;return length(p-a-d*clamp(dot(p-a,d)/dot(d,d),0.,1.));}
// distance to the line where old timber meets new, on the outside of the post
float cut(vec2 p){
  float d=min(seg(p,vec2(jJ-jU,-.5),vec2(jJ-jU,jY)),seg(p,vec2(jJ-jU,jY),vec2(jJ,jY)));
  d=min(d,min(seg(p,vec2(jJ,jY),vec2(jJ,jF)),seg(p,vec2(jJ,jF),vec2(jK,jK))));
  return min(d,min(seg(p,vec2(jK,jK),vec2(jK,-jK)),seg(p,vec2(jK,-jK),vec2(-jK,-jK))));
}
float seam(vec3 p){
  if(abs(p.z)>.499)return min(cut(p.xy),cut(-p.xy)); // both halves are the same shape, turned about
  if(abs(p.y)<.499)return 9.;
  vec2 q=vec2(p.y<0.?p.x:-p.x,abs(p.z));
  return min(seg(q,vec2(jJ-jU,.5),vec2(jJ-jU,jZ)),min(seg(q,vec2(jJ-jU,jZ),vec2(jJ,jZ)),seg(q,vec2(jJ,jZ),vec2(jJ,0.))));
}
// how far to the nearest corner, so the live timber can catch light along its edges
// light struggles to reach the inside corners of the cuts
float nook(vec3 p){
  if(abs(p.z)>.499||abs(p.y)>.499)return 1.;
  float d=min(length(p.xy-vec2(jK,-jK)),min(length(p.xy+vec2(jJ,jF)),length(p.xy+vec2(jJ,jY))));
  return 1.-.5*exp(-d*9.);
}
float arris(vec3 p){return min(seam(p),abs(p.z)>.499?.5-abs(p.y):.5-abs(p.z));}
Mt skin(vec3 p,vec4 w,Wd W){
  Mt m;vec3 c=mix(W.a,W.b,w.x);
  c=mix(c,W.b*.62,w.z*.55);
  c=mix(c,vec3(dot(c,vec3(.35,.45,.2)))*vec3(1.06,1.,.93),W.age*.38*ns(p*vec3(.9,2.5,2.5)+W.s));
  c=mix(c,W.b*.12,w.w);
  float amp=mix(.006,.011,W.age);
  m.c=c;m.r=clamp(.66-.2*w.x+.3*W.age+w.w,.3,1.);m.m=0.;m.k=0.;m.e=vec3(0);m.h=w.y*amp;
  // oiled
  m.c=pow(c,vec3(1.12,1.3,1.55))*1.05;m.r*=.6;m.k=.6*(1.-w.w);m.h*=.7;return m;
}

// The marks nobody is meant to see. Left half of uMark: inside the joint. Right half: only glows with the lights out.
vec4 mark(vec3 p,Wd W){
  if(W.age<.5)return vec4(0);
  vec2 u=vec2(-1);float k=(p.x-jK)/(jJ-jK);
  if(k>0.&&k<1.&&abs(p.z)<.46&&abs(p.y-jK+(jK-jF)*k)<.02)u=vec2(.5-p.z/.8,.5-(p.x-.375)/.427);
  if(all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1))))return texture2D(uMark,vec2(u.x*.5,u.y))*vec4(1,1,1,1);
  if(p.y<-.49&&uLit<.99){u=vec2(.5+p.z/.86,.5-(p.x+.55)/.46);
    if(all(greaterThan(u,vec2(0)))&&all(lessThan(u,vec2(1))))return vec4(texture2D(uMark,vec2(.5+u.x*.5,u.y)).rgb,-texture2D(uMark,vec2(.5+u.x*.5,u.y)).a);}
  return vec4(0);
}

Mt look(vec3 p,Wd W){
  Mt m=skin(p,wd(p,W),W);
  if(W.age<.5&&W.dir>.5)m.c*=mix(vec3(.55,.5,.46),vec3(1.),smoothstep(0.,.16,p.x+FOOT-.035*ns(p*9.)));
  vec4 k=mark(p,W);
  if(k.a>0.){m.c=mix(m.c,k.rgb,k.a*.92);m.m*=1.-k.a;m.r=mix(m.r,1.,k.a);m.e+=vec3(.35,1.,.62)*k.a*.5*(1.-uLit);}
  else if(k.a<0.)m.e+=vec3(.3,1.,.6)*-k.a*.85*(1.-uLit);
  return m;
}

Mt stoneM(vec3 p){
  Mt m;float s=nt(p*38.),t=nt(p*95.),b=ns(p*4.+2.);
  m.c=vec3(.155,.142,.128)*(.5+.75*b)*mix(.6,1.25,s);m.c=mix(m.c,vec3(.4,.38,.35),smoothstep(.78,.9,t)*.55);m.c=mix(m.c,vec3(.03),smoothstep(.8,.9,nt(p*60.+9.))*.6);
  float moss=smoothstep(.46,.66,ns(p*vec3(2.4,4.,2.4)+9.)+.12*(s-.5))*smoothstep(.27,-.02,p.y);
  m.c=mix(m.c,vec3(.05,.066,.018)*(.5+s+.5*t),moss*.85);
  m.r=.9;m.m=0.;m.k=0.;m.e=vec3(0);m.h=ns(p*2.6)*.09+ns(p*7.)*.022+s*.004+moss*(.006+.008*t);return m;
}

// Floorboards, with sawdust. p is the place on the floor, in the room.
Mt floorM(vec2 p){
  Mt m;vec2 q=mat2(.906,.423,-.423,.906)*p;float b=q.x/.78,i=floor(b),f=fract(b),g=min(f,1.-f)*.78;
  float y=q.y/3.4+h3(vec3(i,3.,1.)),j=fract(y);g=min(g,min(j,1.-j)*3.4);float id=h3(vec3(i,7.,floor(y)));
  vec3 u=vec3(q.y*.8+id*40.,q.x*4.5,i*3.7);
  float n=nt(u*vec3(1.,2.4,1.))*.5+nt(u*vec3(2.2,13.,1.))*.5;
  m.c=mix(vec3(.05,.027,.014),vec3(.16,.09,.048),n)*(.6+.65*id);
  float gap=1.-smoothstep(.003,.013,g);m.c*=1.-.92*gap;
  vec2 nq=vec2(min(f,1.-f)*.78-.1,min(j,1.-j)*3.4-.09);float nail=1.-smoothstep(.012,.02,length(nq));m.c*=1.-.8*nail;
  float l=length(p),sp=smoothstep(.76,.84,nt(vec3(p*44.,5.)))*smoothstep(4.6,1.1,l)*(.4+.6*ns(vec3(p*2.,8.))),du=smoothstep(.45,.8,ns(vec3(p*1.5,2.)))*smoothstep(3.8,1.,l);
  m.c=mix(m.c,vec3(.56,.37,.2),clamp(du*.16+sp*.85,0.,1.));
  m.r=.62+.2*n;m.m=0.;m.k=0.;m.e=vec3(0);m.h=n*.008-gap*.02+sp*.01;return m;
}
float floorFade(vec2 p){return smoothstep(7.4,1.4,length(p));}
`;

// The room: dim air, and the window the light comes from.
export const ENV=`
uniform vec3 uSky,uGnd,uWin,uRim,uWinDir;
vec3 envC(vec3 d){
  vec3 c=mix(uGnd,uSky,d.y*.5+.5);
  vec3 r=normalize(cross(vec3(0,1,0),uWinDir)),u=cross(uWinDir,r);float a=dot(d,uWinDir);
  if(a>.05){vec2 q=vec2(dot(d,r),dot(d,u))/a;
    float w=smoothstep(.5,.46,abs(q.x))*smoothstep(.62,.58,abs(q.y));
    w*=smoothstep(.012,.03,abs(q.x))*smoothstep(.012,.03,abs(abs(q.y)-.2));c+=uWin*w;}
  c+=uRim*exp(-(1.-dot(d,normalize(vec3(.72,.3,-.62))))*12.);
  return c;
}`;

const V=c=>`vec3(${[c.r,c.g,c.b].map(n=>n.toFixed(5)).join()})`,A=a=>`vec3(${a.map(n=>n.toFixed(4)).join()})`;
export const woodSrc=(w,Color)=>`Wd(${V(new Color(w.a))},${V(new Color(w.b))},${A(w.k[0])},${A(w.k[1])},${w.s.toFixed(3)},${w.f.toFixed(3)},${w.age.toFixed(1)},${w.dir.toFixed(1)})`;

// Puts one of the surfaces above on a standard three.js material.
export const dress=(m,name,surf,uniforms)=>{
  m.customProgramCacheKey=()=>name;
  m.onBeforeCompile=s=>{
    Object.assign(s.uniforms,uniforms);
    s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    const at=(k,v)=>{s.fragmentShader=s.fragmentShader.replace(`#include <${k}>`,`#include <${k}>\n${v}`)};
    s.fragmentShader=`varying vec3 vP;\n${LIB}\n`+s.fragmentShader;
    at('color_fragment',`Mt mt=${surf};${/^wood[01]/.test(name)?'mt.c*=(1.-.58*uShut*(1.-smoothstep(.002,.009,seam(vP))))*nook(vP);':''}diffuseColor.rgb=mt.c;${name==='floor'?'diffuseColor.a=floorFade(vec2(vP.x,-vP.y));':''}`);
    at('roughnessmap_fragment','roughnessFactor=mt.r;');
    at('metalnessmap_fragment','metalnessFactor=mt.m;');
    at('normal_fragment_maps',`{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,normal),r2=cross(normal,sx);
      float dt=dot(sx,r1);${/^wood[01]/.test(name)?`float e=arris(vP);vec3 ge=(dFdx(e)*r1+dFdy(e)*r2)*sign(dt)/max(abs(dt),1e-9);`:''}
      normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(mt.h)*r1+dFdy(mt.h)*r2));
      ${/^wood[01]/.test(name)?`float px=length(fwidth(vP)),k=(1.-clamp(e/.026,0.,1.))*smoothstep(.25*px,1.1*px,e);normal=normalize(normal-ge/max(1.,length(ge))*k*.8);`:''}}`);
    at('emissivemap_fragment','totalEmissiveRadiance+=mt.e;');
    at('lights_physical_fragment','#ifdef USE_CLEARCOAT\nmaterial.clearcoat=mt.k;material.clearcoatRoughness=.09;\n#endif');
  };
  return m;
};

// The ray tracer. One light path per pixel per frame, averaged for as long as nothing moves.
export const TRACE=(w0,w1,w2)=>`
precision highp float;precision highp int;
${LIB}${ENV}
varying vec2 vUv;
uniform sampler2D uPrev,uGobo;uniform mat4 uPI,uCW,uLM;
uniform vec3 uLP,uLD,uLC,uMT;uniform mat3 uMR;uniform vec3 uUp,uPg;uniform float uFd,uN,uCosO,uCosI,uEI;uniform vec2 uRes;
const float PI=3.14159265,FY=-FOOT-.62;const vec3 CS=vec3(0.,-FOOT-.29,0.),SR=vec3(1.28,.42,1.16);
uint sd;int dm=0;
float pc(){sd=sd*747796405u+2891336453u;uint w=((sd>>((sd>>28u)+4u))^sd)*277803737u;return min(float((w>>22u)^w)/4294967296.,.99999);}
// the first few choices in each path are spread evenly over time, so it settles faster than pure dice
const float AL[12]=float[12](.41421356,.73205081,.23606798,.64575131,.31662479,.60555128,.12310563,.35889894,.79583152,.38516481,.56776436,.08276253);
float rn(){if(dm<12){float o=pc();o=fract(o+uN*AL[dm]);dm++;if(dm==12)sd^=uint(uN)*2654435769u;return min(o,.99999);}return pc();}
vec3 toP(vec3 p){return (p-uMT)*uMR;} // room to timber

bool slab(vec3 o,vec3 d,vec3 lo,vec3 hi,inout float t,inout vec3 n){
  vec3 iv=1./(d+vec3(lessThan(abs(d),vec3(1e-8)))*1e-8),a=(mix(lo,hi,vec3(lessThan(d,vec3(0))))-o)*iv,b=(mix(hi,lo,vec3(lessThan(d,vec3(0))))-o)*iv;
  float x=max(a.x,max(a.y,a.z)),y=min(b.x,min(b.y,b.z));if(x>=y||x<8e-4||x>=t)return false;
  t=x;n=x==a.x?vec3(-sign(d.x),0,0):x==a.y?vec3(0,-sign(d.y),0):vec3(0,0,-sign(d.z));return true;}
// The body of one half, then its tab and the two lips either side of its slot.
void poly(float len,out vec2 v[11]){v=vec2[11](vec2(-len,-.5),vec2(jJ-jU,-.5),vec2(jJ-jU,jY),vec2(jJ,jY),vec2(jJ,jF),vec2(jK,jK),vec2(jK,-jK),vec2(-jK,-jK),vec2(-jJ,-jF),vec2(-jJ,.5),vec2(-len,.5));}
bool post(vec3 o,vec3 d,float len,inout float t,inout vec3 n){
  vec2 v[11];poly(len,v);bool h=false;
  for(int i=0;i<11;i++){vec2 a=v[i],e=v[i==10?0:i+1]-a,m=vec2(e.y,-e.x);float q=dot(d.xy,m);if(abs(q)<1e-7)continue;
    float s=dot(a-o.xy,m)/q;if(s<8e-4||s>t)continue;float k=dot(o.xy+d.xy*s-a,e)/dot(e,e);
    if(k<0.||k>1.||abs(o.z+d.z*s)>.5)continue;t=s;n=vec3(normalize(m),0.);h=true;}
  for(int j=0;j<2;j++){float z=j==0?.5:-.5;if(abs(d.z)<1e-6)continue;float s=(z-o.z)/d.z;if(s<8e-4||s>t)continue;
    vec2 r=o.xy+d.xy*s;bool c=false;
    for(int i=0;i<11;i++){vec2 a=v[i],b=v[i==10?0:i+1];if((a.y>r.y)!=(b.y>r.y)&&r.x<(b.x-a.x)*(r.y-a.y)/(b.y-a.y)+a.x)c=!c;}
    if(c){t=s;n=vec3(0,0,z*2.);h=true;}}
  if(slab(o,d,vec3(jJ-jU-.001,-.5,-jZ),vec3(jJ,jY+.001,jZ),t,n))h=true;
  if(slab(o,d,vec3(-jJ-.001,-jY,jZ),vec3(-jJ+jU,.5,.5),t,n))h=true;
  if(slab(o,d,vec3(-jJ-.001,-jY,-.5),vec3(-jJ+jU,.5,-jZ),t,n))h=true;
  return h;
}
// round the corners off a touch
vec3 ease(vec3 p,vec3 n,float len){const float B=.024;
  if(abs(n.z)>.5){
    if(abs(p.z)<.499)return n;
    vec2 v[13]=vec2[13](vec2(-len,-.5),vec2(jJ-jU,-.5),vec2(jJ-jU,jY),vec2(jJ,jY),vec2(jJ,jF),vec2(jK,jK),vec2(jK,-jK),vec2(-jK,-jK),vec2(-jJ,-jF),vec2(-jJ,-jY),vec2(-jJ+jU,-jY),vec2(-jJ+jU,.5),vec2(-len,.5));
    float d=9.;vec2 mm=vec2(0);
    for(int i=0;i<13;i++){vec2 a=v[i],b=v[i==12?0:i+1],e=b-a;float s=seg(p.xy,a,b);if(s<d){d=s;mm=normalize(vec2(e.y,-e.x));}}
    if(d<B)n=normalize(n+vec3(mm,0.)*(1.-d/B)*.9);
  }else{float d=.5-abs(p.z);if(d<B)n=normalize(n+vec3(0,0,sign(p.z))*(1.-d/B)*.9);}
  return n;}
// The wedge narrows toward the end that goes in first.
bool wedge(vec3 o,vec3 d,inout float t,inout vec3 n){
  const float L=.68,M=.096,S=.0235;float x=-1e3,y=1e3;vec3 m=vec3(0);
  for(int i=0;i<6;i++){vec3 q=i==0?vec3(1,0,-S):i==1?vec3(-1,0,-S):i==2?vec3(0,1,-S):i==3?vec3(0,-1,-S):i==4?vec3(0,0,1):vec3(0,0,-1);
    float w=(i<4?M:L)-dot(q,o),k=dot(q,d);if(abs(k)<1e-7){if(w<0.)return false;continue;}
    float s=w/k;if(k<0.){if(s>x){x=s;m=q;}}else y=min(y,s);}
  if(x>=y||x<8e-4||x>=t)return false;t=x;n=normalize(m);return true;}

vec3 loL(vec3 p){return vec3(p.y,-p.x,p.z);}  vec3 loW(vec3 p){return vec3(-p.y,p.x,p.z);}
vec3 upL(vec3 p){return vec3(-p.y,p.x,p.z);}  vec3 upW(vec3 p){return vec3(p.y,-p.x,p.z);}
int hit(vec3 o,vec3 d,out float t,out vec3 n){
  t=1e3;int id=0;vec3 m=vec3(0),oo=toP(o),dd=d*uMR;n=m;
  if(post(loL(oo),loL(dd),FOOT,t,m)){id=1;n=uMR*loW(m);}
  if(post(upL(oo-uUp),upL(dd),TOP,t,m)){id=2;n=uMR*upW(m);}
  if(wedge(oo-uPg,dd,t,m)){id=3;n=uMR*m;}
  {vec3 c=(o-CS)/SR,e=d/SR;float A=dot(e,e),B=dot(c,e),C=dot(c,c)-1.,D=B*B-A*C;if(D>0.){D=sqrt(D);
    float a=(-B-D)/A,b=(-B+D)/A;float oy=o.y-CS.y;
    if(a>1e-3&&a<t&&oy+d.y*a<.3){t=a;id=4;n=normalize((o+d*a-CS)/(SR*SR));}
    float s=(.3-oy)/d.y;vec3 q=c+e*s;if(s>1e-3&&s<t&&dot(q,q)<1.){t=s;id=4;n=vec3(0,1,0);}}}
  if(d.y<0.){float s=(FY-o.y)/d.y;if(s>1e-3&&s<t){vec3 q=o+d*s;if(dot(q.xz,q.xz)<54.7){t=s;id=5;n=vec3(0,1,0);}}}
  return id;
}
const Wd W0=${w0};const Wd W1=${w1};const Wd W2=${w2};
Mt matAt(int id,vec3 p){
  if(id<4){vec3 l=toP(p);if(id==1)return look(loL(l),W0);if(id==2)return look(upL(l-uUp),W1);l-=uPg;return look(vec3(l.z,l.y,-l.x),W2);}
  if(id==4)return stoneM(p-CS);
  return floorM(p.xz);
}
void basis(vec3 n,out vec3 a,out vec3 b){a=normalize(abs(n.y)>.9?cross(n,vec3(1,0,0)):cross(n,vec3(0,1,0)));b=cross(n,a);}
float ggx(float nh,float a){float a2=a*a,d=nh*nh*(a2-1.)+1.;return a2/(PI*d*d);}
float vis(float nl,float nv,float a){float k=a*.5;return .25/((nl*(1.-k)+k)*(nv*(1.-k)+k));}

void main(){
  uvec2 ip=uvec2(gl_FragCoord.xy);sd=(ip.x*1973u+ip.y*9277u+26699u)|1u;pc();sd^=ip.y*668265263u;pc();
  vec2 uv=(gl_FragCoord.xy+vec2(rn(),rn())*1.2-.6)/uRes*2.-1.;
  vec4 vp=uPI*vec4(uv,.5,1.);vec3 dir=normalize(mat3(uCW)*(vp.xyz/vp.w)),org=uCW[3].xyz;
  // a real lens: sharp on the joint, soft behind it
  vec3 fwd=-uCW[2].xyz;float fd=uFd/dot(dir,fwd),la=rn()*6.2832,lr=sqrt(rn())*.035;vec3 fp=org+dir*fd;
  org+=(uCW[0].xyz*cos(la)+uCW[1].xyz*sin(la))*lr;dir=normalize(fp-org);
  vec3 ro=org,rd=dir,L=vec3(0),th=vec3(1);float A=1.;
  for(int b=0;b<4;b++){
    float t;vec3 n;int id=hit(ro,rd,t,n);
    if(id==0){if(b==0){A=0.;break;}L+=th*min(envC(rd)*uEI,vec3(5.));break;}
    vec3 p=ro+rd*t;Mt m=matAt(id,p);
    if(id==5&&b==0)A=floorFade(p.xz);
    vec3 g=n;
    if(id<3){vec3 l=toP(p),q=id==1?loL(l):upL(l-uUp),e=n*uMR;e=id==1?loW(ease(q,loL(e),FOOT)):upW(ease(q,upL(e),TOP));n=uMR*e;m.c*=1.-.64*uShut*(1.-smoothstep(.003,.0085,seam(q)));}
    vec3 cn=n;
    if(b==0){vec3 a,c;basis(g,a,c);const float e=.0045;float ha=matAt(id,p+a*e).h,hc=matAt(id,p+c*e).h;n=normalize(n-(a*(ha-m.h)+c*(hc-m.h))/e*.55);}
    float nv=dot(n,-rd);if(nv<.02){n=normalize(n-rd*(.04-nv));nv=max(dot(n,-rd),.02);}
    L+=th*m.e;
    float cf=m.k*(.04+.96*pow(1.-max(dot(cn,-rd),0.),5.)),al=max(m.r*m.r,.02);vec3 f0=mix(vec3(.04),m.c,m.m);
    // the window
    {float a=rn()*6.2832,r=sqrt(rn())*.42;vec3 x,y;vec3 ld=uLD;basis(ld,x,y);vec3 lp=uLP+(x*cos(a)+y*sin(a))*r,l=lp-p;float d2=dot(l,l),d=sqrt(d2);l/=d;
     float nl=dot(n,l);if(nl>0.&&dot(g,l)>0.){vec4 sc=uLM*vec4(p,1.);vec2 gu=sc.xy/sc.w;
       vec3 E=uLC*texture2D(uGobo,gu).rgb*smoothstep(uCosO,uCosI,dot(-l,ld))/d2;
       if(E.r+E.b>1e-4){float t2;vec3 n2;hit(p+g*.0015,l,t2,n2);if(t2>d){
         vec3 h=normalize(l-rd);float nh=max(dot(n,h),0.),vh=max(dot(-rd,h),0.);vec3 F=f0+(1.-f0)*pow(1.-vh,5.);
         vec3 f=m.c*(1.-m.m)/PI*(1.-F)+F*ggx(nh,al)*vis(nl,nv,al);
         float cn2=max(dot(cn,h),0.);f=f*(1.-cf)+m.k*(.04+.96*pow(1.-vh,5.))*ggx(cn2,.0081)*vis(max(dot(cn,l),.01),max(dot(cn,-rd),.02),.0081);
         vec3 add=th*E*nl*f;L+=b==0?min(add,vec3(9.)):min(add,vec3(2.5));}}}}
    // where the light goes next
    float u=rn(),r1=rn(),r2=rn();float sp=m.m>.5?1.:mix(.04+.5*pow(1.-nv,5.)*(1.-m.r),1.,m.m);
    if(u<cf){rd=reflect(rd,cn);}
    else if(u<cf+(1.-cf)*sp){vec3 a,c;basis(n,a,c);float ph=6.2832*r1,cs=sqrt((1.-r2)/(1.+(al*al-1.)*r2)),sn=sqrt(1.-cs*cs);
      rd=reflect(rd,normalize(a*cos(ph)*sn+c*sin(ph)*sn+n*cs));if(m.m>.5)th*=m.c;}
    else{vec3 a,c;basis(n,a,c);float ph=6.2832*r1,r=sqrt(r2);rd=normalize(a*cos(ph)*r+c*sin(ph)*r+n*sqrt(1.-r2));th*=m.c;}
    if(dot(rd,g)<=0.)break;
    ro=p+g*.0015;
  }
  if(any(isnan(L))||any(isinf(L)))L=vec3(0);
  vec4 now=vec4(L*A,A);
  gl_FragColor=uN<.5?now:mix(texelFetch(uPrev,ivec2(gl_FragCoord.xy),0),now,1./(uN+1.));
}`;
