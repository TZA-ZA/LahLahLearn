import { rand } from '../core/helpers.js';
import { S, save, zoneEarned } from '../core/save.js';
import { particle, trailTex } from '../effects/particles.js';
import { questAdd } from './daily.js';
import { giveSticker } from '../rewards/levels.js';
import { sfx } from '../sound/audio.js';
import { addCoins } from '../ui/hud.js';
import { Y_W } from '../world/zones.js';

/* ================= things to find while exploring ================= */
export let peepT = 0;

export function helloAnimal(A) {
  if (!zoneEarned(A.zi)) return;
  if (A.kind === 'duck' && !S.daily.hello[A.id]) sfx('quack');
  if (!S.stickers[A.stk]) giveSticker(A.stk);
  if (S.daily.hello[A.id]) return;
  S.daily.hello[A.id] = 1;
  questAdd('hello', 1);
  addCoins(2);
  save();
  const t = trailTex('t-heart');
  for (let i = 0; i < 3; i++)
    particle(t, A.x + rand(-0.3, 0.3), (A.water ? Y_W : 0) + (A.big ? 7 : 2), A.z + rand(-0.3, 0.3), {
      vy: 1.2,
      life: 1.1,
      s: 0.5,
      s1: 0.3,
      col: '#ffffff',
    });
  sfx('peep', 0.6);
}

export function setPeepT(value) {
  return (peepT = value);
}
