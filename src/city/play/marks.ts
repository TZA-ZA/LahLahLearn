/* Things that show a child where to go: an arch or a ring to pass, a soft pillar of light at a door, small rings around
   things to pick up. Also the bulbs of all traffic lights, which follow the same clock as the cars. */
import {
  BufferAttribute,
  BufferGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  type Scene,
  Sphere,
  Vector3,
  Vector4,
} from 'three-now';
import { material, type Uniform } from '../engine/gl';
import { CYCLE } from '../move/traffic';
import type { Put } from '../town/build';
import { XS, ZS } from '../town/plan';

const big = new Sphere(new Vector3(), 1e5);
const HOOP_V = `in vec3 position,normal; uniform mat4 uAt; out vec3 vP,vN; out float vA; void main(){vA=atan(position.y,position.x);vP=(uAt*vec4(position,1.)).xyz;vN=normalize(mat3(uAt)*normal);place(vP,vP);}`;
const HOOP_F = `in vec3 vP,vN; in float vA; uniform vec4 uTint; void main(){vec3 v=normalize(uEye-vP);float f=pow(1.-abs(dot(v,normalize(vN))),2.),run=.75+.25*sin(vA*9.-uTime*3.);
  float lift=mix(1.,5.,uNight);vec3 c=uTint.rgb*(around(vec3(0.,1.,0.))*.45+uSunE*.1+.05*lift)*(1.+f)*run;o0=vec4(through(c,vP),uTint.a);o1=vec4(0.);o2=vec4(0.);}`;
const BEAM_V = `in vec3 position; uniform vec4 uAt; out vec3 vP; out float vH; void main(){vH=position.y;vP=uAt.xyz+vec3(position.x*uAt.w,position.y*9.,position.z*uAt.w);place(vP,vP);}`;
const BEAM_F = `in vec3 vP; in float vH; uniform float uShow; void main(){float d=distance(vP.xz,uEye.xz),a=pow(1.-vH,2.6)*.55+.35*smoothstep(.05,.0,abs(vH-.03));a*=.75+.25*sin(uTime*2.4-vH*12.);a*=uShow*smoothstep(4.,13.,d);
  vec3 c=vec3(1.,.72,.08)*(around(vec3(0.,1.,0.))*.6+.25);o0=vec4(c,a);o1=vec4(0.);o2=vec4(0.);}`;
const DOT_V = `in vec2 position; in vec4 iAt; out vec2 vQ; out vec3 vP; void main(){vQ=position;float s=iAt.w;vP=iAt.xyz+vec3(position.x*s,.03,position.y*s);place(vP,vP);}`;
const DOT_F = `in vec2 vQ; in vec3 vP; void main(){float r=length(vQ),w=.72+.12*sin(uTime*3.),a=smoothstep(w+.16,w,r)*smoothstep(w-.24,w-.06,r);if(a<.01)discard;vec3 c=vec3(1.,.72,.08)*(around(vec3(0.,1.,0.))*.7+.2);o0=vec4(through(c,vP),a);o1=vec4(0.);o2=vec4(0.);}`;
/* the same rule as lightAt() in move/traffic.ts */
const BULB_V = `in vec2 position; in vec4 iAt,iIs; uniform float uClock; out vec2 vQ; out vec3 vP; flat out vec3 vC; flat out float vOn;
void main(){vQ=position;float sn=sin(iAt.w),cs=cos(iAt.w);vec2 r=vec2(cs,-sn),f=vec2(sn,cs);vP=iAt.xyz+vec3(r.x*position.x,position.y,r.y*position.x)*.105+vec3(f.x,0.,f.y)*.24;
  float s=mod(uClock+iIs.x,${CYCLE}.),u=iIs.y>.5?s:mod(s+${CYCLE / 2}.,${CYCLE}.);float c=u<12.?0.:u<15.?1.:2.;vOn=step(abs(c-iIs.z),.5);vC=iIs.z<.5?vec3(.05,1.,.35):iIs.z<1.5?vec3(1.,.5,.02):vec3(1.,.04,.02);place(vP,vP);}`;
const BULB_F = `in vec2 vQ; in vec3 vP; flat in vec3 vC; flat in float vOn; void main(){float r=length(vQ);if(r>1.)discard;vec3 c=vC*(.02+vOn*(2.6-1.2*r)*mix(2.2,3.6,uNight));o0=vec4(through(c,vP),1.);o1=vec4(oct(vec3(0.,1.,0.)),1.,0.);o2=vec4(0.,0.,0.,1.);}`;

function torus(tube: number, m = 48, n = 10): BufferGeometry {
  const p: number[] = [],
    q: number[] = [],
    ix: number[] = [];
  for (let i = 0; i <= m; i++)
    for (let j = 0; j <= n; j++) {
      const a = (i / m) * Math.PI * 2,
        b = (j / n) * Math.PI * 2,
        c = 1 + tube * Math.cos(b);
      p.push(Math.cos(a) * c, Math.sin(a) * c, Math.sin(b) * tube);
      q.push(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b));
      if (i < m && j < n) {
        const k = i * (n + 1) + j;
        ix.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
      }
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(q), 3));
  g.setIndex(ix);
  g.boundingSphere = big;
  return g;
}
const flat = () => {
  const g = new InstancedBufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.boundingSphere = big;
  return g;
};
export interface Gate {
  x: number;
  y: number;
  z: number;
  /** half the width */
  r: number;
  turn: number;
}

export class Marks {
  private readonly hoops: { m: Mesh; at: Matrix4; tint: Vector4 }[];
  private readonly beam: Mesh;
  private readonly beamAt = new Vector4();
  private readonly show: Uniform<number> = { value: 1 };
  private readonly dots: Mesh<InstancedBufferGeometry>;
  private readonly clock: Uniform<number> = { value: 0 };
  constructor(scene: Scene, signals: readonly Put[]) {
    const clear = { transparent: true, depthWrite: false, side: 2 } as const,
      put = <T extends Mesh>(m: T, order = 5): T => {
        m.frustumCulled = false;
        m.renderOrder = order;
        scene.add(m);
        return m;
      },
      ring = torus(0.045);
    this.hoops = [0, 1].map(i => {
      const at = new Matrix4(),
        tint = new Vector4(...(i ? [0.9, 0.92, 0.95, 0.45] : [1, 0.62, 0.03, 0.95])),
        m = put(new Mesh(ring, material(HOOP_V, HOOP_F, { uAt: { value: at }, uTint: { value: tint } }, clear)));
      m.visible = false;
      return { m, at, tint };
    });
    const g = new BufferGeometry(),
      p: number[] = [],
      ix: number[] = [];
    for (let i = 0; i <= 28; i++)
      for (const y of [0, 0.03, 0.2, 0.5, 1]) p.push(Math.cos((i / 28) * 6.2832), y, Math.sin((i / 28) * 6.2832));
    for (let i = 0; i < 28; i++)
      for (let j = 0; j < 4; j++) ix.push(i * 5 + j, i * 5 + j + 5, i * 5 + j + 1, i * 5 + j + 1, i * 5 + j + 5, i * 5 + j + 6);
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 3));
    g.setIndex(ix);
    g.boundingSphere = big;
    this.beam = put(new Mesh(g, material(BEAM_V, BEAM_F, { uAt: { value: this.beamAt }, uShow: this.show }, clear)));
    this.beam.visible = false;
    const d = flat();
    d.setAttribute('iAt', new InstancedBufferAttribute(new Float32Array(16 * 4), 4));
    d.instanceCount = 0;
    this.dots = put(new Mesh(d, material(DOT_V, DOT_F, {}, clear)));
    const b = flat(),
      at: number[] = [],
      is: number[] = [];
    for (const s of signals) {
      const x = XS.reduce((a, c) => (Math.abs(c - s.x) < Math.abs(a - s.x) ? c : a)),
        z = ZS.reduce<number>((a, c) => (Math.abs(c - s.z) < Math.abs(a - s.z) ? c : a), ZS[0]);
      [2.72, 3.03, 3.34].forEach((y, k) => {
        at.push(s.x, s.y + y, s.z, s.turn);
        is.push((x * 0.031 + z * 0.047) * 3, Math.abs(Math.sin(s.turn)) > 0.5 ? 1 : 0, k, 0);
      });
    }
    b.setAttribute('iAt', new InstancedBufferAttribute(new Float32Array(at), 4));
    b.setAttribute('iIs', new InstancedBufferAttribute(new Float32Array(is), 4));
    b.instanceCount = at.length / 4;
    put(new Mesh(b, material(BULB_V, BULB_F, { uClock: this.clock }, { side: 2 })), 1);
  }
  /** the gate to pass now, and the one after it */
  gates(a: Gate | null, b: Gate | null): void {
    [a, b].forEach((g, i) => {
      const h = this.hoops[i]!;
      h.m.visible = !!g;
      if (g)
        h.at
          .makeRotationY(g.turn)
          .setPosition(g.x, g.y, g.z)
          .multiply(new Matrix4().makeScale(g.r, g.r, g.r));
    });
  }
  goal(x: number, y: number, z: number, on: boolean): void {
    this.beam.visible = on;
    this.beamAt.set(x, y, z, 1.1);
  }
  small(list: readonly { x: number; y: number; z: number; size?: number }[]): void {
    const a = this.dots.geometry.getAttribute('iAt') as InstancedBufferAttribute;
    list.slice(0, 16).forEach((q, i) => (a.array as Float32Array).set([q.x, q.y, q.z, q.size ?? 0.55], i * 4));
    a.needsUpdate = true;
    this.dots.geometry.instanceCount = Math.min(16, list.length);
  }
  tick(clock: number): void {
    this.clock.value = clock;
  }
}
