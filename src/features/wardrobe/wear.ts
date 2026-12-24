import { progress, save, store } from '../kit/app';
import { itemById, type Slot, type Wear } from '../../shared/outfits';

/** The journey runs in its own frame, so it reads the clothes from here. */
export const WEAR_KEY = 'll.wear';

export function wearing(): Wear {
  const on = progress()?.wear?.on ?? {};
  const out: Wear = {};
  for (const k in on) if (itemById(on[k])) out[k as Slot] = on[k]!;
  return out;
}

export function putOn(slot: Slot, id: string | null): Wear {
  const g = progress();
  if (!g) return {};
  g.wear ??= { on: {}, got: {} };
  if (id) g.wear.on[slot] = id;
  else delete g.wear.on[slot];
  save();
  const now = wearing();
  store.set(WEAR_KEY, now);
  return now;
}

export const stars = (): number => progress()?.pts ?? 0;
