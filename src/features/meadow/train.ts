/* The little train goes round the edge of the meadow and stops at two stations. The buddy can ride along. */
import type * as Three from 'three';
import { t } from '../kit/i18n';
import { sayIfOn } from '../kit/app';
import { drawn, ease, fitText, type Island, note, RAILS, type Card, cards, Stand } from './world';

const STOPS = [0, Math.PI];
const FAST = 7.5,
  GAP = 3.15,
  WAIT = 8;

interface Car {
  g: Three.Group;
  wheels: Three.Object3D[];
}

export interface Train {
  step(dt: number, time: number, busy: boolean): void;
  angle(): number;
  riding(): boolean;
}

export function train(w: Island): Train {
  const { T, p } = w,
    s = new Stand(w, 0, 0.0001),
    R = RAILS;
  s.g.rotation.y = 0;
  // rails and sleepers
  const steel = s.mat(p.dark ? '#a9b0d8' : '#9aa5ad', { metalness: 0.5, roughness: 0.35 });
  [-0.55, 0.55].forEach(d => {
    const m = s.flat(new T.TorusGeometry(R + d, 0.055, 6, 220), steel, 0, 0, 0.13);
    m.rotation.x = Math.PI / 2;
  });
  const N = 190,
    ties = new T.InstancedMesh(new T.BoxGeometry(1.75, 0.09, 0.34), s.mat(p.dark ? '#5a4668' : '#a5774f'), N),
    o = new T.Object3D();
  for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.2832;
    o.position.set(Math.cos(a) * R, 0.055, Math.sin(a) * R);
    o.rotation.y = -a;
    o.updateMatrix();
    ties.setMatrixAt(i, o.matrix);
  }
  ties.userData = { ns: 1, rs: 1 };
  s.g.add(ties);

  const wheelGeo = new T.CylinderGeometry(0.3, 0.3, 0.14, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  const car = (build: (g: Three.Group) => void, axles: number[]): Car => {
    const g = new T.Group(),
      wheels: Three.Object3D[] = [];
    s.g.add(g);
    build(g);
    axles.forEach(z =>
      [-0.62, 0.62].forEach(x => {
        const m = s.add(wheelGeo, '#4a4f57', x, 0.44, z, g);
        s.add(new T.CylinderGeometry(0.1, 0.1, 0.18, 12), '#f6d56a', 0, 0, 0, m).rotation.z = Math.PI / 2;
        s.add(new T.BoxGeometry(0.04, 0.44, 0.07), '#8d959e', x > 0 ? 0.09 : -0.09, 0, 0, m);
        wheels.push(m);
      }),
    );
    return { g, wheels };
  };
  const cars: Car[] = [
    car(
      g => {
        s.add(new T.BoxGeometry(1.25, 0.22, 2.5), '#3d5a80', 0, 0.62, 0, g);
        const boiler = s.add(new T.CylinderGeometry(0.52, 0.52, 1.5, 26), '#e8584a', 0, 1.2, 0.42, g);
        boiler.rotation.x = Math.PI / 2;
        const nose = s.add(new T.CylinderGeometry(0.56, 0.56, 0.14, 26), '#f6d56a', 0, 1.2, 1.2, g);
        nose.rotation.x = Math.PI / 2;
        s.add(new T.CylinderGeometry(0.15, 0.12, 0.62, 16), '#3d5a80', 0, 1.95, 0.82, g);
        s.add(new T.CylinderGeometry(0.24, 0.17, 0.2, 16), '#f6d56a', 0, 2.3, 0.82, g);
        s.add(new T.SphereGeometry(0.2, 16, 12), '#f6d56a', 0, 1.76, 0.2, g);
        // the cab
        s.add(new T.BoxGeometry(1.24, 1.1, 0.95), '#e8584a', 0, 1.25, -0.72, g);
        [-0.5, 0.5].forEach(x =>
          [-0.3, -1.12].forEach(z => {
            s.add(new T.CylinderGeometry(0.05, 0.05, 0.7, 8), '#fff3dc', x, 2.1, z, g);
          }),
        );
        const roof = s.add(new T.CylinderGeometry(0.82, 0.82, 1.16, 24, 1, false, -0.95, 1.9), '#3d5a80', 0, 1.8, -0.71, g);
        roof.rotation.x = -Math.PI / 2;
        // a friendly face
        [-0.2, 0.2].forEach(x => {
          s.add(new T.SphereGeometry(0.14, 16, 12), '#ffffff', x, 1.32, 1.24, g);
          s.add(new T.SphereGeometry(0.075, 12, 10), '#25332d', x, 1.32, 1.34, g);
        });
        const smile = s.add(new T.TorusGeometry(0.17, 0.028, 8, 18, Math.PI), '#25332d', 0, 1.1, 1.28, g);
        smile.rotation.z = Math.PI;
        const plow = s.add(new T.CylinderGeometry(0.62, 0.7, 0.3, 4, 1), '#f6d56a', 0, 0.36, 1.16, g);
        plow.rotation.y = Math.PI / 4;
      },
      [-0.75, 0.1, 0.85],
    ),
    ...['#4fa9d8', '#7cc06a', '#f0a63c'].map(colour =>
      car(
        g => {
          s.add(new T.BoxGeometry(1.45, 0.16, 2.4), '#3d5a80', 0, 0.66, 0, g);
          [
            [1.45, 0.62, 0.1, 0, 1.15],
            [1.45, 0.62, 0.1, 0, -1.15],
            [0.1, 0.62, 2.4, 0.68, 0],
            [0.1, 0.62, 2.4, -0.68, 0],
          ].forEach(([a, b, c, x, z]) => s.add(new T.BoxGeometry(a, b, c), colour, x!, 1.02, z!, g));
          s.add(new T.BoxGeometry(1.2, 0.14, 0.5), '#fff3dc', 0, 0.95, -0.62, g);
          const link = s.add(new T.CylinderGeometry(0.05, 0.05, 0.8, 8), '#8d959e', 0, 0.62, 1.5, g);
          link.rotation.x = Math.PI / 2;
        },
        [-0.72, 0.72],
      ),
    ),
  ];

  // stations
  const board = (text: string) =>
    drawn(T, 512, 128, (c, W, H) => {
      c.fillStyle = '#fff6e2';
      c.fillRect(0, 0, W, H);
      c.strokeStyle = '#3d5a80';
      c.lineWidth = 12;
      c.strokeRect(6, 6, W - 12, H - 12);
      c.fillStyle = '#24332c';
      fitText(c, text, W / 2, H / 2, W - 60, 66, 700);
    });
  const names = [t('Sunny station'), t('Moon station')];
  const stations = STOPS.map((a, i) => {
    const st = new Stand(w, Math.cos(a) * (R - 3.1), Math.sin(a) * (R - 3.1));
    st.add(new T.BoxGeometry(8.4, 0.3, 2.5), p.dark ? '#7a7398' : '#e7dcc4', 0, 0.15, -0.35).userData = { ns: 1, rs: 1 };
    st.add(new T.BoxGeometry(8.4, 0.05, 0.3), '#f6d56a', 0, 0.32, -1.4).userData = { ns: 1, rs: 1 };
    [-3.4, 3.4].forEach(x => {
      st.add(new T.CylinderGeometry(0.1, 0.12, 3.1, 10), '#3d5a80', x, 1.75, 0.45);
      st.solid(x, 0.45, 0.55);
    });
    const roof = st.add(new T.BoxGeometry(8.2, 0.16, 2.6), ['#f0a63c', '#7a6fd0'][i]!, 0, 3.35, -0.1);
    roof.rotation.x = 0.1;
    const sign = st.add(
      new T.PlaneGeometry(3.4, 0.85),
      new T.MeshBasicMaterial({ map: board(names[i]!), side: T.DoubleSide }),
      0,
      2.72,
      0.5,
    );
    sign.userData = { ns: 1 };
    st.add(new T.BoxGeometry(2.2, 0.12, 0.55), '#c98a56', 1.4, 0.72, 0.4);
    st.solid(1.4, 0.45, 0.85);
    return st;
  });

  // steam
  const cloud = drawn(T, 64, 64, c => {
    const g = c.createRadialGradient(32, 32, 4, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.6, 'rgba(255,255,255,.7)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const steam = Array.from({ length: 9 }, () => {
    const m = new T.Sprite(new T.SpriteMaterial({ map: cloud, transparent: true, depthWrite: false, opacity: 0 }));
    m.visible = false;
    s.g.add(m);
    return { m, age: 9 };
  });

  let along = -1.2 * R,
    speed = 0,
    stop = 0,
    wait = 0,
    on = false,
    called = false,
    puff = 0,
    turnOf = 0,
    told: 'on' | 'wait' | 'ride' | 'moving' | '' = '';
  const seat = 1;
  const pose = (d: number): { x: number; z: number; a: number; face: number } => {
    const a = d / R;
    return { x: Math.cos(a) * R, z: Math.sin(a) * R, a, face: Math.atan2(-Math.sin(a), Math.cos(a)) };
  };
  /** the first wagon stops in the middle of the platform */
  const toStop = (): number => {
    const target = STOPS[stop]! * R + GAP,
      lap = 2 * Math.PI * R;
    return (((target - along) % lap) + lap) % lap;
  };
  const toot = () => {
    note(587.33, 0.5, 0.12);
    note(739.99, 0.5, 0.1);
    note(587.33, 0.8, 0.12, 0.35);
    note(739.99, 0.8, 0.1, 0.35);
  };
  const off = () => {
    if (!on) return;
    on = false;
    w.carry = null;
    w.letGo = null;
    const q = pose(along - seat * GAP),
      k = (R - 3) / R;
    w.me.position.set(q.x * k, 0, q.z * k);
    told = '';
    cards.set(null);
  };
  const ride = () => {
    on = true;
    told = '';
    toot();
    if (wait > 0) wait = Math.min(wait, 1.6);
    w.letGo = off;
    w.carry = () => {
      const q = pose(along - seat * GAP);
      return { x: q.x, y: 0.62, z: q.z, face: q.face };
    };
  };
  const tell = (k: typeof told, c: Card) => {
    if (told === k) return;
    told = k;
    cards.set(c);
    if (k === 'on') sayIfOn(c.say);
  };

  return {
    angle: () => along / R,
    riding: () => on,
    step(dt, time, busy) {
      if (wait > 0) {
        wait -= dt;
        speed = 0;
        if (wait <= 0) {
          if (!called) stop = (stop + 1) % STOPS.length;
          toot();
        }
      } else {
        const d = toStop(),
          top = called && !on ? FAST * 2.4 : FAST;
        speed = Math.min(top, ease(speed, top, dt, 0.7) + dt * 0.4, Math.sqrt(2 * 2.1 * Math.max(0, d)) + 0.08);
        const go = Math.min(speed * dt, d);
        along += go;
        turnOf += go / 0.3;
        if (d < 0.06) {
          // passengers are not kept waiting
          wait = on ? 2 : WAIT;
          called = false;
        }
      }
      cars.forEach((c, i) => {
        const q = pose(along - i * GAP);
        c.g.position.set(q.x, Math.sin(time * 9 + i) * 0.012 * Math.min(1, speed / 4), q.z);
        c.g.rotation.y = q.face;
        c.wheels.forEach(m => (m.rotation.x = turnOf));
      });
      puff += dt * (0.4 + speed * 0.28);
      if (puff > 1) {
        puff = 0;
        const f = steam.find(q => q.age > 2.2);
        if (f) {
          f.age = 0;
          const q = pose(along);
          f.m.position.set(q.x + Math.sin(q.face) * 0.82, 2.5, q.z + Math.cos(q.face) * 0.82);
          f.m.visible = true;
        }
      }
      steam.forEach(f => {
        if (!f.m.visible) return;
        f.age += dt;
        const k = f.age / 2.2;
        f.m.position.y += dt * 0.9;
        f.m.scale.setScalar(0.5 + k * 1.5);
        f.m.material.opacity = 0.75 * (1 - k);
        if (k >= 1) f.m.visible = false;
      });

      if (on) {
        tell('ride', {
          title: t('All aboard!'),
          say: t('Look out for places on the way.'),
          buttons: [{ label: t('Get off'), act: off, main: true }],
        });
        return;
      }
      const m = w.me.position,
        r = Math.hypot(m.x, m.z);
      // nobody gets run over: the train nudges the buddy off the rails
      for (let i = 0; i < cars.length; i++) {
        const q = cars[i]!.g.position,
          d = Math.hypot(m.x - q.x, m.z - q.z);
        if (d < 1.75 && r > 1) {
          const k = (r + (r < R ? -1 : 1) * (1.75 - d)) / r;
          m.x *= k;
          m.z *= k;
        }
      }
      if (busy) {
        told = '';
        return;
      }
      const seatAt = cars[seat]!.g.position,
        close = Math.hypot(m.x - seatAt.x, m.z - seatAt.z) < 5.2,
        platform = stations.findIndex(st => Math.hypot(m.x - st.x, m.z - st.z) < 5);
      if (close && speed < 3)
        tell('on', {
          title: t('The train is here'),
          say: t('Would you like a ride round the meadow?'),
          buttons: [{ label: t('Get on'), act: ride, main: true, icon: 'play' }],
        });
      else if (platform >= 0)
        tell('wait', {
          title: names[platform]!,
          say: t('The train will come soon.'),
          buttons: [
            {
              label: t('Call the train'),
              act: () => {
                called = true;
                stop = platform;
                wait = Math.min(wait, 0.1);
                toot();
              },
              icon: 'bell',
            },
          ],
        });
      else if (told) {
        told = '';
        cards.set(null);
      }
    },
  };
}
