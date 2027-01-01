/* Draws the land. Near the child it is made of small pieces and far away of big ones (level of detail); where two sizes
   meet, the small one slowly bends into the big one, so nothing jumps. */
import {
  BufferAttribute,
  ClampToEdgeWrapping,
  DataTexture,
  FloatType,
  Frustum,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Matrix4,
  Mesh,
  NearestFilter,
  type PerspectiveCamera,
  type RawShaderMaterial,
  RedFormat,
  RGBAFormat,
  Sphere,
  Box3,
  UnsignedByteType,
  Vector3,
} from 'three-now';
import { material, U } from '../engine/gl';
import { SCANS } from '../engine/scans';
import { SHADOW_LAYER } from '../engine/shadows';
import { drawAt, LAST, MIRROR_LAYER, type Stage } from '../engine/stage';
import { type Land, N, SPAN } from './height';

const GRID = 32,
  LEVELS = 8;

const VS = /* glsl */ `
in vec2 position; in vec4 iAt; uniform highp sampler2D uLand; out vec3 vP;
float high(vec2 p){vec2 q=clamp((p/${SPAN}.+.5)*${N - 1}.,vec2(0.),vec2(${N - 2}.999)),f=fract(q);ivec2 i=ivec2(q);
  return mix(mix(texelFetch(uLand,i,0).r,texelFetch(uLand,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uLand,i+ivec2(0,1),0).r,texelFetch(uLand,i+ivec2(1,1),0).r,f.x),f.y);}
void main(){vec2 g=position;vec2 p=iAt.xy+g*iAt.z;float d=distance(vec3(p.x,high(p),p.y),uEye),k=smoothstep(iAt.w*.72,iAt.w*.96,d);
  g-=fract(g*${GRID / 2}.)*${2 / GRID}*k;p=iAt.xy+g*iAt.z;vP=vec3(p.x,high(p),p.y);
  #ifdef SINK
  vP.y-=.5+iAt.z*.004;
  #endif
  place(vP,vP);}`;

const FS = /* glsl */ `
in vec3 vP; uniform sampler2D uLean;
${SCANS}
void main(){
  #ifdef CLIP
  if(vP.y<uClip-.6)discard;
  #endif
  vec4 e=texture(uLean,vP.xz/${SPAN}.+.5+.5/${N}.);vec3 n=normalize(vec3(e.x*2.-1.,0.,e.y*2.-1.)+vec3(0.,1e-4,0.));n=vec3(e.x*2.-1.,0.,e.y*2.-1.);n.y=sqrt(max(1.-dot(n,n),.02));n=normalize(n);
  float far=distance(vP,uEye),steep=1.-n.y,big=texture(uNoise,vP.xz/900.).r,mid=texture(uNoise,vP.xz/170.+.3).g;
  vec2 gx=dFdx(vP.xz),gy=dFdy(vP.xz);
  /* what lies here: beach, grass, forest floor, mountain, cliff */
  float sand=smoothstep(3.75,3.3,vP.y+(mid-.5)*.5)*smoothstep(.32,.16,steep);
  float rock=smoothstep(.2,.36,steep+(mid-.5)*.18);
  float top=smoothstep(150.,300.,vP.y+(big-.5)*160.);
  float wood=smoothstep(.42,.6,big+(vP.y-14.)*.012);
  Leaf a=scan2(LAWN,vP.xz,gx,gy,far);
  if(wood>.01){Leaf b=scan2(JUNGLE,vP.xz,gx,gy,far);a=blend(a,b,wood);}
  if(top>.01){Leaf b=scan2(MOUNTAIN,vP.xz,gx,gy,far);a=blend(a,b,top);}
  if(rock>.01){vec2 u=abs(n.x)>abs(n.z)?vec2(vP.z,vP.y):vec2(vP.x,vP.y);Leaf b=scan2(CLIFF,u,dFdx(u),dFdy(u),far*.7);a=blend(a,b,rock);}
  if(sand>.01){Leaf b=scan2(SAND,vP.xz,gx,gy,far);float rip=sin(vP.z*7.+sin(vP.x*.9)*1.4+mid*9.);b.n.xy+=vec2(0.,rip*.07*smoothstep(26.,5.,far));a=blend(a,b,sand);}
  vec3 c=a.c*mix(.72,1.28,big)*mix(.86,1.14,mid);
  c=mix(c,c*vec3(.92,1.1,.8),wood*(1.-rock)*.6);
  /* far forests are darker: the leaves shade each other */
  c*=mix(1.,.62,wood*(1.-rock)*(1.-sand)*smoothstep(300.,1500.,far));
  float wet=max(smoothstep(1.1,.15,vP.y),uWet*.7);c*=mix(1.,.52,wet);
  Surf s=surf();s.color=c;s.rough=mix(a.r,.28,wet*.8);s.mirror=wet*.35*sand;
  vec3 t=normalize(vec3(1.,0.,0.)-n*n.x),b=cross(t,n);
  s.n=normalize(n+t*a.n.x+b*-a.n.y);
  if(rock<.5)s.n=normalize(n+vec3(a.n.x,0.,-a.n.y));
  s.ao=mix(.65,1.,a.h);
  float sh=sunOn(vP,n,ign(gl_FragCoord.xy)*6.28,0.);
  vec4 col=lit(s,vP,sh);col.rgb=through(col.rgb,vP);give(col,s);
}`;

export class Ground {
  readonly mesh: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  private readonly dark: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  private readonly glass: Mesh<InstancedBufferGeometry, RawShaderMaterial>;
  private readonly at: InstancedBufferAttribute;
  private readonly rough: InstancedBufferAttribute;
  private readonly eye = new Vector3();
  private readonly last = new Vector3(1e9, 0, 0);
  private readonly box = new Box3();
  private eyeHigh = false;
  private readonly low: Float32Array[] = [];
  private readonly high: Float32Array[] = [];
  private readonly seen = new Frustum();
  constructor(land: Land) {
    const heights = new DataTexture(land.h, N, N, RedFormat, FloatType);
    heights.minFilter = heights.magFilter = NearestFilter;
    heights.needsUpdate = true;
    const lean = new Uint8Array(N * N * 4),
      cell = SPAN / (N - 1);
    for (let j = 0; j < N; j++)
      for (let i = 0; i < N; i++) {
        const h = (a: number, b: number) => land.h[Math.min(N - 1, Math.max(0, b)) * N + Math.min(N - 1, Math.max(0, a))]!,
          dx = (h(i - 1, j) - h(i + 1, j)) / (2 * cell),
          dz = (h(i, j - 1) - h(i, j + 1)) / (2 * cell),
          l = Math.hypot(dx, dz, 1),
          k = (j * N + i) * 4;
        lean[k] = 127.5 + (127.5 * dx) / l;
        lean[k + 1] = 127.5 + (127.5 * dz) / l;
        lean[k + 3] = 255;
      }
    const leanT = new DataTexture(lean, N, N, RGBAFormat, UnsignedByteType);
    leanT.minFilter = LinearMipmapLinearFilter;
    leanT.magFilter = LinearFilter;
    leanT.generateMipmaps = true;
    leanT.wrapS = leanT.wrapT = ClampToEdgeWrapping;
    leanT.needsUpdate = true;
    // lowest and highest point of every piece, for looking away early
    for (let l = 0; l < LEVELS; l++) {
      const n = 1 << l,
        w = (N - 1) / n,
        lo = new Float32Array(n * n),
        hi = new Float32Array(n * n);
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          let a = 1e9,
            b = -1e9;
          for (let j = 0; j <= w; j += Math.max(1, w >> 4))
            for (let i = 0; i <= w; i += Math.max(1, w >> 4)) {
              const h = land.h[(y * w + j) * N + x * w + i]!;
              a = Math.min(a, h);
              b = Math.max(b, h);
            }
          lo[y * n + x] = a - 12;
          hi[y * n + x] = b + 12;
        }
      this.low.push(lo);
      this.high.push(hi);
    }
    const g = new InstancedBufferGeometry(),
      p: number[] = [],
      ix: number[] = [];
    for (let j = 0; j <= GRID; j++) for (let i = 0; i <= GRID; i++) p.push(i / GRID, j / GRID);
    for (let j = 0; j < GRID; j++)
      for (let i = 0; i < GRID; i++) {
        const k = j * (GRID + 1) + i;
        ix.push(k, k + GRID + 1, k + 1, k + 1, k + GRID + 1, k + GRID + 2);
      }
    g.setAttribute('position', new BufferAttribute(new Float32Array(p), 2));
    g.setIndex(ix);
    g.boundingSphere = new Sphere(new Vector3(), SPAN);
    this.at = new InstancedBufferAttribute(new Float32Array(700 * 4), 4);
    g.setAttribute('iAt', this.at);
    // shadows, mirrors and the shine in car paint are happy with a land of large pieces
    const g2 = new InstancedBufferGeometry();
    g2.setAttribute('position', g.getAttribute('position'));
    g2.setIndex(g.index);
    g2.boundingSphere = g.boundingSphere;
    this.rough = new InstancedBufferAttribute(new Float32Array(200 * 4), 4);
    g2.setAttribute('iAt', this.rough);
    const own = { uLand: { value: heights }, uLean: { value: leanT } };
    this.mesh = new Mesh(g, material(VS, FS, own));
    const depth = material(VS, 'void main(){o0=vec4(1.);}', own);
    // the large pieces cut through small hills, so they lie a little lower when they throw shadows
    depth.defines = { SINK: 1 };
    this.dark = new Mesh(g2, depth);
    const upside = material(VS, FS, own);
    upside.defines = { CLIP: 1 };
    this.glass = new Mesh(g2, upside);
    for (const m of [this.mesh, this.dark, this.glass]) m.frustumCulled = false;
  }
  add(stage: Stage): void {
    for (const m of [this.mesh, this.dark, this.glass]) {
      drawAt(m, LAST);
      stage.add(m, null);
    }
    this.dark.layers.set(SHADOW_LAYER);
    this.glass.layers.set(MIRROR_LAYER);
    // close by, streets and lawns are flat: only a low sun behind a hill throws the shadow of the land there
    stage.aims.push(i => (this.dark.visible = i > 1 || (i >= 0 && (this.eyeHigh || U.uSun.value.y < 0.5))));
  }
  /** chooses the pieces for this picture */
  update(cam: PerspectiveCamera, sharp = 1): void {
    const eye = this.eye.setFromMatrixPosition(cam.matrixWorld);
    this.seen.setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    this.eyeHigh = eye.y > 25;
    this.choose(this.at, this.mesh, sharp, true);
    if (this.last.distanceToSquared(eye) < 16) return;
    this.last.copy(eye);
    this.choose(this.rough, this.dark, 0.24, false);
  }
  private choose(at: InstancedBufferAttribute, mesh: Mesh, sharp: number, look: boolean): void {
    const a = at.array as Float32Array,
      { box, seen, eye } = this,
      max = a.length / 4;
    let n = 0;
    const range = (l: number) => (SPAN / 2 ** l) * 2.1 * sharp,
      go = (l: number, x: number, z: number): void => {
        const s = SPAN / 2 ** l,
          k = z * 2 ** l + x;
        box.min.set(x * s - SPAN / 2, this.low[l]![k]!, z * s - SPAN / 2);
        box.max.set(box.min.x + s, this.high[l]![k]!, box.min.z + s);
        const d = box.distanceToPoint(eye);
        if (l + 1 < LEVELS && d < range(l + 1)) {
          for (let i = 0; i < 4; i++) go(l + 1, x * 2 + (i & 1), z * 2 + (i >> 1));
          return;
        }
        if (n >= max || (look && !seen.intersectsBox(box))) return;
        a.set([box.min.x, box.min.z, s, range(l)], n++ * 4);
      };
    go(0, 0, 0);
    (mesh.geometry as InstancedBufferGeometry).instanceCount = n;
    at.needsUpdate = true;
    at.clearUpdateRanges();
    at.addUpdateRange(0, n * 4);
  }
}
