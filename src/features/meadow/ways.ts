/* How the buddy walks by itself: along the paths, round the big tree in the middle and round the road outside. */
import { EXITS, ROAD } from './world';

export interface Pt {
  x: number;
  z: number;
}
/** close round the big tree */
const HUB = 5.4;
/** here the middle ends and the meadow begins */
const EDGE = 28;

const polar = (a: number, r: number): Pt => ({ x: Math.cos(a) * r, z: Math.sin(a) * r });
const turn = (a: number, b: number): number => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** the points of a walk round the middle, without the first one */
function arc(r: number, a: number, b: number): Pt[] {
  const d = turn(a, b),
    n = Math.max(1, Math.ceil(Math.abs(d) / (r > 20 ? 0.17 : 0.9)));
  return Array.from({ length: n }, (_, i) => polar(a + (d * (i + 1)) / n, r));
}
/** the way out that makes the walk shortest: `a` is the angle in the middle, `b` the one outside */
const exit = (a: number, b: number): number =>
  EXITS.reduce((best, e) => {
    const far = (x: number): number => Math.abs(turn(a, x)) * HUB + Math.abs(turn(x, b)) * ROAD;
    return far(e) < far(best) ? e : best;
  });

export function wayTo(from: Pt, to: Pt): Pt[] {
  const r0 = Math.hypot(from.x, from.z),
    r1 = Math.hypot(to.x, to.z),
    a0 = Math.atan2(from.z, from.x),
    a1 = Math.atan2(to.z, to.x);
  // close by there is nothing in between
  if (Math.hypot(from.x - to.x, from.z - to.z) < 7) return [to];
  const hub = (a: number): Pt[] => [...(r0 > HUB + 1 ? [polar(a0, HUB)] : []), ...arc(HUB, a0, a)];
  if (r0 < EDGE && r1 < EDGE) return [...hub(a1), to];
  if (r0 < EDGE) {
    const e = exit(a0, a1);
    return [...hub(e), polar(e, EDGE), polar(e, ROAD), ...arc(ROAD, e, a1), to];
  }
  const road = [polar(a0, ROAD)];
  if (r1 >= EDGE) return [...road, ...arc(ROAD, a0, a1), to];
  const e = exit(a1, a0);
  return [...road, ...arc(ROAD, a0, e), polar(e, EDGE), polar(e, HUB), ...arc(HUB, e, a1), to];
}

/** Points at even steps along a way, for the row of lights on the ground. */
export function along(from: Pt, way: Pt[], step: number, n: number): Pt[] {
  const out: Pt[] = [];
  let at = from,
    left = step;
  for (const p of way) {
    let d = Math.hypot(p.x - at.x, p.z - at.z);
    while (d >= left && out.length < n) {
      const k = left / d;
      at = { x: at.x + (p.x - at.x) * k, z: at.z + (p.z - at.z) * k };
      out.push(at);
      d -= left;
      left = step;
    }
    left -= d;
    at = p;
    if (out.length >= n) break;
  }
  return out;
}

/** Where the buddy stands when the child comes in: on a path beside the big tree, with the next place straight ahead and nothing in between. */
export function startAt(to: Pt): Pt & { yaw: number; face: number } {
  const a = Math.atan2(to.z, to.x),
    from = polar(a + Math.PI / 3, HUB),
    dx = to.x - from.x,
    dz = to.z - from.z;
  return { ...from, yaw: Math.atan2(-dx, -dz), face: Math.atan2(dx, dz) };
}
