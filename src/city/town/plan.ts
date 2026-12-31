/* The map of the town, in metres: x goes east, z goes south to the sea, y goes up and the sea is at 0.
   Only numbers live here, so that the drawing, the traffic, the map on the phone and the tests all use the same town. */
import { clamp, noise, smooth } from '../engine/maths';

/** height of the streets */
export const LEVEL = 4;
export const KERB = 0.15;
/** streets from north to south, and from west to east */
export const XS = [-720, -600, -480, -360, -240, -120, 0, 120, 240, 360, 510, 630, 750] as const;
export const ZS = [-600, -500, -400, -300, -200, -100, 0, 100, 200, 290] as const;
export const TOWN = { x0: -760, x1: 790, z0: -640, z1: 304 } as const;

export type Kind = 'street' | 'avenue' | 'coast' | 'hill';
export interface Road {
  a: readonly [number, number];
  b: readonly [number, number];
  /** half the width between the kerbs */
  half: number;
  kind: Kind;
  /** a bridge over the river */
  bridge?: boolean;
}
const WIDE_X = new Set<number>([0, 360]),
  WIDE_Z = new Set<number>([-200, 290]);
export const halfOf = (axis: 'x' | 'z', at: number): number => ((axis === 'x' ? WIDE_X : WIDE_Z).has(at) ? 8.5 : 6);

/** places where a street is left out, because something big stands there */
const gone = (ax: number, az: number, bx: number, bz: number): boolean => {
  const mx = (ax + bx) / 2,
    mz = (az + bz) / 2;
  // the park
  if (mx > -240 && mx < 0 && mz > -600 && mz < -400) return true;
  // the school and its field
  if (mx > -480 && mx < -360 && mz > -400 && mz < -200) return true;
  // the river has four bridges
  if (mx > 360 && mx < 510) return !BRIDGES.includes(az);
  return false;
};
export const BRIDGES: readonly number[] = [-400, -200, 0, 290];

export const ROADS: readonly Road[] = (() => {
  const out: Road[] = [];
  XS.forEach((x, i) =>
    ZS.forEach((z, j) => {
      const x2 = XS[i + 1],
        z2 = ZS[j + 1];
      if (x2 !== undefined && !gone(x, z, x2, z))
        out.push({
          a: [x, z],
          b: [x2, z],
          half: halfOf('z', z),
          kind: z === 290 ? 'coast' : WIDE_Z.has(z) ? 'avenue' : 'street',
          ...(x === 360 ? { bridge: true } : {}),
        });
      if (z2 !== undefined && !gone(x, z, x, z2))
        out.push({ a: [x, z], b: [x, z2], half: halfOf('x', x), kind: WIDE_X.has(x) ? 'avenue' : 'street' });
    }),
  );
  return out;
})();

/** roads that follow the land: to the airport, and up to the lookout */
export const AIR_ROAD: readonly (readonly [number, number])[] = [
  [-720, -100],
  [-800, -102],
  [-880, -122],
  [-980, -138],
  [-1120, -140],
  [-1260, -140],
  [-1400, -140],
];
export const HILL_ROAD: readonly (readonly [number, number])[] = [
  [120, -600],
  [122, -660],
  [150, -720],
  [215, -752],
  [270, -790],
  [262, -850],
  [196, -880],
  [120, -884],
  [52, -910],
  [34, -968],
  [78, -1016],
  [150, -1030],
  [216, -1046],
  [246, -1096],
  [214, -1144],
  [150, -1160],
];
export const LOOKOUT = [140, -1166] as const;

export const RUNWAY = { x0: -1780, x1: -920, z: 70, half: 18 } as const;
export const AIRFIELD = { x0: -1840, x1: -870, z0: -170, z1: 130 } as const;
export const TERMINAL = { x: -1260, z: -96, w: 120, d: 34 } as const;
export const PARK = { x0: -234, x1: -6, z0: -594, z1: -406 } as const;
export const LAKE = { x: -128, z: -496, rx: 62, rz: 40, y: 3.35 } as const;
export const SCHOOL = { x0: -474, x1: -366, z0: -394, z1: -209 } as const;
export const PIERS = [
  { x: 552, z0: 304, z1: 402, half: 2.4 },
  { x: 606, z0: 304, z1: 402, half: 2.4 },
  { x: 660, z0: 304, z1: 402, half: 2.4 },
] as const;
export const PIER_Y = 1.7;
export const ISLANDS = [
  { x: 260, z: 1500, r: 210, h: 46 },
  { x: -980, z: 1240, r: 260, h: 74 },
  { x: 1380, z: 1080, r: 300, h: 105 },
  { x: -240, z: 2250, r: 340, h: 88 },
  { x: 2350, z: 1900, r: 460, h: 160 },
  { x: -2300, z: 1750, r: 420, h: 140 },
] as const;

export const riverAt = (z: number): number => 435 + Math.sin(z / 150) * 9;
export const RIVER_HALF = 31;
/** how far inland a place is; below 0 it is in the sea */
export function inland(x: number, z: number): number {
  const bay = smooth(950, 2100, x) * 900 + smooth(-2000, -3000, x) * 1100,
    wild = 0.25 + smooth(700, 1100, Math.abs(x)) * 1.9;
  return 345 - bay + (noise(x / 240, 3.7) * 22 + noise(x / 70, 9.1) * 7) * wild - z;
}
/** 1 inside a rectangle, fading to 0 over some metres outside */
export const inBox = (x: number, z: number, b: { x0: number; x1: number; z0: number; z1: number }, fade: number): number => {
  const dx = Math.max(b.x0 - x, 0, x - b.x1),
    dz = Math.max(b.z0 - z, 0, z - b.z1);
  return 1 - smooth(0, fade, Math.hypot(dx, dz));
};
/** nearest point of a road that is given as a list of points: distance, and how far along */
export function along(list: readonly (readonly [number, number])[], x: number, z: number): { d: number; t: number; s: number } {
  let best = { d: 1e9, t: 0, s: 0 },
    run = 0;
  for (let i = 0; i + 1 < list.length; i++) {
    const [ax, az] = list[i]!,
      [bx, bz] = list[i + 1]!,
      dx = bx - ax,
      dz = bz - az,
      l = Math.hypot(dx, dz),
      k = clamp(((x - ax) * dx + (z - az) * dz) / (l * l)),
      d = Math.hypot(x - ax - dx * k, z - az - dz * k);
    if (d < best.d) best = { d, t: i + k, s: run + l * k };
    run += l;
  }
  return best;
}
/** a soft line through the points of a road (Catmull-Rom), one point every few metres */
export function curve(list: readonly (readonly [number, number])[], step = 4): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i + 1 < list.length; i++) {
    const p = [list[Math.max(0, i - 1)]!, list[i]!, list[i + 1]!, list[Math.min(list.length - 1, i + 2)]!],
      n = Math.max(1, Math.round(Math.hypot(p[2]![0] - p[1]![0], p[2]![1] - p[1]![1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n,
        f = (c: 0 | 1) =>
          0.5 *
          (2 * p[1]![c] +
            (p[2]![c] - p[0]![c]) * t +
            (2 * p[0]![c] - 5 * p[1]![c] + 4 * p[2]![c] - p[3]![c]) * t * t +
            (3 * p[1]![c] - p[0]![c] - 3 * p[2]![c] + p[3]![c]) * t * t * t);
      out.push([f(0), f(1)]);
    }
  }
  out.push([...list[list.length - 1]!] as [number, number]);
  return out;
}

/** a piece of land between four streets, without the pavement */
export interface Block {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  i: number;
  j: number;
}
export const WALK = 3.6;
export const BLOCKS: readonly Block[] = (() => {
  const out: Block[] = [];
  for (let i = 0; i + 1 < XS.length; i++)
    for (let j = 0; j + 1 < ZS.length; j++) {
      const x = XS[i]!,
        x2 = XS[i + 1]!,
        z = ZS[j]!,
        z2 = ZS[j + 1]!;
      if (x === 360) continue;
      out.push({
        x0: x + halfOf('x', x),
        x1: x2 - halfOf('x', x2),
        z0: z + halfOf('z', z),
        z1: z2 - halfOf('z', z2),
        i,
        j,
      });
    }
  return out;
})();
export const blockAt = (x: number, z: number): Block | undefined => BLOCKS.find(b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1);
