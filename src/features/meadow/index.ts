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
import './strings';
import { train } from './train';
import { musicPath } from './tune';
import { cards, EDGE, type Island, LAND, levelOf, type Place } from './world';
export { free, groundOf } from './ground';
export { EDGE, LAND };

export interface Meadow {
  places: { x: number; z: number; name: string; colour: string }[];
  /** the train on the map */
  train(): { x: number; z: number };
  dispose(): void;
}

/** `keep` remembers where the buddy stands before the child goes to another page. */
export function buildMeadow(w: Island, keep: () => void): Meadow {
  const age = levelOf(child()?.age),
    found: { f: Find; isNew: boolean }[] = [];
  let shot: string | null = null;
  const ui = hud();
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
    photoCorner(w, () => {
      shot = w.shot();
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
  w.rt.push((dt, t) => {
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
    for (const p of places) p.step(dt, calm ? t * 0.35 : t, p === now, Math.hypot(p.x - m.x, p.z - m.z));
    at = now;
    rail.step(dt, t, !!at);
    live(dt, t, calm);
    finds.step(dt, t);
  });

  const stageBox = document.getElementById('x3st');
  const off = stageBox ? mountIn(stageBox, ui.el, teardowns as (() => void)[]) : () => undefined;
  return {
    places: places.map(p => ({ x: p.x, z: p.z, name: p.name, colour: p.colour })),
    train: () => ({ x: Math.cos(rail.angle()) * 57.5, z: Math.sin(rail.angle()) * 57.5 }),
    dispose() {
      cards.set(null);
      stage.dispose();
      off();
    },
  };
}
