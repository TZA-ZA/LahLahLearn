/* Open tests/visual/outfits.html with `npm run dev` to see every outfit on every buddy. */
import * as T from 'three';
import { buddy3D, pipMesh } from '../../src/shared/buddies.js';
import { dress, type Kind, WARDROBE, type Wear } from '../../src/shared/outfits';

const q = new URLSearchParams(location.search);
const slot = q.get('slot') ?? 'outfit',
  only = q.get('ids')?.split(','),
  turn = Number(q.get('turn') ?? 0);
const items = WARDROBE.filter(x => x.slot === slot && (!only || only.includes(x.id)));
const kinds: Kind[] = (q.get('kinds')?.split(',') as Kind[]) ?? ['pip', 'cloud', 'fox'];
const S = Number(q.get('s') ?? 170),
  cols = Number(q.get('cols') ?? 9);
const cells = items.flatMap(i => kinds.map(k => ({ i, k })));
const rows = Math.ceil(cells.length / cols);
const r = new T.WebGLRenderer({ canvas: document.getElementById('c') as HTMLCanvasElement, antialias: true, preserveDrawingBuffer: true });
r.setSize(cols * S, rows * S);
const srgb = q.get('srgb') === '1';
if (srgb) r.outputEncoding = T.sRGBEncoding;
r.setScissorTest(true);
const scene = new T.Scene();
scene.background = new T.Color('#cfe6ee');
scene.add(new T.HemisphereLight('#ffffff', '#b9c7a8', 0.85));
const sun = new T.DirectionalLight('#fff4de', 0.75);
sun.position.set(2, 4, 5);
scene.add(sun);
cells.forEach(({ i, k }, n) => {
  const m = k === 'pip' ? pipMesh(T) : buddy3D(T, k, srgb);
  const parts = k === 'pip' ? m.userData : m;
  const root = k === 'pip' ? m : m.root;
  const g = new T.Group();
  let cy = 0;
  g.add(root);
  if (parts.fx) parts.fx(1, false, false);
  dress(T, k, parts, { [slot]: i.id } as Wear, srgb);
  g.rotation.y = turn;
  scene.add(g);
  if (slot !== 'outfit' && slot !== 'back') cy = 0.3;
  const cam = new T.PerspectiveCamera(26, 1, 0.1, 50);
  const [y0, d] = k === 'pip' ? [0.86, 4.4] : k === 'fox' ? [0.9, 5.6] : [1.35, 5.8];
  const y = y0 + cy;
  cam.position.set(0.5, y + 0.4, d);
  cam.lookAt(0, y, 0);
  const x = (n % cols) * S,
    yy = (rows - 1 - Math.floor(n / cols)) * S;
  r.setViewport(x, yy, S, S);
  r.setScissor(x, yy, S, S);
  r.render(scene, cam);
  scene.remove(g);
});
document.title = 'done ' + items.map(i => i.id).join(' ');
