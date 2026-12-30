// Painted wooden souvenirs. One camera and one on-demand WebGL surface for the set.
import * as T from './three.min.js';

const ink = 0x192a33, cream = 0xffe6b0, gold = 0xe5a649, red = 0xb52f20;
const pine = 0x20645b, sky = 0x66b7c6, walnut = 0x662c19, white = 0xfff1d3;
const tan = 0xdda862, pink = 0xe58f8c, ice = 0x9fdcff, black = 0x17110f;
const pi = Math.PI;
function place(parent, obj, x=0, y=0, z=0) {
  obj.position.set(x,y,z);
  parent.add(obj);
  return obj;
}
const group = (parent,...xyz) => place(parent,new T.Group(),...xyz);
// Old paint on wood: every color is pulled toward the timber upstairs, with
// brush streaks and a little grain, so the set belongs in the same workshop.
const timber = new T.Color(0x6b3d1f);
const aged = (hex,by=.2) => new T.Color(hex).lerp(timber,by);
function grain(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 vWood;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nvWood=position;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>',`#include <common>
varying vec3 vWood;
float knot(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float brush(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(knot(i),knot(i+vec3(1,0,0)),f.x),mix(knot(i+vec3(0,1,0)),knot(i+vec3(1,1,0)),f.x),f.y),
    mix(mix(knot(i+vec3(0,0,1)),knot(i+vec3(1,0,1)),f.x),mix(knot(i+vec3(0,1,1)),knot(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
float streak=brush(vWood*vec3(5.,38.,38.))*.6+brush(vWood*vec3(3.,9.,9.))*.4;
diffuseColor.rgb*=.8+.34*streak;`);
  };
  return material;
}
const paints = new Map();
function mesh(parent,shape,color,...xyz) {
  if (!paints.has(color)) paints.set(color,grain(new T.MeshStandardMaterial({
    color:aged(color,[black,ice,pink].includes(color) ? 0 : .2),roughness:color===gold ? .42 : .78, metalness:color===gold ? .35 : 0
  })));
  const m = new T.Mesh(shape,paints.get(color));
  m.castShadow = m.receiveShadow = true;
  return place(parent,m,...xyz);
}
function oval(parent,c,x,y,z,a,b=a,d=a) {
  const m = mesh(parent,new T.SphereGeometry(1,24,16),c,x,y,z);
  m.scale.set(a,b,d);
  return m;
}
// Keep the workshop's small Three build. Surfaces of revolution and curved
// rods share a triangle builder, without shipping a second copy of Three.
function triangles(vertices) {
  const g = new T.PlaneGeometry();
  const Attribute = g.attributes.position.constructor;
  g.setIndex(null);
  g.deleteAttribute('uv');
  g.deleteAttribute('normal');
  g.setAttribute('position',new Attribute(new Float32Array(vertices),3));
  g.computeVertexNormals();
  return g;
}
function lathe(parent,c,x,y,z,top,bottom,h,sides=48) {
  const vertices=[];
  const edge=(r,i,y)=>[r*Math.sin(i*2*pi/sides),y,r*Math.cos(i*2*pi/sides)];
  for(let i=0;i<sides;i++){
    const a=edge(bottom,i,-h/2),b=edge(bottom,i+1,-h/2);
    const d=edge(top,i,h/2),e=edge(top,i+1,h/2);
    if(bottom)vertices.push(...a,...b,...d, 0,-h/2,0,...b,...a);
    if(top)vertices.push(...b,...e,...d, 0,h/2,0,...d,...e);
  }
  return mesh(parent,triangles(vertices),c,x,y,z);
}
function shape(parent,c,x,y,z,points,depth,bevel=.014,holes=[]) {
  const path = a => a.map(([i,j])=>new T.Vector2(i,j));
  const profile = new T.Shape(path(points));
  for (const h of holes) profile.holes.push(new T.Shape(path(h)));
  const g = new T.ExtrudeGeometry(profile,{depth,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2});
  g.translate(0,0,-depth/2);
  return mesh(parent,g,c,x,y,z);
}
function block(p,c,x,y,z,w,h,d,b=.016) {
  const a=w/2-b, k=h/2-b;
  return shape(p,c,x,y,z,[[-a,-k],[a,-k],[a,k],[-a,k]],d-2*b,b);
}
function rod(p,c,r,...points) {
  const vertices=[];
  const path=points.map(v=>new T.Vector3(...v));
  let axis=new T.Vector3(0,0,1),last;
  for(let j=0;j<path.length;j++){
    const dir=path[Math.min(j+1,path.length-1)].clone().sub(path[Math.max(0,j-1)]).normalize();
    if(Math.abs(dir.dot(axis))>.99)axis.set(1,0,0);
    const side=dir.clone().cross(axis).normalize();
    axis=side.clone().cross(dir).normalize();
    const ring=[];
    for(let k=0;k<8;k++){
      const a=k*pi/4;
      ring.push(path[j].clone().addScaledVector(axis,r*Math.cos(a)).addScaledVector(side,r*Math.sin(a)).toArray());
    }
    if(last)for(let k=0;k<8;k++){
      const next=(k+1)%8;
      vertices.push(...last[k],...last[next],...ring[k],...ring[k],...last[next],...ring[next]);
    }
    last=ring;
  }
  return mesh(p,triangles(vertices),c);
}
function enamel(p,x,y,z,w,h,draw) {
  const canvas = document.createElement('canvas');
  canvas.width=768;
  canvas.height=Math.round(768*h/w);
  const ctx=canvas.getContext('2d');
  draw(ctx,canvas.width,canvas.height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({color:0xd8c8b0,map,roughness:.85}));
  return place(p,m,x,y,z);
}
function plinth(p,top) {
  lathe(p,0x391c15,0,-.34,0,1.76,1.65,.12,80);
  lathe(p,walnut,0,-.19,0,1.79,1.76,.2,80);
  lathe(p,gold,0,-.24,0,1.79,1.79,.025,80);
  lathe(p,0xb87543,0,-.075,0,1.75,1.83,.1,80);
  lathe(p,top,0,-.01,0,1.69,1.69,.06,80);
  for(let i=0;i<24;i++){
    const a=i*pi/12;
    oval(p,gold,1.78*Math.sin(a),-.164,1.78*Math.cos(a),i%6===0?.048:.019);
  }
}
function fir(p,x,z,h) {
  lathe(p,walnut,x,h*.24,z,.05,.08,h*.5,8);
  for(let i=0;i<3;i++)lathe(p,[0x17483e,pine,0x438065][i],x,h*(.41+i*.18),z,0,h*(.24-i*.042),.48*h,9);
}
// Jet: husky and shepherd. Tan coat, white blaze running off-center down a long
// snout, tall ears that are pink inside, pale blue eyes and a bit of a smirk.
const clamp = (v,a=0,b=1) => Math.min(b,Math.max(a,v));
const soft = (a,b,v) => {const t=clamp((v-a)/(b-a));return t*t*(3-2*t);};
const blend = (a,b,k) => {const h=clamp(.5+.5*(b-a)/k);return b+(a-b)*h-k*h*(1-h);};
function face(x,y,z) {
  const ball=(cx,cy,cz,r,sx=1,sy=1,sz=1)=>(Math.hypot((x-cx)/sx,(y-cy)/sy,(z-cz)/sz)-r)*Math.min(sx,sy,sz);
  // The snout tapers from between the eyes to the nose.
  const t=clamp(((y+.13)*-.07+(z-.2)*.56)/(.07**2+.56**2));
  const snout=Math.hypot(x*.94,y+.13+.07*t,z-.2-.56*t)-(.3-.115*t);
  let d=blend(ball(0,.06,-.06,.48,1,.94,.98),snout,.13);
  for(const i of [-1,1])d=blend(d,ball(i*.25,-.13,.04,.29),.12);
  return d;
}
function coat(x,y,z) {
  const blaze=.045+.13*soft(.3,.62,z)+.02*Math.sin(y*19);
  const stripe=(1-soft(blaze,blaze+.03,Math.abs(x+.025)))*soft(.12,.24,z)*(1-soft(.4,.5,y));
  const cheek=1-soft(-.235,-.195,y+.1*soft(.2,.6,z)-.16*(1-soft(-.1,.28,z))+.015*Math.sin(z*31));
  return Math.max(stripe,cheek);
}
let headShape,coatPaint;
function head(parent) {
  if (!headShape) {
    headShape=new T.SphereGeometry(1,88,68);
    const {position:p,normal:n}=headShape.attributes;
    const colors=new Float32Array(p.count*3),fur=aged(tan,.12),bib=aged(white,.12),shade=aged(0xa8662f,.1);
    for (let i=0;i<p.count;i++) {
      // Point the sphere's pole at the nose, then push each ray out to the face.
      const dx=p.getX(i),dy=-p.getZ(i),dz=p.getY(i);
      let r=1.3;
      for(let j=0,d=1;j<60&&Math.abs(d)>.0008;j++)r-=.8*(d=face(dx*r,dy*r-.06,dz*r+.12));
      const x=dx*r,y=dy*r-.06,z=dz*r+.12,e=.004;
      const nx=face(x+e,y,z)-face(x-e,y,z),ny=face(x,y+e,z)-face(x,y-e,z),nz=face(x,y,z+e)-face(x,y,z-e);
      const l=Math.hypot(nx,ny,nz)||1;
      p.setXYZ(i,x,y,z);
      n.setXYZ(i,nx/l,ny/l,nz/l);
      const c=fur.clone().lerp(shade,.55*soft(.3,-.35,z)).lerp(bib,coat(x,y,z));
      colors.set([c.r,c.g,c.b],i*3);
    }
    headShape.setAttribute('color',new p.constructor(colors,3));
    coatPaint=grain(new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.82}));
  }
  const m=new T.Mesh(headShape,coatPaint);
  m.castShadow=m.receiveShadow=true;
  return place(parent,m);
}
function onFace(x,y) {
  let z=1.2;
  for(let j=0;j<60;j++)z-=.8*face(x,y,z);
  return z;
}
function besideFace(y,z) {
  let x=.8;
  for(let j=0;j<60;j++)x-=.8*face(x,y,z);
  return Math.max(0,x);
}
function curve(...p) {
  // Quadratic segments: start, then control and end for each one.
  const out=[p[0]];
  for(let i=1;i<p.length;i+=2)for(let t=1;t<=8;t++){
    const k=t/8,[a,b,c]=[p[i-1],p[i],p[i+1]];
    out.push([0,1].map(j=>a[j]*(1-k)**2+2*b[j]*k*(1-k)+c[j]*k*k));
  }
  return out;
}
function ear(parent,side) {
  const e=group(parent,side*.27,.34,-.1);
  e.rotation.set(-.08,side*.34,side*(side<0?-.13:-.24));
  const bend=(m,k)=>{
    const p=m.geometry.attributes.position;
    for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+k*p.getX(i)**2);
    m.geometry.computeVertexNormals();
  };
  bend(shape(e,tan,0,0,0,curve([-.2,-.08],[-.24,.36],[.01,.74],[.23,.4],[.2,-.08]),.05,.03),1.5);
  bend(shape(e,pink,0,.02,.068,curve([-.125,.02],[-.155,.34],[.005,.6],[.145,.36],[.125,.02]),.012,.01),1.5);
}
function jet(p,x,y,z,size) {
  const dog=group(p,x,y,z);
  dog.scale.setScalar(size);
  head(dog);
  for (const i of [-1,1]) {
    ear(dog,i);
    const ex=i*.205,ey=.085,ez=onFace(ex,ey);
    const eye=group(dog,ex,ey,ez-.012);
    eye.rotation.set(-.1,i*.36,i*.13);
    oval(eye,black,0,0,0,.108,.088,.034);
    oval(eye,ice,-i*.004,-.004,.02,.076,.068,.028);
    oval(eye,black,-i*.006,0,.04,.034,.04,.014);
    oval(eye,white,-.024,.03,.053,.016);
    rod(eye,black,.014,[-i*.1,.02,.014],[-i*.05,.075,.026],[i*.03,.086,.024],[i*.11,.04,-.004]);
    // The smirk runs back along the snout and turns up at the cheek.
    const lip=[[-.3,.76],[-.32,.67],[-.32,.56],[-.3,.46],[-.255,.38],[-.2,.35]];
    rod(dog,black,.0125,...lip.map(([v,w])=>[i*besideFace(v,w),v,w]));
  }
  oval(dog,black,0,-.13,.915,.1,.076,.062);
  oval(dog,0x8d7f7a,-.024,-.09,.962,.028,.012,.01);
  // Neck, white bib and collar. Most of this sits behind a sign or in a cockpit.
  oval(dog,tan,0,-.5,-.14,.37,.4,.34);
  oval(dog,white,0,-.56,-.02,.27,.36,.29);
  lathe(dog,red,0,-.45,-.1,.385,.4,.1).rotation.x=.16;
  oval(dog,gold,0,-.54,.29,.062,.062,.022);
  return dog;
}
function paws(p,x,y,z,size=1) {
  for(const i of [-1,1]){
    oval(p,white,i*x,y,z,.15*size,.1*size,.16*size);
    for(const j of [-.5,.5])rod(p,black,.009*size,[i*x+j*.1*size,y+.045*size,z+.139*size],[i*x+j*.1*size,y-.045*size,z+.15*size]);
  }
}

function fossil(p) {
  plinth(p,0x975133);
  for (let i=0;i<3;i++) lathe(p,[0xc47a46,0x9d4b32,0xe1a45e][i],-.12,.115+i*.17,-.19,1.38-i*.18,1.46-i*.18,.19,12);
  const skull=group(p,-.12,1.31,0);
  skull.rotation.y=-.23;
  const bone=0xf6d99c;
  const outline=[[-1.15,.26],[-.79,.87],[-.07,.9],[.37,.65],[1.14,.37],[1.29,.02],[1.21,-.12],[.24,-.085],[-.13,.02],[-.76,-.14],[-1.02,.05]];
  const holes=[[[-.7,.32],[-.62,.62],[-.31,.67],[-.13,.49],[-.21,.21],[-.5,.19]],
    [[.19,.18],[.23,.43],[.61,.25],[.72,.12],[.34,.11]],[[.94,.18],[1.07,.21],[1.13,.09],[.96,.07]]];
  shape(skull,bone,0,0,0,outline,.52,.049,holes);
  const jaw=group(skull,-.82,-.06,0);
  shape(jaw,bone,0,0,0,[[-.09,.09],[.19,-.26],[1.97,-.21],[1.83,-.39],[.18,-.48],[-.14,-.21]],.39,.025);
  for(let i=0;i<9;i++) {
    const x=-.24+i*.17;
    const h=i===4||i===8?.275:.19;
    lathe(skull,white,x,-.09-h/2,.2,.071,0,h,7);
    lathe(jaw,white,x+.82,-.17,.13,0,.058,.16,7);
  }
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const a=pi*i/5;
      const leaf=oval(p,i%2?pine:0x82a54b,side*1.16+Math.cos(a)*.2,.34,.44+i*.05,.12,.43,.076);
      leaf.rotation.z=(a-pi/2)*.84;
    }
    for(let i=0;i<3;i++)lathe(p,i===1?0x46b8bb:0x388a96,side*(.77+.19*i),.39,-.81,.018,.185,.82+i*.22,5).rotation.z=-side*.26;
  }
  for(let i=0;i<8;i++)oval(p, i%2?0xde9756:0x78412d,Math.sin(i*2)*.86,.1,1.06+.23*Math.cos(i*3),.13,.09,.12);
  return t=>{jaw.rotation.z=-.19-.24*t;skull.rotation.z=.095+.09*t;skull.position.y=1.31+.12*t;};
}

function plate(p) {
  plinth(p,0x446d51);
  for (const i of [-1,1]) {
    lathe(p,0x567581,i*.68,.82,-.69,.02,.92,1.93,6);
    lathe(p,white,i*.68,1.6,-.69,.018,.24,.47,6);
    fir(p,i*1.35,-.26,1.24);
    fir(p,i*1.13,.52,.69);
  }
  const sign=group(p,0,1.02,.28);
  block(sign,ink,0,-.62,-.13,.18,1.15,.14);
  block(sign,cream,0,.24,0,2.58,1.32,.135,.045);
  enamel(sign,0,.24,.08,2.47,1.22,(g,w,h)=>{
    g.fillStyle='#fff0c6';g.fillRect(0,0,w,h);
    g.strokeStyle='#163c59';g.lineWidth=8;g.strokeRect(10,10,w-20,h-20);
    g.textAlign='center';g.fillStyle='#b32918';g.font='italic bold 64px Georgia';g.fillText('Fetch 50',w/2,83);
    g.fillStyle='#153857';g.font='bold 198px monospace';g.fillText('JET·50',w/2,264);
    g.font='bold 33px sans-serif';g.fillText('THE  FIFTY  STATES',w/2,h-41);
  });
  for(const i of [-1,1])for(const j of [-1,1])oval(sign,gold,i*.95,.24+j*.47,.09,.048,.048,.026);
  paws(sign,.5,.9,.03,.8);
  const pup=jet(p,0,2.16,-.02,.66);
  return t=>{sign.rotation.y=-.14+t*.28;pup.rotation.z=.07-.3*t;pup.rotation.y=-.3+.34*t;pup.position.y=2.16+.15*t;};
}
function plane(p) {
  plinth(p,0x43748a);
  lathe(p,gold,0,.63,0,.043,.06,1.27);
  const clouds=group(p);
  for(const [x,y,z] of [[-.85,.3,.66],[.84,.56,-.5],[.51,.24,1]]) {
    for(let i=-1;i<2;i++) oval(clouds,white,x+i*.3,y,z,.32,i===0?.35:.22,.25);
  }
  const craft=group(p,0,1.4,0);
  const body=lathe(craft,red,0,0,0,.19,.414,1.92);
  body.rotation.z=-pi/2;
  oval(craft,red,.88,0,0,.38,.22,.21);
  oval(craft,gold,.89,.2,0,.23,.46,.059).rotation.z=.28;
  oval(craft,red,.84,.05,0,.27,.046,.68);
  oval(craft,gold,-.29,-.064,0,.49,.08,1.54);
  for(const i of [-1,1]){
    oval(craft,red,-.29,-.063,i*1.373,.22,.062,.167);
    rod(craft,ink,.031,[-.53,-.21,0],[-.55,-.54,i*.37]);
    oval(craft,ink,-.55,-.54,i*.37,.171,.171,.074);
    oval(craft,gold,-.55,-.54,i*.435,.074,.074,.025);
  }
  lathe(craft,ink,-.92,0,0,.409,.409,.16).rotation.z=pi/2;
  const prop=group(craft,-1.06,0,0);
  oval(prop,walnut,0,0,0,.058,.76,.092);
  oval(prop,gold,0,0,0,.133,.147,.147);
  jet(craft,.02,.62,0,.62).rotation.y=-.95;
  rod(craft,red,.057,[.18,.31,0],[.43,.39,0],[.72,.38,0],[.91,.49,0]);
  craft.rotation.y=.63;
  return (t,f)=>{craft.rotation.z=-.115-.14*t;craft.rotation.x=.15+.46*t;craft.position.y=1.4+.19*t;prop.rotation.x=.42+f*8*pi;clouds.rotation.y=t*.27;};
}

function cardArt(g,w,h) {
  g.fillStyle='#fff0ce';g.fillRect(0,0,w,h);
  g.fillStyle='#163b49';g.fillRect(24,24,w-48,h-48);
  g.fillStyle='#be4126';g.fillRect(45,45,w-90,h-90);
  g.fillStyle='#e8a843';
  for(let i=0;i<20;i++) {
    const a=i*pi/10;
    g.beginPath();g.moveTo(w/2,h*.47);g.arc(w/2,h*.47,w*.428,a,a+.14);g.fill();
  }
  const dark='#1b1311',coatTan='#dfa055',ivory='#ffefd2';
  // One smooth closed path through quadratic curves, in card units.
  const blob=(c,start,...q)=>{
    g.beginPath();g.moveTo(start[0]*w,start[1]*h);
    for(const [a,b,x,y] of q)g.quadraticCurveTo(a*w,b*h,x*w,y*h);
    g.closePath();g.fillStyle=c;g.fill();g.lineWidth=9;g.strokeStyle=dark;g.lineJoin='round';
    if(c===coatTan)g.stroke();
  };
  for(const i of [-1,1]){
    const X=v=>.5+i*v;
    blob(coatTan,[X(.05),.38],[X(.09),.23,X(.225),.165],[X(.3),.27,X(.27),.45]);
    blob('#d9897d',[X(.12),.36],[X(.14),.26,X(.208),.215],[X(.25),.29,X(.225),.39]);
  }
  blob(coatTan,[.5,.325],[.72,.325,.76,.47],[.77,.57,.62,.63],[.56,.7,.5,.7],[.44,.7,.38,.63],[.23,.57,.24,.47],[.28,.325,.5,.325]);
  blob(ivory,[.485,.345],[.52,.45,.585,.51],[.7,.55,.735,.525],[.7,.6,.615,.622],[.56,.692,.5,.692],[.44,.692,.385,.622],[.3,.6,.265,.525],[.3,.55,.415,.51],[.46,.45,.485,.345]);
  for(const i of [-1,1]){
    const x=(.5+.128*i)*w,y=h*.463;
    g.save();g.translate(x,y);g.rotate(-i*.2);
    for(const [c,rx,ry] of [[dark,47,31],['#93d3f3',29,26],[dark,13,15]]){
      g.beginPath();g.fillStyle=c;g.ellipse(0,0,rx,ry,0,0,2*pi);g.fill();
    }
    g.fillStyle='#fff';g.beginPath();g.arc(-9,-9,6,0,2*pi);g.fill();g.restore();
  }
  g.beginPath();g.fillStyle=dark;g.ellipse(w/2,h*.572,49,33,0,0,2*pi);g.fill();
  g.beginPath();g.strokeStyle=dark;g.lineWidth=9;g.lineCap='round';
  g.moveTo(w/2,h*.6);g.lineTo(w/2,h*.627);
  g.moveTo(w*.405,h*.622);g.quadraticCurveTo(w*.45,h*.648,w/2,h*.627);g.quadraticCurveTo(w*.57,h*.655,w*.62,h*.598);g.stroke();
  g.fillStyle=ivory;g.textAlign='center';g.font='bold 66px Georgia';g.fillText('★    RARE    ★',w/2,130);
  g.font='italic bold 187px Georgia';g.fillText('Jet',w/2,h*.87);
}
// A sheet of printed foil. The torn edge is cut out of the picture itself.
function foil(p,w,h,torn,bend,draw) {
  const g=new T.PlaneGeometry(w,h,24,16),v=g.attributes.position;
  for(let i=0;i<v.count;i++)v.setZ(i,bend(v.getX(i)/w,v.getY(i)/h+.5));
  g.computeVertexNormals();
  const m=enamel(p,0,0,0,w,h,(c,W,H)=>{
    const teeth=23,rip=i=>H*(.035+.05*Math.abs(Math.sin(i*2.7)))*(i%2?1:.35);
    c.beginPath();
    c.moveTo(0,torn>0?H:0);
    for(let i=0;i<=teeth;i++)c.lineTo(W*i/teeth,torn>0?rip(i):H-rip(i)*h**-1*1.2);
    c.lineTo(W,torn>0?H:0);
    c.closePath();c.clip();
    // Rainbow foil, folded into soft diagonal bands.
    const shades=['#d9617e','#e8975a','#ecca67','#7fb978','#4fa3b5','#6b7fc4','#a873bd'];
    for(let i=-9;i<20;i++){
      c.fillStyle=shades[(i+14)%7];
      c.beginPath();c.moveTo(i*W*.1,H);c.lineTo((i+1.04)*W*.1,H);c.lineTo((i+1.04)*W*.1+W*.45,0);c.lineTo(i*W*.1+W*.45,0);c.fill();
    }
    const glow=c.createLinearGradient(0,0,W,0);
    [[0,'#0006'],[.2,'#fff5'],[.36,'#fff0'],[.62,'#0000'],[.76,'#fff3'],[1,'#0007']].forEach(q=>glow.addColorStop(...q));
    c.fillStyle=glow;c.fillRect(0,0,W,H);
    draw?.(c,W,H);
  });
  m.geometry.dispose();
  m.geometry=g;
  Object.assign(m.material,{alphaTest:.5,side:2,roughness:.38,color:aged(0xffffff,.06)});
  m.castShadow=m.receiveShadow=true;
  return m;
}
const crimp=(c,W,y,h)=>{
  for(let x=0;x<W;x+=15){c.fillStyle='#fff3';c.fillRect(x,y,6,h);c.fillStyle='#0004';c.fillRect(x+8,y,5,h);}
};
function cards(p) {
  plinth(p,0x214749);
  const pack=group(p,-.06,.03,.05);
  pack.scale.setScalar(1.1);
  // Two sheets, open at the torn top and pinched together at the foot.
  const belly=side=>(x,y)=>side*.2*(1-(2*x)**6)*Math.sqrt(clamp(y*2.4));
  const back=foil(pack,1.7,1.5,1,belly(-1));
  back.position.y=.77;
  const hand=group(pack,0,.24,0);
  for(const i of [-1,1,0]){
    const card=group(hand,0,0,i===0?.06:-.02-.035*(i+1));
    const c=group(card,0,1.2,0);
    c.scale.setScalar(.72);
    block(c,i===0?cream:i===1?0x54a6ad:gold,0,0,0,1.47,2.12,.05,.018);
    if(!i)enamel(c,0,0,.028,1.43,2.08,cardArt);
    else for(const x of [-.63,.63])block(c,ink,x,0,.027,.025,2.02,.012,.003);
  }
  const front=foil(pack,1.7,1.24,1,belly(1),(c,W,H)=>{
    crimp(c,W,H*.92,H*.08);
    c.textAlign='center';c.lineJoin='round';c.font='bold 168px Georgia';
    for(const [word,y] of [['RIP',.45],['MAP',.76]]){
      c.lineWidth=30;c.strokeStyle='#1b1311';c.strokeText(word,W/2,H*y);
      c.fillStyle='#ffefd2';c.fillText(word,W/2,H*y);
    }
  });
  front.position.y=.64;
  // The strip that came off the top.
  const strip=group(p,.7,.13,1.18);
  foil(strip,1.05,.26,-1,(x,y)=>.1*Math.cos(x*7)+.05*y,(c,W,H)=>crimp(c,W,0,H*.36));
  return (t,f)=>{
    pack.rotation.y=-.12+.26*t;
    hand.position.y=.24+.36*t;
    hand.children.forEach((m,i)=>m.rotation.z=[.15,-.15,0][i]*(1+.3*t));
    strip.rotation.set(-1.02,.3+.5*t,-.08);
    strip.position.y=.13+.5*Math.abs(Math.sin(f*2*pi))*(1-f);
  };
}

function shop(p) {
  plinth(p,0xb18c57);
  const building=group(p,-.27,0,-.31);
  block(building,0xd99652,0,.83,0,1.96,1.64,1.25,.04);
  block(building,ink,0,1.68,0,2.08,.126,1.36);
  block(building,cream,0,1.98,0,1.95,.55,.21);
  enamel(building,0,1.98,.112,1.88,.49,(g,w,h)=>{
    g.fillStyle='#173b3c';g.fillRect(0,0,w,h);
    g.textAlign='center';g.fillStyle='#ffe5ad';g.font='bold 132px Georgia';g.fillText('CARDS',w/2,147);
    g.fillStyle='#f1ad45';g.font='67px Georgia';g.fillText('★',69,122);g.fillText('★',w-69,122);
  });
  block(building,pine,.52,.63,.65,.51,1.2,.065);
  oval(building,gold,.68,.55,.7,.04);
  block(building,ink,-.34,.72,.64,1.1,.86,.055);
  block(building,sky,-.34,.72,.677,1,.77,.016,.004);
  for(const i of [-1,0,1]){
    block(building,[cream,red,gold][i+1],-.34+i*.28,.57,.715,.177,.27,.024,.006).rotation.z=i*.105;
  }
  for(let i=0;i<11;i++){
    const x=(i-5)*.187,c=i%2?cream:red;
    block(building,c,x,1.34,.84,.187,.07,.57,.012).rotation.x=.42;
    oval(building,c,x,1.218,1.09,.094,.111,.044);
  }
  fir(p,1.15,-.28,1.57);fir(p,1.39,.32,.94);
  const wagon=group(p,.07,.235,1.07);
  block(wagon,red,0,0,0,1.34,.31,.57,.09);
  block(wagon,ink,.09,.21,0,.87,.285,.49,.05);
  block(wagon,cream,.09,.36,0,.92,.063,.55,.025);
  block(wagon,red,.12,.225,0,.047,.23,.5);
  oval(wagon,0xb9783c,.12,.475,0,.38,.123,.25);
  for(const i of [-1,1]){
    oval(wagon,cream,-.652,.027,i*.146,.035,.051,.06);
    for (const j of [-1,1]){
      oval(wagon,ink,.41*i,-.086,j*.29,.135,.135,.06);
      oval(wagon,cream,.41*i,-.086,j*.346,.069,.069,.019);
    }
  }
  return t=>{wagon.position.x=.13-.61*t;wagon.rotation.y=-.18+.22*t;};
}

const builders = {fossil,plate,plane,cards,shop};
// A new project needs no model code. Jet peeks over a little sign.
function keepsake(p) {
  plinth(p, pine);
  const pup = jet(p, 0, 1.62, -.12, 1.02);
  block(p, walnut, 0, .61, .39, 1.86, 1.15, .34, .07);
  const plaque = enamel(p, 0, .61, .57, 1.72, 1.01, () => {});
  for (const side of [-1,1]) {
    oval(p, gold, side*.75, .61, .59, .04, .04, .023);
  }
  paws(p, .62, 1.2, .42, 1.2);
  const texture = plaque.material.map;
  const {width:w, height:h} = texture.image;
  const ctx = texture.image.getContext('2d');
  function stamp(name) {
    const words = name.match(/[\p{L}\p{N}]+/gu) || [];
    const letters = words.slice(0,2).map(word => Array.from(word)[0]).join('').toUpperCase();
    ctx.fillStyle = '#542919';
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle = '#c38a50';
    ctx.lineWidth = 5;
    ctx.strokeRect(14,14,w-28,h-28);
    ctx.font = 'italic 286px Fell, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe2ae';
    ctx.fillText(letters || 'JM',w/2,h*.55,w*.72);
    texture.needsUpdate = true;
  }
  return {stamp,animate(t) {
    pup.rotation.z = .06 - .26*t;
    pup.rotation.y = -.32 + .36*t;
    pup.position.y = 1.62 + .16*t;
  }};
}

// Reuse one sign texture across all entries without a bespoke model.
function catalogue(scene) {
  const models = new Map();
  return ({model,name}) => {
    const id = typeof model === 'string' && Object.hasOwn(builders,model) ? model : null;
    if (!models.has(id)) {
      const mesh = group(scene);
      const motion = id ? {animate:builders[id](mesh)} : keepsake(mesh);
      models.set(id,{mesh,...motion});
    }
    const item = models.get(id);
    item.stamp?.(name);
    return item;
  };
}

export function makeDisplay(canvas,reduced,fallback) {
  const render = new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  render.shadowMap.enabled=true;
  render.shadowMap.type=T.PCFShadowMap;
  const scene=new T.Scene();
  const camera=new T.OrthographicCamera(-3,3,2.3,-2.3,.1,40);
  camera.position.set(0,4.7,12);camera.lookAt(0,1,0);
  // The same window as the timber: one low warm light from the left, a brass
  // edge from behind and just enough bounce to read the shadows.
  render.toneMapping=T.ACESFilmicToneMapping;
  render.toneMappingExposure=1;
  place(scene,new T.DirectionalLight(0xffe3c4,.8),1.5,1.5,6);
  place(scene,new T.DirectionalLight(0xff9d55,.22),0,-4,2);
  const key=place(scene,new T.DirectionalLight(0xffdcb2,2.45),-5.5,6,4.2);
  key.castShadow=true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.radius=3;
  Object.assign(key.shadow.camera,{left:-2.6,right:2.6,bottom:-2.6,top:3,near:.1,far:20});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.018;
  place(scene,new T.DirectionalLight(0xffb066,1.5),4,3,-4);
  const floor=new T.Mesh(new T.PlaneGeometry(5.2,5.2),new T.ShaderMaterial({
    transparent:true, depthWrite:false,
    vertexShader:'varying vec2 coord; void main(){coord=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 coord; void main(){gl_FragColor=vec4(0.,0.,0.,.86*(1.-smoothstep(.2,.49,length(coord-.5))));}'
  }));
  floor.rotation.x=-pi/2;floor.position.y=-.405;scene.add(floor);
  const getModel=catalogue(scene);
  let current,angle=0,start=0,playing=false,frame=0,visible=true,held;
  const schedule=()=>{if(!frame && current && visible && !document.hidden)frame=requestAnimationFrame(draw);};
  function draw(now) {
    frame=0;
    if(!visible||!current)return;
    if(!start)start=now;
    const f=playing ? Math.min(1,(now-start)/1480) : 1;
    const lift=Math.sin(f*pi)**2;
    current.mesh.rotation.y=angle+.22*lift;
    current.animate(lift,f);
    render.render(scene,camera);
    if (f<1)schedule();else playing=false;
  }
  function resize(){
    if(!canvas.clientWidth)return;
    const h=canvas.clientHeight,w=canvas.clientWidth;
    if(!h)return;
    const q=Math.min(2,devicePixelRatio,Math.sqrt(780000/(w*h)));
    if(canvas.width!==Math.round(w*q)||canvas.height!==Math.round(h*q))render.setSize(Math.round(w*q),Math.round(h*q),false);
    const half=2.21*w/h;
    camera.left=-half;camera.right=half;camera.updateProjectionMatrix();schedule();
  }
  function turn(delta){angle+=delta;schedule();}
  function play(){
    if(reduced.matches){turn(pi/6);return;}
    start=0;playing=true;schedule();
  }
  function show(entry) {
    if(current)current.mesh.visible=false;
    current=getModel(entry);
    current.mesh.visible=true;
    held=null;angle=-.12;playing=false;
    schedule();
    if(!reduced.matches)play();
  }
  canvas.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    canvas.setPointerCapture(e.pointerId);
    held={id:e.pointerId,x:e.clientX,angle,drag:false};
  });
  canvas.addEventListener('pointermove',e=>{
    if(held?.id!==e.pointerId)return;
    const dx=e.clientX-held.x;
    if(Math.abs(dx)>5)held.drag=true;
    if(held.drag){angle=held.angle+dx*2*pi/canvas.clientWidth;schedule();}
  });
  canvas.addEventListener('pointerup',e=>{
    if(held?.id===e.pointerId&&!held.drag)play();
    held=null;
  });
  canvas.addEventListener('lostpointercapture',()=>{held=null;});
  canvas.addEventListener('keydown',e=>{
    switch(e.key){
      case 'Enter':case ' ':play();break;
      case 'ArrowLeft':turn(-pi/9);break;
      case 'ArrowRight':turn(pi/9);break;
      case 'Home':angle=-.12;schedule();break;
      default:return;
    }
    e.preventDefault();
  });
  const sizing=new ResizeObserver(resize);
  sizing.observe(canvas);
  const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)schedule();});
  view.observe(canvas);
  document.addEventListener('visibilitychange',schedule);
  reduced.addEventListener('change',()=>{
    if(reduced.matches){playing=false;schedule();}
  });
  canvas.addEventListener('webglcontextlost',()=>{
    visible=false;view.disconnect();sizing.disconnect();fallback();
  });
  return {show,play,resize};
}
