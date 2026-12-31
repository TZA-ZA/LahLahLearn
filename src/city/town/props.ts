/* Small things that stand in the streets. Each shape exists once and is drawn hundreds of times (GPU instancing); only
   the ones near the child are handed over. */
import type { Vector3 } from 'three-now';
import { Herd, type View } from '../engine/herd';
import type { Stage } from '../engine/stage';
import { SCAN } from '../engine/textures';
import type { PropName, Put } from './build';
import { Geo, hex, MAT, type Rgb } from './geo';
import { HOLES, type Look } from './look';
import { TRIM } from './trim';

const W: Rgb = [1, 1, 1],
  T = (r: keyof typeof TRIM) => MAT.trim + TRIM[r],
  steel: Rgb = [0.3, 0.32, 0.34];

const SHAPES: Record<PropName, (g: Geo) => void> = {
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
  bench: g => {
    for (const k of [0, 1, 2]) g.box([0, 0.44, -0.16 + k * 0.15], [1.7, 0.045, 0.13], T('planks'), W, { row: true });
    for (const k of [0, 1]) g.box([0, 0.66 + k * 0.17, -0.27 - k * 0.03], [1.7, 0.12, 0.035], T('planks'), W, { row: true });
    for (const x of [-0.7, 0.7]) {
      g.box([x, 0, 0.08], [0.06, 0.44, 0.06], MAT.metal, steel);
      g.box([x, 0, -0.26], [0.06, 0.96, 0.05], MAT.metal, steel);
      g.box([x, 0.4, -0.08], [0.06, 0.05, 0.4], MAT.metal, steel);
    }
  },
  bin: g => {
    // three bins to sort rubbish: paper, glass, cans
    for (const [i, c] of [0x1d62b0, 0x8a5a2b, 0xe08a1e].entries()) {
      g.box([(i - 1) * 0.56, 0, 0], [0.5, 0.9, 0.46], MAT.paint, hex(c));
      g.box([(i - 1) * 0.56, 0.9, 0], [0.54, 0.1, 0.5], MAT.paint, hex(0x24272a));
      g.box([(i - 1) * 0.56, 0.7, 0.235], [0.3, 0.1, 0.01], MAT.paint, [0.01, 0.01, 0.01]);
    }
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
  cone: g => {
    g.box([0, 0, 0], [0.38, 0.04, 0.38], MAT.paint, hex(0xe4570f));
    g.pole([0, 0.04, 0], [0, 0.72, 0], 0.15, 0.025, MAT.paint, hex(0xe4570f), 12);
    g.pole([0, 0.32, 0], [0, 0.5, 0], 0.107, 0.072, MAT.paint, W, 12);
  },
  crate: g => g.box([0, 0, 0], [1, 1, 1], T('planks'), W),
  bollard: g => {
    g.pole([0, 0, 0], [0, 0.85, 0], 0.09, 0.09, MAT.metal, steel, 10, true);
    g.pole([0, 0.66, 0], [0, 0.74, 0], 0.095, 0.095, MAT.paint, hex(0xf0c419), 10);
  },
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
  aircon: g => {
    g.box([0, 0.12, 0], [1.5, 1.1, 0.9], MAT.paint, [0.72, 0.73, 0.72]);
    g.quad(
      [
        [-0.68, 0.22, 0.455],
        [0.68, 0.22, 0.455],
        [0.68, 1.12, 0.455],
        [-0.68, 1.12, 0.455],
      ],
      [
        [0, 0],
        [1.4, 0],
        [1.4, 1],
        [0, 1],
      ],
      T('louvre'),
      W,
    );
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
  table: g => {
    g.pole([0, 0, 0], [0, 0.72, 0], 0.04, 0.04, MAT.metal, steel, 6);
    g.pole([0, 0.72, 0], [0, 0.76, 0], 0.5, 0.5, T('planks'), W, 16, true);
    SHAPES.umbrella(g);
    for (const a of [0.4, 2.5, 4.6]) {
      const x = Math.cos(a) * 0.95,
        z = Math.sin(a) * 0.95;
      g.box([x, 0.42, z], [0.42, 0.05, 0.42], T('planks'), W, { turn: -a });
      g.box([x + Math.cos(a) * 0.2, 0.42, z + Math.sin(a) * 0.2], [0.05, 0.46, 0.42], T('planks'), W, { turn: -a });
      for (const s of [-1, 1]) g.box([x + s * 0.15, 0, z + 0.15], [0.03, 0.42, 0.03], MAT.metal, steel);
    }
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
};

export class Props {
  private readonly kinds: Herd[] = [];
  constructor(stage: Stage, looks: { many: Look; manyHoles: Look }, props: Map<PropName, Put[]>, sharp: number) {
    for (const [name, all] of props) {
      const s = new Geo();
      SHAPES[name](s);
      const look = s.has(HOLES) ? looks.manyHoles : looks.many;
      const src = s.build(),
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
            rows: ['iAt', 'iIs', 'iCol'],
            shapes: [{ geo: src, until: FAR[name] * sharp }],
            main: look.main,
            shade: look.shade,
            max: 500,
            holes: look === looks.manyHoles,
          },
          all.map(q => ({
            x: q.x,
            y: q.y + (high / 2) * q.size,
            z: q.z,
            r: Math.hypot(wide, high / 2) * q.size,
            data: [q.x, q.y, q.z, q.turn, q.size, q.size, q.size, q.seed, ...(q.tint ?? [1, 1, 1]), 1],
          })),
        ),
      );
    }
  }
  update(eye: Vector3, view: View): void {
    for (const k of this.kinds) k.update(eye, view);
  }
}
