// Optional offline renderer and visual check. No browser or GPU required.
// Uses the real model meshes, paint, texture canvases and resting poses.
const {createCanvas, loadImage} = require('@napi-rs/canvas');
const {writeFileSync} = require('node:fs');
const assert = require('node:assert/strict');
const T = require('../three.min.js');
const {catalogue,builders} = require('../models/catalogue.js');
// Lettering uses system fonts, so it differs between a Mac and GitHub's Linux.
// Draw it for the stills. For the comparison, find where it sits and skip it.
let lettering='draw';
global.document = {createElement:()=>{
  const canvas=createCanvas(1,1),getContext=canvas.getContext.bind(canvas);
  canvas.getContext=kind=>{
    const c=getContext(kind);
    if(lettering==='draw'||c.quiet)return c;
    c.quiet=true;
    c.strokeText=()=>{};
    c.fillText=(text,x,y,max=Infinity)=>{
      if(lettering==='none')return;
      const size=Number(c.font.match(/([\d.]+)px/)[1]);
      const wide=Math.min(max,size*.86*Array.from(text).length)+size*.3;
      const middle=c.textBaseline==='middle'?0:size*.34;
      c.save();
      c.fillStyle='#f0f';
      c.fillRect(x-wide/2,y-middle-size*.68,wide,size*1.36);
      c.restore();
    };
    return c;
  };
  return canvas;
}};
const width=660,height=500,W=width*2,H=height*2;
const v3=(...xyz)=>new T.Vector3(...xyz);
const view=new T.OrthographicCamera(-2.9172,2.9172,2.3,-2.3,.1,40);
view.position.set(0,4.7,12);
view.lookAt(0,1,0);
view.updateMatrixWorld();
const sun=v3(-5.5,6,4.2).normalize(), rim=v3(4,3,-4).normalize();
const encode=x=>Math.round(255*Math.pow(Math.min(1,x*(2.51*x+.03)/(x*(2.43*x+.59)+.14)),1/2.2));

function paint(root) {
  const depth=new Float32Array(W*H).fill(Infinity);
  const surface=createCanvas(W,H),ctx=surface.getContext('2d');
  const data=ctx.createImageData(W,H);
  root.updateMatrixWorld(true);
  root.traverse(mesh=>{
    if (!mesh.geometry) return;
    const {attributes:{position,normal,color,uv},index}=mesh.geometry;
    const {map,color:base}=mesh.material;
    const image=map?.image;
    const texture=image?.getContext('2d').getImageData(0,0,image.width,image.height).data;
    const matrix=new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const vertices=Array.from({length:position.count},(_,i)=>{
      const point=v3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld).project(view);
      const n=v3().fromBufferAttribute(normal,i).applyMatrix3(matrix).normalize();
      const key=Math.max(0,sun.dot(n)),edge=Math.max(0,rim.dot(n));
      const light=.23+.65*key+.35*edge+.11*Math.max(0,n.z);
      const c=color?v3().fromBufferAttribute(color,i):v3(base.r,base.g,base.b);
      return {x:(point.x+1)*W/2,y:(1-point.y)*H/2,z:point.z,
        r:c.x*light,g:c.y*light*.84,b:c.z*light*.69,
        u:uv?.getX(i),v:uv?.getY(i)};
    });
    const at=i=>vertices[index?index.getX(i):i];
    for(let i=0;i<(index?.count??position.count);i+=3){
      const a=at(i),b=at(i+1),c=at(i+2);
      const bx=b.x-a.x,by=b.y-a.y,cx=c.x-a.x,cy=c.y-a.y;
      const det=bx*cy-by*cx;
      if(Math.abs(det)<1e-7 || (det>0 && mesh.material.side!==2))continue;
      const x0=Math.max(0,Math.ceil(Math.min(a.x,b.x,c.x))),x1=Math.min(W-1,Math.max(a.x,b.x,c.x));
      const y0=Math.max(0,Math.ceil(Math.min(a.y,b.y,c.y))),y1=Math.min(H-1,Math.max(a.y,b.y,c.y));
      for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) {
        const s=((x-a.x)*cy-(y-a.y)*cx)/det,t=(bx*(y-a.y)-by*(x-a.x))/det,k=1-s-t;
        if(s<0||t<0||k<0)continue;
        const j=y*W+x,z=a.z*k+b.z*s+c.z*t;
        if(z>=depth[j])continue;
        let r=a.r*k+b.r*s+c.r*t,g=a.g*k+b.g*s+c.g*t,blue=a.b*k+b.b*s+c.b*t;
        if(texture){
          const u=Math.round((image.width-1)*(a.u*k+b.u*s+c.u*t));
          const v=Math.round((image.height-1)*(1-a.v*k-b.v*s-c.v*t));
          const p=(v*image.width+u)*4;
          if(texture[p+3]<128)continue;
          r*=(texture[p]/255)**2.2;g*=(texture[p+1]/255)**2.2;blue*=(texture[p+2]/255)**2.2;
        }
        depth[j]=z;
        data.data.set([encode(r),encode(g),encode(blue),255],j*4);
      }
    }
  });
  ctx.putImageData(data,0,0);
  const result=createCanvas(width,height);
  const target=result.getContext('2d');
  target.imageSmoothingQuality='high';
  target.drawImage(surface,0,0,width,height);
  return result;
}

async function check() {
  const sets=Object.fromEntries(['draw','none','box'].map(mode=>[mode,catalogue(new T.Scene())]));
  const pose=(mode,key)=>{
    lettering=mode;
    const {mesh,animate}=sets[mode]({model:key,name:'John Meeker'});
    animate(0,1);
    mesh.rotation.y=-.12;
    return paint(mesh);
  };
  const pixels=canvas=>canvas.getContext('2d').getImageData(0,0,width,height).data;
  for(const key of [...Object.keys(builders),'sign']){
    const current=pose('draw',key);
    const file='stills/'+key+'.webp';
    if(process.argv.includes('--write')){
      writeFileSync(file,current.toBuffer('image/webp',88));
      continue;
    }
    const ref=createCanvas(width,height).getContext('2d');
    ref.drawImage(await loadImage(file),0,0);
    const a=pixels(current),plain=pixels(pose('none',key)),boxed=pixels(pose('box',key));
    const b=ref.getImageData(0,0,width,height).data;
    let area=0,changed=0,words=0;
    for(let i=0;i<a.length;i+=4){
      if(a[i+3]<128 && b[i+3]<128)continue;
      if(Math.abs(plain[i]-boxed[i])+Math.abs(plain[i+1]-boxed[i+1])+Math.abs(plain[i+2]-boxed[i+2])>6){words++;continue;}
      area++;
      if(Math.abs(a[i+3]-b[i+3])>100 || Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>125)changed++;
    }
    console.log(key,area,(changed*100/area).toFixed(2)+'% pixels changed, '+words+' under lettering skipped');
    assert.ok(area>30000 && changed/area<.055,'Review '+file+' before updating the baseline');
  }
}
check().catch(err=>{console.error(err);process.exitCode=1});
