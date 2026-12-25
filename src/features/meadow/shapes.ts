/* Several simple shapes joined into one, so that the graphics card draws them in a single go. */
import type * as Three from 'three';
import type { T3 } from './canvas';

export function joined(T: T3, parts: Three.BufferGeometry[], shape?: (p: Three.Vector3) => void): Three.BufferGeometry {
  const pos: number[] = [],
    nor: number[] = [],
    idx: number[] = [],
    v = new T.Vector3();
  for (const g of parts) {
    const a = g.attributes.position as Three.BufferAttribute,
      b = g.attributes.normal as Three.BufferAttribute,
      from = pos.length / 3;
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i);
      shape?.(v);
      pos.push(v.x, v.y, v.z);
      nor.push(b.getX(i), b.getY(i), b.getZ(i));
    }
    const at = g.index;
    for (let i = 0; i < (at ? at.count : a.count); i++) idx.push((at ? at.getX(i) : i) + from);
    g.dispose();
  }
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
  out.setIndex(idx);
  return out;
}

export const ball = (T: T3, r: number, x: number, y: number, z: number, detail = 14): Three.BufferGeometry =>
  new T.SphereGeometry(r, detail, Math.round(detail * 0.72)).translate(x, y, z);
