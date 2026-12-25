import { calmOpen } from '../calm/state.js';
import { qCount } from '../account/onboarding.js';
import { pip } from '../core/buddy.js';
import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save, today } from '../core/progress.js';
import { go } from '../core/router.js';
import { cur, teardowns } from '../core/routes.js';
import { P } from '../core/state.js';
import { calmMotion } from '../core/theme.js';
import { gmAdd, recordAnswer, touchDay } from '../family/stars.js';
import { doneTxt, praiseTxt, stepTxt, tryTxt } from '../learn/support.js';
import { signChip } from '../signs/page.js';
import { sfxStar } from '../sound/effects.js';
import { hear, say } from '../voice/say.js';
import { X3SEC } from './explore.js';
import { loadThree } from './loader.js';
import { X3tok, setX3tok, x3Pal } from './palette.js';
import { x3Blob, x3Shade, x3Sky, x3World } from './scenery.js';
import { x3SkyTex } from './textures.js';
import { jnStopDone } from './trail.js';

export function x3Stage(box, T, { cam = [0, 3.4, 7.4], look = [0, 0.7, 0], maxRot = 0 } = {}) {
  const p = x3Pal(),
    w0 = box.clientWidth || 600,
    h0 = box.clientHeight || 400;
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(w0, h0, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  box.dataset.mood = p.dark ? 'night' : 'day';
  const cv = renderer.domElement;
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;cursor:grab';
  cv.setAttribute('role', 'img');
  cv.setAttribute('aria-label', '3D scene. Drag to turn it. Tap an object to choose it.');
  box.appendChild(cv);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, w0 / h0, 0.1, 200);
  scene.background = x3SkyTex(T, p);
  scene.fog = new T.Fog(p.fog, 26, 80);
  scene.add(new T.AmbientLight(p.ambC, p.amb));
  const sun = new T.DirectionalLight(p.sunC, p.sun);
  sun.position.set(12, 30, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(512, 512);
  const sc0 = sun.shadow.camera;
  sc0.left = -24;
  sc0.right = 24;
  sc0.top = 24;
  sc0.bottom = -24;
  sc0.near = 1;
  sc0.far = 90;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(new T.HemisphereLight(p.hemiS, p.hemiG, p.hemi));
  const fl = new T.DirectionalLight(p.fillC, p.fill);
  fl.position.set(-14, 8, -12);
  scene.add(fl);
  const group = new T.Group();
  scene.add(group);
  const S = {
    T,
    p,
    scene,
    camera,
    renderer,
    group,
    click: [],
    anim: [],
    rt: [],
    env: [],
    onPick: null,
    raf: 0,
    dead: false,
    t: 0,
    maxRot,
    blob: x3Blob(T),
    parts: [],
    aspect: w0 / h0,
  };

  x3World(S, {
    R: 18,
    y0: -0.36,
    ring: [250, 26],
    spokes: true,
    wedge: { n: 8, off: 0.39 },
    treeN: 14,
    treeMin: 8.5,
    treeMax: 16,
    ok: (x, z, r, fl) => (fl ? r > (S.platR || 5.6) : !(z > 3 && Math.abs(x) < 9)),
    reg: f => S.env.push(f),
  });
  x3Sky(S);
  const pg = new T.SphereGeometry(0.09, 8, 6);
  for (let i = 0; i < 40; i++) {
    const m = new T.Mesh(pg, new T.MeshBasicMaterial({ color: 0xffffff }));
    m.visible = false;
    scene.add(m);
    S.parts.push({ m, v: new T.Vector3(), life: 0 });
  }
  S.burst = (pos, color = 0xf2c14e, n = 22) => {
    let c = 0;
    const q = new T.Vector3();
    group.localToWorld(q.copy(pos));
    for (const o of S.parts) {
      if (o.life > 0) continue;
      o.m.visible = true;
      o.m.position.copy(q);
      o.m.material.color.setHex(color);
      const a = Math.random() * 6.283,
        s = 1.2 + Math.random() * 2.6;
      o.v.set(Math.cos(a) * s, 2.5 + Math.random() * 3, Math.sin(a) * s);
      o.life = 0.9;
      if (++c >= n) break;
    }
  };
  const fit = () => {
    const w = box.clientWidth || w0,
      h = box.clientHeight || h0,
      a = w / h;
    S.aspect = a;
    renderer.setSize(w, h, false);
    camera.aspect = a;
    camera.fov = a < 0.8 ? 66 : 50;
    const f = a >= 1.4 ? 1 : a >= 0.8 ? Math.min(1.5, 1.4 / a) : 1.3;
    camera.position.set(cam[0], cam[1] * f, cam[2] * f);
    camera.lookAt(look[0], look[1], look[2]);
    let top = 84,
      bot = 120;
    try {
      const sr = box.getBoundingClientRect();
      [...box.parentNode.querySelectorAll('.x3tl,.x3tc,.x3tr')].forEach(e => {
        top = Math.max(top, e.getBoundingClientRect().bottom - sr.top);
      });
      const b = box.parentNode.querySelector('.x3bc');
      if (b) bot = sr.bottom - b.getBoundingClientRect().top;
    } catch (e) {}
    camera.setViewOffset(w, h, 0, Math.round((bot - top) / 2), w, h);
    camera.updateProjectionMatrix();
  };
  S.fit = fit;
  fit();
  let ro = null;
  try {
    ro = new ResizeObserver(fit);
    ro.observe(box);
  } catch (e) {
    addEventListener('resize', fit);
  }
  let down = null,
    moved = 0;
  const rot = r => {
    group.rotation.y = maxRot ? Math.max(-maxRot, Math.min(maxRot, r)) : r;
  };
  cv.addEventListener('pointerdown', e => {
    down = { x: e.clientX, y: e.clientY, ry: group.rotation.y };
    moved = 0;
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (_) {}
    cv.style.cursor = 'grabbing';
  });
  cv.addEventListener('pointermove', e => {
    if (!down) return;
    const dx = e.clientX - down.x;
    moved = Math.max(moved, Math.abs(dx) + Math.abs(e.clientY - down.y));
    if (moved > 6) rot(down.ry + dx * 0.008);
  });
  cv.addEventListener('pointerup', e => {
    const was = down;
    down = null;
    cv.style.cursor = 'grab';
    if (!was || moved > 6) return;
    pick(e);
  });
  cv.addEventListener('pointercancel', () => {
    down = null;
    cv.style.cursor = 'grab';
  });
  const rc = new T.Raycaster(),
    v = new T.Vector2();
  function pick(e) {
    const r = cv.getBoundingClientRect();
    v.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rc.setFromCamera(v, camera);
    const hit = rc.intersectObjects(S.click, true)[0];
    if (!hit || !S.onPick) return;
    let o = hit.object;
    while (o && o.userData.id === undefined && o.parent) o = o.parent;
    if (o && o.userData.id !== undefined) S.onPick(o.userData.id, o);
  }
  S.turn = d => rot(group.rotation.y + d);
  const clock = new T.Clock();
  const loop = () => {
    if (S.dead) return;
    S.raf = requestAnimationFrame(loop);
    if (document.hidden || calmOpen) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    S.t += dt;
    const k = calmMotion() ? 1 : 1 - Math.pow(0.0005, dt);
    S.anim.forEach(m => {
      const u = m.userData;
      if (u.to) m.position.lerp(u.to, k);
      if (u.ts) m.scale.setScalar(m.scale.x + (u.ts - m.scale.x) * k);
    });
    S.parts.forEach(o => {
      if (o.life <= 0) return;
      o.life -= dt;
      o.v.y -= 9 * dt;
      o.m.position.addScaledVector(o.v, dt);
      o.m.scale.setScalar(Math.max(0.01, o.life / 0.9));
      if (o.life <= 0) o.m.visible = false;
    });
    S.rt.forEach(f => f(dt, S.t));
    S.env.forEach(f => f(dt, S.t));
    S.skyUpdate(S.t);
    {
      const gc = group.children.length;
      if (gc !== S._gn) {
        S._gn = gc;
        x3Shade(scene);
      }
    }
    renderer.render(scene, camera);
  };
  loop();
  S.dispose = () => {
    S.dead = true;
    cancelAnimationFrame(S.raf);
    try {
      ro && ro.disconnect();
    } catch (e) {}
    removeEventListener('resize', fit);
    scene.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material)
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
          if (m.map) m.map.dispose();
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

function x3Clear(S) {
  [...S.group.children].forEach(c => {
    S.group.remove(c);
    c.traverse(o => {
      if (o.geometry) o.geometry.dispose();
      if (o.material)
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
          if (m.map && m.map !== S.blob) m.map.dispose();
          m.dispose();
        });
    });
  });
  S.click.length = 0;
  S.anim.length = 0;
  S.rt.length = 0;
  S.group.rotation.y = 0;
  S.onPick = null;
}

export const x3Mat = (T, c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.38, metalness: 0.06 }, o));

export function x3Platform(S, r = 4.2) {
  const T = S.T,
    p = S.p;
  S.platR = r + 1.2;
  const lo = new T.Mesh(new T.CylinderGeometry(r + 0.45, r + 0.6, 0.22, 64), x3Mat(T, p.plat2, { roughness: 0.8 }));
  lo.position.y = -0.3;
  S.group.add(lo);
  const pl = new T.Mesh(
    new T.CylinderGeometry(r, r + 0.12, 0.36, 64),
    x3Mat(T, p.plat, { roughness: 0.8, emissive: p.dark ? 0x0c0924 : 0x000000 }),
  );
  pl.position.y = -0.18;
  S.group.add(pl);
  const rim = new T.Mesh(new T.TorusGeometry(r + 0.02, 0.09, 10, 96), new T.MeshBasicMaterial({ color: p.rim }));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.01;
  S.group.add(rim);
  if (p.dark) {
    const gl = new T.Mesh(
      new T.TorusGeometry(r + 0.02, 0.3, 10, 96),
      new T.MeshBasicMaterial({ color: p.glow, transparent: true, opacity: 0.07, depthWrite: false }),
    );
    gl.rotation.x = Math.PI / 2;
    gl.position.y = 0.0;
    S.group.add(gl);
  }
}

export function x3Shadow(S, x, z, r = 0.8) {
  const T = S.T,
    m = new T.Mesh(new T.PlaneGeometry(r * 2, r * 2), new T.MeshBasicMaterial({ map: S.blob, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, 0.012, z);
  S.group.add(m);
  return m;
}

export function x3Letter(T, ch, bg) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = 'rgba(255,255,255,.5)';
  g.lineWidth = 8;
  g.strokeRect(6, 6, 116, 116);
  g.fillStyle = '#fff';
  g.font = '700 80px Fredoka,Lexend,system-ui,sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(ch.toUpperCase(), 64, 68);
  return new T.CanvasTexture(c);
}

export function x3Layout(n, a, sp) {
  const rows = a < 0.8 && n > 3 ? 2 : 1,
    per = Math.ceil(n / rows),
    out = [];
  for (let k = 0; k < n; k++) {
    const r = Math.floor(k / per),
      c = k % per,
      inRow = r === rows - 1 ? n - r * per : per;
    out.push([(c - (inRow - 1) / 2) * sp, (r - (rows - 1) / 2) * sp * 1.5]);
  }
  return out;
}

function x3Frame(title, { rounds = true } = {}) {
  $('#page').classList.add('full');
  $('#page').innerHTML = `<div class="x3stage" id="x3st"><div class="x3v" id="x3v"><div class="x3load" id="x3load">Loading 3D…</div></div>
   <div class="x3hud x3tl"><button class="btn sm glass x3back" data-go="explore-island"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 15)}</span> Back to My World</button></div>
   <div class="x3hud x3tc"><div class="glass x3prompt"><div class="row between" style="flex-wrap:nowrap;gap:10px"><div class="stack" style="gap:2px;min-width:0"><span class="eb">3D</span><h2 id="x3q" style="font-size:clamp(1.25rem,3vw,1.8rem)">${esc(title)}</h2></div><div class="row" style="flex-wrap:nowrap;gap:10px"><div id="x3pic" class="row" style="gap:10px;flex-wrap:nowrap"></div>${rounds ? `<button class="btn sm ghost x3ibtn" id="x3hear" aria-label="Hear it">${ic('vol', 17)}</button>` : ''}</div></div><p class="small x3desc" id="x3desc"></p><span class="muted small" id="x3hint">Drag to turn</span></div></div>
   <div class="x3hud x3tr"><div class="glass" id="x3dots" style="padding:10px 14px"></div></div>
   <button class="x3turn x3tl2 glass" id="x3l" aria-label="Turn left"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 20)}</span></button>
   <button class="x3turn x3tr2 glass" id="x3r" aria-label="Turn right">${ic('arrow', 20)}</button>
   <div class="x3hud x3bc"><div id="x3fb" aria-live="polite"></div><div class="glass row x3ans" id="x3ans" style="gap:10px;justify-content:center"></div></div></div>`;
  if (!rounds) $('#x3dots').remove();
}

function x3Plain(html) {
  $('#page').classList.remove('full');
  $('#foot').style.display = '';
  $('#page').innerHTML = html;
}

export function x3Fail() {
  x3Plain(
    `<div class="wrap" style="max-width:560px"><div class="card stack" style="gap:12px;align-items:flex-start"><h3>3D is not available here</h3><p class="muted">Try another device. You can still practise.</p><div class="row"><button class="btn pri" data-go="learn-practice">Practice</button><button class="btn" data-go="explore-island">Back to My World</button></div></div></div>`,
  );
}

export function x3Start(mode, fn) {
  const tok = setX3tok(X3tok + 1);
  let S = null;
  const X3D = {
    count: 'Tap each apple to count them. Then pick the number.',
    shapes: 'Look at the shapes in the garden. Find the one Pip asks for.',
    spell: 'Tap the letters in order to build the word.',
    big: 'Look at two things. Pick the bigger or the smaller one.',
    colour: 'Pip names a colour. Tap the thing that has that colour.',
    odd: 'One thing is different. Can you spot it?',
    order: 'Pop the numbers in order, from smallest to biggest.',
    sound: 'Listen to the sound. Pick the letter it starts with.',
    shadow: 'Each object has a shadow. Match them.',
    opp: 'Think about the opposite word. Pick the one that fits.',
  };
  x3Frame(
    {
      count: 'Count the apples',
      shapes: 'Find the shape',
      spell: 'Build the word',
      big: 'Bigger or smaller',
      colour: 'Colour hunt',
      odd: 'Odd one out',
      order: 'Number order',
      sound: 'Letter sounds',
      shadow: 'Match the shadow',
      opp: 'Opposites',
    }[mode],
    { rounds: true },
  );
  {
    const d = $('#x3desc');
    if (d) d.textContent = X3D[mode] || '';
  }
  teardowns.push(() => {
    setX3tok(X3tok + 1);
    if (S) S.dispose();
  });
  loadThree()
    .then(T => {
      if (tok !== X3tok || cur !== 'explore') return;
      const ld = $('#x3load');
      if (ld) ld.remove();
      try {
        S = fn(T);
      } catch (e) {
        console.error(e);
        x3Fail();
        return;
      }
      $('#x3l').onclick = () => S && S.turn(-0.5);
      $('#x3r').onclick = () => S && S.turn(0.5);
    })
    .catch(() => {
      if (tok === X3tok) x3Fail();
    });
}

export function x3Run(S, cfg) {
  const total = qCount();
  let i = 0,
    correct = 0,
    done = false,
    cur3 = null;
  const dots = () => {
    $('#x3dots').innerHTML =
      `${stepTxt(Math.min(i + 1, total), total)}<div class="stars" aria-label="Round ${Math.min(i + 1, total)} of ${total}">${Array.from({ length: total }, (_, k) => `<i class="${k < correct ? 'on' : ''}"></i>`).join('')}</div>`;
  };
  const finish = ok => {
    if (done) return;
    done = true;
    i++;
    if (ok) {
      correct++;
      gmAdd(10);
      sfxStar(correct);
    }
    recordAnswer(cfg.skill, ok);
    dots();
    $$('#x3ans button').forEach(b => (b.disabled = true));
    if (cur3) {
      if (!ok && cur3.reveal) cur3.reveal();
      if (cur3.after) cur3.after(ok);
    }
    const msg = ok ? praiseTxt() : tryTxt();
    $('#x3ans').style.display = 'none';
    $('#x3fb').innerHTML =
      `<div class="glass row x3fbx" style="gap:14px;justify-content:space-between"><strong style="font:600 1.15rem var(--f-d)">${msg}</strong>${ok ? signChip('good') : ''}<button class="btn pri" id="x3nx">${i >= total ? 'Finish' : 'Next'} ${ic('arrow', 17)}</button></div>`;
    $('#x3nx').onclick = () => (i >= total ? end() : next());
    $('#x3nx').focus();
    if (ok && P.prefs.voice) say(msg);
  };
  const next = () => {
    done = false;
    $('#x3fb').innerHTML = '';
    $('#x3ans').style.display = '';
    x3Clear(S);
    dots();
    cur3 = cfg.round(S, finish, i);
    $('#x3q').textContent = cur3.prompt;
    $('#x3pic').innerHTML = cur3.pic || '';
    $('#x3hint').textContent = cur3.hint || 'Drag to turn';
    $('#x3hear').onclick = () => hear(cur3.spoken || cur3.prompt);
    if (P.prefs.voice) setTimeout(() => say(cur3.spoken || cur3.prompt), 350);
    $('#x3ans').innerHTML = (cur3.answers || []).map(a => `<button class="btn lg" data-a="${esc(a.id)}">${esc(a.label)}</button>`).join('');
    $('#x3ans').style.display = cur3.answers && cur3.answers.length ? '' : 'none';
    $$('#x3ans button').forEach(b => (b.onclick = () => finish(b.dataset.a === cur3.ans)));
    S.fit();
  };
  const end = () => {
    const pts = correct * 10;
    today().games++;
    touchDay();
    save();
    const jn = jnStopDone('explore-' + cfg.mode);
    x3Plain(`<div class="wrap stack" style="gap:20px;max-width:760px"><div class="card stack" style="gap:20px;align-items:flex-start"><div class="pipline">${pip(96)}<p class="say">${doneTxt()}</p>${signChip('done')}</div>
     <div class="stars big" aria-label="${correct} of ${total} stars">${Array.from({ length: total }, (_, k) => `<i class="${k < correct ? 'on' : ''}" style="animation-delay:${k * 120}ms"></i>`).join('')}</div>
     <p><b>+${pts} ★</b></p>
     <div class="row"><button class="btn sun" id="x3again">Again</button>${X3SEC ? `<button class="btn" data-go="explore-sec-${X3SEC}">More games</button>` : ''}<button class="btn pri" data-go="explore-island">${jn ? 'Back to the trail' : 'Back to My World'}</button><button class="btn ghost" data-go="dashboard">Home</button></div></div></div>`);
    $('#x3again').onclick = () => go('explore-' + cfg.mode);
  };
  next();
}
