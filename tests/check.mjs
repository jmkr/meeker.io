// node tests/check.mjs from the repository root. No test packages needed.
import {fill} from '../prepare.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../three.min.js';

const read = name => readFileSync(name, 'utf8');
const projects = JSON.parse(read('projects.json'));
const html = fill(read('index.html'),projects);
const sixth = {name:'Field Notes',url:'https://example.org/notes'};
const extra = fill(html,[sixth,...projects]);
assert.ok(extra.includes('<li data-model=""><a href="https://example.org/notes">Field Notes</a></li>'));
assert.equal(extra.match(/content="Field Notes,/g).length,2);
assert.equal(fill(extra,projects),html);
const escaped = fill(html,[{...sixth,name:'A & B <studio>',url:'https://example.org/?a=1&b=2',
  model:'"test"'}]);
assert.ok(escaped.includes('data-model="&quot;test&quot;"'));
assert.ok(escaped.includes('href="https://example.org/?a=1&amp;b=2">A &amp; B &lt;studio&gt;</a></li>'));
assert.throws(()=>fill(html,[{...sixth,url:'http://example.org'}]));
assert.ok(!read('work.css').includes('↗'));
const list = html.match(/<ul class="now" id="now">([\s\S]*?)<\/ul>/)[1];
assert.equal(list.match(/<li data-model="[^"]*"><a href="https:\/\//g)?.length,projects.length);
assert.ok(!list.includes('<p>'));
assert.equal(JSON.parse(read('vercel.json')).redirects.find(r=>r.source==='/resume')?.permanent,false);

const models=read('miniatures.js');
for(const [,symbol] of models.matchAll(/\bT\.(\w+)/g))assert.ok(symbol in T,symbol);
const labels = [];
const drawing = {createElement:()=>({getContext:()=>new Proxy({}, {
  get:(_,key)=>key==='fillText' ? label=>labels.push(label) :
    key==='createLinearGradient' ? ()=>({addColorStop(){}}) : ()=>{}
})})};
// Exercise the actual geometry constructors, with only 2D label painting stubbed.
const code = models.replace(/^import .*;$/m,'').split('export function makeDisplay')[0];
const {builders,catalogue} = Function('T','document',code+';return {builders,catalogue};')(T,drawing);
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

const source = read('shed.js');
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
