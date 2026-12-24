/* Bounce park: trampolines that throw the buddy up high, and balloons to pop by colour. */
import { t } from '../kit/i18n';
import { at, cards, ease, type Island, mixed, nameSign, note, pick, type Place, Stand, won } from './world';

const COLOURS: [name: string, hex: string][] = [
  ['red', '#e8483f'],
  ['yellow', '#f8cf3c'],
  ['blue', '#3f86dc'],
  ['green', '#4fb565'],
  ['purple', '#9464cf'],
  ['orange', '#f58a34'],
];
const NETS: [x: number, z: number, r: number][] = [
  [-3.5, 2.6, 1.75],
  [3.5, 2.6, 1.75],
  [0, -2.6, 2.2],
];

export function bouncePark(w: Island, k: number, level: 1 | 2 | 3): Place {
  const { T } = w,
    [x, z] = at(k),
    s = new Stand(w, x, z);
  const nets = NETS.map(([px, pz, r], i) => {
    const colour = ['#ef6f8d', '#f5a63a', '#4fa9d8'][i]!,
      frame = s.add(new T.TorusGeometry(r, 0.16, 10, 44), colour, px, 0.42, pz);
    frame.rotation.x = Math.PI / 2;
    const net = s.add(new T.CylinderGeometry(r - 0.08, r - 0.08, 0.05, 40), s.mat('#33486a', { roughness: 0.9 }), px, 0.4, pz);
    for (let q = 0; q < 6; q++) {
      const a = (q / 6) * 6.283;
      s.add(new T.CylinderGeometry(0.07, 0.07, 0.42, 8), '#eef3f6', px + Math.cos(a) * r, 0.21, pz + Math.sin(a) * r);
    }
    return { px, pz, r, net, dip: 0 };
  });
  const sign = nameSign(w, t('Bounce park'), '#4f8bdc');
  sign.position.set(0, 7.6, -5.4);
  s.g.add(sign);
  // a tall pole with ribbons, so the park is seen from far away
  s.add(new T.CylinderGeometry(0.12, 0.16, 7, 10), '#fff6e6', 0, 3.5, -6.6);
  s.solid(0, -6.6, 0.6);
  const ribbons = COLOURS.map(([, hex], i) => {
    const m = s.add(new T.BoxGeometry(0.34, 0.05, 1.9), hex, 0, 6.4 - i * 0.2, -6.6);
    m.geometry.translate(0, 0, 0.95);
    m.rotation.y = i * 1.05;
    return m;
  });

  const geo = new T.SphereGeometry(0.62, 20, 16),
    knot = new T.ConeGeometry(0.11, 0.16, 10),
    string = new T.CylinderGeometry(0.012, 0.012, 1.1, 4);
  const spots = NETS.flatMap(([px, pz, r], n) =>
    Array.from({ length: 3 }, (_, i) => {
      const a = (i / 3) * 6.283 + n;
      return [px + Math.cos(a) * r * 0.85, 3.3 + ((i + n) % 3) * 0.95, pz + Math.sin(a) * r * 0.85] as const;
    }),
  );
  const balloons = spots.map(([px, y, pz], i) => {
    const g = new T.Group(),
      m = s.mat('#ffffff', { roughness: 0.22 });
    g.position.set(px, y, pz);
    s.g.add(g);
    const ball = s.add(geo, m, 0, 0, 0, g);
    ball.scale.y = 1.16;
    const kn = s.add(knot, m, 0, -0.76, 0, g);
    kn.rotation.x = Math.PI;
    s.add(string, '#ffffff', 0, -1.35, 0, g);
    return { g, m, y, c: 0, there: true, pop: 0, ph: i * 1.7 };
  });

  let want = 0,
    left = 0,
    done = false,
    star = false;
  const begin = () => {
    const use = mixed(COLOURS.map((_, i) => i)).slice(0, level === 1 ? 3 : level === 2 ? 4 : 5);
    want = use[0]!;
    const n = level + 2,
      list = mixed([...Array<number>(n).fill(want), ...Array.from({ length: balloons.length - n }, () => pick(use.slice(1)))]);
    balloons.forEach((b, i) => {
      b.c = list[i]!;
      b.there = true;
      b.pop = 0;
      b.g.visible = true;
      b.m.color.set(COLOURS[b.c]![1]);
      b.m.emissive.set(w.p.dark ? COLOURS[b.c]![1] : '#000000');
      b.m.emissiveIntensity = 0.35;
    });
    left = n;
    done = false;
  };
  begin();
  const show = () => {
    const [name, hex] = COLOURS[want]!;
    if (done)
      cards.set({
        title: star ? t('Pop! +1 star') : t('Pop!'),
        say: t('You found all of that colour.'),
        buttons: [{ label: t('New balloons'), act: () => (begin(), show()), main: true, icon: 'play' }],
      });
    else
      cards.set({
        title: t('Pop the {colour} balloons', { colour: t(name) }),
        say: t('Step on a trampoline and jump into them.'),
        marks: Array.from({ length: level + 2 }, (_, i) => ({ on: i < level + 2 - left, colour: hex })),
      });
  };

  let here = false,
    was = 0;
  return {
    id: 'bounce',
    name: t('Bounce park'),
    x,
    z,
    reach: 11,
    colour: '#4f8bdc',
    step(dt, time, near) {
      if (near !== here) {
        here = near;
        if (near) show();
      }
      ribbons.forEach((r, i) => (r.rotation.x = Math.sin(time * 1.7 + i) * 0.13));
      if (near) {
        const [lx, lz] = s.local(),
          y = w.me.position.y;
        nets.forEach(n => {
          n.dip = Math.max(0, n.dip - dt * 3);
          n.net.position.y = 0.4 - n.dip * 0.24;
          if (y < 0.12 && Math.hypot(n.px - lx, n.pz - lz) < n.r - 0.1) {
            // softer the first time, then higher and higher
            was = Math.min(3, was + 1);
            n.dip = 1;
            w.hop(12.5 + was * 1.7);
            note(150 + was * 60, 0.35, 0.16);
          }
        });
        if (y < 0.05 && !nets.some(n => Math.hypot(n.px - lx, n.pz - lz) < n.r)) was = 0;
        for (const b of balloons)
          if (b.there && Math.hypot(b.g.position.x - lx, b.g.position.z - lz) < 1.35 && Math.abs(b.g.position.y - y - 0.9) < 1.15) {
            if (b.c === want && !done) {
              b.there = false;
              b.pop = 1;
              left--;
              note(880, 0.09, 0.24);
              note(1320, 0.2, 0.14, 0.05);
              if (!left) {
                done = true;
                star = won('bounce');
              }
              show();
            } else b.ph += dt * 9;
          }
      }
      balloons.forEach(b => {
        b.g.position.y = b.y + Math.sin(time * 1.1 + b.ph) * 0.16;
        b.g.rotation.z = Math.sin(time * 0.9 + b.ph) * 0.07;
        if (b.pop > 0) {
          b.pop = Math.max(0, b.pop - dt * 5);
          b.g.scale.setScalar(1 + (1 - b.pop) * 0.7);
          if (!b.pop) b.g.visible = false;
        } else b.g.scale.setScalar(ease(b.g.scale.x, 1, dt, 6));
      });
    },
  };
}
