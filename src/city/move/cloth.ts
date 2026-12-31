/* Sails and flags are real cloth: a net of points that hold on to each other while the wind pushes (Verlet cloth). */
import { BufferAttribute, BufferGeometry, Mesh, type RawShaderMaterial, Sphere, Vector3 } from 'three-now';
import { material } from '../engine/gl';
import { clamp } from '../engine/maths';
import type { Rgb } from '../town/geo';

const VS = `in vec3 position,normal; in vec2 uv; in vec3 aWas; out vec3 vP,vN; out vec2 vQ; void main(){vP=position;vN=normal;vQ=uv;place(vP,aWas);}`;
const FS = /* glsl */ `in vec3 vP,vN; in vec2 vQ; uniform vec3 uA,uB; uniform float uKind;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;Surf s=surf();s.n=n;s.rough=.85;s.leaf=.8;vec3 c=uA;
  if(uKind<.5){float seam=smoothstep(.012,.0,abs(fract(vQ.y*7.)-.5)-.488);c=mix(uA,uB,step(.72,vQ.y)*step(vQ.y,.86));c*=1.-.25*seam;}
  else if(uKind<1.5){vec2 q=(vQ-vec2(.3,.5))*vec2(1.6,1.);float r=length(q),a=atan(q.y,q.x);float sun=step(r,.19)+step(r,.33)*step(.225,r)*step(.25,cos(a*10.));c=mix(uA,uB,min(sun,1.));c=mix(c,uB,step(.88,vQ.y)+step(vQ.y,.12));}
  else c=mix(uA,uB,step(.5,fract(vQ.x*3.)));
  s.color=c;float sh=shadowAt(vP,n,ign(gl_FragCoord.xy)*6.28)*cloudShade(vP);vec4 o=lit(s,vP,sh);o.rgb=through(o.rgb,vP);give(o,s);}`;

export class Cloth {
  readonly mesh: Mesh<BufferGeometry, RawShaderMaterial>;
  readonly shade = material(
    'in vec3 position; void main(){gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',
    'void main(){o0=vec4(1.);}',
    {},
    { side: 2 },
  );
  private readonly p: Float32Array;
  private readonly was: Float32Array;
  private readonly last: Float32Array;
  private readonly rest: { a: number; b: number; l: number }[] = [];
  private readonly n: number;
  private first = true;
  /** @param shape a triangle for a sail, a rectangle for a flag */
  constructor(
    private readonly w: number,
    private readonly h: number,
    a: Rgb,
    b: Rgb,
    kind: 0 | 1 | 2,
    private readonly weight = 1,
  ) {
    this.n = (w + 1) * (h + 1);
    this.p = new Float32Array(this.n * 3);
    this.was = new Float32Array(this.n * 3);
    this.last = new Float32Array(this.n * 3);
    const g = new BufferGeometry(),
      uv: number[] = [],
      ix: number[] = [];
    for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) uv.push(i / w, j / h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const k = j * (w + 1) + i;
        ix.push(k, k + 1, k + w + 2, k, k + w + 2, k + w + 1);
      }
    g.setAttribute('position', new BufferAttribute(this.p, 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.n * 3), 3));
    g.setAttribute('aWas', new BufferAttribute(this.last, 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(ix);
    g.boundingSphere = new Sphere(new Vector3(), 1e5);
    this.mesh = new Mesh(
      g,
      material(VS, FS, { uA: { value: new Vector3(...a) }, uB: { value: new Vector3(...b) }, uKind: { value: kind } }, { side: 2 }),
    );
    this.mesh.frustumCulled = false;
  }
  reset(): void {
    this.first = true;
  }
  /** @param hold where a point (0 to 1 across, 0 to 1 up) is held; null lets it fly
      @param plan where all points are at the beginning */
  update(
    dt: number,
    hold: (u: number, v: number) => readonly [number, number, number] | null,
    plan: (u: number, v: number) => readonly [number, number, number],
    wind: Vector3,
  ): void {
    const { w, h, p, was, n } = this;
    if (this.first) {
      this.first = false;
      this.rest.length = 0;
      for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) p.set(plan(i / w, j / h), (j * (w + 1) + i) * 3);
      was.set(p);
      const link = (a: number, b: number) =>
        this.rest.push({
          a: a * 3,
          b: b * 3,
          l: Math.hypot(p[a * 3]! - p[b * 3]!, p[a * 3 + 1]! - p[b * 3 + 1]!, p[a * 3 + 2]! - p[b * 3 + 2]!),
        });
      for (let j = 0; j <= h; j++)
        for (let i = 0; i <= w; i++) {
          const k = j * (w + 1) + i;
          if (i < w) link(k, k + 1);
          if (j < h) link(k, k + w + 1);
          if (i < w && j < h) {
            link(k, k + w + 2);
            link(k + 1, k + w + 1);
          }
          if (i + 2 <= w) link(k, k + 2);
          if (j + 2 <= h) link(k, k + 2 * (w + 1));
        }
    }
    this.last.set(p);
    const s = clamp(dt, 0.004, 0.033),
      nor = this.mesh.geometry.getAttribute('normal') as BufferAttribute,
      N = nor.array as Float32Array;
    for (let k = 0; k < n; k++) {
      const o = k * 3,
        nx = N[o]!,
        ny = N[o + 1]!,
        nz = N[o + 2]!,
        vx = (p[o]! - was[o]!) / s,
        vy = (p[o + 1]! - was[o + 1]!) / s,
        vz = (p[o + 2]! - was[o + 2]!) / s,
        // wind pushes on the flat side, and no gust is like the last
        gust = 1 + 0.35 * Math.sin(k * 12.9898 + performance.now() * 0.004) * Math.sin(k * 3.1 + performance.now() * 0.0023),
        f = ((wind.x * gust - vx) * nx + (wind.y - vy) * ny + (wind.z * gust - vz) * nz) * 1.5,
        a = [nx * f, ny * f - 9.8 * this.weight, nz * f];
      for (let c = 0; c < 3; c++) {
        const q = p[o + c]!,
          d = (q - was[o + c]!) * 0.985;
        was[o + c] = q;
        p[o + c] = q + clamp(d, -0.6, 0.6) + a[c]! * s * s;
      }
    }
    const fixed: (readonly [number, readonly [number, number, number]])[] = [];
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= w; i++) {
        const q = hold(i / w, j / h);
        if (q) fixed.push([(j * (w + 1) + i) * 3, q]);
      }
    for (let it = 0; it < 9; it++) {
      for (const [o, q] of fixed) p.set(q, o);
      for (const { a, b, l } of this.rest) {
        const dx = p[b]! - p[a]!,
          dy = p[b + 1]! - p[a + 1]!,
          dz = p[b + 2]! - p[a + 2]!,
          d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6,
          k = ((d - l) / d) * 0.5;
        p[a]! += dx * k;
        p[a + 1]! += dy * k;
        p[a + 2]! += dz * k;
        p[b]! -= dx * k;
        p[b + 1]! -= dy * k;
        p[b + 2]! -= dz * k;
      }
    }
    for (const [o, q] of fixed) p.set(q, o);
    this.mesh.geometry.computeVertexNormals();
    (this.mesh.geometry.getAttribute('position') as BufferAttribute).needsUpdate = true;
    (this.mesh.geometry.getAttribute('aWas') as BufferAttribute).needsUpdate = true;
  }
}
