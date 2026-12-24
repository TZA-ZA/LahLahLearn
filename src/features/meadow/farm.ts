/* A little farm. The animals wander about, say hello when the buddy comes close, and like to be counted. */
import type * as Three from 'three';
import { sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { at, cards, ease, fitText, type Island, drawn, mixed, nameSign, nope, note, pick, type Place, Stand, won } from './world';

type Kind = 'hen' | 'sheep' | 'cow' | 'horse' | 'duck';
/** one, many, "this is …", a sound to make together */
const NAMES: Record<Kind, { one: string; many: string; hello: string; pic: string }> = {
  hen: { one: 'hen', many: 'hens', hello: 'The hen says cluck, cluck.', pic: '🐔' },
  sheep: { one: 'sheep', many: 'sheep', hello: 'The sheep says baa.', pic: '🐑' },
  cow: { one: 'cow', many: 'cows', hello: 'The cow says moo.', pic: '🐄' },
  horse: { one: 'horse', many: 'horses', hello: 'The horse says neigh.', pic: '🐴' },
  duck: { one: 'duck', many: 'ducks', hello: 'The duck says quack, quack.', pic: '🦆' },
};
const YARD = 6.6;

interface Animal {
  kind: Kind;
  g: Three.Group;
  legs: Three.Object3D[];
  head: Three.Object3D;
  tag: Three.Sprite;
  to: [number, number];
  rest: number;
  hop: number;
  /** the number it got when it was counted, 0 before */
  met: number;
  shown: number;
}

function animal(s: Stand, kind: Kind): Pick<Animal, 'g' | 'legs' | 'head'> {
  const T = s.w.T,
    g = new T.Group(),
    legs: Three.Object3D[] = [],
    head = new T.Group();
  s.g.add(g);
  g.add(head);
  const ball = (r: number, c: string, x: number, y: number, z: number, into: Three.Object3D = g, sx = 1, sy = 1, sz = 1) => {
    const m = s.add(new T.SphereGeometry(r, 18, 14), c, x, y, z, into);
    m.scale.set(sx, sy, sz);
    return m;
  };
  const eyes = (x: number, y: number, z: number, r = 0.055) => [-1, 1].forEach(d => ball(r, '#20302a', x * d, y, z, head));
  const leg = (x: number, z: number, h: number, r: number, c: string) => {
    const p = new T.Group();
    p.position.set(x, h, z);
    g.add(p);
    s.add(new T.CylinderGeometry(r, r * 0.9, h, 8), c, 0, -h / 2, 0, p);
    legs.push(p);
  };
  if (kind === 'hen' || kind === 'duck') {
    const hen = kind === 'hen',
      c = hen ? '#fff8ec' : '#ffd95a';
    ball(0.42, c, 0, 0.62, 0, g, 0.92, 0.9, 1.12);
    ball(0.2, c, 0, 0.78, -0.42, g, 0.7, 1.2, 0.9);
    [-1, 1].forEach(d => ball(0.26, hen ? '#f3dfc2' : '#f6c640', 0.33 * d, 0.62, 0.02, g, 0.4, 0.8, 1.1));
    head.position.set(0, 1.08, 0.34);
    ball(0.25, c, 0, 0, 0, head);
    const beak = s.add(new T.ConeGeometry(0.09, 0.24, 10), '#f28b3c', 0, -0.04, 0.3, head);
    beak.rotation.x = Math.PI / 2;
    if (!hen) beak.scale.set(1.7, 1, 0.6);
    if (hen) {
      [-0.09, 0.02, 0.12].forEach((z, i) => ball(0.075 + (i === 1 ? 0.02 : 0), '#e8503f', 0, 0.25, z, head));
      ball(0.06, '#e8503f', 0, -0.19, 0.22, head, 1, 1.5, 1);
    }
    eyes(0.13, 0.06, 0.2, 0.038);
    [-0.14, 0.14].forEach(px => leg(px, 0.02, 0.28, 0.035, '#f28b3c'));
  }
  if (kind === 'sheep') {
    const wool = '#fbf7f0';
    [
      [0, 0.95, 0, 0.6],
      [0.32, 1.02, 0.3, 0.38],
      [-0.32, 1.02, 0.3, 0.38],
      [0.34, 0.98, -0.32, 0.4],
      [-0.34, 0.98, -0.32, 0.4],
      [0, 1.3, -0.05, 0.42],
      [0, 0.98, -0.62, 0.36],
      [0, 0.98, 0.5, 0.36],
    ].forEach(([px, y, z, r]) => ball(r!, wool, px!, y!, z!));
    head.position.set(0, 1.22, 0.86);
    ball(0.3, '#4c4544', 0, 0, 0, head, 0.85, 1, 1.05);
    ball(0.24, wool, 0, 0.24, -0.06, head);
    [-1, 1].forEach(d => ball(0.12, '#4c4544', 0.32 * d, 0.06, -0.04, head, 1.4, 0.6, 0.7));
    [-1, 1].forEach(d => ball(0.075, '#ffffff', 0.12 * d, 0.05, 0.25, head));
    eyes(0.12, 0.05, 0.31, 0.04);
    [
      [-0.26, 0.32],
      [0.26, 0.32],
      [-0.26, -0.32],
      [0.26, -0.32],
    ].forEach(([px, z]) => leg(px!, z!, 0.5, 0.085, '#4c4544'));
  }
  if (kind === 'cow') {
    const c = '#fffaf2',
      b = 1.25;
    ball(0.62 * b, c, 0, 0.72 + 0.42 * b, 0, g, 0.86, 0.82, 1.24);
    [
      [0.42, 1.5, 0.3, 0.32],
      [-0.46, 1.28, -0.2, 0.36],
      [0.1, 1.74, -0.4, 0.3],
      [0.5, 1.1, -0.45, 0.26],
    ].forEach(([px, y, z, r]) => ball(r!, '#4b3a34', px!, y!, z!, g, 0.7, 0.7, 1));
    head.position.set(0, 0.92 + 0.6 * b, 0.86 * b);
    ball(0.36 * b, c, 0, 0, 0, head, 0.95, 1, 0.95);
    ball(0.24 * b, '#f7b9b0', 0, -0.12 * b, 0.27 * b, head, 1.15, 0.8, 0.8);
    [-1, 1].forEach(d => {
      ball(0.035, '#a4525c', 0.09 * d * b, -0.12 * b, 0.47 * b, head);
      ball(0.15 * b, '#4b3a34', 0.36 * d * b, 0.18 * b, -0.02, head, 1.5, 0.7, 0.5);
      const horn = s.add(new T.ConeGeometry(0.06, 0.24, 8), '#efe0b8', 0.2 * d, 0.46, 0, head);
      horn.rotation.z = -0.35 * d;
    });
    eyes(0.16 * b, 0.1 * b, 0.32 * b, 0.05 * b);
    [
      [-0.3, 0.42],
      [0.3, 0.42],
      [-0.3, -0.42],
      [0.3, -0.42],
    ].forEach(([px, z]) => leg(px! * b, z! * b, 0.78, 0.12, c));
  }
  if (kind === 'horse') {
    const c = '#c48250',
      mane = '#5b3a29';
    ball(0.6, c, 0, 1.28, -0.05, g, 0.82, 0.84, 1.36);
    ball(0.36, c, 0, 1.55, 0.6, g, 0.8, 1.35, 0.95);
    head.position.set(0, 2.06, 0.86);
    ball(0.28, c, 0, 0, 0, head, 0.88, 1, 1.1);
    ball(0.21, '#e3b083', 0, -0.13, 0.3, head, 0.95, 0.86, 1.1);
    ball(0.09, '#fff3e0', 0, 0.12, 0.22, head, 0.7, 1.3, 0.8);
    [-1, 1].forEach(d => {
      ball(0.028, mane, 0.075 * d, -0.11, 0.51, head);
      s.add(new T.ConeGeometry(0.075, 0.2, 10), c, 0.14 * d, 0.32, -0.04, head);
    });
    eyes(0.2, 0.06, 0.16, 0.048);
    [
      [0, 0.32, 0.02],
      [0, 0.26, -0.18],
      [0, 0.06, -0.27],
      [0, -0.18, -0.36],
      [0, -0.42, -0.46],
    ].forEach(([px, y, z]) => ball(0.135, mane, px!, y!, z!, head, 0.7, 1.1, 1));
    ball(0.13, mane, 0, 1.12, -0.93, g, 0.9, 2.6, 0.8);
    [
      [-0.27, 0.46],
      [0.27, 0.46],
      [-0.27, -0.5],
      [0.27, -0.5],
    ].forEach(([px, z]) => {
      leg(px!, z!, 0.98, 0.1, '#b27344');
      ball(0.12, mane, 0, -0.94, 0, legs.at(-1), 1, 0.6, 1.05);
    });
  }
  return { g, legs, head };
}

const VOICES: Record<Kind, [hz: number, to: number, long: number][]> = {
  hen: [
    [620, 700, 0.1],
    [620, 760, 0.12],
  ],
  duck: [
    [430, 330, 0.14],
    [430, 320, 0.16],
  ],
  sheep: [[300, 250, 0.5]],
  cow: [[150, 120, 0.8]],
  horse: [
    [720, 520, 0.16],
    [620, 420, 0.3],
  ],
};

export function farm(w: Island, k: number, level: 1 | 2 | 3): Place {
  const { T } = w,
    [x, z] = at(k),
    s = new Stand(w, x, z);
  // fence with a gate towards the road
  const wood = s.mat('#c98a56'),
    n = 26,
    posts = new T.InstancedMesh(new T.CylinderGeometry(0.11, 0.13, 1.05, 8), wood, n),
    rails = new T.InstancedMesh(new T.BoxGeometry(1.95, 0.13, 0.08), wood, n * 2),
    o = new T.Object3D(),
    R = 8.2;
  for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 + 0.3 + (i / (n - 1)) * (Math.PI * 2 - 0.6),
      b = a + (Math.PI * 2 - 0.6) / (n - 1) / 2;
    o.position.set(Math.cos(a) * R, 0.52, Math.sin(a) * R);
    o.rotation.set(0, 0, 0);
    o.updateMatrix();
    posts.setMatrixAt(i, o.matrix);
    [0.42, 0.8].forEach((y, q) => {
      o.position.set(Math.cos(b) * R, i === n - 1 ? -5 : y, Math.sin(b) * R);
      o.rotation.y = -b + Math.PI / 2;
      o.updateMatrix();
      rails.setMatrixAt(i * 2 + q, o.matrix);
    });
    s.solid(Math.cos(a) * R, Math.sin(a) * R, 0.75);
    if (i < n - 1) s.solid(Math.cos(b) * R, Math.sin(b) * R, 0.75);
  }
  s.g.add(posts, rails);

  // the barn
  const barn = new T.Group();
  barn.position.set(-3.6, 0, -5);
  barn.rotation.y = 0.5;
  s.g.add(barn);
  const red = '#d9594a',
    cream = '#fff3dd';
  s.add(new T.BoxGeometry(3.4, 2.3, 2.7), red, 0, 1.15, 0, barn);
  const gable = new T.Shape();
  gable.moveTo(-1.7, 0);
  gable.lineTo(-1.15, 0.95);
  gable.lineTo(0, 1.5);
  gable.lineTo(1.15, 0.95);
  gable.lineTo(1.7, 0);
  const loft = s.add(new T.ExtrudeGeometry(gable, { depth: 2.7, bevelEnabled: false }), red, 0, 2.3, -1.35, barn);
  loft.castShadow = true;
  const roof = s.mat('#7a4a3c');
  [
    [-1.46, 2.78, -1.05, 1.2],
    [-0.6, 3.56, -0.45, 1.34],
    [0.6, 3.56, 0.45, 1.34],
    [1.46, 2.78, 1.05, 1.2],
  ].forEach(([px, y, a, len]) => {
    const m = s.add(new T.BoxGeometry(len!, 0.12, 3.1), roof, px!, y!, 0, barn);
    m.rotation.z = -a!;
  });
  s.add(new T.BoxGeometry(1.5, 1.7, 0.08), cream, 0, 0.85, 1.36, barn);
  s.add(new T.BoxGeometry(1.24, 1.5, 0.1), '#b8463a', 0, 0.78, 1.38, barn);
  [0.8, -0.8].forEach(a => {
    const m = s.add(new T.BoxGeometry(0.13, 1.86, 0.06), cream, 0, 0.8, 1.45, barn);
    m.rotation.z = a;
  });
  const round = s.add(new T.CylinderGeometry(0.36, 0.36, 0.1, 22), w.p.dark ? '#ffe6a0' : '#6b4a3e', 0, 2.85, 1.38, barn);
  round.rotation.x = Math.PI / 2;
  if (w.p.dark) (round.material as Three.MeshStandardMaterial).emissive.set('#ffc857');
  const [bx, bz] = [-3.6, -5];
  s.solid(bx, bz, 2.6);
  // hay
  [
    [3.9, -4.8, 0.3],
    [4.9, -3.6, 1.1],
  ].forEach(([px, pz, a]) => {
    const m = s.add(new T.CylinderGeometry(0.62, 0.62, 1.1, 20), '#eccb66', px!, 0.62, pz!);
    m.rotation.set(Math.PI / 2, 0, a!);
    s.solid(px!, pz!, 1.1);
  });
  const sign = nameSign(w, t('Little farm'), '#d9594a');
  sign.position.set(-3.6, 5.2, -5);
  s.g.add(sign);

  const label = (text: string, colour: string) =>
    drawn(T, 256, 128, (c, W, H) => {
      c.fillStyle = colour;
      c.beginPath();
      c.roundRect(10, 14, W - 20, H - 28, 50);
      c.fill();
      c.fillStyle = '#24332c';
      fitText(c, text, W / 2, H / 2, W - 60, 72, 700);
    });
  const herd: Animal[] = [];
  const spot = (): [number, number] => {
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * 6.283,
        r = Math.sqrt(Math.random()) * YARD,
        px = Math.cos(a) * r,
        pz = Math.sin(a) * r;
      if (Math.hypot(px - bx, pz - bz) > 3.4 && Math.hypot(px - 4.3, pz + 4.2) > 2) return [px, pz];
    }
    return [0, 1];
  };
  const put = (kind: Kind) => {
    const a = animal(s, kind),
      tag = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, opacity: 0 }));
    tag.scale.set(1.7, 0.85, 1);
    tag.position.y = kind === 'cow' ? 3 : kind === 'horse' ? 3.2 : kind === 'sheep' ? 2.4 : 1.9;
    tag.renderOrder = 9;
    a.g.add(tag);
    const [px, pz] = spot();
    a.g.position.set(px, 0, pz);
    a.g.rotation.y = Math.random() * 6;
    herd.push({ ...a, kind, tag, to: spot(), rest: Math.random() * 4, hop: 0, met: 0, shown: 0 });
  };

  let kind: Kind = 'hen',
    met = 0,
    done = false,
    star = false;
  const goal = () => herd.filter(a => a.kind === kind).length;
  const begin = () => {
    // a new day on the farm: other animals, another question
    herd.forEach(a => {
      s.g.remove(a.g);
      a.g.traverse(q => {
        const m = q as Three.Mesh;
        m.geometry?.dispose();
      });
    });
    herd.length = 0;
    const kinds = mixed(Object.keys(NAMES) as Kind[]).slice(0, level === 1 ? 3 : 4);
    kind = kinds[0]!;
    const many = level === 1 ? 2 + Math.floor(Math.random() * 2) : 3 + Math.floor(Math.random() * (level + 1));
    for (let i = 0; i < many; i++) put(kind);
    kinds.slice(1).forEach(q => {
      for (let i = 0; i < pick([1, 2, 2]); i++) put(q);
    });
    met = 0;
    done = false;
  };
  begin();
  const show = () => {
    const nm = NAMES[kind];
    if (done)
      cards.set({
        title: t(star ? '{n} {what}! +1 star' : '{n} {what}!', { n: goal(), what: t(goal() === 1 ? nm.one : nm.many) }),
        say: t('You counted them all.'),
        pic: nm.pic,
        buttons: [{ label: t('Count again'), act: () => (begin(), show()), main: true, icon: 'play' }],
      });
    else
      cards.set({
        title: t('How many {what}?', { what: t(nm.many) }),
        say: met ? t('Is there one more?') : t('Walk up to every one of them and count.'),
        pic: nm.pic,
        marks: Array.from({ length: Math.max(met, 1) }, (_, i) => ({ text: String(i + 1), on: i < met })),
        // the child decides when all have been counted
        buttons: met ? [{ label: t('That is all'), act: finish, main: true }] : [],
      });
  };
  function finish(): void {
    if (met === goal()) {
      done = true;
      star = won('farm');
      herd.forEach(a => a.kind === kind && (a.hop = 1));
    } else {
      nope();
      cards.set({ ...cards.get()!, say: t('One is still hiding. Look again.') });
      return;
    }
    show();
  }

  let here = false;
  return {
    id: 'farm',
    name: t('Little farm'),
    x,
    z,
    reach: 11.5,
    colour: '#d9594a',
    step(dt, time, near, dist) {
      if (near !== here) {
        here = near;
        if (near) show();
      }
      if (dist > 40) return;
      const [lx, lz] = s.local();
      for (const a of herd) {
        const g = a.g,
          close = Math.hypot(g.position.x - lx, g.position.z - lz) < 1.75;
        a.shown = Math.max(0, a.shown - dt);
        if (close && near) {
          if (!a.shown) {
            VOICES[a.kind].forEach(([hz, to, long], i) => {
              note(hz, long, 0.12, i * 0.16);
              note(to, long, 0.07, i * 0.16 + long * 0.4);
            });
            a.hop = 1;
            const mine = a.kind === kind;
            if (mine && !a.met && !done) {
              a.met = ++met;
              sayIfOn(String(met));
              show();
            } else if (!mine) sayIfOn(t(NAMES[a.kind].hello));
            const m = a.tag.material;
            m.map?.dispose();
            m.map = mine ? label(String(a.met || goal()), '#ffe08a') : label(t(NAMES[a.kind].one), '#ffffff');
            m.needsUpdate = true;
          }
          a.shown = 2.4;
          a.rest = 1.4;
          const want = Math.atan2(lx - g.position.x, lz - g.position.z);
          g.rotation.y += Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)) * Math.min(1, dt * 5);
        } else if (a.rest > 0) a.rest -= dt;
        else {
          const dx = a.to[0] - g.position.x,
            dz = a.to[1] - g.position.z,
            d = Math.hypot(dx, dz);
          if (d < 0.2) {
            a.to = spot();
            a.rest = 1.5 + Math.random() * 5;
          } else {
            const v = (a.kind === 'cow' ? 0.5 : a.kind === 'horse' ? 0.9 : 0.75) * dt,
              want = Math.atan2(dx, dz);
            g.position.x += (dx / d) * v;
            g.position.z += (dz / d) * v;
            g.rotation.y += Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)) * Math.min(1, dt * 4);
          }
        }
        const walking = !close && a.rest <= 0;
        a.legs.forEach((l, i) => (l.rotation.x = ease(l.rotation.x, walking ? Math.sin(time * 9 + (i % 3 ? 3.14 : 0)) * 0.5 : 0, dt, 12)));
        a.head.rotation.x = walking ? Math.sin(time * 9) * 0.06 : Math.sin(time * 0.9 + g.position.x) * 0.16;
        a.hop = Math.max(0, a.hop - dt * 1.8);
        g.position.y = Math.abs(Math.sin(a.hop * Math.PI * 2)) * 0.34 * a.hop;
        a.tag.material.opacity = ease(a.tag.material.opacity, a.shown > 0 && a.tag.material.map ? 1 : 0, dt, 9);
      }
    },
  };
}
