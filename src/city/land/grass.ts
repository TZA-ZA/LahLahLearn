/* Blades of grass around the child. The same few thousand blades walk along: a blade that falls behind comes back in
   front, always at the same place for the same spot of ground (procedural instancing). */
import {
  BufferAttribute,
  ClampToEdgeWrapping,
  DataTexture,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  Mesh,
  RedFormat,
  Sphere,
  UnsignedByteType,
  Vector3,
} from 'three-now';
import { material, type Uniform } from '../engine/gl';
import type { View } from '../engine/herd';
import { rng } from '../engine/maths';
import { SCANS } from '../engine/scans';
import type { Solid } from '../town/build';
import { AIRFIELD, KERB, LEVEL, TOWN } from '../town/plan';
import { N, SPAN } from './height';

/** squares along one side of the lawn that walks along */
const CUT = 5,
  M = 1024,
  BOX = { x: TOWN.x0 - 8, z: TOWN.z0 - 8, w: TOWN.x1 - TOWN.x0 + 16, d: TOWN.z1 - TOWN.z0 + 16 };

const VS = /* glsl */ `
in vec3 position; in vec2 iAt; uniform highp sampler2D uLand; uniform sampler2D uLawn; uniform float uWide; uniform vec4 uFoot;
out vec3 vP,vN,vC; out float vT;
${SCANS}
float high(vec2 p){vec2 q=clamp((p/${SPAN}.+.5)*${N - 1}.,vec2(0.),vec2(${N - 2}.999)),f=fract(q);ivec2 i=ivec2(q);
  return mix(mix(texelFetch(uLand,i,0).r,texelFetch(uLand,i+ivec2(1,0),0).r,f.x),mix(texelFetch(uLand,i+ivec2(0,1),0).r,texelFetch(uLand,i+ivec2(1,1),0).r,f.x),f.y);}
void main(){
  vec2 w=iAt+uWide*floor((uEye.xz-iAt)/uWide+.5);vec4 h=vec4(h22(w*3.1),h22(w*7.7+3.));float d=distance(w,uEye.xz);
  vec2 t=(w-vec2(${BOX.x}.,${BOX.z}.))/vec2(${BOX.w}.,${BOX.d}.);float y,on;
  if(t==clamp(t,0.,1.)){float l=texture(uLawn,t).r;on=step(.5,l);y=max(high(w),l>.9?${(LEVEL + KERB).toFixed(3)}:-99.);if(l<.9)y=high(w);}
  else{y=high(w);float s=abs(high(w+vec2(2.,0.))-y)+abs(high(w+vec2(0.,2.))-y);on=step(3.95,y)*step(s,1.1)*step(y,170.);
    if(w.x>${AIRFIELD.x0}.&&w.x<${AIRFIELD.x1}.&&w.y>${AIRFIELD.z0}.&&w.y<${AIRFIELD.z1}.)on=0.;}
  float patchy=texture(uNoise,w*.03).g;on*=step(.36,patchy+h.x*.35);
  float tall=(.09+.13*h.y+.12*smoothstep(.5,.7,patchy))*on*smoothstep(uWide*.5,uWide*.34,d)*(t==clamp(t,0.,1.)?.75:1.5);
  float a=h.z*6.283,k=position.y;vec2 f=vec2(cos(a),sin(a)),wide=vec2(-f.y,f.x)*position.x*(.011+.007*h.w)*(1.+d*.05);
  vec2 gust=uWind.xy*uWind.z*(.35+.65*texture(uNoise,w*.012-uWind.xy*uTime*.05).r);vec2 push=w-uFoot.xy;float pd=length(push);vec2 away=push/max(pd,.05)*smoothstep(.75,.1,pd)*1.4;
  vec2 lean=(f*(.25+.5*h.w)+gust*.75+away)*k*k;float up=k*(1.-.22*dot(lean,lean));
  vP=vec3(w.x,y,w.y)+vec3(wide.x+lean.x*tall,max(up,.05*k)*tall,wide.y+lean.y*tall);if(tall<.02)vP.y=-99.;
  vN=normalize(vec3(-lean.x*.6,1.,-lean.y*.6)+vec3(f.x,0.,f.y)*.35);vT=k;
  vec3 base=textureLod(uScan,vec3(w/5.,float(LAWN)),5.).rgb;float big=texture(uNoise,w/900.).r,mid=texture(uNoise,w/170.+.3).g;base*=mix(.72,1.28,big)*mix(.86,1.14,mid);
  vC=mix(base*.8,base*vec3(1.55,1.6,1.1)*(.8+.5*h.y),k);vC=mix(vC,vec3(.33,.29,.11),step(.93,h.x)*.6*k);
  place(vP,vP);
}`;
const FS = /* glsl */ `
in vec3 vP,vN,vC; in float vT;
void main(){Surf s=surf();s.color=vC;s.n=normalize(vN);s.rough=.7;s.leaf=.7*vT;s.ao=mix(.45,1.,vT);
  float sh=shadowAt(vP,vec3(0.,1.,0.),ign(gl_FragCoord.xy)*6.28)*cloudShade(vP);vec4 c=lit(s,vP,sh);c.rgb=through(c.rgb,vP);give(c,s);}`;

export class Grass {
  readonly parts: Mesh[] = [];
  private readonly wide: number;
  /** where the child stands: the blades bend aside */
  readonly foot: Vector3 = new Vector3();
  private readonly own: Record<string, Uniform>;
  constructor(
    count: number,
    land: Uniform,
    lawns: readonly [number, number, number, number][],
    solids: readonly Solid[],
    bare: readonly [number, number, number, number][] = [],
  ) {
    // a small map of the town: 255 = lawn on the level of the streets, 180 = the park
    const map = new Uint8Array(M * M),
      fill = (x0: number, z0: number, x1: number, z1: number, v: number) => {
        const a = Math.max(0, Math.ceil(((x0 - BOX.x) / BOX.w) * M)),
          b = Math.min(M, Math.floor(((x1 - BOX.x) / BOX.w) * M)),
          c = Math.max(0, Math.ceil(((z0 - BOX.z) / BOX.d) * M)),
          e = Math.min(M, Math.floor(((z1 - BOX.z) / BOX.d) * M));
        for (let j = c; j < e; j++) map.fill(v, j * M + a, j * M + b);
      };
    for (const l of lawns) fill(...l, l[0] < -200 && l[0] > -240 && l[1] < -500 ? 180 : 255);
    for (const [a, b, c, d] of bare) fill(a, b, c, d, 0);
    for (const s of solids) if (s.y0 < 6) fill(s.x0 - 0.8, s.z0 - 0.8, s.x1 + 0.8, s.z1 + 0.8, 0);
    const lawn = new DataTexture(map, M, M, RedFormat, UnsignedByteType);
    lawn.minFilter = lawn.magFilter = LinearFilter;
    lawn.wrapS = lawn.wrapT = ClampToEdgeWrapping;
    lawn.unpackAlignment = 1;
    lawn.needsUpdate = true;
    this.wide = Math.sqrt(count / 26);
    this.own = { uLand: land, uLawn: { value: lawn }, uWide: { value: this.wide }, uFoot: { value: this.foot } };
    const m = material(VS.replace('uniform vec4 uFoot', 'uniform vec3 uFoot'), FS, this.own),
      blade = new BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -0.62, 0.56, 0, 0.62, 0.56, 0, 0, 1, 0]), 3),
      ix = new BufferAttribute(new Uint16Array([0, 1, 2, 1, 3, 2, 2, 3, 4]), 1),
      r = rng(3),
      cell = this.wide / CUT,
      each = Math.ceil(count / (CUT * CUT));
    m.side = 2;
    // the lawn is cut into squares, so the ones beside and behind the camera can be left out
    for (let k = 0; k < CUT * CUT; k++) {
      const x = (k % CUT) * cell,
        z = Math.floor(k / CUT) * cell,
        at = new Float32Array(each * 2),
        g = new InstancedBufferGeometry();
      for (let i = 0; i < each; i++) at.set([x + r() * cell, z + r() * cell], i * 2);
      g.setAttribute('position', blade);
      g.setIndex(ix);
      g.setAttribute('iAt', new InstancedBufferAttribute(at, 2));
      g.instanceCount = each;
      g.boundingSphere = new Sphere(new Vector3(), 1e5);
      const mesh = new Mesh(g, m);
      mesh.frustumCulled = false;
      this.parts.push(mesh);
    }
  }
  update(eye: Vector3, view: View): void {
    const cell = this.wide / CUT,
      R = cell * 0.75 + 1.5,
      high = eye.y - this.foot.y > 40;
    this.parts.forEach((m, k) => {
      m.visible = false;
      if (high) return;
      const x = (k % CUT) * cell,
        z = Math.floor(k / CUT) * cell,
        turn = (e: number, a: number) => this.wide * Math.floor((e - a) / this.wide + 0.5);
      // a square that is just walking from behind to the front is in two places
      for (const i of new Set([turn(eye.x, x), turn(eye.x, x + cell)]))
        for (const j of new Set([turn(eye.z, z), turn(eye.z, z + cell)])) {
          const X = x + cell / 2 + i,
            Z = z + cell / 2 + j;
          if (Math.hypot(X - eye.x, Z - eye.z) < this.wide / 2 + R && view.ball(X, this.foot.y, Z, R + 2)) m.visible = true;
        }
    });
  }
}
