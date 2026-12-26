/* Is the child crying? A sound model on this device (features/kit/ears.ts) says once a second what it hears.
   This file only adds up its answers: one sound can be anything, several seconds of crying are crying. */

/** What was heard in one second, each from 0 to 1. */
export interface Heard {
  cry: number;
  shout: number;
  laugh: number;
}
export interface Answer {
  categoryName: string;
  score: number;
}

/** The names are the model's own. */
const NAMES = {
  cry: ['Crying, sobbing', 'Baby cry, infant cry'],
  // the quiet crying of older children and grown-ups is often called whimpering
  soft: ['Whimper'],
  shout: ['Screaming', 'Shout', 'Yell', 'Children shouting'],
  laugh: ['Laughter', 'Baby laughter', 'Giggle', 'Belly laugh', 'Chuckle, chortle'],
};
/** The model knows 521 sounds. These are the ones that count here. */
export const WANTED = Object.values(NAMES).flat();
/** seconds that are looked at together */
const SPAN = 8;
export function heardIn(list: readonly Answer[]): Heard {
  const most = (names: string[]): number => list.reduce((n, a) => (names.includes(a.categoryName) ? Math.max(n, a.score) : n), 0);
  return { cry: Math.min(1, most(NAMES.cry) + most(NAMES.soft)), shout: most(NAMES.shout), laugh: most(NAMES.laugh) };
}

export class Crying {
  private list: { t: number; dt: number; h: Heard }[] = [];
  /** when it sounded like crying, for a longer look back */
  private cried: { t: number; dt: number }[] = [];

  /** Once a second, or as often as the device can. `null`: it was quiet, there was nothing to listen to. */
  push(t: number, h: Heard | null): void {
    const last = this.list[this.list.length - 1],
      gap = last ? (t - last.t) / 1000 : 1;
    // slow devices answer less often, so each answer stands for more time. After a long gap the tablet was asleep
    this.list.push({ t, dt: gap > 4 ? 1 : gap, h: h ?? { cry: 0, shout: 0, laugh: 0 } });
    this.list = this.list.filter(x => t - x.t < SPAN * 1000);
    if (this.cry >= 0.55) this.cried.push({ t, dt: Math.min(3, gap) });
    this.cried = this.cried.filter(x => t - x.t < 75_000);
  }
  /** It does not stop: more than 40 of the last 75 seconds. Then the grown-ups should know. */
  get long(): boolean {
    return this.cried.reduce((n, x) => n + x.dt, 0) > 40;
  }
  private mean(of: (h: Heard) => number): number {
    return this.list.reduce((n, x) => n + of(x.h) * x.dt, 0) / SPAN;
  }
  /** 0 to 1: how sure it is that somebody has been crying. The limits come from nine hours of recordings, see tests/real/README.md. */
  get cry(): number {
    const v = this.mean(h => Math.max(0, h.cry - h.laugh / 2));
    return Math.min(1, Math.max(0, (v - 0.06) / 0.24));
  }
  /** 0 to 1: is a loud voice an upset one? Laughing, singing, music and a vacuum cleaner are not. */
  get upset(): number {
    const v = this.mean(h => Math.max(0, h.cry + h.shout - h.laugh));
    return Math.min(1, v / 0.12);
  }
}
