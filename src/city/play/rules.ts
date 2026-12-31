/* Rules of the road that the city checks: how fast one may drive here, whether a red light was passed, and the side. */
import { along, AIR_ROAD, AIRFIELD, halfOf, HILL_ROAD, ROADS, TOWN, XS, ZS } from '../town/plan';
import { LIGHTS, lightAt } from '../move/traffic';

/** speed limit in km/h, 0 where there is none */
export function limitAt(x: number, z: number): number {
  if (x > AIRFIELD.x0 && x < AIRFIELD.x1 && z > -60 && z < AIRFIELD.z1) return 0;
  if (x < TOWN.x0 && along(AIR_ROAD, x, z).d < 14) return 70;
  if (z < TOWN.z0 && along(HILL_ROAD, x, z).d < 30) return 40;
  if (x > TOWN.x0 && x < TOWN.x1 && z > TOWN.z0 && z < TOWN.z1) return x > -500 && x < -340 && z > -420 && z < -190 ? 30 : 50;
  return 0;
}
/** the crossing with lights that this place belongs to */
export function crossing(x: number, z: number): { x: number; z: number } | null {
  for (const a of XS)
    if (Math.abs(a - x) < 13)
      for (const b of ZS)
        if (Math.abs(b - z) < 13 && LIGHTS.has(`${a},${b}`) && Math.abs(x - a) < halfOf('x', a) + 1 && Math.abs(z - b) < halfOf('z', b) + 1)
          return { x: a, z: b };
  return null;
}
/** true when a car that comes into the crossing now has red */
export const redFor = (c: { x: number; z: number }, turn: number, t: number): boolean =>
  lightAt(c.x, c.z, Math.abs(Math.sin(turn)) > 0.7, t) === 'red';

/** 1 on the left half of the street, -1 on the right half, 0 when it does not matter */
export function sideOf(x: number, z: number, turn: number): -1 | 0 | 1 {
  const sn = Math.sin(turn),
    cs = Math.cos(turn),
    ew = Math.abs(sn) > 0.92,
    ns = Math.abs(cs) > 0.92;
  if (!ew && !ns) return 0;
  for (const r of ROADS) {
    const rew = r.a[1] === r.b[1];
    if (rew !== ew) continue;
    const s = ew ? x : z,
      o = (ew ? z : x) - (ew ? r.a[1] : r.a[0]),
      lo = (ew ? r.a[0] : r.a[1]) + 14,
      hi = (ew ? r.b[0] : r.b[1]) - 14;
    if (s < lo || s > hi || Math.abs(o) > r.half) continue;
    if (Math.abs(o) < 1) return 0;
    // left of the way of driving is (cos, -sin)
    const left = ew ? -sn * o : cs * o;
    return left > 0 ? 1 : -1;
  }
  return 0;
}
