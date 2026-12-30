import * as T from './three.min.js';
import {catalogue} from './models/catalogue.js';
import {place, pi} from './models/kit.js';

// Only this adapter owns the GPU surface. Controls and the catalogue
// should not have to change when a different renderer is introduced.
function createRenderer(canvas, scene) {
  const render = new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});
  render.shadowMap.enabled=true;
  render.shadowMap.type=T.PCFShadowMap;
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
  const shadowSize=navigator.deviceMemory<=4 ? 512 : 1024;
  key.shadow.mapSize.set(shadowSize,shadowSize);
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
  function resize(){
    if(!canvas.clientWidth)return;
    const h=canvas.clientHeight,w=canvas.clientWidth;
    if(!h)return;
    const q=Math.min(2,devicePixelRatio,Math.sqrt(780000/(w*h)));
    if(canvas.width!==Math.round(w*q)||canvas.height!==Math.round(h*q))render.setSize(Math.round(w*q),Math.round(h*q),false);
    const half=2.21*w/h;
    camera.left=-half;camera.right=half;camera.updateProjectionMatrix();
  }
  return {resize,draw:()=>render.render(scene,camera),dispose:()=>render.dispose()};
}

export function makeDisplay(canvas,reduced,fallback) {
  const scene=new T.Scene();
  const gpu=createRenderer(canvas,scene);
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
    try { gpu.draw(); }
    catch(error){ console.warn('Switching to stills',error);stop();return; }
    if (f<1)schedule();else playing=false;
  }
  function resize(){gpu.resize();schedule();}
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
  function stop(){
    visible=false;
    current=null;
    view.disconnect();
    sizing.disconnect();
    document.removeEventListener('visibilitychange',schedule);
    fallback();
    gpu.dispose();
  }
  canvas.addEventListener('webglcontextlost',stop,{once:true});
  return {show,play,resize};
}
