import { $, esc, pick, shuffle } from '../core/dom.js';
import { IC } from '../core/icons.js';
import { P, lvlOf } from '../core/state.js';
import { calmMotion } from '../core/theme.js';
import { WORDS } from '../learn/generators.js';
import { topM } from '../learn/topic-icons.js';
import { sfxPop } from '../sound/effects.js';
import { say } from '../voice/say.js';
import { X3C } from './palette.js';
import { x3Sprite } from './scenery.js';
import { x3Layout, x3Letter, x3Mat, x3Platform, x3Run, x3Shadow, x3Stage } from './stage.js';

const x3Int = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

export function x3Count(T) {
  const S = x3Stage($('#x3v'), T, { cam: [0, 6.2, 7], look: [0, 0.2, 0] });
  let last = 0;
  x3Run(S, {
    skill: 'num',
    mode: 'count',
    round(S, finish) {
      const lvl = lvlOf(topM('num')),
        max = [3, 5, 7, 10][lvl - 1];
      let n;
      do {
        n = x3Int(1, max);
      } while (n === last && max > 1);
      last = n;
      x3Platform(S, 4.4);
      const apples = [];
      let counted = 0;
      const pos = x3Layout(n, S.aspect, 1.6);
      for (let k = 0; k < n; k++) {
        const g = new T.Group(),
          m = x3Mat(T, '#d6513e', { roughness: 0.3, emissive: 0x3a0d06, emissiveIntensity: 0.35 });
        const body = new T.Mesh(new T.SphereGeometry(0.58, 36, 28), m);
        body.scale.y = 0.92;
        g.add(body);
        const st = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 0.24, 8), x3Mat(T, '#6b4a2b'));
        st.position.y = 0.56;
        g.add(st);
        const lf = new T.Mesh(new T.SphereGeometry(0.17, 16, 12), x3Mat(T, '#4f9a58'));
        lf.scale.set(1.6, 0.35, 0.9);
        lf.position.set(0.18, 0.62, 0);
        lf.rotation.z = 0.4;
        g.add(lf);
        g.position.set(pos[k][0], 0.54, pos[k][1]);
        g.userData = { id: k, home: g.position.clone(), to: g.position.clone() };
        x3Shadow(S, pos[k][0], pos[k][1], 0.85);
        S.group.add(g);
        S.click.push(body);
        S.anim.push(g);
        apples.push({ g, m });
      }
      const cnt = v => {
        const e = $('#x3cnt');
        if (e) e.textContent = v;
      };
      S.onPick = id => {
        const a = apples[id];
        if (a.on) return;
        a.on = true;
        counted++;
        a.m.color.set('#f2c14e');
        a.m.emissive.set('#5a3d00');
        a.g.userData.to = a.g.userData.home.clone().add(new T.Vector3(0, 0.5, 0));
        a.g.userData.ts = 1.1;
        const sp = x3Sprite(T, String(counted));
        sp.scale.set(0.8, 0.8, 1);
        sp.position.y = 1.25;
        a.g.add(sp);
        cnt(counted);
        S.burst(a.g.userData.home, 0xf2c14e, 8);
        if (P.prefs.voice) say(String(counted));
      };
      S.rt.push((dt, t) => {
        if (calmMotion()) return;
        apples.forEach((a, k) => {
          if (!a.on) a.g.rotation.y = Math.sin(t * 0.8 + k) * 0.25;
        });
      });
      const pool = new Set([n]);
      while (pool.size < 3) {
        pool.add(x3Int(1, max + 2));
      }
      return {
        prompt: 'How many apples?',
        spoken: 'How many apples?',
        hint: 'Tap each apple to count',
        pic: `<span class="x3cnt tn" id="x3cnt" aria-live="polite">0</span>`,
        answers: shuffle([...pool]).map(v => ({ id: String(v), label: String(v) })),
        ans: String(n),
        reveal() {
          apples.forEach((a, k) => {
            if (a.on) return;
            a.on = true;
            a.m.color.set('#f2c14e');
            a.g.userData.to = a.g.userData.home.clone().add(new T.Vector3(0, 0.35, 0));
            const sp = x3Sprite(T, String(k + 1));
            sp.scale.set(0.8, 0.8, 1);
            sp.position.y = 1.25;
            a.g.add(sp);
          });
          cnt(n);
        },
        after(ok) {
          if (ok) S.burst(new T.Vector3(0, 1.2, 0), 0xf2c14e, 30);
        },
      };
    },
  });
  return S;
}

export function x3Shapes(T) {
  const S = x3Stage($('#x3v'), T, { cam: [0, 4.4, 9.2], look: [0, 0.8, 0] });
  let last = '';
  const DEF = {
    cube: ['cube', () => new T.BoxGeometry(1.35, 1.35, 1.35), 0.68],
    sphere: ['sphere', () => new T.SphereGeometry(0.85, 40, 28), 0.85],
    cone: ['cone', () => new T.ConeGeometry(0.85, 1.7, 40), 0.85],
    cylinder: ['cylinder', () => new T.CylinderGeometry(0.72, 0.72, 1.5, 40), 0.75],
    ring: ['ring', () => new T.TorusGeometry(0.64, 0.27, 20, 48), 0.95],
  };
  x3Run(S, {
    skill: 'pat',
    mode: 'shapes',
    round(S, finish) {
      const lvl = lvlOf(topM('pat')),
        ids = Object.keys(DEF).slice(0, lvl <= 1 ? 3 : lvl === 2 ? 4 : 5);
      const order = shuffle(ids);
      let target;
      do {
        target = pick(ids);
      } while (target === last && ids.length > 1);
      last = target;
      const cols = shuffle(X3C),
        meshes = {},
        pos = x3Layout(order.length, S.aspect, 2.3);
      let locked = false;
      x3Platform(S, Math.max(4.4, order.length > 3 && S.aspect >= 0.8 ? 5.4 : 4.4));
      order.forEach((id, k) => {
        const [nm, geo, y] = DEF[id],
          [x, z] = pos[k];
        const ped = new T.Mesh(new T.CylinderGeometry(0.95, 1.05, 0.32, 40), x3Mat(T, S.p.plat, { roughness: 0.7 }));
        ped.position.set(x, 0.16, z);
        S.group.add(ped);
        const ring = new T.Mesh(new T.TorusGeometry(0.97, 0.04, 8, 48), new T.MeshBasicMaterial({ color: S.p.rim }));
        ring.rotation.x = Math.PI / 2;
        ring.position.set(x, 0.33, z);
        S.group.add(ring);
        const m = new T.Mesh(geo(), x3Mat(T, cols[k % cols.length], { roughness: 0.3 }));
        m.position.set(x, y + 0.34, z);
        m.userData = { id, to: m.position.clone(), base: m.position.y };
        if (id === 'ring') {
          m.rotation.x = 0.35;
        }
        S.group.add(m);
        S.click.push(m);
        S.anim.push(m);
        meshes[id] = m;
      });
      S.onPick = id => {
        if (locked) return;
        locked = true;
        const ok = id === target;
        if (!ok) meshes[id].userData.shake = 0.6;
        finish(ok);
      };
      S.rt.push((dt, t) => {
        Object.values(meshes).forEach((m, k) => {
          if (!calmMotion()) {
            m.rotation.y += dt * 0.55;
            m.userData.to.y = m.userData.base + Math.sin(t * 1.3 + k) * 0.06;
          }
          if (m.userData.shake > 0) {
            m.userData.shake -= dt;
            m.rotation.z = Math.sin(m.userData.shake * 40) * 0.15;
          }
        });
      });
      return {
        prompt: `Find the ${DEF[target][0]}`,
        spoken: `Find the ${DEF[target][0]}`,
        hint: 'Tap the shape',
        answers: order.map(id => ({ id, label: DEF[id][0] })),
        ans: target,
        reveal() {
          const m = meshes[target];
          m.userData.ts = 1.25;
          m.userData.base += 0.4;
          m.userData.to.y = m.userData.base;
        },
        after(ok) {
          order.forEach(id => {
            const m = meshes[id],
              sp = x3Sprite(T, DEF[id][0], { w: 320, h: 128, size: 56, bg: id === target ? '#f2c14e' : '#ffffff', fg: '#14282c' });
            sp.scale.set(2.2, 0.88, 1);
            sp.position.set(m.position.x, 2.5, m.position.z);
            S.group.add(sp);
          });
          if (ok) S.burst(meshes[target].position, 0xf2c14e, 30);
        },
      };
    },
  });
  return S;
}

export function x3Spell(T) {
  const S = x3Stage($('#x3v'), T, { cam: [0, 5.4, 7.4], look: [0, 0, 0.7], maxRot: 0.55 });
  let last = '';
  x3Run(S, {
    skill: 'read',
    mode: 'spell',
    round(S, finish) {
      const lvl = lvlOf(topM('read')),
        lim = lvl <= 1 ? 3 : lvl === 2 ? 4 : 5;
      let pool = WORDS.filter(w => w[0].length <= lim);
      if (!pool.length) pool = WORDS;
      let w;
      do {
        w = pick(pool);
      } while (w[0] === last && pool.length > 1);
      last = w[0];
      const word = w[0],
        cols = ['#3f7a58', '#c4573d', '#4f8a6a', '#2f7d4f', '#a8660a'];
      x3Platform(S, 4.8);
      const letters = word.split('');
      if (lvl >= 2) {
        const ex = 'abcdefghilmnoprstu'.split('').filter(c => !letters.includes(c));
        letters.push(pick(ex));
      }
      const n = letters.length,
        sp = 1.2,
        slotX = k => (k - (word.length - 1) / 2) * sp,
        tall = S.aspect < 0.8 && n > 3,
        spos = x3Layout(n, S.aspect, 1.25);
      for (let k = 0; k < word.length; k++) {
        const sl = new T.Mesh(new T.BoxGeometry(1, 0.06, 1), new T.MeshBasicMaterial({ color: S.p.rim, transparent: true, opacity: 0.35 }));
        sl.position.set(slotX(k), 0.03, tall ? 2.7 : 2.2);
        S.group.add(sl);
      }
      const blocks = [],
        order = shuffle(letters.map((c, k) => k));
      let idx = 0,
        mistakes = 0,
        locked = false;
      order.forEach((src, k) => {
        const ch = letters[src],
          tex = x3Letter(T, ch, cols[k % cols.length]);
        const b = new T.Mesh(new T.BoxGeometry(1, 1, 1), x3Mat(T, '#ffffff', { map: tex, roughness: 0.45 }));
        b.position.set(spos[k][0], 0.52, spos[k][1] - (tall ? 1.1 : 0.9));
        b.userData = { id: k, ch, to: b.position.clone(), ts: 1 };
        x3Shadow(S, b.position.x, b.position.z, 0.8);
        S.group.add(b);
        S.click.push(b);
        S.anim.push(b);
        blocks.push(b);
      });
      S.onPick = (id, o) => {
        if (locked || o.userData.used) return;
        if (o.userData.ch === word[idx]) {
          o.userData.used = true;
          o.userData.to = new T.Vector3(slotX(idx), 0.52, tall ? 2.7 : 2.2);
          S.burst(o.position, 0xffffff, 6);
          idx++;
          if (idx === word.length) {
            locked = true;
            setTimeout(() => {
              S.burst(new T.Vector3(0, 1, tall ? 2.7 : 2.2), 0xf2c14e, 34);
              finish(mistakes === 0);
            }, 500);
          }
        } else {
          mistakes++;
          o.userData.shake = 0.6;
          const h = $('#x3hint');
          if (h) h.textContent = 'Try another letter';
        }
      };
      S.rt.push((dt, t) => {
        blocks.forEach((b, k) => {
          if (!calmMotion() && !b.userData.used) b.rotation.y = Math.sin(t * 0.9 + k * 1.7) * 0.12;
          if (b.userData.shake > 0) {
            b.userData.shake -= dt;
            b.rotation.z = Math.sin(b.userData.shake * 40) * 0.18;
          } else b.rotation.z = 0;
        });
      });
      return {
        prompt: 'Build the word',
        spoken: word,
        hint: 'Tap the letters in order',
        pic: `<span class="x3pic" aria-label="Picture clue">${esc(w[1])}</span>`,
        answers: [],
        ans: '',
        reveal() {},
      };
    },
  });
  return S;
}

function x3Emoji(T, e, size = 1.5) {
  const c = document.createElement('canvas');
  c.width = c.height = 192;
  const g = c.getContext('2d');
  g.font = '132px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(e, 96, 104);
  const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }));
  sp.scale.set(size, size, 1);
  return sp;
}

function x3Pill(T, txt, w = 2.2, hi = false) {
  const sp = x3Sprite(T, txt, { w: 320, h: 128, size: 56, bg: hi ? '#f2c14e' : '#ffffff', fg: '#14282c' });
  sp.scale.set(w, w * 0.4, 1);
  sp.material.depthTest = false;
  sp.renderOrder = 8;
  return sp;
}

function x3Ped(S, x, z, r = 0.95, parent) {
  const T = S.T,
    P0 = parent || S.group,
    ped = new T.Mesh(new T.CylinderGeometry(r, r + 0.1, 0.32, 40), x3Mat(T, S.p.plat, { roughness: 0.7 }));
  ped.position.set(x, 0.16, z);
  P0.add(ped);
  const ring = new T.Mesh(new T.TorusGeometry(r + 0.02, 0.04, 8, 48), new T.MeshBasicMaterial({ color: S.p.rim }));
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, 0.33, z);
  P0.add(ring);
  return ped;
}

function x3Thing(T, kind, col) {
  const g = new T.Group(),
    M = (c, o) => x3Mat(T, c, o || { roughness: 0.35 });
  let body;
  if (kind === 'tree') {
    const t = new T.Mesh(new T.CylinderGeometry(0.14, 0.2, 0.9, 10), M('#8a5a3a', { roughness: 0.8 }));
    t.position.y = 0.45;
    g.add(t);
    body = new T.Mesh(new T.SphereGeometry(0.75, 26, 20), M(col));
    body.position.y = 1.35;
    g.add(body);
  } else if (kind === 'apple') {
    body = new T.Mesh(new T.SphereGeometry(0.58, 32, 24), M(col, { roughness: 0.3, emissive: 0x3a0d06, emissiveIntensity: 0.25 }));
    body.scale.y = 0.92;
    body.position.y = 0.55;
    g.add(body);
    const st = new T.Mesh(new T.CylinderGeometry(0.04, 0.05, 0.24, 8), M('#6b4a2b'));
    st.position.y = 1.06;
    g.add(st);
    const lf = new T.Mesh(new T.SphereGeometry(0.17, 16, 12), M('#4f9a58'));
    lf.scale.set(1.6, 0.35, 0.9);
    lf.position.set(0.18, 1.1, 0);
    lf.rotation.z = 0.4;
    g.add(lf);
  } else if (kind === 'cube') {
    body = new T.Mesh(new T.BoxGeometry(1.1, 1.1, 1.1), M(col));
    body.position.y = 0.55;
    g.add(body);
  } else if (kind === 'cone') {
    body = new T.Mesh(new T.ConeGeometry(0.65, 1.3, 32), M(col));
    body.position.y = 0.65;
    g.add(body);
  } else if (kind === 'star') {
    body = new T.Mesh(new T.OctahedronGeometry(0.7), M(col));
    body.position.y = 0.8;
    g.add(body);
  } else {
    body = new T.Mesh(new T.SphereGeometry(0.6, 32, 24), M(col));
    body.position.y = 0.6;
    g.add(body);
  }
  return { g, body };
}

const X3COLN = [
  ['red', '#e0463c'],
  ['blue', '#3f7fe0'],
  ['yellow', '#f2c230'],
  ['green', '#4fae5c'],
  ['orange', '#f08a2c'],
  ['purple', '#8a5ad0'],
  ['pink', '#f07eb0'],
];

function x3ShapeDef(T) {
  return {
    cube: [() => new T.BoxGeometry(1.35, 1.35, 1.35), 0.68],
    sphere: [() => new T.SphereGeometry(0.85, 40, 28), 0.85],
    cone: [() => new T.ConeGeometry(0.85, 1.7, 40), 0.85],
    cylinder: [() => new T.CylinderGeometry(0.72, 0.72, 1.5, 40), 0.75],
    ring: [() => new T.TorusGeometry(0.64, 0.27, 20, 48), 0.95],
    star: [() => new T.OctahedronGeometry(0.95), 0.95],
  };
}

function x3Shaky(list, dt) {
  list.forEach(g => {
    const u = g.userData;
    if (u.shake > 0) {
      u.shake -= dt;
      g.rotation.z = Math.sin(u.shake * 40) * 0.15;
    } else if (u.shake !== undefined && g.rotation.z !== 0) g.rotation.z = 0;
  });
}

/* 1. Bigger or smaller */
export function x3Big(T) {
  const S = x3Stage($('#x3v'), T, { cam: [0, 4.6, 9.8], look: [0, 0.9, 0] });
  let last = '';
  const KS = [
    ['tree', 'tree', '#5fae72'],
    ['apple', 'apple', '#d6513e'],
    ['ball', 'ball', '#e9b949'],
    ['cube', 'box', '#6a9ad0'],
    ['star', 'star', '#e583ad'],
  ];
  x3Run(S, {
    skill: 'num',
    mode: 'big',
    round(S, finish) {
      const lvl = lvlOf(topM('num'));
      let K;
      do {
        K = pick(KS);
      } while (K[0] === last);
      last = K[0];
      const sizes = lvl >= 3 ? (lvl === 3 ? [0.62, 0.98, 1.4] : [0.8, 1, 1.22]) : lvl === 1 ? [0.62, 1.4] : [0.76, 1.26],
        n = sizes.length,
        big = Math.random() < 0.5;
      const order = shuffle(sizes.map((s, i) => i)),
        want = big ? Math.max(...sizes) : Math.min(...sizes),
        tIdx = order.findIndex(si => sizes[si] === want);
      const pos = x3Layout(n, S.aspect, 2.9);
      x3Platform(S, n > 2 ? 5.6 : 4.8);
      const things = [];
      let locked = false;
      order.forEach((si, k) => {
        const sz = sizes[si],
          t = x3Thing(T, K[0], K[2]);
        t.g.scale.setScalar(sz);
        t.g.position.set(pos[k][0], 0, pos[k][1]);
        t.g.userData = { id: k, sz, to: t.g.position.clone(), shake: 0 };
        x3Shadow(S, pos[k][0], pos[k][1], 0.9 * sz + 0.3);
        S.group.add(t.g);
        t.g.traverse(o => {
          if (o.isMesh) S.click.push(o);
        });
        S.anim.push(t.g);
        things.push(t);
      });
      S.onPick = id => {
        if (locked) return;
        locked = true;
        const ok = id === tIdx;
        if (!ok) things[id].g.userData.shake = 0.6;
        finish(ok);
      };
      S.rt.push((dt, t) => {
        things.forEach((th, k) => {
          if (!calmMotion()) th.g.rotation.y = Math.sin(t * 0.8 + k) * 0.2;
        });
        x3Shaky(
          things.map(th => th.g),
          dt,
        );
      });
      const word = n === 2 ? (big ? 'bigger' : 'smaller') : big ? 'biggest' : 'smallest';
      const sorted = sizes.slice().sort((a, b) => a - b),
        names = n === 2 ? ['smaller', 'bigger'] : ['smallest', 'middle', 'biggest'];
      return {
        prompt: `Tap the ${word} ${K[1]}`,
        spoken: `Tap the ${word} ${K[1]}`,
        hint: 'Tap one',
        answers: [],
        ans: '',
        reveal() {
          const g = things[tIdx].g;
          g.userData.ts = g.scale.x * 1.12;
        },
        after(ok) {
          things.forEach(th => {
            const u = th.g.userData,
              sp = x3Pill(T, names[sorted.indexOf(u.sz)], 1.9, u.sz === want);
            sp.position.set(th.g.position.x, 1.05, th.g.position.z + 0.7);
            S.group.add(sp);
          });
          if (ok) S.burst(things[tIdx].g.position.clone().add(new T.Vector3(0, 1, 0)), 0xf2c14e, 28);
        },
      };
    },
  });
  return S;
}

/* 2. Colour hunt */
export function x3Colour(T) {
  const S = x3Stage($('#x3v'), T, { cam: [0, 4.6, 10], look: [0, 1.5, 0] });
  let last = '';
  x3Run(S, {
    skill: 'pat',
    mode: 'colour',
    round(S, finish) {
      const lvl = lvlOf(topM('pat')),
        n = [3, 4, 5, 6][lvl - 1],
        cols = shuffle(X3COLN).slice(0, n);
      let t;
      do {
        t = pick(cols);
      } while (t[0] === last && cols.length > 1);
      last = t[0];
      const pos = x3Layout(n, S.aspect, 2.2);
      x3Platform(S, n > 4 && S.aspect >= 0.8 ? 5.8 : 4.8);
      const bl = [];
      let locked = false;
      cols.forEach((c, k) => {
        const g = new T.Group(),
          m = x3Mat(T, c[1], { roughness: 0.25 });
        const b = new T.Mesh(new T.SphereGeometry(0.75, 32, 24), m);
        b.scale.y = 1.18;
        b.position.y = 2.1;
        g.add(b);
        const kn = new T.Mesh(new T.ConeGeometry(0.12, 0.2, 8), m);
        kn.position.y = 1.14;
        kn.rotation.x = Math.PI;
        g.add(kn);
        const st = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 0.95, 6), new T.MeshBasicMaterial({ color: '#ffffff' }));
        st.position.y = 0.58;
        g.add(st);
        const wt = new T.Mesh(new T.SphereGeometry(0.12, 10, 8), x3Mat(T, '#7a5632'));
        wt.position.y = 0.1;
        g.add(wt);
        g.position.set(pos[k][0], 0, pos[k][1]);
        g.userData = { id: c[0], ph: k * 1.3, shake: 0 };
        x3Shadow(S, pos[k][0], pos[k][1], 0.6);
        S.group.add(g);
        S.click.push(b, kn);
        S.anim.push(g);
        bl.push({ g, c });
      });
      S.onPick = id => {
        if (locked) return;
        locked = true;
        const ok = id === t[0];
        if (!ok) {
          const o = bl.find(x => x.c[0] === id);
          if (o) o.g.userData.shake = 0.6;
        }
        finish(ok);
      };
      S.rt.push((dt, tt) => {
        bl.forEach(o => {
          if (!calmMotion()) o.g.position.y = Math.sin(tt * 1.1 + o.g.userData.ph) * 0.1;
        });
        x3Shaky(
          bl.map(o => o.g),
          dt,
        );
      });
      return {
        prompt: `Tap the ${t[0]} balloon`,
        spoken: `Tap the ${t[0]} balloon`,
        hint: 'Tap a balloon',
        answers: [],
        ans: '',
        reveal() {
          const o = bl.find(x => x.c[0] === t[0]);
          if (o) o.g.userData.ts = 1.18;
        },
        after(ok) {
          bl.forEach(o => {
            const sp = x3Pill(T, o.c[0], 1.9, o.c[0] === t[0]);
            sp.position.set(o.g.position.x, 0.95, o.g.position.z + 0.45);
            S.group.add(sp);
          });
          if (ok) {
            const o = bl.find(x => x.c[0] === t[0]);
            S.burst(new T.Vector3(o.g.position.x, 2.1, o.g.position.z), 0xf2c14e, 28);
          }
        },
      };
    },
  });
  return S;
}

/* 3. Odd one out */
export function x3Odd(T) {
  const S = x3Stage($('#x3v'), T, { cam: [0, 4.4, 9.4], look: [0, 0.9, 0] });
  const KN = ['apple', 'ball', 'cube', 'cone', 'star', 'tree'];
  x3Run(S, {
    skill: 'pat',
    mode: 'odd',
    round(S, finish) {
      const lvl = lvlOf(topM('pat')),
        n = lvl <= 2 ? 4 : 5,
        odd = x3Int(0, n - 1);
      const how = lvl === 1 ? 'shape' : lvl === 2 ? 'colour' : lvl === 3 ? 'size' : pick(['shape', 'colour', 'size']);
      const kind = pick(KN),
        col = pick(X3COLN)[1];
      let oKind = kind,
        oCol = col,
        oSc = 1;
      if (how === 'shape') {
        do {
          oKind = pick(KN);
        } while (oKind === kind);
      } else if (how === 'colour') {
        do {
          oCol = pick(X3COLN)[1];
        } while (oCol === col);
      } else oSc = Math.random() < 0.5 ? 1.5 : 0.62;
      const pos = x3Layout(n, S.aspect, 2.25);
      x3Platform(S, n > 3 && S.aspect >= 0.8 ? 5.6 : 4.6);
      const th = [];
      let locked = false;
      for (let k = 0; k < n; k++) {
        const isO = k === odd,
          t = x3Thing(T, isO ? oKind : kind, isO ? oCol : col),
          [x, z] = pos[k];
        x3Ped(S, x, z, 0.95);
        t.g.scale.setScalar(0.85 * (isO ? oSc : 1));
        t.g.position.set(x, 0.32, z);
        t.g.userData = { id: k, to: t.g.position.clone(), shake: 0 };
        S.group.add(t.g);
        t.g.traverse(o => {
          if (o.isMesh) S.click.push(o);
        });
        S.anim.push(t.g);
        th.push(t);
      }
      S.onPick = id => {
        if (locked) return;
        locked = true;
        const ok = id === odd;
        if (!ok) th[id].g.userData.shake = 0.6;
        finish(ok);
      };
      S.rt.push((dt, t) => {
        th.forEach((o, k) => {
          if (!calmMotion()) o.g.rotation.y = Math.sin(t * 0.9 + k * 1.3) * 0.25;
        });
        x3Shaky(
          th.map(o => o.g),
          dt,
        );
      });
      return {
        prompt: 'Which one is different?',
        spoken: 'Which one is different?',
        hint: 'Tap the odd one',
        answers: [],
        ans: '',
        reveal() {
          const g = th[odd].g;
          g.userData.ts = g.scale.x * 1.2;
          g.userData.to = g.position.clone().add(new T.Vector3(0, 0.35, 0));
        },
        after(ok) {
          const sp = x3Pill(T, 'different', 2, true);
          sp.position.set(th[odd].g.position.x, 1.05, th[odd].g.position.z + 0.7);
          S.group.add(sp);
          if (ok) S.burst(th[odd].g.position.clone().add(new T.Vector3(0, 1, 0)), 0xf2c14e, 28);
        },
      };
    },
  });
  return S;
}

/* 4. Pop the bubbles in number order */
function x3Scatter(n, hw, hd, minD) {
  const out = [];
  let g = 0;
  while (out.length < n && g++ < 3000) {
    const x = (Math.random() * 2 - 1) * hw,
      z = (Math.random() * 2 - 1) * hd;
    if (out.every(p => Math.hypot(p[0] - x, p[1] - z) >= minD)) out.push([x, z]);
  }
  if (out.length < n) {
    out.length = 0;
    const cols = Math.ceil(Math.sqrt((n * hw) / hd)),
      rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++)
      out.push([((i % cols) - (cols - 1) / 2) * ((hw * 2) / cols), (Math.floor(i / cols) - (rows - 1) / 2) * ((hd * 2) / rows)]);
  }
  return out;
}

export function x3Order(T) {
  const S = x3Stage($('#x3v'), T, { cam: [0, 5.6, 8.8], look: [0, 0.8, 0] });
  x3Run(S, {
    skill: 'num',
    mode: 'order',
    round(S, finish) {
      const lvl = lvlOf(topM('num')),
        n = [3, 5, 7, 9][lvl - 1],
        start = lvl >= 3 ? x3Int(1, Math.min(4, 11 - n)) : 1;
      const nums = Array.from({ length: n }, (_, i) => start + i),
        portrait = S.aspect < 0.8;
      x3Platform(S, 5);
      const pos = x3Scatter(n, portrait ? 2.7 : 4, portrait ? 3.3 : 2.2, portrait ? 1.5 : 1.55);
      const cols = shuffle(X3C),
        bub = [];
      let next = 0,
        mistakes = 0,
        locked = false;
      nums.forEach((num, k) => {
        const g = new T.Group(),
          body = new T.Mesh(
            new T.SphereGeometry(0.62, 28, 20),
            x3Mat(T, cols[k % cols.length], { roughness: 0.12, transparent: true, opacity: 0.8 }),
          );
        body.renderOrder = 4;
        body.position.y = 1.15;
        g.add(body);
        const sp = x3Sprite(T, String(num), { w: 128, h: 128, size: 78, bg: '#ffffff', fg: '#14282c' });
        sp.scale.set(0.66, 0.66, 1);
        sp.position.y = 1.15;
        sp.material.depthTest = false;
        sp.renderOrder = 6;
        g.add(sp);
        g.position.set(pos[k][0], 0, pos[k][1]);
        g.userData = { id: num, ph: k * 1.1, shake: 0, to: g.position.clone() };
        x3Shadow(S, pos[k][0], pos[k][1], 0.55);
        S.group.add(g);
        S.click.push(body);
        S.anim.push(g);
        bub.push({ g, num, done: false });
      });
      const nx = v => {
        const e = $('#x3nxt');
        if (e) e.textContent = v;
      };
      S.onPick = id => {
        if (locked) return;
        const b = bub.find(x => x.num === id);
        if (!b || b.done) return;
        if (id === nums[next]) {
          b.done = true;
          b.g.userData.ts = 0.01;
          S.burst(new T.Vector3(b.g.position.x, 1.15, b.g.position.z), 0x9fd8ff, 12);
          sfxPop();
          if (P.prefs.voice) say(String(id));
          next++;
          if (next < n) {
            nx(nums[next]);
            const h = $('#x3hint');
            if (h) h.textContent = 'Next: ' + nums[next];
          } else {
            locked = true;
            nx('★');
            setTimeout(() => {
              S.burst(new T.Vector3(0, 1.4, 0), 0xf2c14e, 34);
              finish(mistakes === 0);
            }, 500);
          }
        } else {
          mistakes++;
          b.g.userData.shake = 0.6;
          const h = $('#x3hint');
          if (h) h.textContent = 'Find the number ' + nums[next];
        }
      };
      S.rt.push((dt, t) => {
        bub.forEach(o => {
          if (o.done && o.g.scale.x < 0.06) {
            o.g.visible = false;
            return;
          }
          if (!calmMotion()) o.g.position.y = Math.sin(t * 1.2 + o.g.userData.ph) * 0.12;
        });
        x3Shaky(
          bub.map(o => o.g),
          dt,
        );
      });
      return {
        prompt: start === 1 ? 'Pop the bubbles in order' : `Pop the bubbles in order, from ${start}`,
        spoken: start === 1 ? 'Pop the bubbles in order. Start at one.' : `Pop the bubbles in order. Start at ${start}.`,
        hint: 'Tap the numbers in order',
        pic: `<span class="x3cnt tn" id="x3nxt" aria-live="polite">${start}</span>`,
        answers: [],
        ans: '',
        reveal() {},
        after() {},
      };
    },
  });
  return S;
}

/* 5. Letter sounds */
export function x3Sound(T) {
  const S = x3Stage($('#x3v'), T, { cam: [0, 4.6, 9.4], look: [0, 1, 0] });
  let last = '';
  x3Run(S, {
    skill: 'read',
    mode: 'sound',
    round(S, finish) {
      const lvl = lvlOf(topM('read')),
        n = lvl <= 2 ? 3 : 4;
      let w;
      do {
        w = pick(WORDS);
      } while (w[0] === last);
      last = w[0];
      const L = w[0][0],
        used = new Set([L]),
        others = [];
      shuffle(WORDS).forEach(q => {
        if (others.length < n - 1 && !used.has(q[0][0])) {
          used.add(q[0][0]);
          others.push(q);
        }
      });
      const set = shuffle([w, ...others]),
        pos = x3Layout(set.length, S.aspect, 2.4);
      x3Platform(S, set.length > 3 && S.aspect >= 0.8 ? 5.6 : 4.8);
      const items = [];
      let locked = false;
      set.forEach((q, k) => {
        const [x, z] = pos[k],
          g = new T.Group();
        g.position.set(x, 0, z);
        const ped = x3Ped(S, 0, 0, 0.95, g);
        const em = x3Emoji(T, q[1], 1.9);
        em.position.y = 1.5;
        g.add(em);
        g.userData = { id: q[0], ph: k * 1.2, shake: 0 };
        S.group.add(g);
        S.click.push(ped, em);
        S.anim.push(g);
        items.push({ g, em, q });
      });
      S.onPick = id => {
        if (locked) return;
        locked = true;
        const ok = id === w[0];
        if (!ok) {
          const o = items.find(x => x.q[0] === id);
          if (o) o.g.userData.shake = 0.6;
        }
        finish(ok);
      };
      S.rt.push((dt, t) => {
        items.forEach(o => {
          if (!calmMotion()) o.em.position.y = 1.5 + Math.sin(t * 1.3 + o.g.userData.ph) * 0.1;
        });
        x3Shaky(
          items.map(o => o.g),
          dt,
        );
      });
      return {
        prompt: `Tap what starts with ${L.toUpperCase()}`,
        spoken: `Tap the one that starts with the letter ${L}`,
        hint: 'Say the picture names out loud',
        pic: `<span class="x3pic" aria-hidden="true" style="font-family:var(--f-d);font-weight:700">${L.toUpperCase()}${L}</span>`,
        answers: [],
        ans: '',
        reveal() {
          const o = items.find(x => x.q[0] === w[0]);
          if (o) o.g.userData.ts = 1.15;
        },
        after(ok) {
          items.forEach(o => {
            const sp = x3Pill(T, o.q[0], 1.8, o.q[0] === w[0]);
            sp.position.set(o.g.position.x, 1.05, o.g.position.z + 0.7);
            S.group.add(sp);
          });
          if (ok) {
            const o = items.find(x => x.q[0] === w[0]);
            S.burst(new T.Vector3(o.g.position.x, 1.5, o.g.position.z), 0xf2c14e, 28);
          }
        },
      };
    },
  });
  return S;
}

/* 6. Match the shadow */
export function x3ShadowGame(T) {
  const S = x3Stage($('#x3v'), T, { cam: [0, 5.4, 10.4], look: [0, 0.9, -0.2] });
  let last = '';
  const DEF = x3ShapeDef(T);
  x3Run(S, {
    skill: 'pat',
    mode: 'shadow',
    round(S, finish) {
      const lvl = lvlOf(topM('pat')),
        n = lvl <= 1 ? 3 : lvl <= 3 ? 4 : 5,
        set = shuffle(Object.keys(DEF)).slice(0, n);
      let target;
      do {
        target = pick(set);
      } while (target === last && set.length > 1);
      last = target;
      const portrait = S.aspect < 0.8,
        pos = x3Layout(n, S.aspect, 2.3),
        col = pick(X3C),
        cols = shuffle(X3C),
        tz = portrait ? -3.6 : -2.7,
        rz = portrait ? 0.9 : 1.8;
      x3Platform(S, n > 3 && !portrait ? 5.8 : 5);
      const tp = new T.Mesh(new T.CylinderGeometry(0.9, 1, 0.9, 32), x3Mat(T, S.p.plat, { roughness: 0.7 }));
      tp.position.set(0, 0.45, tz);
      S.group.add(tp);
      const tm = new T.Mesh(DEF[target][0](), x3Mat(T, col, { roughness: 0.3 }));
      tm.scale.setScalar(0.9);
      tm.position.set(0, 0.9 + DEF[target][1] * 0.9, tz);
      S.group.add(tm);
      const sil = [];
      let locked = false;
      set.forEach((id, k) => {
        const [x, z] = pos[k];
        x3Ped(S, x, z + rz, 0.95);
        const m = new T.Mesh(DEF[id][0](), new T.MeshBasicMaterial({ color: S.p.dark ? '#07080f' : '#262c40' }));
        m.scale.setScalar(0.8);
        m.position.set(x, 0.32 + DEF[id][1] * 0.8, z + rz);
        m.userData = { id, shake: 0, col: cols[k % cols.length] };
        S.group.add(m);
        S.click.push(m);
        S.anim.push(m);
        sil.push(m);
      });
      S.onPick = id => {
        if (locked) return;
        locked = true;
        const ok = id === target;
        if (!ok) {
          const m = sil.find(x => x.userData.id === id);
          if (m) m.userData.shake = 0.6;
        }
        finish(ok);
      };
      S.rt.push((dt, t) => {
        const ry = calmMotion() ? 0.4 : t * 0.5;
        tm.rotation.y = ry;
        sil.forEach(m => {
          m.rotation.y = ry;
          if (m.userData.id === 'ring') m.rotation.x = 0.35;
        });
        if (target === 'ring') tm.rotation.x = 0.35;
        x3Shaky(sil, dt);
      });
      const reveal = () =>
        sil.forEach(m => {
          if (m.userData.done) return;
          m.userData.done = true;
          m.material.dispose();
          m.material = x3Mat(T, m.userData.id === target ? col : m.userData.col, { roughness: 0.3 });
        });
      return {
        prompt: 'Find the matching shadow',
        spoken: 'Find the matching shadow',
        hint: 'Tap the shadow that fits',
        answers: [],
        ans: '',
        reveal() {
          const m = sil.find(x => x.userData.id === target);
          if (m) m.userData.ts = 1.15;
        },
        after(ok) {
          reveal();
          sil.forEach(m => {
            const sp = x3Pill(T, m.userData.id, 1.7, m.userData.id === target);
            sp.position.set(m.position.x, 1.05, m.position.z + 0.7);
            S.group.add(sp);
          });
          if (ok) {
            const m = sil.find(x => x.userData.id === target);
            S.burst(m.position.clone(), 0xf2c14e, 28);
          }
        },
      };
    },
  });
  return S;
}

/* 7. Opposites */
const X3OPP = [
  ['hot', '\u{1F525}', 'cold', '\u{1F9CA}'],
  ['up', '⬆️', 'down', '⬇️'],
  ['big', '\u{1F418}', 'small', '\u{1F42D}'],
  ['day', '☀️', 'night', '\u{1F319}'],
  ['happy', '\u{1F600}', 'sad', '\u{1F622}'],
  ['wet', '\u{1F4A7}', 'dry', '\u{1F335}'],
  ['fast', '\u{1F407}', 'slow', '\u{1F422}'],
  ['hard', '\u{1F9F1}', 'soft', '\u{1F9F8}'],
  ['open', '\u{1F513}', 'closed', '\u{1F512}'],
];

export function x3Opp(T) {
  const S = x3Stage($('#x3v'), T, { cam: [0, 4.2, 9.4], look: [0, 2.1, 0] });
  let last = '';
  x3Run(S, {
    skill: 'read',
    mode: 'opp',
    round(S, finish) {
      const lvl = lvlOf(topM('read')),
        pool = X3OPP.slice(0, lvl <= 1 ? 5 : X3OPP.length);
      let pr;
      do {
        pr = pick(pool);
      } while (pr[0] === last);
      last = pr[0];
      const flip = Math.random() < 0.5,
        A = flip ? [pr[2], pr[3]] : [pr[0], pr[1]],
        B = flip ? [pr[0], pr[1]] : [pr[2], pr[3]];
      const wrong = shuffle(X3OPP.filter(q => q !== pr).flatMap(q => [q[0], q[2]])).slice(0, lvl <= 1 ? 1 : 2),
        portrait = S.aspect < 0.8,
        dx = portrait ? 1.9 : 2.5;
      x3Platform(S, 5);
      x3Ped(S, -dx, 0, 1.05);
      x3Ped(S, dx, 0, 1.05);
      const ea = x3Emoji(T, A[1], 2.3);
      ea.position.set(-dx, 1.9, 0);
      S.group.add(ea);
      const la = x3Pill(T, A[0], 1.9, false);
      la.position.set(-dx, 1.05, 0.8);
      S.group.add(la);
      const ar = x3Emoji(T, '↔️', 1.1);
      ar.position.set(0, 1.5, 0);
      S.group.add(ar);
      const q = x3Sprite(T, '?', { w: 128, h: 128, size: 100, bg: '#f2c14e', fg: '#3a2a00' });
      q.scale.set(1.5, 1.5, 1);
      q.position.set(dx, 1.7, 0);
      S.group.add(q);
      let shown = false;
      const show = ok => {
        if (shown) return;
        shown = true;
        S.group.remove(q);
        const eb = x3Emoji(T, B[1], 2.3);
        eb.position.set(dx, 1.9, 0);
        S.group.add(eb);
        const lb = x3Pill(T, B[0], 1.9, true);
        lb.position.set(dx, 1.05, 0.8);
        S.group.add(lb);
      };
      S.rt.push((dt, t) => {
        if (calmMotion()) return;
        ea.position.y = 1.9 + Math.sin(t * 1.3) * 0.08;
        q.position.y = shown ? q.position.y : 1.7 + Math.sin(t * 1.5) * 0.08;
      });
      const ans = shuffle([B[0], ...wrong]);
      return {
        prompt: `What is the opposite of ${A[0]}?`,
        spoken: `What is the opposite of ${A[0]}?`,
        hint: 'Pick the opposite word',
        answers: ans.map(a => ({ id: a, label: a })),
        ans: B[0],
        reveal() {
          show();
        },
        after(ok) {
          show();
          if (ok) S.burst(new T.Vector3(dx, 1.9, 0), 0xf2c14e, 30);
        },
      };
    },
  });
  return S;
}

export function init() {
  Object.assign(IC, {
    hash: 'M5 9h14M5 15h14M10 4L8 20M16 4l-2 16',
    shape: 'M12 3l8 14H4zM17 21a3 3 0 100-6 3 3 0 000 6z',
    smile: 'M12 21a9 9 0 100-18 9 9 0 000 18zM8 14s1.500 2 4 2 4-2 4-2M9 9.500h.01M15 9.500h.01',
    hand: 'M8 13V5.500a1.500 1.500 0 013 0V11M11 11V3.500a1.500 1.500 0 013 0V11M14 11V5.500a1.500 1.500 0 013 0V13c0 4-2 7-6 7-3 0-4-2-6-5l-1.500-2.500a1.500 1.500 0 012.500-1.500L8 14',
    walk: 'M13 4a1.500 1.500 0 100-3 1.500 1.500 0 000 3zM9 22l2-7-3-3 2-5 4 2 2 4M11 15l3 3v4',
  });
}
