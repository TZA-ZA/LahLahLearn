/* The shapes of cars, aeroplanes and boats, made from a few lines that a designer would draw: how high, how wide and how
   round the body is at every place from back to front (procedural geometry). No real brand is copied. */
import type { BufferGeometry } from 'three-now';
import { clamp, lerp, smooth } from '../engine/maths';
import { cross, Geo, hex, type Rgb, sub, type V3 } from '../town/geo';

/** parts of a ride, the same numbers as in look.ts of this folder */
export const PART = {
  body: 0,
  paint: 1,
  glass: 2,
  rubber: 3,
  metal: 4,
  black: 5,
  light: 6,
  chrome: 7,
  cloth: 8,
  wood: 9,
  tail: 10,
  blur: 11,
  under: 12,
  /** plain, in the colour that the copy brings along */
  tinted: 13,
} as const;
/** one metre is a thousand steps */
const K = 10;

export interface CarPlan {
  name: string;
  long: number;
  wide: number;
  high: number;
  /** ground under the car, and the line under the windows */
  floor: number;
  belt: number;
  /** from the front to the back, in metres from the middle: bonnet, windscreen top, end of the roof, end of the back window */
  bonnet: number;
  screen: number;
  roof: number;
  back: number;
  /** height of the bonnet and of the boot */
  nose: number;
  tail: number;
  wheel: number;
  /** middle of the front and back wheels */
  front: number;
  rear: number;
  /** how far the windows lean in */
  lean: number;
  /** doors on one side, 1 or 2 */
  doors: number;
  price: number;
  /** strength of the engine in kilowatts, weight in kilograms, fastest speed in km/h */
  power: number;
  mass: number;
  top: number;
  box?: boolean;
}
export const CARS: Record<string, CarPlan> = {
  hatch: {
    name: 'City car',
    long: 3.9,
    wide: 1.72,
    high: 1.5,
    floor: 0.17,
    belt: 0.95,
    bonnet: 0.95,
    screen: 0.18,
    roof: -1.28,
    back: -1.82,
    nose: 0.88,
    tail: 0.98,
    wheel: 0.3,
    front: 1.22,
    rear: -1.24,
    lean: 0.17,
    doors: 2,
    price: 900,
    power: 70,
    mass: 1020,
    top: 150,
  },
  sedan: {
    name: 'Family car',
    long: 4.62,
    wide: 1.82,
    high: 1.44,
    floor: 0.16,
    belt: 0.93,
    bonnet: 0.98,
    screen: 0.12,
    roof: -1.0,
    back: -1.72,
    nose: 0.84,
    tail: 0.98,
    wheel: 0.325,
    front: 1.38,
    rear: -1.36,
    lean: 0.21,
    doors: 2,
    price: 1800,
    power: 110,
    mass: 1380,
    top: 180,
  },
  suv: {
    name: 'Adventure car',
    long: 4.55,
    wide: 1.9,
    high: 1.72,
    floor: 0.24,
    belt: 1.12,
    bonnet: 0.98,
    screen: 0.32,
    roof: -1.72,
    back: -2.12,
    nose: 1.05,
    tail: 1.12,
    wheel: 0.37,
    front: 1.38,
    rear: -1.34,
    lean: 0.17,
    doors: 2,
    price: 2900,
    power: 135,
    mass: 1720,
    top: 175,
  },
  sport: {
    name: 'Sports car',
    long: 4.42,
    wide: 1.9,
    high: 1.24,
    floor: 0.12,
    belt: 0.82,
    bonnet: 0.72,
    screen: -0.08,
    roof: -0.72,
    back: -1.72,
    nose: 0.76,
    tail: 0.86,
    wheel: 0.32,
    front: 1.32,
    rear: -1.26,
    lean: 0.27,
    doors: 1,
    price: 6500,
    power: 260,
    mass: 1450,
    top: 210,
  },
  van: {
    name: 'Delivery van',
    long: 4.7,
    wide: 1.92,
    high: 2.02,
    floor: 0.2,
    belt: 1.18,
    bonnet: 1.42,
    screen: 0.92,
    roof: -2.24,
    back: -2.33,
    nose: 1.08,
    tail: 1.2,
    wheel: 0.33,
    front: 1.5,
    rear: -1.42,
    lean: 0.1,
    doors: 1,
    price: 2400,
    power: 95,
    mass: 1700,
    top: 140,
  },
  bus: {
    name: 'Bus',
    long: 10.6,
    wide: 2.5,
    high: 3.1,
    floor: 0.34,
    belt: 1.35,
    bonnet: 5.2,
    screen: 4.95,
    roof: -5.18,
    back: -5.27,
    nose: 1.4,
    tail: 1.4,
    wheel: 0.48,
    front: 3.4,
    rear: -2.9,
    lean: 0.06,
    doors: 2,
    price: 0,
    power: 210,
    mass: 9500,
    top: 80,
    box: true,
  },
};
export type CarName = keyof typeof CARS;

/** 0 = all parts, for close by; 1 = the shape without its small parts; 2 = for far away */
export type Lod = 0 | 1 | 2;

/** height of the top line of a car at a place between back and front */
export function topLine(c: CarPlan, z: number): number {
  const F = c.long / 2,
    bonnet = lerp(c.nose + (c.box ? 0 : 0.05), c.nose - (c.box ? 0.02 : 0.1), smooth(c.bonnet, F, z)),
    roof = c.high - (c.box ? 0.02 : 0.05) * ((z - (c.screen + c.roof) / 2) / ((c.screen - c.roof) / 2)) ** 2,
    boot = lerp(c.tail, c.tail - 0.03, clamp((c.back - z) / 0.6));
  if (z >= c.bonnet) return bonnet;
  if (z > c.screen) {
    const t = (c.bonnet - z) / (c.bonnet - c.screen);
    return lerp(bonnet, roof, Math.sin((t * Math.PI) / 2) ** 0.92);
  }
  if (z >= c.roof) return roof;
  if (z > c.back) {
    const t = (c.roof - z) / (c.roof - c.back);
    return lerp(roof, boot, 1 - Math.cos((t * Math.PI) / 2) ** 0.95);
  }
  return boot;
}

export function carBody(c: CarPlan, lod: Lod): BufferGeometry {
  const fine = lod === 0,
    g = new Geo([0, 0, 0], true),
    F = c.long / 2,
    rows: V3[][] = [],
    n = [74, 30, 13][lod]!,
    end = c.box ? 0.22 : 0.62,
    stations: number[] = [];
  // more lines where the shape changes: at both ends and at the windows
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      e = t - Math.sin(t * Math.PI * 2) / (Math.PI * 2) / 1.35;
    stations.push(-F + e * c.long);
  }
  stations.push(c.bonnet, c.screen, c.roof, c.back);
  stations.sort((a, b) => a - b);
  for (const z of stations) {
    const d = F - Math.abs(z),
      q = clamp(d / end),
      // seen from above the ends are round, seen from the side the bumpers curve in
      round = c.box ? 0.93 + 0.07 * Math.sqrt(1 - (1 - q) ** 2) : 0.72 + 0.28 * (1 - (1 - q) ** 2.6) ** 0.62,
      flare = (w: number) => 0.022 * Math.exp(-(((z - w) / 0.42) ** 2)),
      w = (c.wide / 2) * round + (c.box ? 0 : flare(c.front) + flare(c.rear) - 0.012),
      lift = c.box ? 0.02 : 0.14 * (1 - q) ** 2,
      y0 = c.floor + lift,
      top = topLine(c, z) - (c.box ? 0.03 : 0.13) * (1 - q) ** 3,
      cabin = z < c.bonnet && z > c.back,
      belt = Math.min(c.belt + (c.box ? 0 : 0.03 * (1 - (z + F) / c.long)), top - (cabin ? 0 : 0.045)),
      up = Math.max(0, top - belt),
      lean = c.lean * clamp(up / (c.high - c.belt)),
      row: V3[] = [];
    // half a slice from the middle of the floor over the side to the middle of the roof
    const half: [number, number][] = [
      [0, y0],
      [w * 0.8, y0],
      [w * 0.94, y0 + 0.03],
      [w * 0.985, y0 + 0.13],
      [w, lerp(y0, belt, 0.42)],
      [w * 0.992, lerp(y0, belt, 0.66)],
      [w * 0.978, lerp(y0, belt, 0.86)],
      [w * 0.955, belt - 0.012],
      [w * 0.93, belt + (cabin ? 0.008 : 0.012)],
      [w * 0.93 - lean * 0.42 - (cabin ? 0 : w * 0.05), belt + up * 0.5],
      [w * 0.93 - lean * 0.86 - (cabin ? 0 : w * 0.12), belt + up * 0.9],
      [w * 0.93 - lean * 1.05 - 0.05 - (cabin ? 0 : w * 0.2), belt + up * 0.985],
      [(w * 0.93 - lean) * 0.6, top + (cabin ? 0.018 : 0.012)],
      [0, top + (cabin ? 0.03 : 0.022)],
    ];
    for (const [x, y] of half) row.push([x * K, y * K, z * K]);
    for (let i = half.length - 2; i > 0; i--) row.push([-half[i]![0] * K, half[i]![1] * K, z * K]);
    row.push([0, y0 * K, z * K]);
    rows.push(row);
  }
  // soft corners come from the directions of the surface; a hard one stays under the windows
  const H = rows.length,
    W = rows[0]!.length,
    first = g.corners;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const a = rows[j]![(i + 1) % (W - 1)]!,
        b = rows[j]![(i + W - 2) % (W - 1)]!,
        m = cross(sub(a, b), sub(rows[Math.min(H - 1, j + 1)]![i]!, rows[Math.max(0, j - 1)]![i]!)),
        nrm: V3 = [-m[0], -m[1], -m[2]];
      g.v(rows[j]![i]!, nrm, [i, 0], PART.body, [1, 1, 1], 1, i === 0 || i >= W - 1 || i === 1 || i === W - 2 ? 0.25 : 1);
    }
  for (let j = 0; j + 1 < H; j++)
    for (let i = 0; i + 1 < W; i++) {
      const k = first + j * W + i;
      g.tri(k, k + W, k + 1);
      g.tri(k + 1, k + W, k + W + 1);
    }
  for (const j of [0, H - 1]) {
    // close both ends
    const z = rows[j]![0]![2],
      s = j ? 1 : -1,
      mid = g.v([0, lerp(c.floor, c.nose, 0.6) * K, z], [0, 0, s], [0, 0], PART.body, [1, 1, 1]);
    const ring = rows[j]!.map(p => g.v(p, [(p[0] / (c.wide * K)) * 0.5, 0, s], [0, 0], PART.body, [1, 1, 1]));
    for (let i = 0; i + 1 < ring.length; i++)
      if (j) g.tri(mid, ring[i]!, ring[i + 1]!);
      else g.tri(mid, ring[i + 1]!, ring[i]!);
  }
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, p: number, col: Rgb) =>
    g.box([x * K, y * K, z * K], [w * K, h * K, d * K], p, col);
  // the soft dark patch under a car, also on a cloudy day
  const X = (c.wide / 2 + 0.35) * K,
    Z = (F + 0.35) * K;
  g.quad(
    [
      [-X, 0.12, Z],
      [X, 0.12, Z],
      [X, 0.12, -Z],
      [-X, 0.12, -Z],
    ],
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    PART.under,
    [0, 0, 0],
    1,
    1,
    [0, 1, 0],
  );
  // dark wells for the wheels, mirrors, wipers, a floor
  for (const z of [c.front, c.rear]) {
    // never higher than the bonnet above them
    const roof = Math.min(topLine(c, z - c.wheel), topLine(c, z), topLine(c, z + c.wheel)) - 0.1;
    box(
      0,
      c.floor + 0.02,
      z,
      c.wide * 0.9,
      Math.min(c.wheel * 2 + 0.02, roof - c.floor),
      c.wheel * 2 + 0.16,
      PART.black,
      [0.006, 0.006, 0.006],
    );
  }
  if (lod < 2) {
    for (const s of [-1, 1]) {
      const x = s * (c.wide / 2 + 0.07),
        z = c.box ? c.screen + 0.1 : lerp(c.bonnet, c.screen, 0.42);
      box(x, c.belt + 0.03, z, 0.2, 0.13, 0.11, PART.body, [1, 1, 1]);
      if (!fine) continue;
      box(x, c.belt + 0.045, z - 0.06, 0.16, 0.1, 0.01, PART.chrome, [1, 1, 1]);
      box(s * (c.wide / 2 - 0.05), c.belt + 0.05, z, 0.14, 0.04, 0.05, PART.black, [0.02, 0.02, 0.02]);
      if (!c.box)
        for (let k = 0; k < c.doors; k++)
          box(
            s * (c.wide / 2 - 0.004),
            c.belt - 0.13,
            lerp(c.screen + 0.05, c.roof, (k + 0.62) / c.doors),
            0.03,
            0.028,
            0.17,
            PART.body,
            [1, 1, 1],
          );
    }
    if (c.name === 'Sports car') {
      box(0, c.tail + 0.13, -F + 0.18, c.wide * 0.82, 0.03, 0.24, PART.body, [1, 1, 1]);
      for (const s of [-0.5, 0.5]) box(s, c.tail - 0.02, -F + 0.2, 0.04, 0.16, 0.14, PART.black, [0.02, 0.02, 0.02]);
    }
    if (!fine) return g.build();
    for (const s of [-0.42, 0.42])
      g.pole(
        [s * K, (c.floor + 0.06) * K, (-F + 0.1) * K],
        [s * K, (c.floor + 0.06) * K, (-F - 0.02) * K],
        0.035 * K,
        0.035 * K,
        PART.chrome,
        [1, 1, 1],
        10,
      );
  }
  return g.build();
}

/** a wheel with its tyre; its axis is x */
export function wheel(lod: Lod): BufferGeometry {
  const fine = lod === 0,
    g = new Geo([0, 0, 0], true),
    n = [28, 14, 9][lod]!,
    whole: [number, number, number][] = [
      // width, radius, part
      [-0.33, 0.62, PART.chrome],
      [-0.36, 0.66, PART.rubber],
      [-0.36, 0.86, PART.rubber],
      [-0.3, 0.97, PART.rubber],
      [-0.12, 1, PART.rubber],
      [0.12, 1, PART.rubber],
      [0.3, 0.97, PART.rubber],
      [0.36, 0.86, PART.rubber],
      [0.36, 0.66, PART.rubber],
      [0.33, 0.62, PART.chrome],
      [0.2, 0.6, PART.chrome],
      [0.12, 0.2, PART.black],
    ],
    // from far away a wheel is a dark ring with a bright middle
    prof = lod < 2 ? whole : whole.filter((_, i) => [1, 3, 6, 8, 11].includes(i)),
    rows = prof.map(([x, r]) =>
      Array.from(
        { length: n + 1 },
        (_, i) => [x * 10, Math.sin((i / n) * Math.PI * 2) * r * 10, Math.cos((i / n) * Math.PI * 2) * r * 10] as const,
      ),
    );
  g.sheet(rows, (_, j) => prof[j]![2], [0.02, 0.02, 0.02], { loop: true, u: 20 });
  if (fine)
    for (const s of [-1, 1])
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2,
          c = Math.cos(a),
          q = Math.sin(a),
          e = [-q, c] as const,
          P = (r: number, w: number, x: number): V3 => [s * x * 10, (q * r + e[1] * w) * 10, (c * r + e[0] * w) * 10];
        g.quad(
          s > 0
            ? [P(0.1, -0.09, 0.27), P(0.62, -0.13, 0.31), P(0.62, 0.13, 0.31), P(0.1, 0.09, 0.27)]
            : [P(0.1, 0.09, 0.27), P(0.62, 0.13, 0.31), P(0.62, -0.13, 0.31), P(0.1, -0.09, 0.27)],
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ],
          PART.metal,
          [0.55, 0.56, 0.58],
        );
      }
  for (const s of [-1, 1]) g.pole([0, 0, 0], [s * 3, 0, 0], 1.3, 1.1, PART.metal, [0.5, 0.5, 0.52], [12, 8, 4][lod]!, true);
  return g.build();
}

/** wings, tail planes: a flat drop shape between two ends */
function wing(g: Geo, a: V3, b: V3, chordA: number, chordB: number, thick: number, col: Rgb, part: number, up: V3 = [0, 1, 0]): void {
  const S = 13,
    prof = Array.from({ length: S * 2 - 1 }, (_, i) => {
      const t = i < S ? 1 - i / (S - 1) : (i - S + 1) / (S - 1),
        x = t * t,
        y = 5 * thick * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
      return [0.3 - x, i < S ? y * 1.15 : -y * 0.72] as const;
    }),
    at = (p: V3, c: number) => prof.map(([z, y]) => [(p[0] + up[0] * y * c) * K, (p[1] + up[1] * y * c) * K, (p[2] + z * c) * K] as const);
  const flip = cross(sub(b, a), up)[2] < 0;
  g.sheet([at(a, chordA), at(b, chordB)], part, col, { flip });
  // the ends
  for (const [p, c, s] of [
    [a, chordA, -1],
    [b, chordB, 1],
  ] as const) {
    const n = sub(b, a).map(x => x * s) as unknown as V3,
      ix = at(p, c).map(q => g.v(q, n, [0, 0], part, col));
    for (let i = 1; i + 1 < ix.length; i++) g.tri(ix[0]!, ix[i]!, ix[i + 1]!);
  }
}
/** a round body from slices: place along z, half width, half height, height of the middle */
function hull(g: Geo, slices: readonly (readonly [number, number, number, number])[], part: number, col: Rgb, n = 28, sq = 2.3): void {
  const rows = slices.map(([z, w, h, y]) =>
    Array.from({ length: n + 1 }, (_, i) => {
      const a = (i / n) * Math.PI * 2,
        c = Math.cos(a),
        s = Math.sin(a),
        e = 2 / sq;
      return [Math.sign(c) * Math.abs(c) ** e * w * K, (y + Math.sign(s) * Math.abs(s) ** e * h) * K, z * K] as const;
    }),
  );
  g.sheet(rows, part, col, { loop: true, flip: true });
}

export const PLANE = {
  span: 10.6,
  seat: [-0.28, 0.92, 0.1] as V3,
  prop: [0, 0.98, 2.62] as V3,
  wheels: [
    [-1.15, 0.24, -0.35],
    [1.15, 0.24, -0.35],
    [0, 0.24, 1.7],
  ] as const,
};
export function planeBody(fine: boolean): BufferGeometry {
  const g = new Geo([0, 0, 0], true),
    white: Rgb = [1, 1, 1],
    dark: Rgb = [0.02, 0.02, 0.025];
  // nose, cabin and tail
  hull(
    g,
    [
      [2.6, 0.12, 0.12, 0.98],
      [2.52, 0.34, 0.3, 0.98],
      [2.2, 0.47, 0.42, 0.97],
      [1.5, 0.52, 0.5, 0.96],
      [0.95, 0.55, 0.56, 0.98],
      [0.3, 0.57, 0.6, 1.0],
      [-0.6, 0.55, 0.6, 1.02],
      [-1.3, 0.44, 0.5, 1.06],
      [-2.6, 0.24, 0.3, 1.18],
      [-4.2, 0.09, 0.14, 1.3],
      [-4.7, 0.03, 0.05, 1.34],
    ],
    PART.paint,
    white,
    fine ? 30 : 14,
  );
  // the glass house under the wing
  hull(
    g,
    [
      [1.02, 0.5, 0.05, 1.5],
      [0.82, 0.52, 0.26, 1.56],
      [0.42, 0.54, 0.47, 1.6],
      [-0.5, 0.53, 0.46, 1.6],
      [-1.15, 0.44, 0.3, 1.52],
      [-1.55, 0.3, 0.1, 1.44],
    ],
    PART.glass,
    white,
    fine ? 30 : 14,
    3.2,
  );
  for (const s of [-1, 1]) {
    wing(g, [s * 0.05, 2.06, 0.1], [s * 5.3, 2.2, 0.06], 1.52, 1.12, 0.13, white, PART.paint);
    wing(g, [s * 0.05, 1.36, -4.2], [s * 1.75, 1.36, -4.3], 0.98, 0.66, 0.09, white, PART.paint);
    // struts, legs
    g.pole([s * 0.5 * K, 0.62 * K, 0.18 * K], [s * 2.6 * K, 2.1 * K, 0.14 * K], 0.045 * K, 0.04 * K, PART.paint, white, 8);
    g.pole([s * 0.42 * K, 0.55 * K, -0.3 * K], [s * 1.12 * K, 0.28 * K, -0.35 * K], 0.05 * K, 0.04 * K, PART.paint, white, 8);
    g.box([s * 5.32 * K, 2.17 * K, 0.1 * K], [0.08 * K, 0.07 * K, 0.18 * K], PART.light, s > 0 ? [0.05, 1, 0.2] : [1, 0.05, 0.03]);
    // pillars of the cabin
    for (const [z0, z1, y] of [
      [0.92, 0.5, 2.02],
      [-0.42, -0.42, 2.04],
      [-1.3, -1.02, 1.86],
    ] as const)
      g.pole([s * 0.535 * K, 1.42 * K, z0 * K], [s * 0.5 * K, y * K, z1 * K], 0.035 * K, 0.035 * K, PART.paint, white, 6);
  }
  wing(g, [0, 1.3, -4.15], [0, 2.75, -4.62], 1.35, 0.72, 0.09, white, PART.paint, [1, 0, 0]);
  g.pole([0, 0.6 * K, 1.75 * K], [0, 0.28 * K, 1.72 * K], 0.045 * K, 0.04 * K, PART.metal, [0.5, 0.5, 0.5], 8);
  g.pole([0, 0.98 * K, 2.58 * K], [0, 0.98 * K, 2.86 * K], 0.15 * K, 0.02 * K, PART.paint, white, 14, true);
  for (const s of [-0.22, 0.22]) g.box([s * K, 0.9 * K, 2.5 * K], [0.18 * K, 0.12 * K, 0.06 * K], PART.black, dark);
  return g.build();
}
export function propeller(): BufferGeometry {
  const g = new Geo([0, 0, 0], true);
  // turning fast, blades become a thin disc
  const n = 40,
    m = g.v([0, 0, 0], [0, 0, 1], [0, 0], PART.blur, [0.1, 0.1, 0.1]),
    ring = Array.from({ length: n + 1 }, (_, i) =>
      g.v(
        [Math.cos((i / n) * 6.2832) * 0.95 * K, Math.sin((i / n) * 6.2832) * 0.95 * K, 0],
        [0, 0, 1],
        [1, i / n],
        PART.blur,
        [0.1, 0.1, 0.1],
      ),
    );
  for (let i = 0; i < n; i++) g.tri(m, ring[i]!, ring[i + 1]!);
  for (const s of [-1, 1])
    g.quad(
      [
        [0, -0.07 * K, 0.02 * K],
        [s * 0.93 * K, -0.05 * K, 0.05 * K],
        [s * 0.93 * K, 0.05 * K, -0.02 * K],
        [0, 0.07 * K, -0.02 * K],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      PART.black,
      [0.02, 0.02, 0.02],
    );
  return g.build();
}

/** the wheel that a boat is steered with, one metre in radius 0.17; it looks along z */
export function helmWheel(): BufferGeometry {
  const g = new Geo([0, 0, 0], true),
    n = 28,
    at = (i: number, r = 0.17): V3 => [Math.cos((i / n) * Math.PI * 2) * r * K, Math.sin((i / n) * Math.PI * 2) * r * K, 0];
  for (let i = 0; i < n; i++) g.pole(at(i - 0.08), at(i + 1.08), 0.0135 * K, 0.0135 * K, PART.black, [0.03, 0.03, 0.032], 8);
  for (const i of [n * 0.25, n * 0.58, n * 0.92])
    g.pole([0, 0, 0.012 * K], at(i, 0.165), 0.011 * K, 0.008 * K, PART.metal, [0.62, 0.63, 0.65], 8);
  g.pole([0, 0, 0.03 * K], [0, 0, -0.012 * K], 0.032 * K, 0.026 * K, PART.metal, [0.6, 0.61, 0.63], 14, true);
  return g.build();
}
/** a round stick: one metre long, one metre thick, to be made the right size */
export function stick(): BufferGeometry {
  const g = new Geo([0, 0, 0], true);
  g.pole([0, 0, 0], [0, 0, K], K, K, PART.wood, [0.75, 0.55, 0.36], 10, true);
  return g.build();
}

export interface BoatPlan {
  name: string;
  long: number;
  wide: number;
  price: number;
  sail: boolean;
  power: number;
  mass: number;
  top: number;
}
export const BOATS: Record<string, BoatPlan> = {
  dinghy: { name: 'Small motor boat', long: 4.6, wide: 1.9, price: 1100, sail: false, power: 45, mass: 620, top: 48 },
  sail: { name: 'Sailing boat', long: 7.6, wide: 2.5, price: 3200, sail: true, power: 14, mass: 2100, top: 24 },
  speed: { name: 'Speed boat', long: 7.4, wide: 2.45, price: 5800, sail: false, power: 220, mass: 1900, top: 82 },
};
export type BoatName = keyof typeof BOATS;
export const MAST = { z: 0.55, high: 9.6, boom: 1.55, back: 3.1 } as const;

export function boatBody(b: BoatPlan, fine: boolean): BufferGeometry {
  const g = new Geo([0, 0, 0], true),
    L = b.long / 2,
    W = b.wide / 2,
    n = fine ? 22 : 9,
    deck = b.sail ? 0.95 : 0.82,
    rows: V3[][] = [],
    white: Rgb = [1, 1, 1];
  const wideAt = (t: number) =>
      W * (t < 0.5 ? lerp(b.sail ? 0.72 : 0.92, 1, Math.sin(t * Math.PI)) : (1 - ((t - 0.5) / 0.5) ** 2.6) ** 0.8),
    highAt = (t: number) => deck + t * t * 0.32;
  for (let j = 0; j <= n; j++) {
    const t = j / n,
      z = lerp(-L, L, t) + (t > 0.94 ? 0 : 0),
      w = Math.max(0.02, wideAt(t)),
      y = highAt(t),
      keel = lerp(-0.34, 0.5, t ** 5),
      chine = lerp(-0.02, 0.62, t ** 3.2),
      half: [number, number][] = [
        [0, keel],
        [w * 0.45, lerp(keel, chine, 0.52)],
        [w * 0.88, chine],
        [w * 0.95, chine + 0.05],
        [w * (0.98 + 0.02 * t), lerp(chine, y, 0.55)],
        [w, y - 0.06],
        [w + 0.025, y - 0.03],
        [w + 0.02, y],
        [w - 0.07, y + 0.012],
      ];
    // the bow leans forward
    const over = (yy: number) => z + (t > 0.55 ? ((t - 0.55) / 0.45) ** 2 * (yy - 0.2) * 0.55 : 0),
      row: V3[] = [
        ...half
          .slice()
          .reverse()
          .map(([x, yy]) => [-x * K, yy * K, over(yy) * K] as V3),
        ...half.slice(1).map(([x, yy]) => [x * K, yy * K, over(yy) * K] as V3),
      ];
    rows.push(row);
  }
  g.sheet(rows, PART.paint, white, { u: 1, v: 1, flip: true });
  // stern
  const first = rows[0]!,
    mid = g.v([0, 0.4 * K, -L * K], [0, 0, -1], [0, 0], PART.paint, white),
    ring = first.map(p => g.v(p, [0, 0, -1], [0, 0], PART.paint, white));
  for (let i = 0; i + 1 < ring.length; i++) g.tri(mid, ring[i]!, ring[i + 1]!);
  g.tri(mid, ring[ring.length - 1]!, ring[0]!);
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, p: number, c: Rgb) =>
      g.box([x * K, y * K, z * K], [w * K, h * K, d * K], p, c),
    plank: Rgb = [1, 1, 1];
  // deck: closed at the bow, an open cockpit behind
  const deckAt = (t0: number, t1: number, y: (t: number) => number, k: number, p: number, c: Rgb) => {
    const r = Array.from({ length: 9 }, (_, i) => {
      const t = lerp(t0, t1, i / 8),
        w = Math.max(0.02, wideAt(t) - 0.06) * k,
        z = lerp(-L, L, t) + (t > 0.55 ? ((t - 0.55) / 0.45) ** 2 * (y(t) - 0.2) * 0.55 : 0);
      return [
        [-w * K, y(t) * K, z * K],
        [0, (y(t) + 0.03) * K, z * K],
        [w * K, y(t) * K, z * K],
      ] as V3[];
    });
    g.sheet(r, p, c, { u: b.wide, v: (t1 - t0) * b.long, flip: true });
  };
  const open = b.sail ? 0.34 : 0.58;
  deckAt(open, 1, highAt, 1, PART.wood, plank);
  deckAt(0.02, open + 0.03, () => 0.22, 0.99, PART.wood, [0.85, 0.82, 0.78]);
  for (const s of [-1, 1]) {
    // inner side of the cockpit
    const r = [0, 1].map(k =>
      Array.from({ length: 7 }, (_, i) => {
        const t = lerp(0.01, open, i / 6);
        return [s * (wideAt(t) - 0.07) * K, (k ? highAt(t) + 0.012 : 0.2) * K, lerp(-L, L, t) * K] as const;
      }),
    );
    g.sheet(r, PART.paint, [0.95, 0.95, 0.93], { flip: s < 0 });
  }
  const zo = lerp(-L, L, open);
  box(0, 0.22, zo, (wideAt(open) - 0.07) * 2, highAt(open) - 0.22, 0.05, PART.paint, white);
  const seat: Rgb = hex(0xe8dfcf);
  if (b.sail) {
    // cabin, mast, boom, a wheel to steer
    box(0, highAt(0.5) - 0.02, 0.55, 1.35, 0.42, 2.5, PART.paint, white);
    for (const s of [-1, 1]) for (const z of [0, 0.75, 1.4]) box(s * 0.68, highAt(0.5) + 0.12, z, 0.02, 0.17, 0.42, PART.glass, white);
    g.pole([0, 0.9 * K, MAST.z * K], [0, MAST.high * K, MAST.z * K], 0.075 * K, 0.05 * K, PART.metal, [0.8, 0.8, 0.8], 10, true);
    for (const [x, z] of [
      [1.05, 0.3],
      [-1.05, 0.3],
      [0, 3.95],
      [0, -3.7],
    ] as const)
      g.pole([x * K, 1.05 * K, z * K], [0, (MAST.high - 0.2) * K, MAST.z * K], 0.012 * K, 0.012 * K, PART.metal, [0.6, 0.6, 0.6], 4);
    for (const s of [-1, 1]) box(s * 0.86, 0.22, -2.35, 0.42, 0.42, 2.3, PART.cloth, seat);
    g.pole([0, 0.22 * K, -2.9 * K], [0, 0.95 * K, -2.85 * K], 0.06 * K, 0.05 * K, PART.metal, [0.7, 0.7, 0.7], 8);
  } else {
    // windscreen, seats, motor
    const ws = [0, 1].map(k =>
      Array.from({ length: 13 }, (_, i) => {
        const a = lerp(-1.25, 1.25, i / 12);
        return [
          Math.sin(a) * (W * 0.86 - k * 0.12) * K,
          (highAt(open) + k * 0.46) * K,
          (zo + 0.15 + Math.cos(a) * 0.5 - k * 0.34) * K,
        ] as const;
      }),
    );
    g.sheet(ws, PART.glass, white, {});
    box(0.42, 0.22, zo - 0.35, 0.5, 0.62, 0.32, PART.black, [0.03, 0.03, 0.035]);
    // the column of the wheel
    g.pole(
      [0.42 * K, 0.8 * K, (zo - 0.4) * K],
      [0.42 * K, 0.98 * K, (zo - 0.53) * K],
      0.03 * K,
      0.022 * K,
      PART.metal,
      [0.5, 0.5, 0.52],
      10,
    );
    for (const x of [-0.42, 0.42]) {
      box(x, 0.22, zo - 1.05, 0.56, 0.38, 0.56, PART.cloth, seat);
      box(x, 0.56, zo - 1.32, 0.56, 0.5, 0.13, PART.cloth, seat);
    }
    box(0, 0.22, -L + 0.75, b.wide * 0.8, 0.4, 0.5, PART.cloth, seat);
    if (b.power < 100) {
      box(0, 0.62, -L - 0.16, 0.36, 0.52, 0.44, PART.black, [0.02, 0.02, 0.025]);
      box(0, -0.35, -L - 0.14, 0.12, 1, 0.22, PART.black, [0.03, 0.03, 0.03]);
    } else
      for (const x of [-0.45, 0.45]) {
        box(x, 0.66, -L - 0.2, 0.42, 0.62, 0.52, PART.paint, [0.92, 0.92, 0.92]);
        box(x, -0.4, -L - 0.17, 0.13, 1.1, 0.24, PART.black, [0.03, 0.03, 0.03]);
      }
  }
  // rail around the bow
  for (const s of [-1, 1]) {
    const pts = Array.from({ length: 7 }, (_, i) => {
      const t = lerp(0.66, 0.985, i / 6);
      return [s * (wideAt(t) - 0.07) * K, (highAt(t) + 0.4) * K, (lerp(-L, L, t) + ((t - 0.55) / 0.45) ** 2 * 0.45) * K] as const;
    });
    for (let i = 0; i < 6; i++) g.pole(pts[i]!, pts[i + 1]!, 0.02 * K, 0.02 * K, PART.chrome, white, 6);
    for (const i of [0, 3, 6]) g.pole([pts[i]![0], pts[i]![1] - 0.4 * K, pts[i]![2]], pts[i]!, 0.017 * K, 0.017 * K, PART.chrome, white, 6);
  }
  return g.build();
}
