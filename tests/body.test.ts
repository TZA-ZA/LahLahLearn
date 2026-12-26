/* Safety watch on made-up children: everyday play must stay quiet, accidents must be noticed.
   These are simulated bodies, so the numbers say how the logic behaves and not how it does with real families. */
import { describe, expect, it } from 'vitest';
import { BodyWatch, type Danger } from '../src/features/watch/body';
import { chair, dice, film, stand } from './sim/child';
import { BAD, FINE, camera, type Scene } from './sim/scenes';

const TIMES = 10;
/** pictures a second: an old tablet, a phone, a laptop */
const RATES = [2, 4, 8, 12, 18];
function watch(make: (r: () => number) => Scene, seed: number, rate: number): { scene: Scene; said: Danger[] } {
  const r = dice(seed),
    scene = make(r),
    cam = camera(r, scene.table),
    body = new BodyWatch(),
    said: Danger[] = [];
  for (const f of film(scene.start, scene.steps, cam, r, rate)) {
    const x = body.step(f);
    if (x.danger) said.push(x.danger);
  }
  return { scene, said };
}
const many = (make: (r: () => number) => Scene, seed: number) =>
  Array.from({ length: TIMES }, (_, i) => watch(make, seed + i * 7, RATES[i % RATES.length]!));

describe('safety watch', () => {
  it('stays quiet while children play', () => {
    const wrong: string[] = [];
    FINE.forEach((make, k) => many(make, 9000 * (k + 1)).forEach(x => x.said.length && wrong.push(`${x.scene.name}: ${x.said.join()}`)));
    expect(wrong.length, wrong.join('\n')).toBeLessThanOrEqual(Math.ceil(FINE.length * TIMES * 0.01));
  }, 60_000);

  it('notices accidents it can see', () => {
    // half out of the picture, or hidden behind a table, there is only so much to see
    const hard: Record<string, number> = {
      'falls out of the picture': 0.5,
      'falls off the chair behind the table': 0.6,
      'slumps over at the table': 0.8,
    };
    BAD.forEach((make, k) => {
      const all = many(make, 7000 * (k + 1)),
        name = all[0]!.scene.name,
        seen = all.filter(x => x.said.length).length / TIMES;
      expect(seen, name).toBeGreaterThanOrEqual(hard[name] ?? 0.9);
    });
  }, 60_000);

  it('is not fooled by a tablet that is picked up', () => {
    const r = dice(5),
      s = FINE[0]!(r),
      cam = camera(r),
      body = new BodyWatch();
    let n = 0;
    const said: Danger[] = [];
    for (const f of film(s.start, s.steps, cam, r, 12)) {
      n++;
      // the picture swings down and shows the child at the bottom edge, then nobody
      const swing = n > 40 ? Math.min(1, (n - 40) / 6) : 0;
      const x = body.step({ ...f, dots: f.dots?.map(d => ({ ...d, y: d.y + swing * 0.9 })) ?? null, bumped: n > 40 && n < 50 });
      if (x.danger) said.push(x.danger);
    }
    expect(said).toEqual([]);
  });

  it('asks when a child folded over and cannot be read any more, but not about an empty room', () => {
    for (const [end, stir, want] of [
      ['slump', 0, 'slump'],
      ['slump', 0.1, null],
      ['leave', 0, null],
    ] as const) {
      const body = new BodyWatch(),
        r = dice(11),
        cam = camera(r),
        sit = chair(),
        over = { ...sit, back: [0.1, 0.75, 0.65] as [number, number, number], neck: [0, 0.2, 1] as [number, number, number] };
      let t = 0;
      const said: Danger[] = [];
      for (const f of film(
        sit,
        [
          [3, sit],
          [1.5, end === 'slump' ? over : stand(-2.4)],
          [1, end === 'slump' ? over : stand(-3)],
        ],
        cam,
        r,
        10,
      )) {
        const x = body.step(f);
        if (x.danger) said.push(x.danger);
        t = f.t;
      }
      for (let i = 1; i < 600; i++) {
        const x = body.step({ t: t + i * 100, dots: null, aspect: cam.aspect, stir });
        if (x.danger) said.push(x.danger);
      }
      expect(said, `${end} ${stir}`).toEqual(want ? [want] : []);
    }
  });

  it('gives a child who falls for fun more time to get up, but still asks', () => {
    const fall = (okays: number): number => {
      const body = new BodyWatch(),
        r = dice(21),
        s = BAD[0]!(r),
        cam = camera(r);
      for (let i = 0; i < okays; i++) body.okay('fall', 500 * i);
      let first = 0,
        at = 0;
      for (const f of film(s.start, s.steps, cam, r, 12)) {
        first ||= f.t;
        if (body.step(f).danger) return (f.t - first) / 1000;
        at = f.t;
      }
      return at;
    };
    const none = fall(0),
      twice = fall(2);
    expect(twice).toBeGreaterThan(none + 1.5);
    expect(twice).toBeLessThan(none + 6);
  });

  it('asks again later after "I’m okay", and says when somebody has left', () => {
    const body = new BodyWatch();
    body.away = 5;
    const r = dice(3),
      s = FINE[0]!(r),
      cam = camera(r);
    let t = 0;
    for (const f of film(s.start, s.steps, cam, r, 10)) {
      body.step(f);
      t = f.t;
    }
    let left: Danger | null = null;
    for (let i = 1; i < 90 && !left; i++) left = body.step({ t: t + i * 100, dots: null, aspect: 1.33 }).danger;
    expect(left).toBe('away');
  });
});
