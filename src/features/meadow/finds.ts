/* Small things to discover: five new ones lie in the meadow every day. Each has a page in the explorer's book. */
import type * as Three from 'three';
import { award, chime, progress, save, todayStr, touchDay } from '../kit/app';
import { free } from './ground';
import { drawn, EDGE, type Island, note, RAILS, Stand, type T3 } from './world';

export interface Find {
  id: string;
  name: string;
  /** one true sentence about it */
  text: string;
}
export const FINDS: Find[] = [
  { id: 'ladybird', name: 'Ladybird', text: 'Ladybirds eat tiny green insects. Gardeners love them.' },
  { id: 'snail', name: 'Snail', text: 'A snail carries its home on its back.' },
  { id: 'mushroom', name: 'Mushroom', text: 'Mushrooms are not plants. Never eat one that you find outside.' },
  { id: 'acorn', name: 'Acorn', text: 'One small acorn can grow into a tall oak tree.' },
  { id: 'butterfly', name: 'Butterfly', text: 'Butterflies taste with their feet.' },
  { id: 'frog', name: 'Frog', text: 'A baby frog is called a tadpole. It lives in water.' },
  { id: 'shell', name: 'Shell', text: 'This shell was once the home of a small sea animal.' },
  { id: 'feather', name: 'Feather', text: 'Feathers keep birds warm and help them fly.' },
  { id: 'nest', name: 'Nest', text: 'Birds build nests from twigs and grass. Look, but do not touch.' },
  { id: 'bee', name: 'Bee', text: 'Bees carry pollen from flower to flower, so fruit can grow.' },
  { id: 'clover', name: 'Clover', text: 'Most clovers have three leaves. One with four is rare.' },
  { id: 'pinecone', name: 'Pine cone', text: 'A pine cone keeps seeds safe. It closes when it rains.' },
  { id: 'hedgehog', name: 'Hedgehog', text: 'A hedgehog rolls into a ball when it is scared.' },
  { id: 'caterpillar', name: 'Caterpillar', text: 'A caterpillar eats leaves all day. One day it will have wings.' },
  { id: 'worm', name: 'Earthworm', text: 'Earthworms dig tunnels that help plants grow.' },
  { id: 'sunflower', name: 'Sunflower', text: 'Young sunflowers turn to follow the sun.' },
];

/** The thing itself, about one step wide, standing at the origin. */
export function findMesh(T: T3, id: string): Three.Group {
  const g = new T.Group();
  const mat = (c: string, o: Three.MeshStandardMaterialParameters = {}) =>
    new T.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.02, ...o });
  const add = (geo: Three.BufferGeometry, c: string, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, into: Three.Object3D = g) => {
    const m = new T.Mesh(geo, mat(c));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    into.add(m);
    return m;
  };
  const ball = (r: number) => new T.SphereGeometry(r, 20, 14);
  const dark = '#2b332f';
  switch (id) {
    case 'ladybird': {
      add(ball(0.42), '#e2483d', 0, 0.26, 0, 1, 0.72, 1.12);
      add(ball(0.2), dark, 0, 0.24, 0.46);
      add(ball(0.426), dark, 0, 0.262, -0.01, 0.034, 0.73, 1.12);
      [
        [0.2, 0.5, 0.14],
        [-0.2, 0.5, 0.14],
        [0.24, 0.45, -0.2],
        [-0.24, 0.45, -0.2],
      ].forEach(([x, y, z]) => add(ball(0.08), dark, x, y, z, 1, 0.5, 1));
      [-0.09, 0.09].forEach(x => add(ball(0.045), '#ffffff', x, 0.32, 0.62));
      break;
    }
    case 'snail': {
      add(ball(0.17), '#e8c79a', 0, 0.12, 0, 0.95, 0.66, 3.6);
      add(ball(0.13), '#e8c79a', 0, 0.2, 0.5, 0.9, 1.3, 0.9);
      add(ball(0.17), '#e8c79a', 0, 0.36, 0.56);
      [-0.08, 0.08].forEach(x => {
        add(new T.CylinderGeometry(0.018, 0.018, 0.26, 6), '#e8c79a', x, 0.56, 0.6);
        add(ball(0.045), dark, x, 0.7, 0.6);
      });
      // a round shell with its spiral on both sides
      add(ball(0.38), '#d98a52', 0, 0.53, -0.14, 0.56, 1, 1);
      [-1, 1].forEach(d => {
        const turns = Array.from({ length: 46 }, (_, i) => {
          const k = i / 45,
            r = 0.345 * (1 - k * 0.94),
            a = k * 2.45 * 6.2832 - 0.6;
          return new T.Vector3(
            d * 0.56 * Math.sqrt(Math.max(0, 0.38 * 0.38 - r * r)) + d * 0.004,
            0.53 + Math.sin(a) * r,
            -0.14 + Math.cos(a) * r,
          );
        });
        add(new T.TubeGeometry(new T.CatmullRomCurve3(turns), 90, 0.032, 7), '#fbe3c4');
      });
      break;
    }
    case 'mushroom': {
      add(new T.CylinderGeometry(0.15, 0.2, 0.52, 18), '#fbf2df', 0, 0.26);
      add(new T.SphereGeometry(0.48, 26, 14, 0, 6.2832, 0, 1.6), '#dd4d42', 0, 0.46, 0, 1, 0.82, 1);
      [
        [0.2, 0.8, 0.16],
        [-0.22, 0.78, 0.12],
        [0.02, 0.84, -0.18],
        [0.36, 0.6, -0.08],
        [-0.04, 0.68, 0.37],
        [-0.38, 0.6, -0.1],
      ].forEach(([x, y, z]) => add(ball(0.07), '#fff8ea', x, y, z, 1, 0.55, 1));
      break;
    }
    case 'acorn': {
      add(ball(0.32), '#c98a4b', 0, 0.36, 0, 1, 1.22, 1);
      add(new T.SphereGeometry(0.35, 22, 12, 0, 6.2832, 0, 1.45), '#7c5434', 0, 0.48);
      add(new T.CylinderGeometry(0.035, 0.045, 0.2, 8), '#5f3f28', 0, 0.9);
      add(new T.ConeGeometry(0.05, 0.12, 8), '#a26c38', 0, -0.03).rotation.x = Math.PI;
      break;
    }
    case 'butterfly': {
      add(new T.CylinderGeometry(0.045, 0.03, 0.7, 10), dark, 0, 0.5).rotation.x = 0.5;
      add(ball(0.075), dark, 0, 0.83, 0.17);
      [-1, 1].forEach(d => {
        const w1 = add(ball(0.3), '#ff9b4a', 0.3 * d, 0.68, 0.04, 1, 0.9, 0.08);
        w1.rotation.z = 0.5 * d;
        add(ball(0.13), '#ffe0a8', 0.34 * d, 0.7, 0.07, 1, 0.9, 0.12);
        const w2 = add(ball(0.21), '#f2704a', 0.24 * d, 0.34, -0.04, 1, 0.95, 0.08);
        w2.rotation.z = -0.4 * d;
        const f = add(new T.CylinderGeometry(0.01, 0.01, 0.28, 5), dark, 0.07 * d, 1, 0.24);
        f.rotation.z = -0.4 * d;
      });
      break;
    }
    case 'frog': {
      add(ball(0.38), '#6dbb5a', 0, 0.3, -0.06, 1.05, 0.78, 1.1);
      add(ball(0.32), '#7cc968', 0, 0.44, 0.24, 1.15, 0.72, 0.9);
      add(ball(0.26), '#d9efb4', 0, 0.26, 0.2, 1, 0.8, 0.9);
      [-1, 1].forEach(d => {
        add(ball(0.13), '#7cc968', 0.2 * d, 0.68, 0.26);
        add(ball(0.085), '#ffffff', 0.21 * d, 0.71, 0.34);
        add(ball(0.05), dark, 0.21 * d, 0.71, 0.4);
        add(ball(0.17), '#5da84b', 0.38 * d, 0.2, -0.1, 0.8, 0.9, 1.5);
        add(ball(0.1), '#5da84b', 0.27 * d, 0.05, 0.33, 1.3, 0.35, 1.2);
      });
      break;
    }
    case 'shell': {
      for (let i = 0; i < 9; i++) {
        const a = (i - 4) * 0.27,
          m = add(
            new T.ConeGeometry(0.12, 0.86, 10),
            i % 2 ? '#f6c3a8' : '#fbe0cc',
            Math.sin(a) * 0.36,
            0.14 + Math.cos(a) * 0.36,
            0,
            1,
            1,
            0.6,
          );
        m.rotation.z = Math.PI - a;
      }
      add(new T.CylinderGeometry(0.16, 0.2, 0.14, 16), '#f0a98a', 0, 0.08, 0, 1.2, 1, 0.8);
      break;
    }
    case 'feather': {
      const q = new T.Group();
      q.rotation.set(0.25, 0, -0.5);
      q.position.y = 0.08;
      g.add(q);
      add(new T.CylinderGeometry(0.012, 0.022, 1.15, 6), '#f5f1e6', 0, 0.5, 0, 1, 1, 1, q);
      add(ball(0.26), '#6fb4e8', 0, 0.68, 0, 0.72, 1.7, 0.1, q);
      add(ball(0.16), '#cfe8fa', 0, 0.44, 0.01, 0.8, 1.5, 0.13, q);
      break;
    }
    case 'nest': {
      for (let i = 0; i < 5; i++)
        add(
          new T.TorusGeometry(0.4 - (i % 2) * 0.03, 0.085, 8, 26),
          ['#a8794a', '#8f6238', '#bd8c58'][i % 3]!,
          0,
          0.09 + i * 0.075,
          0,
        ).rotation.x = Math.PI / 2;
      add(new T.CylinderGeometry(0.38, 0.32, 0.1, 22), '#7c5430', 0, 0.12);
      [
        [-0.13, 0.04],
        [0.14, 0.08],
        [0.02, -0.14],
      ].forEach(([x, z], i) => add(ball(0.14), ['#a9dbe8', '#bfe6ee', '#9fd2e2'][i]!, x, 0.32, z, 0.9, 1.15, 0.9));
      break;
    }
    case 'bee': {
      add(ball(0.32), '#f9cc3f', 0, 0.62, 0, 0.92, 0.9, 1.25);
      [-0.16, 0.06, 0.26].forEach(
        (z, i) =>
          (add(new T.CylinderGeometry([0.27, 0.297, 0.245][i]!, [0.27, 0.297, 0.245][i]!, 0.075, 24), dark, 0, 0.62, -z).rotation.x =
            Math.PI / 2),
      );
      add(ball(0.2), dark, 0, 0.66, 0.42);
      [-1, 1].forEach(d => {
        add(ball(0.06), '#ffffff', 0.09 * d, 0.72, 0.58);
        const m = add(ball(0.22), '#ffffff', 0.24 * d, 0.95, -0.04, 1.1, 0.12, 0.75);
        m.rotation.z = 0.5 * d;
        (m.material as Three.MeshStandardMaterial).transparent = true;
        (m.material as Three.MeshStandardMaterial).opacity = 0.75;
      });
      break;
    }
    case 'clover': {
      add(new T.CylinderGeometry(0.025, 0.035, 0.72, 8), '#4f9a4a', 0, 0.36, -0.04).rotation.x = 0.12;
      const top = new T.Group();
      top.position.set(0, 0.74, 0);
      top.rotation.x = 0.85;
      g.add(top);
      for (let i = 0; i < 4; i++) {
        const leaf = new T.Group();
        leaf.rotation.y = (i / 4) * 6.2832 + 0.78;
        top.add(leaf);
        // each leaf is a small heart
        [-1, 1].forEach(d => (add(ball(0.17), i % 2 ? '#58b356' : '#66c062', 0.1 * d, 0, 0.3, 0.92, 0.2, 1.12, leaf).rotation.y = 0.5 * d));
        add(new T.CylinderGeometry(0.008, 0.012, 0.34, 5), '#c9ecb8', 0, 0.035, 0.22, 1, 1, 1, leaf).rotation.x = Math.PI / 2;
      }
      break;
    }
    case 'pinecone': {
      add(ball(0.26), '#6f4a2e', 0, 0.42, 0, 1, 1.5, 1);
      for (let r = 0; r < 6; r++)
        for (let i = 0; i < 8; i++) {
          const a = ((i + (r % 2) / 2) / 8) * 6.2832,
            s = Math.sin(((r + 1.1) / 7) * Math.PI) * 0.3;
          const m = add(ball(0.1), r % 2 ? '#9a6b42' : '#865a36', Math.cos(a) * s, 0.1 + r * 0.13, Math.sin(a) * s, 1, 0.5, 1);
          m.rotation.y = -a;
        }
      break;
    }
    case 'hedgehog': {
      add(ball(0.42), '#7b5a43', 0, 0.36, -0.08, 1, 0.85, 1.15);
      for (let i = 0; i < 54; i++) {
        const u = (i * 0.618) % 1,
          a = u * Math.PI * 2,
          e = 0.15 + ((i * 0.37) % 1) * 1.3,
          d = new T.Vector3(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e) - 0.25).normalize(),
          m = add(new T.ConeGeometry(0.035, 0.2, 6), i % 3 ? '#5d422f' : '#e6cfa8', d.x * 0.44, 0.36 + d.y * 0.38, -0.08 + d.z * 0.5);
        m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d);
      }
      add(ball(0.24), '#eecfa6', 0, 0.3, 0.4, 0.95, 0.85, 1.1);
      add(ball(0.065), dark, 0, 0.32, 0.68);
      [-0.11, 0.11].forEach(x => add(ball(0.045), dark, x, 0.42, 0.57));
      [-0.18, 0.18].forEach(x => add(ball(0.08), '#dcb88c', x, 0.52, 0.3));
      break;
    }
    case 'caterpillar': {
      for (let i = 0; i < 6; i++)
        add(
          ball(0.19 - (i === 5 ? 0 : 0.012 * (5 - i))),
          i % 2 ? '#8ed05c' : '#6fba48',
          0,
          0.2 + Math.sin(i * 1.25) * 0.09,
          -0.62 + i * 0.25,
        );
      add(ball(0.21), '#f3cf55', 0, 0.3, 0.86);
      [-0.08, 0.08].forEach(x => {
        add(ball(0.045), dark, x, 0.36, 1.04);
        add(new T.CylinderGeometry(0.015, 0.015, 0.2, 5), dark, x, 0.56, 0.86);
        add(ball(0.04), '#e8584a', x, 0.67, 0.86);
      });
      break;
    }
    case 'worm': {
      const curve = new T.CatmullRomCurve3(
        [
          [-0.5, 0.05, 0.2],
          [-0.26, 0.12, -0.08],
          [0, 0.38, 0],
          [0.24, 0.14, 0.1],
          [0.5, 0.22, -0.12],
        ].map(([x, y, z]) => new T.Vector3(x, y, z)),
      );
      add(new T.TubeGeometry(curve, 40, 0.09, 12), '#e79a94');
      add(ball(0.092), '#e79a94', 0.5, 0.22, -0.12);
      add(ball(0.03), dark, 0.54, 0.28, -0.06);
      add(ball(0.09), '#d47f7b', 0, 0.38, 0, 1.2, 1.15, 1.15);
      add(new T.SphereGeometry(0.3, 16, 8, 0, 6.2832, 0, 1.57), '#8a6242', -0.52, 0, 0.22, 1, 0.45, 1);
      break;
    }
    default: {
      add(new T.CylinderGeometry(0.035, 0.05, 0.95, 8), '#5aa04a', 0, 0.47);
      [-1, 1].forEach(d => (add(ball(0.18), '#67b455', 0.19 * d, 0.36 + (d > 0 ? 0.14 : 0), 0, 1.2, 0.22, 0.6).rotation.z = 0.5 * d));
      const head = new T.Group();
      head.position.set(0, 1, 0.02);
      head.rotation.x = 1.15;
      g.add(head);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.2832;
        add(ball(0.13), i % 2 ? '#fbc62f' : '#ffd95c', Math.cos(a) * 0.31, 0, Math.sin(a) * 0.31, 1.5, 0.3, 0.75, head).rotation.y = -a;
      }
      add(ball(0.22), '#7a4f2c', 0, 0.02, 0, 1, 0.45, 1, head);
    }
  }
  return g;
}

/* ---- where they lie today */
function dice(text: string): () => number {
  let a = 7;
  for (const c of text) a = (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0;
  return () => {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    return a / 4294967296;
  };
}
interface Day {
  d: string;
  got: string[];
}
export const book = (): Record<string, string> => (progress()?.bk as Record<string, string> | undefined) ?? {};
const day = (): Day => {
  const g = progress(),
    d = todayStr();
  const v = g?.bkd as Day | undefined;
  return v?.d === d ? v : { d, got: [] };
};

export function todaysFinds(): { id: string; x: number; z: number }[] {
  const r = dice('finds' + todayStr()),
    had = book(),
    got = day().got,
    // new ones first, so the book fills up
    order = FINDS.map(f => ({ id: f.id, k: r() + (had[f.id] && !got.includes(f.id) ? 1 : 0) })).sort((a, b) => a.k - b.k);
  const ids = [...got, ...order.map(o => o.id).filter(i => !got.includes(i))].slice(0, 5),
    out: { id: string; x: number; z: number }[] = [];
  for (let n = 0; out.length < ids.length && n < 900; n++) {
    const a = r() * 6.2832,
      d = 26 + r() * (RAILS - 30),
      x = Math.cos(a) * d,
      z = Math.sin(a) * d;
    if (d > EDGE || !free(x, z, 1.4) || out.some(o => Math.hypot(o.x - x, o.z - z) < 20)) continue;
    out.push({ id: ids[out.length]!, x, z });
  }
  return out;
}

export interface Hidden {
  step(dt: number, t: number): void;
  left(): number;
}
export function hideFinds(w: Island, found: (f: Find, isNew: boolean) => void): Hidden {
  const { T } = w,
    got = new Set(day().got);
  const glow = drawn(T, 64, 64, c => {
    const g = c.createRadialGradient(32, 32, 1, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,246,196,1)');
    g.addColorStop(0.3, 'rgba(255,224,128,.6)');
    g.addColorStop(1, 'rgba(255,220,120,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const list = todaysFinds()
    .filter(f => !got.has(f.id))
    .map(f => {
      const s = new Stand(w, f.x, f.z),
        m = findMesh(T, f.id);
      m.scale.setScalar(0.95);
      s.g.add(m);
      const lights = [0, 1, 2].map(() => {
        const q = new T.Sprite(new T.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
        s.g.add(q);
        return q;
      });
      return { ...f, s, m, lights, gone: 0 };
    });
  return {
    left: () => list.filter(f => !f.gone).length,
    step(dt, time) {
      for (const f of list) {
        const d = Math.hypot(w.me.position.x - f.x, w.me.position.z - f.z);
        if (d > 34) {
          f.s.g.visible = false;
          continue;
        }
        if (f.gone > 1) continue;
        f.s.g.visible = true;
        f.m.rotation.y = Math.sin(time * 0.7 + f.x) * 0.5;
        f.lights.forEach((q, i) => {
          const k = (time * 0.45 + i / 3) % 1;
          q.position.set(Math.cos(i * 2.1 + f.z) * 0.6, 0.3 + k * 1.6, Math.sin(i * 2.1 + f.z) * 0.6);
          q.scale.setScalar(0.42 * Math.sin(k * Math.PI));
        });
        if (f.gone) {
          f.gone += dt * 1.6;
          f.m.position.y = f.gone * 1.4;
          f.m.scale.setScalar(Math.max(0.01, 0.95 * (1 - f.gone)));
          if (f.gone > 1) f.s.g.visible = false;
        } else if (d < 1.5 && !w.carry) {
          f.gone = 0.001;
          note(659.25, 0.5, 0.18);
          note(987.77, 0.7, 0.16, 0.1);
          const g = progress(),
            it = FINDS.find(q => q.id === f.id)!,
            isNew = !book()[f.id];
          if (g) {
            g.bk = { ...book(), [f.id]: todayStr() };
            const now = day();
            g.bkd = { d: now.d, got: [...now.got, f.id] };
            if (isNew) award(1);
            touchDay();
            save();
            if (isNew) chime(3);
          }
          found(it, isNew);
        }
      }
    },
  };
}

/** Pictures of all the things for the book, taken from the same models. */
export function portraits(T: T3, ids: string[]): Record<string, string> {
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }),
    out: Record<string, string> = {};
  r.setSize(220, 220, false);
  r.setPixelRatio(1);
  const cam = new T.PerspectiveCamera(30, 1, 0.1, 20);
  for (const id of ids) {
    const sc = new T.Scene(),
      m = findMesh(T, id),
      box = new T.Box3().setFromObject(m),
      c = box.getCenter(new T.Vector3()),
      size = box.getSize(new T.Vector3()).length();
    sc.add(m, new T.HemisphereLight('#ffffff', '#cfe3c8', 0.85));
    const sun = new T.DirectionalLight('#fff3dc', 0.75);
    sun.position.set(2, 4, 3);
    sc.add(sun);
    m.rotation.y = id === 'butterfly' || id === 'shell' || id === 'feather' ? 0.25 : 0.65;
    cam.position.set(c.x, c.y + size * 0.75, c.z + size * 1.95);
    cam.lookAt(c);
    r.render(sc, cam);
    out[id] = r.domElement.toDataURL('image/png');
    m.traverse(o => {
      const q = o as Three.Mesh;
      q.geometry?.dispose();
      (q.material as Three.Material | undefined)?.dispose();
    });
  }
  r.dispose();
  r.forceContextLoss();
  return out;
}
