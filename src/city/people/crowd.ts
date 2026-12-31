/* Draws all people with a few calls. Each has bones that are worked out here and sent to the graphics chip in one small
   picture; clothes, hair and colours are chosen per person. */
import {
  DataTexture,
  FloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  NearestFilter,
  RGBAFormat,
  Sphere,
  Uint16BufferAttribute,
  Vector3,
  Vector4,
} from 'three-now';
import { material } from '../engine/gl';
import { pick, rng } from '../engine/maths';
import type { Stage } from '../engine/stage';
import { hex, type Rgb } from '../town/geo';
import { Body } from './body';
import { type Move, type P3, pose, type Rig, ROOM } from './pose';

export const LOOKS = ['girl', 'boy', 'woman', 'man'] as const;
export type Look4 = (typeof LOOKS)[number];
export const HAIR = { short: 10, pony: 11, bob: 12, scarf: 13, cap: 14, curls: 15 } as const;
export type Hair = keyof typeof HAIR;
export const HAIR_OF: Record<Look4, readonly Hair[]> = {
  girl: ['pony', 'bob', 'scarf', 'curls'],
  boy: ['short', 'curls', 'cap'],
  woman: ['bob', 'pony', 'scarf', 'curls'],
  man: ['short', 'curls', 'cap'],
};
export interface Dress {
  look: Look4;
  hair: Hair;
  skin: Rgb;
  hairColor: Rgb;
  shirt: Rgb;
  trousers: Rgb;
  /** 0 plain, 1 stripes, 2 a band, 3 dots */
  print: number;
  bag: boolean;
}
export const SKINS: readonly Rgb[] = [0xf1c9a5, 0xe0ac7e, 0xc98d5e, 0xa66b42, 0x7d4b2c, 0x57331f].map(hex);
export const HAIRS: readonly Rgb[] = [0x14100e, 0x2b1b12, 0x4a2c17, 0x7a4a22, 0xb98a4a, 0x8a2f1d].map(hex);
export const CLOTHES: readonly Rgb[] = [
  0xf4f4f0, 0xd64545, 0xf0a63a, 0xf3d35a, 0x4f9d69, 0x3e7cb8, 0x23395d, 0x8b5fa8, 0xe58fb0, 0x2e2f33, 0x6fb7b7, 0xb5683c,
].map(hex);
export const PANTS: readonly Rgb[] = [0x24324a, 0x39527a, 0x2b2b2e, 0x6b5b45, 0x8a8577, 0x4a5a3c, 0xc9bfa8].map(hex);

export function anyone(seed: number, child = false): Dress {
  const r = rng(Math.floor(seed * 1e6) + 11),
    look = pick(r, child ? (['girl', 'boy'] as const) : (['woman', 'man'] as const)),
    hair = pick(r, HAIR_OF[look]);
  return {
    look,
    hair,
    skin: pick(r, SKINS),
    hairColor: hair === 'scarf' || hair === 'cap' ? pick(r, CLOTHES) : pick(r, HAIRS.slice(0, 4)),
    shirt: pick(r, CLOTHES),
    trousers: pick(r, PANTS),
    print: Math.floor(r() * 4),
    bag: child,
  };
}

const VS = /* glsl */ `
in vec3 aPos,aNor; in float aPart,aWeight,aA,aB; in vec4 iId,iSkin,iHair,iShirt,iPants;
uniform highp sampler2D uBones; uniform vec4 uHead,uHand; out vec3 vP,vN,vR; flat out int vM; out vec4 vSkin,vHair,vShirt,vPants; flat out float vSeed;
mat4x3 bone(int b,int row){vec4 x=texelFetch(uBones,ivec2(b*3,row),0),y=texelFetch(uBones,ivec2(b*3+1,row),0),z=texelFetch(uBones,ivec2(b*3+2,row),0);return mat4x3(vec3(x.x,y.x,z.x),vec3(x.y,y.y,z.y),vec3(x.z,y.z,z.z),vec3(x.w,y.w,z.w));}
/* fingers close: past the knuckles the hand is rolled up like a sheet, the thumb only half */
void fingers(inout vec3 p,inout vec3 n,float side,float grip){
  float L=uHand.w;vec3 F=normalize(vec3(.19*side,-.98,.05)),P=normalize(vec3(-.98*side,-.19,0.)),q=p-vec3(uHand.x*side,uHand.yz);
  float s=dot(q,F)-.42*L;if(s<=0.||grip<.01)return;
  float h=dot(q,P);vec3 z=q-F*(s+.42*L)-P*h;h+=.061*L;
  float k=grip*2.7/(.58*L)*(1.-.5*smoothstep(.29,.38,z.z/L)),t=k*s,c=cos(t),d=sin(t);
  p=vec3(uHand.x*side,uHand.yz)+F*(.42*L+d/k-h*d)+P*(-.061*L+(1.-c)/k+h*c)+z;
  float a=dot(n,F),b=dot(n,P);n+=F*(a*c-b*d-a)+P*(a*d+b*c-b);
}
void main(){
  int id=int(iId.x+.5),a=int(aA+.5),b=int(aB+.5);vM=int(aPart+.5);vec3 p=aPos*.0001,nor=aNor;vR=p;
  if(a==6||b==6)fingers(p,nor,1.,texelFetch(uBones,ivec2(48,id*2),0).w);else if(a==9||b==9)fingers(p,nor,-1.,texelFetch(uBones,ivec2(49,id*2),0).x);
  mat4x3 m=bone(a,id*2)*aWeight+bone(b,id*2)*(1.-aWeight),o=bone(a,id*2+1)*aWeight+bone(b,id*2+1)*(1.-aWeight);
  /* hair, a scarf and the bag swing after the body */
  vec3 pw=p;if(vM==11||vM==12||vM==13||vM==15||vM==6){vec3 e=texelFetch(uBones,ivec2(48,id*2),0).xyz,f=texelFetch(uBones,ivec2(48,id*2+1),0).xyz;
    if(vM==6){p.y+=e.z;pw.y+=f.z;}else{float k=smoothstep(uHead.y+uHead.w*.7,uHead.y-uHead.w*1.7,p.y)*(vM==11?1.:vM==12?.42:.24)*uHead.w*2.2*smoothstep(.5,-.4,p.z/uHead.w);p.xz+=e.xy*k;p.y+=abs(e.y)*k*.35;pw.xz+=f.xy*k;pw.y+=abs(f.y)*k*.35;}}
  vP=m*vec4(p,1.);vec3 was=o*vec4(pw,1.);vN=mat3(m)*nor;vSkin=iSkin;vHair=iHair;vShirt=iShirt;vPants=iPants;vSeed=iId.y;
  if((vM>=10&&vM!=int(iId.z+.5))||(vM==6&&iId.w<.5))vP=was=vec3(0.,-9e3,0.);
  place(vP,was);
}`;
const FS = /* glsl */ `
in vec3 vP,vN,vR; flat in int vM; in vec4 vSkin,vHair,vShirt,vPants; flat in float vSeed; uniform vec4 uHead;
void main(){
  vec3 N=normalize(vN);Surf s=surf();s.n=N;s.rough=.85;float far=distance(vP,uEye);vec3 q=(vR-uHead.xyz)/uHead.w;float ax=abs(q.x),skin=0.;
  if(vM==0){vec3 c=vSkin.rgb;skin=1.;s.rough=.52;
    if(q.y>-1.3&&q.z>-.2){
      /* a friendly face: red cheeks, lips, eyebrows */
      float ch=exp(-(pow((ax-.42)/.2,2.)+pow((q.y+.27)/.15,2.)))*smoothstep(.3,.6,q.z);c=mix(c,c*vec3(1.12,.72,.66),ch*.38);
      float my=q.y+.517-q.x*q.x*1.15,lip=smoothstep(.235,.19,ax)*smoothstep(.062,.03,abs(my+.004))*smoothstep(.6,.68,q.z);c=mix(c,c*vec3(.95,.55,.52),lip*.75);c*=1.-.6*lip*smoothstep(.016,.004,abs(my));
      float bx=(ax-.33)/.2,by=q.y-.262+bx*bx*.045+bx*.012;float br=smoothstep(1.05,.8,abs(bx))*smoothstep(.034,.018,abs(by)*(1.+.35*bx))*step(.4,q.z);c=mix(c,vHair.a>.5?vec3(.03,.02,.015):vHair.rgb*.55,br*.86);
      c*=mix(1.,.8,smoothstep(.27,.17,length(vec2(ax-.315,(q.y-.01)*1.2)))*.45);s.rough=mix(.5,.4,smoothstep(.12,.0,ax));
    }
    s.color=c;
  }else if(vM==5){/* eyes */
    vec3 e=vec3(ax-.315,q.y-.01,q.z-.645)/.158;e.x*=1.;float r=length(vec2(e.x+(q.x>0.?-.05:-.05),e.y));float lid=.44-1.5*step(.965,fract(uTime*.23+vSeed*7.3));
    vec3 iris=mix(vec3(.10,.05,.025),vec3(.24,.13,.06),smoothstep(.1,.5,r));vec3 c=mix(iris,vec3(.86,.85,.83),smoothstep(.55,.61,r));c=mix(vec3(.004),c,smoothstep(.25,.3,r));
    c*=mix(.55,1.,smoothstep(lid,lid-.35,e.y));s.rough=.12;s.coat=.35;
    if(e.y>lid||e.y<-.62){c=vSkin.rgb*.93;s.coat=0.;s.rough=.5;skin=1.;}
    c=mix(c,vec3(.012,.008,.006),smoothstep(.09,.03,abs(e.y-lid))*.9);s.color=c;
  }else if(vM==1){vec3 c=vShirt.rgb;float k=vShirt.a;
    if(k>.5&&k<1.5)c=mix(c,c*.35+.35,step(.5,fract(vR.y*16.)));else if(k>1.5&&k<2.5)c=mix(c,vec3(.93),smoothstep(.05,.045,abs(vR.y-uHead.y+uHead.w*3.4)));else if(k>2.5){vec2 g=fract(vec2(atan(vR.x,vR.z)*5.,vR.y*22.))-.5;c=mix(c,vec3(.95),step(length(g),.22));}
    c*=.92+.12*texture(uNoise,vR.xy*9.).g;s.color=c;s.rough=.92;s.leaf=.06;
  }else if(vM==2){s.color=vPants.rgb*(.8+.35*texture(uNoise,vR.xy*14.).g);s.rough=.95;}
  else if(vM==3){s.color=mix(vec3(.86),vShirt.rgb,step(.5,fract(vSeed*13.1)));s.rough=.6;}
  else if(vM==4){s.color=vec3(.8);s.rough=.8;}
  else if(vM==6){s.color=mix(vec3(.02,.09,.2),vec3(.55,.05,.04),step(.5,fract(vSeed*5.7)));s.rough=.75;}
  else{s.color=vHair.rgb;s.rough=.9;if(vM!=13&&vM!=14){/* hair shines in a ring */vec3 h=normalize(normalize(uEye-vP)+uSun);float st=texture(uNoise,vec2(atan(q.x,q.z+.2)*2.3,q.y*.12)).g;s.color*=.6+.8*st;s.rough=.5+.25*st;s.metal=.12;}
    else s.color*=.9+.15*texture(uNoise,vR.xy*8.).g;}
  s.ao=mix(.7,1.,smoothstep(-.35,.25,N.y+.3));
  float sh=shadowAt(vP,N,ign(gl_FragCoord.xy)*6.28)*cloudShade(vP);
  /* light goes a little way into skin and comes out red */
  if(skin>.5){float nl=dot(N,uSun);s.glow+=s.color*vec3(1.,.32,.18)*uSunE*sh*(smoothstep(-.45,.25,nl)-max(nl,0.))*.075;}
  vec4 col=lit(s,vP,sh);col.rgb=through(col.rgb,vP);give(col,s);
}`;

interface Info {
  name: Look4;
  high: number;
  joints: P3[];
  head: P3;
  r: number;
  levels: { at: number; corners: number; faces: number }[];
}
export interface Someone {
  dress: Dress;
  move: Move;
  shown: boolean;
  /** place in the picture of bones */
  id: number;
  body: Body;
}
const MAX = 80;

export class Crowd {
  readonly rigs = {} as Record<Look4, Rig>;
  private readonly bones = new Float32Array(ROOM * MAX * 2);
  private readonly tex: DataTexture;
  private readonly kinds: { look: Look4; level: number; g: InstancedBufferGeometry; a: InstancedBufferAttribute[]; n: number }[] = [];
  private readonly all: Someone[] = [];
  private readonly free = Array.from({ length: MAX }, (_, i) => MAX - 1 - i);
  private constructor(stage: Stage, data: ArrayBuffer) {
    const top = new DataView(data).getUint32(0, true),
      info = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, top))) as Info[],
      base = 4 + top;
    this.tex = new DataTexture(this.bones, ROOM / 4, MAX * 2, RGBAFormat, FloatType);
    this.tex.minFilter = this.tex.magFilter = NearestFilter;
    this.tex.needsUpdate = true;
    for (const i of info) {
      this.rigs[i.name] = { joints: i.joints, high: i.high };
      const own = {
          uBones: { value: this.tex },
          uHead: { value: new Vector4(...i.head, i.r) },
          uHand: { value: new Vector4(...i.joints[6]!, i.high * 0.0955) },
        },
        main = material(VS, FS, own),
        shade = material(VS, 'void main(){o0=vec4(1.);}', own);
      main.side = shade.side = 2;
      i.levels.forEach((l, level) => {
        const g = new InstancedBufferGeometry(),
          bytes = data.slice(base + l.at, base + l.at + l.corners * 16),
          i16 = new InterleavedBuffer(new Int16Array(bytes), 8),
          u8 = new InterleavedBuffer(new Uint8Array(bytes), 16),
          i8 = new InterleavedBuffer(new Int8Array(bytes), 16);
        g.setAttribute('aPos', new InterleavedBufferAttribute(i16, 3, 0));
        g.setAttribute('aPart', new InterleavedBufferAttribute(u8, 1, 6));
        g.setAttribute('aWeight', new InterleavedBufferAttribute(u8, 1, 7, true));
        g.setAttribute('aNor', new InterleavedBufferAttribute(i8, 3, 8, true));
        g.setAttribute('aA', new InterleavedBufferAttribute(u8, 1, 11));
        g.setAttribute('aB', new InterleavedBufferAttribute(u8, 1, 12));
        g.setIndex(
          new Uint16BufferAttribute(
            new Uint16Array(data.slice(base + l.at + l.corners * 16, base + l.at + l.corners * 16 + l.faces * 6)),
            1,
          ),
        );
        const a = ['iId', 'iSkin', 'iHair', 'iShirt', 'iPants'].map(n => {
          const b = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
          g.setAttribute(n, b);
          return b;
        });
        g.instanceCount = 0;
        g.boundingSphere = new Sphere(new Vector3(), 1e5);
        const m = new Mesh(g, main);
        m.frustumCulled = false;
        stage.add(m, shade);
        this.kinds.push({ look: i.name, level, g, a, n: 0 });
      });
    }
  }
  static async load(stage: Stage): Promise<Crowd> {
    const res = await fetch(new URL('../city/people.bin', document.baseURI));
    if (!res.ok) throw new Error('people: ' + res.status);
    return new Crowd(stage, await res.arrayBuffer());
  }
  add(dress: Dress, move: Move): Someone {
    const s: Someone = { dress, move, shown: true, id: this.free.pop() ?? -1, body: new Body() };
    this.all.push(s);
    return s;
  }
  remove(s: Someone): void {
    const i = this.all.indexOf(s);
    if (i < 0) return;
    this.all.splice(i, 1);
    if (s.id >= 0) this.free.push(s.id);
  }
  /** where all joints of a person are now, with the top of the head at the end */
  joints(s: Someone): P3[] {
    const J = this.rigs[s.dress.look].joints,
      o = s.id * 2 * ROOM,
      at = (b: number, p: P3): P3 =>
        [0, 1, 2].map(
          r =>
            this.bones[o + b * 12 + r * 4]! * p[0] +
            this.bones[o + b * 12 + r * 4 + 1]! * p[1] +
            this.bones[o + b * 12 + r * 4 + 2]! * p[2] +
            this.bones[o + b * 12 + r * 4 + 3]!,
        ) as P3;
    return [...J.map((p, i) => at(i, p)), at(3, [J[3]![0], this.high(s) * 0.985, J[3]![2]])];
  }
  high(s: Someone): number {
    return this.rigs[s.dress.look].high;
  }
  update(dt: number, eye: Vector3, floor: (x: number, z: number, y: number) => number, near = 26): void {
    for (const k of this.kinds) k.n = 0;
    const row = ROOM;
    for (const s of this.all) {
      if (!s.shown || s.id < 0) continue;
      const m = s.move,
        d = Math.hypot(m.x - eye.x, m.z - eye.z);
      if (d > 170) continue;
      const a = s.id * 2 * row;
      this.bones.copyWithin(a + row, a, a + row);
      pose(this.rigs[s.dress.look], m, this.bones, a, floor, s.body, dt, d < near);
      const k = this.kinds.find(q => q.look === s.dress.look && q.level === (d < near ? 0 : 1))!,
        o = k.n++ * 4,
        put = (i: number, v: readonly number[]) => (k.a[i]!.array as Float32Array).set(v, o),
        D = s.dress;
      put(0, [s.id, m.seed, HAIR[D.hair], D.bag ? 1 : 0]);
      put(1, [...D.skin, 1]);
      put(2, [...D.hairColor, D.hair === 'scarf' || D.hair === 'cap' ? 1 : 0]);
      put(3, [...D.shirt, D.print]);
      put(4, [...D.trousers, 1]);
    }
    for (const k of this.kinds) {
      k.g.instanceCount = k.n;
      if (k.n)
        for (const a of k.a) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, k.n * 4);
          a.needsUpdate = true;
        }
    }
    this.tex.needsUpdate = true;
  }
}
