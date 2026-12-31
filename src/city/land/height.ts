/* The land: beach, flat town, a river, and mountains with sharp ridges behind it. Worked out once at the start and kept
   in a table that the drawing and the feet of the child both read. */
import { clamp, fbm, lerp, noise, ridged, smooth } from '../engine/maths';
import {
  AIRFIELD,
  AIR_ROAD,
  along,
  curve,
  HILL_ROAD,
  inBox,
  inland,
  ISLANDS,
  KERB,
  LAKE,
  LEVEL,
  PARK,
  RIVER_HALF,
  riverAt,
  TOWN,
} from '../town/plan';

export const SPAN = 8192;
export const N = 1025;
const CELL = SPAN / (N - 1);

/** wild land without streets */
function wild(x: number, z: number): number {
  const sd = inland(x, z);
  if (sd < -420 && ISLANDS.every(i => Math.hypot(x - i.x, z - i.z) > i.r * 1.6)) return -34;
  let h: number;
  if (sd < 0) h = Math.max(-34, sd * 0.055 - smooth(0, -160, sd) * 9 + noise(x / 60, z / 60) * 0.8 * smooth(0, -50, sd));
  else h = smooth(0, 55, sd) * 4.4 + smooth(40, 900, sd) * 6;
  // mountains rise behind the town, and lower hills at its sides
  const up = smooth(-690, -1750, z) * smooth(60, 700, sd),
    side = smooth(960, 1900, Math.abs(x)) * smooth(120, 700, sd) * 0.45,
    m = Math.max(up, side);
  if (m > 0) h += m * (ridged(x / 1500 + 3.1, z / 1500 + 1.7, 7) * 760 - 90 + fbm(x / 420, z / 420, 4) * 90);
  h += fbm(x / 130, z / 130, 4) * 7 * smooth(40, 300, sd) * (0.35 + m);
  for (const i of ISLANDS) {
    const d = Math.hypot(x - i.x, z - i.z) / i.r + noise(x / 90, z / 90) * 0.2;
    if (d < 1.5)
      h = Math.max(h, lerp(-30, 3, smooth(1.5, 0.92, d)) + smooth(0.92, 0, d) * i.h * (0.75 + ridged(x / 260, z / 260, 4) * 0.7));
  }
  return h;
}

export class Land {
  readonly h = new Float32Array(N * N);
  /** the line of the hill road with its height */
  readonly hill: { x: number; z: number; y: number }[];
  readonly air: { x: number; z: number; y: number }[];
  private readonly way: (readonly [number, number])[];
  constructor() {
    const line = (list: readonly (readonly [number, number])[], soft: number) => {
      const p = curve(list, 6).map(([x, z]) => ({ x, z, y: Math.max(LEVEL, this.shape(x, z)) }));
      p[0]!.y = LEVEL;
      // no road goes straight over every bump
      for (let k = 0; k < soft; k++) for (let i = 1; i < p.length - 1; i++) p[i]!.y = (p[i - 1]!.y + p[i]!.y * 2 + p[i + 1]!.y) / 4;
      return p;
    };
    this.hill = line(HILL_ROAD, 700);
    this.way = this.hill.map(p => [p.x, p.z] as const);
    this.air = line(AIR_ROAD, 10).map(p => ({ ...p, y: LEVEL }));
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) this.h[j * N + i] = this.full(i * CELL - SPAN / 2, j * CELL - SPAN / 2);
  }
  private shape(x: number, z: number): number {
    let h = wild(x, z);
    const flat = Math.max(inBox(x, z, { x0: TOWN.x0, x1: TOWN.x1, z0: TOWN.z0, z1: 296 }, 110), inBox(x, z, AIRFIELD, 120));
    if (inland(x, z) > 38) h = lerp(h, LEVEL - 0.55, flat);
    return h;
  }
  private full(x: number, z: number): number {
    let h = this.shape(x, z);
    // the river and the small lake it comes from
    if (z > -900 && z < 420) {
      const d = Math.abs(x - riverAt(z)) - RIVER_HALF - smooth(-690, -790, z) * 60 * (1 - smooth(-800, -900, z));
      if (z > -860) h = lerp(Math.min(h, -4.2), h, smooth(-7, 9, d));
    }
    // the park is as high as the pavement around it
    const inPark = inBox(x, z, { x0: PARK.x0 + 8, x1: PARK.x1 - 8, z0: PARK.z0 + 8, z1: PARK.z1 - 8 }, 7);
    if (inPark > 0) h = lerp(h, LEVEL + KERB - 0.03, inPark);
    const l = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) + noise(x / 28, z / 28) * 0.13;
    if (l < 1.4) h = lerp(1.2, h, smooth(0.72, 1.12, l));
    // the land makes room for the roads
    if (z < -560 && z > -1260 && Math.abs(x - 140) < 260) {
      const a = along(this.way, x, z);
      if (a.d < 34) {
        const i = Math.floor(a.t),
          y = lerp(this.hill[i]!.y, this.hill[Math.min(this.hill.length - 1, i + 1)]!.y, a.t - i);
        h = lerp(y - 0.45, h, smooth(11, 34, a.d));
      }
      const top = Math.hypot(x - 140, z + 1166);
      if (top < 46) h = lerp(this.hill[this.hill.length - 1]!.y - 0.3, h, smooth(20, 46, top));
    }
    return h;
  }
  /** height of the bare land */
  at(x: number, z: number): number {
    const u = clamp((x + SPAN / 2) / CELL, 0, N - 1.001),
      v = clamp((z + SPAN / 2) / CELL, 0, N - 1.001),
      i = Math.floor(u),
      j = Math.floor(v),
      f = u - i,
      g = v - j,
      k = j * N + i,
      h = this.h;
    return (h[k]! * (1 - f) + h[k + 1]! * f) * (1 - g) + (h[k + N]! * (1 - f) + h[k + N + 1]! * f) * g;
  }
  /** metres to the middle of the hill road */
  nearRoad(x: number, z: number): number {
    return along(this.way, x, z).d;
  }
  /** how steep it is: 0 flat, 1 a wall */
  steep(x: number, z: number, d = 6): number {
    const a = this.at(x + d, z) - this.at(x - d, z),
      b = this.at(x, z + d) - this.at(x, z - d);
    return 1 - 1 / Math.hypot(a / (2 * d), b / (2 * d), 1);
  }
}
