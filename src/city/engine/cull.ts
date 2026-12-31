/* What nobody sees is not drawn. First everything outside the picture is left out (frustum culling, done by the 3D
   library with the size of every piece). Then the big houses near the eye are painted into a tiny picture that only
   knows distances, and whatever lies completely behind them is left out too (occlusion culling). */
import type { Matrix4, Vector3 } from 'three-now';
import { clamp } from './maths';
import type { Solid } from '../town/build';

export const CW = 160,
  CH = 90;

export class Occlusion {
  /** 1 / distance of the nearest wall for every dot */
  readonly near = new Float32Array(CW * CH);
  private readonly m = new Float32Array(16);
  drawn = 0;

  /** From inside a home one only sees what lies behind its windows and its open door.
      @param holes the corners of every opening */
  room(vp: Matrix4, holes: readonly (readonly number[])[]): void {
    this.m.set(vp.elements);
    this.near.fill(1e6);
    this.clear = true;
    for (const h of holes) this.face(...h);
    this.clear = false;
  }
  private clear = false;
  /** @param solids big boxes nobody can look through */
  paint(vp: Matrix4, eye: Vector3, solids: readonly Solid[], most = 90): void {
    this.near.fill(0);
    this.m.set(vp.elements);
    this.drawn = 0;
    const list: { s: Solid; d: number }[] = [];
    for (const s of solids) {
      const dx = Math.max(s.x0 - eye.x, 0, eye.x - s.x1),
        dz = Math.max(s.z0 - eye.z, 0, eye.z - s.z1),
        d = Math.hypot(dx, dz);
      if (d > 650 || s.hollow || s.y1 - s.y0 < 5) continue;
      list.push({ s, d: d / (s.y1 - s.y0 + 10) });
    }
    list.sort((a, b) => a.d - b.d);
    for (const { s } of list.slice(0, most)) {
      if (eye.x > s.x0 - 0.3 && eye.x < s.x1 + 0.3 && eye.z > s.z0 - 0.3 && eye.z < s.z1 + 0.3 && eye.y < s.y1 + 0.3) continue;
      const { x0, x1, z0, z1, y0, y1 } = s;
      if (eye.z > z1) this.face(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1);
      if (eye.z < z0) this.face(x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0);
      if (eye.x > x1) this.face(x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1);
      if (eye.x < x0) this.face(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0);
      this.drawn++;
    }
  }
  private face(...p: number[]): void {
    const m = this.m;
    let poly: [number, number, number][] = [];
    for (let i = 0; i < 12; i += 3) {
      const x = p[i]!,
        y = p[i + 1]!,
        z = p[i + 2]!;
      poly.push([
        m[0]! * x + m[4]! * y + m[8]! * z + m[12]!,
        m[1]! * x + m[5]! * y + m[9]! * z + m[13]!,
        m[3]! * x + m[7]! * y + m[11]! * z + m[15]!,
      ]);
    }
    // cut off what is behind the eye
    const cut: [number, number, number][] = [],
      W = 0.3;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i]!,
        b = poly[(i + 1) % poly.length]!;
      if (a[2] > W) cut.push(a);
      if (a[2] > W !== b[2] > W) {
        const t = (W - a[2]) / (b[2] - a[2]);
        cut.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, W]);
      }
    }
    if (cut.length < 3) return;
    poly = cut.map(([x, y, w]) => [((x / w) * 0.5 + 0.5) * CW, ((y / w) * 0.5 + 0.5) * CH, 1 / w]);
    // 1 / distance is a flat plane on the picture
    const [a, b, c] = poly as [[number, number, number], [number, number, number], [number, number, number]],
      det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(det) < 1e-6) return;
    const gx = ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])) / det,
      gy = ((c[2] - a[2]) * (b[0] - a[0]) - (b[2] - a[2]) * (c[0] - a[0])) / det;
    let lo = 1e9,
      hi = -1e9;
    for (const q of poly) {
      lo = Math.min(lo, q[1]);
      hi = Math.max(hi, q[1]);
    }
    // an opening is drawn a little larger, a wall a little smaller: in doubt a thing is drawn
    const more = this.clear ? 1.5 : 0;
    for (let y = Math.max(0, Math.ceil(lo - 0.5 - more)); y < Math.min(CH, hi - 0.5 + more); y++) {
      const yy = clamp(y + 0.5, lo + 1e-3, hi - 1e-3);
      let l = 1e9,
        r = -1e9;
      for (let i = 0; i < poly.length; i++) {
        const p0 = poly[i]!,
          p1 = poly[(i + 1) % poly.length]!;
        if (p0[1] <= yy === p1[1] <= yy) continue;
        const x = p0[0] + ((yy - p0[1]) / (p1[1] - p0[1])) * (p1[0] - p0[0]);
        l = Math.min(l, x);
        r = Math.max(r, x);
      }
      for (let x = Math.max(0, Math.ceil(l - more)); x < Math.min(CW, Math.floor(r + more)); x++) {
        if (this.clear) {
          this.near[y * CW + x] = 0;
          continue;
        }
        const d = a[2] + gx * (x + 0.5 - a[0]) + gy * (yy - a[1]),
          k = y * CW + x;
        if (d > this.near[k]!) this.near[k] = d;
      }
    }
  }
  /** can any part of this box be seen? In doubt the answer is yes. */
  sees(lo: ArrayLike<number>, hi: ArrayLike<number>): boolean {
    const m = this.m;
    let x0 = 1e9,
      x1 = -1e9,
      y0 = 1e9,
      y1 = -1e9,
      near = 0,
      behind = 0;
    for (let i = 0; i < 8; i++) {
      const x = (i & 1 ? hi : lo)[0]!,
        y = (i & 2 ? hi : lo)[1]!,
        z = (i & 4 ? hi : lo)[2]!,
        w = m[3]! * x + m[7]! * y + m[11]! * z + m[15]!;
      if (w < 0.3) {
        behind++;
        continue;
      }
      const px = (((m[0]! * x + m[4]! * y + m[8]! * z + m[12]!) / w) * 0.5 + 0.5) * CW,
        py = (((m[1]! * x + m[5]! * y + m[9]! * z + m[13]!) / w) * 0.5 + 0.5) * CH;
      x0 = Math.min(x0, px);
      x1 = Math.max(x1, px);
      y0 = Math.min(y0, py);
      y1 = Math.max(y1, py);
      near = Math.max(near, 1 / w);
    }
    // all of it behind the eye, or a part of it: then the box is around the eye
    if (behind) return behind < 8;
    if (x1 < 0 || x0 > CW || y1 < 0 || y0 > CH) return false;
    const X0 = Math.max(0, Math.floor(x0) - 1),
      X1 = Math.min(CW - 1, Math.ceil(x1) + 1);
    for (let y = Math.max(0, Math.floor(y0) - 1); y <= Math.min(CH - 1, Math.ceil(y1) + 1); y++)
      for (let x = X0; x <= X1; x++) if (this.near[y * CW + x]! <= near) return true;
    return false;
  }
}
