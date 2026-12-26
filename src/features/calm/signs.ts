/* Is it getting too much? Small signs are added up: banging taps, jumping between pages or browser tabs, a shaken tablet,
   mashed keys, wrong answers in a row, and what the camera and microphone helpers notice when a grown-up switched them on.
   One small sign means little. Several together, or one very clear one, mean the child needs a rest.
   Pure logic: no screen and no sensors in here, so every situation can be played through in a test. */

export type Sign = 'switch' | 'taps' | 'shake' | 'keys' | 'scroll' | 'wrong' | 'face' | 'body' | 'breath' | 'loud' | 'cry';
export type When = 'early' | 'usual' | 'late';
export type Level = 'fine' | 'ask' | 'rest';

/** `most` is how far a sign can push by itself (0 to 1), `half` is how many seconds it takes to be half forgotten. */
const RULES: Record<Sign, { most: number; half: number }> = {
  switch: { most: 0.78, half: 14 },
  taps: { most: 0.62, half: 7 },
  shake: { most: 0.72, half: 8 },
  keys: { most: 0.45, half: 7 },
  scroll: { most: 0.4, half: 6 },
  wrong: { most: 0.46, half: 40 },
  // reading a face is the least sure of these, so it asks first. A face that stays upset for some seconds is enough
  face: { most: 0.58, half: 6 },
  body: { most: 0.78, half: 8 },
  breath: { most: 0.55, half: 25 },
  loud: { most: 0.45, half: 8 },
  cry: { most: 0.76, half: 8 },
};
/** From here on it offers a rest, and from here on the rest begins by itself. */
const ASK = 0.42,
  REST = 0.7;
const SHIFT: Record<When, number> = { early: -0.12, usual: 0, late: 0.12 };

export interface Verdict {
  level: Level;
  /** 0 to 1 */
  score: number;
  /** the strongest signs first */
  why: Sign[];
}
export type Learned = Partial<Record<Sign, number>>;

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));

export class Signs {
  private amount: Partial<Record<Sign, number>> = {};
  private at = 0;
  private since = { ask: 0, rest: 0 };
  /** the scores of the last second and a half */
  private scores: { t: number; v: number }[] = [];
  /** since when a sign has been as strong as it can be */
  private full: Partial<Record<Sign, number>> = {};
  constructor(
    public when: When = 'usual',
    /** children with big feelings get their rest a little sooner */
    public soon = false,
    /** what this child's own answers taught us: a sign that was often a false alarm counts less */
    public learned: Learned = {},
  ) {}

  private fade(t: number): void {
    const dt = Math.max(0, (t - this.at) / 1000);
    this.at = Math.max(t, this.at);
    if (!dt) return;
    for (const k of Object.keys(this.amount) as Sign[]) {
      const v = this.amount[k]! * 0.5 ** (dt / RULES[k].half);
      if (v < 0.01) delete this.amount[k];
      else this.amount[k] = v;
    }
  }
  /** something happened: `by` 1 is as much as this sign can be */
  add(t: number, sign: Sign, by: number): void {
    this.fade(t);
    this.amount[sign] = clamp((this.amount[sign] ?? 0) + by, 0, 1.25);
  }
  /** for signs that are measured all the time: goes up at once, comes down slowly */
  hold(t: number, sign: Sign, value: number): void {
    this.fade(t);
    if (value > (this.amount[sign] ?? 0)) this.amount[sign] = clamp(value);
  }
  /** something went well */
  ease(t: number, sign: Sign, by = 0.5): void {
    this.fade(t);
    if (this.amount[sign]) this.amount[sign]! *= 1 - by;
  }
  clear(): void {
    this.amount = {};
    this.full = {};
    this.scores = [];
    this.since = { ask: 0, rest: 0 };
  }

  look(t: number): Verdict {
    this.fade(t);
    for (const k of Object.keys(RULES) as Sign[]) {
      if ((this.amount[k] ?? 0) > 0.9) this.full[k] ??= t;
      else delete this.full[k];
    }
    const parts = (Object.keys(this.amount) as Sign[])
        .map(k => {
          // the same strong sign for several seconds says more than one short burst
          const on = this.full[k] === undefined || RULES[k].half > 20 ? 0 : Math.min(0.18, ((t - this.full[k]!) / 1000) * 0.03);
          return { k, v: clamp(this.amount[k]!) * (RULES[k].most + on) * clamp(this.learned[k] ?? 1, 0.55, 1.15) };
        })
        .sort((a, b) => b.v - a.v),
      score = 1 - parts.reduce((n, p) => n * (1 - Math.min(0.97, p.v)), 1),
      shift = SHIFT[this.when] - (this.soon ? 0.05 : 0),
      over = (limit: number, which: 'ask' | 'rest', wait: number): boolean => {
        if (score < limit + shift) {
          this.since[which] = 0;
          return false;
        }
        this.since[which] ||= t;
        return t - this.since[which] >= wait;
      };
    this.scores = this.scores.filter(x => t - x.t < 1500);
    this.scores.push({ t, v: score });
    // it has to last a moment, so that one wild second is not enough. While a sign still grows, the answer can be "rest" in a
    // second, so there is no question yet
    const grows = score - this.scores[0]!.v > 0.05,
      rest = over(REST, 'rest', 500),
      ask = over(ASK, 'ask', 1500) && !grows;
    return { level: rest ? 'rest' : ask ? 'ask' : 'fine', score, why: parts.filter(p => p.v > 0.12).map(p => p.k) };
  }
}

/** The child said no to a rest, or was glad about it. The signs that led there count less or a little more from now on.
    `weight` 2 is for an answer of a parent. */
export function learn(old: Learned, why: Sign[], good: boolean, weight = 1): Learned {
  const next = { ...old };
  for (const k of why.slice(0, 2)) next[k] = clamp((next[k] ?? 1) * (good ? 1.04 : 0.9) ** weight, 0.55, 1.15);
  return next;
}
/** A break that began by itself: was it the right moment? What the child does with it tells. Null when nobody can know.
    The way out appears after the first breath, about nine seconds in. Leaving before the second one is over means "no, thank you". */
export function wasNeeded(end: 'better' | 'left' | 'told', breaths: number, seconds: number): boolean | null {
  if (end !== 'left' || breaths >= 3) return true;
  return seconds < 18 && breaths < 2 ? false : null;
}

/* ---------- from single events to signs ---------- */

/** Fingers on the screen. Tapping quickly is part of many games, so only taps that lead nowhere count. */
export class Taps {
  private list: { t: number; what: unknown; empty: boolean }[] = [];
  /** Gives how much this tap adds. `what` is the thing that was hit, or null when it was nothing. `fingers` is how many are down,
      `size` how wide the touch is on the screen, where the device tells: a finger is about 25, a flat hand more than 60. */
  tap(t: number, what: unknown, fingers = 1, size = 0): number {
    this.list = this.list.filter(x => t - x.t < 2600);
    const empty = what === null || what === undefined;
    this.list.push({ t, what, empty });
    if (fingers >= 4 || size > 60) return 0.34; // a whole hand
    const none = this.list.filter(x => x.empty).length,
      same = empty ? 0 : this.list.filter(x => x.what === what).length;
    return Math.max(none >= 5 ? 0.17 : 0, same >= 7 ? 0.17 : 0);
  }
}

/** Going from page to page without staying, and hopping between browser tabs or apps. */
export class Switches {
  private last = { t: -1e9, page: '' };
  private hid = -1e9;
  private back = -1e9;
  /** `place` is true for a page that only leads to other pages: home, a room, the menu of a grown-up */
  page(t: number, page: string, wasPlace: boolean): number {
    const stay = (t - this.last.t) / 1000,
      same = page === this.last.page;
    this.last = { t, page };
    if (same) return 0;
    if (stay < 1.7) return 0.16;
    if (wasPlace) return stay < 2.6 ? 0.06 : 0;
    return stay < 4 ? 0.26 : stay < 7 ? 0.18 : 0;
  }
  hide(t: number): void {
    this.hid = t;
  }
  show(t: number): number {
    const away = (t - this.hid) / 1000,
      between = (this.hid - this.back) / 1000;
    this.back = t;
    if (away > 20) return 0;
    return between < 6 ? 0.36 : between < 15 ? 0.24 : 0.1;
  }
}

/** Many keys at once, or the page thrown up and down. */
export class Burst {
  private list: number[] = [];
  constructor(
    private seconds: number,
    private from: number,
    private by: number,
  ) {}
  hit(t: number): number {
    this.list = this.list.filter(x => t - x < this.seconds * 1000);
    this.list.push(t);
    return this.list.length >= this.from ? this.by : 0;
  }
}

/** Loud for a long time: crying or shouting. Works on the loudness of the microphone helper only. */
export class Loud {
  private usual = 0;
  /** how loud this room usually is */
  get room(): number {
    return this.usual;
  }
  private list: { t: number; loud: boolean }[] = [];
  /** 0 to 1. `busy` is true while the app itself plays a sound. */
  push(t: number, v: number, busy = false): number {
    if (busy) return 0;
    this.usual ||= v;
    const loud = v > Math.max(this.usual * 5, 0.045);
    // the room is learned slowly, and much slower while it is loud
    this.usual += (v - this.usual) * (loud ? 0.0004 : 0.004);
    this.list.push({ t, loud });
    while (this.list.length && t - this.list[0]!.t > 9000) this.list.shift();
    if (t - this.list[0]!.t < 5000) return 0;
    const share = this.list.filter(x => x.loud).length / this.list.length;
    return clamp((share - 0.3) / 0.4);
  }
}
