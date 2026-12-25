/* The six learning places round the big tree. Each one shows from far away what is inside: numbers, shapes, letters, pairs, lanterns, the Earth. */
import type * as Three from 'three';
import { calmMotion } from '../../app/core/theme.js';
import { drawn, fitText, type Palette, type T3 } from './world';

interface World {
  T: T3;
  p: Palette;
  scene: Three.Scene;
  rt: ((dt: number, t: number) => void)[];
  labels: Three.Object3D[];
  stands?: { x: number; z: number; r: number; top: number; k: number; set(k: number): void }[];
}
interface Spot {
  id: string;
  n: string;
  /** colour of the ring */
  c: string;
}
const RED = '#e8584a',
  YELLOW = '#f8cb45',
  GREEN = '#54b36a',
  BLUE = '#4a90dc',
  PURPLE = '#8f6bd1',
  PINK = '#f08fb4',
  CREAM = '#fff8ea';

/** The continents, roughly: enough to say "this is our Earth". Longitude and latitude in degrees. */
const LAND: [number, number][][] = [
  [[-168, 66], [-130, 70], [-95, 72], [-62, 60], [-54, 48], [-80, 27], [-97, 18], [-84, 9], [-105, 20], [-124, 42], [-150, 60]],
  [[-80, 10], [-52, 5], [-35, -7], [-40, -22], [-56, -36], [-68, -54], [-75, -45], [-71, -20], [-81, -5]],
  [[-17, 15], [-6, 35], [11, 37], [32, 31], [43, 12], [51, 11], [40, -10], [33, -27], [19, -35], [12, -16], [9, 4], [-8, 5]],
  [[-10, 37], [-8, 44], [0, 50], [8, 58], [6, 62], [28, 71], [70, 72], [110, 76], [170, 69], [160, 60], [140, 54], [129, 40], [121, 31], [108, 20], [104, 9], [99, 8], [95, 17], [80, 9], [72, 20], [58, 25], [48, 30], [36, 36], [27, 38], [14, 41], [3, 42]],
  [[114, -22], [130, -12], [142, -11], [153, -27], [147, -39], [130, -32], [115, -34]],
  [[-52, 60], [-22, 70], [-20, 80], [-60, 80], [-58, 74]],
  [[96, 5], [104, -5], [118, -4], [119, 6], [109, 2]],
]; // prettier-ignore

function earth(T: T3, dark: boolean): Three.CanvasTexture {
  return drawn(T, 1024, 512, (c, W, H) => {
    c.fillStyle = dark ? '#3a63b8' : '#5fb2ec';
    c.fillRect(0, 0, W, H);
    c.fillStyle = dark ? '#4fa06c' : '#6cc56e';
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 14;
    c.lineJoin = 'round';
    for (const shape of LAND) {
      c.beginPath();
      shape.forEach(([lon, lat], i) => c[i ? 'lineTo' : 'moveTo'](((lon + 180) / 360) * W, ((90 - lat) / 180) * H));
      c.closePath();
      c.fill();
      c.stroke();
    }
    c.fillStyle = '#ffffff';
    c.fillRect(0, H - 40, W, 40);
    c.fillRect(0, 0, W, 16);
  });
}

/** The big tree in the middle, with a round bench, some apples and a bird's house. */
export function bigTree(w: World): void {
  const { T, p } = w,
    dark = !!p.dark,
    g = new T.Group(),
    std = (c: string | number): Three.MeshStandardMaterial =>
      new T.MeshStandardMaterial({ color: c, roughness: 0.75, emissive: dark ? '#0c2422' : '#000000' }),
    put = (geo: Three.BufferGeometry, m: Three.Material, x: number, y: number, z: number): Three.Mesh => {
      const o = new T.Mesh(geo, m);
      o.position.set(x, y, z);
      g.add(o);
      return o;
    };
  put(new T.CylinderGeometry(3.1, 3.35, 0.3, 48), std(p.plat), 0, 0.15, 0);
  const wood = std(p.trunk),
    seat = std(dark ? '#7a6a9c' : '#c98f58');
  put(new T.CylinderGeometry(0.34, 0.62, 3.4, 16), wood, 0, 1.95, 0);
  for (let i = 0; i < 5; i++) {
    const a = i * 1.257 + 0.3,
      root = put(new T.SphereGeometry(0.34, 12, 8), wood, Math.cos(a) * 0.52, 0.36, Math.sin(a) * 0.52);
    root.scale.set(1.25, 0.5, 0.8);
    root.rotation.y = -a;
  }
  const bench = put(new T.TorusGeometry(1.62, 0.2, 10, 48), seat, 0, 0.82, 0);
  bench.rotation.x = Math.PI / 2;
  bench.scale.z = 0.5;
  for (let i = 0; i < 8; i++)
    put(new T.CylinderGeometry(0.07, 0.07, 0.56, 8), wood, Math.cos(i * 0.785) * 1.62, 0.55, Math.sin(i * 0.785) * 1.62);
  const greens = dark ? ['#3f9683', '#378573', '#4aa58f'] : ['#5cc487', '#4fb57a', '#74d39a'],
    crown = new T.Group(),
    leaves = greens.map(std),
    apple = std(dark ? '#ffcf6b' : RED);
  g.add(crown);
  // each puff of leaves: where, how big, and the apples on it (turn, height)
  const puffs: [x: number, y: number, z: number, r: number, apples: [number, number][]][] = [
    [0, 5.05, 0, 1.6, []],
    [1.3, 4.45, 0.35, 1.15, [[0.2, 0.1], [1.3, -0.35]]],
    [-1.3, 4.5, -0.3, 1.2, [[3.3, 0.05], [4.2, 0.4]]],
    [0.25, 4.3, 1.3, 1.1, [[1.2, -0.2], [2, 0.35]]],
    [-0.2, 4.35, -1.3, 1.15, [[4.9, -0.1]]],
    [0.8, 5.75, -0.55, 0.95, [[5.6, 0.2]]],
    [-0.75, 5.7, 0.55, 1, [[2.6, 0.15], [1.7, 0.5]]],
    [1.05, 4.6, -1.05, 0.85, []],
    [-1.05, 4.55, 1.05, 0.9, [[2.4, -0.3]]],
  ]; // prettier-ignore
  puffs.forEach(([x, y, z, r, apples], i) => {
    const m = new T.Mesh(new T.SphereGeometry(r, 28, 20), leaves[i % 3]);
    m.position.set(x, y, z);
    crown.add(m);
    for (const [a, h] of apples) {
      const f = Math.sqrt(1 - h * h) * r,
        b = new T.Mesh(new T.SphereGeometry(0.17, 14, 10), apple);
      b.position.set(x + Math.cos(a) * f, y + h * r, z + Math.sin(a) * f);
      crown.add(b);
    }
  });
  // the bird's house, on the side where the child comes from
  const house = std(YELLOW);
  put(new T.BoxGeometry(0.5, 0.52, 0.42), house, 0, 2.35, 0.52);
  const roof = put(new T.ConeGeometry(0.5, 0.34, 4), std(RED), 0, 2.78, 0.52);
  roof.rotation.y = Math.PI / 4;
  const hole = put(new T.CircleGeometry(0.11, 18), new T.MeshBasicMaterial({ color: '#4a3426' }), 0, 2.4, 0.735);
  hole.userData = { ns: 1 };
  w.scene.add(g);
  // the tree turns to glass while it hides the buddy
  const glass = new Set<Three.MeshStandardMaterial>();
  g.traverse(
    o =>
      ((o as Three.Mesh).material as Three.MeshStandardMaterial | undefined)?.isMeshStandardMaterial &&
      glass.add((o as Three.Mesh).material as Three.MeshStandardMaterial),
  );
  (w.stands ??= []).push({
    x: 0,
    z: 0,
    r: 2.3,
    top: 6.7,
    k: 1,
    set(k) {
      for (const m of glass) {
        if (m.transparent !== k < 1) m.needsUpdate = true;
        m.transparent = k < 1;
        m.opacity = 0.14 + 0.86 * k;
        m.depthWrite = k === 1;
      }
    },
  });
  w.rt.push((_, t) => (crown.rotation.z = calmMotion() ? 0 : Math.sin(t * 0.55) * 0.012));
}

export function middlePlace(w: World, L: Spot, x: number, z: number): Three.Group {
  const { T, p } = w,
    dark = !!p.dark,
    g = new T.Group();
  g.position.set(x, 0, z);
  // the front looks at the big tree
  g.rotation.y = Math.atan2(-x, -z);
  w.scene.add(g);
  const mat = (c: string | number, o: Three.MeshStandardMaterialParameters = {}): Three.MeshStandardMaterial =>
    new T.MeshStandardMaterial({ color: c, roughness: 0.58, metalness: 0.02, ...o });
  const add = (
    geo: Three.BufferGeometry,
    c: string | number | Three.Material,
    px: number,
    py: number,
    pz: number,
    to: Three.Object3D = g,
  ): Three.Mesh => {
    const m = new T.Mesh(geo, typeof c === 'object' ? c : mat(c));
    m.position.set(px, py, pz);
    to.add(m);
    return m;
  };
  add(new T.CylinderGeometry(3.7, 3.95, 0.34, 48), p.plat, 0, 0.17, 0);
  const ring = add(new T.TorusGeometry(3.68, 0.11, 10, 64), new T.MeshBasicMaterial({ color: dark ? p.rim : L.c }), 0, 0.34, 0);
  ring.rotation.x = Math.PI / 2;

  /** a block with something written or painted on the front */
  const block = (size: number, colour: string, text: string, px: number, py: number, pz: number, turn = 0): void => {
    const face = drawn(T, 128, 128, (c, W, H) => {
      c.fillStyle = colour;
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#ffffff';
      fitText(c, text, W / 2, H / 2, W * 0.8, 92, 700);
    });
    const plain = mat(colour),
      front = mat('#ffffff', { map: face });
    const m = new T.Mesh(new T.BoxGeometry(size, size, size), [plain, plain, plain, plain, front, front]);
    m.position.set(px, py, pz);
    m.rotation.y = turn;
    g.add(m);
  };
  let top = 3.6;

  if (L.id === 'num') {
    const s = 1.12;
    [1, 2, 3].forEach((n, i) => {
      for (let q = 0; q < n; q++)
        block(s, [RED, YELLOW, BLUE][i]!, String(n), (i - 1) * 1.5, 0.34 + s / 2 + q * (s + 0.02), -0.6, (q % 2 ? 1 : -1) * 0.06);
    });
    // a big apple and a small one
    for (const [r, px, pz] of [
      [0.62, -1.15, 1.5],
      [0.34, 0.45, 1.75],
    ] as const) {
      const a = add(new T.SphereGeometry(r, 24, 18), RED, px, 0.34 + r * 0.92, pz);
      a.scale.y = 0.92;
      add(new T.CylinderGeometry(0.04, 0.05, r * 0.6, 8), '#7a5636', px, 0.34 + r * 1.95, pz);
      const leaf = add(new T.SphereGeometry(r * 0.32, 12, 8), GREEN, px + r * 0.3, 0.34 + r * 2, pz);
      leaf.scale.set(1.2, 0.35, 0.7);
      leaf.rotation.z = 0.4;
    }
    top = 4.5;
  }
  if (L.id === 'shapes') {
    add(new T.BoxGeometry(1.5, 1.5, 1.5), BLUE, -1.6, 1.09, -0.5).rotation.y = 0.5;
    add(new T.SphereGeometry(0.88, 32, 22), YELLOW, 0.3, 1.22, -1.4);
    add(new T.ConeGeometry(0.92, 1.9, 36), RED, 1.95, 1.29, -0.2);
    add(new T.CylinderGeometry(0.62, 0.62, 1.15, 32), GREEN, -0.35, 0.92, 1.3);
    const torus = add(new T.TorusGeometry(0.52, 0.22, 16, 36), PURPLE, 1.35, 1.06, 1.65);
    torus.rotation.y = -0.5;
    top = 3.4;
  }
  if (L.id === 'read') {
    block(1.35, RED, 'A', -1.62, 1.02, -0.9, 0.16);
    block(1.35, YELLOW, 'B', 0, 1.02, -1.15);
    block(1.35, BLUE, 'C', 1.62, 1.02, -0.9, -0.16);
    // an open book in front
    const page = drawn(T, 256, 192, (c, W, H) => {
      c.fillStyle = '#fffdf5';
      c.fillRect(0, 0, W, H);
      c.fillStyle = '#c9b48c';
      for (let i = 0; i < 5; i++) c.fillRect(28, 34 + i * 28, W - (i === 4 ? 110 : 56), 9);
    });
    for (const d of [-1, 1]) {
      const cover = add(new T.BoxGeometry(1.36, 0.08, 1.75), PURPLE, d * 0.67, 0.62, 1.35);
      cover.rotation.set(0.42, 0, d * 0.16);
      const paper = add(new T.BoxGeometry(1.24, 0.1, 1.6), mat('#ffffff', { map: page }), d * 0.63, 0.7, 1.33);
      paper.rotation.set(0.42, 0, d * 0.16);
    }
    top = 3.2;
  }
  if (L.id === 'look') {
    // six cards on small stands: two hearts, two stars, and two still turned round
    const pic = (kind: string): Three.CanvasTexture =>
      drawn(T, 192, 256, (c, W, H) => {
        c.fillStyle = kind === '?' ? '#7a68cf' : CREAM;
        c.fillRect(0, 0, W, H);
        c.translate(W / 2, H / 2);
        if (kind === '?') {
          c.fillStyle = '#ffffff';
          fitText(c, '?', 0, 0, W * 0.7, 130, 700);
        } else if (kind === 'heart') {
          c.fillStyle = RED;
          c.beginPath();
          c.moveTo(0, 56);
          c.bezierCurveTo(-100, -14, -52, -78, 0, -30);
          c.bezierCurveTo(52, -78, 100, -14, 0, 56);
          c.fill();
        } else {
          c.fillStyle = '#f2b632';
          c.beginPath();
          for (let i = 0; i < 10; i++) {
            const a = (i * Math.PI) / 5 - Math.PI / 2,
              r = i % 2 ? 28 : 66;
            c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
          }
          c.fill();
        }
      });
    const faces = { heart: pic('heart'), star: pic('star'), '?': pic('?') };
    (['heart', '?', 'star', 'star', 'heart', '?'] as const).forEach((k, i) => {
      const back = i < 3,
        px = ((i % 3) - 1) * 1.7,
        py = back ? 2.05 : 0.98,
        pz = back ? -1.15 : 0.85;
      if (back) add(new T.BoxGeometry(1.32, 0.8, 0.5), GREEN, px, 0.72, pz);
      const m = new T.Mesh(
        new T.BoxGeometry(1.18, 1.56, 0.12),
        [PINK, PINK, PINK, PINK].map(c => mat(c)).concat([mat('#ffffff', { map: faces[k] }), mat(PURPLE)]),
      );
      m.position.set(px, py, pz);
      m.rotation.x = -0.1;
      g.add(m);
    });
    top = 3.6;
  }
  if (L.id === 'adv') {
    // two posts and a string of glowing lanterns
    for (const d of [-1, 1]) {
      add(new T.CylinderGeometry(0.13, 0.17, 3.6, 12), '#8a6242', d * 2.5, 2.1, -0.5);
      add(new T.SphereGeometry(0.2, 14, 10), YELLOW, d * 2.5, 3.96, -0.5);
    }
    const at = (u: number): Three.Vector3 => new T.Vector3((u - 0.5) * 5, 3.8 - 0.85 * 4 * u * (1 - u), -0.5);
    add(new T.TubeGeometry(new T.CatmullRomCurve3([0, 0.17, 0.33, 0.5, 0.67, 0.83, 1].map(at)), 40, 0.035, 6), '#6d5238', 0, 0, 0);
    [RED, YELLOW, GREEN, BLUE].forEach((c, i) => {
      const q = at((i + 1) / 5),
        lamp = new T.Group();
      lamp.position.copy(q);
      g.add(lamp);
      const body = add(new T.SphereGeometry(0.4, 20, 14), mat(c, { emissive: c, emissiveIntensity: dark ? 0.9 : 0.28 }), 0, -0.55, 0, lamp);
      body.scale.set(1, 0.88, 1);
      add(new T.CylinderGeometry(0.17, 0.17, 0.12, 14), '#f6d56a', 0, -0.2, 0, lamp);
      add(new T.CylinderGeometry(0.17, 0.17, 0.12, 14), '#f6d56a', 0, -0.9, 0, lamp);
      w.rt.push((_, t) => (lamp.rotation.z = calmMotion() ? 0 : Math.sin(t * 1.3 + i) * 0.09));
    });
    // a lantern to carry
    add(new T.CylinderGeometry(0.42, 0.48, 0.16, 20), '#8a6242', 0, 0.42, 1.2);
    add(new T.CylinderGeometry(0.33, 0.33, 0.8, 20), mat('#ffe9a0', { emissive: '#ffd45e', emissiveIntensity: 0.7 }), 0, 0.9, 1.2);
    add(new T.ConeGeometry(0.5, 0.4, 20), '#8a6242', 0, 1.5, 1.2);
    top = 5;
  }
  if (L.id === 'world') {
    add(new T.CylinderGeometry(0.95, 1.25, 0.34, 32), '#b98757', 0, 0.5, 0);
    add(new T.CylinderGeometry(0.16, 0.2, 0.9, 16), '#d9a86c', 0, 1, 0);
    const tilt = new T.Group();
    tilt.position.y = 2.75;
    tilt.rotation.z = -0.38;
    g.add(tilt);
    const ball = add(
      new T.SphereGeometry(1.5, 48, 32),
      mat('#ffffff', { map: earth(T, dark), emissive: dark ? '#223a66' : '#000000' }),
      0,
      0,
      0,
      tilt,
    );
    ball.rotation.y = -1.9;
    const hoop = add(new T.TorusGeometry(1.76, 0.08, 10, 60, Math.PI), '#f2b632', 0, 0, 0, tilt);
    hoop.rotation.z = Math.PI / 2;
    add(new T.SphereGeometry(0.14, 12, 10), '#f2b632', 0, 1.62, 0, tilt);
    w.rt.push(dt => {
      if (!calmMotion()) ball.rotation.y += dt * 0.22;
    });
    top = 5;
  }

  const sign = new T.Sprite(
    new T.SpriteMaterial({
      map: drawn(T, 512, 128, (c, W, H) => {
        c.fillStyle = p.lbl;
        c.beginPath();
        c.roundRect(8, 14, W - 16, H - 28, (H - 28) / 2);
        c.fill();
        c.lineWidth = 9;
        c.strokeStyle = L.c;
        c.stroke();
        c.fillStyle = p.lblFg;
        fitText(c, L.n, W / 2, H / 2, W - 90, 56);
      }),
      transparent: true,
      depthWrite: false,
      depthTest: false,
      fog: false,
    }),
  );
  sign.scale.set(5.2, 1.3, 1);
  sign.position.y = top + 0.6;
  sign.renderOrder = 10;
  w.labels.push(sign);
  g.add(sign);
  return g;
}
