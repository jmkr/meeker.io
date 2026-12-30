import * as T from '../three.min.js';
import {ink, cream, gold, pi, group, aged, block, enamel, plinth, clamp} from './kit.js';

function cardArt(g,w,h) {
  g.fillStyle='#fff0ce';g.fillRect(0,0,w,h);
  g.fillStyle='#163b49';g.fillRect(24,24,w-48,h-48);
  g.fillStyle='#be4126';g.fillRect(45,45,w-90,h-90);
  g.fillStyle='#e8a843';
  for(let i=0;i<20;i++) {
    const a=i*pi/10;
    g.beginPath();g.moveTo(w/2,h*.47);g.arc(w/2,h*.47,w*.428,a,a+.14);g.fill();
  }
  const dark='#1b1311',coatTan='#dfa055',ivory='#ffefd2';
  // One smooth closed path through quadratic curves, in card units.
  const blob=(c,start,...q)=>{
    g.beginPath();g.moveTo(start[0]*w,start[1]*h);
    for(const [a,b,x,y] of q)g.quadraticCurveTo(a*w,b*h,x*w,y*h);
    g.closePath();g.fillStyle=c;g.fill();g.lineWidth=9;g.strokeStyle=dark;g.lineJoin='round';
    if(c===coatTan)g.stroke();
  };
  for(const i of [-1,1]){
    const X=v=>.5+i*v;
    blob(coatTan,[X(.05),.38],[X(.09),.23,X(.225),.165],[X(.3),.27,X(.27),.45]);
    blob('#d9897d',[X(.12),.36],[X(.14),.26,X(.208),.215],[X(.25),.29,X(.225),.39]);
  }
  blob(coatTan,[.5,.325],[.72,.325,.76,.47],[.77,.57,.62,.63],[.56,.7,.5,.7],[.44,.7,.38,.63],[.23,.57,.24,.47],[.28,.325,.5,.325]);
  blob(ivory,[.485,.345],[.52,.45,.585,.51],[.7,.55,.735,.525],[.7,.6,.615,.622],[.56,.692,.5,.692],[.44,.692,.385,.622],[.3,.6,.265,.525],[.3,.55,.415,.51],[.46,.45,.485,.345]);
  for(const i of [-1,1]){
    const x=(.5+.128*i)*w,y=h*.463;
    g.save();g.translate(x,y);g.rotate(-i*.2);
    for(const [c,rx,ry] of [[dark,47,31],['#93d3f3',29,26],[dark,13,15]]){
      g.beginPath();g.fillStyle=c;g.ellipse(0,0,rx,ry,0,0,2*pi);g.fill();
    }
    g.fillStyle='#fff';g.beginPath();g.arc(-9,-9,6,0,2*pi);g.fill();g.restore();
  }
  g.beginPath();g.fillStyle=dark;g.ellipse(w/2,h*.572,49,33,0,0,2*pi);g.fill();
  g.beginPath();g.strokeStyle=dark;g.lineWidth=9;g.lineCap='round';
  g.moveTo(w/2,h*.6);g.lineTo(w/2,h*.627);
  g.moveTo(w*.405,h*.622);g.quadraticCurveTo(w*.45,h*.648,w/2,h*.627);g.quadraticCurveTo(w*.57,h*.655,w*.62,h*.598);g.stroke();
  g.fillStyle=ivory;g.textAlign='center';g.font='bold 66px Georgia';g.fillText('★    RARE    ★',w/2,130);
  g.font='italic bold 187px Georgia';g.fillText('Jet',w/2,h*.87);
}
// A sheet of printed foil. The torn edge is cut out of the picture itself.
function foil(p,w,h,torn,bend,draw) {
  const g=new T.PlaneGeometry(w,h,24,16),v=g.attributes.position;
  for(let i=0;i<v.count;i++)v.setZ(i,bend(v.getX(i)/w,v.getY(i)/h+.5));
  g.computeVertexNormals();
  const m=enamel(p,0,0,0,w,h,(c,W,H)=>{
    const teeth=23,rip=i=>H*(.035+.05*Math.abs(Math.sin(i*2.7)))*(i%2?1:.35);
    c.beginPath();
    c.moveTo(0,torn>0?H:0);
    for(let i=0;i<=teeth;i++)c.lineTo(W*i/teeth,torn>0?rip(i):H-rip(i)*h**-1*1.2);
    c.lineTo(W,torn>0?H:0);
    c.closePath();c.clip();
    // Rainbow foil, folded into soft diagonal bands.
    const shades=['#d9617e','#e8975a','#ecca67','#7fb978','#4fa3b5','#6b7fc4','#a873bd'];
    for(let i=-9;i<20;i++){
      c.fillStyle=shades[(i+14)%7];
      c.beginPath();c.moveTo(i*W*.1,H);c.lineTo((i+1.04)*W*.1,H);c.lineTo((i+1.04)*W*.1+W*.45,0);c.lineTo(i*W*.1+W*.45,0);c.fill();
    }
    const glow=c.createLinearGradient(0,0,W,0);
    [[0,'#0006'],[.2,'#fff5'],[.36,'#fff0'],[.62,'#0000'],[.76,'#fff3'],[1,'#0007']].forEach(q=>glow.addColorStop(...q));
    c.fillStyle=glow;c.fillRect(0,0,W,H);
    draw?.(c,W,H);
  });
  m.geometry.dispose();
  m.geometry=g;
  Object.assign(m.material,{alphaTest:.5,side:2,roughness:.38,color:aged(0xffffff,.06)});
  m.castShadow=m.receiveShadow=true;
  return m;
}
const crimp=(c,W,y,h)=>{
  for(let x=0;x<W;x+=15){c.fillStyle='#fff3';c.fillRect(x,y,6,h);c.fillStyle='#0004';c.fillRect(x+8,y,5,h);}
};
export function cards(p) {
  plinth(p,0x214749);
  const pack=group(p,-.06,.03,.05);
  pack.scale.setScalar(1.1);
  // Two sheets, open at the torn top and pinched together at the foot.
  const belly=side=>(x,y)=>side*.2*(1-(2*x)**6)*Math.sqrt(clamp(y*2.4));
  const back=foil(pack,1.7,1.5,1,belly(-1));
  back.position.y=.77;
  const hand=group(pack,0,.24,0);
  for(const i of [-1,1,0]){
    const card=group(hand,0,0,i===0?.06:-.02-.035*(i+1));
    const c=group(card,0,1.2,0);
    c.scale.setScalar(.72);
    block(c,i===0?cream:i===1?0x54a6ad:gold,0,0,0,1.47,2.12,.05,.018);
    if(!i)enamel(c,0,0,.028,1.43,2.08,cardArt);
    else for(const x of [-.63,.63])block(c,ink,x,0,.027,.025,2.02,.012,.003);
  }
  const front=foil(pack,1.7,1.24,1,belly(1),(c,W,H)=>{
    crimp(c,W,H*.92,H*.08);
    c.textAlign='center';c.lineJoin='round';c.font='bold 168px Georgia';
    for(const [word,y] of [['RIP',.45],['MAP',.76]]){
      c.lineWidth=30;c.strokeStyle='#1b1311';c.strokeText(word,W/2,H*y);
      c.fillStyle='#ffefd2';c.fillText(word,W/2,H*y);
    }
  });
  front.position.y=.64;
  // The strip that came off the top.
  // Yaw around world up after tilting. This keeps the lowest corner
  // 0.002 above the top of the stand throughout the turn.
  const strip=group(p,.7,.195,1.18);
  strip.name='foil-strip';
  foil(strip,1.05,.26,-1,(x,y)=>.1*Math.cos(x*7)+.05*y,(c,W,H)=>crimp(c,W,0,H*.36));
  return (t,f)=>{
    pack.rotation.y=-.12+.26*t;
    hand.position.y=.24+.36*t;
    hand.children.forEach((m,i)=>m.rotation.z=[.15,-.15,0][i]*(1+.3*t));
    strip.rotation.set(-1.02,.3+.5*t,-.08,'YXZ');
    strip.position.y=.195+.5*Math.abs(Math.sin(f*2*pi))*(1-f);
  };
}
