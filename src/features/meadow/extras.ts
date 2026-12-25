/* The photo corner, signposts at the crossroads, and rabbits and birds that live in the meadow. */
import type * as Three from 'three';
import { t } from '../kit/i18n';
import { free } from './ground';
import { angleOf, cards, drawn, ease, EDGE, type Eye, fitText, type Island, type Place, ROAD, Stand } from './world';

export function photoCorner(w: Island, shoot: (eye: Eye) => void): Place {
  const { T } = w,
    x = 0,
    z = 50.5,
    s = new Stand(w, x, z),
    gold = '#f0b648';
  // a big picture frame to stand in
  [
    [6.4, 0.42, 0, 4.7],
    [6.4, 0.42, 0, 0.32],
  ].forEach(([a, b, px, y]) => s.add(new T.BoxGeometry(a, b, 0.32), gold, px!, y!, -1.6));
  [-3, 3].forEach(px => {
    s.add(new T.BoxGeometry(0.42, 4.6, 0.32), gold, px, 2.5, -1.6);
    s.solid(px, -1.6, 0.6);
  });
  const cols = ['#ef7f9e', '#ffffff', '#7fc4e8', '#f7cf62'];
  [
    [-3, 4.7],
    [3, 4.7],
    [-3, 0.45],
    [3, 0.45],
  ].forEach(([px, y], i) => {
    for (let q = 0; q < 6; q++) {
      const a = (q / 6) * 6.2832,
        m = s.add(new T.SphereGeometry(0.21, 12, 10), cols[i]!, px! + Math.cos(a) * 0.27, y! + Math.sin(a) * 0.27, -1.36);
      m.scale.z = 0.45;
    }
    s.add(new T.SphereGeometry(0.17, 12, 10), '#f6d56a', px!, y!, -1.28);
  });
  // the camera on three legs, beside the path and turned to the frame
  const cam = new T.Group();
  cam.position.set(3.7, 0, 3.6);
  cam.rotation.y = Math.atan2(3.7, 4.2);
  s.g.add(cam);
  [0, 2.1, 4.2].forEach(a => {
    const leg = s.add(new T.CylinderGeometry(0.05, 0.06, 1.75, 8), '#7a5a40', Math.sin(a) * 0.36, 0.84, Math.cos(a) * 0.36, cam);
    leg.rotation.set(-Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4);
  });
  s.add(new T.BoxGeometry(1.05, 0.72, 0.6), '#3b4a5c', 0, 1.98, 0, cam);
  const lens = s.add(new T.CylinderGeometry(0.26, 0.3, 0.36, 24), '#22303c', 0, 1.98, -0.4, cam);
  lens.rotation.x = Math.PI / 2;
  const glass = s.add(new T.CylinderGeometry(0.19, 0.19, 0.05, 24), '#8fd0ee', 0, 1.98, -0.59, cam);
  glass.rotation.x = Math.PI / 2;
  s.add(new T.BoxGeometry(0.3, 0.2, 0.3), '#e8584a', -0.26, 2.42, 0, cam);
  s.solid(3.7, 3.6, 0.9);
  const bulb = s.add(
    new T.SphereGeometry(0.11, 12, 10),
    s.mat('#fff2b8', { emissive: new T.Color('#ffd95a'), emissiveIntensity: 0.4 }),
    0.34,
    2.4,
    -0.1,
    cam,
  );
  // the picture looks straight through the frame; `wide` is how much the screen shows from side to side
  const take = (): void => {
    const far = Math.max(7.4, 3.5 / (Math.tan(0.454) * (innerWidth / innerHeight))) - 1.6,
      [ex, ez] = s.world(0, far),
      [tx, tz] = s.world(0, -1.6);
    shoot({ x: ex, y: 2.6, z: ez, tx, ty: 2.3, tz });
  };
  const [fx, fz] = s.world(0, -0.7);
  let smile = -1;
  let here = false;
  return {
    id: 'photo',
    name: t('Photo corner'),
    x,
    z,
    reach: 5.4,
    colour: '#f0b648',
    at: [fx, fz],
    step(dt, time, near) {
      // first into the frame, then a short moment to smile
      if (smile >= 0) {
        if (!near) smile = -1;
        else if (Math.hypot(w.me.position.x - fx, w.me.position.z - fz) < 1.3 && (smile -= dt) < 0) {
          smile = -1;
          take();
        }
      }
      (bulb.material as Three.MeshStandardMaterial).emissiveIntensity = 0.4 + (near ? Math.max(0, Math.sin(time * 4)) * 0.8 : 0);
      if (near === here) return;
      here = near;
      if (near)
        cards.set({
          title: t('Photo corner'),
          say: t('Stand in the frame. Friends fit in too.'),
          buttons: [
            {
              label: t('Take a picture'),
              act: () => {
                if (Math.hypot(w.me.position.x - fx, w.me.position.z - fz) > 1) w.walk(fx, fz);
                smile = 0.45;
              },
              main: true,
              icon: 'eye',
            },
          ],
        });
    },
  };
}

/** Boards at the four crossroads that point to the nearest places. */
export function signposts(w: Island, places: Place[]): void {
  const { T } = w;
  for (let i = 0; i < 4; i++) {
    const a = i * 1.5708 + 0.075,
      s = new Stand(w, Math.cos(a) * (ROAD + 2.6), Math.sin(a) * (ROAD + 2.6));
    s.add(new T.CylinderGeometry(0.11, 0.14, 3.2, 10), w.p.trunk, 0, 1.6, 0);
    s.solid(0, 0, 0.5);
    s.add(new T.SphereGeometry(0.2, 14, 10), '#f0b648', 0, 3.25, 0);
    const near = places
      .map(p => ({ p, d: Math.hypot(p.x - s.x, p.z - s.z) }))
      .sort((q, r) => q.d - r.d)
      .slice(0, 2);
    near.forEach(({ p }, q) => {
      const [lx] = s.from(p.x, p.z),
        right = lx > 0;
      const face = drawn(T, 512, 128, (c, W, H) => {
        c.fillStyle = '#fff4db';
        c.fillRect(0, 0, W, H);
        c.fillStyle = p.colour;
        if (right) c.fillRect(W - 26, 0, 26, H);
        else c.fillRect(0, 0, 26, H);
        c.fillStyle = '#2a3831';
        fitText(c, right ? p.name + '  ›' : '‹  ' + p.name, W / 2, H / 2, W - 80, 60, 700);
      });
      const m = s.add(new T.BoxGeometry(2.7, 0.66, 0.1), '#fff4db', right ? 1.05 : -1.05, 2.65 - q * 0.86, 0.12);
      const mats = [m.material, m.material, m.material, m.material].flat() as Three.Material[];
      m.material = [...mats, new T.MeshBasicMaterial({ map: face }), mats[0]!];
      m.rotation.y = right ? -0.14 : 0.14;
    });
  }
}

interface Rabbit {
  g: Three.Group;
  ears: Three.Object3D[];
  x: number;
  z: number;
  a: number;
  hop: number;
  rest: number;
}
interface Bird {
  g: Three.Group;
  wings: Three.Object3D[];
  x: number;
  z: number;
  up: number;
  to: [number, number] | null;
  peck: number;
}
const somewhere = (from: number, to: number): [number, number] => {
  for (let i = 0; i < 60; i++) {
    const a = Math.random() * 6.2832,
      r = from + Math.random() * (to - from),
      x = Math.cos(a) * r,
      z = Math.sin(a) * r;
    if (free(x, z, 0.8)) return [x, z];
  }
  return [27, 8];
};

export function wildlife(w: Island): (dt: number, t: number, calm: boolean) => void {
  const { T } = w,
    s = new Stand(w, 0, 0.0001);
  s.g.rotation.y = 0;
  const fur = ['#e9d3b4', '#cfae8a', '#f6efe4', '#a98d76'];
  const rabbits: Rabbit[] = Array.from({ length: 7 }, (_, i) => {
    const g = new T.Group(),
      c = fur[i % 4]!,
      ball = (r: number, k: string, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1) => {
        const m = s.add(new T.SphereGeometry(r, 16, 12), k, x, y, z, g);
        m.scale.set(sx, sy, sz);
        return m;
      };
    s.g.add(g);
    ball(0.3, c, 0, 0.3, -0.05, 0.95, 0.95, 1.2);
    ball(0.2, c, 0, 0.55, 0.3, 1, 1, 1.05);
    ball(0.12, '#ffffff', 0, 0.34, -0.42);
    [-0.09, 0.09].forEach(x => ball(0.032, '#2b2522', x * 1.5, 0.6, 0.45));
    ball(0.03, '#e88a94', 0, 0.54, 0.51);
    const ears = [-0.08, 0.08].map(x => {
      const e = new T.Group();
      e.position.set(x, 0.68, 0.24);
      g.add(e);
      const m = s.add(new T.SphereGeometry(0.07, 12, 10), c, 0, 0.2, 0, e);
      m.scale.set(0.8, 3, 0.5);
      return e;
    });
    const [x, z] = somewhere(24, EDGE - 8);
    return { g, ears, x, z, a: Math.random() * 6.28, hop: 0, rest: Math.random() * 5 };
  });
  const feathers = ['#5fa8e0', '#ef7f6b', '#f4c64e'];
  const birds: Bird[] = Array.from({ length: 6 }, (_, i) => {
    const g = new T.Group(),
      c = feathers[i % 3]!;
    s.g.add(g);
    const body = s.add(new T.SphereGeometry(0.17, 14, 12), c, 0, 0.24, 0, g);
    body.scale.set(0.9, 0.95, 1.25);
    s.add(new T.SphereGeometry(0.12, 12, 10), c, 0, 0.42, 0.14, g);
    s.add(new T.SphereGeometry(0.11, 12, 10), '#fff6e8', 0, 0.2, 0.09, g);
    const beak = s.add(new T.ConeGeometry(0.035, 0.11, 8), '#f0a63c', 0, 0.41, 0.29, g);
    beak.rotation.x = Math.PI / 2;
    [-0.055, 0.055].forEach(x => s.add(new T.SphereGeometry(0.02, 8, 6), '#22302a', x, 0.45, 0.235, g));
    const tail = s.add(new T.BoxGeometry(0.1, 0.03, 0.24), c, 0, 0.26, -0.28, g);
    tail.rotation.x = 0.3;
    const wings = [-1, 1].map(d => {
      const p = new T.Group();
      p.position.set(0.13 * d, 0.3, 0);
      g.add(p);
      const m = s.add(new T.SphereGeometry(0.15, 12, 8), c, 0.11 * d, 0, -0.02, p);
      m.scale.set(1, 0.16, 0.75);
      return p;
    });
    const [x, z] = somewhere(23, EDGE - 6);
    g.position.set(x, 0, z);
    g.rotation.y = i;
    return { g, wings, x, z, up: 0, to: null, peck: Math.random() * 5 };
  });
  return (dt, time, calm) => {
    const m = w.me.position;
    for (const r of rabbits) {
      const dx = r.x - m.x,
        dz = r.z - m.z,
        d = Math.hypot(dx, dz);
      r.g.visible = d < 60;
      if (d > 60) continue;
      const scared = d < 4.4;
      if (r.hop <= 0) {
        r.rest -= dt;
        if (scared || r.rest < 0) {
          r.a = scared ? Math.atan2(dx, dz) + (Math.random() - 0.5) * 0.9 : r.a + (Math.random() - 0.5) * 2.2;
          const nx = r.x + Math.sin(r.a) * 1.7,
            nz = r.z + Math.cos(r.a) * 1.7;
          if (free(nx, nz, 0.4) || scared) r.hop = 1;
          else r.a += 2.4;
          r.rest = scared ? 0 : Math.random() < 0.55 ? 0.12 : 1.5 + Math.random() * 5;
        }
      } else {
        const v = (scared ? 5 : 2.6) * dt;
        r.x += Math.sin(r.a) * v;
        r.z += Math.cos(r.a) * v;
        const R = Math.hypot(r.x, r.z);
        if (R > EDGE - 5) {
          r.x *= (EDGE - 5) / R;
          r.z *= (EDGE - 5) / R;
          r.a += 2.6;
        }
        r.hop -= dt * (scared ? 3.6 : 2.4);
      }
      r.g.position.set(r.x, Math.sin(Math.max(0, r.hop) * Math.PI) * 0.42, r.z);
      const turn = r.a - r.g.rotation.y;
      r.g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10);
      r.ears.forEach(
        (e, i) => (e.rotation.x = ease(e.rotation.x, r.hop > 0 ? -0.8 : Math.sin(time * 1.3 + r.rest + i) > 0.95 ? 0.35 : -0.08, dt, 10)),
      );
    }
    for (const b of birds) {
      const d = Math.hypot(b.x - m.x, b.z - m.z);
      b.g.visible = d < 60;
      if (d > 60) continue;
      if (!b.to && d < 5.5) b.to = somewhere(23, EDGE - 6);
      if (b.to) {
        const dx = b.to[0] - b.x,
          dz = b.to[1] - b.z,
          far = Math.hypot(dx, dz),
          v = Math.min(far, 7.5 * dt);
        b.x += (dx / (far || 1)) * v;
        b.z += (dz / (far || 1)) * v;
        b.up = ease(b.up, far > 7 ? 4.6 : 0, dt, far > 7 ? 1.8 : 1.5);
        const turn = Math.atan2(dx, dz) - b.g.rotation.y;
        b.g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 6);
        if (far < 0.3 && b.up < 0.12) {
          b.to = null;
          b.up = 0;
        }
      }
      const fly = b.up > 0.1;
      b.wings.forEach((p, i) => (p.rotation.z = (i ? 1 : -1) * (fly ? (calm ? 0.2 : Math.sin(time * 26) * 0.95) : -1.25)));
      b.peck -= dt;
      const down = !fly && b.peck < 0.5;
      if (b.peck < 0) b.peck = 1.5 + Math.random() * 5;
      b.g.rotation.x = ease(b.g.rotation.x, down ? 0.65 : 0, dt, 14);
      b.g.position.set(b.x, b.up, b.z);
    }
  };
}

/** Small marks for the map. */
export const spokes = (): [number, number][] =>
  Array.from({ length: 8 }, (_, i) => [Math.cos(angleOf(i)) * ROAD, Math.sin(angleOf(i)) * ROAD]);
