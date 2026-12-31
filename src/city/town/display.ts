/* What stands behind the windows of the town. Eight small rooms are photographed once at the start, from the real
   furniture; the shader of the house fronts hangs these pictures into the rooms behind the glass. */
import {
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  OrthographicCamera,
  Scene,
  UnsignedByteType,
  type Texture,
  type WebGLRenderer,
  WebGLRenderTarget,
} from 'three-now';
import { material } from '../engine/gl';
import type { Put3, Things } from '../home/things';

/** metres that one picture shows */
export const SHOW_W = 3,
  SHOW_H = 2.75;
const p = (t: Put3['t'], x: number, y: number, z = 0, more: Partial<Put3> = {}): Put3 => ({ t, x, y, z, ...more }),
  row = (t: Put3['t'], x: number, y: number, n: number, step: number, more: Partial<Put3> = {}): Put3[] =>
    Array.from({ length: n }, (_, i) => p(t, x + i * step, y, 0.05, { turn: i * 1.3, ...more })),
  shelves = (x: number, on: Put3['t'][]): Put3[] => [
    p('bookcase', x, 0, 0, { size: [1.15, 1.25, 1], tint: [1.25, 1.15, 1] }),
    ...on.flatMap((t, i) => row(t, x - 0.42, 0.12 + i * 0.345, t === 'books' ? 3 : 4, t === 'books' ? 0.42 : 0.28, { size: 1.25 })),
  ];
/** four for shops, four for homes */
export const ROOMS: readonly (readonly Put3[])[] = [
  [
    ...shelves(-0.74, ['bread', 'croissant', 'bread', 'croissant', 'bread', 'jar']),
    ...shelves(0.74, ['bread', 'bread', 'croissant', 'bread', 'jar', 'croissant']),
  ],
  [
    ...shelves(-0.74, ['milk', 'can', 'jar', 'bottle', 'can', 'jar']),
    ...shelves(0.74, ['orange', 'apple', 'milk', 'can', 'bottle', 'jar']),
  ],
  [
    ...shelves(-0.74, ['books', 'books', 'teddy', 'books', 'globe', 'books']),
    p('schair', 0.4, 0),
    p('globe', 1.1, 0, 0, { size: 2 }),
    p('clock', 0.7, 1.7),
  ],
  [p('sofa', -0.35, 0), p('lamp', 0.95, 0), p('picture', -0.35, 1.35, -0.3), p('plant', 1.3, 0, 0.2)],
  [p('cabinet', 0, 0), p('picture', 0.1, 1.2), p('lamp', -1.2, 0), p('plant', 1.2, 0)],
  [
    p('dining', 0, 0, 0, { size: [1, 1.4, 1] }),
    p('chair', -0.45, 0, 0.5, { turn: Math.PI }),
    p('chair', 0.45, 0, 0.5, { turn: Math.PI }),
    p('pendant', 0, 1.95),
    p('fridge', 1.3, 0, -0.4),
  ],
  [p('wardrobe', -0.7, 0), p('night', 0.25, 0), p('desklamp', 0.25, 0.5), p('picture', 0.8, 1.35), p('basket', 1.1, 0)],
  [
    ...shelves(-0.8, ['books', 'books', 'books', 'teddy', 'books', 'books']),
    p('dining', 0.65, 0, 0, { size: [0.75, 1.35, 1] }),
    p('globe', 0.95, 0.72),
    p('desklamp', 0.4, 0.72),
    p('schair', 0.65, 0, 0.5, { turn: Math.PI }),
  ],
];

const VS = `in vec4 aPos,aNor,aCol; in vec2 aUv; out vec2 vU; out vec3 vC,vN; flat out float vL; void main(){vU=aUv;vC=aCol.rgb*aCol.rgb*1.5625;vN=aNor.xyz;vL=aPos.w;gl_Position=projectionMatrix*viewMatrix*vec4(aPos.xyz*.0005,1.);vNow=vWas=gl_Position;}`,
  FS = `in vec2 vU; in vec3 vC,vN; flat in float vL; uniform sampler2DArray uGoods; void main(){vec3 t=texture(uGoods,vec3(vU,vL)).rgb;t*=t;vec3 n=normalize(vN);o0=vec4(sqrt(t*vC*(.62+.3*max(n.y,0.)+.3*max(n.z,0.))),1.);o1=o2=vec4(0.);}`;

/** draws the eight rooms side by side into one picture */
export function photograph(r: WebGLRenderer, things: Things): Texture {
  const W = 256,
    H = 256,
    t = new WebGLRenderTarget(W * 4, H * 2, {
      type: UnsignedByteType,
      generateMipmaps: true,
      minFilter: LinearMipmapLinearFilter,
      magFilter: LinearFilter,
    }),
    look = material(VS, FS, { uGoods: things.pictures }, { side: 2 }),
    cam = new OrthographicCamera(-SHOW_W / 2, SHOW_W / 2, SHOW_H, 0, 0.1, 10);
  cam.position.set(0, 0, 5);
  cam.updateMatrixWorld();
  r.setRenderTarget(t);
  r.setClearColor(0, 0);
  r.clear(true, true, false);
  ROOMS.forEach((list, i) => {
    const s = new Scene(),
      m = new Mesh(things.geometry(list), look);
    m.frustumCulled = false;
    s.add(m);
    t.viewport.set((i % 4) * W, Math.floor(i / 4) * H, W, H);
    r.setRenderTarget(t);
    r.render(s, cam);
    m.geometry.dispose();
  });
  t.viewport.set(0, 0, W * 4, H * 2);
  r.setRenderTarget(null);
  look.dispose();
  return t.texture;
}
