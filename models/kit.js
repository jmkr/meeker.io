// Painted wooden souvenirs. One camera and one on-demand WebGL surface for the set.
import * as T from '../three.min.js';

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
const clamp = (v,a=0,b=1) => Math.min(b,Math.max(a,v));

export { ink, cream, gold, red, pine, sky, walnut, white, tan, pink, ice, black, pi, place, group, aged, grain, oval, lathe, shape, block, rod, enamel, plinth, fir, clamp };
