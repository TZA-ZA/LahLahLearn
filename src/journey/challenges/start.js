import { NI, arenaPos, balloonMesh, beamMesh, byTime, eggMesh, lanternMesh, set_CH } from './pieces.js';
import {
  bopMole,
  chud,
  moleMesh,
  newMusicRound,
  startSled,
  updCatch,
  updCourse,
  updFind,
  updGrab,
  updHop,
  updMoles,
  updMusic,
  updPearls,
  updSort,
} from './play.js';
import { TAU, rand } from '../core/helpers.js';
import { T_ } from '../core/language.js';
import { startFar } from '../far/games';
import { MODE } from '../core/play-styles.js';
import { diff } from '../core/save.js';
import { PL } from '../player/player.js';
import { babyMesh, coinMesh } from '../scene/collectibles.js';
import { STAR_GEO, T, W, add, basic, canvasTex, glowTex, rr, scene, shadowed, sprite, std } from '../three/core.js';
import { say } from '../ui/messages.js';
import { jcard } from '../ui/stop-card.js';
import { MOON, Y_W, ZONES, terrainH } from '../world/zones.js';

export function startChallenge(st) {
  const [cx, cz] = st.pos,
    l = diff(),
    water = st.raft,
    c = { st, t: 0, got: 0, need: 0, items: [], plats: [], objs: [], ended: false, spawnT: 0, spawned: 0, total: 0, easy: false, miss: 0 };
  set_CH(c);
  const keep = o => {
    scene.add(o);
    c.objs.push(o);
    return o;
  };
  W.arena.position.set(cx, water ? Y_W + 0.06 : 0.08, cz);
  W.arena.visible = !['lantern', 'eggs', 'sled'].includes(st.t);
  W.beam.visible = false;
  W.arrow.visible = false;
  if (st.t === 'coins') {
    c.need = NI(12);
    const av = [];
    for (let k = 0; k < c.need; k++) {
      const p = arenaPos(cx, cz, 2.5, 8.4, av, 2, { water });
      av.push(p);
      const m = keep(coinMesh());
      m.scale.setScalar(1.25);
      /* on the moon a jump goes much higher, so some coins hang high up */
      const moon = st.zone === MOON,
        y = water ? Y_W + 0.55 : moon ? [1, 2.7, 3.9][k % 3] : k % 4 === 3 ? 1.9 : 1;
      m.position.set(p[0], y, p[1]);
      c.items.push({ m, x: p[0], y, z: p[1], on: true });
    }
    c.upd = updGrab;
    c.rate = () => byTime(c, 24, 45);
    say(
      water
        ? 'Swim and grab the coins!'
        : st.zone === MOON
          ? 'Jump high! You are light on the moon.'
          : 'Grab all the coins! Some need a jump!',
      3200,
      true,
    );
  }
  if (st.t === 'balloons') {
    c.need = NI(8);
    const av = [],
      cols = ['#ff6b6b', '#ffd23f', '#7bd389', '#6ec6ff', '#c792ea', '#ff9fcb'];
    for (let k = 0; k < c.need; k++) {
      const p = arenaPos(cx, cz, 2.5, 8, av, 2.2, { water });
      av.push(p);
      const m = keep(balloonMesh(cols[k % 6]));
      const y = water ? Y_W + 0.9 : k % 3 === 0 ? 1.5 : rand(2.1, 2.6);
      m.position.set(p[0], y, p[1]);
      c.items.push({ m, x: p[0], y, z: p[1], on: true, ph: rand(0, 6), pop: 1 });
    }
    c.upd = updGrab;
    c.rate = () => byTime(c, 26, 48);
    say(MODE().calmGames ? 'Touch the balloons and they float up into the sky.' : 'Jump into the balloons to pop them!', 3200, true);
  }
  if (st.t === 'catch' || st.t === 'party') {
    c.total = NI(st.t === 'party' ? 18 : 12);
    c.need = c.total;
    c.upd = updCatch;
    say(st.t === 'party' ? 'Catch the rainbow stars!' : 'Run under them to catch them!', 3200, true);
  }
  if (st.t === 'hop') {
    const n = 5,
      a0 = Math.atan2(PL.z - cz, PL.x - cx),
      pl = [];
    for (let k = 0; k < n; k++) {
      const a = a0 + 0.55 + k * 1.0,
        r = 4.4;
      pl.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, 0.75 + k * 0.7]);
    }
    const col =
      st.zone === 5
        ? ['#bfe9ff', '#9fd8ff', '#d6f1ff', '#8fd0ff', '#e6f7ff']
        : st.zone === 6
          ? ['#5a4a48', '#6a5a50', '#5a4a48', '#6a5a50', '#5a4a48']
          : st.zone === 4
            ? ['#ff5c8a', '#ffd84d', '#7bd389', '#6ec6ff', '#c792ea']
            : st.zone === 9
              ? ['#4fa958', '#6cc267', '#439b50', '#7fcf6f', '#5cb562']
              : ['#ef5350', '#ff8a65', '#ba68c8', '#ef5350', '#ffb74d'];
    pl.forEach(([x, z, top], k) => {
      const g = keep(new T.Group());
      g.position.set(x, 0, z);
      add(
        new T.CylinderGeometry(0.4, 0.55, top, 12),
        std(st.zone === 6 ? '#3a302e' : st.zone === 5 ? '#e8f6ff' : st.zone === 9 ? '#8a6a4a' : '#fff3e0'),
        0,
        top / 2,
        0,
        g,
      );
      const cap = add(
        new T.SphereGeometry(1.45, 22, 12, 0, TAU, 0, Math.PI / 2),
        std(col[k], st.zone === 5 ? { roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.92 } : { roughness: 0.35 }),
        0,
        top - 0.02,
        0,
        g,
      );
      cap.scale.y = 0.25;
      if (st.zone === 6)
        add(new T.CircleGeometry(0.9, 16), std('#ff7a2a', { emissive: 0xff5a00, emissiveIntensity: 0.7 }), 0, top + 0.36, 0, g).rotation.x =
          -Math.PI / 2;
      shadowed(g, true, true);
      c.plats.push({ x, z, r: 1.4, top: top + 0.33, kind: 'hop' });
    });
    const last = pl[n - 1],
      star = keep(new T.Mesh(STAR_GEO(), std('#ffd23f', { emissive: 0x7a5200, emissiveIntensity: 0.6, roughness: 0.3 })));
    star.scale.setScalar(1.3);
    star.position.set(last[0], last[2] + 1.6, last[1]);
    c.items.push({ m: star, x: last[0], y: last[2] + 0.33, z: last[1], on: true });
    c.need = 1;
    c.upd = updHop;
    say('Hop up to the star!', 3200, true);
  }
  if (st.t === 'lantern' || st.t === 'eggs') {
    const Z = ZONES[st.zone],
      av = [],
      near = MODE().short;
    c.need = near ? 4 : NI(6);
    for (let k = 0; k < c.need; k++) {
      let p = near ? arenaPos(cx, cz, 4, 15, av, 3.5) : null;
      for (let g = 0; g < 200 && !p; g++) {
        const q = [Z.c[0] + rand(-1, 1) * (Z.r - 3), Z.c[1] + rand(-1, 1) * (Z.r - 3)];
        if (Math.hypot(q[0] - Z.c[0], q[1] - Z.c[1]) > Z.r - 3 || terrainH(q[0], q[1]) < 0) continue;
        if (W.col.some(o => Math.hypot(o.x - q[0], o.z - q[1]) < o.r + 1.2)) continue;
        if (av.some(a => Math.hypot(a[0] - q[0], a[1] - q[1]) < 6)) continue;
        p = q;
      }
      p = p || arenaPos(cx, cz, 3, 10, av, 3);
      av.push(p);
      const m = keep(st.t === 'eggs' ? eggMesh() : lanternMesh());
      m.position.set(p[0], 0, p[1]);
      const bm = keep(beamMesh(st.t === 'eggs' ? '#b6ff7a' : '#ffcf7a'));
      bm.position.set(p[0], 6, p[1]);
      c.items.push({ m, bm, x: p[0], y: 0.5, z: p[1], on: true, mm: 1 });
    }
    c.upd = updFind;
    c.rate = () => byTime(c, 95, 175);
    say(
      st.t === 'eggs'
        ? 'Find the ' + c.need + ' dino eggs! Look for green lights.'
        : 'Find the ' + c.need + ' lanterns! Look for the lights.',
      3800,
      true,
    );
  }
  if (st.t === 'race' || st.t === 'rings') {
    const n = st.t === 'rings' ? 8 : 6,
      a0 = Math.atan2(PL.z - cz, PL.x - cx),
      pts = [];
    for (let k = 0; k < n; k++) {
      const a = a0 + ((k + 1) / n) * TAU * 0.92;
      let best = null;
      for (let r = 9; r >= 5; r -= 0.5) {
        const x = cx + Math.cos(a) * r,
          z = cz + Math.sin(a) * r,
          h = terrainH(x, z);
        if (water ? h < Y_W - 1.1 : h > -0.03 && !W.col.some(o => Math.hypot(o.x - x, o.z - z) < o.r + 1)) {
          best = [x, z];
          break;
        }
      }
      pts.push(best || arenaPos(cx, cz, 4, 8, pts, 2, { water }));
    }
    pts.forEach((p, k) => {
      let m;
      if (water) {
        m = keep(
          new T.Mesh(
            new T.TorusGeometry(1.25, 0.16, 10, 28),
            std(k ? '#ff7a3d' : '#ffd23f', { roughness: 0.3, emissive: 0x442200, emissiveIntensity: 0.3 }),
          ),
        );
        m.position.set(p[0], Y_W + 0.4, p[1]);
      } else {
        m = keep(new T.Group());
        m.position.set(p[0], 0, p[1]);
        add(new T.CylinderGeometry(0.06, 0.06, 2.4, 6), std('#ffffff'), 0, 1.2, 0, m);
        add(new T.PlaneGeometry(0.9, 0.6), std(k === n - 1 ? '#222' : '#ff5a8a', { side: T.DoubleSide }), 0.45, 2.1, 0, m);
      }
      const nx = pts[(k + 1) % n];
      m.rotation.y = Math.atan2(nx[0] - p[0], nx[1] - p[1]) + (water ? 0 : Math.PI / 2);
      c.items.push({ m, x: p[0], z: p[1], on: true });
    });
    c.hl = keep(beamMesh('#fff2a0'));
    c.next = 0;
    c.need = n;
    c.noRival = !MODE().rival;
    const rv = babyMesh(st.t === 'rings' ? 'turtle' : ZONES[st.zone].baby);
    rv.scale.multiplyScalar(1.6);
    keep(rv);
    c.rival = { m: rv, x: cx, z: cz, k: 0, sp: (water ? 3.4 : 5.6) * [0.5, 0.62, 0.75][l - 1], done: -1 };
    if (c.noRival) rv.visible = false;
    c.upd = updCourse;
    say(
      c.noRival
        ? water
          ? 'Swim through the glowing rings, one by one.'
          : 'Walk to each flag, one by one.'
        : water
          ? 'Swim through the rings! Beat the turtle!'
          : st.zone === 10
            ? 'Race to every flag! Can you beat the camel?'
            : 'Race to every flag! Can you beat the crab?',
      3600,
      true,
    );
  }
  if (st.t === 'pearls') {
    c.need = NI(6);
    const av = [];
    for (let k = 0; k < c.need; k++) {
      const p = arenaPos(cx, cz, 3, 15, av, 2.2, { water: 1, hmax: -2.05 });
      av.push(p);
      const y = terrainH(p[0], p[1]);
      const m = keep(
        new T.Mesh(
          new T.SphereGeometry(0.28, 16, 12),
          std('#ffffff', { roughness: 0.1, metalness: 0.3, emissive: 0x5566aa, emissiveIntensity: 0.5 }),
        ),
      );
      m.position.set(p[0], y + 0.35, p[1]);
      m.renderOrder = -2;
      const gl = keep(sprite(glowTex(200, 220, 255), 2.2, { blending: T.AdditiveBlending, opacity: 0.75 }));
      gl.position.copy(m.position);
      gl.renderOrder = -2;
      c.items.push({ m, gl, x: p[0], y: y + 0.35, z: p[1], on: true, mm: 1 });
    }
    c.upd = updPearls;
    c.rate = () => byTime(c, 50, 90);
    say('Tap Dive to swim down and grab the pearls!', 3800, true);
  }
  if (st.t === 'moles') {
    const holes = [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * TAU,
        x = cx + Math.cos(a) * 4.6,
        z = cz + Math.sin(a) * 4.6;
      const hl = keep(new T.Mesh(new T.CircleGeometry(0.75, 20), basic('#4a3220')));
      hl.rotation.x = -Math.PI / 2;
      hl.position.set(x, 0.05, z);
      const rim = keep(new T.Mesh(new T.TorusGeometry(0.78, 0.14, 8, 20), std('#8d6e43')));
      rim.rotation.x = Math.PI / 2;
      rim.position.set(x, 0.08, z);
      const mo = keep(moleMesh());
      const hb = new T.Mesh(new T.SphereGeometry(1.05, 8, 6), basic('#000'));
      hb.material.visible = false;
      hb.position.y = 0.5;
      mo.add(hb);
      mo.position.set(x, -1, z);
      holes.push({ x, z, mo, up: 0, t: 0 });
    }
    c.holes = holes;
    c.total = NI(l === 1 ? 14 : 16);
    c.need = c.total;
    c.tapables = holes.map(h => h.mo);
    c.onTapHit = o => {
      const h = holes.find(h => {
        let p = o;
        while (p) {
          if (p === h.mo) return true;
          p = p.parent;
        }
        return false;
      });
      if (h) bopMole(h);
    };
    c.upd = updMoles;
    say(MODE().calmGames ? 'Tap a mole to wave hello!' : 'Tap the moles to bop them!', 3400, true);
  }
  if (st.t === 'sort') {
    const cols =
        st.zone === 2
          ? [
              ['pink', '#ff8fb8'],
              ['blue', '#5aa8ff'],
              ['yellow', '#ffd23f'],
            ]
          : [
              ['red', '#ef4444'],
              ['blue', '#3b82f6'],
              ['yellow', '#facc15'],
            ],
      a0 = Math.atan2(PL.z - cz, PL.x - cx) + Math.PI;
    c.baskets = cols.map((cl, k) => {
      const a = a0 + (k - 1) * 1.1,
        x = cx + Math.cos(a) * 5.2,
        z = cz + Math.sin(a) * 5.2;
      const g = keep(new T.Group());
      g.position.set(x, 0, z);
      add(new T.CylinderGeometry(0.9, 0.7, 0.9, 16, 1, true), std(cl[1], { side: T.DoubleSide, roughness: 0.6 }), 0, 0.45, 0, g);
      add(new T.CircleGeometry(0.7, 16), std('#6b4a2c'), 0, 0.05, 0, g).rotation.x = -Math.PI / 2;
      const rim = add(new T.TorusGeometry(0.9, 0.08, 8, 20), std('#ffffff'), 0, 0.9, 0, g);
      rim.rotation.x = Math.PI / 2;
      const lb = sprite(
        canvasTex(128, 64, q => {
          q.fillStyle = cl[1];
          rr(q, 4, 4, 120, 56, 20);
          q.fill();
          q.fillStyle = '#fff';
          q.font = '700 30px Fredoka,system-ui,sans-serif';
          q.textAlign = 'center';
          q.textBaseline = 'middle';
          q.fillText(T_(cl[0]).toUpperCase(), 64, 34, 112);
        }),
        1.6,
      );
      lb.scale.set(1.6, 0.8, 1);
      lb.position.y = 2;
      g.add(lb);
      shadowed(g);
      return { x, z, name: cl[0], col: cl[1], g, n: 0 };
    });
    const av = c.baskets.map(b => [b.x, b.z]);
    c.need = MODE().short ? 3 : 6;
    for (let k = 0; k < 6; k++) {
      const cl = cols[k % 3],
        p = arenaPos(cx, cz, 2.5, 8.5, av, 1.8);
      av.push(p);
      const m = keep(
        st.zone === 2
          ? new T.Mesh(new T.ConeGeometry(0.35, 0.5, 8), std(cl[1], { roughness: 0.4 }))
          : new T.Mesh(new T.SphereGeometry(0.35, 14, 10), std(cl[1], { roughness: 0.3 })),
      );
      m.position.set(p[0], 0.4, p[1]);
      if (st.zone === 2) m.rotation.x = Math.PI / 2;
      c.items.push({ m, x: p[0], y: 0.4, z: p[1], on: true, col: cl[0], ph: rand(0, 6) });
    }
    c.carry = null;
    c.upd = updSort;
    c.rate = () => (c.miss <= 1 && c.t < 60 ? 3 : c.miss <= 3 ? 2 : 1);
    say('Pick up a shell and put it in the basket with the same colour!', 4200, true);
  }
  if (st.t === 'music') {
    const a0 = Math.atan2(PL.z - cz, PL.x - cx),
      cols = ['#ff6b6b', '#ffb347', '#ffe066', '#7bd389', '#6ec6ff'];
    c.pads = cols.map((cl, k) => {
      const a = a0 + (k - 2) * 0.62,
        x = cx + Math.cos(a) * 5,
        z = cz + Math.sin(a) * 5;
      const m = keep(new T.Mesh(new T.CylinderGeometry(1, 1.05, 0.14, 24), std(cl, { roughness: 0.35, emissive: 0x000000 })));
      m.position.set(x, 0.07, z);
      m.receiveShadow = true;
      return { x, z, m, col: cl, on: 0 };
    });
    c.round = 0;
    c.lens = (l === 1 ? [2, 3, 3, 4] : l === 2 ? [3, 3, 4, 5] : [3, 4, 5, 6]).slice(0, MODE().short ? 2 : 4);
    c.need = c.lens.length;
    c.phase = 'demo';
    c.seq = [];
    c.inp = 0;
    c.onPad = -1;
    c.upd = updMusic;
    newMusicRound(c);
    say('Watch and listen, then hop on the stones in the same order!', 3800, true);
  }
  if (st.t === 'sled') {
    startSled(c);
  }
  startFar(c, keep);
  chud();
  jcard(true);
}
