/* Friends who travel along. The app sends who they are and where they walk; this side only draws them. */
import { pixOf } from '../../app/learn/pixels.js';
import { Sender } from '../../features/together/sender';
import { cleanPlace, Visitors } from '../../shared/visitors';
import { REDUCED } from '../core/helpers.js';
import { emit } from '../core/save.js';
import { scene, T, W } from '../three/core.js';
import { MASCOT } from '../characters/buddy.js';
import { terrainH } from '../world/zones.js';
import { PL } from './player.js';

let visitors = null,
  company = 0;

export const friendPlaces = () => (visitors ? visitors.places() : []);

export function setupFriends() {
  if (window.parent === window) return;
  const out = new Sender();
  visitors = new Visitors(T, scene, {
    srgb: true,
    pic: e => '../' + pixOf(e),
    finish: o => o.traverse(m => m.isMesh && m.material && !m.material.transparent && (m.castShadow = true)),
    scaleOf: k => MASCOT['b-' + k].sc || 1,
  });
  addEventListener('message', e => {
    const d = e.data;
    if (!d || d.source !== 'lahlah-app' || e.source !== window.parent || e.origin !== location.origin) return;
    if (d.type === 'friends' && Array.isArray(d.list)) {
      visitors.set(d.list.slice(0, 4));
      company = d.list.length;
    }
    if (d.type === 'friend-place' && d.place) {
      const p = cleanPlace(d.place);
      // a computer friend does not know how high the ground is
      if (typeof d.place.y !== 'number') p.y = Math.max(0, terrainH(p.x, p.z));
      visitors.move(String(d.id), p);
    }
    if (d.type === 'friend-react') visitors.react(String(d.id), String(d.emoji));
  });
  W.anims.push((dt, t) => {
    visitors.step(dt, t, REDUCED);
    if (!company || !PL) return;
    const p = out.tick(dt, { x: PL.x, y: PL.y, z: PL.z, h: PL.head, go: Math.hypot(PL.vx, PL.vz) > 0.4 });
    if (p) emit('my-place', { place: p });
  });
  emit('friends-ready');
}
