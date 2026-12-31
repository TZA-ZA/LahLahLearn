/* Builds the town from its map: streets, pavements, and a house on every piece of land. All of it comes from numbers
   (procedural city), so nothing has to be downloaded and every child gets the same town. */
import { between, clamp, lerp, pick, rng, type Rng } from '../engine/maths';
import { SCAN } from '../engine/textures';
import { DEEP, HIGH, toTown, WIDE } from '../home/plan';
import { outside } from '../home/shell';
import type { Land } from '../land/height';
import { FRONTS, type FrontName, frontNo } from './look';
import { Geo, hex, MAT, type Rgb, type V2, type V3 } from './geo';
import {
  AIRFIELD,
  type Block,
  BLOCKS,
  halfOf,
  KERB,
  LEVEL,
  LOOKOUT,
  PARK,
  PIER_Y,
  PIERS,
  type Road,
  ROADS,
  RUNWAY,
  SCHOOL,
  TERMINAL,
  WALK,
  XS,
  ZS,
} from './plan';
import { type Plate, plateUv, type Shop, shopNo, SHOPS, signUv } from './signs';
import { TRIM } from './trim';

export interface Solid {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y0: number;
  y1: number;
  /** a home with rooms: from afar it is a house like all others, but one can walk into it */
  hollow?: boolean;
}
/** a home one can walk into: its middle, its floor, and where its door looks */
export interface Indoor {
  id: string;
  x: number;
  y: number;
  z: number;
  turn: number;
}
/** a thing that stands somewhere many times */
export interface Put {
  x: number;
  y: number;
  z: number;
  turn: number;
  size: number;
  seed: number;
  tint?: Rgb;
}
export type PropName =
  | 'lamp'
  | 'signal'
  | 'bench'
  | 'bin'
  | 'bus'
  | 'umbrella'
  | 'lounger'
  | 'cone'
  | 'crate'
  | 'bollard'
  | 'tank'
  | 'aircon'
  | 'goal'
  | 'windsock'
  | 'table'
  | 'scooter'
  | 'bike'
  | 'planter'
  | 'hydrant'
  | 'clock'
  | 'cart'
  | 'stall'
  | 'fountain'
  | 'slide'
  | 'picnic'
  | 'ring';
/** how much room things on the pavement take: one walks around them */
export const ROUND: Partial<Record<PropName, number>> = {
  lamp: 0.13,
  signal: 0.13,
  bollard: 0.16,
  umbrella: 0.13,
  bench: 0.45,
  bin: 0.5,
  table: 0.7,
  scooter: 0.45,
  bike: 0.3,
  planter: 0.5,
  hydrant: 0.2,
  clock: 0.3,
  cart: 0.85,
  stall: 1.15,
  fountain: 1.15,
  slide: 0.9,
  picnic: 0.8,
};
export type PlantName = 'palm' | 'rain' | 'round' | 'bush' | 'cypress';
export interface Piece {
  near: Geo;
  base: Geo;
  x: number;
  z: number;
}
export interface Place {
  id: string;
  /** English name; the words in other languages are in ui/words.ts */
  name: string;
  x: number;
  z: number;
  /** which way the door looks */
  turn: number;
}
export interface Home {
  id: string;
  name: string;
  price: number;
  x: number;
  z: number;
  turn: number;
  /** where the car of the family stands */
  car: V2;
}
export interface Town {
  pieces: Piece[];
  solids: Solid[];
  props: Map<PropName, Put[]>;
  plants: Map<PlantName, Put[]>;
  places: Place[];
  homes: Home[];
  indoors: Indoor[];
  /** cars that stand at the side of the street */
  parked: { x: number; z: number; turn: number; seed: number }[];
  /** grass, for the blades: x0, z0, x1, z1 */
  lawns: [number, number, number, number][];
  lamps: V2[];
  /** paths and porches in the grass: x0, z0, x1, z1 */
  bare: [number, number, number, number][];
}

/** Puts neighbours together: a computer draws one large piece quicker than twenty small ones. */
export function join(pieces: readonly Piece[], what: 'base' | 'near', cell: number, want?: (mat: number) => boolean): Geo[] {
  const big = new Map<string, Geo>(),
    out: Geo[] = [],
    open = (o: V3): Geo => {
      const g = new Geo(o);
      out.push(g);
      return g;
    };
  for (const p of pieces) {
    const g = p[what];
    if (g.empty) continue;
    const i = Math.floor(p.x / cell),
      j = Math.floor(p.z / cell),
      key = `${i},${j}`;
    if (!big.has(key)) big.set(key, open([(i + 0.5) * cell, 0, (j + 0.5) * cell]));
    if (!big.get(key)!.take(g, want)) open(g.o).take(g, want);
  }
  return out.filter(g => !g.empty);
}

const PAINT: readonly Rgb[] = [0xf3efe6, 0xe9dcc3, 0xcfd8dc, 0xdfe7df, 0xe8d3c4, 0xd8cfe0, 0xf0e2b6, 0xc9d9e8].map(hex),
  BRIGHT: readonly Rgb[] = [0xdcbf86, 0x8fb8b0, 0xd3a08e, 0x9db7cf, 0xe6dcc4, 0xb1c4a4, 0xdcb3b8, 0xefece2, 0xbfb0c9, 0x9fc3c4].map(hex),
  WHITE: Rgb = [1, 1, 1],
  GREY: Rgb = [0.55, 0.55, 0.55],
  T = (r: keyof typeof TRIM) => MAT.trim + TRIM[r];

class Builder {
  readonly town: Town = {
    pieces: [],
    solids: [],
    props: new Map(),
    plants: new Map(),
    places: [],
    homes: [],
    indoors: [],
    parked: [],
    lawns: [],
    lamps: [],
    bare: [],
  };
  private b!: Geo;
  private d!: Geo;
  constructor(readonly land: Land) {}

  private piece(x: number, z: number): void {
    const p = { near: new Geo([x, 0, z]), base: new Geo([x, 0, z]), x, z };
    this.town.pieces.push(p);
    this.b = p.base;
    this.d = p.near;
  }
  prop(k: PropName, x: number, z: number, turn = 0, y = LEVEL + KERB, size = 1, seed = 0, tint?: Rgb): void {
    if (!this.town.props.has(k)) this.town.props.set(k, []);
    this.town.props.get(k)!.push({ x, y, z, turn, size, seed, tint });
    if (k === 'lamp') this.town.lamps.push([x + Math.sin(turn) * 2.2, z + Math.cos(turn) * 2.2]);
  }
  plant(k: PlantName, x: number, z: number, r: Rng, y = LEVEL + KERB, size = 1): void {
    if (!this.town.plants.has(k)) this.town.plants.set(k, []);
    this.town.plants.get(k)!.push({ x, y, z, turn: r() * 6.28, size: size * between(r, 0.82, 1.2), seed: r() });
  }
  private solid(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number): void {
    this.town.solids.push({ x0, z0, x1, z1, y0, y1 });
  }
  /** a home with rooms; `only` = just its front is seen, because it lies inside a larger house */
  private indoor(id: string, x: number, y: number, z: number, turn: number, c: Rgb, high: number, only: boolean): Indoor {
    const h = { id, x, y, z, turn };
    this.town.indoors.push(h);
    outside(this.b, this.d, h, c, high, only);
    const [ax, az] = toTown(h, -WIDE / 2, -DEEP / 2),
      [bx, bz] = toTown(h, WIDE / 2, DEEP / 2);
    this.town.solids.push({
      x0: Math.min(ax, bx),
      x1: Math.max(ax, bx),
      z0: Math.min(az, bz),
      z1: Math.max(az, bz),
      y0: y - 0.2,
      y1: y + HIGH + 0.3,
      hollow: true,
    });
    return h;
  }

  /** a shop sign on a wall; `turn` tells which way it looks */
  sign(x: number, y: number, z: number, w: number, turn: number, shop: Shop | number): void {
    const u = signUv(typeof shop === 'number' ? shop : shopNo(shop)),
      h = (w * 96) / 512,
      c = Math.cos(turn),
      s = Math.sin(turn),
      P = (a: number, b: number) => [x + c * a + s * 0.16, y + b, z - s * a + c * 0.16] as const;
    this.d.box([x + s * 0.06, y - h / 2 - 0.06, z + c * 0.06], [w + 0.16, h + 0.12, 0.16], MAT.paint, [0.12, 0.12, 0.13], { turn });
    this.b.quad(
      [P(-w / 2, -h / 2), P(w / 2, -h / 2), P(w / 2, h / 2), P(-w / 2, h / 2)],
      [
        [u.u0, u.v0],
        [u.u1, u.v0],
        [u.u1, u.v1],
        [u.u0, u.v1],
      ],
      MAT.sign,
      WHITE,
      1,
    );
  }
  plate(x: number, z: number, turn: number, p: Plate, y = LEVEL + KERB): void {
    const u = plateUv(p),
      c = Math.cos(turn),
      s = Math.sin(turn),
      P = (a: number, b: number) => [x + c * a + s * 0.05, y + b, z - s * a + c * 0.05] as const;
    this.d.pole([x, y, z], [x, y + 2.75, z], 0.035, 0.035, MAT.metal, GREY, 6);
    this.d.quad(
      [P(-0.32, 2.1), P(0.32, 2.1), P(0.32, 2.74), P(-0.32, 2.74)],
      [
        [u.u0, u.v0],
        [u.u1, u.v0],
        [u.u1, u.v1],
        [u.u0, u.v1],
      ],
      MAT.sign,
      WHITE,
      0.25,
    );
  }

  /** four walls with windows; gives back the height */
  walls(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    y0: number,
    floors: number,
    st: FrontName,
    c: Rgb,
    seed: number,
    blind = '',
    /** these windows of the ground floor are left out, because a home with a real front stands there */
    gap?: { side: string; from: number; to: number },
  ): number {
    const f = FRONTS[st],
      h = floors * f.floor,
      m = MAT.front + frontNo(st),
      side = (a: V2, b: V2, name: string) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          n = Math.max(1, Math.round(l / f.bay));
        const part = (i: number, k: number, up: number): void => {
          if (k - i < 0.01 || up >= floors) return;
          const P = (t: number): V2 => [lerp(a[0], b[0], t / n), lerp(a[1], b[1], t / n)];
          this.b.wall(P(i), P(k), y0 + up * f.floor, y0 + h, blind.includes(name) ? MAT.front + frontNo('blank') : m, c, {
            u: k - i,
            v: floors - up,
            v0: up,
            seed,
            ao0: y0 < LEVEL + 1 && !up ? 0.75 : 1,
          });
        };
        if (gap?.side !== name) return part(0, n, 0);
        part(0, gap.from, 0);
        part(gap.from, gap.to, 1);
        part(gap.to, n, 0);
      };
    side([x0, z1], [x1, z1], 's');
    side([x1, z1], [x1, z0], 'e');
    side([x1, z0], [x0, z0], 'n');
    side([x0, z0], [x0, z1], 'w');
    return h;
  }
  /** flat roof with an edge around it and the machines that keep a house cool */
  flatRoof(x0: number, z0: number, x1: number, z1: number, y: number, r: Rng, edge = 0.9, c: Rgb = [0.62, 0.62, 0.6]): void {
    this.b.floor(x0, z0, x1, z1, y, SCAN.concrete, c);
    const e = 0.28;
    for (const [ax, az, bx, bz] of [
      [x0, z1 - e, x1, z1],
      [x0, z0, x1, z0 + e],
      [x0, z0 + e, x0 + e, z1 - e],
      [x1 - e, z0 + e, x1, z1 - e],
    ] as const)
      this.d.box([(ax + bx) / 2, y, (az + bz) / 2], [bx - ax, edge, bz - az], SCAN.concrete, [0.8, 0.8, 0.78], { noBottom: true });
    const w = x1 - x0,
      d = z1 - z0;
    if (w > 11 && d > 9) {
      this.b.box(
        [lerp(x0, x1, 0.35 + r() * 0.3), y, lerp(z0, z1, 0.4 + r() * 0.2)],
        [Math.min(6, w * 0.3), 3, Math.min(5, d * 0.35)],
        SCAN.concrete,
        [0.75, 0.75, 0.73],
        { noBottom: true },
      );
      for (let i = 0; i < Math.min(7, (w * d) / 70); i++)
        this.prop('aircon', between(r, x0 + 2, x1 - 2), between(r, z0 + 2, z1 - 2), r() > 0.5 ? 0 : 1.57, y, between(r, 0.8, 1.5));
      if (r() > 0.5) this.prop('tank', between(r, x0 + 3, x1 - 3), z0 + 3, 0, y);
    }
  }
  /** a roof with four slopes */
  hip(x0: number, z0: number, x1: number, z1: number, y: number, rise: number, mat: number, c: Rgb, over = 0.8): void {
    const X0 = x0 - over,
      X1 = x1 + over,
      Z0 = z0 - over,
      Z1 = z1 + over,
      w = X1 - X0,
      d = Z1 - Z0,
      k = Math.min(w, d) / 2,
      zm = (Z0 + Z1) / 2,
      xm = (X0 + X1) / 2,
      a: [number, number, number] = w > d ? [X0 + k, y + rise, zm] : [xm, y + rise, Z0 + k],
      b: [number, number, number] = w > d ? [X1 - k, y + rise, zm] : [xm, y + rise, Z1 - k],
      sl = Math.hypot(k, rise),
      face = (p: readonly (readonly [number, number, number])[], along: 0 | 2, flip: number) => {
        const lo = p[0]![along],
          u = p.map(q => [(q[along] - lo) * flip, q[1] > y + 0.01 ? sl : 0] as const);
        const e = [p[1]![0] - p[0]![0], p[1]![1] - p[0]![1], p[1]![2] - p[0]![2]],
          f = [p[2]![0] - p[0]![0], p[2]![1] - p[0]![1], p[2]![2] - p[0]![2]],
          n = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!] as const,
          ix = p.map((q, i) => this.b.v(q, n, u[i]!, mat, c));
        this.b.tri(ix[0]!, ix[1]!, ix[2]!);
        if (ix.length > 3) this.b.tri(ix[0]!, ix[2]!, ix[3]!);
      },
      sw = [X0, y, Z1] as const,
      se = [X1, y, Z1] as const,
      ne = [X1, y, Z0] as const,
      nw = [X0, y, Z0] as const;
    if (w > d) {
      face([sw, se, b, a], 0, 1);
      face([ne, nw, a, b], 0, -1);
      face([se, ne, b], 2, -1);
      face([nw, sw, a], 2, 1);
    } else {
      face([sw, se, b], 0, 1);
      face([ne, nw, a], 0, -1);
      face([se, ne, a, b], 2, -1);
      face([nw, sw, b, a], 2, 1);
    }
    this.b.quad(
      [nw, ne, se, sw],
      [
        [0, 0],
        [w, 0],
        [w, d],
        [0, d],
      ],
      SCAN.plaster,
      [0.8, 0.79, 0.76],
    );
    this.d.pole(a, b, 0.13, 0.13, T('gutter'), c, 6);
    for (const [p, q] of [
      [sw, se],
      [se, ne],
      [ne, nw],
      [nw, sw],
    ] as const)
      this.d.box(
        [(p[0] + q[0]) / 2, y - 0.16, (p[2] + q[2]) / 2],
        [Math.abs(p[0] - q[0]) + 0.16, 0.18, Math.abs(p[2] - q[2]) + 0.16],
        T('gutter'),
        [0.9, 0.9, 0.9],
        { row: true },
      );
  }

  /** a house of many floors */
  tower(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    floors: number,
    st: FrontName,
    c: Rgb,
    r: Rng,
    shops = true,
    own?: string,
  ): V2 | null {
    const y = LEVEL + KERB,
      seed = r(),
      base = shops ? this.walls(x0, z0, x1, z1, y, 1, 'shop', [0.5, 0.5, 0.5], seed) : 0,
      f = FRONTS[st];
    let lo = y + base,
      left = floors,
      [a, b, e, g] = [x0, z0, x1, z1];
    if (shops)
      this.d.box([(x0 + x1) / 2, lo - 0.25, (z0 + z1) / 2], [x1 - x0 + 2.6, 0.32, z1 - z0 + 2.6], T('cornice'), [0.85, 0.85, 0.85], {
        row: true,
        top: SCAN.concrete,
      });
    const steps = floors > 24 ? 3 : floors > 14 ? 2 : 1;
    let door: V2 | null = null;
    for (let s = 0; s < steps; s++) {
      const n = s === steps - 1 ? left : Math.round(left * between(r, 0.5, 0.66));
      const live = !s && own ? own : null,
        bays = Math.max(1, Math.round((e - a) / f.bay)),
        first = Math.floor((bays - 3) / 2),
        mid = a + ((first + 1.5) * (e - a)) / bays;
      this.walls(a, b, e, g, lo, n, st, c, seed, '', live ? { side: 's', from: first, to: first + 3 } : undefined);
      if (live) {
        // three windows of the ground floor make room for a home with a real front
        const X = WIDE / 2,
          top = lo + n * f.floor;
        this.indoor(live, mid, y + 0.03, g + 0.04 - DEEP / 2, 0, c, f.floor - 0.03, true);
        for (const k of [-1, 1]) this.d.box([mid + k * X, y, g], [0.7, f.floor - 0.1, 0.3], SCAN.plaster, c);
        this.solid(a, b, mid - X, g, y, top);
        this.solid(mid + X, b, e, g, y, top);
        this.solid(mid - X, b, mid + X, g + 0.04 - DEEP, y, top);
        this.solid(mid - X, g + 0.04 - DEEP, mid + X, g, y + HIGH + 0.3, top);
        door = [mid, g + 0.04];
      } else this.solid(a, b, e, g, s ? lo : y, lo + n * f.floor);
      if (st === 'glass' || st === 'bronze') {
        // thin fins catch the light
        const every = f.bay * 3;
        for (let x = a; x <= e + 0.1; x += (e - a) / Math.max(1, Math.round((e - a) / every)))
          for (const z of [b - 0.12, g + 0.12])
            this.d.box([x, lo, z], [0.14, n * f.floor, 0.3], MAT.metal, [0.5, 0.52, 0.55], { noBottom: true });
        for (let z = b; z <= g + 0.1; z += (g - b) / Math.max(1, Math.round((g - b) / every)))
          for (const x of [a - 0.12, e + 0.12])
            this.d.box([x, lo, z], [0.3, n * f.floor, 0.14], MAT.metal, [0.5, 0.52, 0.55], { noBottom: true });
      } else
        for (let i = live ? 3 : 0; i <= n; i += st === 'grid' ? 1 : st === 'ribbon' ? 2 : 3)
          this.d.box([(a + e) / 2, lo + i * f.floor - 0.12, (b + g) / 2], [e - a + 0.5, 0.24, g - b + 0.5], T('ledge'), c, { row: true });
      if (st === 'terrace') {
        for (let i = 0; i < n; i++)
          for (const [z, sg] of [
            [g, 1],
            [b, -1],
          ] as const) {
            const fy = lo + i * f.floor;
            const X = WIDE / 2 + 0.35,
              parts: V2[] =
                live && !i && sg > 0
                  ? [
                      [a + 0.3, mid - X],
                      [mid + X, e - 0.3],
                    ]
                  : [[a + 0.3, e - 0.3]];
            for (const [u, v] of parts) {
              this.d.box([(u + v) / 2, fy - 0.14, z + sg * 0.75], [v - u, 0.18, 1.5], SCAN.plaster, c);
              const zz = z + sg * 1.46;
              this.d.quad(
                [
                  [u, fy, zz],
                  [v, fy, zz],
                  [v, fy + 1.08, zz],
                  [u, fy + 1.08, zz],
                ],
                [
                  [0, 0],
                  [v - u, 0],
                  [v - u, 1],
                  [0, 1],
                ],
                T(i % 5 === 0 ? 'railing' : 'glassrail'),
                WHITE,
                1,
                1,
                [0, 0, sg],
              );
            }
          }
      }
      lo += n * f.floor;
      left -= n;
      this.flatRoof(a, b, e, g, lo, r, s === steps - 1 ? 1.4 : 0.9);
      const ix = (e - a) * between(r, 0.06, 0.13),
        iz = (g - b) * between(r, 0.06, 0.13);
      [a, b, e, g] = [a + ix, b + iz, e - ix, g - iz];
    }
    if (floors > 26) {
      // a crown and a mast with a red light for the aeroplanes
      const w = (e - a) * 0.4,
        X = (a + e) / 2,
        Z = (b + g) / 2;
      this.b.box([X, lo, Z], [w, 7, w], MAT.front + frontNo('blank'), c, { noBottom: true, top: SCAN.concrete });
      this.b.pole([X, lo + 7, Z], [X, lo + 30, Z], 0.5, 0.08, MAT.metal, [0.8, 0.8, 0.8], 8);
      this.b.box([X, lo + 30, Z], [0.5, 0.5, 0.5], MAT.lamp, [1, 0.06, 0.03], { a: 1 });
    }
    return door;
  }

  /** old shop houses, wall to wall, with a covered walk in front */
  row(x0: number, x1: number, front: number, dir: 1 | -1, r: Rng, corner?: Shop, own?: string): V2 | null {
    const y = LEVEL + KERB,
      n = Math.round((x1 - x0) / 6.4),
      w = (x1 - x0) / n,
      deep = 20;
    for (let i = 0; i < n; i++) {
      const a = x0 + i * w,
        b = a + w,
        c = pick(r, BRIGHT),
        floors = r() > 0.7 ? 3 : 2,
        F = FRONTS.old.floor,
        inner = front - dir * 2.6,
        back = front - dir * deep,
        top = y + 4 + floors * F,
        z0 = Math.min(inner, back),
        z1 = Math.max(inner, back),
        s = r(),
        turn = dir > 0 ? 0 : Math.PI,
        shop = i === 0 && corner ? shopNo(corner) : Math.floor(r() * SHOPS.length),
        // the last two houses share one home on the ground floor
        live = own && dir > 0 && i >= n - 2;
      // ground floor, set back; the floors above stand on two pillars
      if (live) void 0;
      else if (dir > 0) this.b.wall([a, inner], [b, inner], y, y + 4, MAT.front + frontNo('shop'), c, { u: 2, v: 1, seed: s, ao0: 0.6 });
      else this.b.wall([b, inner], [a, inner], y, y + 4, MAT.front + frontNo('shop'), c, { u: 2, v: 1, seed: s, ao0: 0.6 });
      const up = (p: V2, q: V2, u: number, st: FrontName) =>
        this.b.wall(p, q, y + 4, top, MAT.front + frontNo(st), c, { u, v: floors, seed: s });
      if (dir > 0) up([a, front], [b, front], 3, 'old');
      else up([b, front], [a, front], 3, 'old');
      if (dir > 0) this.b.wall([b, back], [a, back], y, top, MAT.front + frontNo('flat'), c, { u: 2, v: floors + 1, seed: s });
      else this.b.wall([a, back], [b, back], y, top, MAT.front + frontNo('flat'), c, { u: 2, v: floors + 1, seed: s });
      const F0 = Math.min(front, back),
        F1 = Math.max(front, back);
      if (i === 0) {
        this.b.wall([a, F0], [a, F1], y + 4, top, MAT.front + frontNo('blank'), c, { u: 6, v: floors, seed: s });
        this.b.wall([a, z0], [a, z1], y, y + 4, MAT.front + frontNo('blank'), c, { u: 5, v: 1, seed: s });
      }
      if (i === n - 1) {
        this.b.wall([b, F1], [b, F0], y + 4, top, MAT.front + frontNo('blank'), c, { u: 6, v: floors, seed: s });
        this.b.wall([b, z1], [b, z0], y, y + 4, MAT.front + frontNo('blank'), c, { u: 5, v: 1, seed: s });
      }
      // ceiling of the walk, red tiles under the feet
      const w0 = Math.min(front, inner),
        w1 = Math.max(front, inner);
      this.b.quad(
        [
          [a, y + 4, w0],
          [b, y + 4, w0],
          [b, y + 4, w1],
          [a, y + 4, w1],
        ],
        [
          [0, 0],
          [w, 0],
          [w, 2.6],
          [0, 2.6],
        ],
        SCAN.plaster,
        [0.85, 0.84, 0.8],
        1,
        0.6,
      );
      this.b.floor(a, w0, b, w1, y + 0.1, SCAN.terracotta);
      this.b.box([a + 0.3, y, front - dir * 0.3], [0.6, 4, 0.6], SCAN.plaster, c, { noBottom: true, noTop: true });
      if (i === n - 1) this.b.box([b - 0.3, y, front - dir * 0.3], [0.6, 4, 0.6], SCAN.plaster, c, { noBottom: true, noTop: true });
      // decoration
      const f = (yy: number, h: number, out: number, k: keyof typeof TRIM, col: Rgb) =>
        this.d.box([(a + b) / 2, yy, front + (dir * out) / 2], [w, h, out], T(k), col, { row: true });
      f(y + 4 - 0.05, 0.5, 0.16, 'tiles', WHITE);
      f(y + 4 + F - 0.2, 0.34, 0.24, 'cornice', [0.95, 0.94, 0.9]);
      f(top - 0.1, 0.6, 0.42, 'cornice', [0.95, 0.94, 0.9]);
      if (!live) this.sign((a + b) / 2, y + 3.55, front, Math.min(4.6, w - 1), turn, shop);
      if (r() > 0.45 && !live) {
        const az = front + dir * 1.5,
          col = pick(r, BRIGHT),
          P: [number, number, number][] = [
            [a + 0.2, y + 2.9, az],
            [b - 0.2, y + 2.9, az],
            [b - 0.2, y + 3.75, front],
            [a + 0.2, y + 3.75, front],
          ],
          q = (dir > 0 ? P : [P[1]!, P[0]!, P[3]!, P[2]!]) as [
            [number, number, number],
            [number, number, number],
            [number, number, number],
            [number, number, number],
          ];
        this.d.quad(
          q,
          [
            [0, 0],
            [w, 0],
            [w, 1],
            [0, 1],
          ],
          T('awning'),
          col,
        );
      }
      // the roof slopes to the street and to the back
      const mid = (front + back) / 2,
        ry = top + 0.35,
        slope = (zA: number, flip: boolean) => {
          const P = [
              [a, ry, zA],
              [b, ry, zA],
              [b, ry + 3.4, mid],
              [a, ry + 3.4, mid],
            ] as [number, number, number][],
            l = Math.hypot(3.4, Math.abs(zA - mid)),
            q = (flip ? [P[1]!, P[0]!, P[3]!, P[2]!] : P) as [
              [number, number, number],
              [number, number, number],
              [number, number, number],
              [number, number, number],
            ];
          this.b.quad(
            q,
            [
              [0, 0],
              [w, 0],
              [w, l],
              [0, l],
            ],
            SCAN.clayroof,
            [0.9 + s * 0.2, 0.9, 0.9],
          );
        };
      slope(Math.max(front, back), false);
      slope(Math.min(front, back), true);
      this.b.box([a + 0.12, top, mid], [0.24, 3.9, 6], SCAN.plaster, c, { noBottom: true });
      if (live) {
        this.solid(a, back, b, inner, y + HIGH + 0.3, top + 3);
        this.solid(a, back, b, inner - DEEP, y, top + 3);
      } else this.solid(a, Math.min(inner, back), b, Math.max(inner, back), y, top + 3);
    }
    if (!own) return null;
    const mid = x1 - w - 0.58,
      inner = front - 2.6,
      X = WIDE / 2,
      c = BRIGHT[7]!;
    this.indoor(own, mid, y + 0.13, inner - DEEP / 2, 0, c, 3.87, true);
    for (const [u, v] of [
      [x1 - w * 2, mid - X],
      [mid + X, x1],
    ] as const) {
      this.b.wall([u, inner], [v, inner], y, y + 4, SCAN.plaster, c);
      this.solid(u, inner - DEEP, v, inner, y, y + 4);
    }
    return [mid, inner];
  }

  /** a family house with a garden */
  house(x0: number, z0: number, x1: number, z1: number, dir: 1 | -1, r: Rng, own?: string): { x: number; z: number; car: V2 } {
    const y = LEVEL + KERB,
      front = dir > 0 ? z1 : z0,
      c = pick(r, PAINT),
      two = r() > 0.35 ? 2 : 1,
      w0 = between(r, 10.5, 12.5),
      d0 = between(r, 9.5, 11.5),
      w = own ? WIDE : w0,
      d = own ? DEEP : d0,
      left = r() > 0.5,
      hx = left ? x0 + 1.8 + w / 2 : x1 - 1.8 - w / 2,
      hz = front - dir * (9.5 + d / 2),
      roof = r() > 0.35 ? SCAN.clayroof : SCAN.slate,
      rc: Rgb = roof === SCAN.clayroof ? [1, 1, 1] : [1.3, 1.3, 1.35];
    this.b.floor(x0, z0, x1, z1, y, SCAN.lawn, [0.95, 1, 0.9]);
    this.town.lawns.push([x0, z0, x1, z1]);
    if (own) {
      r();
      this.indoor(own, hx, y + 0.03, hz, dir > 0 ? 0 : Math.PI, c, HIGH + 0.3, false);
      this.hip(hx - w / 2, hz - d / 2, hx + w / 2, hz + d / 2, y + HIGH + 0.33, 2.7, roof, rc);
    } else {
      const h = this.walls(hx - w / 2, hz - d / 2, hx + w / 2, hz + d / 2, y + 0.25, two, 'home', c, r());
      this.b.box([hx, y, hz], [w + 0.4, 0.26, d + 0.4], SCAN.concrete, [0.8, 0.8, 0.8], { noBottom: true });
      this.hip(hx - w / 2, hz - d / 2, hx + w / 2, hz + d / 2, y + 0.25 + h, 2.6, roof, rc);
      this.solid(hx - w / 2, hz - d / 2, hx + w / 2, hz + d / 2, y, y + h + 2.5);
    }
    // porch, door and drive
    const px = own ? hx : hx + (left ? w / 2 - 2.6 : -w / 2 + 2.6),
      pz = hz + dir * (d / 2 + 1.6);
    this.b.box([px, y + (own ? 2.62 : 2.95), pz], [own ? 3.4 : 4.4, 0.2, 3.4], SCAN.plaster, c);
    for (const s of [-1, 1]) {
      this.d.box([px + s * (own ? 1.5 : 1.95), y, pz + dir * 1.45], [0.24, own ? 2.62 : 2.95, 0.24], SCAN.plaster, [0.95, 0.95, 0.93]);
      this.solid(
        px + s * (own ? 1.5 : 1.95) - 0.13,
        pz + dir * 1.45 - 0.13,
        px + s * (own ? 1.5 : 1.95) + 0.13,
        pz + dir * 1.45 + 0.13,
        y,
        y + 2.7,
      );
    }
    this.b.floor(px - 2.2, Math.min(pz - 1.7, pz + 1.7), px + 2.2, Math.max(pz - 1.7, pz + 1.7), y + (own ? 0.025 : 0.12), SCAN.terracotta);
    if (!own) this.d.box([px, y + 0.3, hz + dir * (d / 2 + 0.03)], [1.15, 2.2, 0.1], T('planks'), [0.8, 0.55, 0.4], { row: true });
    const cx = left ? x1 - 3.4 : x0 + 3.4;
    this.b.floor(
      cx - 1.7,
      Math.min(front, front - dir * 13),
      cx + 1.7,
      Math.max(front, front - dir * 13),
      y + 0.02,
      SCAN.paving,
      [0.9, 0.9, 0.9],
    );
    this.b.floor(px - 0.7, Math.min(front, pz + dir), px + 0.7, Math.max(front, pz + dir), y + 0.021, SCAN.paving, [0.9, 0.9, 0.9]);
    this.town.bare.push(
      [px - 2.3, Math.min(pz - 1.8, pz + 1.8), px + 2.3, Math.max(pz - 1.8, pz + 1.8)],
      [px - 1.5, Math.min(front, pz), px + 1.5, Math.max(front, pz)],
      [cx - 1.75, Math.min(front, front - dir * 13), cx + 1.75, Math.max(front, front - dir * 13)],
    );
    // low wall and hedge towards the street
    const gate = [cx - 1.9, cx + 1.9, px - 0.9, px + 0.9].sort((p, q) => p - q);
    let from = x0;
    for (let i = 0; i < 6; i += 2) {
      const to = i < 4 ? gate[i]! : x1;
      if (to - from > 0.6)
        this.d.box(
          [(from + to) / 2, y, front - dir * 0.2],
          [to - from, 1, 0.4],
          r() > 0.5 ? T('hedge') : SCAN.plaster,
          r() > 0.5 ? WHITE : c,
          { noBottom: true },
        );
      from = i < 4 ? gate[i + 1]! : x1;
    }
    for (const x of [x0, x1]) this.d.box([x, y, (z0 + z1) / 2], [0.22, 1.5, z1 - z0], SCAN.plaster, [0.9, 0.9, 0.88], { noBottom: true });
    this.plant(r() > 0.5 ? 'round' : 'palm', left ? x1 - 7 : x0 + 7, front - dir * between(r, 3, 6), r, y, 0.7);
    if (r() > 0.4) this.plant('bush', own ? hx + dir * 3.2 : hx, hz + dir * (d / 2 + 1), r, y, own ? 0.45 : 0.8);
    for (let i = 0; i < 3; i++)
      this.plant(
        pick(r, ['bush', 'round', 'palm'] as const),
        between(r, x0 + 2, x1 - 2),
        hz - dir * (d / 2 + between(r, 3, 9)),
        r,
        y,
        0.75,
      );
    if (r() > 0.6) this.town.parked.push({ x: cx, z: front - dir * 7, turn: dir > 0 ? 0 : Math.PI, seed: r() });
    return { x: px, z: front + dir * 1.4, car: [cx, front - dir * 7] };
  }

  /** the pavement around a block, with its kerb and what stands on it */
  pavement(b: Block, r: Rng, mat: number = SCAN.paving, lamps = true): void {
    const y = LEVEL + KERB,
      { x0, x1, z0, z1 } = b,
      R = 3;
    // the corners are round, so that cars can turn
    const ring: V2[] = [];
    for (const [cx, cz, a] of [
      [x1 - R, z1 - R, 0],
      [x1 - R, z0 + R, 1],
      [x0 + R, z0 + R, 2],
      [x0 + R, z1 - R, 3],
    ] as const)
      for (let i = 0; i <= 5; i++) {
        const g = Math.PI / 2 - (a + i / 5) * (Math.PI / 2);
        ring.push([cx + Math.cos(g) * R, cz + Math.sin(g) * R]);
      }
    const mid = this.b.v([(x0 + x1) / 2, y, (z0 + z1) / 2], [0, 1, 0], [0, 0], mat, WHITE),
      o = this.b.o,
      ix = ring.map(p => this.b.v([p[0], y, p[1]], [0, 1, 0], [p[0] - o[0], o[2] - p[1]], mat, WHITE));
    void mid;
    // a frame between the kerb and the land of the houses
    const inn: V2[] = ring.map(p => [clamp(p[0], x0 + WALK, x1 - WALK), clamp(p[1], z0 + WALK, z1 - WALK)]),
      jx = inn.map(p => this.b.v([p[0], y, p[1]], [0, 1, 0], [p[0] - o[0], o[2] - p[1]], mat, WHITE));
    ring.forEach((_, i) => {
      const j = (i + 1) % ring.length;
      this.b.tri(ix[i]!, ix[j]!, jx[j]!);
      this.b.tri(ix[i]!, jx[j]!, jx[i]!);
      const p = ring[i]!,
        q = ring[j]!;
      this.b.wall(p, q, LEVEL - 0.05, y, T('kerb'), WHITE, { v: 1 });
    });
    if (!lamps) return;
    const every = (from: number, to: number, step: number, f: (t: number, k: number) => void) => {
      const n = Math.max(1, Math.floor((to - from) / step));
      for (let i = 0; i <= n; i++) f(from + ((to - from) * i) / n, i);
    };
    every(x0 + 9, x1 - 9, 30, x => {
      this.prop('lamp', x, z0 + 0.8, Math.PI);
      this.prop('lamp', x, z1 - 0.8, 0);
    });
    every(z0 + 22, z1 - 22, 34, z => {
      this.prop('lamp', x0 + 0.8, z, -Math.PI / 2);
      this.prop('lamp', x1 - 0.8, z, Math.PI / 2);
    });
    every(x0 + 16, x1 - 16, 13, (x, k) => {
      const kind: PlantName = b.j >= 7 ? 'palm' : (b.i + b.j) % 3 ? 'round' : 'rain';
      if (k % 2) {
        this.plant(kind, x, z0 + 1.25, r, y, kind === 'rain' ? 0.5 : 0.8);
        this.plant(kind, x, z1 - 1.25, r, y, kind === 'rain' ? 0.5 : 0.8);
      } else if (r() > 0.55) this.prop(r() > 0.5 ? 'bench' : 'bin', x + 3, z1 - 1, 0);
    });
  }

  /** a street between two crossings */
  street(s: Road): void {
    const [ax, az] = s.a,
      [bx, bz] = s.b,
      ew = az === bz,
      h1 = halfOf(ew ? 'x' : 'z', ew ? ax : az),
      h2 = halfOf(ew ? 'x' : 'z', ew ? bx : bz),
      len = (ew ? bx - ax : bz - az) - h1 - h2,
      col: Rgb = [s.half / 20, s.kind === 'street' ? 0.1 : 0.4, 0],
      y = LEVEL,
      strip = (from: number, to: number, mat: number, v0: number) => {
        // u across the street, v along it
        const h = s.half;
        if (ew)
          this.b.quad(
            [
              [from, y, az + h],
              [to, y, az + h],
              [to, y, az - h],
              [from, y, az - h],
            ],
            [
              [-h, v0],
              [-h, v0 + to - from],
              [h, v0 + to - from],
              [h, v0],
            ],
            mat,
            col,
            1,
            1,
            [0, 1, 0],
          );
        else
          this.b.quad(
            [
              [ax - h, y, to],
              [ax + h, y, to],
              [ax + h, y, from],
              [ax - h, y, from],
            ],
            [
              [-h, v0 + to - from],
              [h, v0 + to - from],
              [h, v0],
              [-h, v0],
            ],
            mat,
            col,
            1,
            1,
            [0, 1, 0],
          );
      },
      p0 = (ew ? ax : az) + h1,
      R = 3,
      Z = 3.2;
    // crossing for people, then the lines
    strip(p0 - 0, p0 + R, MAT.road, -900);
    strip(p0 + R, p0 + R + Z, MAT.zebra, 0);
    const n = Math.max(1, Math.round((len - 2 * (R + Z)) / 40)),
      from = p0 + R + Z,
      long = len - 2 * (R + Z);
    for (let i = 0; i < n; i++) strip(from + (long * i) / n, from + (long * (i + 1)) / n, MAT.road, (long * i) / n);
    strip(p0 + len - R - Z, p0 + len - R, MAT.zebra, 0);
    strip(p0 + len - R, p0 + len, MAT.road, -900);
  }

  streets(): void {
    // plain asphalt where streets meet
    XS.forEach((x, i) =>
      ZS.forEach((z, j) => {
        if (x > -240 && x < 0 && z > -600 && z < -400) return;
        if (x > -480 && x < -360 && z > -400 && z < -200) return;
        this.piece(x, z);
        const hx = halfOf('x', x),
          hz = halfOf('z', z);
        this.b.floor(x - hx - 3, z - hz - 3, x + hx + 3, z + hz + 3, LEVEL - 0.012, SCAN.asphalt);
        // every street belongs to the crossing at its beginning
        for (const s of ROADS) if (s.a[0] === x && s.a[1] === z) this.street(s);
        const big = i > 2 && i < 9 && j > 1 && j < 8;
        if (big && (i + j) % 2 === 0)
          for (const [dx, dz, t] of [
            [1, 1, 0],
            [-1, -1, Math.PI],
            [1, -1, Math.PI / 2],
            [-1, 1, -Math.PI / 2],
          ] as const)
            this.prop('signal', x + dx * (hx + 1), z + dz * (hz + 1), t, LEVEL + KERB, 1, (i * 16 + j) / 256);
        else if (j < 9 && i < 12 && (i + j) % 3 === 0)
          this.plate(x + hx + 1.2, z + hz + 4.5, 0, (['fifty', 'walk', 'stop', 'thirty'] as const)[(i + j) % 4]!);
      }),
    );
    // edges of the town and the river: a narrow pavement
    const y = LEVEL + KERB,
      side = (x0: number, z0: number, x1: number, z1: number, mat: number = SCAN.paving) => {
        this.piece((x0 + x1) / 2, (z0 + z1) / 2);
        this.b.floor(x0, z0, x1, z1, y, mat);
        this.b.wall([x0, z1], [x1, z1], LEVEL - 2.6, y, SCAN.concrete, [0.8, 0.8, 0.8]);
        this.b.wall([x1, z1], [x1, z0], LEVEL - 2.6, y, SCAN.concrete, [0.8, 0.8, 0.8]);
        this.b.wall([x1, z0], [x0, z0], LEVEL - 2.6, y, SCAN.concrete, [0.8, 0.8, 0.8]);
        this.b.wall([x0, z0], [x0, z1], LEVEL - 2.6, y, SCAN.concrete, [0.8, 0.8, 0.8]);
      },
      rail = (a: V2, b: V2) => {
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        this.d.quad(
          [
            [a[0], y, a[1]],
            [b[0], y, b[1]],
            [b[0], y + 1.05, b[1]],
            [a[0], y + 1.05, a[1]],
          ],
          [
            [0, 0],
            [l, 0],
            [l, 1],
            [0, 1],
          ],
          T('railing'),
          [0.8, 0.85, 0.85],
        );
      };
    for (let j = 0; j + 1 < ZS.length; j++) {
      const a = ZS[j]!,
        b = ZS[j + 1]!,
        h = (z: number) => (z === -400 || z === -200 || z === 0 || z === 290 ? halfOf('z', z) : 0);
      side(360 + 8.5, a + h(a), 372.5, b - h(b));
      rail([372.3, a + h(a)], [372.3, b - h(b)]);
      side(497.5, a + h(a), 510 - 6, b - h(b));
      rail([497.7, b - h(b)], [497.7, a + h(a)]);
      side(-729, a, -726, b);
      side(756, a, 759, b);
    }
    for (let i = 0; i + 1 < XS.length; i++) if (XS[i] !== 360) side(XS[i]!, -609, XS[i + 1]!, -606);
    // bridges
    for (const s of ROADS.filter(q => q.bridge)) {
      const z = s.a[1],
        h = s.half;
      this.piece(435, z);
      for (const k of [-1, 1] as const) {
        this.b.floor(368, z + (k > 0 ? h : -h - 2.6), 504, z + (k > 0 ? h + 2.6 : -h), y, SCAN.paving);
        this.b.wall(k > 0 ? [504, z + h] : [368, z - h], k > 0 ? [368, z + h] : [504, z - h], LEVEL - 0.05, y, T('kerb'), WHITE, { v: 1 });
        this.b.box([436, LEVEL - 1.7, z + k * (h + 2.7)], [136, 1.86, 0.4], SCAN.concrete, [0.95, 0.95, 0.93]);
        rail(k > 0 ? [368, z + h + 2.6] : [504, z - h - 2.6], k > 0 ? [504, z + h + 2.6] : [368, z - h - 2.6]);
        for (let x = 380; x < 500; x += 24) this.prop('lamp', x, z + k * (h + 1.9), k > 0 ? 0 : Math.PI);
        // the arch above the bridge
        const pts = Array.from(
          { length: 15 },
          (_, i) => [386 + (i * 100) / 14, y + Math.sin((i / 14) * Math.PI) * 13, z + k * (h + 2.7)] as const,
        );
        for (let i = 0; i < 14; i++) {
          this.b.pole(pts[i]!, pts[i + 1]!, 0.42, 0.42, MAT.paint, [0.85, 0.86, 0.84], 8);
          if (i) this.b.pole([pts[i]![0], y, pts[i]![2]], pts[i]!, 0.06, 0.06, MAT.metal, GREY, 5);
        }
      }
      this.b.quad(
        [
          [370, LEVEL - 1.7, z - h - 2.6],
          [502, LEVEL - 1.7, z - h - 2.6],
          [502, LEVEL - 1.7, z + h + 2.6],
          [370, LEVEL - 1.7, z + h + 2.6],
        ],
        [
          [0, 0],
          [132, 0],
          [132, 20],
          [0, 20],
        ],
        SCAN.concrete,
        [0.7, 0.7, 0.7],
      );
      for (const x of [404, 436, 468]) this.b.box([x, -7, z], [2.4, 9.4, h * 2 + 3], SCAN.concrete, [0.85, 0.85, 0.83]);
    }
  }

  /** the walk along the beach, piers and boats */
  shore(r: Rng): void {
    const y = LEVEL + KERB;
    for (let i = 0; i + 1 < XS.length; i++) {
      const a = XS[i]!,
        b = XS[i + 1]!;
      if (a === 360) continue;
      this.piece((a + b) / 2, 302);
      this.b.floor(a, 298.5, b, 307, y, SCAN.cobble);
      this.b.wall([b, 298.5], [a, 298.5], LEVEL - 0.05, y, T('kerb'), WHITE, { v: 1 });
      this.b.wall([a, 307], [b, 307], 0, y, SCAN.concrete, [0.9, 0.88, 0.84]);
      this.d.box([(a + b) / 2, y, 306.8], [b - a, 0.5, 0.4], SCAN.granite, [1.6, 1.6, 1.6], { noBottom: true });
      for (let x = a + 8; x < b; x += 15) {
        this.plant('palm', x, 304.6, r, y, 1.05);
        this.prop('lamp', x + 7.5, 299.4, Math.PI);
        if (r() > 0.4) this.prop('bench', x + 4, 304.8, Math.PI);
        if (x < 340 && r() > 0.35) {
          const z = between(r, 314, 326),
            gy = this.land.at(x, z);
          this.prop('umbrella', x, z, r() * 6, gy, 1, r(), pick(r, BRIGHT));
          this.prop('lounger', x + 1.4, z + 0.4, between(r, -0.2, 0.2), gy, 1, r());
          this.prop('lounger', x - 1.4, z + 0.4, between(r, -0.2, 0.2), gy, 1, r());
        }
      }
      // steps down to the sand
      const m = (a + b) / 2;
      for (let k = 0; k < 9; k++) this.b.box([m, y - 0.5 - k * 0.24, 307.4 + k * 0.42], [9, 0.5, 0.5], SCAN.granite, [1.8, 1.8, 1.75]);
    }
    for (const p of PIERS) {
      this.piece(p.x, (p.z0 + p.z1) / 2);
      this.b.box([p.x, PIER_Y - 0.3, (p.z0 + 6 + p.z1) / 2], [p.half * 2, 0.3, p.z1 - p.z0 - 6], T('planks'), [1, 1, 1]);
      const n = Math.round((p.z1 - p.z0 - 6) / 0.4);
      for (let k = 0; k < n; k++)
        this.d.box(
          [p.x, PIER_Y - 0.002, p.z0 + 6.2 + k * 0.4],
          [p.half * 2 + 0.1, 0.03, 0.385],
          T('planks'),
          k % 3 ? [1.1, 1.05, 1] : [0.96, 0.92, 0.88],
          {
            row: true,
            noBottom: true,
          },
        );
      for (let k = 0; k < 9; k++)
        this.b.box(
          [p.x, PIER_Y - 0.3 + (LEVEL - PIER_Y) * (1 - k / 9), p.z0 + 2 + k * 0.6],
          [p.half * 2, 0.3, 0.64],
          SCAN.concrete,
          [0.9, 0.9, 0.9],
        );
      for (let z = p.z0 + 10; z < p.z1; z += 9)
        for (const s of [-1, 1]) {
          this.b.pole(
            [p.x + s * (p.half + 0.1), -5, z],
            [p.x + s * (p.half + 0.1), PIER_Y + 0.75, z],
            0.16,
            0.14,
            T('planks'),
            [0.7, 0.7, 0.7],
            7,
            true,
          );
          if ((z - p.z0) % 27 < 9) this.prop('lamp', p.x + s * (p.half - 0.3), z + 3, s > 0 ? Math.PI / 2 : -Math.PI / 2, PIER_Y, 0.55);
        }
    }
  }

  airport(r: Rng): void {
    const y = LEVEL,
      W = RUNWAY.x1 - RUNWAY.x0,
      col: Rgb = [RUNWAY.half / 20, 0.95, 0];
    for (let i = 0; i < 6; i++) {
      const a = RUNWAY.x0 + (W * i) / 6,
        b = a + W / 6;
      this.piece((a + b) / 2, RUNWAY.z);
      this.b.quad(
        [
          [a, y, RUNWAY.z + RUNWAY.half],
          [b, y, RUNWAY.z + RUNWAY.half],
          [b, y, RUNWAY.z - RUNWAY.half],
          [a, y, RUNWAY.z - RUNWAY.half],
        ],
        [
          [-RUNWAY.half, a - RUNWAY.x0],
          [-RUNWAY.half, b - RUNWAY.x0],
          [RUNWAY.half, b - RUNWAY.x0],
          [RUNWAY.half, a - RUNWAY.x0],
        ],
        MAT.road,
        col,
        1,
        1,
        [0, 1, 0],
      );
      for (let x = a; x < b; x += 24)
        for (const s of [-1, 1]) this.b.box([x, y, RUNWAY.z + s * (RUNWAY.half + 0.6)], [0.3, 0.25, 0.3], MAT.lamp, [1, 0.9, 0.6]);
      // where planes roll to the runway
      this.b.floor(a, 4, b, 26, y - 0.02, SCAN.concrete, [0.75, 0.75, 0.74]);
      this.b.floor(a, 26, b, RUNWAY.z - RUNWAY.half, y - 0.15, SCAN.lawn);
      this.b.floor(a, RUNWAY.z + RUNWAY.half, b, 125, y - 0.15, SCAN.lawn);
      if (i === 0 || i === 3 || i === 5)
        this.b.floor((a + b) / 2 - 11, 25, (a + b) / 2 + 11, RUNWAY.z - RUNWAY.half + 0.5, y - 0.02, SCAN.concrete, [0.75, 0.75, 0.74]);
    }
    const t = TERMINAL;
    this.piece(t.x, t.z);
    this.b.floor(-1500, -78, -980, 4, y - 0.02, SCAN.concrete, [0.85, 0.85, 0.84]);
    this.b.floor(-1500, AIRFIELD.z0, -980, -78, y - 0.03, SCAN.paving, [0.95, 0.95, 0.95]);
    this.walls(t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2, y, 2, 'hall', [0.95, 0.95, 0.95], 0.4);
    this.solid(t.x - t.w / 2, t.z - t.d / 2, t.x + t.w / 2, t.z + t.d / 2, y, y + 9.2);
    // a roof like a wave
    const rows = Array.from({ length: 9 }, (_, j) =>
      Array.from({ length: 41 }, (_, i) => {
        const x = t.x - t.w / 2 - 6 + ((t.w + 12) * i) / 40,
          z = t.z + t.d / 2 + 8 - ((t.d + 16) * j) / 8;
        return [x, y + 9.6 + Math.sin((i / 40) * Math.PI * 4) * 1.5 + Math.sin((j / 8) * Math.PI) * 2.2, z] as const;
      }),
    );
    this.b.sheet(rows, SCAN.sheet, [1.5, 1.52, 1.55], { u: 60, v: 26 });
    this.sign(t.x, y + 7.4, t.z - t.d / 2, 22, Math.PI, 'LAPANGAN TERBANG');
    for (let x = t.x - 54; x <= t.x + 54; x += 13.5)
      for (const s of [-1, 1])
        this.b.pole([x, y, t.z + s * (t.d / 2 + 6)], [x, y + 10, t.z + s * (t.d / 2 + 6)], 0.35, 0.3, MAT.paint, [0.9, 0.9, 0.9], 10);
    // control tower
    const tx = -1360,
      tz = -100;
    this.piece(tx, tz);
    this.b.pole([tx, y, tz], [tx, y + 30, tz], 3.2, 2.6, SCAN.concrete, [1.1, 1.1, 1.1], 16);
    this.b.pole([tx, y + 30, tz], [tx, y + 32, tz], 2.6, 6, SCAN.concrete, [1.1, 1.1, 1.1], 16);
    this.b.pole([tx, y + 32, tz], [tx, y + 36.5, tz], 5.6, 6.4, MAT.glass, [0.5, 0.7, 0.75], 16);
    this.b.pole([tx, y + 36.5, tz], [tx, y + 37.6, tz], 6.8, 6.6, MAT.paint, [0.92, 0.92, 0.92], 16, true);
    this.b.pole([tx, y + 37.6, tz], [tx, y + 46, tz], 0.15, 0.06, MAT.metal, GREY, 6);
    this.solid(tx - 3, tz - 3, tx + 3, tz + 3, y, y + 38);
    for (const [k, x] of [-1110, -1050].entries()) {
      this.piece(x, -58);
      this.walls(x - 22, -76, x + 22, -44, y, 1, 'shed', [0.95, 0.96, 1], k, 's');
      const arc = Array.from({ length: 2 }, (_, j) =>
        Array.from(
          { length: 17 },
          (_, i) => [x - 23 + (46 * i) / 16, y + 6.5 + Math.sin((i / 16) * Math.PI) * 5.5, j ? -77 : -43] as const,
        ),
      );
      this.b.sheet(arc, SCAN.sheet, [1.3, 1.35, 1.4], { u: 48, v: 34 });
      this.b.wall([x - 16, -43.9], [x + 16, -43.9], y, y + 6.4, T('shutter'), [0.9, 0.95, 1], { v: 1 });
      this.solid(x - 22, -76, x + 22, -44, y, y + 11);
    }
    this.prop('windsock', -1000, 40, 0, y);
    for (let x = -1480; x < -1000; x += 26) this.prop('lamp', x, -148, 0, y);
    for (let x = -1470; x < -1010; x += 22) if (Math.abs(x + 1260) > 70) this.plant('palm', x, -160, r, y, 1);
    this.town.places.push({ id: 'airport', name: 'Airport', x: t.x, z: t.z - t.d / 2 - 9, turn: Math.PI });
  }

  school(r: Rng): void {
    const s = SCHOOL,
      y = LEVEL + KERB,
      cx = (s.x0 + s.x1) / 2;
    this.piece(cx, (s.z0 + s.z1) / 2);
    this.pavement({ ...s, i: 2, j: 3 }, r);
    const a = s.x0 + WALK,
      b = s.x1 - WALK;
    this.b.floor(a, s.z0 + WALK, b, s.z1 - WALK, y - 0.005, SCAN.lawn);
    this.town.lawns.push([a, s.z0 + WALK, b, -300]);
    // three wings around a yard, like many schools here
    const c: Rgb = hex(0xf4ead2),
      wing = (x0: number, z0: number, x1: number, z1: number, n: number, blind = '') => {
        const h = this.walls(x0, z0, x1, z1, y, n, 'class', c, r(), blind);
        this.hip(x0, z0, x1, z1, y + h, 3, SCAN.clayroof, [1, 1, 1], 1.4);
        this.solid(x0, z0, x1, z1, y, y + h + 2);
        for (let i = 1; i < n; i++)
          this.d.box([(x0 + x1) / 2, y + i * 3.6 - 0.2, (z0 + z1) / 2], [x1 - x0 + 0.5, 0.3, z1 - z0 + 0.5], T('ledge'), hex(0x3d74b8), {
            row: true,
          });
      };
    wing(a + 6, -250, b - 6, -236, 3);
    wing(a + 6, -285, a + 18, -250, 2, 's');
    wing(b - 18, -285, b - 6, -250, 2, 's');
    this.b.floor(a + 18, -285, b - 18, -250, y + 0.01, SCAN.terracotta);
    this.b.floor(cx - 9, -236, cx + 9, s.z1 - WALK, y + 0.01, SCAN.paving);
    this.b.box([cx, y + 3.4, -232.5], [16, 0.4, 7], SCAN.plaster, c);
    for (const k of [-7, 7]) this.b.box([cx + k, y, -229.6], [0.6, 3.4, 0.6], SCAN.plaster, c);
    this.sign(cx, y + 5.1, -236, 13, 0, 'SEKOLAH SURIA');
    this.b.pole([cx - 13, y, -222], [cx - 13, y + 11, -222], 0.09, 0.05, MAT.metal, [0.8, 0.8, 0.8], 8);
    // running track and goals
    const tz = -344,
      ring = (rx: number, rz: number, w: number, yy: number, mat: number, col: Rgb) => {
        const rows = [0, 1].map(j =>
          Array.from({ length: 49 }, (_, i) => {
            const g = (i / 48) * Math.PI * 2,
              k = j ? w : 0;
            return [cx + Math.cos(g) * (rx - k), yy, tz - Math.sin(g) * (rz - k)] as const;
          }),
        );
        this.b.sheet(rows, mat, col, { u: 180, v: w });
      };
    ring(46, 36, 6, y + 0.02, SCAN.terracotta, [1.5, 0.9, 0.7]);
    for (const k of [0, 2, 4, 6]) ring(46 - k, 36 - k, 0.09, y + 0.035, SCAN.plaster, WHITE);
    this.prop('goal', cx - 30, tz, Math.PI / 2, y);
    this.prop('goal', cx + 30, tz, -Math.PI / 2, y);
    for (let i = 0; i < 12; i++) this.plant('rain', i < 6 ? a + 3 : b - 3, -380 + (i % 6) * 15, r, y, 0.62);
    this.town.places.push({ id: 'school', name: 'School', x: cx, z: s.z1 - 1.2, turn: 0 });
  }

  park(r: Rng): void {
    const p = PARK,
      y = LEVEL + KERB;
    this.piece((p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2);
    const k = { ...p, i: 4, j: 1 };
    this.pavement(k, r, SCAN.paving);
    // the grass of the park is the land itself (see land/ground.ts); paths lie on it
    const path = (pts: V2[], w: number) => {
      const rows = [1, -1].map(s =>
        pts.map((q, i) => {
          const a = pts[Math.max(0, i - 1)]!,
            b = pts[Math.min(pts.length - 1, i + 1)]!,
            l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
          return [q[0] - ((b[1] - a[1]) / l) * w * s, y + 0.03, q[1] + ((b[0] - a[0]) / l) * w * s] as const;
        }),
      );
      this.b.sheet(rows, SCAN.cobble, WHITE, { u: pts.length * 4, v: w * 2 });
    };
    const loop: V2[] = Array.from({ length: 61 }, (_, i) => {
      const g = (i / 60) * Math.PI * 2;
      return [-128 + Math.cos(g) * 82, -496 + Math.sin(g) * 58 * (1 + 0.08 * Math.sin(g * 3))];
    });
    path(loop, 2);
    for (const [a, b] of [
      [
        [-232, -500],
        [-209, -498],
      ],
      [
        [-8, -500],
        [-46, -496],
      ],
      [
        [-120, -408],
        [-126, -437],
      ],
      [
        [-120, -592],
        [-126, -555],
      ],
    ] as const)
      path(
        Array.from({ length: 8 }, (_, i) => [lerp(a[0], b[0], i / 7), lerp(a[1], b[1], i / 7)]),
        1.8,
      );
    for (let i = 0; i < 74; i++) {
      const x = between(r, p.x0 + 6, p.x1 - 6),
        z = between(r, p.z0 + 6, p.z1 - 6),
        d = Math.hypot((x + 128) / 82, (z + 496) / 58);
      if (d < 1.12) continue;
      this.plant(pick(r, ['rain', 'round', 'round', 'palm', 'bush'] as const), x, z, r, y - 0.1, 1);
    }
    for (let i = 0; i < 14; i++) {
      const g = (i / 14) * Math.PI * 2;
      this.prop('bench', -128 + Math.cos(g) * 86, -496 + Math.sin(g) * 61, -g + Math.PI / 2 + Math.PI, y);
      if (i % 2) this.prop('lamp', -128 + Math.cos(g + 0.2) * 85.5, -496 + Math.sin(g + 0.2) * 60.5, 0, y, 0.6);
    }
    this.town.lawns.push([p.x0 + 4, p.z0 + 4, p.x1 - 4, p.z1 - 4]);
    this.town.places.push({ id: 'park', name: 'Lake park', x: -120, z: -407, turn: 0 });
  }

  /** a house with a job: bank, clinic, market ... with its door and its sign */
  special(
    id: string,
    name: string,
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    dir: 1 | -1,
    floors: number,
    st: FrontName,
    c: Rgb,
    shop: Shop,
    r: Rng,
    plate?: Plate,
  ): void {
    const y = LEVEL + KERB,
      z = dir > 0 ? z1 : z0,
      cx = (x0 + x1) / 2;
    const h = this.walls(x0, z0, x1, z1, y, 1, 'shop', c, r()) + this.walls(x0, z0, x1, z1, y + 4, floors, st, c, r());
    this.flatRoof(x0, z0, x1, z1, y + h, r, 1);
    this.solid(x0, z0, x1, z1, y, y + h);
    this.b.box([cx, y + 3.7, z + dir * 1.3], [Math.min(14, x1 - x0 - 2), 0.35, 2.8], SCAN.plaster, c);
    for (const s of [-1, 1])
      this.b.pole([cx + s * 4.6, y, z + dir * 2.4], [cx + s * 4.6, y + 3.7, z + dir * 2.4], 0.16, 0.16, MAT.paint, [0.9, 0.9, 0.9], 10);
    this.sign(cx, y + 4.95, z + dir * 0.05, Math.min(11, x1 - x0 - 3), dir > 0 ? 0 : Math.PI, shop);
    if (plate) this.plate(cx + 7, z + dir * 3.4, dir > 0 ? 0 : Math.PI, plate);
    this.town.places.push({ id, name, x: cx, z: z + dir * 3.6, turn: dir > 0 ? 0 : Math.PI });
  }

  block(b: Block): void {
    const r = rng(b.i * 97 + b.j * 13 + 5),
      { i, j } = b,
      y = LEVEL + KERB,
      x0 = b.x0 + WALK,
      x1 = b.x1 - WALK,
      z0 = b.z0 + WALK,
      z1 = b.z1 - WALK,
      w = x1 - x0,
      cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2,
      at = `${i},${j}`;
    if ((i === 4 || i === 5) && j < 2) return;
    if (i === 2 && (j === 2 || j === 3)) return;
    this.piece(cx, cz);
    this.pavement(b, r, i >= 4 && i <= 8 && j >= 2 && j <= 6 ? SCAN.granite : SCAN.paving);
    const ground = (mat: number, c: Rgb = WHITE) => this.b.floor(x0, z0, x1, z1, y - 0.004, mat, c);
    // special houses first
    const S = SPECIAL[at];
    if (S) {
      ground(S.lawn ? SCAN.lawn : SCAN.paving);
      if (S.lawn) this.town.lawns.push([x0, z0, x1, z1]);
      const hw = S.w / 2;
      const zz: [number, number] = S.dir > 0 ? [z1 - 5 - S.d, z1 - 5] : [z0 + 5, z0 + 5 + S.d];
      this.special(S.id, S.name, cx - hw, zz[0], cx + hw, zz[1], S.dir, S.floors, S.st, hex(S.c), S.shop, r, S.plate);
      // smaller houses fill the back of the block
      const bz: [number, number] = S.dir > 0 ? [z0 + 1, zz[0] - 9] : [zz[1] + 9, z1 - 1];
      if (bz[1] - bz[0] > 12)
        for (let k = 0; k < 3; k++) {
          const a = x0 + 1 + (k * (w - 2)) / 3;
          this.tower(
            a + 1,
            bz[0] + 1,
            a + (w - 2) / 3 - 1,
            bz[1] - 1,
            2 + Math.floor(r() * 5),
            pick(r, ['flat', 'brick', 'grid', 'ribbon'] as const),
            pick(r, PAINT),
            r,
          );
        }
      for (let k = 0; k < 6; k++)
        this.plant(pick(r, ['palm', 'round', 'bush'] as const), between(r, x0 + 2, x1 - 2), S.dir > 0 ? zz[0] - 4 : zz[1] + 4, r, y, 0.7);
      for (const s of [-1, 1])
        for (let k = 0; k < 3; k++)
          this.town.parked.push({
            x: cx + s * (hw + 6 + k * 3.1),
            z: S.dir > 0 ? z1 - 9 : z0 + 9,
            turn: S.dir > 0 ? 0 : Math.PI,
            seed: r(),
          });
      return;
    }
    if ((i < 2 && j < 5) || (i === 2 && j < 2)) {
      const n = 4;
      for (let k = 0; k < n; k++) {
        const a = x0 + (w * k) / n,
          e = x0 + (w * (k + 1)) / n;
        const sell = HOMES.find(q => q.at === at && q.k === k),
          h1 = this.house(a, cz, e, z1, 1, r, sell?.south ? sell.id : undefined),
          h2 = this.house(a, z0, e, cz, -1, r, sell && !sell.south ? sell.id : undefined);
        if (sell) {
          const h = sell.south ? h1 : h2;
          this.town.homes.push({
            id: sell.id,
            name: sell.name,
            price: sell.price,
            x: h.x,
            z: h.z,
            turn: sell.south ? 0 : Math.PI,
            car: h.car,
          });
        }
      }
      return;
    }
    if (i < 4 && j >= 4 && j < 8) {
      ground(SCAN.concrete, [0.8, 0.8, 0.8]);
      const sell = HOMES.find(q => q.at === at),
        door = this.row(x0, x1, z1, 1, r, at === '3,7' ? 'KEDAI ROTI SURIA' : undefined, sell?.id);
      this.row(x0, x1, z0, -1, r);
      if (at === '3,7') this.town.places.push({ id: 'bakery', name: 'Bakery', x: x0 + 3.2, z: z1 + 1.6, turn: 0 });
      if (sell && door)
        this.town.homes.push({
          id: sell.id,
          name: sell.name,
          price: sell.price,
          x: door[0],
          z: z1 + 1.6,
          turn: 0,
          car: [x1 - 9, b.z1 + 2.2],
        });
      return;
    }
    if ((i === 3 && j < 2) || (i >= 10 && j < 3)) {
      ground(SCAN.lawn);
      this.town.lawns.push([x0, z0, x1, z1]);
      const c = pick(r, PAINT),
        sell = HOMES.find(q => q.at === at);
      this.tower(x0 + 6, z0 + 6, x1 - 6, z0 + 20, 9 + Math.floor(r() * 9), 'terrace', c, r, false);
      const door = this.tower(x0 + 6, z1 - 20, x1 - 6, z1 - 6, 7 + Math.floor(r() * 7), 'terrace', c, r, false, sell?.id);
      this.b.floor(cx - 14, cz - 7, cx + 14, cz + 7, y + 0.01, SCAN.terracotta);
      for (let k = 0; k < 14; k++)
        this.plant(
          pick(r, ['round', 'palm', 'bush', 'rain'] as const),
          between(r, x0 + 3, x1 - 3),
          pick(r, [z0 + 25, z1 - 25]) + between(r, -2, 2),
          r,
          y,
          0.75,
        );
      if (sell && door)
        this.town.homes.push({
          id: sell.id,
          name: sell.name,
          price: sell.price,
          x: door[0],
          z: z1 - 4.6,
          turn: 0,
          car: [cx + 8, z1 - 3],
        });
      return;
    }
    if (i >= 10) {
      ground(SCAN.concrete, [0.72, 0.72, 0.72]);
      const n = j > 6 ? 3 : 2;
      for (let k = 0; k < n; k++) {
        const a = x0 + 3 + ((w - 6) * k) / n,
          e = a + (w - 6) / n - 4;
        const h = this.walls(
          a,
          z0 + 5,
          e,
          z1 - 12,
          y,
          1 + (r() > 0.6 ? 1 : 0),
          'shed',
          pick(r, [hex(0xc9d3da), hex(0xb7c4b0), hex(0xd6c0a4), hex(0x9fb4c8)]),
          r(),
        );
        this.hip(a, z0 + 5, e, z1 - 12, y + h, 3.2, SCAN.sheet, [1.1, 1.15, 1.2], 0.6);
        this.solid(a, z0 + 5, e, z1 - 12, y, y + h + 2);
        for (const s of [0.28, 0.72])
          this.d.box([lerp(a, e, s), y, z1 - 11.9], [5, 4.6, 0.16], T('shutter'), [0.9, 0.95, 1], { row: true });
        for (let q = 0; q < 5; q++) this.prop('crate', between(r, a, e), z1 - between(r, 3, 8), r() * 3, y, between(r, 0.8, 1.3), r());
      }
      return;
    }
    // the middle of the town
    const near = clamp(1 - Math.hypot(cx - 60, (cz + 150) * 1.1) / 420),
      tall = () => Math.round(5 + near * near * 34 * between(r, 0.55, 1.15) + r() * 4);
    ground(SCAN.granite, [1.5, 1.5, 1.5]);
    const tint = (st: FrontName): Rgb => (st === 'brick' ? WHITE : st === 'glass' ? [1.6, 1.7, 1.8] : pick(r, PAINT)),
      style = (): FrontName =>
        pick(
          r,
          near > 0.5
            ? (['glass', 'glass', 'bronze', 'grid', 'ribbon'] as const)
            : (['grid', 'ribbon', 'terrace', 'brick', 'flat', 'bronze'] as const),
        ),
      put = (a: number, c: number, e: number, g: number, f = tall()) => {
        const st = style();
        this.tower(a, c, e, g, f, st, tint(st), r);
      },
      plan = Math.floor(r() * 3);
    if (j === 8) {
      // hotels look at the sea
      this.tower(x0 + 4, z0 + 14, x1 - 4, z0 + 34, 8 + Math.floor(r() * 10), 'terrace', hex(0xf6f3ec), r);
      this.b.floor(x0 + 10, z1 - 26, x1 - 10, z1 - 6, y + 0.01, SCAN.terracotta);
      for (let k = 0; k < 10; k++) this.plant('palm', between(r, x0 + 3, x1 - 3), z1 - 3, r, y, 0.95);
      for (let k = 0; k < 7; k++) this.prop('table', x0 + 14 + k * 11, z1 - 14 + (k % 2) * 5, r(), y, 1, r(), pick(r, BRIGHT));
    } else if (plan === 0) {
      put(cx - 21, cz - 19, cx + 21, cz + 19, Math.round(tall() * 1.25));
      for (const s of [-1, 1]) {
        for (let k = 0; k < 4; k++) this.plant('palm', cx + s * 34, cz - 24 + k * 16, r, y, 0.95);
        this.prop('bench', cx + s * 30, cz, s > 0 ? Math.PI / 2 : -Math.PI / 2, y);
      }
    } else if (plan === 1) {
      put(x0 + 2, z0 + 2, cx - 5, z1 - 2);
      put(cx + 5, z0 + 2, x1 - 2, cz - 4);
      put(cx + 5, cz + 4, x1 - 2, z1 - 2, 4 + Math.floor(r() * 6));
    } else {
      put(x0 + 2, z0 + 2, cx - 4, cz - 4);
      put(cx + 4, z0 + 2, x1 - 2, cz - 4, 4 + Math.floor(r() * 8));
      put(x0 + 2, cz + 4, cx - 4, z1 - 2, 4 + Math.floor(r() * 8));
      put(cx + 4, cz + 4, x1 - 2, z1 - 2);
    }
  }

  /** the road to the airport, and the one that winds up the hill */
  country(r: Rng): void {
    const lay = (line: readonly { x: number; z: number; y: number }[], half: number, up: number) => {
      const N = 12;
      for (let i = 0; i + 1 < line.length; i += N) {
        const part = line.slice(i, i + N + 1),
          m = part[Math.floor(part.length / 2)]!;
        this.piece(m.x, m.z);
        const at = (k: number) => {
            const a = line[Math.max(0, k - 1)]!,
              b = line[Math.min(line.length - 1, k + 1)]!,
              l = Math.hypot(b.x - a.x, b.z - a.z) || 1;
            return { p: line[k]!, nx: (b.z - a.z) / l, nz: -(b.x - a.x) / l };
          },
          col: Rgb = [half / 20, 0.7, 0];
        for (let k = i; k < Math.min(line.length - 1, i + N); k++) {
          const a = at(k),
            b = at(k + 1),
            P = (q: typeof a, s: number, dy = 0) => [q.p.x + q.nx * s, q.p.y + up + dy, q.p.z + q.nz * s] as [number, number, number],
            v0 = k * 6,
            v1 = v0 + 6;
          this.b.quad(
            [P(a, half), P(b, half), P(b, -half), P(a, -half)],
            [
              [-half, v0],
              [-half, v1],
              [half, v1],
              [half, v0],
            ],
            MAT.road,
            col,
            1,
            1,
            [0, 1, 0],
          );
          for (const s of [-1, 1] as const) {
            // soft shoulder, and a rail on the side of the valley
            const o = half + 1.1;
            this.b.quad(
              s > 0
                ? [P(a, o, -0.35), P(b, o, -0.35), P(b, half), P(a, half)]
                : [P(a, -half), P(b, -half), P(b, -o, -0.35), P(a, -o, -0.35)],
              [
                [0, 0],
                [6, 0],
                [6, 1.2],
                [0, 1.2],
              ],
              SCAN.concrete,
              [0.7, 0.68, 0.62],
              1,
              1,
              [0, 1, 0],
            );
            const q = P(a, s * (half + 0.7)),
              fall = this.land.at(a.p.x + a.nx * s * (half + 16), a.p.z + a.nz * s * (half + 16));
            if (up > 0.03 && fall < a.p.y - 2.5) {
              const e = P(b, s * (half + 0.7));
              this.d.quad(
                [
                  [q[0], q[1] + 0.35, q[2]],
                  [e[0], e[1] + 0.35, e[2]],
                  [e[0], e[1] + 0.72, e[2]],
                  [q[0], q[1] + 0.72, q[2]],
                ],
                [
                  [0, 0],
                  [6, 0],
                  [6, 1],
                  [0, 1],
                ],
                T('gutter'),
                [1.2, 1.2, 1.2],
              );
              if (k % 1 === 0) this.d.box([q[0], q[1] - 0.5, q[2]], [0.12, 1.25, 0.12], MAT.metal, GREY);
            }
          }
          if (k % 7 === 3) this.prop('lamp', a.p.x + a.nx * (half + 1), a.p.z + a.nz * (half + 1), Math.atan2(-a.nx, -a.nz), a.p.y);
        }
      }
    };
    lay(this.land.air, 5, 0.01);
    lay(this.land.hill, 4.6, 0.04);
    // the lookout, and a house of glass beside it
    const top = this.land.hill[this.land.hill.length - 1]!.y,
      [x, z] = LOOKOUT;
    this.piece(x, z);
    const disc = Array.from({ length: 3 }, (_, j) =>
      Array.from({ length: 37 }, (_, i) => {
        const g = (i / 36) * Math.PI * 2,
          k = [19, 9, 0.1][j]!;
        return [x + Math.cos(g) * k, top + 0.03, z - Math.sin(g) * k] as const;
      }),
    );
    this.b.sheet(disc, SCAN.cobble, WHITE, { u: 60, v: 18 });
    for (let i = 0; i < 18; i++) {
      const g = -0.4 + (i / 18) * Math.PI * 1.15,
        h = -0.4 + ((i + 1) / 18) * Math.PI * 1.15,
        P = (q: number): V2 => [x + Math.cos(q) * 18.6, z + Math.sin(q) * 18.6];
      const a = P(h),
        b = P(g);
      this.d.quad(
        [
          [a[0], top, a[1]],
          [b[0], top, b[1]],
          [b[0], top + 1.1, b[1]],
          [a[0], top + 1.1, a[1]],
        ],
        [
          [0, 0],
          [3.5, 0],
          [3.5, 1],
          [0, 1],
        ],
        T('railing'),
        [0.85, 0.85, 0.85],
      );
    }
    for (const g of [0.3, 0.9, 1.6, 2.3]) this.prop('bench', x + Math.cos(g) * 15, z + Math.sin(g) * 15, Math.PI / 2 - g, top + 0.03);
    this.plate(x + 6, z + 8, 0.4, 'park', top);
    const hx = x - 38,
      hz = z - 6,
      hy = Math.max(top, this.land.at(hx, hz) + 0.2);
    this.piece(hx, hz);
    this.b.box([hx, hy - 7, hz], [30, 7.1, 20], SCAN.concrete, [0.9, 0.9, 0.88], { top: SCAN.granite, topColor: [1.6, 1.6, 1.6] });
    const hc: Rgb = [0.96, 0.95, 0.93],
      in0 = hx + 9.04 - DEEP;
    this.walls(hx - 11, hz - 7, hx + 9, hz + 5, hy + 0.1, 2, 'hall', hc, 0.6, '', { side: 'e', from: 0, to: 4 });
    this.indoor(HILL_HOME.id, hx + 9.04 - DEEP / 2, hy + 0.13, hz - 1, Math.PI / 2, hc, 4.57, true);
    for (const s of [-1, 1]) this.d.box([hx + 9, hy + 0.1, hz - 1 + s * 5.85], [0.3, 4.6, 0.7], SCAN.plaster, hc);
    this.b.box([hx - 1, hy + 9.3, hz], [25, 0.5, 17], SCAN.plaster, [0.95, 0.95, 0.94]);
    this.b.box([hx - 1, hy + 4.6, hz + 6], [24, 0.35, 5], SCAN.plaster, [0.95, 0.95, 0.94]);
    this.solid(hx - 11, hz - 7, in0, hz + 5, hy, hy + 9.5);
    this.solid(in0, hz - 7, hx + 9, hz + 5, hy + HIGH + 0.4, hy + 9.5);
    for (let i = 0; i < 6; i++) this.plant(pick(r, ['palm', 'bush', 'cypress'] as const), hx + 13, hz - 8 + i * 3, r, hy, 0.7);
    this.town.homes.push({
      id: HILL_HOME.id,
      name: HILL_HOME.name,
      price: HILL_HOME.price,
      x: hx + 11.5,
      z: hz - 1,
      turn: Math.PI / 2,
      car: [x - 8, z + 4],
    });
    this.town.places.push({ id: 'lookout', name: 'Lookout', x: x + 4, z: z + 10, turn: 0 });
  }

  /** what people left standing in the streets: motor scooters, bicycles, plants, a cart with food */
  private life(r: Rng): void {
    const y = LEVEL + KERB,
      PAINTS: readonly Rgb[] = [0xd8453a, 0x3b7fb5, 0xf2efe6, 0x4c9a78, 0x2a2d33, 0xe8b13a].map(hex);
    for (const b of BLOCKS) {
      if (b.x1 - b.x0 < 60) continue;
      const old = b.i < 4 && b.j >= 4 && b.j < 8,
        mid = b.i >= 4 && b.i < 10;
      this.prop('hydrant', b.x1 - 5.2, b.z1 - 0.7, 0, y, 1, r());
      // between the second and the third tree there is room
      const at = b.x0 + 16 + 13 + 3;
      if (at + 6 > b.x1 - 10) continue;
      if (old || (mid && r() > 0.45))
        for (const [z, t] of [
          [b.z1 - 1.5, 0],
          [b.z0 + 1.5, Math.PI],
        ] as const)
          for (let k = 0, n = 2 + Math.floor(r() * 4); k < n; k++)
            this.prop('scooter', at + k * 0.95, z, t + between(r, 0.15, 0.4), y, 1, r(), pick(r, PAINTS));
      else if (r() > 0.4)
        for (let k = 0; k < 3; k++) this.prop('bike', at + k * 0.6, b.z1 - 1.2, 0.2, y, 1, r(), pick(r, PAINTS.slice(0, 5)));
      if (mid)
        for (const dx of [26, 28.4, 30.8]) if (b.x0 + 16 + dx + 9 < b.x1 - 10) this.prop('planter', b.x0 + 16 + dx + 9, b.z1 - 1, 0, y);
    }
    // the park: a playground, a fountain, tables for a picnic
    const px = PARK.x0 + 34,
      pz = PARK.z1 - 26,
      P = (k: PropName, x: number, z: number, t = 0, s = 1): void => this.prop(k, x, z, t, this.land.at(x, z), s, r());
    P('slide', px - 6, pz, 0.6, 1.1);
    P('slide', px + 3, pz - 5, -0.9);
    for (const [dx, dz, t] of [
      [14, 3, 0.2],
      [18, -4, 1.4],
      [11, -9, 0.8],
    ] as const)
      P('picnic', px + dx, pz + dz, t);
    P('fountain', PARK.x1 - 42, PARK.z1 - 24, 0, 1.25);
    for (const g of [0.8, 2.3, 3.9, 5.4]) P('bench', PARK.x1 - 42 + Math.sin(g) * 5.4, PARK.z1 - 24 + Math.cos(g) * 5.4, g + Math.PI);
    for (const k of [0, 1, 2]) P('bike', px + 24 + k * 0.6, PARK.z1 - 11.5, 0.15);
    // carts with ice and drinks at the beach and at the park
    for (const [x, z, t] of [
      [66, 303.4, Math.PI],
      [-210, 303.4, Math.PI],
      [262, 303.4, Math.PI],
    ] as const)
      this.prop('cart', x, z, t, y, 1, r());
    this.prop('cart', PARK.x1 - 58, PARK.z1 - 5, 0, y, 1, r());
    for (const p of PIERS)
      for (let z = p.z0 + 14; z < p.z1; z += 27) this.prop('ring', p.x + p.half - 0.18, z, -Math.PI / 2, PIER_Y + 0.5, 1, r());
    for (const [id, dx] of [
      ['bakery', 5.5],
      ['bank', 7],
      ['library', 7],
    ] as const) {
      const p = this.town.places.find(q => q.id === id);
      if (p)
        this.prop(
          'clock',
          p.x + Math.cos(p.turn) * dx + Math.sin(p.turn) * 1.6,
          p.z - Math.sin(p.turn) * dx + Math.cos(p.turn) * 1.6,
          p.turn,
          y,
          1,
          r(),
        );
    }
    const m = this.town.places.find(q => q.id === 'market');
    if (m)
      for (const k of [-3, -2, 2, 3])
        this.prop(
          'stall',
          m.x + Math.cos(m.turn) * k * 3.1 + Math.sin(m.turn) * 1.5,
          m.z - Math.sin(m.turn) * k * 3.1 + Math.cos(m.turn) * 1.5,
          m.turn,
          y,
          1,
          r(),
        );
  }

  all(): Town {
    this.streets();
    for (const b of BLOCKS) this.block(b);
    this.school(rng(41));
    this.park(rng(43));
    this.shore(rng(47));
    this.airport(rng(53));
    this.country(rng(57));
    this.life(rng(61));
    // cars at the side of quieter streets
    const r = rng(59);
    for (const s of ROADS) {
      if (s.kind !== 'street' || s.bridge) continue;
      const ew = s.a[1] === s.b[1];
      for (let t = 26; t < (ew ? s.b[0] - s.a[0] : s.b[1] - s.a[1]) - 26; t += 7.5) {
        if (r() < 0.72) continue;
        const k = r() > 0.5 ? 1 : -1,
          off = k * (s.half - 1.15);
        // people drive on the left here
        this.town.parked.push(
          ew
            ? { x: s.a[0] + t, z: s.a[1] + off, turn: k > 0 ? -Math.PI / 2 : Math.PI / 2, seed: r() }
            : { x: s.a[0] + off, z: s.a[1] + t, turn: k > 0 ? Math.PI : 0, seed: r() },
        );
      }
    }
    return this.town;
  }
}

interface SpecialAt {
  id: string;
  name: string;
  w: number;
  d: number;
  dir: 1 | -1;
  floors: number;
  st: FrontName;
  c: number;
  shop: Shop;
  plate?: Plate;
  lawn?: boolean;
}
const SPECIAL: Record<string, SpecialAt> = {
  '3,3': {
    id: 'driving',
    name: 'Driving school',
    w: 44,
    d: 20,
    dir: 1,
    floors: 1,
    st: 'class',
    c: 0xffe9a8,
    shop: 'SEKOLAH MEMANDU',
    plate: 'park',
  },
  '5,4': { id: 'bank', name: 'Bank', w: 40, d: 26, dir: 1, floors: 3, st: 'grid', c: 0xe9e4d8, shop: 'BANK TABUNG', plate: 'coin' },
  '7,6': {
    id: 'cars',
    name: 'Car shop',
    w: 62,
    d: 26,
    dir: 1,
    floors: 1,
    st: 'hall',
    c: 0xf2f4f5,
    shop: 'KERETA BARU CARS',
    plate: 'park',
  },
  '6,5': {
    id: 'homes',
    name: 'House shop',
    w: 34,
    d: 20,
    dir: 1,
    floors: 2,
    st: 'brick',
    c: 0xffffff,
    shop: 'RUMAH KITA HOMES',
    plate: 'home',
  },
  '4,5': { id: 'market', name: 'Market', w: 60, d: 28, dir: 1, floors: 1, st: 'hall', c: 0xe6f0de, shop: 'PASAR SEGAR', plate: 'park' },
  '6,6': {
    id: 'clinic',
    name: 'Clinic',
    w: 44,
    d: 22,
    dir: 1,
    floors: 3,
    st: 'ribbon',
    c: 0xf5fbfb,
    shop: 'KLINIK KELUARGA',
    plate: 'clinic',
  },
  '6,1': { id: 'library', name: 'Library', w: 56, d: 26, dir: 1, floors: 2, st: 'grid', c: 0xe8dcc6, shop: 'PERPUSTAKAAN', lawn: true },
  '4,6': { id: 'post', name: 'Post office', w: 38, d: 20, dir: 1, floors: 2, st: 'class', c: 0xf7ded6, shop: 'PEJABAT POS' },
  '8,5': { id: 'fire', name: 'Fire station', w: 48, d: 22, dir: 1, floors: 1, st: 'class', c: 0xf2d0c8, shop: 'BALAI BOMBA' },
  '11,4': {
    id: 'recycle',
    name: 'Recycling centre',
    w: 50,
    d: 26,
    dir: 1,
    floors: 1,
    st: 'shed',
    c: 0xcfe6d4,
    shop: 'PUSAT KITAR SEMULA',
    plate: 'recycle',
    lawn: true,
  },
  '10,8': {
    id: 'harbour',
    name: 'Harbour',
    w: 46,
    d: 18,
    dir: 1,
    floors: 1,
    st: 'ribbon',
    c: 0xe4eef4,
    shop: 'PEJABAT PELABUHAN',
    plate: 'boat',
  },
};
/** homes that can be bought; k is the garden in its row */
const HOMES = [
  // where the child lives with the family: nobody has to buy it
  { id: 'family', name: 'My family home', price: 0, at: '1,3', k: 3, south: true },
  { id: 'flat', name: 'Flat near the park', price: 1200, at: '3,1', k: 0, south: true },
  { id: 'shophouse', name: 'Old town shop house', price: 2400, at: '2,6', k: 0, south: true },
  { id: 'terrace', name: 'Garden house', price: 3800, at: '1,3', k: 1, south: true },
  { id: 'corner', name: 'Corner house', price: 5200, at: '0,1', k: 3, south: false },
  { id: 'riverflat', name: 'Flat by the river', price: 6800, at: '10,1', k: 0, south: true },
] as const;

export function buildTown(land: Land): Town {
  return new Builder(land).all();
}
/** the house on the hill is not in a block */
export const HILL_HOME = { id: 'hill', name: 'House on the hill', price: 12000 } as const;
