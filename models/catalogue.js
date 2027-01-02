import {fossil} from './fossil.js';
import {plate} from './plate.js';
import {plane} from './plane.js';
import {cards} from './cards.js';
import {shop} from './shop.js';
import {gto} from './gto.js';
import {gold, pine, walnut, group, oval, block, enamel, plinth} from './kit.js';
import {jet, paws} from './jet.js';

export const builders = {fossil,plate,plane,cards,shop,gto};
// A new project needs no model code. Jet peeks over a little sign.
function keepsake(p) {
  plinth(p, pine);
  const pup = jet(p, 0, 1.62, -.12, 1.02);
  block(p, walnut, 0, .61, .39, 1.86, 1.15, .34, .07);
  const plaque = enamel(p, 0, .61, .57, 1.72, 1.01, () => {});
  for (const side of [-1,1]) {
    oval(p, gold, side*.75, .61, .59, .04, .04, .023);
  }
  paws(p, .62, 1.2, .42, 1.2);
  const texture = plaque.material.map;
  const {width:w, height:h} = texture.image;
  const ctx = texture.image.getContext('2d');
  function stamp(name) {
    const words = name.match(/[\p{L}\p{N}]+/gu) || [];
    const letters = words.slice(0,2).map(word => Array.from(word)[0]).join('').toUpperCase();
    ctx.fillStyle = '#542919';
    ctx.fillRect(0,0,w,h);
    ctx.strokeStyle = '#c38a50';
    ctx.lineWidth = 5;
    ctx.strokeRect(14,14,w-28,h-28);
    ctx.font = 'italic 286px Fell, Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe2ae';
    ctx.fillText(letters || 'JM',w/2,h*.55,w*.72);
    texture.needsUpdate = true;
  }
  return {stamp,animate(t) {
    pup.rotation.z = .06 - .26*t;
    pup.rotation.y = -.32 + .36*t;
    pup.position.y = 1.62 + .16*t;
  }};
}

// Reuse one sign texture across all entries without a bespoke model.
export function catalogue(scene) {
  const models = new Map();
  return ({model,name}) => {
    const id = typeof model === 'string' && Object.hasOwn(builders,model) ? model : null;
    if (!models.has(id)) {
      const mesh = group(scene);
      const motion = id ? {animate:builders[id](mesh)} : keepsake(mesh);
      models.set(id,{mesh,...motion});
    }
    const item = models.get(id);
    item.stamp?.(name);
    return item;
  };
}
