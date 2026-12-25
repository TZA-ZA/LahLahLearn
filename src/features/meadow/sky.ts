/* The sky over every 3D place: a clear dome, a sun or a moon with stars, and a few round clouds far away.
   Nothing hangs in front of the game. */
import type * as Three from 'three';
import { calmMotion } from '../../app/core/theme.js';
import { drawn, type T3 } from './canvas';
import { ball, joined } from './shapes';

export interface SkyWorld {
  T: T3;
  scene: Three.Scene;
  camera: Three.Camera;
  p: { dark: 0 | 1; sky1: number; sky2: number; fog: number; cloud: number; cloudE: number };
}
type Step = (dt: number, t: number) => void;

export function sky(w: SkyWorld, far: number, every: (f: Step) => void): void {
  const { T, p, scene, camera } = w,
    all = new T.Group();
  scene.add(all);

  // the dome: bright at the horizon, deep above
  const dome = new T.SphereGeometry(far, 32, 24),
    at = dome.attributes.position as Three.BufferAttribute,
    high = new T.Color(p.sky1),
    // fresh air at the horizon by day; far things fade into the same colour
    low = p.dark ? new T.Color(p.fog).lerp(new T.Color(p.sky2), 0.35) : new T.Color(p.sky1).lerp(new T.Color('#ffffff'), 0.72),
    c = new T.Color(),
    cols = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const h = Math.max(0, at.getY(i) / far);
    c.copy(low).lerp(high, Math.min(1, h * 1.7));
    cols.set([c.r, c.g, c.b], i * 3);
  }
  scene.background = low;
  scene.fog?.color.copy(low);
  dome.setAttribute('color', new T.BufferAttribute(cols, 3));
  const shell = new T.Mesh(dome, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false, depthWrite: false }));
  shell.renderOrder = -20;
  shell.frustumCulled = false;
  shell.userData = { ns: 1 };
  all.add(shell);

  const light = new T.Sprite(new T.SpriteMaterial({ map: p.dark ? moon(T) : sun(T), transparent: true, depthWrite: false, fog: false }));
  light.position.set(p.dark ? -0.6 : 0.56, 0.42, -0.72).multiplyScalar(far * 0.86);
  light.scale.setScalar(far * (p.dark ? 0.3 : 0.42));
  light.renderOrder = -19;
  all.add(light);

  if (p.dark) {
    const n = 260,
      pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = i * 2.39996,
        e = 0.12 + 1.2 * ((i * 0.618) % 1),
        r = far * 0.92;
      pos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const m = new T.PointsMaterial({
      color: 0xfff4d2,
      size: 2.6,
      sizeAttenuation: false,
      map: dot(T),
      transparent: true,
      depthWrite: false,
      fog: false,
    });
    const stars = new T.Points(g, m);
    stars.renderOrder = -19;
    stars.frustumCulled = false;
    all.add(stars);
    every((_, t) => (m.opacity = calmMotion() ? 0.9 : 0.8 + Math.sin(t * 0.9) * 0.12));
  }

  // clouds like cushions, eleven in all, high enough to leave the places free
  const mat = new T.MeshLambertMaterial({ color: p.cloud, emissive: p.cloudE, emissiveIntensity: p.dark ? 0.8 : 0.42, fog: false }),
    drift = new T.Group();
  for (let k = 0; k < 11; k++) {
    const a = (k / 11) * 6.2832 + ((k * 0.37) % 0.3),
      up = 0.13 + 0.12 * ((k * 0.618) % 1),
      r = far * 0.8,
      s = far * (0.045 + 0.03 * ((k * 0.414) % 1)),
      m = new T.Mesh(cushion(T, k), mat);
    m.position.set(Math.cos(a) * r, up * r, Math.sin(a) * r);
    m.scale.setScalar(s);
    m.rotation.y = -a + Math.PI / 2;
    m.userData = { ns: 1 };
    drift.add(m);
  }
  all.add(drift);
  every(dt => {
    all.position.set(camera.position.x, 0, camera.position.z);
    if (!calmMotion()) drift.rotation.y += dt * 0.004;
  });
}

/** Five round puffs with a flat bottom, as one shape. */
function cushion(T: T3, seed: number): Three.BufferGeometry {
  const rnd = (n: number): number => {
    const v = Math.sin(seed * 57.3 + n * 12.9) * 43758.5;
    return v - Math.floor(v);
  };
  const puffs = [
    [0, 0.28, 1.05],
    [-1.15, 0.05, 0.74],
    [1.2, 0.02, 0.7],
    [-2.05, -0.12, 0.46],
    [2.05, -0.14, 0.44],
  ].map(([x, y, r], i) => ball(T, r! * (0.9 + rnd(i + 9) * 0.25), x! + rnd(i) * 0.2, y!, 0, 18));
  return joined(T, puffs, v => v.set(v.x, Math.max(-0.42, v.y), v.z * 0.8));
}

const glow = (c: CanvasRenderingContext2D, W: number, stops: [number, string][]): void => {
  const g = c.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  c.fillStyle = g;
  c.fillRect(0, 0, W, W);
};
const sun = (T: T3): Three.CanvasTexture =>
  drawn(T, 256, 256, (c, W) =>
    glow(c, W, [
      [0, '#fff6cf'],
      [0.3, '#ffefac'],
      [0.33, 'rgba(255,240,180,.5)'],
      [1, 'rgba(255,240,180,0)'],
    ]),
  );
const dot = (T: T3): Three.CanvasTexture =>
  drawn(T, 32, 32, (c, W) =>
    glow(c, W, [
      [0, '#ffffff'],
      [0.4, '#ffffff'],
      [1, 'rgba(255,255,255,0)'],
    ]),
  );
const moon = (T: T3): Three.CanvasTexture =>
  drawn(T, 256, 256, (c, W) => {
    c.fillStyle = '#ffe7a3';
    c.beginPath();
    c.arc(W / 2, W / 2, 58, 0, 7);
    c.fill();
    c.globalCompositeOperation = 'destination-out';
    c.beginPath();
    c.arc(W / 2 + 28, W / 2 - 15, 50, 0, 7);
    c.fill();
    c.globalCompositeOperation = 'destination-over';
    glow(c, W, [
      [0, 'rgba(255,230,150,.4)'],
      [1, 'rgba(255,230,150,0)'],
    ]);
  });
