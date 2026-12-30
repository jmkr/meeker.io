import {pine, white, pi, group, oval, lathe, shape, plinth} from './kit.js';

export function fossil(p) {
  plinth(p,0x975133);
  for (let i=0;i<3;i++) lathe(p,[0xc47a46,0x9d4b32,0xe1a45e][i],-.12,.115+i*.17,-.19,1.38-i*.18,1.46-i*.18,.19,12);
  const skull=group(p,-.12,1.31,0);
  skull.rotation.y=-.23;
  const bone=0xf6d99c;
  const outline=[[-1.15,.26],[-.79,.87],[-.07,.9],[.37,.65],[1.14,.37],[1.29,.02],[1.21,-.12],[.24,-.085],[-.13,.02],[-.76,-.14],[-1.02,.05]];
  const holes=[[[-.7,.32],[-.62,.62],[-.31,.67],[-.13,.49],[-.21,.21],[-.5,.19]],
    [[.19,.18],[.23,.43],[.61,.25],[.72,.12],[.34,.11]],[[.94,.18],[1.07,.21],[1.13,.09],[.96,.07]]];
  shape(skull,bone,0,0,0,outline,.52,.049,holes);
  const jaw=group(skull,-.82,-.06,0);
  shape(jaw,bone,0,0,0,[[-.09,.09],[.19,-.26],[1.97,-.21],[1.83,-.39],[.18,-.48],[-.14,-.21]],.39,.025);
  for(let i=0;i<9;i++) {
    const x=-.24+i*.17;
    const h=i===4||i===8?.275:.19;
    lathe(skull,white,x,-.09-h/2,.2,.071,0,h,7);
    lathe(jaw,white,x+.82,-.17,.13,0,.058,.16,7);
  }
  for(const side of [-1,1]){
    for(let i=0;i<6;i++){
      const a=pi*i/5;
      const leaf=oval(p,i%2?pine:0x82a54b,side*1.16+Math.cos(a)*.2,.34,.44+i*.05,.12,.43,.076);
      leaf.rotation.z=(a-pi/2)*.84;
    }
    for(let i=0;i<3;i++)lathe(p,i===1?0x46b8bb:0x388a96,side*(.77+.19*i),.39,-.81,.018,.185,.82+i*.22,5).rotation.z=-side*.26;
  }
  for(let i=0;i<8;i++)oval(p, i%2?0xde9756:0x78412d,Math.sin(i*2)*.86,.1,1.06+.23*Math.cos(i*3),.13,.09,.12);
  return t=>{jaw.rotation.z=-.19-.24*t;skull.rotation.z=.095+.09*t;skull.position.y=1.31+.12*t;};
}
