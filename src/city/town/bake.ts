/* Light that never changes is worked out once and kept in a small picture (light baking): how much of the sky each spot
   of the street can see between the houses, and where the lamps make the ground bright at night. */
import {
  BufferAttribute,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  OrthographicCamera,
  RGBAFormat,
  Scene,
  Sphere,
  UnsignedByteType,
  Vector3,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three-now';
import { material, Pass, U } from '../engine/gl';
import type { Town } from './build';
import { LEVEL } from './plan';

const BOX = { x0: -1540, x1: 860, z0: -700, z1: 440 };
export function bakeTown(r: WebGLRenderer, town: Town, w = 2048): void {
  const h = Math.round((w * (BOX.z1 - BOX.z0)) / (BOX.x1 - BOX.x0)),
    quad = new BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2),
    cam = new OrthographicCamera(),
    flat = (rows: number[][], frag: string, add: boolean) => {
      const g = new InstancedBufferGeometry();
      g.setAttribute('position', quad);
      g.setIndex([0, 1, 2, 0, 2, 3]);
      g.setAttribute('iAt', new InstancedBufferAttribute(new Float32Array(rows.flatMap(x => x.slice(0, 4))), 4));
      g.setAttribute('iIs', new InstancedBufferAttribute(new Float32Array(rows.map(x => x[4]!)), 1));
      g.instanceCount = rows.length;
      g.boundingSphere = new Sphere(new Vector3(), 1e6);
      const m = new Mesh(
        g,
        material(
          `in vec2 position; in vec4 iAt; in float iIs; out vec2 vQ; out float vI; void main(){vec2 p=mix(iAt.xy,iAt.zw,position*.5+.5);vQ=position;vI=iIs;vec2 u=(p-vec2(${BOX.x0}.,${BOX.z0}.))/vec2(${BOX.x1 - BOX.x0}.,${BOX.z1 - BOX.z0}.);gl_Position=vec4(u*2.-1.,0.,1.);vNow=vWas=vec4(0.);}`,
          frag,
          {},
          {
            depthTest: false,
            depthWrite: false,
            transparent: add,
            blending: add ? 5 : 0,
            blendEquation: 104,
            blendSrc: 201,
            blendDst: 201,
            side: 2,
          },
        ),
      );
      m.frustumCulled = false;
      const s = new Scene();
      s.add(m);
      return s;
    },
    high = new WebGLRenderTarget(w, h, {
      type: HalfFloatType,
      format: RGBAFormat,
      depthBuffer: false,
      minFilter: LinearFilter,
      magFilter: LinearFilter,
    }),
    out = new WebGLRenderTarget(w, h, {
      type: UnsignedByteType,
      format: RGBAFormat,
      depthBuffer: false,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter,
      generateMipmaps: true,
    });
  // red: height of the houses, green: light of the lamps
  const solids = [...town.solids].sort((a, b) => a.y1 - b.y1).map(s => [s.x0, s.z0, s.x1, s.z1, s.y1 - LEVEL]),
    lamps = town.lamps.map(([x, z]) => [x - 13, z - 13, x + 13, z + 13, 1]);
  r.setRenderTarget(high);
  r.setClearColor(0, 1);
  r.clear(true, false, false);
  r.render(flat(solids, 'in vec2 vQ; in float vI; void main(){o0=vec4(vI,0.,0.,1.);}', false), cam);
  r.render(flat(lamps, 'in vec2 vQ; in float vI; void main(){float d=dot(vQ,vQ);o0=vec4(0.,vI*max(0.,1.-d)/(1.+d*7.),0.,0.);}', true), cam);
  const px = (BOX.x1 - BOX.x0) / w;
  new Pass(
    /* glsl */ `uniform sampler2D uH; out vec4 o; void main(){vec2 s=1./vec2(textureSize(uH,0));float sky=0.,tall=0.;
    /* sixteen ways to look, and how high the houses stand there */
    for(int a=0;a<16;a++){float g=float(a)*.3927+ign(gl_FragCoord.xy)*.39;vec2 d=vec2(cos(g),sin(g));float t=0.;for(int i=1;i<=14;i++){float m=float(i*i)*.42+1.;float h=textureLod(uH,vUv+d*s*m/${px.toFixed(4)},0.).r;t=max(t,h/m);tall=max(tall,h*exp(-m*.03));}
      sky+=1./(1.+t*t);}
    o=vec4(pow(sky/16.,.8),sat(textureLod(uH,vUv,0.).g),sat(tall/90.),1.);}`,
    { uH: { value: high.texture } },
    {},
    false,
  ).run(r, out);
  r.setRenderTarget(null);
  high.dispose();
  U.uBake.value = out.texture;
  U.uBakeAt.value.set(BOX.x0, BOX.z0, 1 / (BOX.x1 - BOX.x0), 1 / (BOX.z1 - BOX.z0));
}
