import {ink, cream, gold, red, white, pi, group, oval, lathe, shape, block, rod, enamel, plinth, fir} from './kit.js';

// Top down on the ridge road. The hood lifts to show the three carburetors.
export function gto(p) {
  plinth(p,0x62666a);
  const blue=0xa6d8ff, chrome=0xdfe3e6, aqua=0x6fc4bb, lean=.5;
  const road=group(p);
  road.rotation.y=lean;
  for(const z of [.98,1.08])block(road,gold,0,.024,z,2.3,.014,.045,.004);
  for(const [x,z,r,h] of [[-.66,-1.06,.56,.92],[.16,-1.1,.62,1.18],[.84,-.98,.5,.9]]){lathe(p,0x5d8192,x,.02+h/2,z,.13,r,h,9);oval(p,0x5d8192,x,h+.01,z,.14,.1,.14);}
  fir(p,-1.3,-.68,.82);fir(p,1.36,-.56,1.02);

  const car=group(p,0,.03,.14);
  car.rotation.y=lean;
  car.scale.setScalar(1.08);
  // Front is -x. A thin slab each side carries the shoulder line and the wheel openings.
  const arch=x=>Array.from({length:11},(_,i)=>[x-.315*Math.cos(i*pi/10),.25+.3*Math.sin(i*pi/10)]);
  const side=[[-1.42,.25],...arch(-.94),...arch(.86),[1.4,.28],[1.5,.44],[1.47,.69],[1.1,.755],[.72,.73],[.3,.675],[-.4,.69],[-1.47,.67],[-1.5,.42]];
  for(const z of [-1,1]){
    shape(car,blue,0,0,z*.455,side,.1,.02);
    rod(car,chrome,.014,[-.56,.235,z*.515],[.48,.235,z*.515]);
    rod(car,chrome,.016,[.22,.59,z*.535],[.36,.59,z*.535]);
    rod(car,ink,.006,[-.34,.64,z*.526],[-.34,.3,z*.526],[.42,.3,z*.526],[.47,.66,z*.526]);
    for(const x of [-.94,.86]){
      lathe(car,ink,x,.27,z*.4,.3,.3,.04).rotation.x=pi/2;
      for(const [c,r,d] of [[ink,.255,.12],[white,.19,.126],[ink,.172,.132],[chrome,.148,.138],[0x777d82,.06,.15]])
        lathe(car,c,x,.262,z*.46,r,r,d,32).rotation.x=pi/2;
    }
    // Stacked headlamps, split grille and tail lamps.
    block(car,chrome,-1.5,.535,z*.41,.07,.25,.14,.02);
    for(const y of [.595,.475])oval(car,cream,-1.535,y,z*.41,.03,.053,.053);
    block(car,ink,-1.475,.535,z*.185,.07,.17,.29,.015);
    block(car,red,1.49,.56,z*.3,.035,.08,.32,.01);
    block(car,cream,.04,.56,z*.17,.3,.16,.27,.05);
    block(car,cream,.17,.74,z*.17,.1,.34,.27,.045).rotation.z=-.16;
  }
  shape(car,blue,0,0,0,[[-1.44,.27],[1.44,.27],[1.47,.69],[1.1,.735],[.86,.72],[.83,.42],[-.34,.42],[-.38,.69],[-.5,.69],[-.52,.36],[-1.3,.36],[-1.32,.64],[-1.44,.63]],.82,.018);
  block(car,cream,.56,.57,0,.16,.26,.76,.05);
  for(const [x,y,r] of [[.72,.755,.1],[.84,.785,.085]])oval(car,white,x,y,0,r,r*.6,.43);
  block(car,ink,-.33,.68,0,.16,.07,.8,.025);
  rod(car,chrome,.021,[-.4,.7,-.44],[-.17,1.03,-.39],[-.17,1.03,.39],[-.4,.7,.44]);
  const rim=Array.from({length:17},(_,i)=>[-.15+.05*Math.sin(i*pi/8),.8+.1*Math.sin(i*pi/8),.19+.105*Math.cos(i*pi/8)]);
  rod(car,0x9a5426,.016,...rim);
  for(const [x,w] of [[-1.545,1.08],[1.53,1.04]])block(car,chrome,x,.345,0,.1,.1,w,.03);
  const tag=enamel(car,-1.602,.335,0,.3,.14,(g,w,h)=>{
    g.fillStyle='#fff0c6';g.fillRect(0,0,w,h);
    g.textAlign='center';g.fillStyle='#153857';g.font='bold 250px Georgia';g.fillText('GTO',w/2,h*.75);
  });
  tag.rotation.y=-pi/2;

  block(car,aqua,-.9,.44,0,.58,.16,.36,.04);
  for(const z of [-1,1])block(car,chrome,-.9,.505,z*.17,.52,.07,.1,.025);
  for(const x of [-1.08,-.9,-.72]){
    block(car,gold,x,.53,0,.09,.06,.1,.01);
    lathe(car,white,x,.575,0,.07,.07,.045,20);
    lathe(car,chrome,x,.602,0,.074,.074,.014,20);
  }
  const hood=group(car,-.47,.685,0);
  block(hood,blue,-.46,0,0,.96,.04,.8,.014);
  block(hood,blue,-.5,.022,0,.86,.035,.2,.014);
  block(hood,ink,-.72,.05,0,.05,.03,.15,.01);
  block(hood,blue,-.61,.052,0,.19,.045,.19,.018);
  return (t,f)=>{
    hood.rotation.z=-.95*t;
    car.position.y=.03+.012*t*Math.abs(Math.sin(f*16*pi));
    car.rotation.x=.012*t*Math.sin(f*24*pi);
  };
}
