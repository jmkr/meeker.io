import {ink, cream, gold, white, group, oval, lathe, block, enamel, plinth, fir} from './kit.js';
import {jet, paws} from './jet.js';

export function plate(p) {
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
  paws(sign,.5,.9,.03,.8);
  const pup=jet(p,0,2.16,-.02,.66);
  return t=>{sign.rotation.y=-.14+t*.28;pup.rotation.z=.07-.3*t;pup.rotation.y=-.3+.34*t;pup.position.y=2.16+.15*t;};
}
