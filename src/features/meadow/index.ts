/* The big meadow around the old island: eight places to play, a train, things to discover, animals, and a photo corner. */
import { calmMotion } from '../../app/core/theme.js';
import { teardowns } from '../../app/core/routes.js';
import { child } from '../kit/app';
import { mountIn } from '../kit/mount';
import { bouncePark } from './bounce';
import { photoCorner, signposts, wildlife } from './extras';
import { farm } from './farm';
import { type Find, hideFinds } from './finds';
import { hopscotch } from './hopscotch';
import { hud } from './Hud';
import { paintPuddles } from './paint';
import { quietGarden } from './quiet';
import { letterSand } from './sand';
import { signStage } from './stage';
import { t } from '../kit/i18n';
import './strings';
import { train } from './train';
import type { Spot } from './view';
import { musicPath } from './tune';
import { cards, EDGE, type Island, LAND, levelOf, type Place } from './world';
export { free, groundOf } from './ground';
export { bigTree, middlePlace } from './middle';
export { sky } from './sky';
export { EDGE, LAND };

export interface Meadow {
  /** where the buddy can walk to by itself */
  spots: Spot[];
  dispose(): void;
}

/** `keep` remembers where the buddy stands before the child goes to another page. */
export function buildMeadow(w: Island, keep: () => void): Meadow {
  const age = levelOf(child()?.age),
    found: { f: Find; isNew: boolean }[] = [];
  let shot: string | null = null;
  const ui = hud(w.moves);
  const stage = signStage(w, 6, keep);
  const places: Place[] = [
    musicPath(w, 0, age),
    hopscotch(w, 1, age),
    farm(w, 2, age),
    letterSand(w, 3, age),
    bouncePark(w, 4, age),
    paintPuddles(w, 5, age),
    stage,
    quietGarden(w, 7),
    photoCorner(w, eye => {
      shot = w.shot(eye);
      ui.photo(shot);
    }),
  ];
  signposts(w, places.slice(0, 8));
  const rail = train(w),
    live = wildlife(w),
    finds = hideFinds(w, (f, isNew) => {
      found.push({ f, isNew });
      ui.found(f, isNew);
    });

  let at: Place | null = null;
  w.rt.push((dt, time) => {
    const calm = calmMotion(),
      m = w.me.position;
    let best: Place | null = null,
      close = Infinity;
    if (!w.carry)
      for (const p of places) {
        const d = Math.hypot(p.x - m.x, p.z - m.z);
        if (d < p.reach + (p === at ? 1.2 : 0) && d < close) {
          close = d;
          best = p;
        }
      }
    if (best !== at) {
      at?.leave?.();
      if (!best) cards.set(null);
    }
    const now = best;
    for (const p of places) p.step(dt, calm ? time * 0.35 : time, p === now, Math.hypot(p.x - m.x, p.z - m.z));
    at = now;
    rail.step(dt, time, !!at);
    live(dt, time, calm);
    finds.step(dt, time);
  });

  const stageBox = document.getElementById('x3st');
  const off = stageBox ? mountIn(stageBox, ui.el, teardowns as (() => void)[]) : () => undefined;
  return {
    spots: [
      ...places.map(p => {
        // stop in front of a place, on the side of the middle
        const k = 1 - 6.2 / Math.hypot(p.x, p.z),
          [x, z] = p.at ?? [p.x * k, p.z * k];
        return { id: p.id, name: p.name, x, z, group: p.id === 'quiet' ? ('rest' as const) : ('play' as const) };
      }),
      { id: 'train', name: t('Little train'), x: 51.4, z: 0, group: 'play' as const },
    ],
    dispose() {
      cards.set(null);
      stage.dispose();
      off();
    },
  };
}
