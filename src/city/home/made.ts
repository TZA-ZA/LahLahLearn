/* Small things for the skills that no free model was found for: made of a few round shapes. */
import type { BufferGeometry } from 'three-now';
import { PART } from '../move/shapes';
import { Geo, hex, type Rgb, type V3 } from '../town/geo';

const K = 10,
  v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
export const MADE = ['brush', 'paste', 'pile', 'fried', 'plaster', 'stream', 'foam', 'heat'] as const;
export type MadeName = (typeof MADE)[number];
export const isMade = (x: string): x is MadeName => (MADE as readonly string[]).includes(x);

/** a flat round thing that bulges up */
function dome(g: Geo, at: V3, r: number, high: number, c: Rgb, wild = 0, part: number = PART.black): void {
  const n = 18,
    rows = Array.from({ length: 6 }, (_, j) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const a = (i / n) * Math.PI * 2,
          k = 1 - j / 5,
          w = 1 + wild * (Math.sin(a * 3 + 1) * 0.6 + Math.sin(a * 5 + 4) * 0.4);
        return v(at[0] + Math.cos(a) * r * k * w, at[1] + high * Math.sqrt(1 - k * k), at[2] - Math.sin(a) * r * k * w);
      }),
    );
  g.sheet(rows, part, c, { loop: true });
}
const SHAPES: Record<MadeName, (g: Geo) => void> = {
  brush: g => {
    g.pole(v(-0.085, 0.007, 0), v(0.05, 0.007, 0), 0.0055 * K, 0.004 * K, PART.black, hex(0x2f9fd0), 8, true);
    g.pole(v(0.05, 0.007, 0), v(0.085, 0.007, 0), 0.0048 * K, 0.0052 * K, PART.black, [0.85, 0.87, 0.88], 8, true);
    g.box(v(0.07, 0.01, 0), v(0.028, 0.013, 0.01), PART.black, [0.8, 0.9, 0.95]);
  },
  paste: g => {
    g.box(v(0, 0, 0), v(0.11, 0.022, 0.034), PART.black, [0.9, 0.91, 0.92]);
    g.box(v(0, 0.0005, 0), v(0.07, 0.0225, 0.0345), PART.black, hex(0x1f8f5f));
    g.pole(v(0.055, 0.011, 0), v(0.078, 0.011, 0), 0.0105 * K, 0.01 * K, PART.black, hex(0x1f8f5f), 10, true);
  },
  pile: g => {
    const c: Rgb[] = [
      [0.86, 0.86, 0.85],
      [0.8, 0.82, 0.86],
      [0.87, 0.85, 0.8],
      [0.84, 0.84, 0.84],
    ];
    c.forEach((q, i) => {
      const a = i * 1.7;
      dome(g, [Math.cos(a) * 0.06, i * 0.035, Math.sin(a) * 0.05], 0.17 - i * 0.012, 0.085, q, 0.16, PART.cloth);
    });
  },
  fried: g => {
    dome(g, [0, 0, 0], 0.062, 0.009, [0.88, 0.87, 0.82], 0.16);
    dome(g, [0.006, 0.005, 0.004], 0.02, 0.014, [0.95, 0.42, 0.03]);
  },
  plaster: g => {
    g.box(v(0, 0, 0), v(0.075, 0.002, 0.02), PART.black, hex(0xd9a577));
    g.box(v(0, 0.001, 0), v(0.026, 0.003, 0.019), PART.black, [0.88, 0.87, 0.84]);
  },
  stream: g => {
    g.pole(v(0, 0.17, 0), v(0, 0, 0), 0.0065 * K, 0.0045 * K, PART.black, [0.62, 0.74, 0.8], 8);
    dome(g, [0, 0, 0], 0.035, 0.008, [0.66, 0.78, 0.84]);
  },
  foam: g => {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = 0.032 * Math.sqrt(i / 9);
      dome(g, [Math.cos(a) * r, (i % 3) * 0.006, Math.sin(a) * r], 0.014 + (i % 4) * 0.003, 0.016, [0.9, 0.92, 0.94]);
    }
  },
  heat: g => {
    for (const r of [0.035, 0.06, 0.082]) {
      const n = 22;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2,
          b = ((i + 1) / n) * Math.PI * 2;
        g.pole(
          v(Math.cos(a) * r, 0.004, Math.sin(a) * r),
          v(Math.cos(b) * r, 0.004, Math.sin(b) * r),
          0.004 * K,
          0.004 * K,
          PART.light,
          [1, 0.09, 0.015],
          5,
        );
      }
    }
  },
};
export function made(n: MadeName): BufferGeometry {
  const g = new Geo([0, 0, 0], true);
  SHAPES[n](g);
  return g.build();
}
