/* Small things that a child carries or picks up: a parcel, and rubbish that somebody left in the park. */
import { Matrix4 } from 'three-now';
import { Many, plainLook } from '../move/look';
import { PART } from '../move/shapes';
import { Geo, hex, type V3 } from '../town/geo';
import type { CityScene } from './scene';

const K = 10;
const v = (x: number, y: number, z: number): V3 => [x * K, y * K, z * K];
export class Goods {
  private readonly box: Many;
  private readonly bits: Many[];
  private readonly m = new Matrix4();
  constructor(s: CityScene) {
    const look = plainLook(),
      mk = (draw: (g: Geo) => void, n: number) => {
        const g = new Geo([0, 0, 0], true);
        draw(g);
        return new Many(s.stage, g.build(), look.main, look.shade, n);
      };
    this.box = mk(g => {
      g.box(v(0, -0.12, 0), v(0.34, 0.24, 0.26), PART.black, hex(0xb98a55));
      g.box(v(0, -0.121, 0), v(0.05, 0.243, 0.262), PART.black, hex(0xe2cfa4));
      g.box(v(0.09, 0.121, 0.04), v(0.11, 0.001, 0.08), PART.black, [0.9, 0.9, 0.88]);
    }, 2);
    this.bits = [
      mk(g => {
        g.pole(v(-0.075, 0.045, 0), v(0.075, 0.045, 0), 0.045 * K, 0.045 * K, PART.black, hex(0xd03a2a), 14, true);
        g.pole(v(0.075, 0.045, 0), v(0.083, 0.045, 0), 0.045 * K, 0.036 * K, PART.metal, [0.75, 0.75, 0.75], 14, true);
        g.pole(v(-0.075, 0.045, 0), v(-0.083, 0.045, 0), 0.045 * K, 0.036 * K, PART.metal, [0.75, 0.75, 0.75], 14, true);
      }, 8),
      mk(g => {
        g.pole(v(-0.12, 0.05, 0), v(0.05, 0.05, 0), 0.05 * K, 0.05 * K, PART.glass, [1, 1, 1], 14, true);
        g.pole(v(0.05, 0.05, 0), v(0.12, 0.05, 0), 0.05 * K, 0.018 * K, PART.glass, [1, 1, 1], 14);
        g.pole(v(0.12, 0.05, 0), v(0.145, 0.05, 0), 0.021 * K, 0.021 * K, PART.black, hex(0x2d7dd2), 10, true);
        g.pole(v(-0.06, 0.05, 0), v(0.02, 0.05, 0), 0.051 * K, 0.051 * K, PART.black, hex(0x7ec3ea), 14);
      }, 8),
      mk(g => {
        g.box(v(0, 0, 0), v(0.2, 0.012, 0.15), PART.black, [0.85, 0.84, 0.8], { turn: 0.3 });
        g.box(v(0.05, 0.01, 0.03), v(0.13, 0.05, 0.09), PART.black, [0.8, 0.79, 0.74], { turn: 1.1 });
      }, 8),
    ];
  }
  draw(
    litter: readonly { x: number; y: number; z: number; kind: number }[],
    hand: { x: number; y: number; z: number; turn: number; what: 'box' | number } | null,
  ): void {
    for (const b of [this.box, ...this.bits]) b.begin();
    litter.forEach((l, i) => {
      this.m.makeRotationY(i * 1.9).setPosition(l.x, l.y + 0.01, l.z);
      this.bits[l.kind % 3]!.put(this.m, this.m, [1, 1, 1], [0, 0, 0, 0]);
    });
    if (hand) {
      this.m.makeRotationY(hand.turn).setPosition(hand.x, hand.y, hand.z);
      (hand.what === 'box' ? this.box : this.bits[hand.what % 3]!).put(this.m, this.m, [1, 1, 1], [0, 0, 0, 0]);
    }
    for (const b of [this.box, ...this.bits]) b.end();
  }
}
