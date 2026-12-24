/* Paint puddles: walk through a colour and leave coloured steps on the big white sheet. Two colours make a new one. */
import { t } from '../kit/i18n';
import { at, cards, ease, type Island, nameSign, note, pick, type Place, Stand, won } from './world';

type Paint = 'red' | 'yellow' | 'blue';
const HEX: Record<string, string> = {
  red: '#e8463f',
  yellow: '#f9d13e',
  blue: '#3b7fdf',
  orange: '#f58a2f',
  green: '#46b05c',
  purple: '#8a58c9',
  brown: '#8a6248',
};
const MIX: Record<string, string> = { 'red+yellow': 'orange', 'blue+yellow': 'green', 'blue+red': 'purple' };
const PUDDLES: [c: Paint | 'water', x: number, z: number][] = [
  ['red', -5.6, 3],
  ['yellow', 0, 6.2],
  ['blue', 5.6, 3],
  ['water', 0, -6],
];

export function paintPuddles(w: Island, k: number, level: 1 | 2 | 3): Place {
  const { T } = w,
    [x, z] = at(k),
    s = new Stand(w, x, z);
  const sheet = s.flat(new T.CircleGeometry(4.35, 60), s.mat(w.p.dark ? '#dcdcf0' : '#ffffff', { roughness: 0.95 }), 0, -0.2, 0.045);
  sheet.rotation.x = -Math.PI / 2;
  const edge = s.add(new T.TorusGeometry(4.35, 0.12, 8, 60), '#c98a56', 0, 0.06, -0.2);
  edge.rotation.x = Math.PI / 2;

  const puddle = (c: string, px: number, pz: number, r: number, i: number) => {
    const sh = new T.Shape();
    for (let q = 0; q <= 48; q++) {
      const a = (q / 48) * 6.2832,
        b = r * (1 + 0.1 * Math.sin(3 * a + i) + 0.06 * Math.sin(5 * a + i * 2));
      if (q) sh.lineTo(Math.cos(a) * b, Math.sin(a) * b);
      else sh.moveTo(Math.cos(a) * b, Math.sin(a) * b);
    }
    const g = new T.ExtrudeGeometry(sh, {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.08,
      bevelSegments: 3,
      curveSegments: 1,
    });
    g.rotateX(-Math.PI / 2);
    return s.flat(g, s.mat(c, { roughness: 0.12, metalness: 0.05 }), px, pz, 0.02);
  };
  const pools = PUDDLES.map(([c, px, pz], i) => {
    const m = puddle(c === 'water' ? '#a9e4f5' : HEX[c]!, px, pz, 1.55, i);
    if (c !== 'water') {
      // the pot it came out of
      const a = Math.atan2(px, pz),
        ox = px + Math.sin(a) * 1.9,
        oz = pz + Math.cos(a) * 1.9,
        pot = s.add(new T.CylinderGeometry(0.55, 0.45, 0.85, 22), '#f4f0e6', ox, 0.5, oz),
        inside = s.add(new T.CylinderGeometry(0.47, 0.47, 0.05, 22), HEX[c]!, 0, 0.42, 0, pot);
      inside.userData = { ns: 1 };
      pot.rotation.set(0.35 * Math.cos(a), 0, -0.35 * Math.sin(a));
      s.solid(ox, oz, 0.95);
    }
    return { c, x: px, z: pz, m };
  });
  const sign = nameSign(w, t('Paint puddles'), '#8a58c9');
  sign.position.set(0, 4.6, -8);
  s.g.add(sign);

  // steps on the sheet
  const N = 150,
    prints = new T.InstancedMesh(
      new T.CircleGeometry(0.25, 14),
      new T.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -4 }),
      N,
    ),
    o = new T.Object3D(),
    col = new T.Color();
  prints.userData = { ns: 1 };
  prints.frustumCulled = false;
  o.position.y = -5;
  o.updateMatrix();
  for (let i = 0; i < N; i++) {
    prints.setMatrixAt(i, o.matrix);
    prints.setColorAt(i, col);
  }
  s.g.add(prints);
  let n = 0,
    side = 1,
    lastX = 99,
    lastZ = 99;
  const print = (px: number, pz: number, turn: number, hex: string) => {
    side = -side;
    o.position.set(px + Math.cos(turn) * 0.2 * side, 0.06 + (n % N) * 0.00004, pz - Math.sin(turn) * 0.2 * side);
    o.rotation.set(-Math.PI / 2, 0, turn);
    o.scale.set(0.8, 1.25, 1);
    o.updateMatrix();
    prints.setMatrixAt(n % N, o.matrix);
    prints.setColorAt(n % N, col.set(hex));
    prints.instanceMatrix.needsUpdate = true;
    if (prints.instanceColor) prints.instanceColor.needsUpdate = true;
    n++;
  };

  let feet = '',
    wet = 0,
    goal = '',
    steps = 0,
    done = false,
    star = false;
  const recipe = (c: string) =>
    Object.entries(MIX)
      .find(([, v]) => v === c)![0]
      .split('+') as [string, string];
  const begin = () => {
    goal = pick(['orange', 'green', 'purple'].filter(c => c !== goal));
    steps = 0;
    done = false;
  };
  begin();
  const show = () => {
    const [a, b] = recipe(goal);
    if (done)
      cards.set({
        title: star ? t('You made {colour}! +1 star', { colour: t(goal) }) : t('You made {colour}!', { colour: t(goal) }),
        say: t('{a} and {b} make {c}.', { a: t(a), b: t(b), c: t(goal) }),
        marks: [
          { on: true, colour: HEX[a] },
          { on: true, colour: HEX[b] },
          { on: true, colour: HEX[goal] },
        ],
        buttons: [{ label: t('Another colour'), act: () => (begin(), show()), main: true, icon: 'palette' }],
      });
    else
      cards.set({
        title: t('Make {colour}', { colour: t(goal) }),
        say:
          feet === 'brown'
            ? t('All three together turn brown. Wash your feet in the clear puddle.')
            : feet === goal
              ? t('Now walk on the white sheet.')
              : level === 1 || feet
                ? t('Step into {a}, then into {b}.', { a: t(a), b: t(b) })
                : t('Which two puddles do you need?'),
        marks: [{ on: !!feet, colour: feet ? HEX[feet] : undefined }],
      });
  };
  const dip = (c: Paint | 'water') => {
    const before = feet;
    if (c === 'water') feet = '';
    else if (!feet) feet = c;
    else if (feet !== c) {
      const key = [feet, c].sort().join('+');
      feet = MIX[key] ?? (Object.entries(MIX).some(([m, v]) => v === feet && m.split('+').includes(c)) ? feet : 'brown');
    }
    wet = 40;
    if (feet !== before) {
      note(feet ? 330 : 520, 0.3, 0.12);
      note(feet ? 392 : 390, 0.35, 0.1, 0.08);
      if (!done) show();
    }
  };

  let here = false,
    inside = '';
  return {
    id: 'paint',
    name: t('Paint puddles'),
    x,
    z,
    reach: 11,
    colour: '#8a58c9',
    step(dt, time, near) {
      if (near !== here) {
        here = near;
        if (near) show();
        else w.foot = null;
      }
      pools.forEach((q, i) => q.m.scale.setScalar(1 + Math.sin(time * 1.3 + i) * 0.012));
      if (!near) return;
      const [lx, lz] = s.local(),
        ground = w.me.position.y < 0.12;
      const pool = ground ? pools.find(q => Math.hypot(q.x - lx, q.z - lz) < 1.5) : undefined;
      if (pool && pool.c !== inside) dip(pool.c);
      inside = pool?.c ?? '';
      w.foot = feet ? HEX[feet]! : null;
      const onSheet = ground && Math.hypot(lx, lz + 0.2) < 4.1;
      if (feet && onSheet && Math.hypot(lx - lastX, lz - lastZ) > 0.52) {
        print(lx, lz, Math.atan2(lx - lastX, lz - lastZ), HEX[feet]!);
        lastX = lx;
        lastZ = lz;
        if (feet === goal && !done && ++steps >= 5) {
          done = true;
          star = won('paint');
          show();
        }
      }
      if (!pool && feet) {
        wet = ease(wet, wet - 1, dt, 1);
        if (wet <= 0) {
          feet = '';
          show();
        }
      }
    },
    leave: () => (w.foot = null),
  };
}
