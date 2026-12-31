import {quality, traceSize, patina} from './quality.js';
import * as T from './three.min.js';
import {LIB,ENV,TRACE,dress,woodSrc} from './glsl.js';
import * as sound from './sound.js';
import {makeAir} from './air.js';

const $=i=>document.getElementById(i),root=document.documentElement,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv=$('c'),pin=document.querySelector('.pin'),stage=document.querySelector('.stage'),beam=document.querySelector('.beam'),wide=()=>stage.clientWidth>=800;
const cl=(a,b,t)=>Math.min(1,Math.max(0,(t-a)/(b-a))),ease=t=>t<.5?4*t**3:1-((-2*t+2)**3)/2,rnd=(a,b)=>a+Math.random()*(b-a);
await Promise.race([document.fonts.load('40px Fell'),new Promise(f=>setTimeout(f,1500))]);
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch{}};

// ── The light follows the visitor's clock ─────────────────────
const hr=new Date().getHours(),night=hr<6||hr>=20;
const [shaft,lamp,pow,win]=night?['#8ea8e0','#ffc27c',1,'#7f9ce0']:hr<9?['#ffd2a6','#ffd9b4',1,'#ffc58a']:hr<16?['#fff0d8','#ffe3bf',1.08,'#fff1dc']:['#ff9f58','#ffc48c',1.02,'#ff9a4d'];
beam.style.setProperty('--l',shaft);sound.setNight(night);

// ── Room ──────────────────────────────────────────────────────
const R=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:true,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.18;
let traceOK=R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float');
// Two half-float accumulation buffers bound memory on high-DPI screens.
const FLOAT=T.HalfFloatType;
const S=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.1,100),G=new T.Group();S.add(G);
// The joint is a kanawa tsugi. glsl.js describes the same shape to the ray tracer: change both together.
const J=1.4,K=.12,U=.16,F=.05,Y=-.17,Z=.17,FOOT=2.15;

// a different piece of timber for each day of the week: seed, then two knots [height, side, size]
const TIMBER=[
  [9.4,[[-1.35,.75,.13],[.62,.35,.1]],3.1,[[-1.9,.5,.2],[.35,.95,.13]]],
  [21.7,[[-.9,.4,.11],[.9,1.1,.08]],14.2,[[-2.3,.8,.17],[-.5,.3,.12]]],
  [33.1,[[-1.6,1.0,.1],[.2,.5,.12]],27.9,[[-1.5,.9,.15],[.6,.4,.1]]],
  [9.4,[[-1.35,.75,.13],[.62,.35,.1]],3.1,[[-1.9,.5,.2],[.35,.95,.13]]],
  [46.3,[[-1.1,.6,.09],[.75,.9,.11]],38.6,[[-2.0,.35,.18],[.1,.8,.11]]],
  [58.8,[[-1.45,.3,.12],[.45,.7,.09]],52.4,[[-1.2,.6,.14],[-2.7,1.0,.18]]],
  [71.2,[[-.7,.85,.1],[1.0,.3,.08]],66.5,[[-1.75,1.05,.16],[.5,.6,.12]]],
][new Date().getDay()];
// The newer foot acquires a deeper honey tone over the next decade.
const honey=new T.Color('#ecc898').lerp(new T.Color('#cc965d'),.42*patina(new Date().getFullYear()));
const W=[
  {a:honey,b:'#a5682f',s:TIMBER[0],k:TIMBER[1],f:8,age:0,dir:1},
  {a:'#8d6850',b:'#2a190f',s:TIMBER[2],k:TIMBER[3],f:9,age:1,dir:-1},
  {a:'#ad5a32',b:'#4a1e0e',s:5.7,k:[[9,0,.1],[9,0,.1]],f:12,age:0,dir:0}];

// Signed on the inside, where joiners sign things.
const markTex=(()=>{const k=document.createElement('canvas');k.width=1800;k.height=480;const x=k.getContext('2d');
  x.fillStyle='#fff3dc';x.save();x.globalAlpha=.95;x.textAlign='center';x.font='190px Fell,Georgia,serif';x.translate(450,240);x.rotate(-.05);x.fillText('J.M.',-150,-10);x.font='140px Fell,Georgia,serif';x.fillText(new Date().getFullYear(),-150,150);
  const o=(a,b,w,h,t)=>{x.beginPath();x.ellipse(a+265,b-150,w,h,t,0,7);x.fill()};o(0,245,72,58,0);o(-92,152,27,38,-.45);o(-34,106,28,42,-.12);o(34,106,28,42,.12);o(92,152,27,38,.45);x.restore();
  x.save();x.translate(1350,240);x.rotate(.04);x.textAlign='center';x.font='330px Fell,Georgia,serif';x.fillText('boo.',0,95);x.restore();
  x.globalCompositeOperation='destination-out';for(let i=0;i<7000;i++){x.globalAlpha=Math.random()*.7;x.fillRect(Math.random()*1800,Math.random()*480,1+Math.random()*2,2+Math.random()*9)}
  const t=new T.CanvasTexture(k);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t})();

// The window: glazing bars, old glass, and a bit of tree outside.
const gobo=(()=>{const n=256,d=new Uint8Array(n*n*4),ss=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t)};
  const h=(x,y)=>{const s=Math.sin(x*127.1+y*311.7)*43758.5453;return s-Math.floor(s)},no=(x,y)=>{const i=Math.floor(x),j=Math.floor(y),u=ss(0,1,x-i),v=ss(0,1,y-j);return(h(i,j)*(1-u)+h(i+1,j)*u)*(1-v)+(h(i,j+1)*(1-u)+h(i+1,j+1)*u)*v};
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=i/n*2-1,y=j/n*2-1,u=x*.985-y*.17,v=x*.17+y*.985,s=.035;
    let w=ss(.93,.93-s*2,Math.abs(u))*ss(.96,.96-s*2,Math.abs(v));for(const b of[-.36,.32])w*=ss(.012,.012+s,Math.abs(u-b));for(const b of[-.5,-.02,.46])w*=ss(.01,.01+s,Math.abs(v-b));
    const leaf=ss(.5,.72,no(u*5+9,v*5)*.6+no(u*11,v*11+4)*.4+(-u+v)*.12-.02);w*=1-.62*leaf;w*=.9+.1*no(u*3,v*9);
    const q=Math.round(255*(.1+.9*w)),p=(j*n+i)*4;d[p]=d[p+1]=d[p+2]=q;d[p+3]=255}
  const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;return t})();

const NZ=(()=>{const n=128,d=new Uint8Array(n*n*n);for(let i=0,a=7;i<d.length;i++){a=Math.imul(a^a>>>15,a|1);a^=a+Math.imul(a^a>>>7,a|61);d[i]=(a=(a^a>>>14)+i*2654435769|0)>>>24}
  const t=new T.Data3DTexture(d,n,n,n);t.format=T.RedFormat;t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping;t.unpackAlignment=1;t.needsUpdate=true;return t})();
const TOP=3.6;
const U1={uNz:{value:NZ},uLit:{value:1},uShut:{value:0},uMark:{value:markTex}};
const col=(h,k)=>{const c=new T.Color(h).multiplyScalar(k);return{value:new T.Vector3(c.r,c.g,c.b)}};
const LP=new T.Vector3(-5.5,5.5,7);
const UE={uSky:col('#ffe2bd',.14),uGnd:col('#2a190d',.12),uWin:col(win,3.4),uRim:col('#c9b8a4',.8),uWinDir:{value:LP.clone().normalize()}};

// Each half is three slices: the sides carry stepped tongues, the middle a tab that runs out to the face.
const half=(len,i)=>{
  const tip=[[K,K],[K,-K],[-K,-K],[-J,-F]];
  const side=[[-len,-.5],[J-U,-.5],[J-U,Y],[J,Y],[J,F],...tip,[-J,-Y],[-J+U,-Y],[-J+U,.5],[-len,.5]];
  const middle=[[-len,-.5],[J-U,-.5],[J,-.5],[J,F],...tip,[-J,.5],[-len,.5]];
  const parts=[[side,-.5,-Z],[middle,-Z,Z],[side,Z,.5]].map(([v,z0,z1])=>{const s=new T.Shape();v.forEach(([x,y],k)=>k?s.lineTo(x,y):s.moveTo(x,y));
    const g=new T.ExtrudeGeometry(s,{depth:z1-z0,bevelEnabled:false});g.translate(0,0,z0);return g});
  const g=parts[0];for(const n of['position','normal','uv']){const a=parts.map(q=>q.getAttribute(n)),A=new Float32Array(a.reduce((t,q)=>t+q.array.length,0));let o=0;for(const q of a){A.set(q.array,o);o+=q.array.length}g.setAttribute(n,new a[0].constructor(A,a[0].itemSize))}
  return timber(g,i)};
const timber=(g,i)=>{const m=new T.Mesh(g,dress(new T.MeshPhysicalMaterial({clearcoat:.01,dithering:true}),'wood'+i+TIMBER[0],`look(vP,${woodSrc(W[i],T.Color)})`,U1));m.castShadow=m.receiveShadow=true;return m};
const lo=half(FOOT,0),up=half(TOP,1);lo.rotation.z=Math.PI/2;up.rotation.z=-Math.PI/2;
const kg=new T.ExtrudeGeometry((()=>{const a=K-.012,s=new T.Shape();s.moveTo(-.68,-a);s.lineTo(.68,-a);s.lineTo(.68,a);s.lineTo(-.68,a);return s})(),{depth:2*K-.024-.03,bevelThickness:.015,bevelSize:.015,bevelOffset:-.015,bevelSegments:2});
kg.translate(0,0,-K+.027);
{const v=kg.attributes.position;for(let i=0;i<v.count;i++){const k=(.096+.0235*v.getX(i))/.108;v.setY(i,v.getY(i)*k);v.setZ(i,v.getZ(i)*k)}kg.computeVertexNormals()} // it narrows toward the end that goes in first
const peg=timber(kg,2);peg.rotation.y=-Math.PI/2;
const sg=new T.SphereGeometry(1,128,72),sp=sg.attributes.position;for(let i=0;i<sp.count;i++)sp.setXYZ(i,sp.getX(i)*1.28,Math.min(sp.getY(i)*.42,.3),sp.getZ(i)*1.16);sg.computeVertexNormals();
const stone=new T.Mesh(sg,dress(new T.MeshStandardMaterial({dithering:true}),'stone','stoneM(vP)',U1));stone.position.y=-FOOT-.29;stone.castShadow=stone.receiveShadow=true;
G.add(lo,up,peg);S.add(stone);
const boards=new T.Mesh(new T.PlaneGeometry(15,15),dress(new T.MeshStandardMaterial({transparent:true,dithering:true}),'floor','floorM(vec2(vP.x,-vP.y))',U1));boards.rotation.x=-Math.PI/2;boards.position.y=-FOOT-.62;boards.receiveShadow=true;S.add(boards);

const key=new T.SpotLight(lamp,1,0,.36,.55,2),KEY=430*pow;key.position.copy(LP);key.castShadow=true;key.map=gobo;key.shadow.mapSize.set(2048,2048);key.shadow.radius=4;key.shadow.bias=-.0004;key.shadow.normalBias=.02;
const boom=new T.DirectionalLight('#fff',0);boom.position.set(3,4,-2);S.add(key,key.target,boom);
{const es=new T.Scene(),vm=new T.ShaderMaterial({side:T.BackSide,uniforms:UE,vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:ENV+'varying vec3 d;void main(){gl_FragColor=vec4(envC(normalize(d)),1.);}'});
  es.add(new T.Mesh(new T.SphereGeometry(10,48,32),vm));const pg=new T.PMREMGenerator(R);S.environment=pg.fromScene(es,0,.1,100).texture;pg.dispose()}

// ── Picture: the live 3D and the ray tracer meet here ─────────
const flat=new T.PlaneGeometry(2,2),eye=new T.OrthographicCamera(-1,1,1,-1,0,1),VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const rt=(type,o={})=>new T.WebGLRenderTarget(4,4,{type,format:T.RGBAFormat,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,...o});
const live=rt(T.HalfFloatType,{depthBuffer:true,samples:navigator.deviceMemory<=4?0:4});let acA=null,acB=null;
const mix=new T.ShaderMaterial({uniforms:{tA:{value:live.texture},tB:{value:null},k:{value:0},vig:{value:1}},vertexShader:VS,blending:T.NoBlending,depthTest:false,depthWrite:false,fragmentShader:`
varying vec2 vUv;uniform sampler2D tA,tB;uniform float k;
void main(){vec4 a=texture2D(tA,vUv);if(k>0.)a=mix(a,texture2D(tB,vUv),k);float al=clamp(a.a,0.,1.);
gl_FragColor=vec4(a.rgb/max(al,1e-4),1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5;
gl_FragColor=vec4(clamp(gl_FragColor.rgb+g/200.,0.,1.)*al,al);}`});
const quad=m=>{const s=new T.Scene();s.add(new T.Mesh(flat,m));return s},mixS=quad(mix);
let tr=null,trS=null;
const UT={uPrev:{value:null},uGobo:{value:gobo},uPI:{value:cam.projectionMatrixInverse},uCW:{value:cam.matrixWorld},uLM:{value:key.shadow.matrix},uLP:{value:key.position},uLD:{value:new T.Vector3()},uLC:{value:new T.Vector3()},uMR:{value:new T.Matrix3()},uMT:{value:new T.Vector3()},uFd:{value:14.3},uUp:{value:new T.Vector3()},uPg:{value:new T.Vector3()},uN:{value:0},uCosO:{value:Math.cos(.36)},uCosI:{value:Math.cos(.36*.45)},uEI:{value:1},uRes:{value:new T.Vector2()}};
const show=k=>{mix.uniforms.k.value=k;R.setRenderTarget(null);R.render(mixS,eye)};

// ── State ─────────────────────────────────────────────────────
// How the timber is held: Tq is the tumble, fl how far it has floated off its stone, zm the zoom.
const Tq=new T.Quaternion(),Q=new T.Quaternion(),qa=new T.Quaternion(),ID=new T.Quaternion(),PL=new T.Vector3(0,.72,0),YA=new T.Vector3(0,1,0),XA=new T.Vector3(1,0,0),ZA=new T.Vector3(0,0,1),av=new T.Vector3(),v3=new T.Vector3(),look=new T.Vector3(),zc=new T.Vector3();
let free=false,homing=false,fl=0,fv=0,rest=0,zm=1,zmT=1;
let want=0,cur=0,tap=null,yaw=0,vel=0,pitch=0,lit=1,litT=1,kick=0,kv=0,lean=0,held=null,busy=false,last=0,was=0,flashK=0,touched=false;
const cBase=new T.Color(lamp),cMoon=new T.Color('#7f9bee');
const toScreen=(x,y,z)=>{const v=new T.Vector3(x,y,z).applyMatrix4(G.matrixWorld).project(cam);return[(v.x+1)/2*cv.clientWidth,(1-v.y)/2*cv.clientHeight]};
const over=v=>was<v&&cur>=v;

const pose=()=>{
  // Hooked halves can't pull straight apart. They meet from the side, slide home, then the wedge locks them.
  const a=ease(cl(0,.5,cur)),b=ease(cl(.72,1,cur)),apart=.8*(1-a),clear=cl(.34,.8,apart);
  up.position.x=-apart;up.position.y=(.2+.5*clear*clear*(3-2*clear))*(1-ease(cl(.48,.72,cur)))+Math.max(0,kick)*.05*(cur<.5?1:0);peg.position.set(.6*(1-ease(cl(.58,.75,cur))),0,(1-b)*1.24+.06);
  Q.copy(Tq).multiply(qa.setFromAxisAngle(YA,.34+.18*ease(cur)+yaw));if(lean)Q.premultiply(qa.setFromAxisAngle(ZA,lean));
  G.quaternion.copy(Q);G.position.copy(PL).sub(v3.copy(PL).applyQuaternion(Q));G.position.y+=.85*fl;
  const D=15*(1+fl*(wide()?.3:.5))*zm,near=(1-zm)*1.25;look.set(zc.x*near-(wide()?0:.13*(1-a)),-.05+kick*.05+fl*.95+(zc.y+.05)*near,0);
  cam.position.set(look.x,look.y+(2.15+pitch*7)/15*D+kick*-.03,D);cam.lookAt(look);
  key.position.set(LP.x-.9+1.8*cur,LP.y,LP.z);  // the sun moves on as you scroll
  key.color.copy(cMoon).lerp(cBase,lit);key.intensity=KEY*(.085+.915*lit);S.environmentIntensity=.16+.84*lit;
  boom.intensity=flashK*2.2*(1.6-lit*.6);
  U1.uLit.value=lit;U1.uShut.value=1-cl(0,.12,apart+up.position.y);
};
const events=()=>{
  if(over(.42))sound.tok(.72); // the cheeks meet
  if(over(.7)){air.puff([toScreen(0,1.3,.5),toScreen(0,-1.3,.5),toScreen(0,0,.5)],38);kv=1;sound.thunk();buzz(18);}
  if(over(.82))sound.tok(.9);if(over(.92))sound.tok(1);if(over(.985)){air.puff([toScreen(0,0,.7)],14);sound.tok(1.12);kv=.45;buzz(9)}
  was=cur;
};
const draw=()=>{pose();if(cur!==was)events();S.updateMatrixWorld();R.setRenderTarget(live);R.setClearColor(0,0);R.clear();R.render(S,cam);show(0)};

// Limit the multisampled surface on large displays. A slow device moves at a
// cheaper resolution, never below 1.5, and always comes to rest at full sharpness.
const compact=navigator.deviceMemory<=4;
const budget=()=>quality(cv.clientWidth,cv.clientHeight,devicePixelRatio,compact);
const sharp=()=>budget().still, full=()=>budget().motion, least=()=>Math.min(1.5,full());
let dpr=full(),slow=0;
const sizeTo=q=>{const w=cv.clientWidth,h=cv.clientHeight;R.setPixelRatio(q);R.setSize(w,h,false);live.setSize(cv.width,cv.height)};
const tick=now=>{
  const dt=last?Math.min(50,now-last):16.7,k=dt/16.7;
  if(last){slow=now-last>27?slow+1:Math.max(0,slow-1);if(slow>6&&dpr>least()){dpr=Math.max(least(),dpr-.25);slow=0;sizeTo(dpr)}}last=now;
  const to=tap??want;cur+=(to-cur)*(1-Math.pow(1-(tap===null?.14:.085),k));if(held===null){yaw+=vel*k;vel*=Math.pow(.95,k);if(Math.abs(vel)<.0004)vel=0}
  zm+=(zmT-zm)*(1-Math.pow(.84,k));if(Math.abs(zmT-zm)<.0008)zm=zmT;

  if(free){fl+=(1-fl)*(1-Math.pow(.92,k));if(held===null){const a=av.length();if(a>1e-5)Tq.premultiply(qa.setFromAxisAngle(v3.copy(av).divideScalar(a),a*k)).normalize();av.multiplyScalar(Math.pow(.972,k));rest+=dt;if(rest>900&&(a<.008||rest>4200))goHome()}}
  else if(homing){if(fv===0){const g=Math.abs(Tq.w)<1?2*Math.acos(Math.min(1,Math.abs(Tq.w))):0;Tq.slerp(ID,Math.min(1,(1-Math.pow(.93,k))+.012*k/Math.max(g,.012)));fl+=(Math.min(1,.16+g*.9)-fl)*(1-Math.pow(.92,k));if(g<.03&&fl<.24){Tq.identity();fv=.0008}}
    else{fv+=.0052*k;fl-=fv*k;if(fl<=0){fl=fv=0;homing=false;kv=1.1;sound.thunk();sound.clack(.62);buzz(22);air.puff([toScreen(0,-FOOT+.05,.3)],46);air.wind(60)}}}
  lit+=Math.sign(litT-lit)*Math.min(Math.abs(litT-lit),.045*k);
  kv+=(-kick*.34-kv*.2)*k;kick+=kv*k*.5;if(Math.abs(kick)+Math.abs(kv)<.004)kick=kv=0;
  lean*=Math.pow(.94,k);if(Math.abs(lean)>.0005)lean=Math.abs(lean)*Math.sign(Math.sin(now*.014))*1;else lean=0;
  flashK*=Math.pow(.88,k);if(flashK<.01)flashK=0;
  if(Math.abs(to-cur)<.0005)cur=to;
  const go=cur!==to||vel!==0||lit!==litT||kick!==0||lean!==0||flashK>0||free||homing||zm!==zmT;
  draw();air.wind(vel*900);if(still)air.once();
  if(go||held!==null)requestAnimationFrame(tick);else{busy=false;last=0;slow=0;const q=sharp();if(onScreen&&R.getPixelRatio()!==q){sizeTo(q);draw()}dpr=Math.min(full(),dpr+.125);settle()}
};
const goHome=()=>{free=false;homing=true;fv=0;if(Tq.w<0)Tq.set(-Tq.x,-Tq.y,-Tq.z,-Tq.w);const n=Math.hypot(Tq.y,Tq.w);if(n>1e-4){const y=Tq.y/n,w=Tq.w/n;yaw+=2*Math.atan2(y,w);Tq.multiply(qa.set(0,-y,0,w)).normalize()}};
const go=()=>{stopTrace();if(!busy){busy=true;if(R.getPixelRatio()!==dpr)sizeTo(dpr);requestAnimationFrame(tick)}};

// ── Ray tracing. When nothing moves, follow real light paths and let the picture settle. ──
const SPP=360;let generation=0,tid=0,tn=0,tOn=false,tLast=0,tSlow=0,tCount=0,onScreen=true;
const ray=root;
const stopTrace=()=>{generation++;clearTimeout(tid);tOn=false;ray.classList.remove('tracing')};
const settle=()=>{clearTimeout(tid);if(traceOK&&onScreen&&!homing&&!free)tid=setTimeout(startTrace,420)};
// Never compile the costly path tracer synchronously on the interaction thread.
// Keep the regular shaded scene when background compilation is unavailable.
traceOK = traceOK && R.extensions.has('KHR_parallel_shader_compile') && !still;
let compilation;
const startTrace=async()=>{
  const ticket=++generation;
  if(busy||!traceOK||!onScreen||document.hidden)return;
  if(!tr){
    R.debug.onShaderError=(gl,p,v,f)=>{traceOK=false;console.warn('ray tracer off:',gl.getShaderInfoLog(f)||gl.getProgramInfoLog(p))};
    tr=new T.ShaderMaterial({uniforms:{...U1,...UE,...UT},vertexShader:VS,fragmentShader:TRACE(...W.map(w=>woodSrc(w,T.Color))),blending:T.NoBlending,depthTest:false,depthWrite:false,toneMapped:false});trS=quad(tr);
    acA=rt(FLOAT);acB=rt(FLOAT);R.setRenderTarget(acA);
    try { compilation=R.compileAsync(trS,eye).catch(()=>{traceOK=false}); }
    catch { traceOK=false; }
    finally { R.setRenderTarget(null); }
  }
  await compilation;
  if(ticket!==generation||busy||!traceOK||!onScreen||document.hidden)return;
  const {width:w,height:h,strips:initial}=traceSize(cv);
  // Keep what this device already taught us. Only a bigger picture raises it.
  strips=Math.max(strips,initial);
  if(acA.width!==w||acA.height!==h){acA.setSize(w,h);acB.setSize(w,h)}
  UT.uRes.value.set(w,h);UT.uMR.value.setFromMatrix4(G.matrixWorld);UT.uMT.value.setFromMatrixPosition(G.matrixWorld);UT.uFd.value=cam.position.distanceTo(look)-.7*zm;UT.uUp.value.copy(up.position);UT.uPg.value.copy(peg.position);UT.uLD.value.copy(key.position).negate().normalize();UT.uEI.value=S.environmentIntensity;
  UT.uLC.value.set(key.color.r,key.color.g,key.color.b).multiplyScalar(key.intensity);
  traceStart=performance.now();tn=0;strip=0;tOn=true;tLast=0;tSlow=tCount=0;requestAnimationFrame(now=>trace(now,ticket));
};
// Slower phones trace the picture a strip at a time, so it stays sharp and just takes longer to arrive.
let strips=2,strip=0,traceStart=0;
const trace=(now,ticket)=>{
  if(!tOn||ticket!==generation)return;
  // A single hiccup says nothing about the device, so cap it and judge by the
  // average. Slow going means thinner strips. Only a hopeless average gives up.
  if(tLast&&(tn>0||strip>1)){
    tCount++;tSlow+=Math.min(120,now-tLast);
    // Re-evaluate at a sample boundary, never change strip size mid-image.
    if(tCount>=8&&!strip){
      const ms=tSlow/tCount;tCount=tSlow=0;
      if(ms>38&&strips<16)strips*=2;
      else if(ms>95){traceOK=false;stopTrace();show(0);return}
    }
  }
  tLast=now;
  const w=acB.width,h=acB.height,y0=Math.floor(h*strip/strips),y1=Math.floor(h*(strip+1)/strips);
  UT.uN.value=tn;UT.uPrev.value=acA.texture;acB.scissorTest=strips>1;acB.scissor.set(0,y0,w,y1-y0);R.setRenderTarget(acB);R.render(trS,eye);
  if(!traceOK){stopTrace();show(0);return}
  const spp=strips>2?200:SPP;
  if(++strip>=strips){strip=0;[acA,acB]=[acB,acA];tn++;mix.uniforms.tB.value=acA.texture;const k=cl(8,90,tn);show(k*k*(3-2*k));
    if(tn===6)ray.classList.add('tracing');ray.style.setProperty('--p',Math.round(tn/spp*100)+'%')}
  // Avoid minutes of continuous work on a throttled GPU.
  if(tn<spp && now-traceStart<24000)requestAnimationFrame(now=>trace(now,ticket));else{tOn=false;ray.classList.remove('tracing')}
};

// ── Size and scroll ───────────────────────────────────────────
let tapScroll=0;
const read=()=>{const y=-pin.getBoundingClientRect().top;want=still?1:cl(0,Math.max(1,pin.offsetHeight-stage.offsetHeight),y);if(!still&&Math.abs(y-tapScroll)>8){tapScroll=y;tap=null;zmT=1}if((tap??want)!==cur)go()};
const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;stopTrace();dpr=Math.min(dpr,full());sizeTo(busy?dpr:sharp());cam.aspect=w/h;if(wide())cam.setViewOffset(w,h,-w*.12,0,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix();
  pose();S.updateMatrixWorld();cam.updateMatrixWorld();const v=new T.Vector3(0,-FOOT-.62,1.05).project(cam);air.size(stage.clientWidth,stage.clientHeight,(1-v.y)/2*h);if(still){cur=want=1;was=1}read();draw();if(!busy)settle();if(still)air.once()};

// ── Air ───────────────────────────────────────────────────────
const pull=$('pull');
const air=makeAir({back:$('b'),front:$('d'),still,sound,look:()=>({lit,shaft,rim:lit>.5?(night?'#93a5d2':'#d9a566'):'#4d63a0',oil:'#b5712f'}),
  onTick:(x,y,fl)=>{pull.style.transform=`translate(${(x-28).toFixed(1)}px,${(y-22).toFixed(1)}px)`;beam.style.filter=fl>.05?`brightness(${(1+fl*1.6).toFixed(2)})`:''}});
air.onFlash=c=>{boom.color.set(c);boom.position.x=rnd(-5,5);flashK=1;go()};

// ── Fireworks ───────────────────────────────────────────────────
const show10=()=>{for(let i=0;i<9;i++)setTimeout(()=>air.rocket(i>6),i*330)};


// ── Touch ─────────────────────────────────────────────────────
const sb=$('s');let quiet=false;
const wakeSound=()=>{if(sound.wake())sb.hidden=false;if(!touched){touched=true;root.classList.add('touched')}};
sb.addEventListener('click',()=>{quiet=!quiet;sound.mute(quiet);sb.classList.toggle('off',quiet);sb.setAttribute('aria-pressed',quiet);if(!quiet)setTimeout(()=>sound.tok(1),60)});
const lights=()=>{litT=litT?0:1;sound.click();buzz(10);air.flies(!litT);root.classList.toggle('dark',!litT);pull.setAttribute('aria-pressed',!litT);chimes=0;go()};
{let y0=0,x0=0,moved=0;
pull.addEventListener('pointerdown',e=>{if(e.button)return;pull.setPointerCapture(e.pointerId);const p=air.cord.pts.at(-1);x0=e.clientX-p.x;y0=e.clientY-p.y;air.cord.hx=p.x;air.cord.hy=p.y;air.cord.held=true;moved=0});
pull.addEventListener('pointermove',e=>{if(!air.cord.held)return;const c=air.cord,x=e.clientX-x0,y=e.clientY-y0,d=Math.hypot(x-c.x,y+10),m=Math.min(1,(c.len+66)/d);c.hx=c.x+(x-c.x)*m;c.hy=-10+(y+10)*m;moved=Math.max(moved,c.hy-c.len)});
const off=e=>{if(!air.cord.held)return;air.cord.held=false;air.cord.kick=1;if(e.type==='pointerup'){wakeSound();if(moved>16){lights();pull.dataset.done=1;setTimeout(()=>{delete pull.dataset.done},350)}}};
pull.addEventListener('pointerup',off);pull.addEventListener('pointercancel',off);
pull.addEventListener('click',()=>{if(pull.dataset.done){delete pull.dataset.done;return}wakeSound();const c=air.cord;c.held=true;c.hx=c.x;c.hy=c.len+30;setTimeout(()=>{c.held=false;c.kick=1;lights()},still?0:130)})}

const flip=()=>{tapScroll=-pin.getBoundingClientRect().top;tap=(tap??cur)>.5?0:1;if(!tap)sound.scrape();go()};
const rc=new T.Raycaster(),ndc=new T.Vector2();
const what=(x,y)=>{const r=cv.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);rc.setFromCamera(ndc,cam);const h=rc.intersectObjects([lo,up,peg,stone],false)[0];if(!h)return null;
  if(h.object===up){const p=up.worldToLocal(h.point.clone()),k=(p.x-K)/(J-K);if(k>-.05&&k<.6&&Math.abs(p.y-K+(K-F)*k)<.03&&.5-p.z/.8>.55)return'paw'}
  return h.object===stone?'stone':'wood'};
let knocks=0,knockT=0,chimes=0;
const poke=(x,y)=>{
  wakeSound();if(zmT<.97&&what(x,y)!=='paw'&&what(x,y)!=='wood'){zmT=1;go();return}const o=what(x,y),r=cv.getBoundingClientRect(),px=x-r.left,py=y-r.top;
  if(o==='paw'){if(air.dog())sound.tag();return}
  if(o==='stone'){const t=performance.now();knocks=t-knockT<1600?knocks+1:1;knockT=t;sound.clack(1+knocks*.07);kv=.25;air.puff([[px,py]],5);go();return}
  if(litT===0&&o!=='wood'){sound.note(sound.penta[Math.min(9,Math.max(0,Math.floor((1-py/r.height)*10)))]);air.call(px,py);if(++chimes===7){air.gather();setTimeout(()=>{[261.63,329.63,392,523.25,659.25].forEach((f,i)=>sound.note(f,.12,i*.12))},700);chimes=0}return}
  flip()};

// One finger on the timber turns it any way you like; push it up or down and it lifts off its stone. Two fingers zoom.
// Anywhere else, sideways spins it and up or down scrolls the page as normal.
let sx=0,sy=0,lx=0,ly=0,lt=0,moved=false,grab=false,upd=0,pin2=0;const fingers=new Map();
const spread=()=>{const[a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
cv.addEventListener('touchstart',e=>{const t=e.touches[0];if(e.touches.length>1||what(t.clientX,t.clientY)==='wood'||what(t.clientX,t.clientY)==='paw')e.preventDefault()},{passive:false});
cv.addEventListener('pointerdown',e=>{if(e.button)return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});cv.setPointerCapture(e.pointerId);
  if(fingers.size===2){pin2=spread()*zmT;moved=true;const[a,b]=[...fingers.values()];what((a.x+b.x)/2,(a.y+b.y)/2);const h=rc.intersectObjects([lo,up,peg,stone],false)[0];if(h&&zmT>.97)zc.set(h.point.x,h.point.y,0);return}
  if(fingers.size>2)return;held=e.pointerId;sx=lx=e.clientX;sy=ly=e.clientY;lt=e.timeStamp;moved=false;upd=0;vel=0;av.set(0,0,0);const o=what(e.clientX,e.clientY);grab=o==='wood'||o==='paw';});
cv.addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f)return;f.x=e.clientX;f.y=e.clientY;
  if(fingers.size===2){zmT=Math.min(1.25,Math.max(.26,pin2>0?pin2/Math.max(1,spread()):1));touched=true;root.classList.add('touched');go();return}
  if(e.pointerId!==held)return;
  const dx=e.clientX-lx,dy=e.clientY-ly,dt=Math.max(1,e.timeStamp-lt);if(Math.hypot(e.clientX-sx,e.clientY-sy)>7)moved=true;if(!moved)return;const g=.0105*Math.max(.35,zm);
  if(grab){upd+=dy;if(!free&&!homing&&Math.abs(upd)>20&&Math.abs(e.clientY-sy)>20){free=true;rest=0;sound.lift();air.puff([toScreen(0,-FOOT+.05,.3)],14)}if(homing){free=true;homing=false;fv=0}}
  if(free&&grab){rest=0;Tq.premultiply(qa.setFromAxisAngle(XA,dy*g)).premultiply(qa.setFromAxisAngle(YA,dx*g)).normalize();av.multiplyScalar(.5).add(v3.set(dy*g,dx*g,0).multiplyScalar(16/dt*.5))}
  else{yaw+=dx*g;vel=vel*.5+dx*g*(16/dt)*.5;if(e.pointerType==='mouse'&&!grab)pitch=Math.min(.75,Math.max(-.22,pitch+dy*.003))}
  lx=e.clientX;ly=e.clientY;lt=e.timeStamp;touched=true;root.classList.add('touched');go()});
const drop=e=>{if(!fingers.delete(e.pointerId))return;if(fingers.size===1){const[[id,f]]=[...fingers];held=id;lx=f.x;ly=f.y;lt=e.timeStamp;if(zmT>.93)zmT=1;return}
  if(e.pointerId!==held)return;held=null;
  if(e.type==='pointerup'&&!moved){poke(e.clientX,e.clientY);return}if(still||e.timeStamp-lt>90){vel=0;av.set(0,0,0)}rest=0;if(av.length()>.5)av.setLength(.5);if(still&&free){goHome()}
  if(Math.abs(vel)>.34||av.length()>.36){if(Math.abs(vel)>.34)vel=Math.sign(vel)*Math.min(.9,Math.abs(vel)*1.5);wakeSound();sound.whoosh(.4);air.swirl();if(!free)lean=.05}go()};
cv.addEventListener('pointerup',drop);cv.addEventListener('pointercancel',drop);
cv.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();if(zmT>.97){what(e.clientX,e.clientY);const h=rc.intersectObjects([lo,up,peg,stone],false)[0];if(h)zc.set(h.point.x,h.point.y,0)}zmT=Math.min(1.25,Math.max(.26,zmT*Math.exp(e.deltaY*.01)));go()},{passive:false});
document.addEventListener('touchend',()=>{if(touched&&!quiet)sound.wake()},{passive:true});

// ── Keys ──────────────────────────────────────────────────────
cv.addEventListener('keydown',e=>{const v={ArrowLeft:-.06,ArrowRight:.06}[e.key];if(v)vel=v;else if(e.key==='Enter'){wakeSound();flip()}else return;e.preventDefault();go()});

// ── New Year ──────────────────────────────────────────────────
const thisYear=()=>new Date().getFullYear();let y0=thisYear();const nye=()=>{const d=new Date();return(d.getMonth()===11&&d.getDate()===31&&d.getHours()>=18)||(d.getMonth()===0&&d.getDate()===1&&d.getHours()<3)};
setInterval(()=>{if(thisYear()!==y0){y0=thisYear();if(still||!onScreen||document.hidden)return;for(let i=0;i<26;i++)setTimeout(()=>air.rocket(i%3===0),i*rnd(260,420))}else if(nye()&&onScreen&&!document.hidden&&!still&&Math.random()<.08)air.rocket(false)},1000);

document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTrace();else if(!busy)settle()});

// ── Go ────────────────────────────────────────────────────────
cv.addEventListener('webglcontextlost',()=>{stopTrace();root.classList.add('flat')});cv.addEventListener('webglcontextrestored',()=>{root.classList.remove('flat');size()});
// build the shaders in the background, so the page never freezes while it loads
S.updateMatrixWorld();R.setRenderTarget(live);await R.compileAsync(S,cam).catch(()=>{});R.setRenderTarget(null);
size();new ResizeObserver(()=>{if(stage.clientWidth!==air.w||stage.clientHeight!==air.h)size()}).observe(stage);addEventListener('scroll',read,{passive:true});
new IntersectionObserver(e=>{onScreen=e.at(-1).isIntersecting;air.show(onScreen);if(!onScreen)stopTrace();else if(!busy){if(R.getPixelRatio()!==sharp())size();else settle()}}).observe(stage);
air.run();cv.classList.add('on');root.classList.add('on3d');
// a small sway and back, so people know it moves
if(!still)[[900,-.0085],[1750,.0085]].forEach(([t,v])=>setTimeout(()=>{if(held===null&&!touched&&want===0){vel=v;go()}},t));
self.shed={dog:()=>air.dog(),lights,fireworks:show10,spin:v=>{vel=v||.3;go()},open:()=>{tap=0;go()},shut:()=>{tap=1;go()}};
