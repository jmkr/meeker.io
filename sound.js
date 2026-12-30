// All the sound in the workshop. No recordings: struck wood is a few short ringing notes plus the click of the hit.
let ac=null,bus=null,air=null,muted=false,timers=[],night=false;
const rnd=(a,b)=>a+Math.random()*(b-a);
export const setNight=n=>{night=n};
export const isOn=()=>!!ac&&ac.state==='running'&&!muted;

const hiss=(len,shape)=>{const n=ac.sampleRate*len|0,b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);let s={};for(let i=0;i<n;i++)x[i]=(Math.random()*2-1)*shape(i/n,i,s);const o=ac.createBufferSource();o.buffer=b;return o};
const chain=(...n)=>{for(let i=1;i<n.length;i++)n[i-1].connect(n[i]);return n[0]};
const vol=(v,t=0)=>{const g=ac.createGain();g.gain.setValueAtTime(v,t);return g};
const filt=(type,f,q=.7)=>{const n=ac.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n};

// Browsers keep quiet until someone taps, so this is called from the first tap.
export const wake=()=>{
  if(!ac){
    const C=self.AudioContext||self.webkitAudioContext;if(!C)return false;ac=new C();
    const lim=ac.createDynamicsCompressor();lim.threshold.value=-10;lim.ratio.value=8;lim.release.value=.12;lim.connect(ac.destination);
    bus=vol(.9);bus.connect(lim);
    // a small wooden room
    const w=ac.createConvolver(),n=ac.sampleRate*.6|0,b=ac.createBuffer(2,n,ac.sampleRate);
    for(let k=0;k<2;k++){const a=b.getChannelData(k);let lp=0;for(let i=0;i<n;i++){lp+=((Math.random()*2-1)-lp)*.45;a[i]=lp*(1-i/n)**5}}
    w.buffer=b;chain(bus,w,vol(.5),lim);air=vol(0);air.connect(lim);ambience();
  }
  if(ac.state!=='running')ac.resume().catch(()=>{});
  return true;
};
export const mute=m=>{muted=m;if(ac){bus.gain.setTargetAtTime(m?0:.9,ac.currentTime,.03);air.gain.setTargetAtTime(m?0:1,ac.currentTime,.4)}};
document.addEventListener('visibilitychange',()=>{if(ac)document.hidden?ac.suspend():ac.resume().catch(()=>{})});

const strike=(notes,len,v,bite,o={})=>{
  if(!isOn())return;const t=ac.currentTime+.004+(o.at||0),out=o.pan&&ac.createStereoPanner?chain(ac.createStereoPanner(),bus):bus;if(out!==bus)out.pan.value=o.pan;
  notes.forEach((f,i)=>{const a=ac.createOscillator(),g=ac.createGain(),d=len/(1+i*(o.damp??.75));
    a.frequency.setValueAtTime(f*(1+(o.bend??.05)),t);a.frequency.exponentialRampToValueAtTime(f,t+.018);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v/(1+i*.6),t+.0015);g.gain.exponentialRampToValueAtTime(.0001,t+d);
    a.connect(g);g.connect(out);a.start(t);a.stop(t+d+.02)});
  if(bite){const s=hiss(.03,k=>(1-k)**6);chain(s,filt('lowpass',bite),vol(v*.9),out);s.start(t)}
};
// How the timber sounds depends on what's on it: bare, oiled, burnt, lacquer, gold
const SKIN=[{p:1,l:1,b:1},{p:.94,l:.85,b:.7},{p:1.12,l:.5,b:.55},{p:1.07,l:1.35,b:1.5},{p:1,l:1.2,b:1.6}];
export const thunk=(s=0,v=1)=>{const k=SKIN[s];strike([118,203,331,512,790].map(f=>f*k.p),.26*k.l,.42*v,1500*k.b);if(s===4)strike([1174,1761,2637],1.6,.028,0,{bend:0,damp:.3})};
export const tok=(n=1,s=0)=>{const k=SKIN[s];strike([430,742,1190,1830].map(f=>f*n*k.p),.11*k.l,.21,4200*k.b);if(s===4)strike([2349*n,3520*n],1.1,.02,0,{bend:0,damp:.3})};
export const clack=n=>strike([910*n,1690*n,2870*n,4100*n],.07,.2,7000);
export const click=()=>{strike([1900,3100],.03,.12,6000);strike([1300,2300],.03,.1,5000,{at:.055})};
export const note=(f,v=.2,at=0)=>strike([f,f*3.93,f*9.3],.75,v,2600,{bend:.004,damp:2.4,at});
export const bell=(f,v=.05,at=0)=>strike([f,f*2.76,f*5.4],1.9,v,0,{bend:0,damp:.7,at});
export const found=()=>[783.99,1174.66,1567.98].forEach((f,i)=>bell(f,.045,i*.09));
export const scale=[261.63,293.66,329.63,349.23,392,440,493.88,523.25];
export const penta=[261.63,293.66,329.63,392,440,523.25,587.33,659.25,783.99,880];

export const scrape=()=>{if(!isOn())return;const t=ac.currentTime,s=hiss(.42,(k,i,o)=>{if(i%90===0)o.e=.4+Math.random()*.6;return o.e*Math.sin(Math.PI*k)**1.5}),f=filt('bandpass',420,1.1);f.frequency.linearRampToValueAtTime(950,t+.4);chain(s,f,vol(.24),bus);s.start()};
export const whoosh=(v=.3)=>{if(!isOn())return;const t=ac.currentTime,s=hiss(1.5,k=>Math.sin(Math.PI*k)**2),f=filt('bandpass',200,.9);f.frequency.exponentialRampToValueAtTime(1300,t+.55);f.frequency.exponentialRampToValueAtTime(180,t+1.5);chain(s,f,vol(v),bus);s.start()};
const brush=(n,lo,hi,v)=>{for(let i=0;i<n;i++){const s=hiss(.36,k=>Math.sin(Math.PI*k)**.8*(.6+.4*Math.random())),f=filt('bandpass',i%2?hi:lo,.8);chain(s,f,vol(v),bus);s.start(ac.currentTime+i*.34)}};
export const finishSound=i=>{if(!isOn())return;const t=ac.currentTime;
  if(i===0)brush(4,2600,3400,.12);
  if(i===1)brush(4,700,1000,.16);
  if(i===2){const s=hiss(3.4,k=>Math.min(1,k*9)*(1-k)**1.3),f=filt('lowpass',620);chain(s,f,vol(.5),bus);s.start();
    for(let j=0;j<46;j++){const c=hiss(rnd(.004,.016),k=>(1-k)**3);chain(c,filt('highpass',rnd(700,3600)),vol(rnd(.05,.4)),bus);c.start(t+rnd(0,1)**1.4*4.4)}}
  if(i===3){brush(3,500,700,.13);bell(523.25,.05,1.2);bell(783.99,.04,1.3)}
  if(i===4)[523.25,659.25,783.99,1046.5,1318.5,1567.98,2093].forEach((f,j)=>bell(f,.035,j*.11))};
export const thump=v=>{if(!isOn())return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(92,t);o.frequency.exponentialRampToValueAtTime(34,t+.35);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+.6);chain(o,g,bus);o.start(t);o.stop(t+.62);
  const s=hiss(.9,(k)=>(1-k)**3*(Math.random()<.06?1:.12));chain(s,filt('bandpass',2200,.5),vol(v*.5),bus);s.start(t+.05)};
export const claw=()=>strike([2100*rnd(.9,1.1),3300],.022,.045,5200);
export const tag=()=>strike([4186*rnd(.97,1.03),5920,7400],.16,.014,0,{bend:0,damp:.4});
export const sniff=()=>{if(!isOn())return;for(let i=0;i<3;i++){const s=hiss(.1,k=>Math.sin(Math.PI*k));chain(s,filt('bandpass',1500,1.2),vol(.1),bus);s.start(ac.currentTime+i*.17)}};
export const sprout=()=>[392,440,523.25,659.25,783.99].forEach((f,i)=>note(f,.09,i*.13));

// Quiet company: wind at the window, a chime now and then, crickets by night and a bird by day.
const ambience=()=>{
  air.gain.setTargetAtTime(1,ac.currentTime+.5,1.5);
  const n=ac.sampleRate*4|0,b=ac.createBuffer(1,n,ac.sampleRate),x=b.getChannelData(0);let lp=0;for(let i=0;i<n;i++){lp+=((Math.random()*2-1)-lp)*.03;x[i]=lp*Math.min(1,Math.min(i,n-i)/2000)}
  const s=ac.createBufferSource();s.buffer=b;s.loop=true;const g=vol(.11),l=ac.createOscillator(),lg=vol(.06);l.frequency.value=.07;chain(l,lg);lg.connect(g.gain);chain(s,filt('lowpass',420),g,air);s.start();l.start();
  const every=(a,z,f)=>{const go=()=>{timers.push(setTimeout(()=>{if(isOn())f();go()},rnd(a,z)*1000))};go()};
  const pip=(f0,f1,at,d,v)=>{const t=ac.currentTime+at,o=ac.createOscillator(),e=ac.createGain();o.frequency.setValueAtTime(f0,t);o.frequency.linearRampToValueAtTime(f1,t+d);e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime(v,t+d*.3);e.gain.linearRampToValueAtTime(0,t+d);chain(o,e,air);o.start(t);o.stop(t+d+.01)};
  every(.55,1.3,()=>{if(night)for(let i=0;i<4;i++)pip(4350,4300,i*.045,.028,.0075)});
  every(7,19,()=>{if(!night){const f=rnd(2500,3600),k=1+Math.random()*4|0;for(let i=0;i<=k;i++)pip(f*rnd(.9,1.2),f*rnd(1.1,1.5),i*.13,.08,.012)}});
  every(16,42,()=>{const c=[1567.98,1760,2093,2349.3];bell(c[Math.random()*4|0],.016);if(Math.random()<.5)bell(c[Math.random()*4|0],.011,rnd(.2,.7))});
};

// a hot point on wood: a steady hiss with little spits in it
let siz=null;
export const sizzle=on=>{if(on){if(siz||!isOn())return;const s=hiss(2,(k,i,o)=>{if(i%220===0)o.e=Math.random()<.13?1:.25+.2*Math.random();return o.e});s.loop=true;const g=vol(0);g.gain.setTargetAtTime(.075,ac.currentTime,.05);chain(s,filt('bandpass',4200,.6),g,bus);s.start();siz={s,g}}
  else if(siz){const{s,g}=siz;siz=null;g.gain.setTargetAtTime(0,ac.currentTime,.12);s.stop(ac.currentTime+.8)}};
export const lift=()=>{if(!isOn())return;whoosh(.12);strike([196,294,392],.5,.05,0,{bend:-.2})};
