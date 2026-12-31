/* Small things that stand in the streets. Each shape exists once and is drawn hundreds of times (GPU instancing); only
   the ones near the child are handed over. */
import type { Vector3 } from 'three-now';
import { Herd, type View } from '../engine/herd';
import type { Stage } from '../engine/stage';
import { SCAN } from '../engine/textures';
import type { Put3, Things } from '../home/things';
import type { PropName, Put } from './build';
import { Geo, hex, MAT, type Rgb } from './geo';
import { HOLES, type Look } from './look';
import { TRIM } from './trim';

const W: Rgb = [1, 1, 1],
  T = (r: keyof typeof TRIM) => MAT.trim + TRIM[r],
  steel: Rgb = [0.3, 0.32, 0.34];

/** things that exist as real models; every one is a group of one or more of them */
const REAL: Partial<Record<PropName, readonly Put3[]>> = {
  bench: [{ t: 'bench', x: 0, y: 0, z: 0 }],
  cone: [{ t: 'cone', x: 0, y: 0, z: 0 }],
  bollard: [{ t: 'bollard', x: 0, y: 0, z: 0 }],
  // three bins to sort rubbish: paper, glass, cans
  bin: [
    { t: 'bin', x: -0.68, y: 0, z: 0, tint: [0.06, 0.25, 0.75] },
    { t: 'bin', x: 0, y: 0, z: 0, tint: [0.3, 0.15, 0.06] },
    { t: 'bin', x: 0.68, y: 0, z: 0, tint: [0.95, 0.36, 0.05] },
  ],
  table: [
    { t: 'cafe', x: 0, y: 0, z: 0 },
    { t: 'parasol', x: 0.62, y: 0, z: 0 },
  ],
  aircon: [{ t: 'aircon', x: 0, y: 0, z: 0, size: 1.3 }],
  scooter: [{ t: 'scooter', x: 0, y: 0, z: 0 }],
  bike: [{ t: 'bike', x: 0, y: 0, z: 0 }],
  planter: [
    { t: 'planter', x: 0, y: 0, z: 0 },
    { t: 'plant', x: -0.4, y: 0.3, z: 0, size: 1.1 },
    { t: 'plant', x: 0.35, y: 0.3, z: 0, turn: 2, size: 1.25 },
  ],
  hydrant: [{ t: 'hydrant', x: 0, y: 0, z: 0 }],
  clock: [{ t: 'postclock', x: 0, y: 0, z: 0 }],
  cart: [{ t: 'foodcart', x: 0, y: 0, z: 0, turn: Math.PI / 2 }],
  stall: [
    { t: 'stall', x: 0, y: 0, z: 0 },
    { t: 'orange', x: -0.5, y: 0.86, z: 0.6, size: 1.6 },
    { t: 'orange', x: -0.36, y: 0.86, z: 0.66, size: 1.6 },
    { t: 'orange', x: -0.42, y: 0.86, z: 0.48, size: 1.6 },
    { t: 'apple', x: 0.0, y: 0.86, z: 0.62, size: 1.7 },
    { t: 'apple', x: 0.14, y: 0.86, z: 0.56, size: 1.7 },
    { t: 'bananas', x: 0.5, y: 0.86, z: 0.6, size: 1.9 },
    { t: 'bread', x: 0.5, y: 0.86, z: 0.3, size: 1.2 },
    { t: 'pumpkin', x: -0.8, y: 0, z: 1.15 },
    { t: 'basket', x: 0.75, y: 0, z: 1.2 },
  ],
  fountain: [{ t: 'fountain', x: 0, y: 0, z: 0 }],
  slide: [{ t: 'slide', x: 0, y: 0, z: 0 }],
  picnic: [{ t: 'picnic', x: 0, y: 0, z: 0 }],
  ring: [{ t: 'ring', x: 0, y: 0, z: 0 }],
};
const SHAPES: Partial<Record<PropName, (g: Geo) => void>> = {
  lamp: g => {
    g.pole([0, 0, 0], [0, 0.9, 0], 0.13, 0.11, MAT.metal, steel, 10);
    g.pole([0, 0.9, 0], [0, 7.4, 0], 0.075, 0.055, MAT.metal, steel, 8);
    g.pole([0, 7.4, 0], [0, 7.9, 0.9], 0.05, 0.045, MAT.metal, steel, 6);
    g.pole([0, 7.9, 0.9], [0, 7.95, 1.9], 0.045, 0.04, MAT.metal, steel, 6);
    g.box([0, 7.86, 2.2], [0.3, 0.12, 0.8], MAT.metal, steel);
    g.box([0, 7.84, 2.2], [0.22, 0.03, 0.66], MAT.lamp, [1, 0.78, 0.5]);
  },
  signal: g => {
    g.pole([0, 0, 0], [0, 3.6, 0], 0.08, 0.07, MAT.paint, hex(0x2a2d30), 8, true);
    g.box([0, 2.55, 0.12], [0.34, 1.02, 0.22], MAT.paint, hex(0x17191b));
    g.box([0, 2.5, 0.03], [0.5, 1.14, 0.03], MAT.paint, hex(0x101112));
    for (const y of [2.72, 3.03, 3.34]) g.box([0, y + 0.12, 0.3], [0.26, 0.03, 0.16], MAT.paint, hex(0x101112));
  },
  bus: g => {
    for (const x of [-1.8, 1.8]) g.pole([x, 0, -0.6], [x, 2.6, -0.6], 0.06, 0.06, MAT.metal, steel, 8);
    g.box([0, 2.6, 0], [4.2, 0.1, 1.7], MAT.paint, hex(0x2c7a5b));
    g.box([0, 0.25, -0.62], [3.5, 2, 0.03], MAT.glass, [0.8, 0.9, 0.9]);
    g.box([0, 0.42, -0.35], [2.8, 0.05, 0.36], T('planks'), W, { row: true });
  },
  umbrella: g => {
    g.pole([0, -0.2, 0], [0.12, 2.35, 0], 0.028, 0.028, T('planks'), W, 6);
    const rows = [0, 1, 2, 3].map(j =>
      Array.from({ length: 17 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2,
          r = (j / 3) * 1.45;
        return [0.12 + Math.cos(a) * r, 2.35 - (j / 3) ** 1.6 * 0.5 - (i % 2 ? 0.05 * (j / 3) : 0), -Math.sin(a) * r] as const;
      }),
    );
    g.sheet(rows, T('awning'), W, { u: 4, v: 0.98 });
  },
  lounger: g => {
    g.box([0, 0.28, 0.25], [0.62, 0.07, 1.3], MAT.cloth, hex(0xf2efe6));
    const a = 0.75;
    g.quad(
      [
        [-0.31, 0.35, -0.4],
        [0.31, 0.35, -0.4],
        [0.31, 0.35 + Math.sin(a) * 0.75, -0.4 - Math.cos(a) * 0.75],
        [-0.31, 0.35 + Math.sin(a) * 0.75, -0.4 - Math.cos(a) * 0.75],
      ],
      [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ],
      MAT.cloth,
      hex(0xf2efe6),
    );
    for (const [x, z] of [
      [-0.28, 0.8],
      [0.28, 0.8],
      [-0.28, -0.3],
      [0.28, -0.3],
    ] as const)
      g.box([x, -0.1, z], [0.05, 0.4, 0.05], T('planks'), W);
  },
  crate: g => g.box([0, 0, 0], [1, 1, 1], T('planks'), W),
  tank: g => {
    g.pole([0, 0.4, 0], [0, 2.3, 0], 0.9, 0.9, MAT.paint, hex(0x274b73), 14);
    g.pole([0, 2.3, 0], [0, 2.6, 0], 0.9, 0.3, MAT.paint, hex(0x274b73), 14, true);
    for (const [x, z] of [
      [-0.6, 0.6],
      [0.6, 0.6],
      [-0.6, -0.6],
      [0.6, -0.6],
    ] as const)
      g.box([x, 0, z], [0.12, 0.42, 0.12], SCAN.concrete, W);
  },
  goal: g => {
    for (const x of [-3.6, 3.6]) g.pole([x, 0, 0], [x, 2.4, 0], 0.06, 0.06, MAT.paint, W, 8);
    g.pole([-3.6, 2.4, 0], [3.6, 2.4, 0], 0.06, 0.06, MAT.paint, W, 8);
    g.quad(
      [
        [-3.6, 0, -1.6],
        [3.6, 0, -1.6],
        [3.6, 2.4, 0],
        [-3.6, 2.4, 0],
      ],
      [
        [0, 0],
        [7, 0],
        [7, 1],
        [0, 1],
      ],
      T('railing'),
      W,
    );
  },
  windsock: g => {
    g.pole([0, 0, 0], [0, 6.5, 0], 0.09, 0.05, MAT.paint, W, 8);
    g.pole([0, 6.3, 0], [1.4, 6.15, 0], 0.42, 0.34, MAT.cloth, hex(0xf06a1a), 12);
    g.pole([1.4, 6.15, 0], [2.5, 5.9, 0], 0.34, 0.27, MAT.cloth, W, 12);
    g.pole([2.5, 5.9, 0], [3.5, 5.6, 0], 0.27, 0.2, MAT.cloth, hex(0xf06a1a), 12);
  },
};
/** how far away a thing can still be seen */
const FAR: Record<PropName, number> = {
  lamp: 420,
  signal: 260,
  bench: 90,
  bin: 90,
  bus: 220,
  umbrella: 260,
  lounger: 90,
  cone: 70,
  crate: 140,
  bollard: 70,
  tank: 380,
  aircon: 220,
  goal: 260,
  windsock: 400,
  table: 160,
  scooter: 130,
  bike: 100,
  planter: 110,
  hydrant: 60,
  clock: 200,
  cart: 160,
  stall: 170,
  fountain: 200,
  slide: 170,
  picnic: 120,
  ring: 90,
};

export class Props {
  private readonly kinds: Herd[] = [];
  constructor(stage: Stage, looks: { many: Look; manyHoles: Look }, things: Things, props: Map<PropName, Put[]>, sharp: number) {
    for (const [name, all] of props) {
      const real = REAL[name],
        copies = (wide: number, high: number) =>
          all.map(q => ({
            x: q.x,
            y: q.y + (high / 2) * q.size,
            z: q.z,
            r: Math.hypot(wide, high / 2) * q.size,
            data: [q.x, q.y, q.z, q.turn, q.size, q.size, q.size, q.seed, ...(q.tint ?? [1, 1, 1]), 1],
          })),
        rows = ['iAt', 'iIs', 'iCol'];
      if (real) {
        let wide = 0,
          high = 0;
        for (const p of real) {
          const r = things.room(p);
          wide = Math.max(wide, Math.hypot(Math.max(-r.x0, r.x1), Math.max(-r.z0, r.z1)));
          high = Math.max(high, r.y1);
        }
        const look = things.looks.many;
        this.kinds.push(
          new Herd(
            stage,
            {
              rows,
              shapes: [
                { geo: things.geometry(real), until: (9 + wide * 5) * (sharp < 1 ? 0.6 : 1) },
                { geo: things.geometry(real, true), until: FAR[name] * sharp },
              ],
              main: look.main,
              shade: look.shade,
              max: 260,
            },
            copies(wide, high),
          ),
        );
        continue;
      }
      const s = new Geo();
      SHAPES[name]!(s);
      const look = s.has(HOLES) ? looks.manyHoles : looks.many,
        src = s.build(),
        p = src.getAttribute('aPos').array as Int16Array;
      let wide = 0,
        high = 0;
      for (let i = 0; i < p.length; i += 4) {
        wide = Math.max(wide, Math.hypot(p[i]!, p[i + 2]!) / 100);
        high = Math.max(high, Math.abs(p[i + 1]!) / 100);
      }
      this.kinds.push(
        new Herd(
          stage,
          {
            rows,
            shapes: [{ geo: src, until: FAR[name] * sharp }],
            main: look.main,
            shade: look.shade,
            max: 500,
            holes: look === looks.manyHoles,
          },
          copies(wide, high),
        ),
      );
    }
  }
  update(eye: Vector3, view: View): void {
    for (const k of this.kinds) k.update(eye, view);
  }
}
