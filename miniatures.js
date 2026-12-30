// Painted wooden souvenirs. One camera and one on-demand WebGL surface for the set.
import * as T from './three.min.js';

const ink = 0x192a33, cream = 0xffe6b0, gold = 0xe5a649, red = 0xb52f20;
const pine = 0x20645b, sky = 0x66b7c6, walnut = 0x662c19, white = 0xfff1d3;
const pi = Math.PI;
function place(parent, obj, x=0, y=0, z=0) {
  obj.position.set(x,y,z);
  parent.add(obj);
  return obj;
}
const group = (parent,...xyz) => place(parent,new T.Group(),...xyz);
const paints = new Map();
function mesh(parent,shape,color,...xyz) {
  if (!paints.has(color)) paints.set(color,new T.MeshStandardMaterial({
    color,roughness:color===gold ? .34 : .69, metalness:color===gold ? .35 : 0
  }));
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
  const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({color:0x000000,emissive:0xffffff,emissiveMap:map,roughness:1}));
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
function jet(p,x,y,z,size) {
  const dog=group(p,x,y,z);
  dog.scale.setScalar(size);
  const fur=0xbd7040, mask=0xe4a565;
  for (const i of [-1,1]) {
    shape(dog,fur,0,0,0,[[i*.17,.28],[i*.51,.89],[i*.62,.15]],.27,.04);
    shape(dog,ink,0,0,.18,[[i*.29,.37],[i*.49,.73],[i*.55,.25]],.03);
  }
  oval(dog,mask,0,0,0,.63,.54,.51);
  for(const i of [-1,1]){
    oval(dog,white,i*.24,-.085,.316,.31,.33,.19);
    oval(dog,ink,i*.256,.05,.485,.109,.111,.045);
    oval(dog,0x67ceff,i*.256,.046,.512,.08,.086,.035);
    oval(dog,ink,i*.256,.05,.54,.041);
    oval(dog,white,i*.256-.018,.083,.573,.018);
  }
  oval(dog,white,0,-.177,.51,.31,.21,.23);
  oval(dog,ink,0,-.107,.7,.137,.091,.071);
  oval(dog,0xdf786a,0,-.36,.586,.072,.11,.045);
  lathe(dog,red,0,-.46,0,.39,.4,.14);
  oval(dog,gold,0,-.55,.4,.092,.092,.027);
  return dog;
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
  const pup=jet(p,0,2,-.05,.56);
  return t=>{sign.rotation.y=-.14+t*.28;pup.rotation.z=.1-.46*t;pup.position.y=2+.17*t;};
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
  jet(craft,.02,.55,0,.56).rotation.y=-.62;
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
  const poly=(c,pts)=>{
    g.beginPath();g.fillStyle=c;
    for(const [x,y] of pts)g.lineTo(x*w,y*h);
    g.closePath();g.fill();
  };
  const dark='#1a343c',ivory='#ffedc9';
  poly(dark,[[.16,.205],[.4,.305],[.6,.305],[.84,.205],[.81,.51],[.67,.64],[.5,.71],[.33,.64],[.19,.51]]);
  for (const i of [-1,1]){
    poly('#b67644',[[.5+.284*i,.28],[.5+.084*i,.34],[.5+.24*i,.427]]);
    poly(ivory,[[.5,.4],[.5+.23*i,.45],[.5+.23*i,.55],[.5,.68]]);
    g.beginPath();g.fillStyle='#549cbe';g.arc((.5+.119*i)*w,h*.474,33,0,2*pi);g.fill();
    g.beginPath();g.fillStyle=dark;g.arc((.5+.119*i)*w,h*.474,19,0,2*pi);g.fill();
  }
  poly(dark,[[.426,.546],[.574,.546],[.5,.611]]);
  g.fillStyle=ivory;g.textAlign='center';g.font='bold 66px Georgia';g.fillText('★    ROOKIE    ★',w/2,161);
  g.font='italic bold 187px Georgia';g.fillText('Jet',w/2,h*.87);
}
function cards(p) {
  plinth(p,0x214749);
  const hand=group(p,0,1.36,-.19);
  for(const i of [-1,1,0]){
    const card=group(hand,.39*i,-Math.abs(i)*.11,-Math.abs(i)*.18);
    card.rotation.z=-i*.32;
    block(card,i===0?cream:i===1?0x54a6ad:gold,0,0,0,1.47,2.12,.06,.021);
    if(!i)enamel(card,0,0,.033,1.43,2.08,cardArt);
    else for(const x of [-.63,.63])block(card,ink,x,0,.032,.025,2.02,.012,.003);
  }
  const ball=group(p,.82,.465,.99);
  oval(ball,white,0,0,0,.434);
  for(const i of [-1,1]){
    const point=a=>[i*(.175+.13*Math.sin(a)**2),.43*Math.sin(a)*.69,
      Math.sqrt(.436**2-(.175+.13*Math.sin(a)**2)**2-(.43*Math.sin(a)*.69)**2)];
    const pts=Array.from({length:15},(_,j)=>point(j*.19-1.33));
    rod(ball,red,.012,...pts);
    for(const [x,y,z] of pts.filter((_,j)=>j%2===0))rod(ball,red,.011,[x-.038,y+.019*i,z],[x+.038,y-.019*i,z]);
  }
  return (t,f)=>{
    hand.rotation.y=-.2+.39*t; hand.position.y=1.36+t*.22;
    hand.children.forEach((m,i)=>m.rotation.z=[.32,-.32,0][i]*(1+.5*t));
    ball.rotation.z=-.4+2*pi*f;ball.position.y=.465+.33*Math.abs(Math.sin(f*2*pi))*(1-f);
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
  const pup = jet(p, 0, 1.53, -.15, 1.13);
  block(p, walnut, 0, .61, .39, 1.86, 1.15, .34, .07);
  const plaque = enamel(p, 0, .61, .57, 1.72, 1.01, () => {});
  for (const side of [-1,1]) {
    oval(p, cream, side*.62, 1.18, .41, .185, .11, .18);
    oval(p, gold, side*.75, .61, .59, .04, .04, .023);
  }
  const texture = plaque.material.emissiveMap;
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
    pup.rotation.z = .08 - .39*t;
    pup.position.y = 1.53 + .18*t;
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
  place(scene,new T.DirectionalLight(0xffebd6,1.16),0,2,5);
  place(scene,new T.DirectionalLight(0xffc98a,.72),-1,-4,2);
  const key=place(scene,new T.DirectionalLight(0xffe7c7,2.18),-4,7,5);
  key.castShadow=true;
  key.shadow.mapSize.set(768,768);
  Object.assign(key.shadow.camera,{left:-2.6,right:2.6,bottom:-2.6,top:3,near:.1,far:20});
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias=.018;
  place(scene,new T.DirectionalLight(0xffcb89,2.8),3,3,-4);
  place(scene,new T.DirectionalLight(0xb9deff,.64),4,1,2);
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
