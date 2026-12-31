/* Real things: a sofa, a stove, a park bench ... Their shapes and pictures come from free 3D models (see SCANS.md) and
   lie in one small file, so that a whole furnished home is one single drawing. */
import {
  BufferAttribute,
  BufferGeometry,
  type DataArrayTexture,
  DoubleSide,
  Int16BufferAttribute,
  Int8BufferAttribute,
  Sphere,
  Uint16BufferAttribute,
  Uint8BufferAttribute,
  Vector3,
  type WebGLRenderer,
} from 'three-now';
import { material, type Uniform } from '../engine/gl';
import { get } from '../engine/load';
import { loadStack } from '../engine/textures';
import type { Rgb } from '../town/geo';
import type { Look } from '../town/look';
import type { ThingName } from './names';

interface Info {
  at: number;
  corners: number;
  /** where the faces begin and how many numbers they have: near, far */
  faces: readonly [readonly [number, number], readonly [number, number]];
  scale: number;
  lo: readonly [number, number, number];
  hi: readonly [number, number, number];
}
export interface Put3 {
  t: ThingName;
  x: number;
  y: number;
  z: number;
  turn?: number;
  size?: number | readonly [number, number, number];
  tint?: Rgb;
}
/** half a millimetre: things may lie up to 16 metres from the middle of their group */
const UNIT = 0.0005,
  BYTES = 16;

const VS = /* glsl */ `
in vec4 aPos,aNor,aCol; in vec2 aUv;
#ifdef MANY
in vec4 iAt,iIs,iCol;
#endif
#ifdef LOOSE
in vec4 iM0,iM1,iM2,iP0,iP1,iP2,iCol,iMore;
#endif
out vec3 vP,vN; out vec2 vU; out vec4 vC; out float vM; flat out float vL;
void main(){
  vec3 p=aPos.xyz*${UNIT},n=aNor.xyz,was;vC=vec4(aCol.rgb*aCol.rgb*1.5625,aCol.a);vU=aUv;vL=aPos.w;vM=aNor.w;
  #ifdef MANY
  float s=sin(iAt.w),c=cos(iAt.w);p*=iIs.xyz;p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c)+iAt.xyz;n=normalize(n/iIs.xyz);n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);vC.rgb*=iCol.rgb;
  #endif
  #ifdef LOOSE
  /* an animal that walks: the legs swing, front and back against each other */
  if(iMore.z>0.){float k=smoothstep(iMore.z,iMore.z*.2,p.y),f=iMore.x+(p.z>0.?0.:3.1416)+(p.x>0.?3.1416:0.);p.z+=sin(f)*iMore.y*k;p.y+=max(cos(f),0.)*iMore.y*.5*k;}
  vec4 q=vec4(p,1.);vP=vec3(dot(iM0,q),dot(iM1,q),dot(iM2,q));was=vec3(dot(iP0,q),dot(iP1,q),dot(iP2,q));vN=vec3(dot(iM0.xyz,n),dot(iM1.xyz,n),dot(iM2.xyz,n));vC.rgb*=iCol.rgb;
  #else
  vP=(modelMatrix*vec4(p,1.)).xyz;vN=mat3(modelMatrix)*n;was=vP;
  #endif
  place(vP,was);
}`;
const FS = /* glsl */ `
in vec3 vP,vN; in vec2 vU; in vec4 vC; in float vM; flat in float vL; uniform sampler2DArray uGoods;
void main(){
  #ifdef CLIP
  if(vP.y<uClip-.05)discard;
  #endif
  vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;float far=distance(vP,uEye);
  vec4 t=textureGrad(uGoods,vec3(vU,vL),dFdx(vU)*uFine,dFdy(vU)*uFine);Surf s=surf();
  s.color=t.rgb*(t.rgb*(t.rgb*.305306+.682171)+.012523)*vC.rgb;s.rough=t.a;s.metal=vM;s.leaf=vC.a;s.n=N;s.coat=(1.-vM)*smoothstep(.45,.2,t.a)*.5;
  /* light and dark in the picture are also high and low */
  float k=smoothstep(9.,3.,far);
  if(k>.01){vec3 a=dFdx(vP),b=dFdy(vP),A=cross(b,N),B=cross(N,a);float h=lum(t.rgb)*.0035,d=dot(a,A);vec3 g=sign(d)*(dFdx(h)*A+dFdy(h)*B);vec3 m=abs(d)*N-g*k;float l=dot(m,m);if(l>1e-24)s.n=m*inversesqrt(l);}
  float shade=shadowAt(vP,N,ign(gl_FragCoord.xy)*6.28)*cloudShade(vP);
  vec4 col=lit(s,vP,shade);col.rgb=through(col.rgb,vP);give(col,s);
}`;

export interface ThingLooks {
  /** a group that never moves */
  still: Look;
  /** many copies of one thing (for a Herd) */
  many: Look;
  /** things that a child carries or moves (for Many) */
  loose: Look;
}

export class Things {
  private constructor(
    private readonly data: ArrayBuffer,
    readonly info: Readonly<Record<ThingName, Info>>,
    private readonly from: number,
    readonly looks: ThingLooks,
    readonly pictures: Uniform<DataArrayTexture>,
  ) {}

  /** the shapes alone, for the tests */
  static bare(data: ArrayBuffer): Things {
    const { info, from } = Things.read(data);
    return new Things(data, info, from, null as never, null as never);
  }
  /** reads the list of things without any picture */
  static read(data: ArrayBuffer): { info: Record<ThingName, Info>; from: number; layers: number } {
    const n = new DataView(data).getUint32(0, true),
      top = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, n))) as { layers: number; things: Record<ThingName, Info> };
    return { info: top.things, from: 4 + n, layers: top.layers };
  }
  static looks(pictures: Uniform<DataArrayTexture>): ThingLooks {
    const own: Record<string, Uniform> = { uGoods: pictures },
      make = (is?: string): Look => {
        const main = material(VS, FS, own),
          shade = material(VS, 'void main(){o0=vec4(1.);}', own);
        main.side = shade.side = DoubleSide;
        main.defines = shade.defines = is ? { [is]: 1 } : {};
        return { main, shade };
      };
    return { still: make(), many: make('MANY'), loose: make('LOOSE') };
  }
  static async load(r: WebGLRenderer, size: 512 | 1024): Promise<Things> {
    const here = new URL('../city/things/', document.baseURI).href,
      data = await (await get(here + 'shapes.bin')).arrayBuffer(),
      { info, from, layers } = Things.read(data),
      // small squares lie side by side: beyond the fourth step they would run into each other
      stack = await loadStack(
        r,
        Array.from({ length: layers }, (_, i) => `${here}${i}.webp`),
        size,
        false,
        undefined,
        size === 1024 ? 4 : 3,
      );
    const pictures = { value: stack };
    return new Things(data, info, from, Things.looks(pictures), pictures);
  }

  /** how much room a thing takes on the floor, turned by quarters */
  room(p: Put3): { x0: number; x1: number; z0: number; z1: number; y0: number; y1: number } {
    const { lo, hi } = this.info[p.t],
      s = typeof p.size === 'object' ? p.size : ([p.size ?? 1, p.size ?? 1, p.size ?? 1] as const),
      c = Math.cos(p.turn ?? 0),
      n = Math.sin(p.turn ?? 0),
      xs: number[] = [],
      zs: number[] = [];
    for (const x of [lo[0] * s[0], hi[0] * s[0]])
      for (const z of [lo[2] * s[2], hi[2] * s[2]]) {
        xs.push(p.x + x * c + z * n);
        zs.push(p.z - x * n + z * c);
      }
    return {
      x0: Math.min(...xs),
      x1: Math.max(...xs),
      z0: Math.min(...zs),
      z1: Math.max(...zs),
      y0: p.y,
      y1: p.y + hi[1] * s[1],
    };
  }

  /** puts things together into one shape */
  geometry(list: readonly Put3[], far = false): BufferGeometry {
    let corners = 0,
      numbers = 0;
    for (const p of list) {
      const i = this.info[p.t];
      corners += i.corners;
      numbers += i.faces[far ? 1 : 0][1];
    }
    const P = new Int16Array(corners * 4),
      N = new Int8Array(corners * 4),
      T = new Uint16Array(corners * 2),
      C = new Uint8Array(corners * 4),
      F = new Uint32Array(numbers);
    let v = 0,
      f = 0,
      wide = 0;
    for (const p of list) {
      const i = this.info[p.t],
        s = typeof p.size === 'object' ? p.size : ([p.size ?? 1, p.size ?? 1, p.size ?? 1] as const),
        c = Math.cos(p.turn ?? 0),
        n = Math.sin(p.turn ?? 0),
        at = this.from + i.at,
        d = new DataView(this.data, at, i.corners * BYTES),
        faces = new Uint16Array(this.data, this.from + i.faces[far ? 1 : 0][0], i.faces[far ? 1 : 0][1]),
        // only the corners that this level uses
        used = new Int32Array(i.corners).fill(-1),
        // square roots keep dark colours fine; 1.25 leaves room for lighter ones
        tint = (p.tint ?? [1, 1, 1]).map(q => Math.round(Math.sqrt(Math.min(1.5625, Math.max(0, q)) / 1.5625) * 255)),
        k = i.scale / UNIT;
      for (const q of faces) {
        if (used[q]! < 0) {
          used[q] = v;
          const o = q * BYTES,
            x = d.getInt16(o, true) * k * s[0],
            y = d.getInt16(o + 2, true) * k * s[1],
            z = d.getInt16(o + 4, true) * k * s[2],
            nx = d.getInt8(o + 8) / s[0],
            ny = d.getInt8(o + 9) / s[1],
            nz = d.getInt8(o + 10) / s[2],
            l = 127 / (Math.hypot(nx, ny, nz) || 1);
          P[v * 4] = Math.round(x * c + z * n + p.x / UNIT);
          P[v * 4 + 1] = Math.round(y + p.y / UNIT);
          P[v * 4 + 2] = Math.round(-x * n + z * c + p.z / UNIT);
          P[v * 4 + 3] = d.getUint8(o + 6);
          N[v * 4] = Math.round((nx * c + nz * n) * l);
          N[v * 4 + 1] = Math.round(ny * l);
          N[v * 4 + 2] = Math.round((-nx * n + nz * c) * l);
          N[v * 4 + 3] = Math.round((d.getUint8(o + 7) / 200) * 127);
          T[v * 2] = d.getUint16(o + 12, true);
          T[v * 2 + 1] = d.getUint16(o + 14, true);
          C[v * 4] = tint[0]!;
          C[v * 4 + 1] = tint[1]!;
          C[v * 4 + 2] = tint[2]!;
          C[v * 4 + 3] = d.getUint8(o + 11) ? 120 : 0;
          wide = Math.max(wide, Math.abs(P[v * 4]!), Math.abs(P[v * 4 + 1]!), Math.abs(P[v * 4 + 2]!));
          v++;
        }
        F[f++] = used[q]!;
      }
    }
    const g = new BufferGeometry();
    g.setAttribute('aPos', new Int16BufferAttribute(P.slice(0, v * 4), 4));
    g.setAttribute('aNor', new Int8BufferAttribute(N.slice(0, v * 4), 4, true));
    g.setAttribute('aUv', new Uint16BufferAttribute(T.slice(0, v * 2), 2, true));
    g.setAttribute('aCol', new Uint8BufferAttribute(C.slice(0, v * 4), 4, true));
    g.setIndex(new BufferAttribute(v > 65535 ? F : new Uint16Array(F), 1));
    g.boundingSphere = new Sphere(new Vector3(), wide * UNIT * 1.8);
    return g;
  }
}
