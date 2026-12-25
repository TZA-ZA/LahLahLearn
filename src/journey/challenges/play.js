import { ic } from '../../app/core/icons.js';
import { jcard } from '../ui/stop-card.js';
import { ICON, pic } from '../art/icons.js';
import { endChallenge, quitChallenge } from './finish.js';
import { CH, byTime } from './pieces.js';
import { $, TAU, angDiff, clamp, pick, rand, ri } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { diff } from '../core/save.js';
import { confetti, particle, trailTex } from '../effects/particles.js';
import { floatScreen } from '../player/input.js';
import { wayBack } from '../player/gears.js';
import { CAM, INPUT, PL } from '../player/player.js';
import { questAdd } from '../quests/daily.js';
import { babyMesh, coinMesh } from '../scene/collectibles.js';
import { decorMesh } from '../scene/garden.js';
import { sfx } from '../sound/audio.js';
import { STAR_GEO, T, add, basic, scene, shadowed, std } from '../three/core.js';
import { TIME } from '../three/loop.js';
import { say } from '../ui/messages.js';
import { SWIM_Y, Y_W, terrainH } from '../world/zones.js';

export function moleMesh() {
  const g = new T.Group(),
    b = std('#8d6e63', { roughness: 0.8 });
  add(new T.SphereGeometry(0.5, 16, 12), b, 0, 0.4, 0, g).scale.set(1, 1.2, 1);
  add(new T.SphereGeometry(0.2, 10, 8), std('#ffb3a7'), 0, 0.55, 0.42, g);
  [-1, 1].forEach(s => {
    add(new T.SphereGeometry(0.07, 8, 6), basic('#111'), s * 0.18, 0.78, 0.38, g);
  });
  add(new T.SphereGeometry(0.12, 8, 6), std('#ff8a80'), 0, 0.62, 0.6, g);
  return shadowed(g);
}

export function chud() {
  const c = CH,
    h = $('#chud');
  $('#mini').style.visibility = c ? 'hidden' : '';
  jcard(false);
  document.body.classList.toggle('playing', !!c);
  wayBack();
  if (!c) {
    h.hidden = true;
    return;
  }
  h.hidden = false;
  const st = c.st,
    t = Math.floor(c.t);
  let main = '';
  const I = n => ICON(n, 34),
    P = e => pic(e, 30),
    pr = (e, a, b) => `<span class="e">${e}</span>${a} / ${b}`;
  if (st.t === 'coins') main = pr(I('coin'), c.got, c.need);
  if (st.t === 'balloons') main = pr(I('balloon'), c.got, c.need);
  if (st.t === 'lantern') main = pr(P('🏮'), c.got, c.need);
  if (st.t === 'eggs') main = pr(I('egg'), c.got, c.need);
  if (st.t === 'pearls') main = pr(I('pearl'), c.got, c.need);
  if (st.t === 'catch' || st.t === 'party')
    main = `<span class="e">${st.t === 'party' ? I('rainbow') : st.zone === 5 ? P('❄️') : I('star')}</span>${c.got} caught`;
  if (st.t === 'hop') main = `<span class="e">${I('star')}</span>Reach the top!`;
  if (st.t === 'race' || st.t === 'rings') main = pr(st.t === 'rings' ? P('🛟') : I('flag'), c.next, c.need);
  if (st.t === 'moles') main = `<span class="e">${P('🐹')}</span>${c.got} bopped`;
  if (st.t === 'sort') main = pr(P('🧺'), c.got, c.need);
  if (st.t === 'music')
    main = `<span class="e">${I('note')}</span>${c.phase === 'demo' ? 'Listen…' : 'Your turn!'} ${Math.min(c.round + 1, c.need)}/${c.need}`;
  if (st.t === 'sled') main = `<span class="e">${I('coin')}</span>${c.got} · lap ${Math.min(c.lap + 1, 2)}/2`;
  if (c.hud) main = c.hud();
  const key = main + t + c.easy;
  if (h.dataset.k === key) return;
  h.dataset.k = key;
  h.innerHTML = `${main}${MODE().timer ? `<span class="tm">${ICON('timer', 22)} ${t}s</span>` : ''}${c.easy ? `<button class="jb easy" id="chEasy">Take 1 ${ICON('star', 20)}</button>` : ''}<button class="jb stop" id="chQuit" aria-label="Stop this game">${ic('x', 20)}</button>`;
  $('#chQuit').onclick = quitChallenge;
  const ez = $('#chEasy');
  if (ez) ez.onclick = () => endChallenge(1);
}

export function updChallenge(dt) {
  const c = CH;
  if (!c || c.ended) return;
  c.t += dt;
  c.upd(c, dt);
  if (!c.ended && c.t > (c.st.t === 'lantern' || c.st.t === 'eggs' ? 150 : 70) && !c.easy && !['sled', 'music', 'rocket'].includes(c.st.t))
    c.easy = true;
  chud();
}

function grabFx(it, kind) {
  const tt = trailTex('t-sparkle');
  if (kind === 'pop' && MODE().calmGames) {
    sfx('chime');
    it.fly = 0;
    it.m.visible = true;
    CH.floaters = (CH.floaters || []).concat([it]);
    return;
  }
  if (kind === 'pop') {
    sfx('pop');
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU;
      particle(tt, it.x, it.m.position.y, it.z, {
        vx: Math.cos(a) * 3,
        vz: Math.sin(a) * 3,
        vy: rand(-1, 2),
        life: 0.5,
        s: 0.5,
        s1: 0.1,
        col: '#ffffff',
        add: true,
      });
    }
  } else {
    sfx('coin');
    floatScreen('+1', it.x, it.m.position.y, it.z);
    questAdd('coins', 1);
  }
}

export function updGrab(c, dt) {
  const P = PL;
  (c.floaters || []).forEach(it => {
    if (it.fly < 0) return;
    it.fly += dt;
    it.m.position.y += dt * (1.2 + it.fly);
    it.m.rotation.z = Math.sin(it.fly * 3) * 0.2;
    if (it.fly > 2.4) {
      it.m.visible = false;
      it.fly = -1;
    }
  });
  if (MODE().plan && c.need - c.got === 1 && !c.told1) {
    c.told1 = 1;
    say('Last one!', 1600, true);
  }
  c.items.forEach(it => {
    if (!it.on) return;
    if (!it.pop) it.m.rotation.y += dt * 3;
    else it.m.position.y = it.y + Math.sin(TIME * 1.6 + it.ph) * 0.15;
    const dy = it.m.position.y - (P.y + 0.9),
      d = Math.hypot(it.x - P.x, it.z - P.z);
    if (d < 1.15 && Math.abs(dy) < (it.pop ? 1.0 : 1.15)) {
      it.on = false;
      it.m.visible = false;
      c.got++;
      grabFx(it, it.pop ? 'pop' : 'coin');
    }
  });
  if (c.got >= c.need && !(c.floaters || []).some(f => f.fly >= 0 && f.fly < 1.2)) endChallenge(c.rate());
}

export function updCatch(c, dt) {
  const st = c.st,
    P = PL,
    l = diff(),
    every = st.t === 'party' ? 1 : l === 1 ? 1.45 : 1.2,
    fall = (l === 1 ? 4.2 : 5.2) * (MODE().gentle ? 0.7 : 1);
  c.spawnT -= dt;
  if (c.spawned < c.total && c.spawnT <= 0) {
    c.spawnT = every;
    c.spawned++;
    const [cx, cz] = st.pos;
    let x = P.x + rand(-4, 4),
      z = P.z + rand(-4, 4);
    const d = Math.hypot(x - cx, z - cz);
    if (d > 8.5) {
      x = cx + ((x - cx) * 8.5) / d;
      z = cz + ((z - cz) * 8.5) / d;
    }
    const col =
      st.t === 'party'
        ? '#' + new T.Color().setHSL(Math.random(), 0.85, 0.6).getHexString()
        : st.zone === 5
          ? '#e8f6ff'
          : st.zone === 3
            ? pick(['#ff8a65', '#ff6f91', '#ffb74d'])
            : '#ffd23f';
    const m = new T.Mesh(STAR_GEO(), std(col, { emissive: col, emissiveIntensity: 0.35, roughness: 0.3 }));
    scene.add(m);
    c.objs.push(m);
    const by = Math.max(terrainH(x, z), Y_W);
    m.position.set(x, by + 11, z);
    const sh = add(
      new T.RingGeometry(0.5, 0.75, 24),
      basic(0xffffff, { transparent: true, opacity: 0.8, depthWrite: false }),
      x,
      by + 0.07,
      z,
    );
    sh.rotation.x = -Math.PI / 2;
    c.objs.push(sh);
    c.items.push({ m, sh, x, z, by, on: true, v: fall });
  }
  c.items.forEach(it => {
    if (!it.on) return;
    it.m.position.y -= it.v * dt;
    it.m.rotation.y += dt * 3;
    const k = clamp((it.m.position.y - it.by) / 11, 0, 1);
    it.sh.scale.setScalar(0.6 + k * 0.8);
    it.sh.material.opacity = 0.9 - k * 0.5;
    const d = Math.hypot(it.x - P.x, it.z - P.z),
      y = it.m.position.y;
    if (d < 1.35 && y < P.y + 2.4 && y > P.y - 0.4) {
      it.on = false;
      it.m.visible = false;
      it.sh.visible = false;
      c.got++;
      sfx('coin');
      floatScreen('⭐', it.x, y, it.z);
      confetti(it.x, y, it.z, 6);
    } else if (y < it.by) {
      it.on = false;
      it.m.visible = false;
      it.sh.visible = false;
    }
  });
  if (c.spawned >= c.total && !c.items.some(i => i.on)) {
    const r = c.got / c.total;
    endChallenge(r >= 0.75 ? 3 : r >= 0.45 ? 2 : 1);
  }
}

export function updHop(c, dt) {
  const it = c.items[0];
  it.m.rotation.y += dt * 2;
  it.m.position.y = it.y + 1.3 + Math.sin(TIME * 2) * 0.15;
  if (Math.hypot(it.x - PL.x, it.z - PL.z) < 1.3 && PL.y > it.y - 0.5) {
    it.on = false;
    it.m.visible = false;
    endChallenge(byTime(c, 25, 50));
  }
  if (c.t > 40) c.easy = true;
}

export function updFind(c, dt) {
  c.items.forEach(it => {
    if (!it.on) return;
    it.bm.material.opacity = 0.5 + Math.sin(TIME * 3) * 0.25;
    if (c.st.t === 'eggs') it.m.rotation.z = Math.sin(TIME * 6 + it.x) * 0.08;
    if (Math.hypot(it.x - PL.x, it.z - PL.z) < 1.5) {
      it.on = false;
      c.got++;
      it.bm.visible = false;
      sfx('star', 3);
      confetti(it.x, 1.2, it.z, 20);
      if (c.st.t === 'eggs') {
        it.m.visible = false;
        const d = babyMesh('dino');
        d.position.set(it.x, 0, it.z);
        scene.add(d);
        c.objs.push(d);
        floatScreen('🦖 Hatched!', it.x, 1.6, it.z);
      } else {
        it.m.userData.m.material.emissive.set('#ff8a00');
        it.m.userData.m.material.emissiveIntensity = 1;
        floatScreen('🏮 Lit!', it.x, 1.8, it.z);
      }
      say(c.got < c.need ? (c.need - c.got === 1 && MODE().plan ? 'Last one!' : c.need - c.got + ' more to find!') : 'All found!', 2200);
    }
  });
  if (c.got >= c.need) endChallenge(c.rate());
}

export function updCourse(c, dt) {
  const P = PL,
    n = c.need,
    it = c.items[c.next],
    water = c.st.raft;
  if (it) {
    c.hl.position.set(it.x, water ? Y_W + 6 : 6, it.z);
    c.hl.material.opacity = 0.6 + Math.sin(TIME * 4) * 0.3;
    c.items.forEach((q, k) => {
      if (water)
        q.m.material && q.m.material.color && q.m.material.color.set(k === c.next ? '#ffd23f' : k < c.next ? '#7bd389' : '#ff7a3d');
    });
    const d = Math.hypot(it.x - P.x, it.z - P.z);
    if (d < (water ? 1.5 : 1.7)) {
      c.next++;
      sfx('note', c.next);
      floatScreen(c.next + ' / ' + n, it.x, water ? Y_W + 1.5 : 2.4, it.z, '#fff');
      questAdd('coins', 0);
      if (c.next >= n) {
        const first = c.noRival || c.rival.done < 0;
        endChallenge(first ? 3 : c.t < c.rival.done * 1.4 ? 2 : 1);
        return;
      }
    }
  }
  const R = c.rival;
  if (!c.noRival && R.done < 0) {
    const q = c.items[R.k],
      dx = q.x - R.x,
      dz = q.z - R.z,
      d = Math.hypot(dx, dz);
    if (d < 0.5) {
      R.k++;
      if (R.k >= n) {
        R.done = c.t;
        say('The ' + (water ? 'turtle' : 'racer') + ' finished! You can still do it!', 2600);
      }
    } else {
      const s = Math.min(d, R.sp * dt);
      R.x += (dx / d) * s;
      R.z += (dz / d) * s;
      R.m.rotation.y = Math.atan2(dx, dz);
    }
    R.m.position.set(R.x, water ? Y_W - 0.25 : Math.abs(Math.sin(TIME * 10)) * 0.15, R.z);
  }
}

export function updPearls(c, dt) {
  const P = PL;
  c.items.forEach(it => {
    if (!it.on) return;
    it.gl.material.opacity = 0.5 + Math.sin(TIME * 3 + it.x) * 0.25;
    if (P.mode === 'dive' && Math.hypot(it.x - P.x, it.z - P.z) < 1.4 && Math.abs(P.y + 0.5 - it.y) < 1.6) {
      it.on = false;
      it.m.visible = false;
      it.gl.visible = false;
      c.got++;
      sfx('gem');
      floatScreen('+1 ⚪', it.x, it.y + 1, it.z, '#fff');
    }
  });
  if (P.mode === 'swim' && c.t % 6 < 0.02) say('Tap Dive ⤵ to go under!', 2000);
  if (c.got >= c.need) endChallenge(c.rate());
}

export function bopMole(h) {
  if (!CH || h.up <= 0 || h.bop) return;
  h.bop = 1;
  CH.got++;
  if (MODE().calmGames) {
    sfx('peep', 0.6);
    floatScreen('Hello!', h.x, 1.8, h.z, '#ffffff');
    h.t = Math.min(h.t, 0.9);
    h.wave = 0;
    return;
  }
  sfx('bonk');
  floatScreen('Bop!', h.x, 1.6, h.z, '#ffd23f');
  confetti(h.x, 1, h.z, 6);
  h.t = Math.min(h.t, 0.2);
}

export function updMoles(c, dt) {
  const l = diff(),
    soft = MODE().calmGames,
    upT = [1.7, 1.35, 1.1][l - 1] * (soft ? 2.6 : MODE().gentle ? 1.7 : 1);
  c.spawnT -= dt;
  if (c.spawned < c.total && c.spawnT <= 0 && c.holes.filter(h => h.up > 0).length < (soft ? 1 : 2)) {
    const free = c.holes.filter(h => h.up <= 0);
    if (free.length) {
      const h = pick(free);
      h.up = 1;
      h.t = upT;
      h.bop = 0;
      c.spawned++;
      c.spawnT = soft ? rand(1, 1.6) : rand(0.4, 0.9);
      sfx(soft ? 'tick' : 'pop');
    }
  }
  if (MODE().plan && c.total - c.spawned === 0 && !c.told1) {
    c.told1 = 1;
    say('Last one!', 1600, true);
  }
  c.holes.forEach(h => {
    if (h.up > 0) {
      h.t -= dt;
      if (h.t <= 0) h.up = 0;
      if (!h.bop && Math.hypot(h.x - PL.x, h.z - PL.z) < 1.15) bopMole(h);
    }
    const ty = h.up > 0 && !h.bop ? 0 : h.bop && h.up > 0 ? (soft ? 0 : -0.35) : -1.1;
    h.mo.position.y += (ty - h.mo.position.y) * Math.min(1, dt * (soft ? 2.2 : MODE().gentle ? 4 : 12));
    h.mo.scale.y = h.bop && !soft ? 0.6 : 1;
    if (soft && h.bop && h.up > 0) {
      h.wave = (h.wave || 0) + dt;
      h.mo.rotation.y = Math.sin(h.wave * 8) * 0.5;
      h.mo.rotation.z = Math.sin(h.wave * 8) * 0.12;
    } else {
      h.mo.rotation.y = 0;
      h.mo.rotation.z = 0;
    }
  });
  if (c.spawned >= c.total && c.holes.every(h => h.up <= 0)) {
    const r = c.got / c.total;
    endChallenge(r >= 0.7 ? 3 : r >= 0.4 ? 2 : 1);
  }
}

export function updSort(c, dt) {
  const P = PL;
  c.items.forEach(it => {
    if (!it.on) return;
    if (it === c.carry) {
      it.m.position.set(P.x, P.y + 2.2 + Math.sin(TIME * 4) * 0.08, P.z);
      return;
    }
    it.m.position.y = it.y + Math.sin(TIME * 2 + it.ph) * 0.08;
    it.m.rotation.y += dt;
    if (!c.carry && Math.hypot(it.x - P.x, it.z - P.z) < 1.2) {
      c.carry = it;
      sfx('pop');
      say('Now find the ' + it.col + ' basket!', 2200, 'Find the ' + it.col + ' basket!');
    }
  });
  if (c.carry) {
    const b = c.baskets.find(b => Math.hypot(b.x - P.x, b.z - P.z) < 1.5);
    if (b && b !== c.lastB) {
      c.lastB = b;
      if (b.name === c.carry.col) {
        const it = c.carry;
        c.carry = null;
        it.on = false;
        it.m.position.set(b.x + rand(-0.3, 0.3), 0.5 + b.n * 0.18, b.z + rand(-0.3, 0.3));
        b.n++;
        c.got++;
        sfx('right');
        confetti(b.x, 1.2, b.z, 12);
        if (c.got >= c.need) endChallenge(c.rate());
      } else {
        c.miss++;
        sfx('wrong');
        say('Oops! This basket is ' + b.name + '.', 2200, true);
      }
    }
    if (!b) c.lastB = null;
  }
}

export function newMusicRound(c) {
  const n = c.lens[c.round],
    seq = [];
  for (let k = 0; k < n; k++) {
    let p = ri(0, 4);
    if (k && p === seq[k - 1]) p = (p + ri(1, 4)) % 5;
    seq.push(p);
  }
  c.seq = seq;
  c.inp = 0;
  c.phase = 'demo';
  c.demoT = -0.6;
  c.demoI = 0;
}

const padUnder = (c, P) => c.pads.findIndex(p => Math.hypot(p.x - P.x, p.z - P.z) < 1.05 && P.y < 0.6);

export function updMusic(c, dt) {
  const P = PL;
  c.pads.forEach(p => {
    p.on = Math.max(0, p.on - dt * 2.5);
    p.m.material.emissive.set(p.col);
    p.m.material.emissiveIntensity = p.on * 0.9;
    p.m.position.y = 0.07 + p.on * 0.06;
  });
  if (c.phase === 'demo') {
    c.demoT += dt;
    if (c.demoT >= 0 && c.demoI < c.seq.length && c.demoT >= c.demoI * 0.75) {
      const i = c.seq[c.demoI];
      c.pads[i].on = 1;
      sfx('note', i);
      c.demoI++;
    }
    if (c.demoI >= c.seq.length && c.demoT > c.seq.length * 0.75 + 0.2) {
      c.phase = 'play';
      /* still standing on the last stone? That is not a new step, unless it happens to be the right one */
      const under = padUnder(c, P);
      c.onPad = under === c.seq[0] ? -1 : under;
      say('Your turn!', 1500);
    }
    return;
  }
  const on = padUnder(c, P);
  if (on !== c.onPad) {
    c.onPad = on;
    if (on >= 0) {
      c.pads[on].on = 1;
      sfx('note', on);
      if (on === c.seq[c.inp]) {
        c.inp++;
        if (c.inp >= c.seq.length) {
          c.round++;
          sfx('right');
          confetti(P.x, 1.5, P.z, 14);
          if (c.round >= c.need) {
            endChallenge(c.miss === 0 ? 3 : c.miss <= 2 ? 2 : 1);
            return;
          }
          say('Yes! Next tune!', 1500);
          newMusicRound(c);
          c.demoT = -1.2;
        }
      } else {
        c.miss++;
        sfx('wrong');
        say('Listen again!', 1600, true);
        c.inp = 0;
        c.phase = 'demo';
        c.demoT = -0.8;
        c.demoI = 0;
      }
    }
  }
}

/* sled / candy rush: ride a ring track, steer between 3 lanes, grab coins, hop over bumps */
export function startSled(c) {
  const st = c.st,
    [cx, cz] = st.pos,
    R = 9.5,
    snow = st.zone === 5,
    col = snow ? '#dff1ff' : '#ffd6ea',
    l = diff();
  c.runner = true;
  c.R = R;
  c.cx = cx;
  c.cz = cz;
  c.th = Math.atan2(PL.z - cz, PL.x - cx);
  c.th0 = c.th;
  c.lane = 0;
  c.lo = 0;
  c.v = [8, 9, 10][l - 1];
  c.slow = 0;
  c.jy = 0;
  c.jv = 0;
  c.lap = 0;
  c.total = 0;
  if (MODE().gentle) c.v *= 0.75;
  if (MODE().calmGames) c.v *= 0.75;
  const keep = o => {
      scene.add(o);
      c.objs.push(o);
      return o;
    },
    Y = 1.2;
  const tr = keep(
    new T.Mesh(new T.RingGeometry(R - 2.5, R + 2.5, 120, 1), std(col, { roughness: snow ? 0.25 : 0.45, side: T.DoubleSide })),
  );
  tr.rotation.x = -Math.PI / 2;
  tr.position.set(cx, Y, cz);
  tr.receiveShadow = true;
  [-1.25, 1.25].forEach(o => {
    const ln = keep(new T.Mesh(new T.TorusGeometry(R + o, 0.035, 4, 120), basic('#ffffff', { transparent: true, opacity: 0.7 })));
    ln.rotation.x = Math.PI / 2;
    ln.position.set(cx, Y + 0.02, cz);
  });
  [-2.6, 2.6].forEach(o => {
    const rl = keep(new T.Mesh(new T.TorusGeometry(R + o, 0.14, 8, 120), std(snow ? '#7cc8ff' : '#ff7eb6')));
    rl.rotation.x = Math.PI / 2;
    rl.position.set(cx, Y + 0.35, cz);
  });
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * TAU;
    const p = keep(new T.Mesh(new T.CylinderGeometry(0.18, 0.22, Y, 8), std(snow ? '#b0c8e0' : '#c792ea')));
    p.position.set(cx + Math.cos(a) * R, Y / 2, cz + Math.sin(a) * R);
  }
  c.coins = [];
  c.bumps = [];
  for (let a = 0.35; a < TAU - 0.1; a += 0.17) {
    const ln = ri(-1, 1);
    const m = keep(coinMesh());
    c.coins.push({ a, ln, m, on: true });
    c.total++;
  }
  for (let a = 0.9; a < TAU - 0.3 && !MODE().calmGames; a += 0.75) {
    const ln = ri(-1, 1),
      m = keep(
        snow
          ? decorMesh('d-snowman')
          : new T.Mesh(new T.BoxGeometry(1, 0.8, 1), std(pick(['#ff5c8a', '#ffd84d', '#7bd389']), { roughness: 0.3 })),
      );
    if (snow) m.scale.setScalar(0.35);
    c.bumps.push({ a, ln, m });
  }
  const place = (o, a, ln, y) => {
    const r = R + ln * 1.25;
    o.position.set(cx + Math.cos(c.th0 + a) * r, y, cz + Math.sin(c.th0 + a) * r);
  };
  c.coins.forEach(q => place(q.m, q.a, q.ln, Y + 0.7));
  c.bumps.forEach(q => place(q.m, q.a, q.ln, Y + (snow ? 0 : 0.4)));
  c.Y = Y;
  c.need = c.total * 2;
  c.upd = updSled;
  PL.vx = PL.vz = 0;
  say(
    MODE().calmGames
      ? 'A slow ride. Steer left and right to catch the coins.'
      : 'Steer left and right with the arrows, or tap the sides. Jump the bumps!',
    4000,
    'Steer left and right, grab the coins!',
  );
}

export function runnerSteer(d) {
  if (!CH || !CH.runner || !d) return;
  if (CH.steer) {
    CH.steer(d);
    return;
  }
  CH.lane = clamp(CH.lane + d, -1, 1);
  sfx(MODE().calmGames ? 'tick' : 'whoosh');
}

function updSled(c, dt) {
  const P = PL;
  if (INPUT.jump) {
    INPUT.jump = false;
    if (c.jy <= 0) {
      c.jv = 7.5;
      sfx('jump');
    }
  }
  if (c.jy > 0 || c.jv > 0) {
    c.jv -= 22 * dt;
    c.jy = Math.max(0, c.jy + c.jv * dt);
    if (c.jy === 0) c.jv = 0;
  }
  c.slow = Math.max(0, c.slow - dt);
  const v = c.v * (c.slow > 0 ? 0.45 : 1);
  c.th += (v / c.R) * dt;
  c.lo += (c.lane - c.lo) * Math.min(1, dt * 9);
  const prog = c.th - c.th0,
    lap = Math.floor(prog / TAU);
  if (lap > c.lap) {
    c.lap = lap;
    if (lap < 2) {
      c.coins.forEach(q => {
        q.on = true;
        q.m.visible = true;
      });
      say('Lap 2!', 1500);
      sfx('right');
    }
  }
  if (prog >= TAU * 2) {
    P.x = c.cx + Math.cos(c.th) * (c.R + 3.6);
    P.z = c.cz + Math.sin(c.th) * (c.R + 3.6);
    P.y = terrainH(P.x, P.z) > -0.05 ? 0 : SWIM_Y;
    P.mode = 'air';
    P.vy = 2;
    const r = c.got / c.need;
    endChallenge(r >= 0.7 ? 3 : r >= 0.4 ? 2 : 1);
    return;
  }
  const a = prog % TAU,
    r = c.R + c.lo * 1.25;
  P.x = c.cx + Math.cos(c.th) * r;
  P.z = c.cz + Math.sin(c.th) * r;
  P.y = c.Y + c.jy;
  P.mode = 'ground';
  P.face = Math.atan2(-Math.sin(c.th), Math.cos(c.th));
  const g = P.g;
  g.position.set(P.x, P.y, P.z);
  g.rotation.y = P.face;
  g.userData.bod.rotation.z = (c.lane - c.lo) * -0.6;
  g.userData.bod.rotation.x = 0.15;
  c.coins.forEach(q => {
    if (!q.on) return;
    q.m.rotation.y += dt * 3;
    if (Math.abs(angDiff(q.a, a)) < 0.07 && Math.abs(q.ln - c.lo) < 0.6 && c.jy < 1.2) {
      q.on = false;
      q.m.visible = false;
      c.got++;
      sfx('coin');
      questAdd('coins', 1);
    }
  });
  c.bumps.forEach(q => {
    if (Math.abs(angDiff(q.a, a)) < 0.06 && Math.abs(q.ln - c.lo) < 0.6 && c.jy < 0.5 && c.slow <= 0) {
      c.slow = 1;
      sfx('bonk');
      floatScreen('Oops!', P.x, P.y + 2, P.z, '#ff8fb8');
      PL.squash = 0.7;
    }
  });
  const tx = -Math.sin(c.th),
    tz = Math.cos(c.th),
    ox = Math.cos(c.th),
    oz = Math.sin(c.th);
  CAM.runner = {
    pos: new T.Vector3(P.x - tx * 6.5 + ox * 1.2, P.y + 3.4, P.z - tz * 6.5 + oz * 1.2),
    look: new T.Vector3(P.x + tx * 4, P.y + 0.8, P.z + tz * 4),
  };
  const tt = trailTex('t-sparkle');
  if (Math.random() < 0.5)
    particle(tt, P.x + rand(-0.3, 0.3), P.y + 0.1, P.z + rand(-0.3, 0.3), {
      vy: 0.6,
      life: 0.5,
      s: 0.35,
      s1: 0.1,
      col: c.st.zone === 5 ? '#ffffff' : '#ffc4e8',
      add: true,
    });
}
