/* The things that stand on the table of the small 3D games. Every one stands on the ground at height 0. */
import type * as Three from 'three';
import { drawn, fitText, type T3 } from '../meadow/canvas';
import { ball, joined } from '../meadow/shapes';
import type { Sized, Solid } from './rounds';

const mat = (T: T3, c: string, o: Three.MeshStandardMaterialParameters = {}): Three.MeshStandardMaterial =>
  new T.MeshStandardMaterial({ color: c, roughness: 0.46, metalness: 0.02, ...o });
const mesh = (T: T3, g: Three.Group, geo: Three.BufferGeometry, m: Three.Material, x = 0, y = 0, z = 0): Three.Mesh => {
  const o = new T.Mesh(geo, m);
  o.position.set(x, y, z);
  g.add(o);
  return o;
};

function apple(T: T3): Three.Group {
  const g = new T.Group(),
    geo = new T.SphereGeometry(0.62, 36, 28),
    at = geo.attributes.position as Three.BufferAttribute;
  // a dent at the top and a small one below
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i),
      y = at.getY(i),
      z = at.getZ(i),
      r = x * x + z * z;
    at.setY(i, y * 0.93 - Math.sign(y) * (y > 0 ? 0.2 : 0.1) * Math.exp(-r / 0.045));
    const k = 1 + 0.05 * (y / 0.62);
    at.setX(i, x * k);
    at.setZ(i, z * k);
  }
  geo.computeVertexNormals();
  mesh(T, g, geo, mat(T, '#e24b3f', { roughness: 0.32 }), 0, 0.56, 0);
  mesh(T, g, new T.CylinderGeometry(0.035, 0.05, 0.3, 10), mat(T, '#7a5230'), 0, 1.06, 0).rotation.z = -0.15;
  const leaf = mesh(T, g, new T.SphereGeometry(0.19, 18, 12), mat(T, '#5db45f'), 0.2, 1.13, 0);
  leaf.scale.set(1.3, 0.3, 0.75);
  leaf.rotation.z = 0.42;
  return g;
}
export const starShape = (T: T3, r: number, inner = 0.5): Three.Shape => {
  const s = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 + Math.PI / 2,
      q = i % 2 ? r * inner : r;
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
  }
  s.closePath();
  return s;
};
function star(T: T3): Three.Group {
  const g = new T.Group(),
    geo = new T.ExtrudeGeometry(starShape(T, 0.6, 0.55), {
      depth: 0.2,
      bevelEnabled: true,
      bevelSize: 0.13,
      bevelThickness: 0.13,
      bevelSegments: 6,
    });
  geo.translate(0, 0, -0.1);
  mesh(T, g, geo, mat(T, '#ffc937', { roughness: 0.35 }), 0, 0.7, 0).rotation.x = -0.12;
  return g;
}
function beachBall(T: T3): Three.Group {
  const g = new T.Group(),
    map = drawn(T, 256, 128, (c, W, H) =>
      ['#e8584a', '#ffffff', '#4a90dc', '#ffffff', '#ffc937', '#ffffff'].forEach((q, i) => {
        c.fillStyle = q;
        c.fillRect((i * W) / 6, 0, W / 6 + 1, H);
      }),
    ),
    m = mesh(T, g, new T.SphereGeometry(0.62, 36, 26), mat(T, '#ffffff', { map, roughness: 0.3 }), 0, 0.62, 0);
  m.rotation.set(0.5, 0.4, 0.3);
  return g;
}
function tree(T: T3): Three.Group {
  const g = new T.Group();
  mesh(T, g, new T.CylinderGeometry(0.13, 0.21, 0.9, 14), mat(T, '#94633d', { roughness: 0.8 }), 0, 0.45, 0);
  const crown = joined(T, [
    ball(T, 0.62, 0, 1.36, 0, 24),
    ball(T, 0.4, 0.42, 1.1, 0.14, 18),
    ball(T, 0.42, -0.4, 1.14, -0.1, 18),
    ball(T, 0.36, 0.05, 1.06, 0.4, 18),
  ]);
  mesh(T, g, crown, mat(T, '#5cbb72', { roughness: 0.75 }));
  return g;
}
function box(T: T3): Three.Group {
  const g = new T.Group();
  mesh(T, g, new T.BoxGeometry(1.1, 0.86, 1), mat(T, '#cf9a62', { roughness: 0.8 }), 0, 0.43, 0);
  mesh(T, g, new T.BoxGeometry(1.16, 0.2, 1.06), mat(T, '#dba974', { roughness: 0.8 }), 0, 0.94, 0);
  mesh(T, g, new T.BoxGeometry(0.2, 1.06, 1.08), mat(T, '#e8584a'), 0, 0.52, 0);
  for (const d of [-1, 1]) {
    const bow = mesh(T, g, new T.TorusGeometry(0.15, 0.06, 10, 24), mat(T, '#e8584a'), d * 0.17, 1.14, 0);
    bow.scale.set(1.2, 0.8, 1);
    bow.rotation.z = d * 0.4;
  }
  return g;
}
export const TOY: Record<Sized, (T: T3) => Three.Group> = { apple, star, ball: beachBall, tree, box };

export function solid(T: T3, kind: Solid, colour: string): Three.Group {
  const g = new T.Group(),
    [geo, y] = (
      {
        cube: () => [new T.BoxGeometry(1.2, 1.2, 1.2), 0.6],
        sphere: () => [new T.SphereGeometry(0.72, 40, 28), 0.72],
        cone: () => [new T.ConeGeometry(0.74, 1.5, 44), 0.75],
        cylinder: () => [new T.CylinderGeometry(0.6, 0.6, 1.3, 44), 0.65],
        ring: () => [new T.TorusGeometry(0.52, 0.22, 22, 52), 0.74],
        pyramid: () => [new T.ConeGeometry(0.95, 1.35, 4).rotateY(Math.PI / 4), 0.675],
      } as Record<Solid, () => [Three.BufferGeometry, number]>
    )[kind]();
  mesh(T, g, geo, mat(T, colour, { roughness: 0.4, flatShading: kind === 'pyramid' }), 0, y, 0);
  return g;
}

export function balloon(T: T3, colour: string): Three.Group {
  const g = new T.Group(),
    m = mat(T, colour, { roughness: 0.22 }),
    body = mesh(T, g, new T.SphereGeometry(0.66, 34, 26), m, 0, 1.75, 0);
  body.scale.y = 1.16;
  mesh(T, g, new T.ConeGeometry(0.11, 0.18, 12), m, 0, 0.92, 0);
  mesh(T, g, new T.CylinderGeometry(0.014, 0.014, 0.8, 6), new T.MeshBasicMaterial({ color: '#7d8a90' }), 0, 0.46, 0);
  mesh(T, g, new T.SphereGeometry(0.13, 14, 10), mat(T, '#94633d'), 0, 0.1, 0);
  return g;
}

/** A soft wooden block with a letter on the front and on top. */
export function block(T: T3, letter: string, colour: string, faint = false): Three.Group {
  const g = new T.Group(),
    s = new T.Shape(),
    a = 0.34;
  s.moveTo(-a, -a);
  s.lineTo(a, -a);
  s.lineTo(a, a);
  s.lineTo(-a, a);
  const geo = new T.ExtrudeGeometry(s, { depth: 0.68, bevelEnabled: true, bevelSize: 0.15, bevelThickness: 0.15, bevelSegments: 5 });
  geo.translate(0, 0, -0.34);
  mesh(T, g, geo, mat(T, colour, { roughness: 0.6, transparent: faint, opacity: faint ? 0.28 : 1 }), 0, 0.49, 0);
  const map = drawn(T, 128, 128, (c, W, H) => {
      c.fillStyle = faint ? '#6b5b3a' : '#ffffff';
      fitText(c, letter, W / 2, H / 2, W * 0.9, 112, 700);
    }),
    face = (): Three.MeshBasicMaterial => new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false });
  const front = mesh(T, g, new T.PlaneGeometry(0.82, 0.82), face(), 0, 0.5, 0.497);
  front.userData.flat = true;
  const top = mesh(T, g, new T.PlaneGeometry(0.82, 0.82), face(), 0, 0.987, 0);
  top.rotation.x = -Math.PI / 2;
  top.userData.flat = true;
  return g;
}

/** An empty place for a block. */
export function slot(T: T3, dark: boolean): Three.Group {
  const g = new T.Group(),
    m = mesh(T, g, new T.BoxGeometry(1, 0.05, 1), mat(T, dark ? '#5a51a3' : '#d8bd82', { roughness: 0.9 }), 0, 0.02, 0);
  m.userData.flat = true;
  return g;
}

export function bubble(T: T3, n: number, colour: string): Three.Group {
  const g = new T.Group(),
    m = mesh(T, g, new T.SphereGeometry(0.6, 32, 24), mat(T, colour, { roughness: 0.1, transparent: true, opacity: 0.78 }), 0, 0.95, 0),
    face = new T.Sprite(
      new T.SpriteMaterial({
        map: drawn(T, 128, 128, (c, W, H) => {
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(W / 2, H / 2, W / 2 - 4, 0, 7);
          c.fill();
          c.fillStyle = '#1f2b22';
          fitText(c, String(n), W / 2, H / 2, W * 0.8, 88, 700);
        }),
        transparent: true,
        depthTest: false,
        fog: false,
      }),
    );
  m.renderOrder = 2;
  face.position.y = 0.95;
  face.scale.set(0.74, 0.74, 1);
  face.renderOrder = 4;
  g.add(face);
  return g;
}

const pictures = new Map<string, Promise<HTMLImageElement>>();
const load = (src: string): Promise<HTMLImageElement> => {
  let p = pictures.get(src);
  if (!p) {
    p = new Promise((ok, no) => {
      const i = new Image();
      i.onload = () => ok(i);
      i.onerror = () => {
        pictures.delete(src);
        no(new Error(src));
      };
      i.src = src;
    });
    pictures.set(src, p);
  }
  return p;
};
/** One of the app's soft pictures, standing on the table. With `shade` only its outline is seen until `light()` is called. */
export function picture(T: T3, src: string, size = 1.7, shade: string | false = false): { g: Three.Group; light(): void } {
  const g = new T.Group(),
    m = new T.SpriteMaterial({ transparent: true, depthWrite: false, fog: false, opacity: 0 }),
    s = new T.Sprite(m);
  s.center.set(0.5, 0.07);
  s.scale.set(size, size, 1);
  g.add(s);
  const under = new T.Mesh(
    new T.PlaneGeometry(size * 0.9, size * 0.5),
    new T.MeshBasicMaterial({
      map: drawn(T, 64, 64, (c, W) => {
        const q = c.createRadialGradient(W / 2, W / 2, 2, W / 2, W / 2, W / 2);
        q.addColorStop(0, 'rgba(40,40,60,.42)');
        q.addColorStop(1, 'rgba(40,40,60,0)');
        c.fillStyle = q;
        c.fillRect(0, 0, W, W);
      }),
      transparent: true,
      depthWrite: false,
    }),
  );
  under.rotation.x = -Math.PI / 2;
  under.position.y = 0.012;
  under.userData.flat = true;
  g.add(under);
  let img: HTMLImageElement | null = null;
  const paint = (dark: string | false): void => {
    if (!img) return;
    m.map?.dispose();
    m.map = drawn(T, 256, 256, (c, W) => {
      c.drawImage(img!, 0, 0, W, W);
      if (!dark) return;
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = dark;
      c.fillRect(0, 0, W, W);
    });
    m.opacity = 1;
    m.needsUpdate = true;
  };
  void load(src).then(
    i => {
      img = i;
      paint(shade);
    },
    () => undefined,
  );
  return { g, light: () => paint(false) };
}

export function arrow(T: T3, way: 'up' | 'down', colour: string): Three.Group {
  const g = new T.Group(),
    s = new T.Shape();
  [
    [0, 0.72],
    [0.6, 0.1],
    [0.26, 0.1],
    [0.26, -0.62],
    [-0.26, -0.62],
    [-0.26, 0.1],
    [-0.6, 0.1],
  ].forEach(([x, y], i) => s[i ? 'lineTo' : 'moveTo'](x!, y!));
  const geo = new T.ExtrudeGeometry(s, { depth: 0.2, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 4 });
  geo.translate(0, 0, -0.1);
  const m = mesh(T, g, geo, mat(T, colour), 0, 0.84, 0);
  if (way === 'down') m.rotation.z = Math.PI;
  return g;
}

/** A low round stand. */
export function stand(T: T3, dark: boolean, r = 0.86): Three.Group {
  const g = new T.Group();
  mesh(T, g, new T.CylinderGeometry(r, r + 0.07, 0.2, 40), mat(T, dark ? '#6e64c4' : '#ffffff', { roughness: 0.75 }), 0, 0.1, 0);
  return g;
}
