import {ink, cream, gold, red, pine, sky, group, oval, block, enamel, plinth, fir} from './kit.js';

export function shop(p) {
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
