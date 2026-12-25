import { calmOpen } from '../calm/state.js';
import { stride } from '../../shared/buddies.js';
import { dress } from '../../shared/outfits';
import { view } from '../../features/meadow/view';
import { clearView, plant } from '../../features/meadow/trees';
import { along, startAt, wayTo } from '../../features/meadow/ways';
import { friendsIn } from '../../features/together/scene';
import { wearing } from '../../features/wardrobe/wear';
import { buddy } from '../core/buddy.js';
import { $, toast, todayStr } from '../core/dom.js';
import { save } from '../core/progress.js';
import { go } from '../core/router.js';
import { G } from '../core/state.js';
import { calmMotion } from '../core/theme.js';
import { award, touchDay } from '../family/stars.js';
import { tr } from '../i18n/translate.js';
import { setFromIsl } from '../pip/config.js';
import { rwGet, rwHas } from '../rewards/treasures.js';
import { sfxJump, sfxLand, sfxNear, sfxStar, sfxStep, sfxWind } from '../sound/effects.js';
import { ISL, ISLPOS, buddyMesh, islNew, set_ISLPOS } from './characters.js';
import { x3Pal } from './palette.js';
import { x3Blob, x3Shade, x3World } from './scenery.js';
import { x3Mat } from './stage.js';
import { x3GlowTex } from './textures.js';
import { JNWIN, JN_N, jnDay, jnGet, jnLocked, jnStops, set_JNRUN, set_JNWIN } from './trail.js';
import { rwDecoMesh, rwHatMesh, rwPalMesh } from './treasures.js';

/* M is the big meadow around the island (features/meadow), fetched together with three.js */
export function islandBuild(T, M) {
  const box = $('#x3v'),
    p = x3Pal(),
    w0 = box.clientWidth || 600,
    h0 = box.clientHeight || 400;
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.setSize(w0, h0, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  box.dataset.mood = p.dark ? 'night' : 'day';
  const cv = renderer.domElement;
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', 'A small island you can walk around. Use the buttons to go to a place.');
  box.appendChild(cv);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, w0 / h0, 0.1, 260);
  scene.fog = new T.Fog(p.fog, 34, 125);
  scene.add(new T.AmbientLight(p.ambC, p.amb));
  const sun = new T.DirectionalLight(p.sunC, p.sun);
  sun.position.set(14, 32, 22);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  const sc0 = sun.shadow.camera;
  sc0.left = -20;
  sc0.right = 20;
  sc0.top = 20;
  sc0.bottom = -20;
  sc0.near = 1;
  sc0.far = 90;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.015;
  /* the shadow box follows the player (see the loop), so feet get sharp shadows that touch the ground instead of a blurry island-wide map that made characters look like they were floating */ const SUN_OFF =
      [14, 32, 22],
    SUN_TX = 40 / 1024;
  scene.add(sun, sun.target);
  scene.add(new T.HemisphereLight(p.hemiS, p.hemiG, p.hemi));
  const fl = new T.DirectionalLight(p.fillC, p.fill);
  fl.position.set(-14, 8, -12);
  scene.add(fl);
  const S = { T, p, scene, camera, rt: [], labels: [], dead: false, blob: x3Blob(T) };
  const NEW = islNew();
  let pitch = Math.atan2(9, 14),
    fcs = 0,
    fm = null,
    baseFov = 52;

  const LMPOS = ISL.map((L, i) => {
    const a = (i / ISL.length) * 6.2832 - Math.PI / 2;
    return [Math.cos(a) * 21, Math.sin(a) * 21];
  });
  const gnd = x3World(S, {
    R: M.LAND,
    y0: 0,
    tex: M.groundOf(T, p),
    treeN: 0,
    ok: (x, z, r, fl) =>
      fl
        ? r > 5 &&
          (r < 24 || M.free(x, z, 0.3)) &&
          !LMPOS.some(l => {
            const d = Math.hypot(l[0] - x, l[1] - z);
            if (d < 4.8) return true;
            const L = Math.hypot(l[0], l[1]),
              dot = (x * l[0] + z * l[1]) / L;
            return dot > 0 && Math.abs(x * l[1] - z * l[0]) / L < 1.7;
          })
        : true,
    reg: f => S.rt.push(f),
  });
  M.sky(S, 235, f => S.rt.push(f));

  M.bigTree(S);
  S.tcol = (S.tcol || []).concat([[0, 0, 2.1]]);

  const RAD = 21,
    LM = [];
  ISL.forEach((L, i) => {
    const a = (i / ISL.length) * 6.2832 - Math.PI / 2,
      x = Math.cos(a) * RAD,
      z = Math.sin(a) * RAD;
    const n0 = S.scene.children.length;
    M.middlePlace(S, { ...L, n: tr(L.n) }, x, z);
    {
      const g = S.scene.children[n0],
        hm = [];
      if (g)
        g.traverse(o => {
          if (o.isMesh && o.material) {
            (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
              if (m.emissive && !hm.some(q => q.m === m))
                hm.push({ m, e0: m.emissive.clone(), i0: m.emissiveIntensity == null ? 1 : m.emissiveIntensity });
            });
          }
        });
      const gl = new T.Sprite(
        new T.SpriteMaterial({
          map: x3GlowTex(T, '#ffe3a0'),
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
          opacity: 0,
        }),
      );
      gl.scale.set(17, 17, 1);
      gl.position.set(x, 3.4, z);
      scene.add(gl);
      LM.push({ L, x, z, hm, gl, h: 0 });
    }
  });

  {
    const list = [];
    let guard = 0;
    while (list.length < 24 && guard++ < 4000) {
      const a = Math.random() * 6.283,
        r = 9 + Math.random() * 18,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      if (
        LM.some(
          l =>
            Math.hypot(l.x - x, l.z - z) < 6.4 ||
            (Math.abs(Math.sin(Math.atan2(z, x) - Math.atan2(l.z, l.x)) * r) < 2.6 &&
              Math.cos(Math.atan2(z, x) - Math.atan2(l.z, l.x)) > 0),
        )
      )
        continue;
      if (!M.free(x, z, 1.4) || list.some(q => Math.hypot(q[0] - x, q[1] - z) < 4.2)) continue;
      list.push([x, z]);
    }
    /* and more trees in the meadow, in small groups */
    guard = 0;
    const inner = list.length;
    while (list.length < inner + 52 && guard++ < 6000) {
      const a = Math.random() * 6.283,
        r = 25 + Math.sqrt(Math.random()) * (M.EDGE + 1 - 25);
      let x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      const mate = Math.random() < 0.45 && list.length > inner ? list[inner + Math.floor(Math.random() * (list.length - inner))] : null;
      if (mate) {
        x = mate[0] + (Math.random() - 0.5) * 6;
        z = mate[1] + (Math.random() - 0.5) * 6;
      }
      if (!M.free(x, z, 1.6) || list.some(q => Math.hypot(q[0] - x, q[1] - z) < 2.7)) continue;
      list.push([x, z]);
    }
    plant(S, list, 0);
    if (p.dark) {
      const lg = x3GlowTex(T, '#ffd36b');
      LM.forEach(l => {
        const sp = new T.Sprite(
          new T.SpriteMaterial({ map: lg, transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: 0.16 }),
        );
        sp.scale.set(15, 15, 1);
        sp.position.set(l.x, 3.2, l.z);
        scene.add(sp);
      });
    }
  }
  const stars = [],
    sg = new T.OctahedronGeometry(0.42);
  const dKey = todayStr(),
    isl0 = G && G.isl && G.isl.d === dKey ? G.isl : { d: dKey, n: 0, got: [] };
  if (!isl0.got) isl0.got = [];
  let sd = 0;
  for (const ch of 'isl' + dKey) sd = (sd * 31 + ch.charCodeAt(0)) >>> 0;

  const jst = jnStops(jnDay()).map(q => LMPOS[ISL.findIndex(L => L.id === q.lm)]),
    JNSTAR = [
      [0, 0.42],
      [0, 0.7],
      [1, 0.42],
      [1, 0.7],
      [2, 0.56],
    ].map(([q, f]) => [jst[q][0] * f, jst[q][1] * f]);
  for (let i = 0; i < 5; i++) {
    const x = JNSTAR[i][0],
      z = JNSTAR[i][1];
    const m = new T.Mesh(sg, x3Mat(T, '#f2c14e', { emissive: 0x7a5200, emissiveIntensity: 0.5, roughness: 0.3 }));
    m.position.set(x, 1.1, z);
    const had = isl0.got.includes(i);
    if (!had) scene.add(m);
    stars.push({ m, on: !had, ph: Math.random() * 6, i });
  }

  let mead = null;
  const selL = new T.PointLight(0xffe2a8, 0, 22, 1.6);
  selL.position.set(0, 5, 0);
  scene.add(selL);
  const warm = new T.Color('#ffd98a');
  const puffTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d'),
      r = g.createRadialGradient(32, 32, 10, 32, 32, 31);
    r.addColorStop(0, 'rgba(255,255,255,1)');
    r.addColorStop(0.78, 'rgba(255,255,255,.95)');
    r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r;
    g.beginPath();
    g.arc(32, 32, 31, 0, 6.2832);
    g.fill();
    return new T.CanvasTexture(c);
  })();
  const puffs = [];
  for (let i = 0; i < 30; i++) {
    const sp = new T.Sprite(new T.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false, opacity: 0 }));
    sp.visible = false;
    scene.add(sp);
    puffs.push({ sp, age: 9, vx: 0, vz: 0 });
  }
  let puffI = 0,
    puffAcc = 0;
  /* footprints: little paw prints that appear under each step and fade away */
  const fpTex = (() => {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.beginPath();
    g.ellipse(32, 62, 17, 21, 0, 0, 6.2832);
    g.fill();
    [
      [13, 30, 7, 9],
      [26, 20, 7, 9.5],
      [39, 20, 7, 9.5],
      [51, 30, 7, 9],
    ].forEach(([x, y, rx, ry]) => {
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0, 0, 6.2832);
      g.fill();
    });
    const tx = new T.CanvasTexture(c);
    tx.anisotropy = 4;
    return tx;
  })();
  const fpGeo = new T.PlaneGeometry(0.5, 0.72),
    fps = [];
  for (let i = 0; i < 34; i++) {
    const m = new T.Mesh(
      fpGeo,
      new T.MeshBasicMaterial({
        map: fpTex,
        color: p.dark ? '#1d1c24' : '#6b4a2c',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    m.rotation.x = -Math.PI / 2;
    m.rotation.order = 'YXZ';
    m.visible = false;
    m.renderOrder = 1;
    scene.add(m);
    fps.push({ m, age: 99 });
  }
  let fpI = 0,
    fpAcc = 0,
    fpSide = 0;
  const footprint = (x, z, ang) => {
    const f = fps[fpI++ % fps.length];
    f.m.material.color.set(S.foot || (p.dark ? '#1d1c24' : '#6b4a2c'));
    fpSide ^= 1;
    const s = fpSide ? 1 : -1,
      ox = Math.cos(ang) * 0.17 * s,
      oz = -Math.sin(ang) * 0.17 * s;
    f.m.position.set(x + ox, 0.035, z + oz);
    f.m.rotation.set(-Math.PI / 2, ang + Math.PI, 0);
    f.age = 0;
    f.m.visible = true;
  };
  const ringM = new T.Mesh(
    new T.TorusGeometry(3.5, 0.09, 8, 64),
    new T.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.0, depthWrite: false }),
  );
  ringM.rotation.x = Math.PI / 2;
  ringM.position.y = 0.12;
  ringM.visible = false;
  scene.add(ringM);
  const me = new T.Group();
  scene.add(me);
  const setBuddy = k => {
    [...me.children].forEach(c => {
      me.remove(c);
      c.traverse(o => {
        if (o.geometry) o.geometry.dispose();
        if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose());
      });
    });
    const ch = buddyMesh(T, k);
    me.add(ch);
    me.userData = ch.userData;
    x3Shade(me);
  };
  setBuddy(buddy());
  S.setBuddy = setBuddy;
  const sh = new T.Mesh(
    new T.PlaneGeometry(2.3, 2.3),
    new T.MeshBasicMaterial({ map: S.blob, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.025;
  sh.renderOrder = 1;
  scene.add(sh);
  const st0 = ISLPOS || { x: 0, z: 5.5, yaw: 0 };
  me.position.set(st0.x, 0, st0.z);
  if (st0.face != null) me.rotation.y = st0.face;
  let slow = 0;
  const was = { x: 0, z: 0 };
  let jumpReq = false,
    yaw = st0.yaw,
    zoom = 1,
    face = st0.face != null ? st0.face : Math.PI,
    tgt = null,
    near = null,
    found = stars.filter(s => !s.on).length;
  const keys = {};
  let joy = { x: 0, y: 0 };
  S.snap = () => ({ x: me.position.x, z: me.position.z, yaw });
  /* treasures from the learning path: a hat on the buddy, a little friend, and decorations placed by the child */
  {
    const free = o =>
      o.traverse(n => {
        if (n.geometry) n.geometry.dispose();
        if (n.material) (Array.isArray(n.material) ? n.material : [n.material]).forEach(m => m.dispose());
      });
    const deco = new T.Group();
    scene.add(deco);
    const decoAn = [];
    let hatM = null,
      palM = null;
    const wear = () => {
      if (hatM && hatM.parent === me) {
        me.remove(hatM);
        free(hatM);
      }
      hatM = null;
      const on = wearing();
      if (me.userData.torso) dress(T, buddy(), me.userData, on, false);
      const h = rwGet().hat;
      if (h && rwHas(h) && !on.hat) {
        hatM = rwHatMesh(T, h, buddy());
        me.add(hatM);
      }
    };
    const pal = () => {
      if (palM) {
        scene.remove(palM);
        free(palM);
        palM = null;
      }
      const k = rwGet().pal;
      if (k && rwHas(k)) {
        palM = rwPalMesh(T);
        palM.position.set(me.position.x + 1.1, 1.8, me.position.z);
        scene.add(palM);
      }
    };
    const sync = () => {
      [...deco.children].forEach(c => {
        deco.remove(c);
        free(c);
      });
      decoAn.length = 0;
      const put = rwGet().put;
      Object.keys(put).forEach(id => {
        const q = put[id];
        if (!rwHas(id) || !Array.isArray(q)) return;
        const m = rwDecoMesh(T, id);
        m.position.set(+q[0] || 0, 0, +q[1] || 0);
        m.rotation.y = +q[2] || 0;
        deco.add(m);
        if (m.userData.anim) decoAn.push(m.userData.anim);
      });
    };
    S.setBuddy = k => {
      hatM = null;
      setBuddy(k);
      wear();
    };
    S.wear = wear;
    S.pal = pal;
    S.decoSync = sync;
    S.decoPut = id => {
      const a0 = me.rotation.y,
        far = id === 'd-rainbow' ? 3.6 : 2.8,
        put = rwGet().put;
      let x = 0,
        z = 0;
      /* in front of the buddy; if something is already there, try a little to each side so things do not pile up */
      for (const da of [0, 0.9, -0.9, 1.8, -1.8, 2.7, -2.7, Math.PI]) {
        const a = a0 + da;
        x = me.position.x + Math.sin(a) * far;
        z = me.position.z + Math.cos(a) * far;
        const r = Math.hypot(x, z);
        if (r > 30) {
          x *= 30 / r;
          z *= 30 / r;
        }
        if (!Object.keys(put).some(k => k !== id && Array.isArray(put[k]) && Math.hypot(put[k][0] - x, put[k][1] - z) < 2.6)) break;
      }
      put[id] = [+x.toFixed(2), +z.toFixed(2), +a0.toFixed(2)];
      save();
      sync();
    };
    S.decoOff = id => {
      const put = rwGet().put;
      if (id) delete put[id];
      else Object.keys(put).forEach(k => delete put[k]);
      save();
      sync();
    };
    wear();
    pal();
    sync();
    S.rt.push((dt, t) => {
      const cm = calmMotion();
      if (!cm) decoAn.forEach(f => f(dt, t));
      if (palM) {
        const a = cm ? 0.9 : t * 0.8;
        palM.position.set(
          me.position.x + Math.cos(a) * 1.15,
          me.position.y + 1.8 + (cm ? 0 : Math.sin(t * 2.1) * 0.18),
          me.position.z + Math.sin(a) * 1.15,
        );
        palM.rotation.y = -a;
        palM.userData.wings.forEach((w, i) => {
          w.rotation.z = (i ? 1 : -1) * (cm ? 0.45 : 0.15 + Math.abs(Math.sin(t * 9)) * 0.95);
        });
      }
    });
  }
  /* friends who play together with this child */
  let going = false;
  const friends = friendsIn(T, scene, () => ({ x: me.position.x, y: me.position.y, z: me.position.z, h: me.rotation.y, go: going }), {
    srgb: false,
    finish: x3Shade,
  });
  S.rt.push((dt, t) => friends.step(dt, t, calmMotion()));

  /* the buddy walks by itself: to the next game of today's trail, or to a place on the map */
  let route = [],
    walk = null /* {k, place, name, go}: a game of today's trail */,
    goal = null /* {id, name}: any other place */,
    arrived = false,
    nearL = null;
  const today3 = () => {
    const st = jnStops(jnDay()),
      next = jnLocked() ? JN_N : jnGet().i;
    return { st, next };
  };
  const front = m => ({ x: (m.x * (RAD - 4.4)) / RAD, z: (m.z * (RAD - 4.4)) / RAD });
  const tell = () => {
    const { st, next } = today3();
    view.set({
      day: jnDay(),
      stops: st.map((q, k) => ({ place: q.lm, name: tr(q.n), done: k < next })),
      next,
      way: walk && !arrived ? { place: walk.lm, name: tr(walk.n) } : goal ? { place: goal.id, name: goal.name } : null,
      stop: walk && arrived ? walk.k : null,
      near: nearL ? { place: nearL.L.id, name: tr(nearL.L.n), say: tr(nearL.L.d) } : null,
      stars: found,
    });
  };
  const set = list => {
    route = list;
    tgt = route.shift() || null;
    slow = 0;
  };
  /* the child takes over */
  const quit = () => {
    if (!route.length && !tgt && !goal) return;
    route = [];
    tgt = goal = null;
    if (walk && !arrived) walk = null;
    tell();
  };
  const walkTo = k => {
    const q = today3().st[k],
      m = q && LM.find(l => l.L.id === q.lm);
    if (!m) return;
    goal = null;
    walk = Object.assign({ k }, q);
    arrived = false;
    const to = front(m);
    if (Math.hypot(me.position.x - to.x, me.position.z - to.z) < 1) return arrive();
    set(wayTo(me.position, to));
    tell();
  };
  const spots = () =>
    ISL.map((L, i) => ({ id: L.id, name: tr(L.n), ...front({ x: LMPOS[i][0], z: LMPOS[i][1] }), group: 'learn' })).concat(
      mead ? mead.spots : [],
    );
  const goTo = id => {
    const { st, next } = today3();
    if (st[next] && st[next].lm === id) return walkTo(next);
    const q = spots().find(x => x.id === id);
    if (!q) return;
    walk = null;
    arrived = false;
    goal = { id, name: q.name };
    set(wayTo(me.position, q));
    tell();
  };
  const walkHome = () => {
    walk = goal = null;
    arrived = false;
    set(wayTo(me.position, { x: 0, z: 5.5 }));
    tell();
  };
  const arrive = () => {
    if (walk) arrived = true;
    if (walk || goal) sfxNear();
    goal = null;
    tell();
  };
  const play = () => {
    if (!walk) return;
    set_JNRUN(walk.go);
    set_ISLPOS(S.snap());
    setFromIsl(true);
    go(walk.go);
  };
  const goIn = () => {
    if (!nearL) return;
    set_ISLPOS(S.snap());
    setFromIsl(true);
    go(nearL.L.go);
  };
  /* E or Enter: play when the buddy stands at today's game, go into the place, or walk to the next game */
  const enter = () => {
    if (walk && arrived) play();
    else if (nearL) goIn();
    else if (!walk && !goal) walkTo(today3().next);
  };
  const setP = n => {
    nearL = n || null;
    if (!n && walk && arrived) walk = null;
    tell();
  };
  /* back from a game: the buddy is still standing at that stop */
  {
    const { st, next } = today3();
    if (JNWIN) {
      set_JNWIN(false);
      setTimeout(() => {
        if (S.dead) return;
        toast(tr('Today’s trail is done! A new flower is growing by the big tree.'));
        sfxStar(5, true);
      }, 700);
      walkHome();
    } else if (st[next]) {
      const q = st[next],
        m = LM.find(l => l.L.id === q.lm),
        to = m && front(m);
      if (to && !ISLPOS) {
        const s = startAt(to);
        me.position.set(s.x, 0, s.z);
        yaw = s.yaw;
        me.rotation.y = face = s.face;
      } else if (to && Math.hypot(me.position.x - to.x, me.position.z - to.z) < 1.2) {
        walk = Object.assign({ k: next }, q);
        arrived = true;
      }
    }
    tell();
  }
  /* the trail garden: one flower by the big tree for every trail day finished */
  {
    const n = Math.min(jnGet().done, 36),
      cols = ['#ff8fb8', '#ffd34d', '#ffffff', '#ffb38a', '#c9a7ff', '#7fd6ff'];
    for (let q = 0; q < n; q++) {
      const a = q * 2.39996,
        r = 3.75 + (q % 3) * 0.42,
        g = new T.Group();
      g.position.set(Math.cos(a) * r, 0.3, Math.sin(a) * r);
      const stem = new T.Mesh(new T.CylinderGeometry(0.03, 0.04, 0.5, 6), x3Mat(T, '#4fae5c'));
      stem.position.y = 0.25;
      g.add(stem);
      const hd = new T.Mesh(new T.SphereGeometry(0.17, 12, 10), x3Mat(T, cols[q % cols.length], { roughness: 0.5 }));
      hd.scale.y = 0.7;
      hd.position.y = 0.55;
      g.add(hd);
      const mid = new T.Mesh(new T.SphereGeometry(0.08, 10, 8), x3Mat(T, '#f2c14e'));
      mid.position.y = 0.63;
      g.add(mid);
      scene.add(g);
    }
  }

  const kd = e => {
    if (e.target.matches && e.target.matches('input,textarea')) return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      keys[k] = 1;
      quit();
      e.preventDefault();
      return;
    }
    if (e.code === 'Space' || k === ' ') {
      e.preventDefault();
      if (!e.repeat) jumpReq = true;
      return;
    }
    if (k === 'e' || (k === 'enter' && !(e.target.matches && e.target.matches('button')))) enter();
  };
  const ku = e => {
    delete keys[e.key.toLowerCase()];
  };
  addEventListener('keydown', kd);
  addEventListener('keyup', ku);
  let down = null;
  const rc = new T.Raycaster(),
    v2 = new T.Vector2();
  cv.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, yaw, moved: false };
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (_) {}
    cv.style.cursor = 'grabbing';
  });
  cv.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - down.x;
    if (Math.abs(dx) > 6 || Math.abs(e.clientY - down.y) > 6) down.moved = true;
    if (down.moved) yaw = down.yaw - dx * 0.006;
  });
  cv.addEventListener('pointerup', e => {
    cv.style.cursor = 'grab';
    if (down && !down.moved) {
      const r = cv.getBoundingClientRect();
      v2.set(((e.clientX - r.left) / r.width) * 2 - 1, (-(e.clientY - r.top) / r.height) * 2 + 1);
      rc.setFromCamera(v2, camera);
      const h = rc.intersectObject(gnd)[0];
      if (h) {
        quit();
        tgt = { x: h.point.x, z: h.point.z };
      }
    }
    down = null;
  });
  cv.addEventListener('pointercancel', () => {
    down = null;
  });
  cv.addEventListener(
    'wheel',
    e => {
      zoom = Math.max(0.6, Math.min(NEW ? 2 : 1.6, zoom + e.deltaY * 0.001));
      e.preventDefault();
    },
    { passive: false },
  );
  const fit = () => {
    const w = box.clientWidth || w0,
      h = box.clientHeight || h0;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    baseFov = w / h < 0.8 ? (NEW ? 72 : 64) : NEW ? 62 : 52;
    camera.fov = baseFov - 7 * fcs;
    camera.updateProjectionMatrix();
  };
  let ro = null;
  try {
    ro = new ResizeObserver(fit);
    ro.observe(box);
  } catch (e) {
    addEventListener('resize', fit);
  }
  fit();

  const clock = new T.Clock();
  let t = 0,
    raf = 0,
    lastNear = '',
    stepAcc = 0,
    stepSide = 0;
  let jh = 0,
    jvv = 0,
    air = false;
  const landPuffs = () => {
    if (calmMotion()) return;
    const cl = buddy() === 'cloud';
    for (let i = 0; i < 4; i++) {
      const pf = puffs[puffI++ % puffs.length],
        a = (i / 4) * 6.283 + Math.random() * 0.6;
      pf.age = 0;
      pf.cl = cl;
      pf.trail = 0;
      pf.vx = Math.cos(a) * 0.9;
      pf.vz = Math.sin(a) * 0.9;
      pf.sp.position.set(me.position.x + Math.cos(a) * 0.3, 0.12, me.position.z + Math.sin(a) * 0.3);
      pf.sp.material.color.set(cl ? '#ffffff' : p.dark ? '#a89684' : '#b08a5c');
      pf.sp.visible = true;
    }
  };
  S.jump = () => {
    jumpReq = true;
  };
  /* ---- what the meadow may use */
  S.me = me;
  S.carry = null;
  S.letGo = null;
  S.foot = null;
  S.hop = v => {
    air = true;
    jh = Math.max(jh, 0.05);
    jvv = v;
  };
  S.walk = (x, z) => {
    quit();
    tgt = { x, z };
  };
  /* a picture taken from one spot; the buddy looks into the camera */
  S.shot = e => {
    const at = camera.position.clone(),
      q = camera.quaternion.clone(),
      a = me.rotation.y;
    camera.position.set(e.x, e.y, e.z);
    camera.lookAt(e.tx, e.ty, e.tz);
    me.rotation.y = Math.atan2(e.x - me.position.x, e.z - me.position.z);
    renderer.render(scene, camera);
    const url = cv.toDataURL('image/jpeg', 0.92);
    camera.position.copy(at);
    camera.quaternion.copy(q);
    me.rotation.y = a;
    return url;
  };
  /* a row of small lights on the ground shows the way to the next game */
  {
    const N = 9,
      lights = new T.InstancedMesh(
        new T.CircleGeometry(0.27, 20),
        new T.MeshBasicMaterial({ color: p.dark ? 0xffe9a0 : 0xfffbe0, transparent: true, opacity: 0.95, depthWrite: false }),
        N,
      ),
      o = new T.Object3D();
    o.rotation.x = -Math.PI / 2;
    lights.frustumCulled = false;
    lights.renderOrder = 2;
    lights.userData = { ns: 1, rs: 1 };
    scene.add(lights);
    let pts = [],
      to = null,
      wait = 0;
    S.rt.push((dt, t) => {
      if ((wait -= dt) < 0) {
        wait = 0.3;
        const { st, next } = today3(),
          m = walk ? null : st[next] && LM.find(l => l.L.id === st[next].lm),
          goalAt = walk && !arrived ? route[route.length - 1] || tgt : goal ? route[route.length - 1] || tgt : m && front(m);
        const lost = pts.length && Math.hypot(pts[0].x - me.position.x, pts[0].z - me.position.z) > 5;
        if (!goalAt || S.carry) pts = [];
        else if (!to || lost || Math.hypot(goalAt.x - to.x, goalAt.z - to.z) > 0.5)
          pts = along(me.position, wayTo(me.position, goalAt), 1.75, 90);
        to = goalAt || null;
      }
      while (pts.length && Math.hypot(pts[0].x - me.position.x, pts[0].z - me.position.z) < 1.5) pts.shift();
      const still = calmMotion();
      for (let i = 0; i < N; i++) {
        const q = pts[i];
        if (q) o.position.set(q.x, 0.06, q.z);
        o.scale.setScalar(q ? Math.min(1, (N - i) / 4) * (still ? 1 : 0.78 + 0.4 * Math.max(0, Math.sin(t * 3 - i * 0.75))) : 0.0001);
        o.updateMatrix();
        lights.setMatrixAt(i, o.matrix);
      }
      lights.instanceMatrix.needsUpdate = true;
    });
  }
  /* name boards: only the two nearest places, never the one the buddy stands at */
  {
    const at = new T.Vector3();
    let wait = 0,
      list = null;
    S.rt.push(dt => {
      list ??= S.labels.map(m => {
        m.getWorldPosition(at);
        return { m, x: at.x, z: at.z, d: 0, on: 0, v: 0 };
      });
      if ((wait -= dt) < 0) {
        wait = 0.2;
        list.forEach(l => (l.d = Math.hypot(l.x - me.position.x, l.z - me.position.z)));
        const near2 = list.filter(l => l.d > 7.5 && l.d < 34).sort((a, b) => a.d - b.d);
        list.forEach(l => (l.on = near2[0] === l || near2[1] === l ? 1 : 0));
      }
      list.forEach(l => {
        l.v += (l.on - l.v) * Math.min(1, dt * 5);
        l.m.visible = l.v > 0.03;
        l.m.material.opacity = l.v;
      });
    });
  }
  S.moves = {
    spots,
    goStop: k => walkTo(k === undefined ? today3().next : k),
    goTo,
    halt: quit,
    play,
    enter,
    jump: S.jump,
    steer: (x, y) => {
      joy = { x, y };
      if (x || y) quit();
    },
    buddy: k => S.setBuddy(k),
    wear: () => S.wear(),
    pal: () => S.pal(),
    put: id => S.decoPut(id),
    takeAway: id => S.decoOff(id),
  };
  mead = M.buildMeadow(S, () => {
    set_ISLPOS(S.snap());
    setFromIsl(true);
  });
  const loop = () => {
    if (S.dead) return;
    raf = requestAnimationFrame(loop);
    if (document.hidden || calmOpen) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    t += dt;
    const calm = calmMotion();
    const f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - joy.y,
      r = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + joy.x;
    let dx = -Math.sin(yaw) * f + Math.cos(yaw) * r,
      dz = -Math.cos(yaw) * f - Math.sin(yaw) * r,
      moving = false;
    if (!f && !r && tgt) {
      const ex = tgt.x - me.position.x,
        ez = tgt.z - me.position.z,
        d = Math.hypot(ex, ez);
      if (d < 0.35) {
        tgt = route.shift() || null;
        if (!tgt) arrive();
      } else {
        dx = ex / d;
        dz = ez / d;
        // something is in the way: a step to the side, then on
        slow = Math.hypot(me.position.x - was.x, me.position.z - was.z) < dt * 2 ? slow + dt : 0;
        if (slow > 0.5) {
          route.unshift(tgt);
          tgt = { x: me.position.x - dz * 2.6 + dx, z: me.position.z + dx * 2.6 + dz };
          slow = 0;
        }
      }
    }
    was.x = me.position.x;
    was.z = me.position.z;
    /* something carries the buddy, for example the train; walking or jumping gets off */
    let ride = null;
    if (S.carry) {
      if ((f || r || jumpReq) && S.letGo) S.letGo();
      else ride = S.carry(dt);
      jumpReq = false;
      tgt = null;
      route = [];
    }
    if (ride) {
      dx = 0;
      dz = 0;
      face = ride.face;
    }
    if ((tgt || ride) && !down) {
      let dy = face + Math.PI - yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      yaw += dy * Math.min(1, dt * (calm ? 0.7 : 1.4));
    }
    const l = Math.hypot(dx, dz);
    if (l > 0.05) {
      const k = Math.min(1, l),
        sp = (NEW ? 7 : 5.2) * dt * k;
      dx /= l;
      dz /= l;
      me.position.x += dx * sp;
      me.position.z += dz * sp;
      face = Math.atan2(dx, dz);
      moving = true;
      stepAcc += sp;
      puffAcc += sp;
      fpAcc += sp;
      if (fpAcc > 0.55 && !air) {
        fpAcc = 0;
        footprint(me.position.x - dx * 0.25, me.position.z - dz * 0.25, face);
      }
      if (puffAcc > 0.7 && !calm) {
        puffAcc = 0;
        const pf = puffs[puffI++ % puffs.length],
          cl = buddy() === 'cloud';
        pf.age = 0;
        pf.cl = cl;
        pf.trail = 1;
        pf.vx = -dx * 0.45 + (Math.random() - 0.5) * 0.2;
        pf.vz = -dz * 0.45 + (Math.random() - 0.5) * 0.2;
        pf.sp.position.set(
          me.position.x - dx * 1.05 + (Math.random() - 0.5) * 0.25,
          0.08,
          me.position.z - dz * 1.05 + (Math.random() - 0.5) * 0.25,
        );
        pf.sp.material.color.set(cl ? '#ffffff' : p.dark ? '#a89684' : '#b08a5c');
        pf.sp.visible = true;
      }
      if (stepAcc > 1.7) {
        stepAcc -= 1.7;
        if (!air) buddy() === 'cloud' ? sfxWind() : sfxStep((stepSide ^= 1));
      }
      if (!f && !r) {
        let dy = face + Math.PI - yaw;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        if (!down || !down.moved) yaw += dy * Math.min(1, dt * 2.2);
      }
    }
    LM.forEach(m => {
      const ex = me.position.x - m.x,
        ez = me.position.z - m.z,
        d = Math.hypot(ex, ez);
      if (d < 2.6) {
        me.position.x = m.x + (ex / d) * 2.6;
        me.position.z = m.z + (ez / d) * 2.6;
      }
    });
    if (S.tcol)
      for (let k = 0; k < 2; k++)
        S.tcol.forEach(([tx, tz, tr]) => {
          const ex = me.position.x - tx,
            ez = me.position.z - tz,
            d = Math.hypot(ex, ez);
          if (d < tr) {
            const q = d < 0.001 ? 1 : d;
            me.position.x = tx + (d < 0.001 ? tr : (ex / q) * tr);
            me.position.z = tz + (d < 0.001 ? 0 : (ez / q) * tr);
          }
        });
    if (ride) {
      me.position.x = ride.x;
      me.position.z = ride.z;
      jh = ride.y;
      jvv = 0;
      air = false;
    }
    const R0 = Math.hypot(me.position.x, me.position.z);
    if (R0 > M.EDGE && !ride) {
      me.position.x *= M.EDGE / R0;
      me.position.z *= M.EDGE / R0;
    }
    let da = face - me.rotation.y;
    da = Math.atan2(Math.sin(da), Math.cos(da));
    me.rotation.y += da * Math.min(1, dt * 10);
    if (jumpReq) {
      jumpReq = false;
      if (!air) {
        air = true;
        jvv = 9.4;
        sfxJump();
      }
    }
    if (air) {
      jvv -= 26 * dt;
      jh += jvv * dt;
      if (jh <= 0) {
        jh = 0;
        jvv = 0;
        air = false;
        sfxLand();
        landPuffs();
      }
    }
    me.position.y = jh;
    /* the legs always walk while moving, also with reduced motion: gliding looked like floating */
    stride(me.userData, t, dt, moving && !air, calm);
    going = moving;
    sh.position.x = me.position.x;
    sh.position.z = me.position.z;
    {
      const sx = Math.round(me.position.x / SUN_TX) * SUN_TX,
        sz = Math.round(me.position.z / SUN_TX) * SUN_TX;
      sun.target.position.set(sx, 0, sz);
      sun.position.set(sx + SUN_OFF[0], SUN_OFF[1], sz + SUN_OFF[2]);
    }
    {
      const ss = Math.max(0.45, 1 - jh * 0.18);
      sh.scale.set(ss, ss, 1);
      sh.material.opacity = Math.max(0.4, 1 - jh * 0.2);
    }
    stars.forEach(s => {
      if (!s.on) return;
      if (!calm) {
        s.m.rotation.y += dt * 1.4;
        s.m.position.y = 1.1 + Math.sin(t * 1.6 + s.ph) * 0.15;
      }
      if (Math.hypot(s.m.position.x - me.position.x, s.m.position.z - me.position.z) < 1.3) {
        s.on = false;
        scene.remove(s.m);
        found++;
        tell();
        sfxStar(found, found === 5);
        if (G) {
          const d = todayStr();
          if (!G.isl || G.isl.d !== d) G.isl = { d, n: 0, got: [] };
          if (!G.isl.got) G.isl.got = [];
          if (!G.isl.got.includes(s.i)) {
            G.isl.got.push(s.i);
            G.isl.n = G.isl.got.length;
            award(1);
            touchDay();
            save();
          }
        }
      }
    });
    let nn = null,
      best = 5.6;
    LM.forEach(m => {
      const d = Math.hypot(m.x - me.position.x, m.z - me.position.z);
      if (d < best) {
        best = d;
        nn = m;
      }
    });
    const key = nn ? nn.L.id : '';
    if (key !== lastNear) {
      lastNear = key;
      near = nn;
      setP(nn);
      if (nn) sfxNear();
    }
    fps.forEach(f => {
      if (!f.m.visible) return;
      f.age += dt;
      const k = f.age / 6;
      if (k >= 1) {
        f.m.visible = false;
        f.m.material.opacity = 0;
        return;
      }
      f.m.material.opacity = (p.dark ? 0.7 : 0.62) * Math.min(1, f.age * 6) * (1 - k * k);
    });
    puffs.forEach(pf => {
      if (!pf.sp.visible) return;
      pf.age += dt;
      const k = pf.age / 1;
      if (k >= 1) {
        pf.sp.visible = false;
        return;
      }
      const e = 1 - Math.pow(1 - k, 2);
      pf.sp.position.x += pf.vx * dt;
      pf.sp.position.z += pf.vz * dt;
      pf.sp.position.y = pf.trail ? 0.08 + e * 0.12 : 0.12 + e * 0.28;
      const sz = (pf.cl ? 0.38 : 0.22) + e * (pf.cl ? 0.34 : 0.2);
      pf.sp.scale.set(sz, sz, 1);
      pf.sp.material.opacity = (pf.cl ? 0.55 : 0.8) * (1 - k);
    });
    LM.forEach(m => {
      const tgt = near && near === m ? 1 : 0;
      m.h += (tgt - m.h) * Math.min(1, dt * 5);
      const h = m.h;
      m.gl.material.opacity = 0.09 * h;
      m.hm.forEach(q => {
        q.m.emissive.copy(q.e0).lerp(warm, 0.08 * h);
        q.m.emissiveIntensity = q.i0 + 0.1 * h;
      });
    });
    if (near) {
      selL.position.set(near.x, 5, near.z);
    }
    selL.intensity += ((near ? 0.55 : 0) - selL.intensity) * Math.min(1, dt * 5);
    S.rt.forEach(fn => fn(dt, t));
    {
      const cy = Math.sin(yaw),
        cz = Math.cos(yaw),
        px = me.position.x,
        pz = me.position.z;
      sun.target.position.set(px, 0, pz);
      sun.position.set(px + cy * 22 + cz * 13, 34, pz + cz * 22 - cy * 13);
      if (!S._sh) {
        S._sh = 1;
        x3Shade(scene);
      }
    }
    if (NEW) {
      if (near) fm = near;
      fcs += ((near ? 1 : 0) - fcs) * Math.min(1, dt * 3);
      if (!near && fcs < 0.005) fcs = 0;
      const R = Math.hypot(14, 9) * zoom * (1 - 0.2 * fcs),
        hz = R * Math.cos(pitch),
        vt = Math.max(1.6, R * Math.sin(pitch));
      const k = 0.55 * fcs,
        tx = fm ? me.position.x + (fm.x - me.position.x) * k : me.position.x,
        tz = fm ? me.position.z + (fm.z - me.position.z) * k : me.position.z,
        ty = 3.3 - 0.9 * fcs - (camera.aspect < 0.85 ? 1.7 : 0);
      camera.position.set(me.position.x + Math.sin(yaw) * hz, vt, me.position.z + Math.cos(yaw) * hz);
      camera.lookAt(tx, ty, tz);
      const nf = baseFov - 7 * fcs;
      if (Math.abs(camera.fov - nf) > 0.01) {
        camera.fov = nf;
        camera.updateProjectionMatrix();
      }
      if (fm) {
        ringM.visible = fcs > 0.02;
        ringM.position.x = fm.x;
        ringM.position.z = fm.z;
        const pu = 1 + Math.sin(t * 3) * 0.05;
        ringM.scale.set(pu, pu, pu);
        ringM.material.opacity = 0.75 * fcs;
      }
    } else {
      const D = 14 * zoom,
        H = 9 * zoom;
      camera.position.set(me.position.x + Math.sin(yaw) * D, H, me.position.z + Math.cos(yaw) * D);
      camera.lookAt(me.position.x, 3.3, me.position.z);
    }
    clearView(S, me.position, dt);
    renderer.render(scene, camera);
  };
  loop();
  S.dispose = () => {
    S.dead = true;
    cancelAnimationFrame(raf);
    friends.dispose();
    if (mead) mead.dispose();
    removeEventListener('keydown', kd);
    removeEventListener('keyup', ku);
    removeEventListener('resize', fit);
    try {
      ro && ro.disconnect();
    } catch (e) {}
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material)
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
          if (m.map && m.map !== S.blob) m.map.dispose();
          m.dispose();
        });
    });
    S.blob.dispose();
    renderer.dispose();
    try {
      renderer.forceContextLoss();
    } catch (e) {}
    try {
      cv.remove();
    } catch (e) {}
  };
  return S;
}
