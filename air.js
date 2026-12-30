// Everything that floats, drifts, glows or trots. Two plain 2D canvases: one behind the timber, one in front.
const rnd=(a,b)=>a+Math.random()*(b-a),TAU=Math.PI*2;
const glowCache={};
const glow=c=>glowCache[c]||(glowCache[c]=(()=>{const k=document.createElement('canvas');k.width=k.height=64;const x=k.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'#fff');g.addColorStop(.12,c);g.addColorStop(.4,c+'44');g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(0,0,64,64);return k})());

// Jet, from the front, as a string of points
const HEAD=(()=>{const half=[[0,.98],[-.2,.9],[-.34,.6],[-.56,.34],[-.7,.02],[-.64,-.4],[-.5,-1.42],[-.17,-.78],[0,-.74]],line=[...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y]),half[0]],seg=line.slice(1).map((b,i)=>[line[i],b,Math.hypot(b[0]-line[i][0],b[1]-line[i][1])]),sum=seg.reduce((a,s)=>a+s[2],0),o=[];
  for(let i=0;i<58;i++){let d=i/58*sum;for(const[a,b,l]of seg){if(d<=l){o.push([a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l]);break}d-=l}}
  return o.concat([[-.32,-.1],[-.25,-.07],[.32,-.1],[.25,-.07],[-.09,.4],[.09,.4],[0,.46],[0,.62],[-.12,.7],[.12,.7]])})();

export const makeAir=({back,front,still,sound,look,onTick})=>{
  const bx=back.getContext('2d'),fx=front.getContext('2d');
  let w=0,h=0,floorY=0,wind=0,seen=true,last=0,motes=[],chips=[],flies=[],sparks=[],rockets=[],prints=[],dog=null,plant=null,flash=0,flashC='#fff',swirl=0,gather=0,call=null,lamp=true;
  const bed=document.createElement('canvas'),bedx=bed.getContext('2d');let bedN=0;
  const cord={x:36,len:0,pts:[],held:false,hx:0,hy:0,kick:0};
  const A={get w(){return w},get h(){return h},cord,wind:0};

  A.size=(W,H,fy)=>{
    const q=Math.min(devicePixelRatio,2),same=W===w;w=W;h=H;floorY=fy;
    for(const[c,x]of[[back,bx],[front,fx],[bed,bedx]]){c.width=w*q;c.height=h*q;x.setTransform(q,0,0,q,0,0)}bedN=0;
    if(!same||!motes.length){const n=Math.round(Math.min(230,80+w*h/5200));
      motes=Array.from({length:n},(_,i)=>{const big=i%15===0;return{x:rnd(0,w),y:rnd(0,h),r:big?rnd(2.4,5):rnd(.5,1.6),a:big?.13:rnd(.45,1),p:rnd(0,7),s:rnd(.5,1.4),b:i%5<2}})}
    cord.x=w<800?34:Math.max(60,w*.62-330);cord.len=Math.min(210,h*.235);const N=9;
    cord.pts=Array.from({length:N},(_,i)=>({x:cord.x,y:-10+(cord.len+10)*i/(N-1),ox:cord.x,oy:-10+(cord.len+10)*i/(N-1)}));
  };
  A.floor=y=>{floorY=y};
  A.wind=v=>{wind+=(v-wind)*.08};
  A.swirl=()=>{swirl=1;for(let i=0;i<Math.min(90,bedN);i++)A.chip(w<800?rnd(0,w):rnd(w*.4,w*.85),floorY+rnd(-20,8),{vx:rnd(-.2,.2),vy:rnd(-.5,-.15),g:.5});bedx.clearRect(0,0,w,h);bedN=0};
  const TONE=['#e9c48f','#c9935a','#f3dcb4','#8a5b38'];
  A.chip=(x,y,o={})=>chips.push({x,y,vx:rnd(-.1,.1),vy:rnd(-.12,.02),g:rnd(.4,1.3),r:rnd(.6,2.2),a:rnd(.5,.95),o:rnd(0,6),w:rnd(-.01,.01),t:0,l:rnd(1300,3000),c:TONE[Math.random()*4|0],z:floorY+rnd(-26,9),...o});
  A.puff=(pts,n)=>{for(let i=0;i<n;i++){const[x,y]=pts[i%pts.length],d=Math.random()<.5?-1:1;A.chip(x+d*rnd(4,w<800?70:85),y+rnd(-4,4),{vx:d*rnd(.02,.19),vy:rnd(-.15,.02)})}};
  A.ember=(x,y)=>chips.push({x,y,vx:rnd(-.02,.05),vy:rnd(-.11,-.03),g:-rnd(.06,.3),r:rnd(1.4,4.4),a:1,o:0,w:0,t:0,l:rnd(900,3200),c:Math.random()<.7?'#ff7a1c':'#ffc04a',lit:1});
  A.smoke=(x,y)=>chips.push({x,y,vx:rnd(-.01,.03),vy:rnd(-.05,-.02),g:-.05,r:rnd(10,24),a:.07,o:0,w:0,t:0,l:rnd(2200,4200),c:'#8d8377',smoke:1});
  A.flake=(x,y)=>chips.push({x,y,vx:rnd(-.05,.05),vy:rnd(-.09,.01),g:rnd(.03,.16),r:rnd(1,3),a:1,o:rnd(0,6),w:rnd(-.004,.004),t:0,l:rnd(1800,4200),c:'#ffcf6b',gold:1});
  A.drop=(x,y)=>chips.push({x,y,vx:0,vy:.01,g:1.1,r:rnd(1,1.9),a:.8,o:1.57,w:0,t:0,l:1500,c:look().oil||'#b5712f'});

  // fireflies
  A.flies=on=>{lamp=!on;if(on&&!flies.length)flies=Array.from({length:HEAD.length},(_,i)=>({x:rnd(0,w),y:rnd(h*.1,h*.8),vx:0,vy:0,p:rnd(0,7),s:rnd(.6,1.5),i,b:i%3===0,a:0}));gather=0;call=null};
  A.call=(x,y)=>{call={x,y,t:900}};
  A.gather=()=>{gather=5200;call=null};
  // fireworks
  A.rocket=(big)=>{const c=['#ffcf6b','#ff6a4a','#8fd6ff','#b9ff9e','#ffa6d6','#ffffff'][Math.random()*6|0];rockets.push({x:rnd(w*.08,w*.92),y:h*.78,ty:rnd(h*.07,h*.34),c,big})};
  // the dog
  A.dog=(quiet)=>{if(dog)return false;const d=Math.random()<.5?1:-1,s=Math.min(1.25,Math.max(.82,h/820));dog={d,s,x:d>0?-150*s:w+150*s,ph:0,wait:0,stop:w<800?w*.5-d*55*s:w*.62-d*70*s,done:false,step:0,quiet};return true};
  A.plant=x=>{if(!plant)plant={x,t:0}};
  A.busy=()=>!!(dog||rockets.length||sparks.length||chips.length>3);

  const drawDog=(x,D,now)=>{
    // two passes: a warm rim of window light, then the dog itself, a hair lower
    const s=D.s,ph=D.ph,go=D.wait?0:1,body=(c,dy)=>{
      x.save();x.translate(D.x,floorY+6*s+dy);x.scale(D.d*s,s);const bob=go*Math.sin(ph*2)*1.6+(D.wait?Math.sin(now*.012)*.7:0);x.translate(-60,-80+bob);
      x.fillStyle=x.strokeStyle=c;x.lineCap=x.lineJoin='round';
      const leg=(hx,hy,p,front)=>{const a=go*Math.sin(p)*.46,b=front?a:a+.2,k=go*Math.max(0,Math.cos(p))*.7,l1=front?21:20,l2=front?25:25,kx=hx+Math.sin(b)*l1,ky=hy+Math.cos(b)*l1,c2=front?b-k:b-.46-k*.5,ex=kx+Math.sin(c2)*l2,ey=Math.min(79-bob,ky+Math.cos(c2)*l2);
        x.lineWidth=front?12:18;x.beginPath();x.moveTo(hx,hy);x.lineTo(kx,ky);x.stroke();x.lineWidth=8.5;x.beginPath();x.moveTo(kx,ky);x.lineTo(ex,ey);x.lineTo(ex+5.5,ey);x.stroke()};
      leg(92,34,ph,1);leg(12,32,ph+Math.PI,0);leg(101,34,ph+Math.PI,1);leg(21,32,ph,0);
      const wag=Math.sin(now*(D.wait?.022:.012))*(D.wait?.3:.12);x.save();x.translate(2,8);x.rotate(wag);x.beginPath();x.moveTo(6,-6);x.bezierCurveTo(-14,-8,-24,-20,-20,-38);x.bezierCurveTo(-16,-54,4,-58,14,-46);x.bezierCurveTo(4,-46,0,-38,-3,-28);x.bezierCurveTo(-6,-12,2,0,8,6);x.fill();x.restore();
      x.beginPath();x.moveTo(-4,8);x.bezierCurveTo(6,-7,52,-3,84,-11);x.bezierCurveTo(108,-14,120,6,117,28);x.bezierCurveTo(113,46,98,51,82,47);x.bezierCurveTo(62,41,46,38,32,40);x.bezierCurveTo(12,48,-12,36,-4,8);x.fill();
      const nod=D.wait?Math.sin(now*.0031)*.09-.1:Math.sin(ph*2)*.04;x.save();x.translate(100,6);x.rotate(nod);
      x.beginPath();x.moveTo(-34,-13);x.bezierCurveTo(-18,-22,-8,-36,2,-47);x.lineTo(33,-29);x.bezierCurveTo(34,-14,26,-2,24,10);x.bezierCurveTo(22,24,14,34,4,36);x.bezierCurveTo(-14,30,-34,8,-34,-13);x.fill();
      x.beginPath();x.moveTo(-2,-40);x.bezierCurveTo(2,-56,20,-59,31,-51);x.bezierCurveTo(37,-46,50,-43,57,-39);x.bezierCurveTo(61,-35,59,-29,53,-28);x.bezierCurveTo(44,-26,38,-24,31,-20);x.bezierCurveTo(16,-14,-4,-22,-2,-40);x.fill();
      x.beginPath();x.moveTo(0,-45);x.quadraticCurveTo(0,-62,4,-76);x.quadraticCurveTo(15,-66,18,-52);x.fill();x.beginPath();x.moveTo(12,-50);x.quadraticCurveTo(14,-66,20,-77);x.quadraticCurveTo(29,-65,29,-50);x.fill();
      x.restore();x.restore()};
    body(look().rim,-2);body('#120c08',.2);
    // eye and tag
    x.save();x.translate(D.x,floorY+6*s);x.scale(D.d*s,s);x.fillStyle='#9fd8ff';x.globalAlpha=(now%3400)<130?0:.95;x.beginPath();x.arc(75,-117+(D.wait?-4:0),1.9,0,TAU);x.fill();x.fillStyle='#ffcf6b';x.globalAlpha=.9;x.beginPath();x.arc(62,-57,2.6,0,TAU);x.fill();x.restore();x.globalAlpha=1};

  const frame=(now,once)=>{
    if(!once){if(!seen)return;requestAnimationFrame(frame);const gap=(A.busy()||cord.held||cord.kick>.02||flies.length)?14:30;if(now-last<gap)return}
    const dt=once?0:Math.min(50,now-last||16),k=dt/16.7;last=now;const L=look(),dark=1-L.lit;
    swirl*=Math.pow(.985,k);flash*=Math.pow(.93,k);
    bx.clearRect(0,0,w,h);fx.clearRect(0,0,w,h);
    // fireworks, out past the timber
    bx.globalCompositeOperation='lighter';
    rockets=rockets.filter(r=>{const d=r.y-r.ty;r.y-=Math.max(1.2,d*.045)*k;bx.globalAlpha=.8;bx.drawImage(glow(r.c),r.x-4,r.y-4,8,8);if(Math.random()<.5)sparks.push({x:r.x,y:r.y,vx:rnd(-.2,.2),vy:rnd(0,.4),t:0,l:300,c:'#ffcf6b',r:3});
      if(d<4){const n=r.big?90:58,sp=r.big?3.6:2.6;for(let i=0;i<n;i++){const a=rnd(0,TAU),v=sp*Math.sqrt(rnd(.15,1));sparks.push({x:r.x,y:r.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,l:rnd(700,1700),c:Math.random()<.2?'#ffffff':r.c,r:rnd(4,9)})}flash=1;flashC=r.c;sound.thump(r.big?.5:.32);A.onFlash&&A.onFlash(r.c);return false}return true});
    sparks=sparks.filter(s=>(s.t+=dt)<s.l);
    for(const s of sparks){const f=Math.pow(.962,k);s.vx*=f;s.vy=s.vy*f+.028*k;s.x+=s.vx*k;s.y+=s.vy*k;const q=1-s.t/s.l;bx.globalAlpha=q*(q<.4?rnd(.4,1):1);const r=s.r*(.5+q*.6);bx.drawImage(glow(s.c),s.x-r,s.y-r,r*2,r*2)}
    bx.globalCompositeOperation='source-over';
    // dust
    const len=w*.906+h*.423;
    for(const m of motes){const x=m.b?bx:fx;
      const cx=w<800?w*.5:w*.62,dx=m.x-cx,dy=m.y-h*.5;
      m.x+=((Math.sin(now*.00017*m.s+m.p)*5+3+wind*m.s*(1.2-Math.abs(m.y/h-.45)))*.001*m.s+swirl*(-dy*.0011))*dt;
      m.y+=((Math.cos(now*.00013*m.s+m.p*2)*5+1.5-Math.abs(wind)*.12)*.001*m.s+swirl*(dx*.0011-.03))*dt;
      if(m.x>w+6)m.x=-6;if(m.x<-6)m.x=w+6;if(m.y>h+6)m.y=-6;if(m.y<-6)m.y=h+6;
      const t=((m.x-(w<800?0:w*.15)-w/2)*.906+(m.y-h/2)*.423)/len+.5,lit=Math.exp(-(((t-.42)/.13)**2))*(1-m.y/h*.7);
      x.fillStyle=flash>.1&&lit<.6?flashC:L.shaft;x.globalAlpha=m.a*((.12+.88*lit)*(1-dark*.55)+flash*.35)*(.62+.38*Math.sin(now*.0011*m.s+m.p*3));x.beginPath();x.arc(m.x,m.y,m.r,0,TAU);x.fill()}
    // sawdust that has settled, and paw prints in it
    fx.globalAlpha=.35+.65*L.lit;fx.drawImage(bed,0,0,w,h);
    prints=prints.filter(p=>now-p.t<11000);for(const p of prints){fx.globalAlpha=.34*(1-(now-p.t)/11000)*(.4+.6*L.lit);fx.fillStyle='#d9b483';fx.save();fx.translate(p.x,p.y);fx.scale(p.d*.8,.42);for(const[a,b,r]of[[0,0,4.6],[4.6,-5.4,2],[6.6,-1.6,2],[6.6,2.4,2],[4.4,6,2]]){fx.beginPath();fx.arc(a,b,r,0,TAU);fx.fill()}fx.restore()}
    // sprout
    if(plant){plant.t+=dt;const g=Math.min(1,plant.t/2600),e=1-(1-g)**3,H=54*e,sw=Math.sin(now*.0013)*3*e+wind*.25,x=plant.x,y=floorY-4;fx.globalAlpha=.4+.6*L.lit;fx.strokeStyle='#7f9a3c';fx.lineWidth=2.2;fx.lineCap='round';fx.beginPath();fx.moveTo(x,y);fx.quadraticCurveTo(x-6*e,y-H*.5,x+sw,y-H);fx.stroke();
      const leaf=(px,py,a,l,c)=>{fx.save();fx.translate(px,py);fx.rotate(a);fx.fillStyle=c;fx.beginPath();fx.moveTo(0,0);fx.quadraticCurveTo(l*.5,-l*.42,l,0);fx.quadraticCurveTo(l*.5,l*.3,0,0);fx.fill();fx.restore()},u=Math.max(0,(g-.35)/.65),v=1-(1-u)**3;
      leaf(x+sw,y-H,-.55+sw*.02,21*v,'#a9c455');leaf(x+sw,y-H,Math.PI+.5+sw*.02,19*v,'#87a83f');leaf(x-3*e,y-H*.5,-.3,12*Math.max(0,v*1.4-.4),'#93b248')}
    // chips, embers, flakes
    const land=[];chips=chips.filter(c=>{if((c.t+=dt)>=c.l)return false;if(!c.lit&&!c.smoke&&!c.gold&&c.y>=c.z&&c.vy>0){land.push(c);return false}return true});
    for(const c of land)if(bedN<700){bedN++;bedx.globalAlpha=c.a*.8;bedx.fillStyle=c.c;bedx.save();bedx.translate(c.x,c.z);bedx.rotate(rnd(-.5,.5));bedx.fillRect(-c.r,-c.r*.3,c.r*2,c.r*.6);bedx.restore()}
    for(const c of chips){const f=Math.pow(.955,k);c.vx=c.vx*f+(c.lit||c.gold?Math.sin(now*.004+c.y*.05)*.0025*k:0);c.vy=c.vy*f+.0142*c.g*k*(dt/16.7>0?1:0);c.x+=(c.vx+wind*.002)*dt;c.y+=c.vy*dt;c.o+=c.w*dt;const q=1-c.t/c.l;
      if(c.lit){fx.globalCompositeOperation='lighter';fx.globalAlpha=q*rnd(.55,1);const r=c.r*(1+q);fx.drawImage(glow(c.c),c.x-r,c.y-r,r*2,r*2);fx.globalCompositeOperation='source-over';continue}
      if(c.smoke){const r=c.r*(1.6-q);fx.globalAlpha=c.a*q*Math.min(1,(1-q)*5);fx.fillStyle=c.c;fx.beginPath();fx.arc(c.x,c.y,r,0,TAU);fx.fill();continue}
      fx.globalAlpha=Math.min(1,q*1.6)*c.a*(c.gold?.45+.55*Math.abs(Math.sin(c.o*3+now*.006)):1)*(.35+.65*L.lit);fx.fillStyle=c.c;fx.save();fx.translate(c.x,c.y);fx.rotate(c.o);fx.fillRect(-c.r,-c.r*.4,c.r*2,c.r*.8);fx.restore()}
    // the dog
    if(dog){const D=dog;fx.globalAlpha=1;
      if(D.wait>0){D.wait-=dt;if(D.wait<=0){D.wait=0;D.done=true}}
      else{const v=.105*D.s*dt;D.x+=D.d*v;D.ph+=v*.092/D.s;const st=Math.floor(D.ph/Math.PI*2);if(st!==D.step){D.step=st;sound.claw();if(st%4===0)sound.tag();prints.push({x:D.x+D.d*(st%2?34:-44)*D.s,y:floorY+(st%4<2?3:9)*D.s,t:now,d:D.d})}
        if(!D.done&&(D.d>0?D.x>=D.stop:D.x<=D.stop)){D.wait=2300;sound.sniff()}}
      drawDog(fx,D,now);if(D.x<-170*D.s||D.x>w+170*D.s)dog=null}
    // fireflies
    if(flies.length){
      gather=Math.max(0,gather-dt);if(call&&(call.t-=dt)<0)call=null;let live=0;const cx=w<800?w*.5:w*.62,cy=h*.42,R=Math.min(w<800?w*.33:200,h*.2);
      for(const x of[bx,fx])x.globalCompositeOperation='lighter';
      for(const f of flies){if(once)f.a=lamp?0:1;f.a+=((lamp?0:1)-f.a)*.04*k;if(f.a>.02)live++;
        if(gather>0){const[t,u]=HEAD[f.i];f.vx+=((cx+t*R-f.x)*.012-f.vx*.17)*k;f.vy+=((cy+u*R-f.y)*.012-f.vy*.17)*k}
        else{f.vx+=(Math.sin(now*.0006*f.s+f.p*3)*.05-f.vx*.03+wind*.0012)*k;f.vy+=(Math.cos(now*.0005*f.s+f.p*5)*.05-f.vy*.03)*k;
          if(call){const dx=call.x-f.x,dy=call.y-f.y,d=Math.hypot(dx,dy)+30;f.vx+=dx/d*.22*k;f.vy+=dy/d*.22*k}
          if(f.x<10)f.vx+=.1*k;if(f.x>w-10)f.vx-=.1*k;if(f.y<h*.05)f.vy+=.1*k;if(f.y>h*.86)f.vy-=.12*k}
        f.x+=f.vx*k;f.y+=f.vy*k;const pulse=gather>0?.85+.15*Math.sin(now*.005+f.p):Math.max(.08,Math.sin(now*.0016*f.s+f.p*4)),x=f.b&&!(gather>0)?bx:fx,r=(gather>0?6.5:8)*(.75+.35*pulse);
        x.globalAlpha=f.a*pulse;x.drawImage(glow('#c8ff6a'),f.x-r,f.y-r,r*2,r*2)}
      for(const x of[bx,fx])x.globalCompositeOperation='source-over';
      if(!live&&lamp)flies=[]}
    // the light cord, a length of string with a turned wooden pull
    {const P=cord.pts,N=P.length,rest=(cord.len+10)/(N-1);cord.kick*=Math.pow(.97,k);
      for(let i=1;i<N;i++){const p=P[i],vx=(p.x-p.ox)*.985,vy=(p.y-p.oy)*.985;if(Math.abs(vx)+Math.abs(vy)>.15)cord.kick=Math.max(cord.kick,.1);p.ox=p.x;p.oy=p.y;p.x+=vx+wind*.0016*k+Math.sin(now*.0007)*.004;p.y+=vy+.32*k*k}
      const e=P[N-1];if(cord.held){e.x=cord.hx;e.y=cord.hy}
      for(let j=0;j<14;j++){P[0].x=cord.x;P[0].y=-10;for(let i=1;i<N;i++){const a=P[i-1],b=P[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1,m=(d-rest)/d*(cord.held?.5:.5);if(i>1){a.x+=dx*m;a.y+=dy*m}if(!(cord.held&&i===N-1)){b.x-=dx*m;b.y-=dy*m}}}
      fx.globalAlpha=1;fx.strokeStyle=L.lit>.5?'#b39a78':'#7d86a3';fx.lineWidth=1.5;fx.beginPath();fx.moveTo(P[0].x,P[0].y);for(let i=1;i<N;i++)fx.lineTo(P[i].x,P[i].y);fx.stroke();
      const a=Math.atan2(e.y-P[N-2].y,e.x-P[N-2].x)-Math.PI/2;fx.save();fx.translate(e.x,e.y);fx.rotate(a);const g=fx.createLinearGradient(-7,0,8,0),q=L.lit>.5;g.addColorStop(0,q?'#e2ae72':'#8f9cc4');g.addColorStop(.45,q?'#b87a43':'#5b6791');g.addColorStop(1,q?'#4d2c16':'#1f2741');fx.fillStyle=g;
      fx.beginPath();fx.moveTo(-2.4,-3);fx.bezierCurveTo(-3,5,-7.5,9,-7.5,18);fx.bezierCurveTo(-7.5,25,-4,28,0,28);fx.bezierCurveTo(4,28,7.5,25,7.5,18);fx.bezierCurveTo(7.5,9,3,5,2.4,-3);fx.closePath();fx.fill();fx.strokeStyle='#0005';fx.lineWidth=1;fx.beginPath();fx.moveTo(-6.6,13);fx.quadraticCurveTo(0,16,6.6,13);fx.stroke();fx.restore();
      onTick(e.x,e.y,flash,flashC)}
    fx.globalAlpha=bx.globalAlpha=1;
  };
  A.run=()=>{last=performance.now();if(still){frame(4000,true);return}requestAnimationFrame(frame)};
  A.once=()=>frame(performance.now(),true);
  A.show=v=>{const was=seen;seen=v;if(v&&!was&&!still){last=performance.now();requestAnimationFrame(frame)}};
  return A;
};
