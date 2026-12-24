import { quitChallenge } from '../challenges/finish.js';
import { playStop } from '../challenges/how-to.js';
import { CH } from '../challenges/pieces.js';
import { runnerSteer } from '../challenges/play.js';
import { $, TAU, TOUCH, clamp, rand } from '../core/helpers.js';
import { nextStop, stopOpen } from '../core/save.js';
import { confetti, particle, trailTex } from '../effects/particles.js';
import { toScreen } from './camera.js';
import { CAM, INPUT, PL, stopWalking, toggleRide, walkToStop } from './player.js';
import { closeShop, openShop } from '../shop/shop.js';
import { auInit, honk, sfx } from '../sound/audio.js';
import { BOUND, T, camera, renderer } from '../three/core.js';
import { PP, ppSize } from '../three/post.js';
import { closeDrawer } from '../ui/drawer.js';
import { closeMap, openMap } from '../ui/map.js';
import { floatText, modalOpen, toast } from '../ui/messages.js';
import { closePanel } from '../ui/panels.js';
import { openTeleport } from '../ui/stop-card.js';
import { N_STOPS, STOPS } from '../world/stops-plan.js';
import { Y_W, terrainH } from '../world/zones.js';

export function floatScreen(txt, x, y, z, col) {
  const [sx, sy, ok] = toScreen(x, y, z);
  if (ok) floatText(txt, sx, sy, col);
}

/* ================= input ================= */
export function setupInput() {
  const cv = renderer.domElement;
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea')) return;
    const k = e.key.toLowerCase();
    auInit();
    if (e.key === 'Escape') {
      if (!$('#drawer').hidden) {
        closeDrawer();
        return;
      }
      if (!$('#shop').hidden) closeShop();
      else if (!$('#mapov').hidden) closeMap();
      else if (!$('#ov').hidden) {
        const x = $('#ov .x');
        if (x) x.click();
      } else if (!$('#panel').hidden) closePanel();
      else if (CH) quitChallenge();
      return;
    }
    if (modalOpen() || !$('#shop').hidden) return;
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      INPUT.keys[k] = 1;
      e.preventDefault();
      if (CH && CH.runner && !e.repeat) runnerSteer(k === 'a' || k === 'arrowleft' ? -1 : k === 'd' || k === 'arrowright' ? 1 : 0);
      return;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      if (PL && PL.vk) {
        INPUT.drift = true;
        return;
      }
      if (!e.repeat) INPUT.jump = true;
      return;
    }
    if ((k === 'q' || k === 'shift' || k === 'c') && !e.repeat) {
      INPUT.dive = true;
      return;
    }
    if (k === 'f' && !e.repeat) {
      danceNow();
      return;
    }
    if (k === 'r' && !e.repeat) {
      toggleRide();
      return;
    }
    if (k === 'h' && !e.repeat) {
      if (PL && PL.vk) honk();
      return;
    }
    if (k === 't' && !e.repeat) {
      openTeleport();
      return;
    }
    if ((k === 'e' || k === 'enter') && !(e.target.matches && e.target.matches('button'))) {
      const b = $('#jplay') || $('#jgo');
      if (b) b.click();
    }
    if (k === 'm') openMap();
    if (k === 'b') openShop();
  });
  addEventListener('keyup', e => {
    delete INPUT.keys[e.key.toLowerCase()];
    if (e.code === 'Space' || e.key === ' ') INPUT.drift = false;
  });
  addEventListener('blur', () => {
    INPUT.keys = {};
    INPUT.drift = false;
  });
  const ptrs = new Map();
  let pinch0 = 0,
    zoom0 = 1;
  cv.addEventListener('pointerdown', e => {
    auInit();
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, yaw: CAM.yaw, pitch: CAM.pitch, moved: false });
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (_) {}
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch0 = Math.hypot(a.x - b.x, a.y - b.y);
      zoom0 = CAM.zoom;
    }
  });
  cv.addEventListener('pointermove', e => {
    const p = ptrs.get(e.pointerId);
    if (!p) return;
    p.x = e.clientX;
    p.y = e.clientY;
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch0 > 0) CAM.zoom = clamp((zoom0 * pinch0) / d, 0.6, 1.7);
      p.moved = true;
      return;
    }
    const dx = e.clientX - p.x0,
      dy = e.clientY - p.y0;
    if (Math.abs(dx) > 7 || Math.abs(dy) > 7) p.moved = true;
    if (p.moved && !CAM.close && !(CH && CH.runner)) {
      INPUT.drag = true;
      CAM.yaw = p.yaw - dx * 0.006;
      CAM.pitch = clamp(p.pitch + dy * 0.003, 0.18, 0.95);
    }
  });
  const up = e => {
    const p = ptrs.get(e.pointerId);
    ptrs.delete(e.pointerId);
    if (!ptrs.size) INPUT.drag = false;
    if (!p || p.moved || e.type === 'pointercancel') return;
    onTap(e.clientX, e.clientY);
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener(
    'wheel',
    e => {
      CAM.zoom = clamp(CAM.zoom + e.deltaY * 0.0012, 0.6, 1.7);
      e.preventDefault();
    },
    { passive: false },
  );
  if (TOUCH) {
    $('#joy').hidden = false;
    $('#jump').hidden = false;
    $('#hint').hidden = true;
    document.body.classList.add('touch');
  }
  const jy = $('#joy'),
    kn = $('#joy i');
  let jp = null,
    lastSteer = 0;
  const jset = e => {
    const r = jy.getBoundingClientRect();
    let dx = (e.clientX - r.left - r.width / 2) / (r.width * 0.38),
      dy = (e.clientY - r.top - r.height / 2) / (r.width * 0.38);
    const l = Math.hypot(dx, dy);
    if (l > 1) {
      dx /= l;
      dy /= l;
    }
    INPUT.joy = { x: dx, y: dy };
    kn.style.transform = `translate(${dx * r.width * 0.3}px,${dy * r.width * 0.3}px)`;
    if (CH && CH.runner) {
      const s = dx > 0.5 ? 1 : dx < -0.5 ? -1 : 0;
      if (s !== lastSteer) {
        lastSteer = s;
        if (s) runnerSteer(s);
      }
    }
  };
  jy.addEventListener('pointerdown', e => {
    auInit();
    jp = e.pointerId;
    try {
      jy.setPointerCapture(jp);
    } catch (_) {}
    jset(e);
  });
  jy.addEventListener('pointermove', e => {
    if (e.pointerId === jp) jset(e);
  });
  const jend = () => {
    jp = null;
    lastSteer = 0;
    INPUT.joy = { x: 0, y: 0 };
    kn.style.transform = '';
  };
  jy.addEventListener('pointerup', jend);
  jy.addEventListener('pointercancel', jend);
  const btn = (id, fn) => {
    const b = $(id);
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      auInit();
      fn();
      b.classList.add('dn');
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => b.addEventListener(n, () => b.classList.remove('dn')));
    b.addEventListener('click', e => {
      if (e.detail === 0) fn();
    });
  };
  btn('#jump', () => {
    INPUT.jump = true;
  });
  /* Drift is held down, like the Space bar */
  $('#tele').onclick = () => {
    auInit();
    openTeleport();
  };
  $('#roamGo').onclick = () => {
    auInit();
    const n = nextStop();
    if (stopOpen(n)) walkToStop(n);
  };
  const dv = $('#drift');
  dv.addEventListener('pointerdown', e => {
    e.preventDefault();
    auInit();
    INPUT.drift = true;
    dv.classList.add('dn');
    try {
      dv.setPointerCapture(e.pointerId);
    } catch (_) {}
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(n =>
    dv.addEventListener(n, () => {
      INPUT.drift = false;
      dv.classList.remove('dn');
    }),
  );
  btn('#dive', () => {
    INPUT.dive = true;
  });
  btn('#dance', danceNow);
  btn('#ride', toggleRide);
  addEventListener('resize', onResize);
}

function danceNow() {
  if (!PL) return;
  if (PL.vk) {
    honk();
    return;
  }
  if (PL.dance > 0) return;
  PL.dance = 2.2;
  sfx('star', 5);
  confetti(PL.x, PL.y + 1.5, PL.z, 16);
  const t = trailTex('t-note');
  for (let i = 0; i < 6; i++)
    particle(t, PL.x + rand(-0.6, 0.6), PL.y + 1.6, PL.z + rand(-0.6, 0.6), {
      vy: 1.4,
      vx: rand(-0.5, 0.5),
      life: 1.2,
      s: 0.4,
      s1: 0.2,
      col: '#ffffff',
    });
}

const RAY = { rc: null, pl: null, v: null };

function onTap(cx, cy) {
  if (CAM.ovr || modalOpen() || PL.frozen) return;
  if (CH && CH.runner) {
    runnerSteer(cx < innerWidth / 2 ? -1 : 1);
    return;
  }
  if (!RAY.rc) {
    RAY.rc = new T.Raycaster();
    RAY.pl = new T.Plane(new T.Vector3(0, 1, 0), 0);
    RAY.v = new T.Vector2();
  }
  RAY.v.set((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1);
  RAY.rc.setFromCamera(RAY.v, camera);
  if (CH && CH.tapables) {
    const hits = RAY.rc.intersectObjects(CH.tapables, true);
    if (hits.length && CH.onTapHit) CH.onTapHit(hits[0].object);
    return;
  }
  RAY.pl.constant = 0;
  let hit = RAY.rc.ray.intersectPlane(RAY.pl, new T.Vector3());
  if (hit && terrainH(hit.x, hit.z) < -0.05) {
    RAY.pl.constant = -Y_W;
    hit = RAY.rc.ray.intersectPlane(RAY.pl, new T.Vector3());
  }
  if (!hit) return;
  for (let i = 0; i < N_STOPS; i++) {
    const s = STOPS[i];
    if (Math.hypot(s.pos[0] - hit.x, s.pos[1] - hit.z) < 2.4) {
      if (stopOpen(i) && Math.hypot(PL.x - s.pos[0], PL.z - s.pos[1]) < 3.6 && !CH) {
        playStop(i);
        return;
      }
      if (stopOpen(i) && !CH) {
        walkToStop(i);
        return;
      }
      if (!CH) {
        toast('Stop ' + (i + 1) + ' opens later. Next is stop ' + (nextStop() + 1) + '.');
        sfx('tick');
      }
    }
  }
  stopWalking();
  PL.tap = [clamp(hit.x, BOUND.x0, BOUND.x1), clamp(hit.z, BOUND.z0, BOUND.z1)];
  tapMark(hit.x, hit.z);
}

export function tapMark(x, z) {
  const t = trailTex('t-sparkle'),
    y = Math.max(terrainH(x, z), Y_W) + 0.15;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    particle(t, x + Math.cos(a) * 0.5, y, z + Math.sin(a) * 0.5, {
      vx: Math.cos(a) * 0.8,
      vz: Math.sin(a) * 0.8,
      life: 0.5,
      s: 0.4,
      s1: 0.1,
      col: '#ffffff',
      add: true,
    });
  }
}

export function onResize() {
  if (!renderer) return;
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  if (PP.on) ppSize();
}
