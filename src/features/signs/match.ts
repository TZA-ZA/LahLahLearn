/* Compares a child's hand with the hand shape of a letter or number.
   Points use the MediaPipe order: 0 wrist, 1-4 thumb, 5-8 pointer, 9-12 middle, 13-16 ring, 17-20 little finger.
   Everything is measured against the hand itself, so size, distance from the camera and skin colour do not matter. */

export type P3 = readonly [number, number, number];
export type Hand = readonly P3[];
export type FingerName = 'thumb' | 'pointer' | 'middle' | 'ring' | 'little';
export type Hint =
  | { kind: 'open' | 'bend'; finger: FingerName }
  | { kind: 'touch'; finger: FingerName }
  | { kind: 'apart' | 'together' }
  | { kind: 'thumb' }
  | { kind: 'turn' };

export interface Match {
  /** 0 to 1 */
  score: number;
  ok: boolean;
  /** how well each finger fits, thumb first */
  fingers: number[];
  hint: Hint | null;
}

const NAMES: FingerName[] = ['thumb', 'pointer', 'middle', 'ring', 'little'];
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: P3) => Math.hypot(a[0], a[1], a[2]);
const unit = (a: P3): P3 => {
  const l = len(a) || 1e-9;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (v: number) => Math.max(0, Math.min(1, v));
const angle = (a: P3, b: P3) => (Math.acos(Math.max(-1, Math.min(1, dot(unit(a), unit(b))))) * 180) / Math.PI;

interface Features {
  /** how straight each finger is, 0 curled to 1 straight (thumb left out) */
  open: number[];
  /** how far each finger is raised at the knuckle, 0 folded into the palm to 1 up */
  lift: number[];
  /** thumb tip in the palm's own directions, measured in palm lengths */
  thumb: P3;
  /** distance from the thumb tip to each fingertip, in palm lengths */
  reach: number[];
  /** sideways angle between neighbouring fingers, in degrees */
  gaps: number[];
  /** are pointer and middle finger crossed */
  crossed: number;
  up: P3;
  front: P3;
}

export function features(h: Hand): Features {
  const w = h[0]!;
  const size = len(sub(h[9]!, w)) || 1e-9;
  const up = unit(sub(h[9]!, w));
  const side0 = sub(h[5]!, h[17]!);
  const side = unit(sub(side0, [up[0] * dot(side0, up), up[1] * dot(side0, up), up[2] * dot(side0, up)]));
  const front = cross(side, up);
  const open: number[] = [];
  const lift: number[] = [];
  const dir: number[] = [];
  for (let f = 1; f < 5; f++) {
    const b = 1 + f * 4;
    const [m, p, d, t] = [h[b]!, h[b + 1]!, h[b + 2]!, h[b + 3]!];
    const long = len(sub(p, m)) + len(sub(d, p)) + len(sub(t, d));
    const straight = len(sub(t, m)) / (long || 1e-9);
    open.push(clamp((straight - 0.35) / 0.6));
    lift.push(clamp((dot(unit(sub(p, m)), up) + 0.3) / 1.2));
    const v = sub(t, m); // knuckle to tip: steadier than one short bone
    dir.push((Math.atan2(dot(v, side), dot(v, up)) * 180) / Math.PI);
  }
  const tip = h[4]!;
  const rel = sub(tip, w);
  return {
    open,
    lift,
    thumb: [dot(rel, side) / size, dot(rel, up) / size, dot(rel, front) / size],
    reach: [8, 12, 16, 20].map(i => len(sub(tip, h[i]!)) / size),
    gaps: [dir[0]! - dir[1]!, dir[1]! - dir[2]!, dir[2]! - dir[3]!],
    crossed: dot(sub(h[8]!, h[12]!), side) / size,
    up,
    front,
  };
}

const up = (f: Features, i: number, least: number) => f.open[i]! > least && f.lift[i]! > least;

/** the same hand seen in a mirror, so a left hand can be checked against a right-hand sign */
export const mirror = (h: Hand): Hand => h.map(p => [-p[0], p[1], p[2]] as const);

export function match(user: Hand, target: Hand, easy = 1): Match {
  const u = features(user),
    t = features(target);
  const fingers = [1, 1, 1, 1, 1];
  const wrong: { by: number; hint: Hint }[] = [];
  let worst = 1;

  t.open.forEach((want, i) => {
    const off = u.open[i]! - want,
      rise = u.lift[i]! - t.lift[i]!;
    const curl = clamp(1 - Math.max(0, Math.abs(off) - 0.17 * easy) / 0.3),
      knuckle = clamp(1 - Math.max(0, Math.abs(rise) - 0.2 * easy) / 0.36);
    const fit = Math.min(curl, knuckle);
    fingers[i + 1] = fit;
    worst = Math.min(worst, fit);
    if (fit < 0.72) wrong.push({ by: 1 - fit, hint: { kind: (curl < knuckle ? off : rise) < 0 ? 'open' : 'bend', finger: NAMES[i + 1]! } });
  });

  // thumb: where the tip is, and which fingertip it touches
  const away = len(sub(u.thumb, t.thumb));
  let thumb = clamp(1 - Math.max(0, away - 0.32 * easy) / 0.6);
  const touches = t.reach.map((d, i) => ({ d, i })).filter(x => x.d < 0.3);
  for (const x of touches) {
    const fit = clamp(1 - Math.max(0, u.reach[x.i]! - 0.46 * easy) / 0.42);
    if (fit < 0.7) wrong.push({ by: 1.1 - fit, hint: { kind: 'touch', finger: NAMES[x.i + 1]! } });
    thumb = Math.min(thumb, fit);
  }
  // ...and which fingertips it must stay away from
  t.reach.forEach((d, i) => {
    if (d < 0.65) return;
    const fit = clamp((u.reach[i]! - 0.22) / 0.26);
    if (fit < 0.7) wrong.push({ by: 1 - fit, hint: { kind: 'open', finger: NAMES[i + 1]! } });
    thumb = Math.min(thumb, fit);
  });
  fingers[0] = thumb;
  if (thumb < 0.6 && !touches.length) wrong.push({ by: 1 - thumb, hint: { kind: 'thumb' } });

  // spread only matters between two fingers that are both up
  let spread = 1;
  t.gaps.forEach((want, i) => {
    if (!up(t, i, 0.9) || !up(t, i + 1, 0.9) || !up(u, i, 0.6) || !up(u, i + 1, 0.6)) return;
    const off = u.gaps[i]! - want;
    const fit = clamp(1 - Math.max(0, Math.abs(off) - 9 * easy) / 18);
    spread = Math.min(spread, fit);
    if (fit < 0.55) wrong.push({ by: 0.8 - fit * 0.5, hint: { kind: off > 0 ? 'together' : 'apart' } });
  });
  if (up(t, 0, 0.7) && up(t, 1, 0.7) && t.crossed < -0.02 !== u.crossed < 0.04) spread = Math.min(spread, 0.35);

  // which way the hand points and faces
  const turn = Math.max(clamp(1 - Math.max(0, angle(u.up, t.up) - 32 * easy) / 40), 0);
  const face = clamp(1 - Math.max(0, angle(u.front, t.front) - 48 * easy) / 50);
  const way = Math.min(turn, face);
  if (way < 0.6) wrong.push({ by: 0.95 - way * 0.6, hint: { kind: 'turn' } });

  const shape = (fingers[1]! + fingers[2]! + fingers[3]! + fingers[4]! + fingers[0]! * 1.4) / 5.4;
  const score = shape * (0.55 + 0.45 * worst) * (0.72 + 0.28 * spread) * (0.6 + 0.4 * way);
  wrong.sort((a, b) => b.by - a.by);
  return { score, ok: score > 0.72 && worst > 0.62 && thumb > 0.45 && spread > 0.4 && way > 0.5, fingers, hint: wrong[0]?.hint ?? null };
}

/** try the hand as it is and mirrored: signers may use either hand */
export function matchEither(user: Hand, target: Hand, easy = 1): Match {
  const a = match(user, target, easy),
    b = match(mirror(user), target, easy);
  return b.score > a.score ? b : a;
}
