/* Rain that falls around the child, and far away over the sea a storm with real branching lightning. It never flashes
   the picture: a bolt glows up softly and fades, and it stays away when a child needs calm. */
import { BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, Sphere, Vector3 } from 'three-now';
import { material, U, type Uniform } from '../engine/gl';
import { between, clamp, rng, type Rng } from '../engine/maths';

const RAIN_V = /* glsl */ `
in vec2 position; in vec3 iAt; out float vA; out vec3 vP;
void main(){vec3 box=vec3(26.,16.,26.),v=vec3(uWind.x*3.*uWind.z,-11.5,uWind.y*3.*uWind.z);vec3 p=iAt*box+v*uTime*(1.+iAt.x*.15);p=mod(p-uEye+box*.5,box)-box*.5+uEye;
  vec3 d=normalize(v),X=normalize(cross(d,uEye-p));float l=distance(p,uEye);vP=p+d*position.y*.42+X*position.x*(.0048+l*.0011);vA=(1.-abs(position.y))*smoothstep(13.,6.,l)*smoothstep(.6,2.,l)*step(iAt.z,uRain);place(vP,vP);}`;
const RAIN_F = /* glsl */ `in float vA; in vec3 vP; void main(){vec3 c=(around(vec3(0.,1.,0.))*.5+uSunE*.06)*1.9;o0=vec4(c,vA*.5);o1=vec4(0.);o2=vec4(0.);}`;

export function rain(count: number): Mesh {
  const g = new InstancedBufferGeometry(),
    r = rng(8),
    at = new Float32Array(count * 3).map(() => r());
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.setAttribute('iAt', new InstancedBufferAttribute(at, 3));
  g.instanceCount = count;
  g.boundingSphere = new Sphere(new Vector3(), 1e5);
  const m = new Mesh(g, material(RAIN_V, RAIN_F, {}, { transparent: true, depthWrite: false, side: 2 }));
  m.frustumCulled = false;
  m.visible = false;
  return m;
}

export type Seg = readonly [ax: number, ay: number, bx: number, by: number, w: number];
/** A bolt: a line is bent in the middle again and again, and some bends grow a branch (a fractal). */
export function bolt(r: Rng, high: number): Seg[] {
  const out: Seg[] = [],
    split = (ax: number, ay: number, bx: number, by: number, bend: number, w: number, deep: number): void => {
      if (deep === 0) {
        out.push([ax, ay, bx, by, w]);
        return;
      }
      const l = Math.hypot(bx - ax, by - ay),
        k = between(r, 0.4, 0.6),
        o = (r() - 0.5) * bend * l,
        mx = ax + (bx - ax) * k + (-(by - ay) / l) * o,
        my = ay + (by - ay) * k + ((bx - ax) / l) * o;
      split(ax, ay, mx, my, bend, w, deep - 1);
      split(mx, my, bx, by, bend, w, deep - 1);
      if (w > 0.12 && deep > 2 && r() < 0.42) {
        const a = Math.atan2(by - ay, bx - ax) + between(r, 0.35, 0.8) * (r() > 0.5 ? 1 : -1),
          d = l * between(r, 0.4, 0.75);
        split(mx, my, mx + Math.cos(a) * d, my + Math.sin(a) * d, bend, w * 0.42, deep - 1);
      }
    };
  split(0, high, between(r, -0.18, 0.18) * high, 0, 0.42, 1, 6);
  return out;
}
const BOLT_V = /* glsl */ `in vec3 position; in vec2 aEdge; uniform vec3 uFoot; uniform float uSide; out vec2 vE; out vec3 vP;
void main(){vec2 f=normalize(uEye.xz-uFoot.xz);vec3 X=vec3(f.y,0.,-f.x);vP=uFoot+X*(position.x+aEdge.x*position.z*7.)+vec3(0.,position.y,0.);vE=aEdge;place(vP,vP);}`;
const BOLT_F = /* glsl */ `in vec2 vE; in vec3 vP; uniform float uGlow; void main(){float a=pow(1.-abs(vE.x),2.)*uGlow*(.25+.75*vE.y);o0=vec4(vec3(.55,.68,1.)*5.,a);o1=vec4(0.);o2=vec4(0.);}`;

export class Lightning {
  readonly mesh: Mesh;
  private readonly foot = new Vector3();
  private readonly glow: Uniform<number> = { value: 0 };
  private readonly r = rng(Date.now() & 0xffff);
  private t = 0;
  private next = 9;
  /** seconds until the thunder is heard, or -1 */
  thunder = -1;
  constructor() {
    this.mesh = new Mesh(
      new BufferGeometry(),
      material(
        BOLT_V,
        BOLT_F,
        { uFoot: { value: this.foot }, uGlow: this.glow, uSide: { value: 1 } },
        { transparent: true, depthWrite: false, side: 2, blending: 2 },
      ),
    );
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
    this.shape();
  }
  private shape(): void {
    const s = bolt(this.r, 850),
      p: number[] = [],
      e: number[] = [],
      ix: number[] = [];
    for (const [ax, ay, bx, by, w] of s) {
      const k = p.length / 3;
      for (const [x, y] of [
        [ax, ay],
        [bx, by],
      ] as const)
        for (const side of [-1, 1]) {
          p.push(x, y, w);
          e.push(side, w);
        }
      ix.push(k, k + 1, k + 3, k, k + 3, k + 2);
    }
    const g = this.mesh.geometry;
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    g.setAttribute('aEdge', new BufferAttribute(new Float32Array(e), 2));
    g.setIndex(ix);
    g.boundingSphere = new Sphere(new Vector3(), 1e5);
  }
  /** @param storm 0 to 1 */
  update(dt: number, storm: number, eye: Vector3): boolean {
    let clap = false;
    if (this.thunder >= 0) {
      this.thunder -= dt;
      if (this.thunder < 0) clap = true;
    }
    if (storm < 0.5 && !this.mesh.visible) return clap;
    this.t += dt;
    if (!this.mesh.visible && this.t > this.next) {
      this.t = 0;
      // never more often than every fourteen seconds
      this.next = between(this.r, 14, 30);
      this.shape();
      const a = between(this.r, -0.9, 0.9),
        d = between(this.r, 2300, 3600);
      this.foot.set(eye.x + Math.sin(a) * d, 0, Math.max(eye.z, 300) + Math.cos(a) * d);
      this.mesh.visible = true;
      // sound needs three seconds for a kilometre
      this.thunder = Math.min(9, d / 343);
    }
    if (this.mesh.visible) {
      this.glow.value = clamp(this.t / 0.22) * clamp((1.5 - this.t) / 1.1) * 0.8;
      if (this.t > 1.5) this.mesh.visible = false;
    }
    return clap;
  }
}
export const wet = U.uWet;
