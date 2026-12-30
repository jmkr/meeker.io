import {ink, gold, red, walnut, white, pi, group, oval, lathe, rod, plinth} from './kit.js';
import {jet} from './jet.js';

export function plane(p) {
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
  jet(craft,.02,.62,0,.62).rotation.y=-.95;
  rod(craft,red,.057,[.18,.31,0],[.43,.39,0],[.72,.38,0],[.91,.49,0]);
  craft.rotation.y=.63;
  return (t,f)=>{craft.rotation.z=-.115-.14*t;craft.rotation.x=.15+.46*t;craft.position.y=1.4+.19*t;prop.rotation.x=.42+f*8*pi;clouds.rotation.y=t*.27;};
}
