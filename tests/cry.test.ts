/* Hearing that a child cries. A sound model says every second what it hears (see tests/real/README.md for the recordings). */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { Crying, type Heard, heardIn } from '../src/features/calm/cry';

/** from here on a calm break begins by itself (see signs.ts), and from `ASK` on there is a question */
const SURE = 0.92,
  ASK = 0.55,
  quiet: Heard = { cry: 0, shout: 0, laugh: 0 },
  sobs = [0.7, 0.35, 0.05, 0.6, 0.5, 0.1, 0.75, 0.4];
/** One answer a second, `null` when there was nothing to hear. Gives what it thought after each second. */
function after(list: (Partial<Heard> | null)[], c = new Crying(), from = 0): number[] {
  return list.map((h, i) => {
    c.push((from + i) * 1000, h && { ...quiet, ...h });
    return c.cry;
  });
}
const times = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));

describe('crying', () => {
  it('is known after a few seconds, with the breaths between the sobs', () => {
    const x = after(times(12, i => ({ cry: sobs[i % sobs.length]! })));
    expect(x[0]).toBeLessThan(0.3);
    expect(x.findIndex(v => v >= SURE)).toBeGreaterThan(1);
    expect(x.findIndex(v => v >= SURE)).toBeLessThan(6);
  });
  it('is not one short sound', () => {
    expect(Math.max(...after([null, { cry: 0.95 }, null, null, null, null]))).toBeLessThan(ASK);
  });
  it('is over soon after it stops', () => {
    const c = new Crying();
    after(
      times(10, () => ({ cry: 0.8 })),
      c,
    );
    expect(c.cry).toBe(1);
    expect(after([null, null, null, null, null, null, null, null], c, 10).pop()).toBe(0);
  });
  it('is not laughing, even when the model is not sure', () => {
    expect(Math.max(...after(times(12, () => ({ cry: 0.22, laugh: 0.5 }))))).toBeLessThan(0.1);
  });
  it('is known on slow devices too, where an answer comes every two or three seconds', () => {
    const c = new Crying();
    for (let s = 0; s < 14; s += 2.5) c.push(s * 1000, { ...quiet, cry: 0.45 });
    expect(c.cry).toBeGreaterThanOrEqual(SURE);
  });
  it('does not count a long gap as crying', () => {
    const c = new Crying();
    c.push(0, { ...quiet, cry: 0.9 });
    // the tablet slept in between
    c.push(60_000, { ...quiet, cry: 0.9 });
    expect(c.cry).toBeLessThan(0.75);
  });
});

describe('crying that does not stop', () => {
  /** `on` seconds of crying, then `off` seconds of nothing, again and again */
  const long = (seconds: number, on = 1, off = 0): number => {
    const c = new Crying();
    for (let i = 0; i < seconds; i++) {
      c.push(i * 1000, i % (on + off) < on ? { ...quiet, cry: sobs[i % sobs.length]! } : null);
      if (c.long) return i;
    }
    return Infinity;
  };
  it('is told after about a minute, also with pauses', () => {
    expect(long(100)).toBeGreaterThan(40);
    expect(long(100)).toBeLessThan(65);
    expect(long(150, 20, 8)).toBeLessThan(90);
  });
  it('is not a short cry, and not one cry now and then', () => {
    expect(long(25)).toBe(Infinity);
    expect(long(600, 10, 50)).toBe(Infinity);
  });
});

describe('a loud voice', () => {
  it('is upset when it cries or screams, not when it laughs, talks or sings', () => {
    const upset = (h: Partial<Heard>): number => {
      const c = new Crying();
      after(
        times(8, () => h),
        c,
      );
      return c.upset;
    };
    expect(upset({ shout: 0.4 })).toBe(1);
    expect(upset({ cry: 0.3 })).toBe(1);
    expect(upset({})).toBe(0);
    expect(upset({ laugh: 0.6, shout: 0.1 })).toBeLessThan(0.2);
  });
});

describe('the answers of the model', () => {
  it('are put together: every kind of crying, of shouting and of laughing', () => {
    const say = (o: Record<string, number>): Heard =>
      heardIn(Object.entries({ Speech: 0.4, Music: 0.2, ...o }).map(([categoryName, score]) => ({ categoryName, score })));
    expect(say({})).toEqual(quiet);
    expect(say({ 'Crying, sobbing': 0.5, 'Baby cry, infant cry': 0.3 }).cry).toBeCloseTo(0.5);
    expect(say({ 'Crying, sobbing': 0.3, Whimper: 0.4 }).cry).toBeCloseTo(0.7);
    expect(say({ 'Baby cry, infant cry': 0.9, Whimper: 0.4 }).cry).toBe(1);
    expect(say({ Screaming: 0.6, Shout: 0.2 }).shout).toBeCloseTo(0.6);
    expect(say({ 'Children shouting': 0.3 }).shout).toBeCloseTo(0.3);
    expect(say({ Giggle: 0.3, Laughter: 0.8 }).laugh).toBeCloseTo(0.8);
    // a dog that whines is not a child
    expect(say({ 'Whimper (dog)': 0.9 }).cry).toBe(0);
  });
});

describe('real recordings', () => {
  type Clip = [name: string, seconds: [cry: number, shout: number, laugh: number][]];
  const clips = JSON.parse(gunzipSync(readFileSync('tests/real/heard.json.gz')).toString()) as Clip[],
    top = (list: Clip[]): number => {
      const c = new Crying();
      let t = 0,
        most = 0;
      for (const [, s] of list)
        for (const [cry, shout, laugh] of s) {
          c.push((t += 1000), { cry: cry / 100, shout: shout / 100, laugh: laugh / 100 });
          most = Math.max(most, c.cry);
        }
      return most;
    };
  it('of crying babies are heard, most of the time', () => {
    const babies = clips.filter(c => c[0] === 'crying_baby');
    expect(babies.length).toBe(40);
    // five seconds are short, so each one is played three times
    expect(babies.filter(c => top([c, c, c]) >= SURE).length).toBeGreaterThanOrEqual(33);
  });
  it('of 49 other sounds are not taken for crying', () => {
    const by = new Map<string, Clip[]>();
    for (const c of clips) if (c[0] !== 'crying_baby') by.set(c[0], [...(by.get(c[0]) ?? []), c]);
    expect(by.size).toBe(49);
    // a minute of the same kind of sound at a time
    const sure: string[] = [],
      maybe: string[] = [];
    let minutes = 0;
    for (const [name, list] of by)
      for (let i = 0; i + 12 <= list.length; i += 12) {
        minutes++;
        const x = top(list.slice(i, i + 12));
        if (x >= SURE) sure.push(name);
        if (x >= ASK) maybe.push(name);
      }
    expect(minutes).toBe(147);
    // only a minute of nothing but meowing cats can fool it
    expect(sure.filter(n => n !== 'cat')).toEqual([]);
    expect(sure.length).toBeLessThanOrEqual(1);
    expect(maybe.length, maybe.join()).toBeLessThanOrEqual(5);
  });
});
