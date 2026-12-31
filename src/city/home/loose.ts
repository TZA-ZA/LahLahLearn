/* Things in a home that a child can take, carry and put down again. */
import { Matrix4 } from 'three-now';
import type { Stage } from '../engine/stage';
import { Many, plainLook, type RideLook } from '../move/look';
import type { Rgb } from '../town/geo';
import { isMade, made, type MadeName } from './made';
import type { ThingName } from './names';
import { toTown } from './plan';
import type { Lay } from './skills';
import type { Things } from './things';

export class Loose {
  private readonly kinds = new Map<string, Many>();
  private readonly was = new Map<string, Matrix4>();
  private readonly m = new Matrix4();
  private readonly plain: RideLook = plainLook();
  constructor(
    private readonly stage: Stage,
    private readonly things: Things,
  ) {}
  private kind(t: ThingName | MadeName): Many {
    let k = this.kinds.get(t);
    if (!k) {
      const own = isMade(t),
        look = own ? this.plain : this.things.looks.loose;
      k = new Many(this.stage, [own ? made(t) : this.things.geometry([{ t, x: 0, y: 0, z: 0 }])], look.main, look.shade, 6, 0.6);
      this.kinds.set(t, k);
    }
    return k;
  }
  /** before the first thing of a picture */
  begin(): void {
    for (const k of this.kinds.values()) k.begin();
  }
  /** a thing at a place in the home */
  lay(key: string, h: { x: number; y: number; z: number; turn: number }, l: Lay): void {
    const [x, z] = toTown(h, l.x, l.z);
    this.put(key, l.t, x, h.y + l.y, z, h.turn + (l.turn ?? 0), l.size ?? 1, l.tint);
  }
  /** a thing anywhere in the town */
  put(key: string, t: ThingName | MadeName, x: number, y: number, z: number, turn: number, size: number, tint: Rgb = [1, 1, 1]): void {
    if (y < -20) return;
    this.m.makeRotationY(turn);
    const e = this.m.elements;
    for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[i]! *= size;
    this.m.setPosition(x, y, z);
    const was = this.was.get(key) ?? this.m.clone();
    this.kind(t).put(this.m, was, tint, [0, 0, 0, 0]);
    this.was.set(key, was.copy(this.m));
  }
  forget(): void {
    this.was.clear();
  }
}
