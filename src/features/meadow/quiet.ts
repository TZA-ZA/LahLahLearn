/* Quiet garden: a ring of stones round a lotus. Four slow breaths together, and the ring of light breathes too. */
import { progress, save } from '../kit/app';
import { t } from '../kit/i18n';
import { at, cards, ease, type Island, nameSign, note, type Place, Stand, won } from './world';

const IN = 4,
  OUT = 6,
  BREATHS = 4;

export function quietGarden(w: Island, k: number): Place {
  const { T } = w,
    [x, z] = at(k),
    s = new Stand(w, x, z);
  // water with a lotus in the middle
  s.add(new T.CylinderGeometry(2.05, 2.25, 0.5, 44), '#dfe9e4', 0, 0.25, -2.6);
  const water = s.add(
    new T.CylinderGeometry(1.8, 1.8, 0.06, 44),
    s.mat(w.p.dark ? '#5f86d8' : '#9fdcea', { roughness: 0.12, emissive: new T.Color(w.p.dark ? '#24408f' : '#000000') }),
    0,
    0.5,
    -2.6,
  );
  water.userData = { ns: 1, rs: 1 };
  s.solid(0, -2.6, 2.5);
  const lotus = new T.Group();
  lotus.position.set(0, 0.56, -2.6);
  s.g.add(lotus);
  const petals = [
    [9, 0.62, 0.95, '#f7a8c6'],
    [7, 0.4, 0.7, '#fbc6da'],
    [5, 0.2, 0.42, '#fff0f6'],
  ].map(([n, r, a, c], q) =>
    Array.from({ length: n as number }, (_, i) => {
      const p = new T.Group();
      p.rotation.y = (i / (n as number)) * 6.283 + q * 0.3;
      lotus.add(p);
      const m = s.add(new T.SphereGeometry(0.34, 14, 10), c as string, 0, 0.16, r as number, p);
      m.scale.set(0.62, 0.26, 1.15);
      m.rotation.x = -(a as number);
      return { m, r: r as number, a: a as number };
    }),
  );
  const heart = s.add(
    new T.SphereGeometry(0.17, 14, 10),
    s.mat('#ffd95a', { emissive: new T.Color('#ffb733'), emissiveIntensity: 0.4 }),
    0,
    0.26,
    0,
    lotus,
  );
  heart.userData = { ns: 1 };

  const stone = new T.SphereGeometry(1, 18, 12);
  for (let i = 0; i < 11; i++) {
    const a = 0.62 + (i / 10) * (Math.PI * 2 - 1.24) + Math.PI / 2,
      r = 6.7,
      b = 0.62 + ((i * 7) % 5) * 0.13,
      m = s.add(stone, ['#c9d3cf', '#b7c4c2', '#d8ddd6'][i % 3]!, Math.cos(a) * r, b * 0.36, Math.sin(a) * r);
    m.scale.set(b * 1.2, b * 0.72, b);
    m.rotation.y = i;
    s.solid(Math.cos(a) * r, Math.sin(a) * r, b + 0.45);
  }
  // paper lanterns on low posts
  const lamps = [-1, 1].flatMap(d =>
    [-4.6, 0.6].map(pz => {
      s.add(new T.CylinderGeometry(0.06, 0.08, 1.5, 8), w.p.trunk, 4.4 * d, 0.75, pz);
      s.solid(4.4 * d, pz, 0.5);
      const m = s.add(
        new T.SphereGeometry(0.36, 16, 12),
        s.mat('#fff0cf', { emissive: new T.Color('#ffcf7a'), emissiveIntensity: w.p.dark ? 0.9 : 0.25 }),
        4.4 * d,
        1.75,
        pz,
      );
      m.scale.y = 1.2;
      return m;
    }),
  );
  const cushion = s.flat(new T.CylinderGeometry(1.15, 1.25, 0.16, 34), '#6cb7a6', 0, 2.6, 0.08);
  cushion.receiveShadow = true;
  const glow = new T.MeshBasicMaterial({ color: '#8fe3cf', transparent: true, opacity: 0, depthWrite: false }),
    ring = s.add(new T.TorusGeometry(1, 0.06, 8, 70), glow, 0, 0.14, 2.6);
  ring.rotation.x = Math.PI / 2;
  ring.userData = { ns: 1 };
  const sign = nameSign(w, t('Quiet garden'), '#3fa08d');
  sign.position.set(0, 4.3, -5);
  s.g.add(sign);

  let clock = -1,
    word = '',
    star = false,
    done = false;
  const start = () => {
    clock = 0;
    done = false;
    const [px, pz] = s.world(0, 2.6);
    w.walk(px, pz);
  };
  const show = () => {
    if (clock >= 0)
      cards.set({
        title: word === 'in' ? t('Breathe in') : t('Breathe out'),
        say: word === 'in' ? t('Slowly, while the ring grows.') : t('Softly, while the ring gets small.'),
        marks: Array.from({ length: BREATHS }, (_, i) => ({ on: i < Math.floor(clock / (IN + OUT)) })),
        buttons: [{ label: t('Stop'), act: () => ((clock = -1), show()) }],
      });
    else
      cards.set({
        title: done ? (star ? t('That was calm. +1 star') : t('That was calm.')) : t('Quiet garden'),
        say: done ? t('You can come back whenever you like.') : t('Sit on the cushion and take four slow breaths.'),
        buttons: [
          { label: done ? t('Once more') : t('Sit and breathe'), act: () => (start(), (word = 'in'), show()), main: true, icon: 'heart' },
        ],
      });
  };
  let here = false,
    size = 0;
  return {
    id: 'quiet',
    name: t('Quiet garden'),
    x,
    z,
    reach: 10.5,
    colour: '#3fa08d',
    step(dt, time, near) {
      if (near !== here) {
        here = near;
        clock = -1;
        done = false;
        if (near) show();
      }
      let want = 0.18 + Math.sin(time * 0.6) * 0.06;
      if (clock >= 0) {
        clock += dt;
        const c = clock % (IN + OUT),
          now = c < IN ? 'in' : 'out';
        want = c < IN ? c / IN : 1 - (c - IN) / OUT;
        want = want * want * (3 - 2 * want);
        if (now !== word || clock < dt * 1.5) {
          word = now;
          note(now === 'in' ? 293.66 : 220, 2.6, 0.09);
          show();
        }
        if (clock > BREATHS * (IN + OUT)) {
          clock = -1;
          done = true;
          const g = progress();
          if (g) {
            g.calm = Number(g.calm ?? 0) + 1;
            save();
          }
          star = won('quiet');
          show();
        }
      }
      size = ease(size, want, dt, clock >= 0 ? 6 : 2);
      ring.scale.setScalar(1.3 + size * 2);
      glow.opacity = ease(glow.opacity, clock >= 0 ? 0.85 : 0.25, dt, 3);
      petals.forEach((row, q) =>
        row.forEach(p => {
          const open = p.a * (1.25 - size * 0.85);
          p.m.rotation.x = -open;
          p.m.position.z = p.r * (0.62 + size * 0.55);
          p.m.position.y = 0.16 + (1 - size) * 0.12 * (3 - q);
        }),
      );
      lotus.position.y = 0.56 + Math.sin(time * 0.9) * 0.02;
      lamps.forEach((m, i) => (m.position.y = 1.75 + Math.sin(time * 0.8 + i) * 0.03));
    },
  };
}
