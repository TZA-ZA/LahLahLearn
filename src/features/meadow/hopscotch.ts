/* Hopscotch: hop on the numbers in order. Older children count in twos, fives or tens. */
import { t } from '../kit/i18n';
import { sayIfOn } from '../kit/app';
import { at, cards, ease, type Island, nameSign, nope, note, pick, type Place, slab, Stand, tileTop, Tiles, won } from './world';

const SPOTS: [x: number, z: number][] = [
  [0, 5.6],
  [-1.15, 3.35],
  [1.15, 3.35],
  [0, 1.1],
  [-1.15, -1.15],
  [1.15, -1.15],
  [0, -3.4],
  [-1.15, -5.65],
  [1.15, -5.65],
  [0, -7.9],
];
const COLOURS = ['#f49a7e', '#f7cf62', '#8fcf8a', '#7fc4e8', '#c6a6ea'];

export function hopscotch(w: Island, k: number, level: 1 | 2 | 3): Place {
  const { T } = w,
    [x, z] = at(k),
    s = new Stand(w, x, z);
  const geo = slab(T, 2.05, 2.05, 0.26, 0.26),
    spots = SPOTS.map(([px, pz]) => ({ x: px, z: pz + 0.6, turn: 0, w: 2.1, d: 2.1 }));
  const tiles = spots.map((q, i) => {
    const colour = COLOURS[i % 5]!,
      m = s.mat(colour, { emissive: new T.Color(colour), emissiveIntensity: w.p.dark ? 0.3 : 0 }),
      body = s.add(geo, m, q.x, 0, q.z),
      face = new T.MeshBasicMaterial({ color: 0xffffff }),
      top = s.add(new T.PlaneGeometry(1.45, 1.45), face, q.x, 0.275, q.z);
    top.rotation.x = -Math.PI / 2;
    top.userData = { ns: 1 };
    return { m, body, top, face, colour, light: 0, shake: 0, n: 0 };
  });

  // a snail shows where to start, a flag where it ends
  const pole = s.add(new T.CylinderGeometry(0.07, 0.07, 3.4, 8), '#fff6e0', 2.9, 1.7, -7.6);
  s.solid(2.9, -7.6, 0.5);
  const flag = s.add(new T.PlaneGeometry(1.5, 0.9, 6, 1), s.mat('#ef6f5a', { side: T.DoubleSide }), 3.7, 2.9, -7.6);
  pole.castShadow = true;
  const shell = s.add(new T.TorusGeometry(0.36, 0.2, 10, 22), '#e89a5e', -2.3, 0.62, 6.4);
  s.add(new T.SphereGeometry(0.24, 14, 12), '#d98348', 0, 0, 0, shell);
  const body = s.add(new T.CylinderGeometry(0.2, 0.2, 1.3, 12), '#f6d9a8', -2, 0.22, 6.4);
  body.rotation.z = Math.PI / 2;
  s.add(new T.SphereGeometry(0.26, 14, 12), '#f6d9a8', -1.35, 0.5, 6.4);
  [-0.09, 0.09].forEach(d => {
    s.add(new T.CylinderGeometry(0.025, 0.025, 0.34, 6), '#f6d9a8', -1.25, 0.82, 6.4 + d);
    s.add(new T.SphereGeometry(0.06, 8, 8), '#33443c', -1.25, 1, 6.4 + d);
  });
  s.solid(-2.1, 6.4, 1);
  const sign = nameSign(w, t('Hopscotch'), '#f0a63c');
  sign.position.set(0, 4.4, -8);
  s.g.add(sign);

  let step = 1,
    order: number[] = [],
    turn = 0,
    done = false,
    star = false;
  const paint = () => {
    order.forEach((n, i) => {
      const o = tiles[i]!;
      o.n = n;
      o.face.map?.dispose();
      o.face.map = tileTop(T, String(n), o.colour, '#2b3a33', n > 99 ? 104 : 150);
      o.face.needsUpdate = true;
    });
  };
  const begin = () => {
    step = level === 1 ? 1 : level === 2 ? pick([1, 1, 2]) : pick([2, 5, 10]);
    const n = SPOTS.map((_, i) => (i + 1) * step);
    // the two tiles that lie side by side may be swapped
    for (const [a, b] of [
      [1, 2],
      [4, 5],
      [7, 8],
    ] as const)
      if (level > 1 && Math.random() < 0.6) [n[a], n[b]] = [n[b]!, n[a]!];
    order = n;
    turn = 0;
    done = false;
    paint();
  };
  begin();
  const want = () => (turn + 1) * step;
  const show = () => {
    if (done)
      cards.set({
        title: star ? t('All ten! +1 star') : t('All ten!'),
        say: t('You hopped through every number.'),
        buttons: [{ label: t('Hop again'), act: () => (begin(), show()), main: true, icon: 'play' }],
      });
    else
      cards.set({
        title: step === 1 ? t('Hopscotch') : t('Count in {n}s', { n: step }),
        say: turn ? t('Now find {n}.', { n: want() }) : t('Hop on the numbers in order. Start with {n}.', { n: want() }),
        marks: SPOTS.map((_, i) => ({ text: String((i + 1) * step), on: i < turn, colour: COLOURS[i % 5]! })),
      });
  };
  const steps = new Tiles(
    spots,
    i => {
      const o = tiles[i]!;
      if (done || o.n !== want()) return;
      o.light = 1;
      note(261.63 * 2 ** ([0, 2, 4, 5, 7, 9, 11, 12, 14, 16][turn]! / 12), 0.8, 0.2);
      sayIfOn(String(o.n));
      turn++;
      if (turn === 10) {
        done = true;
        star = won('hop');
      }
      show();
    },
    i => {
      const o = tiles[i]!;
      if (done || o.n <= turn * step) return;
      o.shake = 1;
      nope();
    },
    0.7,
  );

  let here = false;
  return {
    id: 'hop',
    name: t('Hopscotch'),
    x,
    z,
    reach: 11,
    colour: '#f0a63c',
    step(dt, time, near) {
      if (near !== here) {
        here = near;
        if (near) show();
      }
      if (near) {
        const [lx, lz] = s.local();
        steps.step(lx, lz, w.me.position.y, dt);
      }
      flag.rotation.y = Math.sin(time * 1.6) * 0.16;
      tiles.forEach((o, i) => {
        o.light = Math.max(0, o.light - dt * 0.9);
        o.shake = Math.max(0, o.shake - dt * 2);
        const went = o.n <= turn * step;
        o.m.emissiveIntensity = ease(o.m.emissiveIntensity, (w.p.dark ? 0.3 : 0) + o.light * 0.7 + (went ? 0.16 : 0), dt, 6);
        const dx = Math.sin(time * 42) * 0.08 * o.shake;
        o.body.position.x = spots[i]!.x + dx;
        o.top.position.x = spots[i]!.x + dx;
        const y = near && steps.on === i ? -0.08 : 0;
        o.body.position.y = ease(o.body.position.y, y, dt, 14);
        o.top.position.y = o.body.position.y + 0.275;
      });
    },
  };
}
