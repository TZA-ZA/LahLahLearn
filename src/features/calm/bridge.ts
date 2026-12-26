/* The way into the calm corner for the rest of the app. The corner itself is only fetched when it is needed. */
import { progress, save, today } from '../kit/app';
import type { Sign } from './signs';

export type Reason = Sign | 'tired';
export interface Opening {
  /** it began by itself */
  auto?: boolean;
  why?: Reason[];
}

export function openCalm(how: Opening = {}): void {
  void import('./open').then(m => m.open(how)).catch(() => undefined);
}

/** Somebody tapped the heart: the break is counted, then it opens. */
export function startCalm(): void {
  const g = progress() as { breaks?: number } | null;
  if (g) {
    g.breaks = (g.breaks ?? 0) + 1;
    (today() as { breaks: number }).breaks++;
    save();
  }
  openCalm();
}

interface Watcher {
  feel(sign: Sign, by: number): void;
  sense(sign: Sign, value: number): void;
  goesWell(): void;
  offer(kind: 'tired' | 'focus'): void;
}
let watcher: Watcher | null = null;
/** watcher.ts says hello when it starts. */
export const ready = (w: Watcher): void => {
  watcher = w;
};
/** Something happened that can mean "this is too much". `by` 1 is as strong as this sign gets. */
export const feel = (sign: Sign, by: number): void => watcher?.feel(sign, by);
/** For the helpers, which measure all the time: how strong the sign is right now, 0 to 1. */
export const sense = (sign: Sign, value: number): void => watcher?.sense(sign, value);
/** A right answer, a finished lesson: it is going well. */
export const goesWell = (): void => watcher?.goesWell();
/** The child looks sleepy or is far away with the thoughts. */
export const offer = (kind: 'tired' | 'focus'): void => watcher?.offer(kind);
