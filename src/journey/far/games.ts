/* The new 3D games of the second chapter: fly a wau through rings, plant rice, dig for a skeleton, join the stars and
   fly the rocket. Each one fills in the shared game object `c` (see challenges/start.js) and gives it an `upd`. */
import type { Group, Material, Mesh, MeshStandardMaterial, Object3D, Sprite } from 'three';
import { pic as emoji } from '../art/icons.js';
import { endChallenge } from '../challenges/finish.js';
import { NI, arenaPos, byTime } from '../challenges/pieces.js';
import { $, TAU, clamp, pick, rand, shuffle } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { diff } from '../core/save.js';
import { confetti, particle, trailTex } from '../effects/particles.js';
import { floatScreen } from '../player/input.js';
import { CAM, INPUT, PL } from '../player/player.js';
import { sfx, speak } from '../sound/audio.js';
import { EMOJI_FONT, STAR_GEO, T, W, basic, canvasTex, glowTex, scene, sprite, std } from '../three/core.js';
import { TIME } from '../three/loop.js';
import { flash, say } from '../ui/messages.js';
import { ROCKET_POS, terrainH } from '../world/zones.js';
import { WAU, cyl, flame, mat, put, rocketMesh, wau } from './landmarks';

type P2 = [x: number, z: number];
export interface Game {
  st: { pos: P2; zone: number; t: string };
  t: number;
  got: number;
  need: number;
  miss: number;
  ended: boolean;
  easy: boolean;
  runner?: boolean;
  /** what the bar at the top shows */
  hud?: () => string;
  steer?: (d: number) => void;
  clean?: () => void;
  upd: (c: Game, dt: number) => void;
}
type Keep = <O extends Object3D>(o: O) => O;

export const FAR_GAMES = ['kites', 'plant', 'dig', 'stars', 'rocket'];

const sparks = (x: number, y: number, z: number, col: string, n = 10): void => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    particle(trailTex('t-sparkle'), x, y, z, {
      vx: Math.cos(a) * 2.6,
      vz: Math.sin(a) * 2.6,
      vy: rand(0.4, 2.6),
      g: 4,
      life: 0.7,
      s: 0.5,
      s1: 0.1,
      col,
      add: true,
    });
  }
};
const spot = (c: Game, r0: number, r1: number, avoid: P2[], gap: number): P2 =>
  arenaPos(c.st.pos[0], c.st.pos[1], r0, r1, avoid, gap) as P2;
const count = (e: string, a: number, b: number): string => `<span class="e">${emoji(e, 30)}</span>${a} / ${b}`;

/* ---------- fly the wau: the kite follows the child, so running under a ring takes the kite through it ---------- */
function kites(c: Game, keep: Keep): void {
  const HIGH = 4.7,
    k = keep(wau(pick(WAU as unknown as (typeof WAU)[number][]))),
    line = keep(new T.Line(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }))),
    pts = new Float32Array(14 * 3),
    at: P2[] = [];
  line.geometry.setAttribute('position', new T.BufferAttribute(pts, 3));
  line.frustumCulled = false;
  k.scale.setScalar(0.8);
  k.position.set(PL.x, HIGH - 1, PL.z);
  const rings = Array.from({ length: NI(7) }, (_, i) => {
    const p = spot(c, 3.6, 9.4, at, 3.4);
    at.push(p);
    const col = ['#ff6b6b', '#ffd23f', '#7bd389', '#6ec6ff', '#c792ea'][i % 5]!,
      g = keep(new T.Group());
    g.position.set(p[0], HIGH, p[1]);
    put(new T.TorusGeometry(1.3, 0.14, 12, 34), std(col, { roughness: 0.3, emissive: col, emissiveIntensity: 0.25 }), 0, 0, 0, g);
    // a mark on the ground and a thin line show where to stand
    const beam = keep(new T.Group());
    beam.position.set(p[0], 0, p[1]);
    const spotMark = put(
      new T.RingGeometry(0.95, 1.25, 36),
      basic(col, { transparent: true, opacity: 0.85, depthWrite: false }),
      0,
      0.08,
      0,
      beam,
    );
    spotMark.rotation.x = -Math.PI / 2;
    put(
      cyl(0.035, 0.035, HIGH - 1.4, 6),
      basic('#ffffff', { transparent: true, opacity: 0.55, depthWrite: false }),
      0,
      (HIGH - 1.4) / 2,
      0,
      beam,
    );
    return { g, beam, x: p[0], z: p[1], on: true };
  });
  c.need = rings.length;
  c.hud = () => count('🪁', c.got, c.need);
  CAM.pitch = Math.min(CAM.pitch, 0.32);
  let vx = 0;
  c.upd = (_c, dt) => {
    const sp = Math.hypot(PL.vx || 0, PL.vz || 0),
      up = HIGH - 0.9 + Math.min(1, sp / 3.5) * 0.95 + PL.y * 0.8,
      tx = PL.x - Math.sin(PL.face) * 0.5,
      tz = PL.z - Math.cos(PL.face) * 0.5,
      ease = Math.min(1, dt * 4.5),
      was = k.position.x;
    k.position.x += (tx - k.position.x) * ease;
    k.position.z += (tz - k.position.z) * ease;
    k.position.y += (up + Math.sin(TIME * 2) * 0.1 - k.position.y) * Math.min(1, dt * 3);
    vx += ((k.position.x - was) / Math.max(dt, 0.001) - vx) * Math.min(1, dt * 4);
    k.rotation.set(-0.35, CAM.yaw, clamp(-vx * 0.05, -0.5, 0.5) + Math.sin(TIME * 2.4) * 0.09);
    (k.userData.tails as Mesh[]).forEach((m, q) => (m.rotation.z = Math.sin(TIME * 6 + q * 2) * 0.3));
    for (let i = 0; i < 14; i++) {
      const u = i / 13;
      pts[i * 3] = PL.x + (k.position.x - PL.x) * u;
      pts[i * 3 + 1] = PL.y + 1 + (k.position.y - 0.7 - PL.y - 1) * u - Math.sin(u * Math.PI) * 0.35;
      pts[i * 3 + 2] = PL.z + (k.position.z - PL.z) * u;
    }
    line.geometry.attributes.position!.needsUpdate = true;
    for (const r of rings) {
      if (!r.on) continue;
      r.g.rotation.y += dt * 0.9;
      if (Math.hypot(k.position.x - r.x, k.position.z - r.z) > 1.25 || k.position.y < HIGH - 0.75) continue;
      r.on = r.g.visible = r.beam.visible = false;
      c.got++;
      sfx('note', c.got);
      sparks(r.x, HIGH, r.z, '#ffffff', 14);
      floatScreen(c.got + ' / ' + c.need, r.x, HIGH + 0.6, r.z, '#fff');
    }
    if (c.got >= c.need) endChallenge(byTime(c, 32, 60));
  };
  say('Run and steer your kite through the rings!', 3600, true);
}

/* ---------- plant the rice: walk over every patch, then the field turns to gold ---------- */
function plant(c: Game, keep: Keep): void {
  const [cx, cz] = c.st.pos,
    short = MODE().short,
    rings: [number, number][] = short
      ? [[8, 4.6]]
      : [
          [8, 4.5],
          [13, 7],
        ],
    mud = mat('#8a6a43', { roughness: 1 }),
    wet = mat('#7fb9b4', { roughness: 0.1, metalness: 0.05 }),
    blade = new T.ConeGeometry(0.075, 0.95, 5);
  blade.translate(0, 0.47, 0);
  const plots = rings
    .flatMap(([n, r], ring) =>
      Array.from({ length: n }, (_, i) => {
        const a = (i / n) * TAU + ring * 0.2,
          x = cx + Math.cos(a) * r,
          z = cz + Math.sin(a) * r,
          g = keep(new T.Group());
        g.position.set(x, 0, z);
        put(cyl(1.12, 1.18, 0.14, 26), mud, 0, 0.04, 0, g).receiveShadow = true;
        put(new T.CircleGeometry(0.96, 26), wet, 0, 0.125, 0, g).rotation.x = -Math.PI / 2;
        const rice: Group = new T.Group(),
          green = mat(['#6bbb41', '#7cc94a', '#8fd65a'][i % 3]!, { roughness: 0.8 }) as MeshStandardMaterial;
        g.add(rice);
        for (let q = 0; q < 9; q++) {
          const b = (q / 8) * TAU,
            d = q ? 0.52 : 0,
            m = put(blade, green, Math.cos(b) * d, 0.1, Math.sin(b) * d, rice);
          m.rotation.set(Math.sin(b) * 0.22, 0, -Math.cos(b) * 0.22);
          m.castShadow = true;
        }
        rice.scale.setScalar(0.001);
        return { x, z, rice, green, up: -1 };
      }),
    )
    .filter(p => terrainH(p.x, p.z) > -0.05);
  c.need = plots.length;
  c.hud = () => count('🌾', c.got, c.need);
  W.arena.visible = false;
  let gold = -1;
  c.upd = (_c, dt) => {
    for (const p of plots) {
      if (p.up < 0 && Math.hypot(p.x - PL.x, p.z - PL.z) < 1.3 && PL.y < 1.2) {
        p.up = 0;
        c.got++;
        sfx('pop');
        sparks(p.x, 0.3, p.z, '#b8f07a', 7);
        if (c.got === c.need) {
          gold = 0;
          say('The rice is ripe!', 2000, true);
          sfx('chime');
        } else if (c.need - c.got === 1 && MODE().plan) say('Last one!', 1600, true);
      }
      if (p.up >= 0 && p.up < 1) {
        p.up = Math.min(1, p.up + dt * 1.9);
        // it springs up a little too far and settles
        p.rice.scale.setScalar(1 + Math.sin(p.up * Math.PI * 2.2) * 0.28 * (1 - p.up) - (1 - p.up) ** 3);
      }
      if (p.up >= 0) p.rice.rotation.z = Math.sin(TIME * 1.8 + p.x) * 0.05;
      if (gold >= 0) p.green.color.lerp(GOLD, Math.min(1, dt * 2.2));
    }
    if (gold >= 0 && (gold += dt) > 1.7) endChallenge(byTime(c, 45, 85));
  };
  const GOLD = new T.Color('#f2b83a');
  say('Walk over every patch to plant the rice!', 3600, true);
}

/* ---------- dig for fossils: the closer, the faster the sound and the warmer the ring ---------- */
function skeleton(): { g: Group; parts: Group[] } {
  const g: Group = new T.Group(),
    part = (build: (p: Group, m: Material) => void): Group => {
      const p: Group = new T.Group(),
        m = std('#fff4dc', { roughness: 0.5, transparent: true, opacity: 0.26, emissive: 0x6a5a3a, emissiveIntensity: 0.4 }) as Material;
      p.userData.m = m;
      g.add(p);
      build(p, m);
      return p;
    };
  const bone = (p: Group, m: Material, a: [number, number, number], b: [number, number, number], r: number): void => {
    const A = new T.Vector3(...a),
      B = new T.Vector3(...b),
      o = put(cyl(r * 0.8, r, A.distanceTo(B), 9), m, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, p);
    o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize());
    put(new T.SphereGeometry(r * 1.4, 10, 8), m, ...a, p);
  };
  const parts = [
    part((p, m) => {
      put(new T.SphereGeometry(0.34, 18, 14), m, 0, 2.75, 1.5, p).scale.set(0.75, 0.8, 1.3);
      put(new T.SphereGeometry(0.2, 14, 10), m, 0, 2.62, 1.92, p).scale.set(0.8, 0.55, 1.3);
      bone(p, m, [0, 2.6, 1.3], [0, 2.1, 0.95], 0.08);
      bone(p, m, [0, 2.1, 0.95], [0, 1.72, 0.55], 0.09);
      for (const s of [-1, 1])
        put(new T.SphereGeometry(0.075, 10, 8), basic('#6b4a2c', { transparent: true, opacity: 0.6 }), 0.2 * s, 2.85, 1.68, p);
    }),
    part((p, m) => {
      bone(p, m, [0, 1.72, 0.55], [0, 1.62, -0.7], 0.1);
      for (let i = 0; i < 4; i++) {
        const r = put(new T.TorusGeometry(0.4 - Math.abs(i - 1.2) * 0.05, 0.045, 7, 18, Math.PI * 1.5), m, 0, 1.35, 0.42 - i * 0.3, p);
        r.rotation.z = -Math.PI * 0.25;
      }
    }),
    part((p, m) => {
      for (const s of [-1, 1]) {
        bone(p, m, [0.26 * s, 1.55, -0.6], [0.32 * s, 0.85, -0.3], 0.085);
        bone(p, m, [0.32 * s, 0.85, -0.3], [0.32 * s, 0.1, -0.62], 0.07);
        bone(p, m, [0.32 * s, 0.1, -0.62], [0.32 * s, 0.05, -0.25], 0.06);
        bone(p, m, [0.24 * s, 1.5, 0.5], [0.3 * s, 1.15, 0.75], 0.05);
      }
    }),
    part((p, m) => {
      const t: [number, number, number][] = [
        [0, 1.62, -0.7],
        [0, 1.5, -1.2],
        [0, 1.42, -1.7],
        [0, 1.46, -2.2],
        [0, 1.6, -2.65],
      ];
      for (let i = 0; i < 4; i++) bone(p, m, t[i]!, t[i + 1]!, 0.09 - i * 0.018);
    }),
  ];
  return { g, parts };
}
function dig(c: Game, keep: Keep): void {
  const [cx, cz] = c.st.pos,
    sk = skeleton(),
    at: P2[] = [];
  keep(sk.g);
  sk.g.position.set(cx, 0.4, cz);
  sk.g.scale.setScalar(1.05);
  c.need = 4;
  const spots = sk.parts.map((part, i) => {
    const p = spot(c, 4, 9.4, at, 4.6);
    at.push(p);
    return { part, x: p[0], z: p[1], on: true, i };
  });
  const ring = keep(new T.Mesh(new T.TorusGeometry(0.95, 0.07, 8, 36), basic('#4f9bff', { transparent: true, opacity: 0.9 }))) as Mesh,
    paint = ring.material as unknown as { color: InstanceType<typeof T.Color> },
    cold = new T.Color('#4f9bff'),
    hot = new T.Color('#ff4a2e'),
    hole = mat('#b9823f', { roughness: 1 }),
    rim = mat('#f2cd8c', { roughness: 1 });
  ring.rotation.x = -Math.PI / 2;
  let beat = 0,
    work = 0,
    heat = 0;
  c.hud = () =>
    `${count('🦴', c.got, c.need)}<span class="heat" aria-hidden="true">${[0, 1, 2, 3, 4].map(i => `<i class="${heat > i * 0.2 + 0.08 ? 'on' : ''}"></i>`).join('')}</span>`;
  c.upd = (_c, dt) => {
    sk.g.rotation.y += dt * 0.35;
    let best = 1e9,
      s: (typeof spots)[number] | null = null;
    for (const q of spots) {
      const d = Math.hypot(q.x - PL.x, q.z - PL.z);
      if (q.on && d < best) {
        best = d;
        s = q;
      }
    }
    if (!s) return;
    heat = clamp(1 - (best - 0.9) / 8, 0, 1);
    ring.position.set(PL.x, PL.y + 0.1, PL.z);
    paint.color.copy(cold).lerp(hot, heat);
    ring.scale.setScalar(1 + Math.sin(TIME * (3 + heat * 16)) * 0.08);
    beat -= dt;
    if (beat <= 0) {
      beat = 0.13 + (1 - heat) ** 1.4 * 1.15;
      sfx('tick');
    }
    if (best < 1.35) {
      work += dt;
      if (Math.random() < 0.6)
        particle(trailTex('t-sparkle'), s.x + rand(-0.4, 0.4), 0.15, s.z + rand(-0.4, 0.4), {
          vx: rand(-2, 2),
          vz: rand(-2, 2),
          vy: rand(2, 4),
          g: 12,
          life: 0.6,
          s: 0.34,
          s1: 0.2,
          col: '#f2cd8c',
        });
      if (work > 0.8) {
        work = 0;
        s.on = false;
        c.got++;
        (s.part.userData.m as MeshStandardMaterial).opacity = 1;
        const h = keep(new T.Group());
        h.position.set(s.x, 0, s.z);
        put(new T.CircleGeometry(0.62, 22), hole, 0, 0.05, 0, h).rotation.x = -Math.PI / 2;
        put(new T.TorusGeometry(0.72, 0.17, 8, 24), rim, 0, 0.05, 0, h).rotation.x = Math.PI / 2;
        sfx('star', c.got);
        confetti(s.x, 1.2, s.z, 14);
        floatScreen('🦴 ' + c.got + ' / ' + c.need, s.x, 1.9, s.z, '#fff');
        say(
          c.got < c.need
            ? ['You found the head!', 'You found the ribs!', 'You found the legs!', 'You found the tail!'][s.i]!
            : 'The whole dinosaur!',
          2200,
          true,
        );
        if (c.got >= c.need) {
          ring.visible = false;
          setTimeout(() => endChallenge(byTime(c, 55, 100)), 900);
        }
      }
    } else work = 0;
  };
  say('Dig where the sound is fastest!', 3600, true);
}

/* ---------- join the stars: walk to the numbers in order and a picture appears ---------- */
const PICTURES: readonly (readonly [say: string, icon: string, pts: readonly P2[]])[] = [
  [
    'A house!',
    '🏠',
    [
      [-0.72, 0.85],
      [-0.72, -0.12],
      [0, -0.92],
      [0.72, -0.12],
      [0.72, 0.85],
    ],
  ],
  [
    'A fish!',
    '🐟',
    [
      [-0.95, 0],
      [-0.3, -0.58],
      [0.42, -0.22],
      [0.95, -0.7],
      [0.95, 0.7],
      [0.42, 0.22],
      [-0.3, 0.58],
    ],
  ],
  [
    'A kite!',
    '🪁',
    [
      [0, -0.98],
      [0.68, -0.2],
      [0.05, 0.98],
      [-0.68, -0.2],
    ],
  ],
  [
    'A boat!',
    '⛵',
    [
      [-0.95, 0.3],
      [-0.5, 0.88],
      [0.5, 0.88],
      [0.95, 0.3],
      [0.12, 0.3],
      [0.12, -0.95],
    ],
  ],
  [
    'A rocket!',
    '🚀',
    [
      [0, -1],
      [0.42, -0.35],
      [0.42, 0.42],
      [0.88, 0.95],
      [-0.88, 0.95],
      [-0.42, 0.42],
      [-0.42, -0.35],
    ],
  ],
  [
    'A heart!',
    '💖',
    [
      [0, 0.95],
      [-0.85, 0.05],
      [-0.72, -0.72],
      [0, -0.32],
      [0.72, -0.72],
      [0.85, 0.05],
    ],
  ],
];
let lastPicture = -1;
function stars(c: Game, keep: Keep): void {
  const [cx, cz] = c.st.pos;
  let n = Math.floor(Math.random() * PICTURES.length);
  if (n === lastPicture) n = (n + 1) % PICTURES.length;
  lastPicture = n;
  const [name, icon, raw] = PICTURES[n]!,
    step = [1, 2, 5][diff() - 1]!,
    // seen from where the child stands, the picture is the right way up
    a0 = Math.atan2(PL.x - cx, PL.z - cz),
    pts = raw.map(([x, z]): P2 => {
      const X = x * 7.6,
        Z = z * 7.6;
      return [cx + X * Math.cos(a0) + Z * Math.sin(a0), cz - X * Math.sin(a0) + Z * Math.cos(a0)];
    });
  c.need = pts.length;
  const glow = std('#ffe27a', { emissive: 0xffb300, emissiveIntensity: 0.75, roughness: 0.3 }) as Material,
    pale = () => std('#cfc7ff', { emissive: 0x5a3fb0, emissiveIntensity: 0.35, roughness: 0.3 }) as Material,
    y = 0.75;
  const list = pts.map(([x, z], i) => {
    const m = keep(new T.Mesh(STAR_GEO(), pale())) as Mesh;
    m.position.set(x, y, z);
    m.scale.setScalar(1.25);
    const tag = keep(
      sprite(
        canvasTex(128, 128, (q: CanvasRenderingContext2D) => {
          q.fillStyle = '#ffffff';
          q.beginPath();
          q.arc(64, 64, 56, 0, TAU);
          q.fill();
          q.fillStyle = '#4b3a8f';
          q.font = `700 ${step * (i + 1) > 9 ? 64 : 78}px Fredoka,system-ui,sans-serif`;
          q.textAlign = 'center';
          q.textBaseline = 'middle';
          q.fillText(String(step * (i + 1)), 64, 70);
        }),
        1.15,
      ),
    ) as Sprite;
    tag.position.set(x, 2.15, z);
    return { m, tag, x, z };
  });
  const join = (a: P2, b: P2): void => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]),
      l = keep(new T.Mesh(cyl(0.09, 0.09, len, 8), glow)) as Mesh;
    l.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2);
    l.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(b[0] - a[0], 0, b[1] - a[1]).normalize());
  };
  const halo = keep(sprite(glowTex(255, 230, 140), 3.6, { blending: T.AdditiveBlending, opacity: 0.8 })) as Sprite;
  c.hud = () => count(c.got >= c.need ? icon : '⭐', c.got, c.need);
  let on = -1,
    done = -1,
    fill: Mesh | null = null;
  c.upd = (_c, dt) => {
    list.forEach((s, i) => {
      s.m.rotation.y += dt * (i < c.got ? 0.6 : 1.4);
      s.tag.position.y = 2.15 + Math.sin(TIME * 2 + i) * 0.08;
    });
    if (done >= 0) {
      done += dt;
      if (fill) (fill.material as unknown as { opacity: number }).opacity = 0.35 + Math.sin(done * 5) * 0.12;
      if (done > 2.4) endChallenge(c.miss === 0 ? 3 : c.miss <= 2 ? 2 : 1);
      return;
    }
    const next = list[c.got]!;
    halo.position.set(next.x, y, next.z);
    halo.material.opacity = diff() === 1 ? 0.55 + Math.sin(TIME * 4) * 0.3 : 0;
    const hit = list.findIndex(s => Math.hypot(s.x - PL.x, s.z - PL.z) < 1.25);
    if (hit === on) return;
    on = hit;
    if (hit < c.got) return;
    if (hit > c.got) {
      c.miss++;
      sfx('wrong');
      say('Look for number ' + step * (c.got + 1) + '.', 2200, true);
      return;
    }
    list[hit]!.m.material = glow;
    if (hit) join(pts[hit - 1]!, pts[hit]!);
    c.got++;
    sfx('note', c.got);
    sparks(next.x, y, next.z, '#ffe27a', 10);
    if (c.got < c.need) return;
    join(pts[pts.length - 1]!, pts[0]!);
    halo.visible = false;
    const sh = new T.Shape();
    pts.forEach(([x, z], i) => (i ? sh.lineTo(x - cx, -(z - cz)) : sh.moveTo(x - cx, -(z - cz))));
    sh.closePath();
    fill = keep(
      new T.Mesh(new T.ShapeGeometry(sh), basic('#b9a2ff', { transparent: true, opacity: 0.4, side: T.DoubleSide, depthWrite: false })),
    ) as Mesh;
    fill.rotation.x = -Math.PI / 2;
    fill.position.set(cx, 0.6, cz);
    const big = keep(
      sprite(
        canvasTex(256, 256, (q: CanvasRenderingContext2D) => {
          q.font = `190px ${EMOJI_FONT}`;
          q.textAlign = 'center';
          q.textBaseline = 'middle';
          q.fillText(icon, 128, 140);
        }),
        5,
      ),
    ) as Sprite;
    big.position.set(cx, 5.2, cz);
    done = 0;
    sfx('chime');
    confetti(cx, 3, cz, 40);
    say(name, 2600, true);
  };
  say('Walk to the stars in order. Start with ' + step + '.', 3800, true);
}

/* ---------- fly the rocket: count down, lift off, steer through the stars, land ---------- */
function rocketGame(c: Game, keep: Keep): void {
  const [rx, rz] = ROCKET_POS as P2,
    ship = keep(rocketMesh()),
    calm = !!MODE().calmGames,
    SKY = 118,
    N = Math.max(12, NI(26)),
    GAP = 14,
    speed = [15, 17, 19][diff() - 1]! * (calm || MODE().gentle ? 0.72 : 1);
  c.runner = true;
  W.arena.visible = false;
  // the rocket on the pad flies, so the standing one is hidden until it is back
  const standing = scene.children.concat((W.zg as Group[]).flatMap(g => g.children)).find(o => o !== ship && !!o.userData.fire);
  if (standing) standing.visible = false;
  ship.position.set(rx, 0.55, rz);
  ship.scale.setScalar(1.18);
  const body = PL.g as Group;
  const things: { m: Object3D; x: number; y: number; z: number; star: boolean; on: boolean }[] = [];
  const starMat = std('#ffd23f', { emissive: 0xcc8a00, emissiveIntensity: 0.6, roughness: 0.3 }) as Material,
    rockMat = mat('#8b86ad', { flatShading: true, roughness: 0.95 });
  for (let i = 0; i < N; i++) {
    const m = keep(new T.Mesh(STAR_GEO(), starMat)) as Mesh,
      x = Math.sin(i * 0.52) * 7.4,
      y = Math.sin(i * 0.37 + 1) * 3.6,
      z = -36 - i * GAP;
    m.scale.setScalar(2.1);
    m.visible = false;
    things.push({ m, x, y, z, star: true, on: true });
    if (!calm && i > 2 && i % 3 === 0) {
      const r = keep(new T.Mesh(new T.DodecahedronGeometry(1.5 + (i % 4) * 0.25, 0), rockMat)) as Mesh;
      r.visible = false;
      things.push({ m: r, x: -x * 0.9 + (Math.abs(x) < 3 ? 6 : 0), y: -y, z: z - GAP / 2, star: false, on: true });
    }
  }
  c.need = N;
  let phase: 'count' | 'lift' | 'fly' | 'land' = 'count',
    n = 5,
    t = 0,
    x = 0,
    yy = 0,
    vx = 0,
    vy = 0,
    z = 0,
    slow = 0;
  const panel = document.createElement('div');
  panel.className = 'rk-count';
  panel.innerHTML = `<p>Count down: tap 5 first</p><div>${(shuffle([5, 4, 3, 2, 1]) as number[]).map(v => `<button class="btn" data-n="${v}">${v}</button>`).join('')}</div>`;
  document.body.appendChild(panel);
  panel.querySelectorAll('button').forEach(b => {
    b.onclick = () => {
      if (phase !== 'count') return;
      if (Number(b.dataset.n) !== n) {
        c.miss++;
        sfx('wrong');
        b.classList.remove('no');
        void b.offsetWidth;
        b.classList.add('no');
        say('Look for number ' + n + '.', 1800, true);
        return;
      }
      b.disabled = true;
      sfx('note', 6 - n);
      speak(String(n));
      if (--n) return;
      phase = 'lift';
      t = 0;
      panel.remove();
      body.visible = false;
      sfx('whoosh');
      say('Lift off!', 2000, true);
    };
  });
  c.steer = d => {
    vx += d * 9;
  };
  c.clean = () => {
    panel.remove();
    body.visible = true;
    if (standing) standing.visible = true;
  };
  c.hud = () =>
    phase === 'fly' || phase === 'land'
      ? count('⭐', c.got, c.need)
      : `<span class="e">${emoji('🚀', 30)}</span>${phase === 'count' ? n : ''}`;
  const look = new T.Vector3(),
    pos = new T.Vector3();
  const view = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
    pos.set(ax, ay, az);
    look.set(bx, by, bz);
    CAM.runner = { pos, look };
  };
  const smoke = (sx: number, sy: number, sz: number) =>
    particle(trailTex('t-sparkle'), sx + rand(-0.6, 0.6), sy, sz + rand(-0.6, 0.6), {
      vx: rand(-1.4, 1.4),
      vz: rand(-1, 1),
      vy: rand(-2, 0),
      life: 0.9,
      s: 1.1,
      s1: 0.2,
      col: '#ffe1b0',
      add: true,
    });
  c.upd = (_c, dt) => {
    t += dt;
    if (phase === 'count') {
      view(rx + 9, 6.5, rz + 17, rx, 4.6, rz);
      flame(ship, n < 3, TIME);
      return;
    }
    if (phase === 'lift') {
      const h = 1.6 * t * t * t;
      ship.position.set(rx + Math.sin(TIME * 34) * 0.05 * Math.max(0, 1 - t), 0.55 + h, rz);
      flame(ship, true, TIME);
      smoke(rx, 0.6 + h, rz);
      view(rx + 11, 5 + h * 0.72, rz + 19, rx, 5 + h, rz);
      if (t > 3.4) {
        phase = 'fly';
        t = 0;
        flash();
        ship.scale.setScalar(0.5);
        ship.rotation.set(-Math.PI / 2, 0, 0);
        things.forEach(q => (q.m.visible = true));
        CAM.pos.set(rx, SKY + 3, rz + 12);
        CAM.look.set(rx, SKY, rz - 20);
        say(calm ? 'Steer gently and catch the stars.' : 'Catch the stars and mind the rocks!', 3000, true);
      }
      return;
    }
    if (phase === 'fly') {
      const K = INPUT.keys,
        jx = (K.arrowright || K.d ? 1 : 0) - (K.arrowleft || K.a ? 1 : 0) + (INPUT.joy.x || 0),
        jy = (K.arrowup || K.w ? 1 : 0) - (K.arrowdown || K.s ? 1 : 0) - (INPUT.joy.y || 0);
      slow = Math.max(0, slow - dt);
      vx = (vx + jx * 46 * dt) * Math.exp(-dt * 3);
      vy = (vy + jy * 34 * dt) * Math.exp(-dt * 3);
      // a little help: the rocket drifts towards the next star on its own
      const nx = things.find(q => q.star && q.on && q.z < z - 2);
      if (nx && !jx && !jy) {
        vx += clamp(nx.x - x, -4, 4) * dt * (calm || diff() === 1 ? 5 : 2);
        vy += clamp(nx.y - yy, -3, 3) * dt * (calm || diff() === 1 ? 5 : 2);
      }
      x = clamp(x + vx * dt, -11, 11);
      yy = clamp(yy + vy * dt, -6, 6);
      z -= speed * (slow ? 0.5 : 1) * dt;
      ship.position.set(rx + x, SKY + yy, rz + z);
      ship.rotation.set(-Math.PI / 2 + clamp(vy * 0.04, -0.4, 0.4), 0, clamp(-vx * 0.055, -0.6, 0.6));
      flame(ship, true, TIME);
      if (Math.random() < 0.5) smoke(rx + x, SKY + yy, rz + z + 1.2);
      for (const q of things) {
        q.m.position.set(rx + q.x, SKY + q.y, rz + q.z);
        q.m.rotation.y += dt * (q.star ? 2 : 0.7);
        if (!q.star) q.m.rotation.x += dt * 0.5;
        // the middle of the rocket is a little ahead of its foot
        if (!q.on || Math.abs(q.z - (z - 1.8)) > 1.6 || Math.hypot(q.x - x, q.y - yy) > (q.star ? 2.6 : 2)) continue;
        q.on = false;
        if (q.star) {
          q.m.visible = false;
          c.got++;
          sfx('coin');
          sparks(rx + q.x, SKY + q.y, rz + q.z, '#ffe27a', 9);
        } else {
          slow = 1;
          sfx('bonk');
          floatScreen('Oops!', rx + x, SKY + yy + 1.6, rz + z, '#ff8fb8');
        }
      }
      view(rx + x * 0.62, SKY + yy * 0.6 + 3.1, rz + z + 10.5, rx + x * 0.8, SKY + yy * 0.8, rz + z - 14);
      if (z < -44 - (N - 1) * GAP) {
        phase = 'land';
        t = 0;
        flash();
        things.forEach(q => (q.m.visible = false));
        ship.scale.setScalar(1.18);
        ship.rotation.set(0, 0, 0);
        CAM.pos.set(rx + 11, 14, rz + 20);
        CAM.look.set(rx, 16, rz);
        say('Home again!', 2000, true);
      }
      return;
    }
    const u = clamp(t / 2.6, 0, 1),
      h = 20 * (1 - u) ** 2;
    ship.position.set(rx, 0.55 + h, rz);
    flame(ship, u < 0.97, TIME);
    if (u < 1) smoke(rx, 0.6 + h, rz);
    view(rx + 11, 6 + h * 0.4, rz + 20, rx, 4.5 + h * 0.8, rz);
    if (u >= 1 && t > 3.1) {
      body.visible = true;
      const r = c.got / c.need;
      endChallenge(r >= 0.7 ? 3 : r >= 0.4 ? 2 : 1);
    }
  };
  if ($('#chud')) say('Count down with me!', 3000, true);
}

export function startFar(c: Game, keep: Keep): void {
  const g = { kites, plant, dig, stars, rocket: rocketGame }[c.st.t as 'kites'];
  if (g) g(c, keep);
}
