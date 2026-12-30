import {patina, jetAges} from '../quality.js';
import * as T from '../three.min.js';
import {gold, red, white, tan, pink, ice, black, place, group, aged, grain, oval, lathe, shape, rod, clamp} from './kit.js';

// Jet: husky and shepherd. Tan coat, white blaze running off-center down a long
// snout, tall ears that are pink inside, pale blue eyes and a bit of a smirk.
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
const silver = jetAges ? .12 * patina(new Date().getFullYear()) : 0;
function coat(x,y,z) {
  const blaze=.045+.13*soft(.3,.62,z)+.02*Math.sin(y*19);
  const stripe=(1-soft(blaze,blaze+.03,Math.abs(x+.025)))*soft(.12,.24,z)*(1-soft(.4,.5,y));
  const cheek=1-soft(-.235,-.195,y+.1*soft(.2,.6,z)-.16*(1-soft(-.1,.28,z))+.015*Math.sin(z*31));
  return Math.max(stripe,cheek,silver*soft(.4,.7,z));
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
export function jet(p,x,y,z,size) {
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
export function paws(p,x,y,z,size=1) {
  for(const i of [-1,1]){
    oval(p,white,i*x,y,z,.15*size,.1*size,.16*size);
    for(const j of [-.5,.5])rod(p,black,.009*size,[i*x+j*.1*size,y+.045*size,z+.139*size],[i*x+j*.1*size,y-.045*size,z+.15*size]);
  }
}
