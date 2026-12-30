import { describe, expect, it } from 'vitest';
import { Overload } from '../src/features/calm/body';
import { at, breathOf, emptying, filling, hugOf, resting } from '../src/features/calm/pace';
import { Burst, learn, type Learned, type Level, Loud, type Sign, Signs, Switches, Taps, wasNeeded } from '../src/features/calm/signs';
import type { Dot } from '../src/features/watch/body';

type Event = [number, (s: Signs, t: number) => void];
/** Plays events in time and says the highest level that was reached, and when. */
function play(events: [number, (s: Signs, t: number) => void][], until: number, s = new Signs()): { level: Level; t: number; why: Sign[] } {
  const list = [...events].sort((a, b) => a[0] - b[0]);
  let best: { level: Level; t: number; why: Sign[] } = { level: 'fine', t: 0, why: [] };
  const rank = { fine: 0, ask: 1, rest: 2 };
  for (let t = 0; t <= until * 1000; t += 100) {
    while (list.length && list[0]![0] * 1000 <= t) list.shift()![1](s, t);
    const v = s.look(t);
    if (rank[v.level] > rank[best.level]) best = { level: v.level, t: t / 1000, why: v.why };
  }
  return best;
}
const visits = (list: [number, string, boolean][]): [number, (s: Signs, t: number) => void][] => {
  const w = new Switches();
  let place = true;
  return list.map(([t, page, isPlace]) => [
    t,
    (s, now) => {
      const by = w.page(now, page, place);
      place = isPlace;
      if (by) s.add(now, 'switch', by);
    },
  ]);
};
const taps = (from: number, to: number, gap: number, what: unknown, fingers = 1): [number, (s: Signs, t: number) => void][] => {
  const w = new Taps(),
    out: [number, (s: Signs, t: number) => void][] = [];
  for (let t = from; t < to; t += gap)
    out.push([
      t,
      (s, now) => {
        const by = w.tap(now, what, fingers);
        if (by) s.add(now, 'taps', by);
      },
    ]);
  return out;
};

describe('noticing that it is getting too much', () => {
  it('leaves a child alone who finds the way quickly and then stays', () => {
    const v = play(visits([[1, 'home', true], [2.2, 'learn', true], [3.4, 'lesson', false], [70, 'learn', true], [71.5, 'home', true], [73, 'play', true], [75, 'game', false]]), 120); // prettier-ignore
    expect(v.level).toBe('fine');
  });
  it('leaves a child alone who looks into three rooms', () => {
    expect(play(visits([[1, 'home', true], [2.4, 'learn', true], [3.8, 'play', true], [5.2, 'make', true], [9, 'draw', false]]), 40).level).toBe('fine'); // prettier-ignore
  });
  it('starts a rest when a child jumps from page to page without staying', () => {
    const v = play(
      visits(Array.from({ length: 10 }, (_, i) => [1 + i * 0.9, 'p' + (i % 4), i % 2 === 0] as [number, string, boolean])),
      20,
    );
    expect(v.level).toBe('rest');
    expect(v.why[0]).toBe('switch');
    expect(v.t).toBeLessThan(8);
  });
  it('notices games that are opened and left again and again', () => {
    const v = play(visits([[1, 'play', true], [4, 'quest', false], [7, 'play', true], [10, 'journey', false], [13, 'play', true], [16, 'memory', false], [18.5, 'play', true], [21, 'draw', false], [24, 'make', true]]), 40); // prettier-ignore
    expect(v.level).not.toBe('fine');
  });
  it('starts a rest when browser tabs are switched again and again, and not after one look somewhere else', () => {
    const hops = (times: number[]): [number, (s: Signs, t: number) => void][] => {
      const w = new Switches();
      return times.flatMap(x => [
        [x, (_: Signs, t: number) => w.hide(t)] as [number, (s: Signs, t: number) => void],
        [x + 1.2, (s: Signs, t: number) => s.add(t, 'switch', w.show(t))] as [number, (s: Signs, t: number) => void],
      ]);
    };
    expect(play(hops([5]), 30).level).toBe('fine');
    expect(play(hops([5, 60, 130]), 200).level).toBe('fine');
    expect(play(hops([5, 8, 11, 14, 17]), 30).level).toBe('rest');
  });
  it('knows quick play from banging', () => {
    // counting ten different ducks, quickly
    const ducks = Array.from({ length: 10 }, (_, i) => taps(1 + i * 0.35, 1.1 + i * 0.35, 1, 'duck' + i)[0]!);
    expect(play(ducks, 10).level).toBe('fine');
    // a double tap on the same button
    expect(play(taps(1, 2, 0.3, 'next'), 10).level).toBe('fine');
    const short = play(taps(1, 3.2, 0.2, null), 20);
    expect(short.level).toBe('ask');
    const long = play(taps(1, 9, 0.2, null), 20);
    expect(long.level).toBe('rest');
    expect(play(taps(1, 6, 0.5, null, 5), 20).level).toBe('rest');
  });
  it('knows a flat hand from a finger, when the screen can tell', () => {
    const w = new Taps(),
      hit = (from: number, n: number, size: number): Event[] =>
        Array.from({ length: n }, (_, i) => [
          from + i * 0.6,
          (s, t) => {
            const by = w.tap(t, 'next' + i, 1, size);
            if (by) s.add(t, 'taps', by);
          },
        ]);
    expect(play(hit(1, 6, 28), 12).level).toBe('fine');
    // one hand that lies on the screen while the child looks
    expect(play(hit(1, 1, 90), 12).level).toBe('fine');
    expect(play(hit(1, 6, 90), 12).level).toBe('rest');
  });
  /** a sign that is measured all the time */
  const held = (sign: Sign, value: number, from: number, to: number): Event[] =>
    Array.from({ length: Math.round((to - from) * 10) }, (_, i) => [from + i * 0.1, (s, t) => s.hold(t, sign, value)]);
  it('asks when a face is upset, and begins by itself when it stays upset', () => {
    // reading a face is the least sure of all signs, so a short moment only leads to a question
    const short = play(held('face', 1, 2, 4), 12);
    expect(short.level).toBe('ask');
    const long = play(held('face', 1, 2, 10), 14);
    expect(long.level).toBe('rest');
    expect(long.t).toBeGreaterThan(5);
    expect(long.t).toBeLessThan(9);
    // before it knows how this face looks when it is relaxed it only asks
    expect(play(held('face', 0.8, 2, 30), 40).level).toBe('ask');
    expect(play(held('face', 0.45, 2, 10), 12).level).toBe('fine');
  });
  it('begins by itself when the child cries', () => {
    const sure = play(held('cry', 1, 2, 5), 12);
    expect(sure).toMatchObject({ level: 'rest', why: ['cry'] });
    expect(sure.t).toBeLessThan(3.5);
    expect(play(held('cry', 0.6, 2, 8), 12).level).toBe('ask');
    expect(play(held('cry', 0.35, 2, 8), 12).level).toBe('fine');
  });
  it('does not ask while a sign is still growing: a question that is taken away again only confuses', () => {
    const grows = [0.3, 0.45, 0.6, 0.72, 0.84, 0.96, 1, 1].flatMap((v, i) => held('cry', v, 2 + i, 3 + i)),
      s = new Signs(),
      seen: Level[] = [];
    let k = 0;
    for (let t = 0; t < 12_000; t += 100) {
      while (grows[k] && grows[k]![0] * 1000 <= t) grows[k++]![1](s, t);
      const { level } = s.look(t);
      if (level !== 'fine' && !seen.includes(level)) seen.push(level);
    }
    expect(seen[0]).toBe('rest');
    // it stops growing: then it asks
    expect(play([...held('cry', 0.4, 2, 3), ...held('cry', 0.65, 3, 9)], 12).level).toBe('ask');
  });
  it('adds up signs that say little alone', () => {
    const cross = held('face', 0.45, 2, 10),
      wrong: Event[] = [3, 5, 7, 9].map(x => [x, (s, t) => s.add(t, 'wrong', 0.34)]);
    expect(play(wrong.slice(0, 2), 20).level).toBe('fine');
    expect(play(wrong, 20).level).toBe('ask');
    expect(play([...cross, ...wrong, ...taps(8, 9.6, 0.2, null)], 20).level).toBe('rest');
    // half sure of the face and half sure of the crying is quite sure
    expect(play([...held('face', 0.8, 2, 6), ...held('cry', 0.6, 2, 6)], 12).level).toBe('rest');
  });
  it('learns from the answers', () => {
    let l = {};
    for (let i = 0; i < 8; i++) l = learn(l, ['taps'], false);
    expect(play(taps(1, 3.2, 0.2, null), 20, new Signs('usual', false, l)).level).toBe('fine');
    expect(play(taps(1, 3.2, 0.2, null), 20, new Signs('early', true)).level).not.toBe('fine');
  });
  it('hears a long cry and not a door or the music of the app', () => {
    const run = (f: (t: number) => number, busy = false): number => {
      const l = new Loud();
      let top = 0;
      for (let t = 0; t < 40_000; t += 40) top = Math.max(top, l.push(t, f(t), busy));
      return top;
    };
    const room = (): number => 0.006 + Math.random() * 0.002;
    expect(run(room)).toBe(0);
    expect(run(t => (t > 20_000 && t < 20_800 ? 0.3 : room()))).toBe(0);
    expect(run(t => (t > 15_000 ? 0.09 + Math.random() * 0.03 : room()), true)).toBe(0);
    // sobs: about one a second, louder and softer
    expect(run(t => (t > 15_000 ? 0.05 + 0.2 * Math.max(0, Math.sin(t / 160)) : room()))).toBeGreaterThan(0.6);
  });
  it('counts many keys at once', () => {
    const b = new Burst(1.6, 14, 0.3);
    let slow = 0;
    for (let t = 0; t < 9000; t += 200) slow += b.hit(t);
    expect(slow).toBe(0);
    let mash = 0;
    for (let t = 0; t < 2000; t += 60) mash += b.hit(20_000 + t);
    expect(mash).toBeGreaterThan(1);
  });
});

/** a child in front of a laptop: shoulders 0.24 wide */
function body(o: { x?: number; y?: number; l?: [number, number]; r?: [number, number] } = {}): Dot[] {
  const x = 0.5 + (o.x ?? 0),
    y = 0.4 + (o.y ?? 0),
    n = (v: number): number => v + (Math.random() - 0.5) * 0.004,
    d: Dot[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 0 })),
    set = (i: number, a: number, b: number): Dot => (d[i] = { x: n(a), y: n(b), visibility: 0.98 });
  set(0, x, y);
  set(7, x + 0.075, y);
  set(8, x - 0.075, y);
  set(11, x + 0.12, y + 0.2);
  set(12, x - 0.12, y + 0.2);
  const [lx, ly] = o.l ?? [x + 0.14, y + 0.5],
    [rx, ry] = o.r ?? [x - 0.14, y + 0.5];
  for (const i of [15, 17, 19]) set(i, lx, ly);
  for (const i of [16, 18, 20]) set(i, rx, ry);
  return d;
}
const watch = (f: (t: number) => Dot[] | null, seconds = 16, step = 66): { ears: boolean; rocking: boolean; hitting: boolean } => {
  const w = new Overload(),
    got = { ears: false, rocking: false, hitting: false };
  for (let t = 0; t < seconds * 1000; t += step) {
    const r = w.step(t, f(t), 4 / 3);
    got.ears ||= r.ears;
    got.rocking ||= r.rocking;
    got.hitting ||= r.hitting;
  }
  return got;
};

describe('what a break that began by itself teaches', () => {
  it('was not needed when the child closes it at once, and was right when the child breathes along', () => {
    expect(wasNeeded('left', 0, 4)).toBe(false);
    expect(wasNeeded('left', 1, 11)).toBe(false);
    expect(wasNeeded('better', 5, 60)).toBe(true);
    expect(wasNeeded('told', 0, 20)).toBe(true);
    expect(wasNeeded('left', 3, 30)).toBe(true);
    // looked at it for a while and left: nobody knows
    expect(wasNeeded('left', 0, 40)).toBe(null);
  });
  it('makes a sign that is often wrong count less, and the others stay as they are', () => {
    let l: Learned = {};
    for (let i = 0; i < 4; i++) l = learn(l, ['switch', 'taps'], false);
    expect(l.switch).toBeLessThan(0.7);
    expect(l.cry).toBeUndefined();
    // a parent knows best, so an answer of a parent counts more
    expect(learn({}, ['face'], false, 2).face).toBeLessThan(learn({}, ['face'], false).face!);
    expect(learn({ face: 0.7 }, ['face'], true, 2).face).toBeGreaterThan(learn({ face: 0.7 }, ['face'], true).face!);
  });
});

describe('what the body says', () => {
  it('sees nothing in a child who sits, writes or waves', () => {
    const none = { ears: false, rocking: false, hitting: false };
    expect(watch(() => body())).toEqual(none);
    expect(watch(t => body({ x: 0.02 * Math.sin(t / 900) }))).toEqual(none);
    expect(watch(t => body({ r: [0.36 + 0.06 * Math.sin(t / 150), 0.42] }))).toEqual(none);
    // scratching the nose once
    expect(watch(t => body(t > 4000 && t < 5200 ? { r: [0.5, 0.42] } : {}))).toEqual(none);
    expect(watch(() => null)).toEqual(none);
  });
  it('sees hands over the ears', () => {
    expect(watch(t => (t > 3000 ? body({ l: [0.585, 0.41], r: [0.415, 0.41] }) : body())).ears).toBe(true);
    // one hand on one ear is a phone or a scratch
    expect(watch(t => (t > 3000 ? body({ l: [0.585, 0.41] }) : body())).ears).toBe(false);
  });
  it('sees rocking back and forth', () => {
    expect(watch(t => body({ x: 0.06 * Math.sin((t / 1000) * 2 * Math.PI * 0.8) })).rocking).toBe(true);
    expect(watch(t => body({ y: 0.06 * Math.sin((t / 1000) * 2 * Math.PI * 0.9) })).rocking).toBe(true);
  });
  it('sees a hand that hits the head again and again', () => {
    expect(watch(t => body({ r: [0.44, 0.4 + 0.4 * Math.abs(Math.sin((t / 1000) * Math.PI * 1.3))] })).hitting).toBe(true);
  });
  it('sees small and quick hits too, also with few pictures a second', () => {
    // far is how far the hand goes back, in widths of the shoulders
    for (const far of [0.7, 0.9, 1.2])
      for (const often of [1, 1.6, 2.3])
        for (const step of often > 2 ? [66, 100] : [66, 100, 150]) {
          const hand = (t: number): number => 0.42 + far * 0.24 * (4 / 3) * (0.5 - 0.5 * Math.cos((t / 1000) * 2 * Math.PI * often)) ** 0.7;
          expect(watch(t => body({ r: [0.42, hand(t)] }), 14, step).hitting, `${far} ${often}/s every ${step} ms`).toBe(true);
        }
  });
  it('knows eating, brushing teeth, combing and clapping from hitting', () => {
    const slow = (t: number, every: number): number => Math.min(1, Math.abs(((t / 1000) % every) - every / 2) / 0.6);
    // a spoon every four seconds, a toothbrush, a comb, clapping hands
    expect(watch(t => body({ r: [0.49, 0.45 + 0.35 * slow(t, 4)] }), 30).hitting).toBe(false);
    expect(watch(t => body({ r: [0.47 + 0.02 * Math.sin(t / 60), 0.46] }), 20).hitting).toBe(false);
    expect(watch(t => body({ r: [0.42, 0.34 + 0.06 * Math.sin(t / 250)] }), 20).hitting).toBe(false);
    expect(
      watch(t => {
        const q = 0.02 + 0.12 * Math.abs(Math.sin(t / 220));
        return body({ l: [0.5 + q, 0.68], r: [0.5 - q, 0.68] });
      }, 20).hitting,
    ).toBe(false);
  });
  it('counts the hits, so that the parents are told when it goes on', () => {
    const w = new Overload(),
      hit = (t: number): Dot[] => body({ r: [0.44, 0.42 + 0.25 * Math.abs(Math.sin((t / 1000) * Math.PI * 1.5))] });
    let few = 0,
      many = 0;
    for (let t = 0; t < 3000; t += 80) few = Math.max(few, w.step(t, hit(t), 4 / 3).hits);
    for (let t = 3000; t < 14_000; t += 80) many = Math.max(many, w.step(t, hit(t), 4 / 3).hits);
    expect(few).toBeGreaterThan(1);
    expect(few).toBeLessThan(7);
    expect(many).toBeGreaterThan(10);
    for (let t = 14_000; t < 30_000; t += 80) many = w.step(t, body(), 4 / 3).hits;
    expect(many).toBe(0);
  });
});

describe('breathing together', () => {
  it('moves like a body: quick at first, then slow, with a short rest at each end', () => {
    for (const f of [filling, (u: number) => 1 - emptying(u)]) {
      expect(f(0)).toBe(0);
      expect(f(1)).toBe(1);
      expect(f(0.95)).toBeGreaterThan(0.995);
      expect(f(0.4)).toBeGreaterThan(0.4);
    }
    // half of the air is gone long before half of the time, and the rest after breathing out is the longer one
    expect(emptying(0.35)).toBeLessThan(0.5);
    expect(emptying(0.87)).toBe(0);
    expect(filling(0.87)).toBeLessThan(1);
  });
  it('tells how far along the picture strip it is', () => {
    const list = [breathOf(0)];
    expect(at(0, list)).toMatchObject({ part: 'in', u: 0, b: 0 });
    expect(at(list[0]!.in + 0.001, list)).toMatchObject({ part: 'out' });
    expect(at(list[0]!.in + 0.001, list).b).toBeGreaterThan(0.99);
    expect(resting(100).over).toBe(false);
  });
  it('gets slower breath by breath, with a longer way out', () => {
    const list = Array.from({ length: 5 }, (_, i) => breathOf(i));
    list.forEach((b, i) => {
      expect(b.out).toBeGreaterThan(b.in);
      if (i) expect(b.in + b.out).toBeGreaterThan(list[i - 1]!.in + list[i - 1]!.out);
    });
    // a child who breathes fast is met near the own speed
    expect(breathOf(0, 34).in + breathOf(0, 34).out).toBeLessThan(5);
    expect(breathOf(4, 34)).toEqual(breathOf(4));
  });
  it('moves without a jump and ends', () => {
    const list = Array.from({ length: 5 }, (_, i) => breathOf(i)),
      all = list.reduce((n, b) => n + b.in + b.out, 0);
    let last = 0;
    for (let s = 0; s < all; s += 0.05) {
      const n = at(s, list);
      expect(Math.abs(n.b - last)).toBeLessThan(0.06);
      last = n.b;
    }
    expect(at(all + 0.1, list)).toMatchObject({ over: true, i: 5 });
    expect(hugOf().in).toBeGreaterThan(3);
  });
});
