/* Three ways to practise: a drive around the driving school, a trip through the bay, and rings in the sky. */
import { LEVEL } from '../town/plan';
import type { Gate } from './marks';

export type CourseName = 'drive' | 'boat' | 'fly';
type P = readonly [x: number, z: number, y?: number];
const POINTS: Record<CourseName, readonly P[]> = {
  // always on the left, around two blocks with traffic lights
  drive: [
    [-215, -204.2],
    [-150, -204.2],
    [-122.9, -235],
    [-122.9, -272],
    [-172, -297.1],
    [-300, -297.1],
    [-357.1, -250],
    [-312, -204.2],
  ],
  boat: [
    [672, 452],
    [640, 540],
    [548, 610],
    [430, 640],
    [312, 600],
    [330, 510],
    [440, 470],
    [560, 462],
  ],
  fly: [
    [-1950, 70, 84],
    [-2320, 330, 130],
    [-2060, 790, 165],
    [-1450, 990, 180],
    [-800, 950, 180],
    [-330, 730, 165],
    [-200, 400, 140],
    [-500, 100, 95],
  ],
};
const WIDE: Record<CourseName, number> = { drive: 3.1, boat: 8, fly: 30 };
export function course(name: CourseName): Gate[] {
  const p = POINTS[name];
  return p.map((a, i) => {
    const b = p[Math.max(0, i - 1)]!,
      c = p[Math.min(p.length - 1, i + 1)]!;
    return { x: a[0], z: a[1], y: a[2] ?? (name === 'drive' ? LEVEL : 0), r: WIDE[name], turn: Math.atan2(c[0] - b[0], c[1] - b[1]) };
  });
}
/** corners of the driving course: the arch looks along the street there */
export const AXIS: Record<number, number> = {
  0: Math.PI / 2,
  1: Math.PI / 2,
  2: Math.PI,
  3: Math.PI,
  4: -Math.PI / 2,
  5: -Math.PI / 2,
  6: 0,
  7: Math.PI / 2,
};
export const FOAM: readonly P[] = [
  [606, 575],
  [492, 640],
  [372, 632],
  [318, 552],
  [382, 486],
  [500, 460],
];
/** did a ride go through a gate between two pictures? */
export function passed(g: Gate, a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }, extra = 1.25): boolean {
  const nx = Math.sin(g.turn),
    nz = Math.cos(g.turn),
    d0 = (a.x - g.x) * nx + (a.z - g.z) * nz,
    d1 = (b.x - g.x) * nx + (b.z - g.z) * nz;
  if (d0 > 0 === d1 > 0) return false;
  const t = d0 / (d0 - d1),
    x = a.x + (b.x - a.x) * t - g.x,
    z = a.z + (b.z - a.z) * t - g.z,
    y = a.y + (b.y - a.y) * t - g.y;
  return Math.hypot(x, z, y > 0 ? y : y * 0.6) < g.r * extra;
}
export const starsFor = (faults: number): number => (faults === 0 ? 3 : faults < 3 ? 2 : 1);
