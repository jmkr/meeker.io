// node tests/check.mjs from the repository root. No test packages needed.
import {fill} from '../prepare.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {builders,catalogue} from '../models/catalogue.js';
import {quality,traceSize,patina} from '../quality.js';
import * as T from '../three.min.js';

const read = name => readFileSync(name, 'utf8');
const projects = JSON.parse(read('projects.json'));
const html = fill(read('index.html'),projects);
const sixth = {name:'Field Notes',url:'https://example.org/notes'};
const extra = fill(html,[sixth,...projects]);
assert.ok(extra.includes('<li data-model=""><a href="https://example.org/notes">Field Notes</a><noscript>'));
assert.equal(extra.match(/content="Field Notes,/g).length,2);
assert.equal(fill(extra,projects),html);
const escaped = fill(html,[{...sixth,name:'A & B <studio>',url:'https://example.org/?a=1&b=2',
  model:'"test"'}]);
assert.ok(escaped.includes('data-model=""') && escaped.includes('stills/sign.webp'));
assert.ok(escaped.includes('href="https://example.org/?a=1&amp;b=2">A &amp; B &lt;studio&gt;</a><noscript>'));
assert.throws(()=>fill(html,[{...sixth,url:'http://example.org'}]));
assert.ok(!read('work.css').includes('↗'));
const list = html.match(/<ul class="now" id="now" data-built="yes">([\s\S]*?)<\/ul>/)[1];
assert.equal(list.match(/<li data-model="[^"]*"><a href="https:\/\//g)?.length,projects.filter(p=>!p.retired).length);
assert.ok(!list.includes('<p>'));
assert.equal(JSON.parse(read('vercel.json')).redirects.find(r=>r.source==='/resume')?.permanent,false);

const retired=fill(html,[{name:'Old & New',model:'plane',retired:true},...projects]);
assert.ok(retired.includes('<summary>On the shelf</summary>') && retired.includes('Old &amp; New'));
assert.ok(!/<a [^>]*>[^]*?Old &amp; New/.test(retired.match(/<div id="shelf">[^]*?<\/div>/)[0]));
assert.equal(fill(retired,projects),html);
const shelved=fill(html,[{...sixth,retired:true},...projects]);
assert.match(shelved,/<div id="shelf">[^]*<a href="https:\/\/example\.org\/notes"><img[^>]*><span>Field Notes<\/span><\/a>/);
assert.ok(!shelved.includes('content="Field Notes'));
assert.throws(()=>fill(html,[{...sixth,url:'http://example.org',retired:true},...projects]));
assert.equal((list.match(/<noscript><img/g)||[]).length,projects.filter(p=>!p.retired).length);
const labels = [];
const drawing = {createElement:()=>({getContext:()=>new Proxy({}, {
  get:(_,key)=>key==='fillText' ? label=>labels.push(label) :
    key==='createLinearGradient' ? ()=>({addColorStop(){}}) : ()=>{}
})})};
// Exercise the actual geometry constructors, with only 2D label painting stubbed.
globalThis.document = drawing;
const getModel=catalogue(new T.Scene());
const stand=getModel(sixth);
stand.animate(0,0);
const initial=stand.mesh.children.map(o=>o.position.y);
stand.animate(1,.5);
assert.ok(stand.mesh.children.some((o,i)=>o.position.y!==initial[i]));
assert.equal(labels.at(-1),'FN');
assert.equal(getModel({name:'New one',model:'missing'}),stand);
assert.equal(labels.at(-1),'NO');
assert.notEqual(getModel({name:'One',model:'fossil'}),stand);
assert.equal(getModel(sixth),stand);
assert.equal(labels.at(-1),'FN');
console.log('Sixth project, initials, animation and HTML fallback checked');
for (const [name, build] of Object.entries(builders)) {
  const root = new T.Group();
  const animate = build(root);
  for (const f of [0,.25,.5,1]) {
    animate(Math.sin(Math.PI*f)**2,f);
    root.updateMatrixWorld();
    root.traverse(m => {
      if(!m.geometry)return;
      const {position,normal}=m.geometry.attributes;
      assert.ok(position.count && position.array.every(Number.isFinite),name);
      assert.ok(normal.array.every(Number.isFinite) && m.matrixWorld.elements.every(Number.isFinite),name);
    });
  }
}
console.log(Object.keys(builders).length,'miniatures checked');

const pack=getModel({name:'Rip Map',model:'cards'});
const strip=pack.mesh.getObjectByName('foil-strip').children[0];
const pos=strip.geometry.attributes.position;
const v=new T.Vector3();
for(let j=0;j<=100;j++){
  const f=j/100;
  pack.animate(Math.sin(Math.PI*f)**2,f);
  pack.mesh.updateMatrixWorld(true);
  for(let i=0;i<pos.count;i++){
    v.fromBufferAttribute(pos,i).applyMatrix4(strip.matrixWorld);
    assert.ok(v.y>=.02, 'foil intersects the stand at '+f);
  }
}
for(const [width,height,dpr] of [[390,743,3],[1440,792,2],[1920,950,2],[3840,2160,2]]) {
  for(const compact of [false,true]){
    const {still,motion}=quality(width,height,dpr,compact);
    assert.ok(motion<=still && still<=2);
    const canvas={width:Math.floor(width*still),height:Math.floor(height*still)};
    const trace=traceSize(canvas);
    assert.equal(trace.width,canvas.width);
    assert.equal(trace.height,canvas.height);
    assert.ok(trace.width*trace.height<=(compact?2300000:5200000));
  }
}
assert.deepEqual([2000,2026,2030,2036,2100].map(patina),[0,0,.4,1,1]);
console.log('Foil clearance, trace resolution and patina checked');

const source = read('shed.js');
// The live timber and the ray traced timber must be the same joint.
const cuts=source.match(/const J=.*FOOT=[\d.]+/)[0].match(/-?[\d.]+/g).map(Number);
const traced=read('glsl.js').match(/const float jJ=.*FOOT=[\d.]+/)[0].match(/=(-?[\d.]+)/g).map(n=>Number(n.slice(1)));
assert.deepEqual(cuts,traced);
assert.ok(cuts[2]>0 && cuts[2]<2*cuts[1],'the tongues must clear before the hooks meet');
const pointerCode = source.slice(source.indexOf('let sx='),source.indexOf("cv.addEventListener('wheel'"));
assert.ok(pointerCode.includes('pointerup'));
const gestures = Function(`
  const events={},cv={addEventListener:(k,f)=>events[k]=f,setPointerCapture(){}};
  const what=()=>'wood',rc={intersectObjects:()=>[]},root={classList:{add(){}}};
  const av={set(){},length:()=>0},go=()=>{},still=false;
  let lo,up,peg,stone,zmT=1,held=null,vel=0,free=false,rest=0,touched=false;
  ${pointerCode}
  let t=0;
  function send(type,id,x){
    events['pointer'+type]({type:'pointer'+type,pointerId:id,clientX:x,clientY:300,
      button:0,pointerType:'touch',timeStamp:t+=17});
  }
  return (from,to)=>{
    send('down',1,85);send('down',2,85+from);send('move',2,85+to);
    const during=zmT;
    send('up',2,85+to);send('up',1,85);
    return [during,zmT];
  };
`)();
assert.deepEqual(gestures(100,200),[.5,.5]);
assert.deepEqual(gestures(100,101),[50/101,50/101]);
assert.deepEqual(gestures(101,50),[1,1]);
console.log('Consecutive pinch gestures checked');
