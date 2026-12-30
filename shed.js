import * as T from './three.min.js';
import {LIB,ENV,TRACE,dress,woodSrc} from './glsl.js';
import * as sound from './sound.js';
import {makeAir} from './air.js';

const $=i=>document.getElementById(i),root=document.documentElement,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const cv=$('c'),pin=document.querySelector('.pin'),stage=document.querySelector('.stage'),beam=document.querySelector('.beam'),wide=()=>stage.clientWidth>=800;
const cl=(a,b,t)=>Math.min(1,Math.max(0,(t-a)/(b-a))),ease=t=>t<.5?4*t**3:1-((-2*t+2)**3)/2,rnd=(a,b)=>a+Math.random()*(b-a);
await Promise.race([document.fonts.load('40px YS'),new Promise(f=>setTimeout(f,1500))]);
const buzz=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch{}};

// ── The light follows the visitor's clock ─────────────────────
const hr=new Date().getHours(),night=hr<6||hr>=20;
const [shaft,lamp,pow,win]=night?['#8ea8e0','#ffc27c',1,'#7f9ce0']:hr<9?['#ffd2a6','#ffd9b4',1,'#ffc58a']:hr<16?['#fff0d8','#ffe3bf',1.08,'#fff1dc']:['#ff9f58','#ffc48c',1.02,'#ff9a4d'];
beam.style.setProperty('--l',shaft);sound.setNight(night);

// ── Room ──────────────────────────────────────────────────────
const R=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:true,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.18;
let traceOK=R.extensions.has('EXT_color_buffer_float')||R.extensions.has('EXT_color_buffer_half_float');
const FLOAT=R.extensions.has('EXT_color_buffer_float')&&R.extensions.has('OES_texture_float_linear')?T.FloatType:T.HalfFloatType;
const S=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.1,100),G=new T.Group();S.add(G);
const J=1.4,K=.12,U=.11,FOOT=2.15,B=.022;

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
const W=[
  {a:'#ecc898',b:'#a5682f',s:TIMBER[0],k:TIMBER[1],f:8,age:0,dir:1},
  {a:'#8d6850',b:'#2a190f',s:TIMBER[2],k:TIMBER[3],f:9,age:1,dir:-1},
  {a:'#ad5a32',b:'#4a1e0e',s:5.7,k:[[9,0,.1],[9,0,.1]],f:12,age:0,dir:0}];

// Signed on the inside, where joiners sign things.
const markTex=(()=>{const k=document.createElement('canvas');k.width=1800;k.height=480;const x=k.getContext('2d');
  x.fillStyle='#fff3dc';x.save();x.globalAlpha=.95;x.textAlign='center';x.font='190px YS,Georgia,serif';x.translate(450,240);x.rotate(-.05);x.fillText('J.M.',-150,-10);x.font='140px YS,Georgia,serif';x.fillText(new Date().getFullYear(),-150,150);
  const o=(a,b,w,h,t)=>{x.beginPath();x.ellipse(a+265,b-150,w,h,t,0,7);x.fill()};o(0,245,72,58,0);o(-92,152,27,38,-.45);o(-34,106,28,42,-.12);o(34,106,28,42,.12);o(92,152,27,38,.45);x.restore();
  x.save();x.translate(1350,240);x.rotate(.04);x.textAlign='center';x.font='330px YS,Georgia,serif';x.fillText('boo.',0,95);x.restore();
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
// Four faces of the post laid side by side, for burning drawings into. Kept in this browser only.
const TOP=3.6,CW=768,CH2=1104,ink=document.createElement('canvas');ink.width=CW;ink.height=CH2;const ix=ink.getContext('2d');ix.fillStyle='#000';ix.fillRect(0,0,CW,CH2);
const inkT=new T.CanvasTexture(ink);inkT.generateMipmaps=false;inkT.minFilter=T.LinearFilter;inkT.colorSpace=T.NoColorSpace;let inked=false;
try{const v=localStorage.getItem('shed-ink');if(v){const m=new Image();m.onload=()=>{ix.drawImage(m,0,0);inkT.needsUpdate=true;inked=true;go()};m.src=v}}catch{}
const U1={uNz:{value:NZ},uCarve:{value:inkT},uTip:{value:new T.Vector4(0,0,0,0)},uSand:{value:0},uFrom:{value:0},uTo:{value:0},uFront:{value:9},uHeat:{value:0},uLit:{value:1},uMark:{value:markTex}};
const col=(h,k)=>{const c=new T.Color(h).multiplyScalar(k);return{value:new T.Vector3(c.r,c.g,c.b)}};
const LP=new T.Vector3(-5.5,5.5,7);
const UE={uSky:col('#ffe2bd',.14),uGnd:col('#2a190d',.12),uWin:col(win,3.4),uRim:col('#c9b8a4',.8),uWinDir:{value:LP.clone().normalize()}};

const half=(len,i)=>{
  const s=new T.Shape();[[-len,-.5],[J-U,-.5],[J,-.25],[K,-.12],[-K,-.12],[-K,.12],[-J,.25],[-J+U,.5],[-len,.5]].forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));
  const g=new T.ExtrudeGeometry(s,{depth:1-2*B,bevelThickness:B,bevelSize:B,bevelOffset:-B,bevelSegments:3});g.translate(0,0,-.5+B);return timber(g,i)};
const timber=(g,i)=>{const m=new T.Mesh(g,dress(new T.MeshPhysicalMaterial({clearcoat:.01,dithering:true}),'wood'+i+TIMBER[0],`look(vP,${woodSrc(W[i],T.Color)})`,U1));m.castShadow=m.receiveShadow=true;return m};
const lo=half(FOOT,0),up=half(TOP,1);lo.rotation.z=Math.PI/2;up.rotation.z=-Math.PI/2;
const kg=new T.ExtrudeGeometry((()=>{const a=K-.012,s=new T.Shape();s.moveTo(-.68,-a);s.lineTo(.68,-a);s.lineTo(.68,a);s.lineTo(-.68,a);return s})(),{depth:2*K-.024-.03,bevelThickness:.015,bevelSize:.015,bevelOffset:-.015,bevelSegments:2});
kg.translate(0,0,-K+.027);const peg=timber(kg,2);peg.rotation.y=-Math.PI/2;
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
const live=rt(T.HalfFloatType,{depthBuffer:true,samples:4});let acA=null,acB=null;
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
const UT={uPrev:{value:null},uGobo:{value:gobo},uPI:{value:cam.projectionMatrixInverse},uCW:{value:cam.matrixWorld},uLM:{value:key.shadow.matrix},uLP:{value:key.position},uLD:{value:new T.Vector3()},uLC:{value:new T.Vector3()},uMR:{value:new T.Matrix3()},uMT:{value:new T.Vector3()},uFd:{value:14.3},uLift:{value:0},uPz:{value:0},uN:{value:0},uCosO:{value:Math.cos(.36)},uCosI:{value:Math.cos(.36*.45)},uEI:{value:1},uRes:{value:new T.Vector2()}};
const show=k=>{mix.uniforms.k.value=k;R.setRenderTarget(null);R.render(mixS,eye)};

// ── State ─────────────────────────────────────────────────────
// How the timber is held: Tq is the tumble, fl how far it has floated off its stone, zm the zoom.
const Tq=new T.Quaternion(),Q=new T.Quaternion(),qa=new T.Quaternion(),ID=new T.Quaternion(),PL=new T.Vector3(0,.72,0),YA=new T.Vector3(0,1,0),XA=new T.Vector3(1,0,0),ZA=new T.Vector3(0,0,1),av=new T.Vector3(),v3=new T.Vector3(),look=new T.Vector3(),zc=new T.Vector3();
let free=false,homing=false,fl=0,fv=0,rest=0,zm=1,zmT=1,tool=false,burn=null,hot=0;
let want=0,cur=0,tap=null,yaw=0,vel=0,pitch=0,lit=1,litT=1,front=9,fin=0,prev=0,heat=0,kick=0,kv=0,lean=0,held=null,busy=false,last=0,was=0,flashK=0,touched=false;
const cBase=new T.Color(lamp),cMoon=new T.Color('#7f9bee');
const toScreen=(x,y,z)=>{const v=new T.Vector3(x,y,z).applyMatrix4(G.matrixWorld).project(cam);return[(v.x+1)/2*cv.clientWidth,(1-v.y)/2*cv.clientHeight]};
const over=v=>was<v&&cur>=v;

const pose=()=>{
  const a=ease(cl(0,.72,cur)),b=ease(cl(.62,1,cur));
  up.position.y=(1-a)*2.1+Math.max(0,kick)*.05;peg.position.z=(1-b)*2.3+.06;
  Q.copy(Tq).multiply(qa.setFromAxisAngle(YA,.98-.46*ease(cur)+yaw));if(lean)Q.premultiply(qa.setFromAxisAngle(ZA,lean));
  G.quaternion.copy(Q);G.position.copy(PL).sub(v3.copy(PL).applyQuaternion(Q));G.position.y+=.85*fl;
  const D=15*(1+fl*(wide()?.3:.5))*zm,near=(1-zm)*1.25;look.set(zc.x*near,-.05+kick*.05+fl*.95+(zc.y+.05)*near,0);
  cam.position.set(look.x,look.y+(2.15+pitch*7)/15*D+kick*-.03,D);cam.lookAt(look);
  key.position.set(LP.x-.9+1.8*cur,LP.y,LP.z);  // the sun moves on as you scroll
  key.color.copy(cMoon).lerp(cBase,lit);key.intensity=KEY*(.085+.915*lit);S.environmentIntensity=.16+.84*lit;
  boom.intensity=flashK*2.2*(1.6-lit*.6);
  U1.uLit.value=lit;U1.uFront.value=front;U1.uHeat.value=heat;U1.uFrom.value=prev;U1.uTo.value=fin;
};
const events=()=>{
  if(over(.7)){air.puff([toScreen(0,1.3,.5),toScreen(0,-1.3,.5),toScreen(0,0,.5)],fin===2?20:38);kv=1;sound.thunk(fin);buzz(18);if(fin===2)for(let i=0;i<16;i++)air.ember(...toScreen(rnd(-.5,.5),rnd(-1.3,1.3),.5));if(fin===4)for(let i=0;i<22;i++)air.flake(...toScreen(rnd(-.6,.6),rnd(-1.4,1.4),.5))}
  if(over(.82))sound.tok(.9,fin);if(over(.92))sound.tok(1,fin);if(over(.985)){air.puff([toScreen(0,0,.7)],14);sound.tok(1.12,fin);kv=.45;buzz(9)}
  was=cur;
};
const draw=()=>{pose();if(cur!==was)events();S.updateMatrixWorld();R.setRenderTarget(live);R.setClearColor(0,0);R.clear();R.render(S,cam);show(0);seen()};

const full=()=>Math.min(devicePixelRatio,2);let dpr=full(),slow=0;
const sizeTo=q=>{const w=cv.clientWidth,h=cv.clientHeight;R.setPixelRatio(q);R.setSize(w,h,false);live.setSize(Math.round(w*q),Math.round(h*q))};
const tick=now=>{
  const dt=last?Math.min(50,now-last):16.7,k=dt/16.7;
  if(last&&now-last<200){slow=now-last>27?slow+1:Math.max(0,slow-1);if(slow>8&&dpr>1.5){dpr=Math.max(1.5,dpr-.25);slow=0;sizeTo(dpr)}}last=now;
  const to=tap??want;cur+=(to-cur)*(1-Math.pow(1-(tap===null?.14:.085),k));if(held===null){yaw+=vel*k;vel*=Math.pow(.95,k);if(Math.abs(vel)<.0004)vel=0}
  zm+=(zmT-zm)*(1-Math.pow(.84,k));if(Math.abs(zmT-zm)<.0008)zm=zmT;
  hot=burn?1:Math.max(0,hot-.022*k);U1.uTip.value.w=hot;
  if(free){fl+=(1-fl)*(1-Math.pow(.92,k));if(held===null){const a=av.length();if(a>1e-5)Tq.premultiply(qa.setFromAxisAngle(v3.copy(av).divideScalar(a),a*k)).normalize();av.multiplyScalar(Math.pow(.972,k));rest+=dt;if(rest>900&&(a<.008||rest>4200))goHome()}}
  else if(homing){if(fv===0){const g=Math.abs(Tq.w)<1?2*Math.acos(Math.min(1,Math.abs(Tq.w))):0;Tq.slerp(ID,Math.min(1,(1-Math.pow(.93,k))+.012*k/Math.max(g,.012)));fl+=(Math.min(1,.16+g*.9)-fl)*(1-Math.pow(.92,k));if(g<.03&&fl<.24){Tq.identity();fv=.0008}}
    else{fv+=.0052*k;fl-=fv*k;if(fl<=0){fl=fv=0;homing=false;kv=1.1;sound.thunk(fin);sound.clack(.62);buzz(22);air.puff([toScreen(0,-FOOT+.05,.3)],46);air.wind(60)}}}
  lit+=Math.sign(litT-lit)*Math.min(Math.abs(litT-lit),.045*k);
  if(front<8.5){front+=(fin===2?.034:.05)*k;const y=front,at=()=>{const s=rnd(-.5,.5);return Math.random()<.5?toScreen(s,y>0?y+up.position.y:y,.52):toScreen(-.52,y>0?y+up.position.y:y,s)};
    if(y<3.4&&!still){if(fin===2){for(let i=0;i<3;i++)air.ember(...at());if(Math.random()<.35)air.smoke(...at())}else if(fin===4){for(let i=0;i<2;i++)air.flake(...at())}else if(fin===1&&Math.random()<.3)air.drop(...at());else if(fin===0&&Math.random()<.8)air.puff([at()],1)}
    if(front>4.6){front=9;prev=fin;if(U1.uSand.value){U1.uSand.value=0;wipe()}}}
  if(heat>0){heat=Math.max(0,heat-.0032*k);if(fin===2&&heat>.15&&Math.random()<.16*k)air.ember(...toScreen(rnd(-.5,.5),rnd(-1.9,2.4),.52))}
  kv+=(-kick*.34-kv*.2)*k;kick+=kv*k*.5;if(Math.abs(kick)+Math.abs(kv)<.004)kick=kv=0;
  lean*=Math.pow(.94,k);if(Math.abs(lean)>.0005)lean=Math.abs(lean)*Math.sign(Math.sin(now*.014))*1;else lean=0;
  flashK*=Math.pow(.88,k);if(flashK<.01)flashK=0;
  if(Math.abs(to-cur)<.0005)cur=to;
  const go=cur!==to||vel!==0||lit!==litT||front<8.5||heat>0||kick!==0||lean!==0||flashK>0||free||homing||zm!==zmT||burn||hot>0;
  draw();air.wind(vel*900);if(still)air.once();
  if(go||held!==null)requestAnimationFrame(tick);else{busy=false;last=0;if(dpr<full()){sizeTo(full());draw()}settle()}
};
const goHome=()=>{free=false;homing=true;fv=0;if(Tq.w<0)Tq.set(-Tq.x,-Tq.y,-Tq.z,-Tq.w);const n=Math.hypot(Tq.y,Tq.w);if(n>1e-4){const y=Tq.y/n,w=Tq.w/n;yaw+=2*Math.atan2(y,w);Tq.multiply(qa.set(0,-y,0,w)).normalize()}};
const go=()=>{stopTrace();if(!busy){busy=true;if(R.getPixelRatio()!==dpr)sizeTo(dpr);requestAnimationFrame(tick)}};

// ── Ray tracing. When nothing moves, follow real light paths and let the picture settle. ──
const SPP=360;let tid=0,tn=0,tOn=false,tLast=0,tSlow=0,tCount=0,onScreen=true;
const ray=root;
const stopTrace=()=>{clearTimeout(tid);tOn=false;ray.classList.remove('tracing')};
const settle=()=>{clearTimeout(tid);if(traceOK&&onScreen&&!homing&&!free)tid=setTimeout(startTrace,420)};
const startTrace=async()=>{
  if(busy||!traceOK||!onScreen||document.hidden)return;
  if(!tr){
    R.debug.onShaderError=(gl,p,v,f)=>{traceOK=false;console.warn('ray tracer off:',gl.getShaderInfoLog(f)||gl.getProgramInfoLog(p))};
    tr=new T.ShaderMaterial({uniforms:{...U1,...UE,...UT},vertexShader:VS,fragmentShader:TRACE(...W.map(w=>woodSrc(w,T.Color))),blending:T.NoBlending,depthTest:false,depthWrite:false,toneMapped:false});trS=quad(tr);
    acA=rt(FLOAT);acB=rt(FLOAT);R.setRenderTarget(acA);try{await R.compileAsync(trS,eye)}catch{traceOK=false}R.setRenderTarget(null);if(!traceOK||busy)return;
  }
  const w=Math.round(cv.clientWidth*full()),h=Math.round(cv.clientHeight*full());if(acA.width!==w||acA.height!==h){acA.setSize(w,h);acB.setSize(w,h)}
  UT.uRes.value.set(w,h);UT.uMR.value.setFromMatrix4(G.matrixWorld);UT.uMT.value.setFromMatrixPosition(G.matrixWorld);UT.uFd.value=cam.position.distanceTo(look)-.7*zm;UT.uLift.value=up.position.y;UT.uPz.value=peg.position.z;UT.uLD.value.copy(key.position).negate().normalize();UT.uEI.value=S.environmentIntensity;
  UT.uLC.value.set(key.color.r,key.color.g,key.color.b).multiplyScalar(key.intensity);
  tn=0;strip=0;tOn=true;tLast=0;tSlow=tCount=0;requestAnimationFrame(trace);
};
// Slower phones trace the picture a strip at a time, so it stays sharp and just takes longer to arrive.
let strips=1,strip=0;
const trace=now=>{
  if(!tOn)return;
  if(tLast&&tn>1){tCount++;tSlow+=now-tLast;if(tCount===10){const ms=tSlow/10;tCount=tSlow=0;if(ms>38&&!strip){if(strips<12)strips*=2;else if(ms>120){traceOK=false;stopTrace();show(0);return}}}}tLast=now;
  const w=acB.width,h=acB.height,y0=Math.floor(h*strip/strips),y1=Math.floor(h*(strip+1)/strips);
  UT.uN.value=tn;UT.uPrev.value=acA.texture;acB.scissorTest=strips>1;acB.scissor.set(0,y0,w,y1-y0);R.setRenderTarget(acB);R.render(trS,eye);
  if(!traceOK){stopTrace();show(0);return}
  const spp=strips>2?200:SPP;
  if(++strip>=strips){strip=0;[acA,acB]=[acB,acA];tn++;mix.uniforms.tB.value=acA.texture;const k=cl(8,90,tn);show(k*k*(3-2*k));
    if(tn===6)ray.classList.add('tracing');ray.style.setProperty('--p',Math.round(tn/spp*100)+'%')}
  if(tn<spp)requestAnimationFrame(trace);else{tOn=false;ray.classList.remove('tracing')}
};

// ── Size and scroll ───────────────────────────────────────────
const read=()=>{const w0=want;want=still?1:cl(0,pin.offsetHeight-stage.offsetHeight,-pin.getBoundingClientRect().top);if(Math.abs(want-w0)>.01){tap=null;zmT=1}if((tap??want)!==cur)go()};
const size=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;stopTrace();sizeTo(dpr);cam.aspect=w/h;if(wide())cam.setViewOffset(w,h,-w*.12,0,w,h);else cam.clearViewOffset();cam.updateProjectionMatrix();
  pose();S.updateMatrixWorld();cam.updateMatrixWorld();const v=new T.Vector3(0,-FOOT-.62,1.05).project(cam);air.size(stage.clientWidth,stage.clientHeight,(1-v.y)/2*h);if(still){cur=want=1;was=1}read();draw();if(!busy)settle();if(still)air.once()};

// ── Air ───────────────────────────────────────────────────────
const pull=$('pull');
const air=makeAir({back:$('b'),front:$('d'),still,sound,look:()=>({lit,shaft,rim:lit>.5?(night?'#93a5d2':'#d9a566'):'#4d63a0',oil:'#b5712f'}),
  onTick:(x,y,fl)=>{pull.style.transform=`translate(${(x-28).toFixed(1)}px,${(y-22).toFixed(1)}px)`;beam.style.filter=fl>.05?`brightness(${(1+fl*1.6).toFixed(2)})`:''}});
air.onFlash=c=>{boom.color.set(c);boom.position.x=rnd(-5,5);flashK=1;go()};

// ── Secrets ───────────────────────────────────────────────────
const HINT={inside:'Good joiners sign where nobody looks.',dog:'Somebody left a paw print. Give it a tap.',dark:'There’s a cord. Cords want pulling.',glow:'In the dark, keep tapping.',tins:'Five finishes. Try the lot.',dizzy:'Spin it faster than is sensible.',sprout:'Knock on the stone. Three’s polite.',nosy:'Ask about the future. Keep asking.',name:'Tap the name five times.',tune:'The old apps are in tune. Left to right.'};
const ALL=Object.keys(HINT);let got=new Set();try{got=new Set(JSON.parse(localStorage.getItem('shed')||'[]').filter(x=>HINT[x]))}catch{}
const dots=[...document.querySelectorAll('.dots')],toast=$('toast'),hint=$('hint'),clue=$('clue');let toastT=0;for(const d of dots)d.innerHTML='<i></i>'.repeat(10);
const say=(t,ms=2600)=>{toast.textContent=t;toast.classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>toast.classList.remove('on'),ms)};
const tally=()=>{const n=got.size;for(const d of dots)[...d.children].forEach((c,i)=>{c.className=i<n?(i===n-1?'lit new':'lit'):''});hint.setAttribute('aria-label',`Secrets found: ${n} of 10. Tap for a hint.`);if(n===ALL.length)clue.innerHTML='That’s all ten. <a href="mailto:john@meeker.io?subject=All%20ten">Email me</a>, you’ve clearly got time.'};
let dT=0;const find=id=>{if(got.has(id))return;got.add(id);try{localStorage.setItem('shed',JSON.stringify([...got]))}catch{}tally();sound.found();dots[0].classList.add('on');clearTimeout(dT);dT=setTimeout(()=>dots[0].classList.remove('on'),3200);
  if(got.size===ALL.length)setTimeout(()=>{finish(4);show10()},900)};
const show10=()=>{for(let i=0;i<9;i++)setTimeout(()=>air.rocket(i>6),i*330)};
let hi=-1;hint.addEventListener('click',()=>{const left=ALL.filter(x=>!got.has(x));if(!left.length)return;hi=(hi+1)%left.length;clue.textContent=HINT[left[hi%left.length]]});tally();
const seen=()=>{if(got.has('inside')||cur>.45||!touched)return;if(v3.copy(XA).applyQuaternion(Q).z>.82&&Math.abs(vel)<.02&&av.length()<.02)find('inside')};

// ── Touch ─────────────────────────────────────────────────────
const sb=$('s'),pen=$('pen');let quiet=false;
const wakeSound=()=>{if(sound.wake())sb.hidden=false;if(!touched){touched=true;root.classList.add('touched')}};
sb.addEventListener('click',()=>{quiet=!quiet;sound.mute(quiet);sb.classList.toggle('off',quiet);sb.setAttribute('aria-pressed',quiet);if(!quiet)setTimeout(()=>sound.tok(1,fin),60)});
pen.addEventListener('click',()=>{wakeSound();tool=!tool;pen.setAttribute('aria-pressed',tool);root.classList.toggle('burning',tool);sound.click();if(tool&&free)goHome();go()});
const tried=new Set([0]),tins=[...document.querySelectorAll('.fin button:not(#pen)')];
const wipe=()=>{ix.globalAlpha=1;ix.fillStyle='#000';ix.fillRect(0,0,CW,CH2);inkT.needsUpdate=true;inked=false;try{localStorage.removeItem('shed-ink')}catch{}};
const finish=i=>{const sand=i===0&&inked;if(i===fin&&front>8&&!sand)return;if(sand)U1.uSand.value=1;else if(U1.uSand.value){U1.uSand.value=0;wipe()}if(sand&&still){U1.uSand.value=0;wipe()}prev=front>8?fin:front>1?fin:prev;fin=i;front=still?9:-2.7;if(still)prev=i;heat=i===2?1:0;tins.forEach((b,j)=>b.setAttribute('aria-pressed',j===i));sound.finishSound(i);buzz(6);tried.add(i);if(tried.size===5)setTimeout(()=>find('tins'),1800);go()};
tins.forEach((b,i)=>b.addEventListener('click',()=>{wakeSound();finish(i)}));

const lights=()=>{litT=litT?0:1;sound.click();buzz(10);air.flies(!litT);root.classList.toggle('dark',!litT);pull.setAttribute('aria-pressed',!litT);chimes=0;if(!litT)setTimeout(()=>find('dark'),1500);go()};
{let y0=0,x0=0,moved=0;
pull.addEventListener('pointerdown',e=>{if(e.button)return;pull.setPointerCapture(e.pointerId);const p=air.cord.pts.at(-1);x0=e.clientX-p.x;y0=e.clientY-p.y;air.cord.hx=p.x;air.cord.hy=p.y;air.cord.held=true;moved=0});
pull.addEventListener('pointermove',e=>{if(!air.cord.held)return;const c=air.cord,x=e.clientX-x0,y=e.clientY-y0,d=Math.hypot(x-c.x,y+10),m=Math.min(1,(c.len+66)/d);c.hx=c.x+(x-c.x)*m;c.hy=-10+(y+10)*m;moved=Math.max(moved,c.hy-c.len)});
const off=e=>{if(!air.cord.held)return;air.cord.held=false;air.cord.kick=1;if(e.type==='pointerup'){wakeSound();if(moved>16){lights();pull.dataset.done=1;setTimeout(()=>{delete pull.dataset.done},350)}}};
pull.addEventListener('pointerup',off);pull.addEventListener('pointercancel',off);
pull.addEventListener('click',()=>{if(pull.dataset.done){delete pull.dataset.done;return}wakeSound();const c=air.cord;c.held=true;c.hx=c.x;c.hy=c.len+30;setTimeout(()=>{c.held=false;c.kick=1;lights()},still?0:130)})}

const flip=()=>{tap=(tap??cur)>.5?0:1;if(!tap)sound.scrape();go()};
const rc=new T.Raycaster(),ndc=new T.Vector2();
const what=(x,y)=>{const r=cv.getBoundingClientRect();ndc.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2);rc.setFromCamera(ndc,cam);const h=rc.intersectObjects([lo,up,peg,stone],false)[0];if(!h)return null;
  if(h.object===up){const p=up.worldToLocal(h.point.clone()),k=(p.x-K)/(J-K);if(k>-.05&&k<.6&&Math.abs(p.y+.12+.13*k)<.03&&.5-p.z/.8>.55)return'paw'}
  return h.object===stone?'stone':'wood'};
let knocks=0,knockT=0,chimes=0;
const poke=(x,y)=>{
  wakeSound();if(zmT<.97&&what(x,y)!=='paw'&&what(x,y)!=='wood'){zmT=1;go();return}const o=what(x,y),r=cv.getBoundingClientRect(),px=x-r.left,py=y-r.top;
  if(o==='paw'){if(air.dog())sound.tag();find('dog');return}
  if(o==='stone'){const t=performance.now();knocks=t-knockT<1600?knocks+1:1;knockT=t;sound.clack(1+knocks*.07);kv=.25;air.puff([[px,py]],5);if(knocks===3){const v=toScreenW(wide()?1.75:1.42,-FOOT-.62,1.1);air.plant(v[0]);sound.sprout();find('sprout')}go();return}
  if(litT===0&&o!=='wood'){sound.note(sound.penta[Math.min(9,Math.max(0,Math.floor((1-py/r.height)*10)))]);air.call(px,py);if(++chimes===7){air.gather();setTimeout(()=>{[261.63,329.63,392,523.25,659.25].forEach((f,i)=>sound.note(f,.12,i*.12));find('glow')},700);chimes=0}return}
  flip()};
const toScreenW=(x,y,z)=>{const v=new T.Vector3(x,y,z).project(cam);return[(v.x+1)/2*cv.clientWidth,(1-v.y)/2*cv.clientHeight]};

// One finger on the timber turns it any way you like; push it up or down and it lifts off its stone. Two fingers zoom.
// Anywhere else, sideways spins it and up or down scrolls the page as normal.
let sx=0,sy=0,lx=0,ly=0,lt=0,moved=false,grab=false,upd=0,pin2=0;const fingers=new Map();
const spread=()=>{const[a,b]=[...fingers.values()];return Math.hypot(a.x-b.x,a.y-b.y)};
cv.addEventListener('touchstart',e=>{const t=e.touches[0];if(e.touches.length>1||what(t.clientX,t.clientY)==='wood'||what(t.clientX,t.clientY)==='paw')e.preventDefault()},{passive:false});
// burning a line
const spot=(x,y)=>{what(x,y);const h=rc.intersectObjects([lo,up],false)[0];if(!h)return null;const p=h.object.worldToLocal(h.point.clone()),d=h.object===lo?1:-1,X=-d*p.y,H=d*p.x,zf=Math.abs(p.z)>=Math.abs(X);if(Math.max(Math.abs(X),Math.abs(p.z))<.47)return null;
  const f=zf?(p.z>0?0:1):(X>0?2:3);return{f,x:(f+.5+Math.max(-.49,Math.min(.49,zf?X:p.z)))/4*CW,y:(1-(H+FOOT)/(TOP+FOOT))*CH2,X,H,z:p.z}};
const scorch=(x,y)=>{const n=spot(x,y);if(!n){burn={};return}const o=burn&&burn.f===n.f&&Math.hypot(burn.x-n.x,burn.y-n.y)<170?burn:n;
  ix.save();ix.beginPath();ix.rect(n.f*CW/4,0,CW/4,CH2);ix.clip();ix.lineCap='round';ix.globalCompositeOperation='lighten';for(const[w,c]of[[21,'#1c1c1c'],[15,'#363636'],[10.5,'#7a7a7a'],[7.5,'#fff']]){ix.strokeStyle=c;ix.lineWidth=w;ix.beginPath();ix.moveTo(o.x,o.y);ix.lineTo(n.x+.01,n.y);ix.stroke()}ix.restore();
  inkT.needsUpdate=true;inked=true;burn=n;U1.uTip.value.set(n.X,n.H,n.z,1);const b=cv.getBoundingClientRect(),px=x-b.left,py=y-b.top;for(let i=0;i<2;i++)air.ember(px+rnd(-3,3),py);if(Math.random()<.4)air.smoke(px,py-6);if(Math.random()<.2)buzz(4)};
let saveT=0;const save=()=>{clearTimeout(saveT);saveT=setTimeout(()=>{try{localStorage.setItem('shed-ink',ink.toDataURL('image/png'))}catch{}},500)};
cv.addEventListener('pointerdown',e=>{if(e.button)return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});cv.setPointerCapture(e.pointerId);
  if(fingers.size===2){pin2=spread()/zmT;moved=true;if(burn){burn=null;sound.sizzle(false)}const[a,b]=[...fingers.values()];what((a.x+b.x)/2,(a.y+b.y)/2);const h=rc.intersectObjects([lo,up,peg,stone],false)[0];if(h&&zmT>.97)zc.set(h.point.x,h.point.y,0);return}
  if(fingers.size>2)return;held=e.pointerId;sx=lx=e.clientX;sy=ly=e.clientY;lt=e.timeStamp;moved=false;upd=0;vel=0;av.set(0,0,0);const o=what(e.clientX,e.clientY);grab=o==='wood'||o==='paw';
  if(tool&&grab){wakeSound();sound.sizzle(true);scorch(e.clientX,e.clientY);moved=true;go()}});
cv.addEventListener('pointermove',e=>{const f=fingers.get(e.pointerId);if(!f)return;f.x=e.clientX;f.y=e.clientY;
  if(fingers.size===2){zmT=Math.min(1.25,Math.max(.26,pin2>0?1/(spread()/pin2):1));touched=true;root.classList.add('touched');go();return}
  if(e.pointerId!==held)return;
  if(burn){for(const c of(e.getCoalescedEvents?.()||[]).concat(e))scorch(c.clientX,c.clientY);go();return}
  const dx=e.clientX-lx,dy=e.clientY-ly,dt=Math.max(1,e.timeStamp-lt);if(Math.hypot(e.clientX-sx,e.clientY-sy)>7)moved=true;if(!moved)return;const g=.0105*Math.max(.35,zm);
  if(grab&&!tool){upd+=dy;if(!free&&!homing&&Math.abs(upd)>20&&Math.abs(e.clientY-sy)>20){free=true;rest=0;sound.lift();air.puff([toScreen(0,-FOOT+.05,.3)],14)}if(homing){free=true;homing=false;fv=0}}
  if(free&&grab){rest=0;Tq.premultiply(qa.setFromAxisAngle(XA,dy*g)).premultiply(qa.setFromAxisAngle(YA,dx*g)).normalize();av.multiplyScalar(.5).add(v3.set(dy*g,dx*g,0).multiplyScalar(16/dt*.5))}
  else{yaw+=dx*g;vel=vel*.5+dx*g*(16/dt)*.5;if(e.pointerType==='mouse'&&!grab)pitch=Math.min(.75,Math.max(-.22,pitch+dy*.003))}
  lx=e.clientX;ly=e.clientY;lt=e.timeStamp;touched=true;root.classList.add('touched');go()});
const drop=e=>{if(!fingers.delete(e.pointerId))return;if(fingers.size===1){const[[id,f]]=[...fingers];held=id;lx=f.x;ly=f.y;lt=e.timeStamp;if(zmT>.93)zmT=1;return}
  if(e.pointerId!==held)return;held=null;if(burn){burn=null;sound.sizzle(false);save();go();return}
  if(e.type==='pointerup'&&!moved){poke(e.clientX,e.clientY);return}if(still||e.timeStamp-lt>90){vel=0;av.set(0,0,0)}rest=0;if(av.length()>.5)av.setLength(.5);if(still&&free){goHome()}
  if(Math.abs(vel)>.34||av.length()>.36){if(Math.abs(vel)>.34)vel=Math.sign(vel)*Math.min(.9,Math.abs(vel)*1.5);wakeSound();sound.whoosh(.4);air.swirl();if(!free)lean=.05;find('dizzy')}go()};
cv.addEventListener('pointerup',drop);cv.addEventListener('pointercancel',drop);
cv.addEventListener('wheel',e=>{if(!e.ctrlKey)return;e.preventDefault();if(zmT>.97){what(e.clientX,e.clientY);const h=rc.intersectObjects([lo,up,peg,stone],false)[0];if(h)zc.set(h.point.x,h.point.y,0)}zmT=Math.min(1.25,Math.max(.26,zmT*Math.exp(e.deltaY*.01)));go()},{passive:false});
document.addEventListener('touchend',()=>{if(touched&&!quiet)sound.wake()},{passive:true});

// ── Keys, the name, the year, the old apps ────────────────────
let typed='',konami=[38,38,40,40,37,39,37,39,66,65],ki=0;
addEventListener('keydown',e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;
  ki=e.keyCode===konami[ki]?ki+1:e.keyCode===38?1:0;if(ki===konami.length){ki=0;party()}
  if(e.key.length===1){typed=(typed+e.key.toLowerCase()).slice(-3);if(typed==='jet'){air.dog();find('dog')}if(e.key>='1'&&e.key<='5')finish(e.key-1);if(e.key==='b')pen.click();if(e.key==='l')lights()}
  if(document.activeElement!==cv)return;const v={ArrowLeft:-.06,ArrowRight:.06}[e.key];if(v)vel=v;else if(e.key==='Enter'){wakeSound();flip()}else return;e.preventDefault();go()});
const nm=$('nm'),CH='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$&';let nt=0,nT=0,scr=false;
const scramble=(el,to,done)=>{let f=0;const step=()=>{const r=Math.floor(f/3);el.textContent=[...to].map((c,i)=>c===' '||i<r?c:CH[Math.random()*CH.length|0]).join('');if(++f<=to.length*3)requestAnimationFrame(step);else{el.textContent=to;done&&done()}};step()};
const party=()=>{if(scr)return;scr=true;find('name');show10();const back=()=>setTimeout(()=>scramble(nm,'John Meeker',()=>{scr=false}),2600);if(still){nm.textContent='you found it.';setTimeout(()=>{nm.textContent='John Meeker';scr=false},2600)}else scramble(nm,'you found it.',back)};
nm.addEventListener('click',()=>{wakeSound();const t=performance.now();nt=t-nT<900?nt+1:1;nT=t;sound.note(sound.penta[nt+1],.13);if(nt===5){nt=0;party()}});

const yr=$('yr');let asks=0,yT=0;const Y=()=>new Date().getFullYear();
const many=(n,w)=>`${n} ${w}${n===1?'':'s'}`,line=t=>{yr.textContent=t},now=()=>{const d=new Date(),left=new Date(d.getFullYear()+1,0,1)-d;if(left<60000)line(`${d.getFullYear()}? ${many(Math.ceil(left/1000),'second')} left.`);else if(left<3600000)line(`${d.getFullYear()}? ${many(Math.ceil(left/60000),'minute')} left.`);else line(`${d.getFullYear()}? Who knows.`);};
now();yr.addEventListener('click',()=>{wakeSound();const y=Y(),a=[`${y+1}? Who knows.`,`${y+5}? Who knows.`,'2048? Ask the dog.','2099? Quite old, probably.','3000? Still sanding.','All right, nosy.'][asks++];sound.note(sound.penta[asks+1],.14);line(a);clearTimeout(yT);if(asks===6){find('nosy');yT=setTimeout(()=>{asks=0;now()},3200)}else yT=setTimeout(()=>{asks=0;now()},9000)});

const appN=$('appn'),apps=[...document.querySelectorAll('.apps button')];let at=0,aT=0;
apps.forEach((b,i)=>b.addEventListener('click',()=>{wakeSound();sound.note(sound.scale[i],.24);b.classList.remove('hop');void b.offsetWidth;b.classList.add('hop');appN.textContent=b.title;clearTimeout(aT);aT=setTimeout(()=>{appN.textContent='Old apps'},2600);
  at=i===at?at+1:i===0?1:0;if(at===8){at=0;find('tune');[7,4,2,4,7].forEach((n,j)=>{sound.note(sound.scale[n],.2,.35+j*.14);setTimeout(()=>{apps[n].classList.remove('hop');void apps[n].offsetWidth;apps[n].classList.add('hop')},350+j*140)})}}));

// ── New Year ──────────────────────────────────────────────────
let y0=Y();const nye=()=>{const d=new Date();return(d.getMonth()===11&&d.getDate()===31&&d.getHours()>=18)||(d.getMonth()===0&&d.getDate()===1&&d.getHours()<3)};
setInterval(()=>{if(!asks)now();if(Y()!==y0){y0=Y();say('Happy New Year',7000);for(let i=0;i<26;i++)setTimeout(()=>air.rocket(i%3===0),i*rnd(260,420))}else if(nye()&&onScreen&&!document.hidden&&!still&&Math.random()<.16)air.rocket(false)},1000);
let idle=0;setInterval(()=>{idle=busy||document.hidden||!onScreen?0:idle+1;if(idle===50&&!still)air.dog()},1000);
const ttl=document.title;document.addEventListener('visibilitychange',()=>{document.title=document.hidden?'Glue’s drying…':ttl;if(document.hidden)stopTrace();else if(!busy)settle()});

// ── Go ────────────────────────────────────────────────────────
addEventListener('scroll',read,{passive:true});new ResizeObserver(size).observe(stage);
new IntersectionObserver(e=>{onScreen=e.at(-1).isIntersecting;air.show(onScreen);if(!onScreen)stopTrace();else if(!busy)settle()}).observe(stage);
cv.addEventListener('webglcontextlost',()=>root.classList.add('flat'));cv.addEventListener('webglcontextrestored',()=>{root.classList.remove('flat');size()});
size();air.run();cv.classList.add('on');root.classList.add('on3d');
if(!still)setTimeout(()=>{if(held===null&&!touched){vel=.024;go()}},900); // a small turn, so people know it moves
self.shed={dog:()=>air.dog(),finish,lights,fireworks:show10,spin:v=>{vel=v||.3;go()},open:()=>{tap=0;go()},shut:()=>{tap=1;go()}};
console.log('%cYou opened the back of the cabinet.','font:italic 16px Georgia','\nTry shed.dog(), shed.finish(4), shed.lights() or shed.fireworks()');
