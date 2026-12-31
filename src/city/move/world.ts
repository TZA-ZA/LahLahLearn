/* Where one can stand, and what one bumps into. */
import { clamp, lerp } from '../engine/maths';
import type { Land } from '../land/height';
import { DEEP, HIGH, toHome, WIDE } from '../home/plan';
import type { Indoor, Solid } from '../town/build';
import { AIRFIELD, along, BLOCKS, BRIDGES, halfOf, KERB, LEVEL, LOOKOUT, PARK, PIER_Y, PIERS, SCHOOL, TOWN, XS } from '../town/plan';

export type Ground = 'street' | 'walk' | 'grass' | 'sand' | 'wood' | 'water';
const inside = (x: number, z: number, b: { x0: number; x1: number; z0: number; z1: number }, d = 0): boolean =>
  x > b.x0 - d && x < b.x1 + d && z > b.z0 - d && z < b.z1 + d;

interface Post {
  x: number;
  y: number;
  z: number;
  r: number;
}
export class World {
  private readonly grid = new Map<number, Solid[]>();
  private readonly thin = new Map<number, Post[]>();
  private readonly hill: (readonly [number, number])[];
  constructor(
    readonly land: Land,
    readonly solids: readonly Solid[],
    /** trunks and lamp posts: one walks around them, but the camera looks past */
    posts: readonly Post[] = [],
    /** homes with a floor of their own */
    private readonly homes: readonly Indoor[] = [],
  ) {
    for (const p of posts) {
      const k = Math.floor(p.x / 16) * 65536 + Math.floor(p.z / 16);
      if (!this.thin.has(k)) this.thin.set(k, []);
      this.thin.get(k)!.push(p);
    }
    this.hill = land.hill.map(p => [p.x, p.z] as const);
    for (const s of solids)
      for (let i = Math.floor(s.x0 / 32); i <= Math.floor(s.x1 / 32); i++)
        for (let j = Math.floor(s.z0 / 32); j <= Math.floor(s.z1 / 32); j++) {
          const k = i * 4096 + j;
          if (!this.grid.has(k)) this.grid.set(k, []);
          this.grid.get(k)!.push(s);
        }
  }
  near(x: number, z: number): readonly Solid[] {
    return this.grid.get(Math.floor(x / 32) * 4096 + Math.floor(z / 32)) ?? [];
  }

  /** the home that this place lies in */
  room(x: number, z: number, y: number): Indoor | null {
    for (const h of this.homes) {
      if (Math.abs(x - h.x) > 9 || Math.abs(z - h.z) > 9 || y < h.y - 0.5 || y > h.y + HIGH) continue;
      const [a, b] = toHome(h, x, z);
      if (Math.abs(a) < WIDE / 2 - 0.2 && Math.abs(b) < DEEP / 2 - 0.2) return h;
    }
    return null;
  }
  /** how far a line can go inside a home before it leaves it (0 to 1) */
  within(h: Indoor, x: number, z: number, x2: number, z2: number): number {
    const [a, b] = toHome(h, x, z),
      [c, d] = toHome(h, x2, z2),
      X = WIDE / 2 - 0.4,
      Z = DEEP / 2 - 0.4,
      f = (p: number, q: number, m: number) => (Math.abs(q) <= m ? 1 : Math.max(0, (Math.sign(q) * m - p) / (q - p || 1)));
    return Math.min(1, f(a, c, X), f(b, d, Z));
  }

  /** height of the ground, and what it is made of. `y` tells on which floor one is: under a bridge or on it. */
  floor(x: number, z: number, y = 99): { y: number; what: Ground } {
    for (const h of this.homes)
      if (Math.abs(x - h.x) < 9 && Math.abs(z - h.z) < 9 && y > h.y - 1 && y < h.y + HIGH) {
        const [a, b] = toHome(h, x, z);
        // the mat in front of the door belongs to it
        if (Math.abs(a) < WIDE / 2 && b > -DEEP / 2 && b < DEEP / 2 + (Math.abs(a) < 1.6 ? 1.4 : 0)) return { y: h.y, what: 'wood' };
      }
    const bare = this.land.at(x, z);
    for (const p of PIERS)
      if (Math.abs(x - p.x) < p.half && z > p.z0 && z < p.z1 && y > PIER_Y - 1.2)
        return { y: lerp(LEVEL + KERB, PIER_Y, clamp((z - p.z0 - 1) / 5)), what: 'wood' };
    if (inside(x, z, TOWN) && z < 298.5) {
      if (x > 368 && x < 504) {
        for (const b of BRIDGES) {
          const h = halfOf('z', b);
          if (Math.abs(z - b) < h + 2.6 && y > 1.5)
            return { y: LEVEL + (Math.abs(z - b) > h ? KERB : 0), what: Math.abs(z - b) > h ? 'walk' : 'street' };
        }
        return { y: Math.max(bare, -9), what: bare < 0 ? 'water' : 'grass' };
      }
      if (inside(x, z, PARK)) {
        const deep = inside(x, z, PARK, -9);
        return { y: deep ? bare : LEVEL + KERB, what: deep ? (bare < 3.3 ? 'water' : 'grass') : 'walk' };
      }
      if (inside(x, z, SCHOOL)) return { y: LEVEL + KERB, what: 'grass' };
      for (const b of BLOCKS)
        if (inside(x, z, b)) return { y: LEVEL + KERB, what: b.i < 2 && b.j < 5 && inside(x, z, b, -4) ? 'grass' : 'walk' };
      return { y: LEVEL, what: 'street' };
    }
    if (z >= 298.5 && z < 307 && x > XS[0] && x < 750 && (x < 360 || x > 510)) return { y: LEVEL + KERB, what: 'walk' };
    if (z >= 307 && z < 311.4 && x > XS[0] && x < 750) {
      const i = XS.findIndex((a, k) => x >= a && x < (XS[k + 1] ?? 1e9)),
        m = (XS[i]! + (XS[i + 1] ?? 750)) / 2;
      if (Math.abs(x - m) < 4.6) return { y: Math.max(bare, LEVEL + KERB - 0.1 - (z - 307) * 0.55), what: 'walk' };
    }
    if (inside(x, z, AIRFIELD))
      return { y: z > 26 && z < 52 ? LEVEL - 0.15 : LEVEL, what: z > 88 || (z > 26 && z < 52) ? 'grass' : 'street' };
    if (x < TOWN.x0 && x > AIRFIELD.x1 - 10 && z > -160 && z < -60) {
      const a = along(
        this.land.air.map(p => [p.x, p.z] as const),
        x,
        z,
      );
      if (a.d < 6) return { y: LEVEL + 0.02, what: 'street' };
    }
    if (z < -600 && z > -1240 && Math.abs(x - 150) < 230) {
      if (Math.hypot(x - LOOKOUT[0], z - LOOKOUT[1]) < 19) return { y: this.land.hill[this.land.hill.length - 1]!.y + 0.02, what: 'walk' };
      const a = along(this.hill, x, z);
      if (a.d < 6) {
        const h = this.land.hill,
          i = Math.floor(a.t);
        return { y: lerp(h[i]!.y, h[Math.min(h.length - 1, i + 1)]!.y, a.t - i) + 0.02, what: 'street' };
      }
    }
    return { y: bare, what: bare < 0 ? 'water' : bare < 3.4 ? 'sand' : 'grass' };
  }

  /** keeps a round thing out of walls; true when it touched one */
  push(p: { x: number; z: number }, r: number, y0: number, y1: number): boolean {
    let hit = false;
    for (let i = Math.floor((p.x - 2) / 16); i <= Math.floor((p.x + 2) / 16); i++)
      for (let j = Math.floor((p.z - 2) / 16); j <= Math.floor((p.z + 2) / 16); j++)
        for (const t of this.thin.get(i * 65536 + j) ?? []) {
          const dx = p.x - t.x,
            dz = p.z - t.z,
            d = Math.hypot(dx, dz);
          if (d >= r + t.r || d < 1e-4 || y0 > t.y + 3 || y1 < t.y) continue;
          p.x = t.x + (dx / d) * (r + t.r);
          p.z = t.z + (dz / d) * (r + t.r);
          hit = true;
        }
    for (let turn = 0; turn < 2; turn++)
      for (const s of this.near(p.x, p.z)) {
        if (s.y1 < y0 + 0.3 || s.y0 > y1) continue;
        const cx = clamp(p.x, s.x0, s.x1),
          cz = clamp(p.z, s.z0, s.z1),
          dx = p.x - cx,
          dz = p.z - cz,
          d = Math.hypot(dx, dz);
        if (d >= r) continue;
        hit = true;
        if (d > 1e-4) {
          p.x = cx + (dx / d) * r;
          p.z = cz + (dz / d) * r;
        } else {
          // inside a house: out through the nearest wall
          const o = [p.x - s.x0, s.x1 - p.x, p.z - s.z0, s.z1 - p.z],
            k = o.indexOf(Math.min(...o));
          if (k === 0) p.x = s.x0 - r;
          else if (k === 1) p.x = s.x1 + r;
          else if (k === 2) p.z = s.z0 - r;
          else p.z = s.z1 + r;
        }
      }
    return hit;
  }
  /** the nearest spot where a person can stand: off the road, and not in a wall or a lamp post */
  foot(x: number, z: number): { x: number; z: number } {
    const fits = (q: { x: number; z: number }): boolean => {
      const f = this.floor(q.x, q.z);
      return f.what !== 'street' && f.what !== 'water' && !this.push({ ...q }, 0.4, f.y, f.y + 1.5);
    };
    for (let d = 0; d < 14; d += 0.4)
      for (let i = 0, n = Math.max(1, Math.ceil(d * 8)); i < n; i++) {
        const a = (i / n) * Math.PI * 2,
          q = { x: x + Math.sin(a) * d, z: z + Math.cos(a) * d };
        if (fits(q)) return q;
      }
    return { x, z };
  }
  /** how far a line can go before it meets a house (0 to 1) */
  free(x: number, y: number, z: number, x2: number, y2: number, z2: number): number {
    let best = 1;
    const dx = x2 - x,
      dy = y2 - y,
      dz = z2 - z,
      seen = new Set<Solid>(),
      n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 16));
    for (let i = 0; i <= n; i++)
      for (const s of this.near(x + (dx * i) / n, z + (dz * i) / n)) {
        if (seen.has(s)) continue;
        seen.add(s);
        let a = 0,
          b = 1;
        for (const [o, d, lo, hi] of [
          [x, dx, s.x0 - 0.25, s.x1 + 0.25],
          [y, dy, s.y0, s.y1 + 0.2],
          [z, dz, s.z0 - 0.25, s.z1 + 0.25],
        ] as const) {
          if (Math.abs(d) < 1e-6) {
            if (o < lo || o > hi) b = -1;
            continue;
          }
          const t0 = (lo - o) / d,
            t1 = (hi - o) / d;
          a = Math.max(a, Math.min(t0, t1));
          b = Math.min(b, Math.max(t0, t1));
        }
        if (a < b && a > 0) best = Math.min(best, a);
      }
    return best;
  }
}
