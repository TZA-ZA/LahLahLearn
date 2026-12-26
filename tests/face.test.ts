/* Reading a face, tested with made-up expression values. The values for the smile are the ones the real model gave for a photo. */
import { describe, expect, it } from 'vitest';
import { FaceReader, type FaceFrame, type FaceReading, type Point, box, pickFace } from '../src/features/watch/face';
import { dice } from './sim/child';

interface Look {
  turn?: number;
  nod?: number;
  eyes?: number;
  shut?: number;
  jaw?: number;
  shapes?: Record<string, number>;
  width?: number;
  x?: number;
  light?: number;
  /** how far the lips are apart, against the width of the mouth */
  open?: number;
  /** from the eyes up to the inner ends of the brows, and how much lower the inner ends are than the outer ones, against the width of the face */
  brow?: number;
  slope?: number;
}
const both = (n: string, v: number) => ({ [n + 'Left']: v, [n + 'Right']: v });
const face = (l: Look): Point[] => {
  const w = l.width ?? 0.24,
    x = l.x ?? 0.5,
    p: Point[] = Array.from({ length: 478 }, () => ({ x, y: 0.5 }));
  Object.assign(p, {
    234: { x: x - w / 2, y: 0.5 },
    454: { x: x + w / 2, y: 0.5 },
    10: { x, y: 0.5 - w * 0.75 },
    152: { x, y: 0.5 + w * 0.75 },
    1: { x, y: 0.53 },
  });
  const gap = 0.3 * (1 - (l.shut ?? 0) * 0.85);
  for (const [a, b, c, d, s] of [
    [159, 145, 33, 133, -1],
    [386, 374, 362, 263, 1],
  ] as const) {
    const ex = x + s * w * 0.22,
      len = w * 0.2;
    p[c] = { x: ex - len / 2, y: 0.46 };
    p[d] = { x: ex + len / 2, y: 0.46 };
    p[a] = { x: ex, y: 0.46 - (gap * len * 1.333) / 2 };
    p[b] = { x: ex, y: 0.46 + (gap * len * 1.333) / 2 };
  }
  // the brows and the mouth. The usual values are the middle of 958 photos of relaxed faces
  const high = w * 1.333,
    inner = 0.46 - (l.brow ?? 0.093) * high,
    outer = inner + (l.slope ?? 0.003) * high,
    lips = ((l.open ?? 0.03) * w * 0.36 * 1.333) / 2;
  Object.assign(p, {
    55: { x: x - w * 0.09, y: inner },
    285: { x: x + w * 0.09, y: inner },
    46: { x: x - w * 0.36, y: outer },
    276: { x: x + w * 0.36, y: outer },
    61: { x: x - w * 0.18, y: 0.62 },
    291: { x: x + w * 0.18, y: 0.62 },
    13: { x, y: 0.62 - lips },
    14: { x, y: 0.62 + lips },
  });
  return p;
};
/** plays looks for some seconds each and returns the readings of the last part */
function play(
  reader: FaceReader,
  parts: [seconds: number, look: Look | ((t: number) => Look) | null][],
  hz = 12,
  seed = 4,
): { all: FaceReading[]; last: FaceReading } {
  const r = dice(seed),
    n = () => (r() + r() + r() - 1.5) * 0.04;
  const clock = reader as unknown as { at?: number };
  let t = clock.at ?? 1000;
  let all: FaceReading[] = [];
  for (const [sec, look] of parts) {
    all = [];
    const from = t;
    while (t - from < sec * 1000) {
      t += 1000 / hz + (r() - 0.5) * 20;
      const l = typeof look === 'function' ? look((t - from) / 1000) : look;
      let f: FaceFrame = { t, face: null, shapes: null, matrix: null, aspect: 4 / 3 };
      if (l) {
        const y = ((l.turn ?? 0) * Math.PI) / 180,
          p = ((l.nod ?? 0) * Math.PI) / 180;
        const s: Record<string, number> = {
          ...both('browDown', 0.12),
          browInnerUp: 0.08,
          ...both('browOuterUp', 0.05),
          ...both('eyeSquint', 0.35),
          ...both('mouthPress', 0.06),
          ...both('mouthFrown', 0.02),
          mouthShrugLower: 0.1,
          ...both('eyeBlink', Math.max(0.12, (l.shut ?? 0) * 0.85)),
          jawOpen: l.jaw ?? 0.03,
          eyeLookOutLeft: Math.max(0, l.eyes ?? 0),
          eyeLookInRight: Math.max(0, l.eyes ?? 0),
          eyeLookOutRight: Math.max(0, -(l.eyes ?? 0)),
          eyeLookInLeft: Math.max(0, -(l.eyes ?? 0)),
          ...l.shapes,
        };
        for (const k in s) s[k] = Math.min(1, Math.max(0, s[k]! + n()));
        const m = [
          Math.cos(y),
          0,
          -Math.sin(y),
          0,
          0,
          Math.cos(p),
          0,
          0,
          Math.sin(y),
          -Math.sin(p),
          Math.cos(y) * Math.cos(p),
          0,
          0,
          0,
          -40,
          1,
        ];
        f = { ...f, face: face(l), shapes: s, matrix: m, light: l.light ?? 120 };
      }
      all.push(reader.step(f));
    }
  }
  clock.at = t;
  return { all, last: all[all.length - 1]! };
}
const ready = (hz = 12): FaceReader => {
  const r = new FaceReader();
  const { last } = play(r, [[9, {}]], hz);
  expect(last.learned).toBe(1);
  return r;
};

// the numbers below are typical values from photos of angry, surprised and laughing people
const scream: Look = {
    open: 0.36,
    brow: 0.062,
    slope: -0.03,
    jaw: 0.25,
    shapes: { ...both('mouthSmile', 0.46), ...both('mouthLowerDown', 0.4), ...both('eyeSquint', 0.6), ...both('browDown', 0.24) },
  },
  wow: Look = { open: 0.36, brow: 0.115, slope: 0.018, jaw: 0.35, shapes: { browInnerUp: 0.55, ...both('browOuterUp', 0.55) } },
  laugh: Look = { open: 0.3, brow: 0.086, slope: -0.002, jaw: 0.3, shapes: { ...both('mouthSmile', 0.8), ...both('eyeSquint', 0.6) } };

describe('reading a face', () => {
  it('gets to know a relaxed face, and does not learn from a grin', () => {
    const r = new FaceReader();
    expect(play(r, [[8, { shapes: both('mouthSmile', 0.8) }]]).last.learned).toBeLessThan(0.1);
    const { last } = play(r, [[6.5, {}]]);
    expect(last.learned).toBe(1);
    expect(play(r, [[2, {}]]).last.feeling).toBe('calm');
  });

  it('counts blinks and does not call them sleepy or looking away', () => {
    const r = ready();
    const { all, last } = play(r, [[40, t => ({ shut: t % 3 < 0.22 ? 1 : 0 })]], 15);
    expect(last.blinks).toBeGreaterThan(14);
    expect(last.blinks).toBeLessThan(27);
    expect(last.tired).toBe(false);
    expect(all.filter(x => !x.looking).length / all.length).toBeLessThan(0.03);
  });

  it('notices heavy eyes, and that they are awake again', () => {
    const r = ready();
    expect(play(r, [[25, t => ({ shut: t % 2 < 0.9 ? 1 : 0 })]]).last.tired).toBe(true);
    expect(play(r, [[80, {}]]).last.tired).toBe(false);
  });

  it('tells a yawn from talking', () => {
    const r = ready();
    const talk = play(r, [[20, t => ({ jaw: 0.25 + 0.22 * Math.sin(t * 24) })]], 25);
    expect(talk.last.yawns).toBe(0);
    expect(talk.all.filter(x => x.talking).length / talk.all.length).toBeGreaterThan(0.7);
    const yawn = (t: number): Look => ({ jaw: t < 0.8 ? t : t < 3 ? 0.75 : 0.05 });
    expect(play(r, [[5, yawn]]).last.yawns).toBe(1);
    const two = play(r, [[5, yawn]]).last;
    expect(two.yawns).toBe(2);
    expect(two.tired).toBe(true);
  });

  it('knows when the child looks at the screen', () => {
    const r = ready();
    expect(play(r, [[2, { turn: 38 }]]).last.looking).toBe(false);
    expect(play(r, [[1.5, {}]]).last.looking).toBe(true);
    // a short glance
    expect(play(r, [[0.4, { turn: 38 }]]).last.looking).toBe(true);
    play(r, [[1, {}]]);
    // the nose points away and the eyes come back to the screen
    expect(play(r, [[2, { turn: 28, eyes: -0.6 }]]).last.looking).toBe(true);
    expect(play(r, [[2, { turn: 14, eyes: 0.7 }]]).last.looking).toBe(false);
    expect(play(r, [[2, null]]).last.here).toBe(false);
  });

  it('gives the same share on a slow tablet and a fast laptop', () => {
    const shares = [5, 12, 28].map(hz => play(ready(hz), [[40, t => ({ turn: t % 10 < 4 ? 40 : 0 })]], hz).last.focus!);
    for (const s of shares) expect(Math.abs(s - 0.6)).toBeLessThan(0.1);
  });

  it('sees a smile as happy, also when it pulls the brows', () => {
    const r = ready();
    const { last } = play(r, [
      [4, { jaw: 0.13, shapes: { ...both('mouthSmile', 0.93), ...both('browDown', 0.8), ...both('eyeSquint', 0.72) } }],
    ]);
    expect(last.feeling).toBe('happy');
    expect(last.scores.calm).toBeGreaterThan(0.8);
    const laugh = play(r, [
      [5, { jaw: 0.6, shapes: { ...both('mouthSmile', 0.9), ...both('eyeSquint', 0.85), ...both('browDown', 0.6) } }],
    ]).last;
    expect(laugh.feeling).toBe('happy');
    expect(laugh.upset).toBe(false);
  });

  it('tells thinking hard from being cross', () => {
    const r = ready();
    const think = play(r, [[12, { shapes: both('browDown', 0.62) }]]).last;
    expect(think.feeling).toBe('thinking');
    expect(think.upset).toBe(false);
    play(r, [[5, {}]]);
    const cross = play(r, [[3, { shapes: { ...both('browDown', 0.7), ...both('mouthPress', 0.6), ...both('noseSneer', 0.35) } }]]).last;
    expect(cross.feeling).toBe('frustrated');
    expect(
      play(r, [[9, { shapes: { ...both('browDown', 0.7), ...both('mouthPress', 0.6), ...both('noseSneer', 0.35) } }]]).last.upset,
    ).toBe(true);
  });

  it('notices crying with an open mouth, and a sad face', () => {
    const r = ready();
    const cry = play(r, [
      [5, { ...scream, jaw: 0.6, shapes: { ...both('eyeSquint', 0.9), ...both('browDown', 0.55), ...both('mouthStretch', 0.5) } }],
    ]).last;
    expect(cry.feeling).toBe('upset');
    const s = ready();
    expect(play(s, [[4, { shapes: { browInnerUp: 0.7, ...both('mouthFrown', 0.4), mouthShrugLower: 0.6 } }]]).last.feeling).toBe('sad');
  });

  it('sees that a face screams, also when the teeth look like a smile to the model', () => {
    const r = ready(),
      { last } = play(r, [[5, scream]]);
    expect(last.feeling).toBe('upset');
    expect(last.upset).toBe(true);
    expect(play(r, [[14, {}]]).last.upset).toBe(false);
  });
  it('does not take surprise or a loud laugh for being upset', () => {
    const a = play(ready(), [[10, wow]]);
    expect(a.all.some(x => x.upset)).toBe(false);
    expect(a.last.feeling).toBe('surprised');
    const b = play(ready(), [[10, laugh]]);
    expect(b.all.some(x => x.upset)).toBe(false);
    expect(b.last.feeling).toBe('happy');
    // singing: the mouth opens wide and closes again
    const c = play(ready(), [[14, t => ({ open: 0.2 + 0.2 * Math.sin(t * 7), jaw: 0.2 + 0.18 * Math.sin(t * 7) })]], 15);
    expect(c.all.some(x => x.upset)).toBe(false);
  });
  it('does not learn a face that is upset from the first moment', () => {
    const r = new FaceReader(),
      { last } = play(r, [[9, scream]]);
    expect(last.upset).toBe(true);
    expect(last.learned).toBeLessThan(0.2);
    expect(play(r, [[16, {}]]).last).toMatchObject({ learned: 1, upset: false, feeling: 'calm' });
  });

  it('gets to know a child whose mouth is always a little open', () => {
    const { last } = play(new FaceReader(), [[32, { open: 0.24, brow: 0.068, slope: -0.02, jaw: 0.12 }]]);
    expect(last).toMatchObject({ learned: 1, upset: false });
  });

  it('says what would help the picture', () => {
    const tip = (l: Look) => play(new FaceReader(), [[1, l]]).last.tip;
    expect(tip({ width: 0.08 })).toBe('closer');
    expect(tip({ width: 0.7 })).toBe('back');
    expect(tip({ light: 14 })).toBe('light');
    expect(tip({ x: 0.1 })).toBe('edge');
    expect(tip({ turn: 60 })).toBe('turn');
    expect(tip({})).toBe(null);
  });

  it('stays with the same child when somebody leans in', () => {
    const child = face({ x: 0.4, width: 0.2 }),
      parent = face({ x: 0.8, width: 0.3 });
    expect(pickFace([child, parent], null)).toBe(1);
    expect(pickFace([parent, child], box(child))).toBe(1);
    expect(pickFace([], null)).toBe(-1);
  });
});
