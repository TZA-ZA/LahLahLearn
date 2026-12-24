/* Friends inside a 3D scene of the app: draws them, and tells them where this child is. */
import type * as Three from 'three';
import { pixOf } from '../../app/learn/pixels.js';
import { cleanPlace, type Options, type Place, Visitors } from '../../shared/visitors';
import { REACTIONS, room, type Room, watchRoom } from './room';
import { Sender } from './sender';

export interface SceneFriends {
  step(dt: number, t: number, calm: boolean): void;
  places(): { id: string; x: number; z: number }[];
  dispose(): void;
}

export function friendsIn(T: typeof Three, scene: Three.Object3D, place: () => Place, o: Omit<Options, 'pic'>): SceneFriends {
  const v = new Visitors(T, scene, { ...o, pic: e => pixOf(e) as string });
  const out = new Sender();
  let r: Room | null = null,
    off: (() => void) | null = null;
  const sync = () => {
    const now = room();
    if (now !== r) {
      off?.();
      r = now;
      off =
        r?.on(e => {
          if (e.k !== 'msg') return;
          if (e.m.t === 'pos') v.move(e.from, cleanPlace(e.m as unknown as Record<string, unknown>));
          if (e.m.t === 'react') v.react(e.from, REACTIONS[e.m.e]!);
        }) ?? null;
    }
    v.set(r?.others() ?? []);
  };
  const stop = watchRoom(sync);
  sync();
  return {
    step(dt, t, calm) {
      v.step(dt, t, calm);
      if (!r || !r.others().length) return;
      const p = out.tick(dt, place());
      if (p) r.send({ t: 'pos', ...p });
    },
    places: () => v.places(),
    dispose() {
      stop();
      off?.();
      v.dispose();
    },
  };
}
