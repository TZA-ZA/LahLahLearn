/* Draws all people with a few calls. Each has bones that are worked out here and sent to the graphics chip in one small
   picture; clothes, hair and colours are chosen per person. */
import {
  type DataArrayTexture,
  DataTexture,
  FloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Mesh,
  NearestFilter,
  type RawShaderMaterial,
  RGBAFormat,
  Sphere,
  Uint16BufferAttribute,
  Vector3,
  Vector4,
  type WebGLRenderer,
} from 'three-now';
import { material } from '../engine/gl';
import type { View } from '../engine/herd';
import { get } from '../engine/load';
import { clamp, pick, rng } from '../engine/maths';
import { REACH, SHADOW_LAYER } from '../engine/shadows';
import { drawAt, type Stage } from '../engine/stage';
import { loadStack } from '../engine/textures';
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
in vec3 aPos,aNor,aBlink,aSmile,aOpen; in vec2 aUv; in float aPart,aWeight,aA,aB; in vec4 iId,iSkin,iHair,iShirt,iPants;
uniform highp sampler2D uBones; uniform vec4 uHead,uHand; out vec3 vP,vN,vR; out vec2 vU; flat out int vM; flat out vec4 vSkin,vHair,vShirt,vPants; flat out float vSeed,vWear;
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
  int id=int(iId.x+.5),a=int(aA+.5),b=int(aB+.5);vM=int(aPart+.5);vec3 p=aPos*.0001,nor=aNor;vR=p;vU=aUv;
  /* eyes shut now and then, lips smile and talk */
  float t=fract(uTime*.23+iId.y*7.3)*4.35,shut=smoothstep(0.,.06,t)*smoothstep(.2,.1,t);
  p+=(aBlink*shut+aSmile*iSkin.w+aOpen*iPants.w)*.00025;
  if(a==6||b==6)fingers(p,nor,1.,texelFetch(uBones,ivec2(48,id*2),0).w);else if(a==9||b==9)fingers(p,nor,-1.,texelFetch(uBones,ivec2(49,id*2),0).x);
  mat4x3 m=bone(a,id*2)*aWeight+bone(b,id*2)*(1.-aWeight),o=bone(a,id*2+1)*aWeight+bone(b,id*2+1)*(1.-aWeight);
  /* hair, a scarf and the bag swing after the body */
  vec3 pw=p;if(vM==11||vM==12||vM==13||vM==15||vM==6){vec3 e=texelFetch(uBones,ivec2(48,id*2),0).xyz,f=texelFetch(uBones,ivec2(48,id*2+1),0).xyz;
    if(vM==6){p.y+=e.z;pw.y+=f.z;}else{float k=smoothstep(uHead.y+uHead.w*.7,uHead.y-uHead.w*1.7,p.y)*(vM==11?1.:vM==12?.42:.24)*uHead.w*2.2*smoothstep(.5,-.4,(p.z-uHead.z)/uHead.w);p.xz+=e.xy*k;p.y+=abs(e.y)*k*.35;pw.xz+=f.xy*k;pw.y+=abs(f.y)*k*.35;}}
  vP=m*vec4(p,1.);vec3 was=o*vec4(pw,1.);vN=mat3(m)*nor;vSkin=iSkin;vHair=iHair;vShirt=iShirt;vPants=iPants;vSeed=iId.y;vWear=iId.z;
  if((vM>=10&&vM!=int(iId.z+.5))||(vM==6&&iId.w<.5))vP=was=vec3(0.,-9e3,0.);
  place(vP,was);
}`;
const FS = /* glsl */ `
in vec3 vP,vN,vR; in vec2 vU; flat in int vM; flat in vec4 vSkin,vHair,vShirt,vPants; flat in float vSeed,vWear; uniform vec4 uHead; uniform sampler2DArray uFit; uniform float uWho;
/* the pictures say how much lighter or darker than the mean a dot is, so every colour can lie under them */
vec3 more(vec3 t){return t*t*2.;}
float weave(vec2 p,float s){return texture(uNoise,p*s).a;}
/* bumps from a picture, on any surface */
vec3 bump(vec3 N,vec3 t){vec3 a=dFdx(vP),b=dFdy(vP);vec2 u=dFdx(vU),v=dFdy(vU);vec3 A=cross(b,N),B=cross(N,a),T=A*u.x+B*v.x,Q=A*u.y+B*v.y;float k=inversesqrt(max(max(dot(T,T),dot(Q,Q)),1e-20));return normalize(N+(T*k*(t.x*2.-1.)+Q*k*(t.y*2.-1.)));}
void main(){
  vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;Surf s=surf();s.n=N;s.rough=.85;float far=distance(vP,uEye),skin=0.;vec3 q=(vR-uHead.xyz)/uHead.w;
  bool scarf=vWear>12.5&&vWear<13.5;int m=vM;
  /* with a scarf, arms and legs are covered too */
  if(scarf&&(m==7||m==8))m=m==7?20:21;
  if(m==0||m==7||m==8){
    vec3 t=more(texture(uFit,vec3(vU,uWho)).rgb);s.color=vSkin.rgb*mix(vec3(lum(t)),t,.6);skin=1.;s.rough=.5;
    /* pores close by, and a little shine on nose and forehead */
    float k=smoothstep(4.,1.,far);if(k>.01){vec2 e=texture(uNoise,vR.xy*31.+vR.z*17.).ga-.5;s.n=normalize(N+vec3(e.x,e.y,-e.x)*.05*k);}
    if(m==0){float ax=abs(q.x);s.color=mix(s.color,s.color*vec3(1.1,.8,.76),exp(-(pow((ax-.5)/.22,2.)+pow((q.y+.32)/.18,2.)))*smoothstep(.2,.6,q.z)*.4);s.rough=mix(.52,.4,exp(-ax*ax*9.)*smoothstep(.4,.9,q.z));}
  }else if(m==5){vec3 t=texture(uFit,vec3(vU,2.)).rgb;s.color=t*t*1.08;s.rough=.08;s.coat=.5;s.glow=s.color*around(N)*.12;}
  else if(m==4){vec4 t=texture(uFit,vec3(vU,2.));bool lash=vU.x>.75&&vU.y<.25;if((lash&&far>3.5)||t.a<(lash?.5:.2+.5*ign(gl_FragCoord.xy+fract(uTime)*19.)))discard;s.color=lash?vec3(.008):mix(vHair.a>.5?vec3(.022,.015,.011):vHair.rgb*.55,vec3(.02,.014,.01),.35);s.rough=.8;}
  else if(m==1||m==2||m==20||m==21){
    bool top=m==1||m==20;vec3 c=top?vShirt.rgb:vPants.rgb,t=m<3?texture(uFit,vec3(vU,2.)).rgb:vec3(.7071);float l=t.g*t.g*2.,k=vShirt.a;
    if(m==1){if(k>.5&&k<1.5)c=mix(c,c*.3+.4,step(.5,fract(vR.y*17.)));else if(k>1.5&&k<2.5)c=mix(c,vec3(.9),smoothstep(.045,.04,abs(vR.y-uHead.y+uHead.w*3.6)));else if(k>2.5){vec2 g=fract(vec2(atan(vR.x,vR.z)*5.,vR.y*23.))-.5;c=mix(c,vec3(.92),step(length(g),.2));}}
    s.color=c*l;
    if(m<3){vec3 b=texture(uFit,vec3(vU,3.)).rgb;s.n=bump(N,b);s.ao=mix(.55,1.,b.b);}
    /* threads close by */
    vec2 u=m<3?vU*3400.:vec2(atan(vR.x,vR.z)*320.,vR.y*2600.);float w=1.-smoothstep(.5,1.8,max(fwidth(u.x),fwidth(u.y)));if(w>.01)s.color*=1.+w*.12*(sin(u.x)*sin(u.y));
    s.color*=.93+.14*texture(uNoise,vR.xy*7.+vR.z*5.).g;s.rough=top?.93:.88;s.leaf=top?.05:0.;
  }else if(m==3){vec3 t=more(texture(uFit,vec3(vU,2.)).rgb);bool kid=vU.x<.25;float l=lum(t);vec3 c=kid?mix(vec3(.62),vShirt.rgb*.7+.06,step(.5,fract(vSeed*13.1))):mix(vec3(.09,.045,.022),vec3(.03),step(.5,fract(vSeed*13.1)));s.color=c*mix(.35,1.25,sat(l*.7));s.n=bump(N,texture(uFit,vec3(vU,3.)).rgb);s.rough=.55;}
  else if(m==6){vec3 c=mix(vec3(.025,.09,.19),vec3(.42,.045,.035),step(.5,fract(vSeed*5.7)));s.color=c*(.86+.28*weave(vR.xy+vR.z,31.));s.rough=.8;float w=1.-smoothstep(.5,1.8,fwidth(vR.y*2600.));s.color*=1.+w*.16*sin(vR.x*2600.)*sin(vR.y*2600.);}
  else if(m==13||(m==14&&dot(vU,vU)<1e-6)){s.color=vHair.rgb*(.9+.18*texture(uNoise,vR.xy*8.+vR.z*3.).g);s.rough=.9;s.leaf=.08;float w=1.-smoothstep(.5,1.8,fwidth(vR.y*2300.));s.color*=1.+w*.08*sin(vR.x*2300.)*sin(vR.y*2300.);}
  else{/* hair: many thin sheets with strands painted on them */
    vec4 t=texture(uFit,vec3(vU,4.));if(t.a<.22+.4*ign(gl_FragCoord.xy+fract(uTime)*23.))discard;
    float l=t.g*t.g*2.;vec3 c=m==14?vec3(.022,.015,.011):vHair.rgb;s.color=c*mix(.22,1.2,sat(l*.6));
    /* light runs along the strands, so it shines in a ring around the head */
    vec3 T=normalize(cross(N,vec3(0.,1.,0.)));T=normalize(cross(T,N));vec3 H=normalize(normalize(uEye-vP)+uSun);float th=dot(T,H),k=sqrt(max(1.-th*th,0.));
    s.glow=(c*.6+.035)*uSunE*(pow(k,120.)*.22+pow(k,24.)*.07)*l*l*max(dot(N,uSun)+.25,0.)*shadowAt(vP,N,0.)*.3;s.rough=.72;s.ao=mix(.5,1.,sat(l*.8));
  }
  s.ao*=mix(.7,1.,smoothstep(-.35,.25,N.y+.3));
  /* fingers are thinner than one dot of the shadow map, so they do not ask about themselves */
  float sh=sunOn(vP+uSun*.055,N*.35,ign(gl_FragCoord.xy)*6.28,s.leaf);
  /* light goes a little way into skin and comes out red */
  if(skin>.5){float nl=dot(N,uSun);s.glow+=s.color*vec3(1.,.3,.16)*uSunE*sh*(smoothstep(-.45,.3,nl)-max(nl,0.))*.08;}
  vec4 col=lit(s,vP,sh);col.rgb=through(col.rgb,vP);give(col,s);
}`;

interface Info {
  name: Look4;
  high: number;
  joints: P3[];
  head: P3;
  r: number;
  /** where the corners are, and how many */
  at: number;
  corners: number;
  /** three lists of faces, from fine to simple: where, and how many numbers. "core" is the dressed person without hair */
  faces: Record<string, [at: number, count: number][]>;
}
export interface Someone {
  dress: Dress;
  move: Move;
  shown: boolean;
  /** how wide the smile is, how far the mouth is open: 0 to 1 */
  smile: number;
  talk: number;
  /** place in the picture of bones */
  id: number;
  body: Body;
}
const MAX = 80,
  /** bytes of one corner */
  BYTES = 28,
  /** up to how many metres a person has all parts, and a third of them */
  CLOSE = [8, 27] as const,
  FAR = 170,
  ROWS = ['iId', 'iSkin', 'iHair', 'iShirt', 'iPants'] as const;

interface Drawn {
  mesh: Mesh;
  g: InstancedBufferGeometry;
  a: InstancedBufferAttribute[];
  n: number;
}

export class Crowd {
  readonly rigs = {} as Record<Look4, Rig>;
  private readonly bones = new Float32Array(ROOM * MAX * 2);
  private readonly tex: DataTexture;
  /** one drawing for every look, hair and level: nothing is sent that is not worn */
  private readonly kinds = new Map<string, Drawn>();
  private readonly dark = new Map<Look4, Drawn & { count: number[] }>();
  private readonly all: Someone[] = [];
  private readonly free = Array.from({ length: MAX }, (_, i) => MAX - 1 - i);
  private constructor(stage: Stage, data: ArrayBuffer, pictures: DataArrayTexture) {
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
          uFit: { value: pictures },
          uWho: { value: i.name === 'girl' || i.name === 'woman' ? 0 : 1 },
        },
        main = material(VS, FS, own),
        shade = material(VS, 'void main(){o0=vec4(1.);}', own),
        bytes = data.slice(base + i.at, base + i.at + i.corners * BYTES),
        i16 = new InterleavedBuffer(new Int16Array(bytes), BYTES / 2),
        u16 = new InterleavedBuffer(new Uint16Array(bytes), BYTES / 2),
        u8 = new InterleavedBuffer(new Uint8Array(bytes), BYTES),
        i8 = new InterleavedBuffer(new Int8Array(bytes), BYTES),
        corners: Record<string, InterleavedBufferAttribute> = {
          aPos: new InterleavedBufferAttribute(i16, 3, 0),
          aPart: new InterleavedBufferAttribute(u8, 1, 6),
          aWeight: new InterleavedBufferAttribute(u8, 1, 7, true),
          aNor: new InterleavedBufferAttribute(i8, 3, 8, true),
          aA: new InterleavedBufferAttribute(u8, 1, 11),
          aB: new InterleavedBufferAttribute(u8, 1, 12),
          aUv: new InterleavedBufferAttribute(u16, 2, 7, true),
          aBlink: new InterleavedBufferAttribute(i8, 3, 18),
          aSmile: new InterleavedBufferAttribute(i8, 3, 21),
          aOpen: new InterleavedBufferAttribute(i8, 3, 24),
        },
        list = (what: string, level: number): Uint16Array => {
          const f = i.faces[what]?.[level];
          return f ? new Uint16Array(data.slice(base + f[0], base + f[0] + f[1] * 2)) : new Uint16Array(0);
        },
        make = (parts: Uint16Array[], mat: RawShaderMaterial): Drawn => {
          const g = new InstancedBufferGeometry(),
            ix = new Uint16Array(parts.reduce((n, p) => n + p.length, 0));
          let o = 0;
          for (const p of parts) {
            ix.set(p, o);
            o += p.length;
          }
          for (const [k, v] of Object.entries(corners)) g.setAttribute(k, v);
          g.setIndex(new Uint16BufferAttribute(ix, 1));
          const a = ROWS.map(n => {
            const b = new InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
            g.setAttribute(n, b);
            return b;
          });
          g.instanceCount = 0;
          g.boundingSphere = new Sphere(new Vector3(), 1e5);
          const mesh = new Mesh(g, mat);
          mesh.frustumCulled = false;
          mesh.visible = false;
          drawAt(mesh, 0);
          stage.add(mesh, null);
          return { mesh, g, a, n: 0 };
        };
      main.side = shade.side = 2;
      const hairs = HAIR_OF[i.name];
      for (const hair of hairs)
        for (let l = 0; l < 3; l++) {
          const d = make([list('core', l), list(hair, l), list('bag', l)], main);
          // hair has holes: after everything that has none
          d.mesh.renderOrder = 1;
          this.kinds.set(`${i.name} ${hair} ${l}`, d);
        }
      const dark = { ...make([list('core', 1), ...hairs.map(q => list(q, 2)), list('bag', 1)], shade), count: REACH.map(() => 0) };
      dark.mesh.layers.set(SHADOW_LAYER);
      this.dark.set(i.name, dark);
      stage.aims.push(c => {
        if (c < 0) return;
        dark.g.instanceCount = dark.count[c]!;
        dark.mesh.visible = dark.count[c]! > 0;
      });
    }
    stage.picks.push((eye, view) => this.pick(eye, view));
  }
  static async load(stage: Stage, r: WebGLRenderer, size: number): Promise<Crowd> {
    const at = (f: string) => new URL(`../city/people/${f}`, document.baseURI).href,
      [shapes, pictures] = await Promise.all([
        get(at('shapes.bin')).then(x => x.arrayBuffer()),
        loadStack(
          r,
          ['skin-f', 'skin-m', 'wear', 'relief', 'hair'].map(n => at(`${n}.webp`)),
          size,
        ),
      ]);
    return new Crowd(stage, shapes, pictures);
  }
  add(dress: Dress, move: Move): Someone {
    const s: Someone = { dress, move, shown: true, smile: 0.5, talk: 0, id: this.free.pop() ?? -1, body: new Body() };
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
  /** moves all bones on */
  update(dt: number, eye: Vector3, floor: (x: number, z: number, y: number) => number, near = 26): void {
    for (const s of this.all) {
      if (!s.shown || s.id < 0) continue;
      const m = s.move,
        d = Math.hypot(m.x - eye.x, m.z - eye.z);
      if (d > FAR) continue;
      const a = s.id * 2 * ROOM;
      this.bones.copyWithin(a + ROOM, a, a + ROOM);
      pose(this.rigs[s.dress.look], m, this.bones, a, floor, s.body, dt, d < near);
    }
    this.tex.needsUpdate = true;
  }
  /** hands over who can be seen, and whose shadow */
  private pick(eye: Vector3, view: View): void {
    const put = (k: Drawn, s: Someone): void => {
        const o = k.n++ * 4,
          D = s.dress,
          to = (i: number, v: readonly number[]) => (k.a[i]!.array as Float32Array).set(v, o);
        to(0, [s.id, s.move.seed, HAIR[D.hair], D.bag ? 1 : 0]);
        to(1, [...D.skin, clamp(s.smile + s.move.wave * 0.6)]);
        to(2, [...D.hairColor, D.hair === 'scarf' || D.hair === 'cap' ? 1 : 0]);
        to(3, [...D.shirt, D.print]);
        to(4, [...D.trousers, s.talk]);
      },
      send = (k: Drawn): void => {
        k.g.instanceCount = k.n;
        k.mesh.visible = k.n > 0;
        if (!k.n) return;
        for (const a of k.a) {
          a.clearUpdateRanges();
          a.addUpdateRange(0, k.n * 4);
          a.needsUpdate = true;
        }
      };
    for (const k of this.kinds.values()) k.n = 0;
    for (const k of this.dark.values()) {
      k.n = 0;
      k.count.fill(0);
    }
    const who = this.all
      .filter(s => s.shown && s.id >= 0)
      .map(s => ({ s, d: Math.hypot(s.move.x - eye.x, s.move.y - eye.y, s.move.z - eye.z) }))
      .filter(q => q.d < FAR)
      .sort((a, b) => a.d - b.d);
    for (const { s, d } of who) {
      const { x, y, z } = s.move,
        dark = this.dark.get(s.dress.look)!;
      put(dark, s);
      REACH.forEach((r, c) => {
        if (c < 3 && d < r * 1.6 + 12) dark.count[c] = dark.n;
      });
      // the simplest shape has no fingers to speak of, so it is for far away only
      if (view.ball(x, y + 0.9, z, 1.4))
        put(this.kinds.get(`${s.dress.look} ${s.dress.hair} ${d < CLOSE[0] ? 0 : d < CLOSE[1] ? 1 : 2}`)!, s);
    }
    for (const k of this.kinds.values()) send(k);
    for (const k of this.dark.values()) send(k);
  }
}
