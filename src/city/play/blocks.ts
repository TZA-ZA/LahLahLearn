/* Big foam blocks that swim in the bay. When a boat pushes through, they come apart in natural pieces (Voronoi
   fracture), drift for a moment, and find together again. */
import { BufferAttribute, BufferGeometry, Mesh, Sphere, Vector3, Vector4 } from 'three-now';
import { material } from '../engine/gl';
import { between, clamp, rng, type Rng } from '../engine/maths';
import type { Stage } from '../engine/stage';
import type { Rgb } from '../town/geo';

type P = readonly [number, number, number];
export interface Shard {
  /** flat sides, each a ring of corners */
  sides: P[][];
  mid: P;
}
const sub = (a: P, b: P): P => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  dot = (a: P, b: P) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const box = (x: number, y: number, z: number): P[][] => [
  [
    [-x, -y, z],
    [x, -y, z],
    [x, y, z],
    [-x, y, z],
  ],
  [
    [x, -y, -z],
    [-x, -y, -z],
    [-x, y, -z],
    [x, y, -z],
  ],
  [
    [x, -y, z],
    [x, -y, -z],
    [x, y, -z],
    [x, y, z],
  ],
  [
    [-x, -y, -z],
    [-x, -y, z],
    [-x, y, z],
    [-x, y, -z],
  ],
  [
    [-x, y, z],
    [x, y, z],
    [x, y, -z],
    [-x, y, -z],
  ],
  [
    [-x, -y, -z],
    [x, -y, -z],
    [x, -y, z],
    [-x, -y, z],
  ],
];
/** keeps the part of a body on the inner side of a plane, and closes the cut */
function cut(sides: P[][], n: P, d: number): P[][] {
  const out: P[][] = [],
    rim: P[] = [];
  for (const s of sides) {
    const q: P[] = [];
    s.forEach((a, i) => {
      const b = s[(i + 1) % s.length]!,
        da = dot(a, n) - d,
        db = dot(b, n) - d;
      if (da <= 0) q.push(a);
      if (da < 0 !== db < 0 && da !== db) {
        const t = da / (da - db),
          m: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        q.push(m);
        rim.push(m);
      }
    });
    if (q.length > 2) out.push(q);
  }
  if (rim.length > 2) {
    const c = rim.reduce<P>((s, p) => [s[0] + p[0] / rim.length, s[1] + p[1] / rim.length, s[2] + p[2] / rim.length], [0, 0, 0]),
      u0: P = Math.abs(n[0]) > 0.8 ? [0, 1, 0] : [1, 0, 0],
      ul = sub(u0, [n[0] * dot(u0, n), n[1] * dot(u0, n), n[2] * dot(u0, n)]),
      l = Math.hypot(...ul),
      u: P = [ul[0] / l, ul[1] / l, ul[2] / l],
      v: P = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]],
      at = (p: P) => Math.atan2(dot(sub(p, c), v), dot(sub(p, c), u)),
      ring = [...rim].sort((a, b) => at(a) - at(b)).filter((p, i, a) => i === 0 || Math.hypot(...sub(p, a[i - 1]!)) > 1e-5);
    if (ring.length > 2) out.push(ring);
  }
  return out;
}
/** Every piece is the part of the block that is nearest to its own seed. */
export function shatter(size: P, count: number, r: Rng): Shard[] {
  const seeds: P[] = Array.from({ length: count }, () => [
    between(r, -1, 1) * size[0],
    between(r, -1, 1) * size[1],
    between(r, -1, 1) * size[2],
  ]);
  return seeds
    .map((s, i) => {
      let body = box(...size);
      seeds.forEach((o, k) => {
        if (k === i || !body.length) return;
        const d = sub(o, s),
          l = Math.hypot(...d) || 1,
          n: P = [d[0] / l, d[1] / l, d[2] / l];
        body = cut(body, n, (dot(o, n) + dot(s, n)) / 2);
      });
      const all = body.flat(),
        mid = all.reduce<P>((m, p) => [m[0] + p[0] / all.length, m[1] + p[1] / all.length, m[2] + p[2] / all.length], [0, 0, 0]);
      return { sides: body, mid };
    })
    .filter(s => s.sides.length > 3);
}
/** how much room a piece takes */
export function volume(s: Shard): number {
  let v = 0;
  for (const f of s.sides)
    for (let i = 1; i + 1 < f.length; i++) {
      const a = sub(f[0]!, s.mid),
        b = sub(f[i]!, s.mid),
        c = sub(f[i + 1]!, s.mid);
      v += Math.abs(dot(a, [b[1] * c[2] - b[2] * c[1], b[2] * c[0] - b[0] * c[2], b[0] * c[1] - b[1] * c[0]])) / 6;
    }
  return v;
}

const COUNT = 15;
const VS = `in vec3 position,normal; in float aPiece; in float aIn; uniform vec4 uPos[${COUNT}],uRot[${COUNT}]; out vec3 vP,vN,vO; out float vI;
vec3 turn(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
void main(){int k=int(aPiece+.5);vO=position;vI=aIn;vP=turn(uRot[k],position)+uPos[k].xyz;vN=turn(uRot[k],normal);place(vP,vP);}`;
const FS = `in vec3 vP,vN,vO; in float vI; uniform vec3 uTint; void main(){Surf s=surf();s.n=normalize(vN);vec3 e=abs(fract(vO*.5)-.5);s.color=mix(uTint,vec3(.92,.9,.84),step(.5,vI));s.color*=.9+.2*texture(uNoise,vO.xy*.7+vO.z).g;s.rough=.8;
  float sh=shadowAt(vP,s.n,ign(gl_FragCoord.xy)*6.28)*cloudShade(vP);vec4 c=lit(s,vP,sh);c.rgb=through(c.rgb,vP);give(c,s);}`;

interface Bit {
  home: P;
  p: Vector3;
  v: Vector3;
  q: Vector4;
  w: Vector3;
}
export class Block {
  readonly pos = Array.from({ length: COUNT }, () => new Vector4(0, -99, 0, 0));
  readonly rot = Array.from({ length: COUNT }, () => new Vector4(0, 0, 0, 1));
  readonly bits: Bit[];
  /** seconds since it came apart; 0 = whole */
  apart = 0;
  constructor(
    stage: Stage,
    readonly x: number,
    readonly z: number,
    tint: Rgb,
    seed: number,
    readonly size: P = [1.5, 1.1, 1.5],
  ) {
    const shards = shatter(size, COUNT, rng(seed)),
      p: number[] = [],
      n: number[] = [],
      k: number[] = [],
      inn: number[] = [];
    shards.forEach((s, i) => {
      for (const f of s.sides) {
        const a = f[0]!,
          e1 = sub(f[1]!, a),
          e2 = sub(f[2]!, a),
          c: P = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]],
          l = Math.hypot(...c) || 1,
          out = dot(sub(a, s.mid), c) > 0 ? 1 : -1,
          m: P = [(c[0] / l) * out, (c[1] / l) * out, (c[2] / l) * out],
          skin = [0, 1, 2].some(q => f.every(v => Math.abs(Math.abs(v[q]!) - size[q]!) < 1e-4));
        for (let t = 1; t + 1 < f.length; t++)
          for (const v of [f[0]!, f[t]!, f[t + 1]!]) {
            p.push(...sub(v, s.mid));
            n.push(...m);
            k.push(i);
            inn.push(skin ? 0 : 1);
          }
      }
    });
    this.bits = shards.map(s => ({
      home: s.mid,
      p: new Vector3(x + s.mid[0], s.mid[1], z + s.mid[2]),
      v: new Vector3(),
      q: new Vector4(0, 0, 0, 1),
      w: new Vector3(),
    }));
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(n), 3));
    g.setAttribute('aPiece', new BufferAttribute(new Float32Array(k), 1));
    g.setAttribute('aIn', new BufferAttribute(new Float32Array(inn), 1));
    g.boundingSphere = new Sphere(new Vector3(x, 0, z), 30);
    const own = { uPos: { value: this.pos }, uRot: { value: this.rot }, uTint: { value: new Vector3(...tint) } },
      m = new Mesh(g, material(VS, FS, own, { side: 2 }));
    stage.add(m, material(VS, 'void main(){o0=vec4(1.);}', own, { side: 2 }), true);
  }
  /** a boat comes through; true when it broke just now */
  hit(x: number, z: number, r: number, vx: number, vz: number): boolean {
    if (this.apart > 0 || Math.hypot(x - this.x, z - this.z) > r + this.size[0]) return false;
    this.apart = 0.001;
    for (const b of this.bits) {
      const dx = b.p.x - x,
        dz = b.p.z - z,
        l = Math.hypot(dx, dz) || 1;
      b.v.set(vx * 0.55 + (dx / l) * 2.6, 2.2 + Math.random() * 2.4, vz * 0.55 + (dz / l) * 2.6);
      b.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(5);
    }
    return true;
  }
  update(dt: number, sea: (x: number, z: number) => number): void {
    const y0 = sea(this.x, this.z) * 0.8 + 0.25;
    if (this.apart > 0) this.apart += dt;
    const back = clamp((this.apart - 7) / 2.4);
    if (back >= 1) this.apart = 0;
    this.bits.forEach((b, i) => {
      if (this.apart > 0) {
        const s = sea(b.p.x, b.p.z) - 0.1;
        b.v.y += (b.p.y < s ? (s - b.p.y) * 26 - b.v.y * 3.5 : -9.8) * dt;
        const d = Math.exp(-(b.p.y < s ? 1.5 : 0.1) * dt);
        b.v.x *= d;
        b.v.z *= d;
        b.w.multiplyScalar(d);
        b.p.addScaledVector(b.v, dt);
        const { x, y, z, w } = b.q,
          h = dt / 2;
        b.q
          .set(
            x + (b.w.x * w + b.w.y * z - b.w.z * y) * h,
            y + (b.w.y * w + b.w.z * x - b.w.x * z) * h,
            z + (b.w.z * w + b.w.x * y - b.w.y * x) * h,
            w - (b.w.x * x + b.w.y * y + b.w.z * z) * h,
          )
          .normalize();
        if (back > 0) {
          const k = 1 - Math.exp(-4 * dt);
          b.p.lerp(new Vector3(this.x + b.home[0], y0 + b.home[1], this.z + b.home[2]), k);
          b.q.lerp(new Vector4(0, 0, 0, b.q.w < 0 ? -1 : 1), k).normalize();
        }
      } else {
        b.p.set(this.x + b.home[0], y0 + b.home[1], this.z + b.home[2]);
        b.q.set(0, 0, 0, 1);
      }
      this.pos[i]!.set(b.p.x, b.p.y, b.p.z, 0);
      this.rot[i]!.copy(b.q);
    });
  }
}
