import { calmOpen } from '../calm/state.js';
import { stride } from '../../shared/buddies.js';
import { dress } from '../../shared/outfits';
import { t as tx } from '../../features/kit/i18n';
import { friendsIn } from '../../features/together/scene';
import { wearing } from '../../features/wardrobe/wear';
import { openCalm } from '../../features/calm/bridge';
import { buddy } from '../core/buddy.js';
import { $, $$, esc, toast, todayStr } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { go } from '../core/router.js';
import { teardowns } from '../core/routes.js';
import { G } from '../core/state.js';
import { calmMotion } from '../core/theme.js';
import { award, touchDay } from '../family/stars.js';
import { tr } from '../i18n/translate.js';
import { setFromIsl } from '../pip/config.js';
import { JR_STAR, rwGet, rwHas } from '../rewards/treasures.js';
import { sfxJump, sfxLand, sfxNear, sfxStar, sfxStep, sfxWind } from '../sound/effects.js';
import { ISL, ISLPOS, buddyMesh, islLandmark, islNew, set_ISLPOS } from './characters.js';
import { x3Pal } from './palette.js';
import { x3Blob, x3Heavens, x3Shade, x3Sky, x3Trees, x3World } from './scenery.js';
import { x3Mat } from './stage.js';
import { x3GlowTex, x3SkyTex } from './textures.js';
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
  scene.background = x3SkyTex(T, p);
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
  const S = { T, p, scene, camera, rt: [], dead: false, blob: x3Blob(T) };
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
  x3Sky(S);
  x3Heavens(S);

  const hub = new T.Mesh(new T.CylinderGeometry(3.2, 3.4, 0.3, 40), x3Mat(T, p.plat, { roughness: 0.8 }));
  hub.position.y = 0.15;
  scene.add(hub);
  const hr = new T.Mesh(new T.TorusGeometry(3.2, 0.07, 8, 56), new T.MeshBasicMaterial({ color: p.rim }));
  hr.rotation.x = Math.PI / 2;
  hr.position.y = 0.31;
  scene.add(hr);
  const tk = new T.Mesh(new T.CylinderGeometry(0.3, 0.42, 2, 10), x3Mat(T, p.trunk));
  tk.position.set(0, 1.2, -0.6);
  scene.add(tk);
  [[2.1, 3.4, 0]].forEach(([r, y]) => {
    const c = new T.Mesh(new T.SphereGeometry(r, 26, 20), x3Mat(T, p.crown, { roughness: 0.7, emissive: p.dark ? 0x0f2a2a : 0x000000 }));
    c.scale.y = 0.92;
    c.position.set(0, y, -0.6);
    scene.add(c);
  });
  S.tcol = (S.tcol || []).concat([[0, -0.6, 2.5]]);

  const RAD = 21,
    LM = [];
  ISL.forEach((L, i) => {
    const a = (i / ISL.length) * 6.2832 - Math.PI / 2,
      x = Math.cos(a) * RAD,
      z = Math.sin(a) * RAD;
    const len = RAD - 6.6,
      pth = new T.Mesh(
        new T.PlaneGeometry(2.3, len),
        new T.MeshBasicMaterial({ color: p.path, transparent: true, opacity: p.pathA * 0.9, depthWrite: false }),
      );
    pth.rotation.x = -Math.PI / 2;
    pth.rotation.z = -Math.atan2(x, z) + Math.PI;
    pth.position.set((x * (3.4 + len / 2)) / RAD, 0.04, (z * (3.4 + len / 2)) / RAD);
    pth.rotation.set(-Math.PI / 2, 0, 0);
    pth.rotation.order = 'YXZ';
    pth.rotation.y = Math.atan2(x, z);
    scene.add(pth);
    const n0 = S.scene.children.length;
    islLandmark(T, S, L, x, z);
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
      if (list.some(q => Math.hypot(q[0] - x, q[1] - z) < 4.2)) continue;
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
    x3Trees(S, list, 0);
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

  let mmDraw = null,
    mead = null;
  {
    const w = $('#islmapw'),
      cv2 = $('#islmap'),
      bt = $('#islmapb');
    if (cv2) {
      const c2 = cv2.getContext('2d');
      let big = false,
        sz = 0;
      const fit = () => {
        const s = big ? Math.min(innerWidth * 0.86, innerHeight * 0.62, 420) : innerWidth < 640 ? 104 : 136;
        if (Math.abs(s - sz) < 1) return;
        sz = s;
        const d = Math.min(devicePixelRatio || 1, 2);
        cv2.width = s * d;
        cv2.height = s * d;
        cv2.style.width = s + 'px';
        cv2.style.height = s + 'px';
        c2.setTransform(d, 0, 0, d, 0, 0);
      };
      const ink = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#1f3328';
      mmDraw = (me2, fc) => {
        fit();
        const s = sz,
          R0 = M.LAND,
          k = s / 2 / (R0 + 2),
          cx = s / 2,
          cy = s / 2,
          X = x => cx + x * k,
          Z = z => cy + z * k;
        c2.clearRect(0, 0, s, s);
        c2.fillStyle = p.dark ? 'rgba(24,30,58,.78)' : 'rgba(240,250,244,.82)';
        c2.beginPath();
        c2.arc(cx, cy, s / 2 - 1, 0, 6.2832);
        c2.fill();
        c2.save();
        c2.beginPath();
        c2.arc(cx, cy, s / 2 - 1, 0, 6.2832);
        c2.clip();
        c2.fillStyle = p.dark ? '#2c5a4a' : '#a8d8b4';
        c2.beginPath();
        c2.arc(cx, cy, R0 * k, 0, 6.2832);
        c2.fill();
        c2.strokeStyle = p.dark ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.9)';
        c2.lineWidth = Math.max(1.5, k * 1.4);
        c2.lineCap = 'round';
        LM.forEach(l => {
          c2.beginPath();
          c2.moveTo(X(0), Z(0));
          c2.lineTo(X(l.x), Z(l.z));
          c2.stroke();
        });
        c2.fillStyle = p.dark ? '#6c7fb8' : '#7fbf9a';
        c2.beginPath();
        c2.arc(cx, cy, 3.4 * k, 0, 6.2832);
        c2.fill();
        /* the meadow: its road, the railway, the places and the little train */
        c2.beginPath();
        c2.arc(cx, cy, 35 * k, 0, 6.2832);
        c2.stroke();
        c2.save();
        c2.setLineDash([3, 3]);
        c2.lineWidth = 1.6;
        c2.strokeStyle = p.dark ? 'rgba(255,230,170,.6)' : 'rgba(120,90,60,.55)';
        c2.beginPath();
        c2.arc(cx, cy, 57.5 * k, 0, 6.2832);
        c2.stroke();
        c2.restore();
        if (mead) {
          mead.places.forEach(l => {
            c2.fillStyle = l.colour;
            c2.strokeStyle = '#fff';
            c2.lineWidth = 1.6;
            c2.beginPath();
            if (c2.roundRect) c2.roundRect(X(l.x) - (big ? 8 : 4.5), Z(l.z) - (big ? 8 : 4.5), big ? 16 : 9, big ? 16 : 9, big ? 5 : 3);
            else c2.arc(X(l.x), Z(l.z), big ? 8 : 4.5, 0, 6.2832);
            c2.fill();
            c2.stroke();
            if (big) {
              c2.font = '600 11px Fredoka, system-ui, sans-serif';
              c2.textAlign = 'center';
              c2.fillStyle = ink();
              c2.fillText(l.name, Math.max(46, Math.min(s - 46, X(l.x))), Z(l.z) + 20);
            }
          });
          const q = mead.train();
          c2.fillStyle = '#e8584a';
          c2.strokeStyle = '#fff';
          c2.lineWidth = 1.6;
          c2.beginPath();
          c2.arc(X(q.x), Z(q.z), big ? 6 : 3.8, 0, 6.2832);
          c2.fill();
          c2.stroke();
        }
        LM.forEach((l, i) => {
          const L = ISL[i];
          c2.fillStyle = L ? L.c : '#e9b949';
          c2.strokeStyle = '#fff';
          c2.lineWidth = 2;
          c2.beginPath();
          c2.arc(X(l.x), Z(l.z), big ? 9 : 5.5, 0, 6.2832);
          c2.fill();
          c2.stroke();
          if (big && L) {
            c2.font = '600 12px system-ui,sans-serif';
            c2.textAlign = 'center';
            c2.fillStyle = ink();
            c2.fillText(L.n.split(' and ')[0], X(l.x), Z(l.z) + 22);
          }
        });
        stars.forEach(s2 => {
          if (!s2.on) return;
          const sx = X(s2.m.position.x),
            sy = Z(s2.m.position.z);
          c2.fillStyle = '#f2c14e';
          c2.beginPath();
          for (let q = 0; q < 10; q++) {
            const r2 = q % 2 ? 2 : 4.6,
              a = q * 0.6283 - 1.5708;
            c2.lineTo(sx + Math.cos(a) * r2, sy + Math.sin(a) * r2);
          }
          c2.closePath();
          c2.fill();
        });
        friends.places().forEach(f => {
          c2.fillStyle = '#4d8fe0';
          c2.strokeStyle = '#fff';
          c2.lineWidth = 1.8;
          c2.beginPath();
          c2.arc(X(f.x), Z(f.z), 5, 0, 6.2832);
          c2.fill();
          c2.stroke();
        });
        const px = X(me2.position.x),
          pz = Z(me2.position.z);
        c2.save();
        c2.translate(px, pz);
        c2.rotate(Math.PI - fc);
        c2.fillStyle = '#e0594a';
        c2.strokeStyle = '#fff';
        c2.lineWidth = 1.8;
        c2.beginPath();
        c2.moveTo(0, -7);
        c2.lineTo(5.4, 6);
        c2.lineTo(0, 3);
        c2.lineTo(-5.4, 6);
        c2.closePath();
        c2.fill();
        c2.stroke();
        c2.restore();
        c2.restore();
      };
      const tog = () => {
        big = !big;
        w.classList.toggle('big', big);
        bt.setAttribute('aria-expanded', big);
        bt.setAttribute('aria-label', big ? 'Make the map smaller' : 'Make the map bigger');
        sz = 0;
      };
      bt.onclick = tog;
      cv2.addEventListener('pointerdown', e => {
        e.stopPropagation();
        if (!big) {
          tog();
          return;
        }
        const r = cv2.getBoundingClientRect(),
          k = sz / 2 / (M.LAND + 2),
          mx = (e.clientX - r.left - sz / 2) / k,
          mz = (e.clientY - r.top - sz / 2) / k;
        let best = null,
          bd = 6;
        LM.concat(mead ? mead.places : []).forEach(l => {
          const d = Math.hypot(l.x - mx, l.z - mz);
          if (d < bd) {
            bd = d;
            best = l;
          }
        });
        const dd = Math.hypot(mx, mz);
        const t2 = best ? { x: best.x * 0.86, z: best.z * 0.86 } : dd < M.EDGE ? { x: mx, z: mz } : null;
        if (t2) {
          quit();
          tgt = t2;
        }
        tog();
      });
      const kd = e => {
        if ((e.key === 'm' || e.key === 'M') && !e.target.closest('input,textarea')) tog();
      };
      addEventListener('keydown', kd);
      teardowns.push(() => removeEventListener('keydown', kd));
    }
  }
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
  const st = $('#islst');
  if (st) st.textContent = found;

  /* the daily trail: the buddy walks from stop to stop by itself */
  const route = [];
  let walk = null,
    arrived = false,
    nearL = null;
  /* the child takes over: stop the trail walk */
  const quit = () => {
    if (route.length || (walk && !arrived) || tgt) {
      route.length = 0;
      tgt = null;
      if (walk && !arrived) {
        walk = null;
        jnDraw();
      }
    }
  };
  const jnDraw = () => {
    const el = $('#jnbar'),
      pr = $('#islp');
    if (!el || !pr) return;
    const st = jnStops(jnDay()),
      lock = jnLocked(),
      idx = lock ? JN_N : jnGet().i,
      arw = ic('arrow', 18),
      nameOf = q => esc(tr(q.n));
    const dots = st
      .map((q, k) =>
        k < idx
          ? `<button class="jn-d on" data-jn="${k}" aria-label="${esc(tx('Stop {n}: {name}. Done. Play it again', { n: k + 1, name: tr(q.n) }))}">${JR_STAR.replace(/36/g, '20')}</button>`
          : `<span class="jn-d${k === idx ? ' now' : ''}" aria-hidden="true">${k + 1}</span>`,
      )
      .join('');
    const going = walk && !arrived,
      here = walk && arrived ? walk : null,
      place = nearL && nearL.L;
    let now,
      btn = '';
    if (going) {
      now = nameOf(walk);
      btn = `<button class="btn pri sm" disabled>${tx('On the way…')}</button>`;
    } else if (here) now = nameOf(here);
    else if (lock) now = tx('Done for today. A new trail opens tomorrow.');
    else {
      now = nameOf(st[idx]);
      btn = `<button class="btn pri sm" id="jngo">${tx('Walk there')} ${arw}</button>`;
    }
    el.innerHTML = `<div class="glass tr-bar" data-notr><b>${tx('Trail day {n}', { n: jnDay() })}</b><span class="jn-dots">${dots}</span><span class="tr-now" aria-live="polite">${now}</span>${btn}</div>`;
    /* the place at the buddy's feet */
    const go1 = here ? `<button class="btn pri" id="jnplay">${tx('Play')} ${arw}</button>` : '',
      go2 =
        place && !(here && here.lm === place.id)
          ? `<button class="btn${here ? '' : ' pri'}" id="jnin">${place.go === 'calm' ? tx('Breathe') : tx('Go in')} ${arw}</button>`
          : '';
    pr.innerHTML =
      here || place
        ? `<section class="mw-card" data-notr><div class="mw-say"><b>${here ? nameOf(here) : esc(tr(place.n))}</b><p>${here ? tx('Stop {k} of {n} on today’s trail', { k: here.k + 1, n: JN_N }) : esc(tr(place.d))}</p></div><div class="mw-acts">${go1}${go2}</div></section>`
        : '';
    const ji = $('#jnin');
    if (ji) ji.onclick = goIn;
    requestAnimationFrame(() => {
      const c = $('.mw-card');
      document.documentElement.style.setProperty('--jnh', Math.max(el.offsetHeight, c ? c.offsetHeight : 0) + 'px');
    });
    const g = $('#jngo');
    if (g) g.onclick = () => walkTo(idx);
    const pl = $('#jnplay');
    if (pl) pl.onclick = play;
    $$('[data-jn]', el).forEach(b => (b.onclick = () => walkTo(+b.dataset.jn)));
  };
  /* along the paths: back to the middle, round the big tree, then out to the stop */
  const ring = (x, z) => {
    const d = Math.hypot(x, z) || 1;
    return { x: (x / d) * 5.4, z: (z / d) * 5.4 };
  };
  const viaHub = (tx, tz) => {
    route.length = 0;
    const R1 = Math.hypot(me.position.x, me.position.z),
      a0 = Math.atan2(me.position.z, me.position.x),
      a1 = Math.atan2(tz, tx);
    if (R1 > 6.5) route.push(ring(me.position.x, me.position.z));
    let da = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0));
    const n = Math.ceil(Math.abs(da) / 1.05);
    for (let q = 1; q < n; q++) {
      const a = a0 + (da * q) / n;
      route.push({ x: Math.cos(a) * 5.4, z: Math.sin(a) * 5.4 });
    }
    route.push(ring(tx, tz));
  };
  const walkTo = k => {
    const q = jnStops(jnDay())[k],
      m = q && LM.find(l => l.L.id === q.lm);
    if (!m) return;
    walk = Object.assign({ k }, q);
    arrived = false;
    const k2 = (RAD - 4.4) / RAD;
    if (Math.hypot(me.position.x - m.x * k2, me.position.z - m.z * k2) < 1) {
      route.length = 0;
      tgt = null;
      arrive();
      return;
    }
    viaHub(m.x, m.z);
    route.push({ x: m.x * k2, z: m.z * k2 });
    tgt = route.shift();
    jnDraw();
  };
  const walkHome = () => {
    walk = null;
    arrived = false;
    viaHub(0, 1);
    route.push({ x: 0, z: 5.5 });
    tgt = route.shift();
    jnDraw();
  };
  const arrive = () => {
    if (walk) {
      arrived = true;
      try {
        sfxNear();
      } catch (e) {}
    }
    jnDraw();
    const b = $('#jnplay');
    if (b)
      try {
        b.focus({ preventScroll: true });
      } catch (e) {}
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
    if (nearL.L.go === 'calm') openCalm();
    else go(nearL.L.go);
  };
  /* E or Enter: play the trail stop if the buddy is there, otherwise go into the place you are standing at */
  const enter = () => {
    const b = $('#jnplay');
    if (b) {
      b.click();
      return;
    }
    if (nearL) {
      goIn();
      return;
    }
    const g = $('#jngo');
    if (g) g.click();
  };
  const setP = n => {
    nearL = n || null;
    jnDraw();
  };
  /* back from a game: the buddy is still standing at that stop */
  {
    const lock = jnLocked(),
      st = jnStops(jnDay()),
      idx = lock ? JN_N : jnGet().i,
      k2 = (RAD - 4.4) / RAD;
    if (JNWIN) {
      set_JNWIN(false);
      const n = jnGet().done;
      setTimeout(() => {
        if (S.dead) return;
        toast('Trail day ' + n + ' is done! A new flower is growing by the big tree.');
        try {
          sfxStar(5, true);
        } catch (e) {}
      }, 700);
      walkHome();
    } else if (!lock) {
      const q = st[idx],
        m = LM.find(l => l.L.id === q.lm);
      if (m && Math.hypot(me.position.x - m.x * k2, me.position.z - m.z * k2) < 1.2) {
        walk = Object.assign({ k: idx }, q);
        arrived = true;
      }
    }
    jnDraw();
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
    if ((k === 'e' && NEW) || ((k === 'e' || k === 'enter') && !(e.target.matches && e.target.matches('button')))) {
      enter();
    }
  };
  const ku = e => {
    delete keys[e.key.toLowerCase()];
  };
  addEventListener('keydown', kd);
  addEventListener('keyup', ku);
  const jb = $('#isljump');
  if (jb) {
    jb.addEventListener('pointerdown', e => {
      e.preventDefault();
      jumpReq = true;
      jb.classList.add('dn');
    });
    const up = () => jb.classList.remove('dn');
    jb.addEventListener('pointerup', up);
    jb.addEventListener('pointercancel', up);
    jb.addEventListener('pointerleave', up);
    jb.addEventListener('click', e => {
      if (e.detail === 0) jumpReq = true;
    });
  }
  const jy = $('#isljoy'),
    kn = jy && $('i', jy);
  let jp = null;
  if (jy) {
    const set = e => {
      const r = jy.getBoundingClientRect();
      let dx = (e.clientX - r.left - r.width / 2) / (r.width * 0.393),
        dy = (e.clientY - r.top - r.height / 2) / (r.width * 0.393);
      const l = Math.hypot(dx, dy);
      if (l > 1) {
        dx /= l;
        dy /= l;
      }
      joy = { x: dx, y: dy };
      kn.style.transform = `translate(${dx * r.width * 0.27}px,${dy * r.width * 0.27}px)`;
      quit();
    };
    jy.addEventListener('pointerdown', e => {
      jp = e.pointerId;
      jy.setPointerCapture(jp);
      set(e);
    });
    jy.addEventListener('pointermove', e => {
      if (e.pointerId === jp) set(e);
    });
    const end = () => {
      jp = null;
      joy = { x: 0, y: 0 };
      kn.style.transform = '';
    };
    jy.addEventListener('pointerup', end);
    jy.addEventListener('pointercancel', end);
  }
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
  /* a picture of the buddy from the front */
  S.shot = () => {
    const at = camera.position.clone(),
      q = camera.quaternion.clone(),
      a = me.rotation.y,
      far = camera.aspect < 0.9 ? 11 : 8.4;
    camera.position.set(me.position.x + Math.sin(a) * far, me.position.y + 2.7, me.position.z + Math.cos(a) * far);
    camera.lookAt(me.position.x, me.position.y + 1.75, me.position.z);
    renderer.render(scene, camera);
    const url = cv.toDataURL('image/jpeg', 0.92);
    camera.position.copy(at);
    camera.quaternion.copy(q);
    return url;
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
      }
    }
    /* something carries the buddy, for example the train; walking or jumping gets off */
    let ride = null;
    if (S.carry) {
      if ((f || r || jumpReq) && S.letGo) S.letGo();
      else ride = S.carry(dt);
      jumpReq = false;
      tgt = null;
      route.length = 0;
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
        if (st) {
          st.textContent = found;
          const sw = $('#islstw');
          if (sw) {
            sw.classList.remove('bump');
            void sw.offsetWidth;
            sw.classList.add('bump');
          }
        }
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
        if (found === 5) toast('You found all 5 stars today! Come back tomorrow for more.');
      }
    });
    if (mmDraw) mmDraw(me, face);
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
    S.skyUpdate(t);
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
    if (scene.background) scene.background.dispose();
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
