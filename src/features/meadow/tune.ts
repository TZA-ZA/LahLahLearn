/* Music path: every tile is a note. Pip's bells play a short tune, and the child walks it back. */
import { t } from '../kit/i18n';
import { at, cards, ease, type Island, nameSign, nope, note, pick, type Place, slab, Stand, tileTop, Tiles, timesWon, won } from './world';

const NOTES: [name: string, hz: number, colour: string][] = [
  ['do', 261.63, '#ea5a4f'],
  ['re', 293.66, '#f28b3c'],
  ['mi', 329.63, '#f6c636'],
  ['fa', 349.23, '#74c05a'],
  ['so', 392, '#35ada4'],
  ['la', 440, '#4f8bdc'],
  ['ti', 493.88, '#9068cf'],
  ['do', 523.25, '#e2719f'],
];

export function musicPath(w: Island, k: number, level: 1 | 2 | 3): Place {
  const { T } = w,
    [x, z] = at(k),
    s = new Stand(w, x, z);
  const spots = NOTES.map((_, i) => {
    const a = (i - 3.5) * 0.29;
    return { x: Math.sin(a) * 8.2, z: Math.cos(a) * 8.2 - 5.4, turn: a, w: 2, d: 2.7 };
  });
  const geo = slab(T, 1.95, 2.6, 0.34, 0.34);
  const tiles = NOTES.map(([name, , colour], i) => {
    const g = new T.Group(),
      m = s.mat(colour, { emissive: new T.Color(colour), emissiveIntensity: w.p.dark ? 0.35 : 0.04, roughness: 0.42 });
    g.position.set(spots[i]!.x, 0, spots[i]!.z);
    g.rotation.y = spots[i]!.turn;
    s.g.add(g);
    s.add(geo, m, 0, 0, 0, g);
    const top = s.add(
      new T.PlaneGeometry(1.15, 1.15),
      new T.MeshBasicMaterial({ map: tileTop(T, name, colour, '#ffffff', 128), transparent: false }),
      0,
      0.352,
      0.45,
      g,
    );
    top.rotation.x = -Math.PI / 2;
    top.userData = { ns: 1 };
    return { g, m, low: 0, light: 0 };
  });

  // the bells hang behind the path
  const wood = s.mat(w.p.trunk);
  [-5.4, 5.4].forEach(px => {
    s.add(new T.CylinderGeometry(0.16, 0.2, 3.9, 12), wood, px, 1.95, -3.6);
    s.solid(px, -3.6, 0.7);
  });
  const bar = s.add(new T.CylinderGeometry(0.13, 0.13, 11.6, 12), wood, 0, 3.75, -3.6);
  bar.rotation.z = Math.PI / 2;
  const shape = [
    [0.01, 0.62],
    [0.16, 0.6],
    [0.24, 0.42],
    [0.3, 0.16],
    [0.44, 0.02],
    [0.42, -0.02],
  ].map(([a, b]) => new T.Vector2(a, b));
  const bells = NOTES.map(([, , colour], i) => {
    const hang = new T.Group(),
      size = 1.25 - i * 0.075;
    hang.position.set((i - 3.5) * 1.34, 3.7, -3.6);
    s.g.add(hang);
    s.add(new T.CylinderGeometry(0.02, 0.02, 0.5, 6), wood, 0, -0.25, 0, hang);
    const m = s.mat(colour, { roughness: 0.25, metalness: 0.35, emissive: new T.Color(colour), emissiveIntensity: 0 });
    const b = s.add(new T.LatheGeometry(shape, 24), m, 0, -0.5 - 0.62 * size, 0, hang);
    b.scale.setScalar(size);
    s.add(new T.SphereGeometry(0.11, 10, 8), '#fff3cf', 0, -0.52 - 0.64 * size, 0, hang);
    return { hang, m, swing: 0 };
  });
  const sign = nameSign(w, t('Music path'), '#e2719f');
  sign.position.set(0, 5.1, -3.6);
  s.g.add(sign);

  const ring = (i: number, loud = 0.2) => {
    note(NOTES[i]![1], 1.1, loud);
    tiles[i]!.light = 1;
    bells[i]!.swing = 1;
  };

  let tune: number[] = [],
    turn = 0,
    mode: 'free' | 'listen' | 'walk' | 'done' = 'free',
    clock = 0,
    next = 0,
    star = false;
  const length = () => Math.min(level + 2 + Math.floor(timesWon('tune') / 3), 7);
  const write = () => {
    // neighbours on the path make a tune that is easy to walk
    const n = length();
    let i = 1 + Math.floor(Math.random() * 6);
    tune = [i];
    while (tune.length < n) {
      i = Math.max(0, Math.min(7, i + pick(level === 1 ? [-1, 1, 1, -1, 2] : [-2, -1, 1, 2, 3, -3])));
      if (i !== tune.at(-1)) tune.push(i);
    }
  };
  const listen = () => {
    mode = 'listen';
    clock = 0;
    next = 0;
    turn = 0;
    show();
  };
  const again = { label: t('Hear it again'), act: listen, icon: 'vol' };
  function show(): void {
    if (mode === 'free')
      cards.set({
        title: t('Music path'),
        say: t('Walk on the tiles to play. Or listen to a tune and walk it back.'),
        buttons: [{ label: t('Play a tune'), act: () => (write(), listen()), main: true, icon: 'play' }],
      });
    else if (mode === 'done')
      cards.set({
        title: star ? t('You played it! +1 star') : t('You played it!'),
        say: t('The bells liked that.'),
        buttons: [{ label: t('Another tune'), act: () => (write(), listen()), main: true, icon: 'play' }],
      });
    else
      cards.set({
        title: mode === 'listen' ? t('Listen and look') : t('Your turn'),
        say: mode === 'listen' ? t('Which tiles light up?') : t('Stand on the tiles in the same order.'),
        marks: tune.map((n, i) => ({ on: i < turn, colour: NOTES[n]![2] })),
        buttons: mode === 'walk' ? [again] : [],
      });
  }
  const steps = new Tiles(
    spots,
    i => {
      if (mode !== 'listen') ring(i, 0.17);
    },
    i => {
      if (mode !== 'walk') return;
      if (i === tune[turn]) {
        turn++;
        if (turn === tune.length) {
          mode = 'done';
          star = won('tune');
        }
        show();
      } else {
        nope();
        setTimeout(listen, 700);
      }
    },
  );

  let here = false;
  return {
    id: 'tune',
    name: t('Music path'),
    x,
    z,
    reach: 11,
    colour: '#e2719f',
    step(dt, time, near) {
      if (near !== here) {
        here = near;
        if (near) {
          mode = 'free';
          show();
        }
      }
      if (near) {
        const [lx, lz] = s.local();
        steps.step(lx, lz, w.me.position.y, dt);
        if (mode === 'listen') {
          clock += dt;
          const beat = level === 1 ? 0.78 : 0.6;
          if (clock > 0.5 + next * beat) {
            if (next < tune.length) ring(tune[next++]!, 0.24);
            else if (clock > 0.9 + next * beat) {
              mode = 'walk';
              show();
            }
          }
        }
      }
      tiles.forEach((o, i) => {
        o.light = Math.max(0, o.light - dt * 1.5);
        o.low = ease(o.low, near && steps.on === i ? -0.13 : 0, dt, 14);
        o.g.position.y = o.low;
        const next1 = mode === 'walk' && level === 1 && tune[turn] === i ? 0.22 + Math.sin(time * 4) * 0.12 : 0;
        o.m.emissiveIntensity = (w.p.dark ? 0.35 : 0.04) + o.light * 0.75 + next1;
      });
      bells.forEach(b => {
        b.swing = Math.max(0, b.swing - dt * 0.8);
        b.hang.rotation.z = Math.sin(time * 13) * 0.32 * b.swing * b.swing;
        b.m.emissiveIntensity = b.swing * 0.5;
      });
    },
    leave: () => (mode = 'free'),
  };
}
