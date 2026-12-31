/* Trees. Near the child they are real shapes with leaves that move in the wind and let light through; further away a
   tree is one flat picture of itself, taken from sixteen sides when the city starts (billboard impostors). */
import {
  type BufferGeometry,
  Color,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  BufferAttribute,
  Mesh,
  OrthographicCamera,
  type RawShaderMaterial,
  RGBAFormat,
  Scene,
  Sphere,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three-now';
import { material, U } from '../engine/gl';
import { between, clamp, noise, rng, type Rng } from '../engine/maths';
import type { Stage } from '../engine/stage';
import { SCANS } from '../engine/scans';
import { SCAN } from '../engine/textures';
import type { PlantName, Put } from '../town/build';
import { Geo, MAT, norm, type V3 } from '../town/geo';
import { AIRFIELD, inland, LOOKOUT, TOWN } from '../town/plan';
import type { Land } from './height';
import { LEAF, paintLeaves } from './leaves';

export const KINDS: readonly PlantName[] = ['palm', 'rain', 'round', 'bush', 'cypress'];
/** half width and height of every kind in metres */
const SIZE: Record<PlantName, [number, number]> = {
  palm: [4.6, 11.4],
  rain: [8.6, 12],
  round: [3.7, 8.4],
  bush: [1.25, 1.7],
  cypress: [1.7, 9],
};
const TURNS = 8,
  TILE = 192;

/** a flat twig with leaves; its light comes as if the crown were a ball */
function card(g: Geo, at: V3, mid: V3, w: number, h: number, a: number, tip: number, uv: readonly number[], ao: number, r: Rng): void {
  const X: V3 = [Math.cos(a), 0, Math.sin(a)],
    Y: V3 = [-Math.sin(a) * Math.sin(tip), Math.cos(tip), Math.cos(a) * Math.sin(tip)],
    k = between(r, 0.8, 1.12),
    ix = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([x, y]) => {
      const p: V3 = [
          at[0] + (X[0] * x! * w + Y[0] * y! * h) / 2,
          at[1] + (X[1] * x! * w + Y[1] * y! * h) / 2,
          at[2] + (X[2] * x! * w + Y[2] * y! * h) / 2,
        ],
        n = norm([p[0] - mid[0], (p[1] - mid[1]) * 1.2 + 0.4, p[2] - mid[2]]);
      return g.v(p, n, [(x! > 0 ? uv[2]! : uv[0]!) * 100, (y! > 0 ? uv[3]! : uv[1]!) * 100], MAT.leaf, [k, k, k], 1, ao);
    });
  g.tri(ix[0]!, ix[1]!, ix[2]!);
  g.tri(ix[0]!, ix[2]!, ix[3]!);
}
function grow(kind: PlantName, fine: boolean): BufferGeometry {
  const g = new Geo(),
    r = rng(kind.length * 31 + 7),
    bark = SCAN.bark,
    wood: [number, number, number] = kind === 'palm' ? [1.25, 1.18, 1.05] : [0.9, 0.8, 0.7],
    N = fine ? 1 : 0.5;
  if (kind === 'palm') {
    const top: V3 = [0.7, 9, 0.2];
    let was: V3 = [0, -0.4, 0];
    for (let i = 1; i <= 7; i++) {
      const t = i / 7,
        p: V3 = [0.7 * t * t, 9 * t, 0.2 * Math.sin(t * 2)];
      g.pole(was, p, 0.24 - 0.09 * (t - 1 / 7) + (i === 1 ? 0.1 : 0), 0.24 - 0.09 * t, bark, wood, fine ? 9 : 6);
      was = p;
    }
    const n = fine ? 21 : 13;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.283 * 2.0 + r() * 0.4,
        lift = 1.15 - (i / n) * 1.75,
        L = between(r, 3.8, 4.6),
        rows: V3[][] = [[], [], []];
      const seg = fine ? 7 : 4;
      for (let k = 0; k <= seg; k++) {
        const t = k / seg,
          out = Math.sin(t * 1.35) * L * 0.86,
          y = top[1] + 0.1 + Math.sin(lift) * t * L * 0.62 - t * t * L * 0.62,
          w = 0.62 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.84)) ** 0.5;
        for (const s of [-1, 0, 1])
          rows[s + 1]!.push([
            top[0] + Math.cos(a) * out - Math.sin(a) * s * w,
            y - Math.abs(s) * w * 0.55,
            top[2] + Math.sin(a) * out + Math.cos(a) * s * w,
          ]);
      }
      const base = g.corners,
        f = LEAF.frond;
      rows.forEach((row, j) =>
        row.forEach((p, k) => {
          const d = norm([p[0] - top[0], 1.6, p[2] - top[2]]);
          g.v(
            p,
            d,
            [(f[0] + (f[2] - f[0]) * (0.03 + (0.95 * k) / seg)) * 100, (f[1] + (f[3] - f[1]) * (j / 2)) * 100],
            MAT.leaf,
            [1, 1, 1],
            1,
            0.55 + 0.45 * clamp(k / 3),
          );
        }),
      );
      for (let j = 0; j < 2; j++)
        for (let k = 0; k < seg; k++) {
          const q = base + j * (seg + 1) + k;
          g.tri(q, q + 1, q + seg + 1);
          g.tri(q + 1, q + seg + 2, q + seg + 1);
        }
    }
    for (let i = 0; i < 5; i++)
      g.box(
        [top[0] + Math.cos(i * 1.3) * 0.26, top[1] - 0.32, top[2] + Math.sin(i * 1.3) * 0.26],
        [0.2, 0.24, 0.2],
        MAT.cloth,
        [0.2, 0.3, 0.07],
        { turn: i },
      );
    return g.build();
  }
  if (kind === 'bush') {
    for (let i = 0; i < 26 * N; i++) {
      const a = r() * 6.283,
        h = r(),
        q = Math.sqrt(1 - (h - 0.35) ** 2 * 1.5),
        d = between(r, 0.35, 0.85) * q;
      card(
        g,
        [Math.cos(a) * d, 0.2 + h * 1.05, Math.sin(a) * d],
        [0, 0.3, 0],
        1.15,
        1.15,
        r() * 3.14,
        between(r, -0.6, 0.6),
        i % 5 === 0 ? LEAF.flower : LEAF.bush,
        0.5 + 0.5 * h,
        r,
      );
    }
    return g.build();
  }
  if (kind === 'cypress') {
    g.pole([0, -0.3, 0], [0, 7, 0], 0.2, 0.05, bark, wood, 6);
    for (let i = 0; i < 70 * N; i++) {
      const h = Math.sqrt(r()),
        y = 9 - h * 8.2,
        R = 0.25 + h * 1.25,
        a = r() * 6.283;
      card(
        g,
        [Math.cos(a) * R * 0.62, y, Math.sin(a) * R * 0.62],
        [0, y - 1, 0],
        1.5,
        2,
        a + 1.57 + between(r, -0.6, 0.6),
        between(r, -0.25, 0.1),
        LEAF.cypress,
        0.65 + 0.35 * r(),
        r,
      );
    }
    return g.build();
  }
  // trees with a crown: a trunk that splits into branches, leaves at their ends
  const wide = kind === 'rain',
    crown: V3 = wide ? [0, 8.4, 0] : [0, 5.6, 0],
    rad: V3 = wide ? [7.6, 3.1, 7.6] : [3, 2.7, 3],
    split = wide ? 3.4 : 2.5,
    ends: V3[] = [];
  g.pole([0, -0.4, 0], [0.08, split, 0.05], wide ? 0.5 : 0.21, wide ? 0.36 : 0.15, bark, wood, fine ? 10 : 6);
  for (let i = 0; i < (wide ? 7 : 5); i++) {
    const a = (i / (wide ? 7 : 5)) * 6.283 + r() * 0.5,
      e: V3 = [Math.cos(a) * rad[0] * 0.55, crown[1] + between(r, -0.8, 0.8), Math.sin(a) * rad[2] * 0.55],
      m: V3 = [e[0] * 0.45, split + (e[1] - split) * 0.62, e[2] * 0.45];
    g.pole([0.08, split - 0.1, 0.05], m, wide ? 0.24 : 0.09, wide ? 0.15 : 0.06, bark, wood, 6);
    g.pole(m, e, wide ? 0.15 : 0.06, 0.03, bark, wood, 5);
    ends.push(m, e);
    if (fine)
      for (let k = 0; k < 3; k++) {
        const b = a + between(r, -0.7, 0.7);
        g.pole(
          m,
          [m[0] + Math.cos(b) * rad[0] * 0.4, m[1] + between(r, 0.8, 2.2), m[2] + Math.sin(b) * rad[2] * 0.4],
          wide ? 0.09 : 0.035,
          0.015,
          bark,
          wood,
          4,
        );
      }
  }
  const n = Math.round((wide ? 240 : 120) * N),
    s = wide ? 2.7 : 1.75;
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996,
      y = 1 - (2 * (i + 0.5)) / n,
      q = Math.sqrt(1 - y * y),
      d = i % 4 === 0 ? between(r, 0.35, 0.7) : between(r, 0.8, 1.02) * (1 + 0.16 * noise(a, y * 2)),
      p: V3 = [Math.cos(a) * q * rad[0] * d, crown[1] + (y < 0 ? y * 0.6 : y) * rad[1] * d, Math.sin(a) * q * rad[2] * d];
    card(
      g,
      p,
      [crown[0], crown[1] - rad[1] * 0.6, crown[2]],
      s * between(r, 0.8, 1.2),
      s,
      r() * 3.14,
      between(r, -1.1, 1.1),
      wide ? LEAF.fine : LEAF.broad,
      clamp(0.42 + 0.38 * d + 0.25 * y),
      r,
    );
  }
  return g.build();
}

const VS = /* glsl */ `
in vec4 aPos,aNor,aCol; in vec2 aUv; in vec4 iAt,iIs;
out vec3 vP,vN; out vec2 vU; out vec3 vC; out float vAo; flat out int vM; out float vFade;
uniform vec4 uNear;
void main(){
  vec3 p=aPos.xyz*.01*iIs.x,n=aNor.xyz;float s=sin(iAt.w),c=cos(iAt.w);p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
  vM=int(aPos.w+.5);vU=aUv*.01;vAo=aNor.w;vN=n;float k=iIs.y;vC=aCol.rgb*aCol.rgb*mix(vec3(.82,.95,.8),vec3(1.2,1.08,.9),k);
  vec3 was=p;
  #ifndef BAKE
  float h=max(p.y,0.)*.1,t=uTime*(1.1+k*.4)+iAt.x*.13+iAt.z*.11;vec2 gust=uWind.xy*uWind.z*(.55+.45*sin(uTime*.31+iAt.x*.013));
  #define SWAY(T) (gust*h*h*.34*(1.+.6*sin(T))+(vM==28?vec2(sin(T*2.7+p.x*2.+p.y),cos(T*2.3+p.z*2.))*.045*uWind.z:vec2(0.)))
  vec2 a=SWAY(t),b=SWAY(t-uDt*1.2);was.xz+=b;p.xz+=a;
  #endif
  vP=p+iAt.xyz;vFade=distance(iAt.xz,uEye.xz);place(vP,was+iAt.xyz);
}`;
const FS = /* glsl */ `
in vec3 vP,vN; in vec2 vU; in vec3 vC; in float vAo; flat in int vM; in float vFade; uniform sampler2D uLeaf; uniform vec4 uNear;
${SCANS}
void main(){
  #ifndef BAKE
  if(ign(gl_FragCoord.xy+fract(uTime*.7)*31.)<smoothstep(uNear.x*.86,uNear.x,vFade))discard;
  #endif
  vec3 n=normalize(vN);Surf s=surf();s.ao=vAo;
  if(vM==28){vec4 l=texture(uLeaf,vU*.01);
    #ifdef BAKE
    if(l.a<.35)discard;
    #else
    float px=max(fwidth(vU.x),fwidth(vU.y))*10.24;if(l.a*(1.+px*.12)<.42)discard;
    #endif
    s.color=l.rgb*vC*1.05;s.leaf=1.;s.rough=.58;vec3 v=normalize(uEye-vP);s.n=normalize(n+v*.15);}
  else if(vM<20){Leaf l=scan(vM,vU,dFdx(vU),dFdy(vU));s.color=l.c*vC;s.rough=.95;vec3 t=normalize(cross(vec3(0.,1.,0.),n)+1e-4);s.n=normalize(n+t*l.n.x+vec3(0.,l.n.y,0.));}
  else{s.color=vC*vec3(.35);s.n=n;}
  #ifdef BAKE
  o0=vec4(sqrt(s.color),1.);o1=vec4(oct(s.n),s.ao,s.leaf);
  #else
  float sh=shadowAt(vP,s.n*.4,ign(gl_FragCoord.xy)*6.28)*cloudShade(vP);vec4 col=lit(s,vP,sh);col.rgb=through(col.rgb,vP);give(col,s);
  #endif
}`;
const SHADE = /* glsl */ `
in vec2 vU; flat in int vM; uniform sampler2D uLeaf; void main(){if(vM==28&&texture(uLeaf,vU*.01).a<.4)discard;o0=vec4(1.);}`;

const IVS = /* glsl */ `
in vec2 position; in vec4 iAt,iIs; uniform vec4 uNear; uniform vec2 uBig[${KINDS.length}]; out vec2 vQ,vR; out vec3 vP; flat out float vMix,vK,vTurn; out float vFade; flat out vec4 vI;
void main(){
  int k=int(iIs.z+.5);vec2 b=uBig[k]*iIs.x;vec3 c=iAt.xyz+vec3(0.,b.y*.5,0.);
  #ifdef SUN
  vec3 to=uSun;
  #else
  vec3 to=normalize(uEye-c);
  #endif
  float d=distance(iAt.xz,uEye.xz);vFade=d;
  float up=clamp(to.y,0.,.95);vec2 f=normalize(to.xz+1e-5);vec3 X=vec3(f.y,0.,-f.x),Y=normalize(cross(to,X));if(up<.02)Y=vec3(0.,1.,0.);
  float R=max(b.x,b.y*.5)*1.06;vP=c+(X*position.x+Y*position.y)*R;
  float a=atan(f.y,f.x)+iAt.w;a=a/6.2831853*${TURNS}.;a=mod(a+${TURNS * 4}.,${TURNS}.);float i=floor(a);vMix=a-i;float row=step(.42,up);
  vec2 cell=vec2(1./${TURNS}.,1./${KINDS.length * 2}.),q=position*.5+.5;q=clamp(q,.004,.996);
  vQ=(vec2(i,float(k)*2.+row)+q)*cell;vR=(vec2(mod(i+1.,${TURNS}.),float(k)*2.+row)+q)*cell;vK=iIs.y;vTurn=iAt.w;vI=vec4(iAt.xyz,b.y);
  if(d<uNear.x*.84||d>uNear.y){vP=vec3(0.,-9e3,0.);}
  place(vP,vP);
}`;
const IFS = /* glsl */ `
in vec2 vQ,vR; in vec3 vP; flat in float vMix,vK,vTurn; in float vFade; flat in vec4 vI; uniform sampler2D uImp,uImpN; uniform vec4 uNear;
void main(){
  float j=ign(gl_FragCoord.xy+fract(uTime*.7)*31.);
  #ifndef SUN
  if(j>smoothstep(uNear.x*.86,uNear.x,vFade))discard;
  #endif
  vec2 q=h21(floor(gl_FragCoord.xy)+floor(fract(uTime)*60.))<smoothstep(.2,.8,vMix)?vR:vQ;
  vec4 c=texture(uImp,q);if(c.a<.4)discard;
  #ifdef SUN
  o0=vec4(1.);
  #else
  vec4 m=texture(uImpN,q);vec3 n=deoct(m.xy);float s=sin(vTurn),k=cos(vTurn);n=vec3(n.x*k+n.z*s,n.y,-n.x*s+n.z*k);
  Surf f=surf();f.color=c.rgb*c.rgb/max(c.a*c.a,.2)*mix(vec3(.82,.95,.8),vec3(1.2,1.08,.9),vK);f.n=n;f.ao=m.z;f.leaf=m.w;f.rough=.75;
  /* the picture is flat, the crown is not */vec3 p=vP;p+=vec3(n.x,0.,n.z)*vI.w*.18;
  float sh=shadowAt(p+uSun*1.2,n,j*6.28)*cloudShade(vP);vec4 col=lit(f,vP,sh);col.rgb=through(col.rgb,vP);give(col,f);
  #endif
}`;

export class Trees {
  private readonly near: { kind: PlantName; fine: InstancedBufferGeometry; at: InstancedBufferAttribute; is: InstancedBufferAttribute }[] =
    [];
  private readonly cells = new Map<string, { kind: number; p: Put }[]>();
  private readonly nearU = new Vector4(80, 2600, 0, 0);
  readonly count: number;
  private last = new Vector3(1e9, 0, 0);
  constructor(r: WebGLRenderer, stage: Stage, land: Land, town: Map<PlantName, Put[]>, detail: number, far: number, dense = 1) {
    this.nearU.set(detail * 0.55, far, 0, 0);
    const leaf = { value: paintLeaves() },
      nearU = { value: this.nearU },
      main = material(VS, FS, { uLeaf: leaf, uNear: nearU }),
      shade = material(VS, SHADE, { uLeaf: leaf, uNear: nearU }),
      bake = material(VS, FS, { uLeaf: leaf, uNear: nearU });
    bake.defines = { BAKE: 1 };
    for (const m of [main, shade, bake]) m.side = 2;
    const geo = KINDS.map(k => grow(k, true)),
      imp = this.pictures(r, geo, bake);
    KINDS.forEach((kind, i) => {
      const g = new InstancedBufferGeometry(),
        src = geo[i]!,
        max = 420,
        at = new InstancedBufferAttribute(new Float32Array(max * 4), 4),
        is = new InstancedBufferAttribute(new Float32Array(max * 4), 4);
      for (const n of ['aPos', 'aNor', 'aUv', 'aCol']) g.setAttribute(n, src.getAttribute(n));
      g.setIndex(src.index);
      g.setAttribute('iAt', at);
      g.setAttribute('iIs', is);
      g.boundingSphere = new Sphere(new Vector3(), 1e5);
      g.instanceCount = 0;
      const m = new Mesh(g, main);
      m.frustumCulled = false;
      stage.add(m, shade);
      this.near.push({ kind, fine: g, at, is });
    });
    // every tree of the town and of the hills, in squares
    const all: { kind: number; p: Put }[] = [];
    for (const [k, list] of town) for (const p of list) all.push({ kind: KINDS.indexOf(k), p });
    this.wild(land, all, dense);
    this.count = all.length;
    const S = 260,
      big = new Map<string, { kind: number; p: Put }[]>();
    for (const t of all) {
      const key = `${Math.floor(t.p.x / S)},${Math.floor(t.p.z / S)}`,
        small = `${Math.floor(t.p.x / 40)},${Math.floor(t.p.z / 40)}`;
      if (!big.has(key)) big.set(key, []);
      big.get(key)!.push(t);
      if (!this.cells.has(small)) this.cells.set(small, []);
      this.cells.get(small)!.push(t);
    }
    const quad = new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2),
      ix = new BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1),
      own = {
        uImp: { value: imp.textures[0] },
        uImpN: { value: imp.textures[1] },
        uNear: nearU,
        uBig: { value: KINDS.map(k => new Vector2(...SIZE[k])) },
      },
      im = material(IVS, IFS, own),
      is = material(IVS, IFS, own);
    is.defines = { SUN: 1 };
    im.side = is.side = 2;
    for (const list of big.values()) {
      const g = new InstancedBufferGeometry(),
        a = new Float32Array(list.length * 4),
        b = new Float32Array(list.length * 4),
        mid = new Vector3();
      list.forEach(({ kind, p }, i) => {
        a.set([p.x, p.y, p.z, p.turn], i * 4);
        b.set([p.size, p.seed, kind, 0], i * 4);
        mid.add(new Vector3(p.x, p.y + 5, p.z).divideScalar(list.length));
      });
      g.setAttribute('position', quad);
      g.setIndex(ix);
      g.setAttribute('iAt', new InstancedBufferAttribute(a, 4));
      g.setAttribute('iIs', new InstancedBufferAttribute(b, 4));
      g.instanceCount = list.length;
      g.boundingSphere = new Sphere(mid, Math.max(...list.map(({ p }) => mid.distanceTo(new Vector3(p.x, p.y + 5, p.z)))) + 14);
      stage.add(new Mesh(g, im), is, true);
    }
  }

  /** takes a picture of every kind from all sides */
  private pictures(r: WebGLRenderer, geo: BufferGeometry[], mat: RawShaderMaterial): WebGLRenderTarget {
    const t = new WebGLRenderTarget(TURNS * TILE, KINDS.length * 2 * TILE, {
        count: 2,
        type: UnsignedByteType,
        format: RGBAFormat,
        minFilter: LinearMipmapLinearFilter,
        magFilter: LinearFilter,
        generateMipmaps: false,
      }),
      scene = new Scene(),
      cam = new OrthographicCamera(-1, 1, 1, -1, 0.1, 100),
      vp = U.uVP.value.clone();
    r.setRenderTarget(t);
    r.setClearColor(new Color(0.26, 0.4, 0.12), 0);
    r.clear(true, true, false);
    KINDS.forEach((k, i) => {
      const g = new InstancedBufferGeometry();
      for (const n of ['aPos', 'aNor', 'aUv', 'aCol']) g.setAttribute(n, geo[i]!.getAttribute(n));
      g.setIndex(geo[i]!.index);
      g.setAttribute('iAt', new InstancedBufferAttribute(new Float32Array([0, 0, 0, 0]), 4));
      g.setAttribute('iIs', new InstancedBufferAttribute(new Float32Array([1, 0.5, 0, 0]), 4));
      g.instanceCount = 1;
      g.boundingSphere = new Sphere(new Vector3(), 50);
      const m = new Mesh(g, mat);
      m.frustumCulled = false;
      scene.add(m);
      const [w, h] = SIZE[k],
        R = Math.max(w, h / 2) * 1.06;
      cam.left = cam.bottom = -R;
      cam.right = cam.top = R;
      cam.updateProjectionMatrix();
      for (let row = 0; row < 2; row++)
        for (let a = 0; a < TURNS; a++) {
          const g2 = (a / TURNS) * Math.PI * 2,
            e = row ? 0.72 : 0.1;
          cam.position.set(Math.cos(g2) * Math.cos(e) * 40, h / 2 + Math.sin(e) * 40, Math.sin(g2) * Math.cos(e) * 40);
          cam.lookAt(0, h / 2, 0);
          cam.updateMatrixWorld();
          t.viewport.set(a * TILE, (i * 2 + row) * TILE, TILE, TILE);
          t.scissor.copy(t.viewport);
          t.scissorTest = true;
          r.setRenderTarget(t);
          r.render(scene, cam);
        }
      scene.remove(m);
    });
    t.viewport.set(0, 0, TURNS * TILE, KINDS.length * 2 * TILE);
    t.scissorTest = false;
    // smaller copies for far away
    for (const x of t.textures) x.generateMipmaps = true;
    r.setRenderTarget(t);
    r.render(new Scene(), cam);
    r.setRenderTarget(null);
    r.setClearColor(0, 0);
    U.uVP.value.copy(vp);
    return t;
  }

  /** woods on the hills and on the islands */
  private wild(land: Land, out: { kind: number; p: Put }[], dense: number): void {
    const r = rng(99),
      step = 12.5 / Math.sqrt(dense);
    for (let z = -2300; z < 2600; z += step)
      for (let x = -2750; x < 2850; x += step) {
        const px = x + r() * step * 0.95,
          pz = z + r() * step * 0.95,
          k = r(),
          s = r();
        if (px > TOWN.x0 - 12 && px < TOWN.x1 + 6 && pz > TOWN.z0 - 4 && pz < TOWN.z1 + 60) continue;
        if (px > AIRFIELD.x0 - 30 && px < AIRFIELD.x1 + 160 && pz > AIRFIELD.z0 - 30 && pz < AIRFIELD.z1 + 30) continue;
        if (pz > 380 && inland(px, pz) < -500 && land.at(px, pz) < 1) continue;
        const h = land.at(px, pz);
        if (h < 2.3) continue;
        const wood = noise(px / 210, pz / 210) + noise(px / 60, pz / 60) * 0.4;
        if (h > 5 && wood < -0.24 + (s - 0.5) * 0.4) continue;
        if (h > 250 + s * 170 || land.steep(px, pz) > 0.27) continue;
        if (pz < -560 && pz > -1260 && land.nearRoad(px, pz) < 9) continue;
        // the lookout and the house beside it stay free, and nothing tall hides the town below
        if (
          Math.hypot(px - LOOKOUT[0], pz - LOOKOUT[1]) < 25 ||
          (Math.abs(px - LOOKOUT[0] + 38) < 20 && Math.abs(pz - LOOKOUT[1] + 6) < 16)
        )
          continue;
        if (Math.abs(px - LOOKOUT[0]) < 75 && pz > LOOKOUT[1] && pz < LOOKOUT[1] + 95 && s > 0.3) continue;
        const beach = h < 5.5,
          kind = beach ? (k > 0.35 ? 'palm' : 'bush') : k > 0.62 ? 'rain' : k > 0.16 ? 'round' : k > 0.08 ? 'palm' : 'cypress';
        out.push({
          kind: KINDS.indexOf(kind),
          p: { x: px, y: h - 0.2, z: pz, turn: r() * 6.28, size: between(r, 0.75, 1.45) * (kind === 'rain' ? 0.95 : 1.15), seed: r() },
        });
      }
  }

  /** what one bumps into: the trunks */
  trunks(): { x: number; y: number; z: number; r: number }[] {
    const thick = [0.2, 0.46, 0.24, 0, 0.32];
    return [...this.cells.values()].flatMap(c =>
      c.filter(t => thick[t.kind]).map(({ kind, p }) => ({ x: p.x, y: p.y, z: p.z, r: thick[kind]! * p.size })),
    );
  }

  /** the trees close to the eye get their real shape */
  update(eye: Vector3): void {
    if (this.last.distanceToSquared(eye) < 4) return;
    this.last.copy(eye);
    const n = KINDS.map(() => 0),
      R = this.nearU.x + 3,
      c = Math.ceil(R / 40),
      X = Math.floor(eye.x / 40),
      Z = Math.floor(eye.z / 40);
    for (let j = -c; j <= c; j++)
      for (let i = -c; i <= c; i++)
        for (const { kind, p } of this.cells.get(`${X + i},${Z + j}`) ?? []) {
          if (Math.hypot(p.x - eye.x, p.z - eye.z) > R) continue;
          const t = this.near[kind]!,
            k = n[kind]!;
          if (k >= 420) continue;
          (t.at.array as Float32Array).set([p.x, p.y, p.z, p.turn], k * 4);
          (t.is.array as Float32Array).set([p.size, p.seed, kind, 0], k * 4);
          n[kind]!++;
        }
    this.near.forEach((t, i) => {
      t.fine.instanceCount = n[i]!;
      for (const a of [t.at, t.is]) {
        a.clearUpdateRanges();
        a.addUpdateRange(0, n[i]! * 4);
        a.needsUpdate = true;
      }
    });
  }
}
