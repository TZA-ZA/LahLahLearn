import { calmOpen } from '../billing/trial.js';
import { autoCalm, openCalm } from '../calm/session.js';
import { $, esc, toast, todayStr } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save, today } from '../core/progress.js';
import { kidMode } from '../core/router.js';
import { cur } from '../core/routes.js';
import { G, P, session } from '../core/state.js';
import { FL_P, FL_STEP, FM_BASE, flWarm, loadFL, loadFLcpu, set_FL_P, withTO } from './pose.js';
import { say } from '../voice/say.js';

export const HS = {
  cam: {
    on: false,
    state: 'off',
    err: '',
    stream: null,
    vid: null,
    fm: null,
    timer: 0,
    busy: false,
    recent: [],
    mood: [],
    upset: false,
    base: null,
    eyes: [],
    yawns: [],
    yawnT: 0,
    last: 0,
    cool: 0,
    saved: 0,
    tired: false,
    perclos: 0,
  },
  mic: {
    on: false,
    state: 'off',
    err: '',
    stream: null,
    ctx: null,
    an: null,
    env: [],
    ts: [],
    timer: 0,
    eval: 0,
    fast: 0,
    bpm: null,
    cool: 0,
    tick: 0,
  },
};

export const LEARNP = ['learn', 'play', 'together', 'talk', 'explore', 'world'];

export let hsRefresh = null;

let FM_P = null;

function loadFaceMesh() {
  if (window.FaceMesh) return Promise.resolve();
  if (FM_P) return FM_P;
  FM_P = new Promise((res, rej) => {
    const sc = document.createElement('script');
    sc.src = FM_BASE + 'face_mesh.js';
    sc.crossOrigin = 'anonymous';
    sc.onload = () => (window.FaceMesh ? res() : rej(new Error('fm')));
    sc.onerror = () => {
      FM_P = null;
      rej(new Error('load'));
    };
    document.head.appendChild(sc);
  });
  return FM_P;
}

export function hsUpdate() {
  const ch = $('#helperchip');
  if (ch) {
    const a = HS.cam.on,
      b = HS.mic.on;
    ch.hidden = !(session && (a || b));
    if (!ch.hidden) {
      const warn = HS.mic.state === 'fast' || HS.cam.state === 'away' || HS.cam.state === 'drift';
      ch.innerHTML = (a ? ic('eye', 16) : '') + (b ? ic('mic', 16) : '');
      ch.style.color = HS.mic.state === 'fast' ? 'var(--coral)' : '';
      const lab = 'Helpers on: ' + [a ? 'focus' : '', b ? 'breathing' : ''].filter(Boolean).join(' and ');
      ch.setAttribute('aria-label', lab);
      ch.title = lab;
    }
  }
  if (hsRefresh) hsRefresh();
}

const hsSaveSoon = k => {
  const h = HS[k],
    n = Date.now();
  if (n - h.saved > 15000) {
    h.saved = n;
    if (G) save();
  }
};

export function nudge(kind) {
  const h = HS[kind === 'breath' ? 'mic' : 'cam'],
    now = Date.now();
  if (now < h.cool || calmOpen || $('#nudge') || !session || !G) return;
  h.cool = now + 10 * 60000;
  if (kind === 'breath') {
    const b = G.breath[todayStr()] || (G.breath[todayStr()] = [0, 0, 0]);
    b[0]++;
  } else if (kind === 'upset') {
    const f = G.upsetN || (G.upsetN = {});
    f[todayStr()] = (f[todayStr()] || 0) + 1;
  } else {
    const f = G.focusN || (G.focusN = {});
    f[todayStr()] = (f[todayStr()] || 0) + 1;
  }
  save();
  if (!autoCalm(kind)) {
    const d = document.createElement('div');
    d.id = 'nudge';
    d.className = 'nudge';
    d.setAttribute('role', 'status');
    const t =
        kind === 'focus'
          ? 'Let us pause together.'
          : kind === 'upset'
            ? 'Feeling upset? Let us breathe together.'
            : kind === 'tired'
              ? 'You look sleepy. Let us rest.'
              : 'Let us rest a moment.',
      u = kind === 'focus' ? 'Pip is happy to wait. No hurry.' : 'Breathe in slowly. Breathe out softly.';
    d.innerHTML = `<div class="stack" style="gap:2px"><b>${t}</b><span class="muted small">${u}</span></div><div class="row" style="gap:8px"><button class="btn sun sm" id="ndb">Calm break</button><button class="btn ghost sm" id="ndk">Not now</button></div>`;
    document.body.appendChild(d);
    const close = () => {
      try {
        d.remove();
      } catch (e) {}
    };
    $('#ndb').onclick = () => {
      close();
      G.breaks++;
      today().breaks++;
      save();
      openCalm();
    };
    $('#ndk').onclick = close;
    setTimeout(close, 30000);
    if (P && P.prefs.voice) say(t);
  }
}

async function camStart() {
  const c = HS.cam;
  if (c.on || c.state === 'starting') return;
  c.err = '';
  if (hsBlocked()) {
    c.err = 'blocked';
    hsUpdate();
    return;
  }
  c.state = 'starting';
  hsUpdate();
  const tick = setInterval(() => {
    if (c.state !== 'starting') {
      clearInterval(tick);
      return;
    }
    hsUpdate();
  }, 400);
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('nodev'), { name: 'NoDevice' });
    const flP = loadFL();
    flP.catch(() => {});
    c.stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 }, facingMode: 'user' },
      audio: false,
    });
    const v = document.createElement('video');
    v.muted = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.srcObject = c.stream;
    v.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0';
    document.body.appendChild(v);
    await withTO(v.play(), 8000);
    c.vid = v;
    hsUpdate();
    c.fl = null;
    try {
      c.fl = await withTO(flP, 45000);
      c.engine = 'detailed';
    } catch (e) {
      c.fl = null;
    }
    if (!c.fl) {
      await loadFaceMesh();
      c.fm = new window.FaceMesh({ locateFile: f => FM_BASE + f });
      c.fm.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: 0.5, minTrackingConfidence: 0.5 });
      c.fm.onResults(camResults);
      await c.fm.initialize();
      c.engine = 'basic';
    }
    c.feel = null;
    c.em = null;
    c.hist = [];
    c.att = [];
    c.blinks = [];
    c.wasOpen = true;
    c.on = true;
    c.state = 'away';
    c.recent = [];
    c.last = performance.now();
    camLoop();
  } catch (e) {
    const n = e && e.name;
    camStop();
    c.err =
      n === 'NotAllowedError' || n === 'SecurityError'
        ? 'denied'
        : n === 'NotFoundError' || n === 'NoDevice' || n === 'NotReadableError'
          ? 'nodev'
          : 'fail';
  }
  hsUpdate();
}

export function camStop() {
  const c = HS.cam;
  c.on = false;
  c.state = 'off';
  clearTimeout(c.timer);
  try {
    c.stream && c.stream.getTracks().forEach(t => t.stop());
  } catch (e) {}
  try {
    c.fm && c.fm.close && c.fm.close();
  } catch (e) {}
  try {
    c.vid && c.vid.remove();
  } catch (e) {}
  c.stream = null;
  c.vid = null;
  c.fm = null;
  c.fl = null;
  c.errN = 0;
  c.feel = null;
  c.em = null;
  c.hist = [];
  c.att = [];
  c.blinks = [];
  c.recent = [];
  c.mood = [];
  c.upset = false;
  c.base = null;
  c.pose0 = null;
  c.onS = null;
  c.onPrev = false;
  c.tooFar = false;
  c.eyes = [];
  c.yawns = [];
  c.tired = false;
  c.perclos = 0;
  hsUpdate();
}

function camLoop() {
  const c = HS.cam;
  if (!c.on) return;
  c.timer = setTimeout(
    async () => {
      if (c.on && !document.hidden && !c.busy && c.vid && c.vid.readyState >= 2) {
        c.busy = true;
        try {
          if (c.fl) {
            const r = c.fl.detectForVideo(c.vid, performance.now());
            c.errN = 0;
            camResults({
              multiFaceLandmarks: r.faceLandmarks,
              bs: r.faceBlendshapes && r.faceBlendshapes[0] && r.faceBlendshapes[0].categories,
              mx: r.facialTransformationMatrixes && r.facialTransformationMatrixes[0] && r.facialTransformationMatrixes[0].data,
            });
          } else await c.fm.send({ image: c.vid });
        } catch (e) {
          c.errN = (c.errN || 0) + 1;
          /* the GPU path failed on this device: swap to the CPU reader once */ if (
            c.errN === 6 &&
            c.fl &&
            c.fl._d === 'GPU' &&
            !c.swapping
          ) {
            c.swapping = true;
            loadFLcpu()
              .then(fl => {
                try {
                  c.fl.close();
                } catch (_) {}
                c.fl = fl;
                set_FL_P(Promise.resolve(fl));
                c.errN = 0;
              })
              .catch(() => {})
              .finally(() => {
                c.swapping = false;
              });
          }
        }
        c.busy = false;
      }
      camLoop();
    },
    c.fl ? 100 : 200,
  );
}

function camResults(res) {
  const c = HS.cam,
    L = res.multiFaceLandmarks && res.multiFaceLandmarks[0],
    now = performance.now(),
    dt = Math.min(1, (now - c.last) / 1000);
  c.last = now;
  c.blinks = c.blinks || [];
  c.att = c.att || [];
  c.hist = c.hist || [];
  c.mood = c.mood || [];
  c.eyes = c.eyes || [];
  c.yawns = c.yawns || [];
  let on = false;
  if (L && c.vid) {
    const ar = (c.vid.videoHeight || 3) / (c.vid.videoWidth || 4),
      N = L[1],
      A = L[234],
      B = L[454];
    const yaw = (N.x - A.x) / (B.x - A.x || 1),
      eyeY = (L[33].y + L[263].y) / 2,
      pit = (N.y - eyeY) / (L[152].y - eyeY || 1);
    const ear = e => (Math.abs(L[e[0]].y - L[e[1]].y) * ar) / (Math.abs(L[e[2]].x - L[e[3]].x) || 1);
    let open = (ear([159, 145, 33, 133]) + ear([386, 374, 362, 263])) / 2 > 0.1;
    if (res.bs && res.bs.length) {
      const gb = n => {
        const x = res.bs.find(q => q.categoryName === n);
        return x ? x.score : 0;
      };
      c.blinkS = (gb('eyeBlinkLeft') + gb('eyeBlinkRight')) / 2;
      c.jawS = gb('jawOpen');
      /* two thresholds so a half-blink does not flicker */ c.shut = c.shut ? c.blinkS > 0.38 : c.blinkS > 0.56;
      open = !c.shut;
    } else {
      c.blinkS = null;
      c.jawS = null;
    }
    /* true head angles in degrees from the 3D face pose, when the detailed reader gives them */
    if (res.mx) {
      const d = res.mx;
      c.yawD = Math.atan2(d[8], d[10]) * 57.2958;
      c.pitD = Math.asin(Math.max(-1, Math.min(1, -d[9]))) * 57.2958;
    } else {
      c.yawD = null;
      c.pitD = null;
    }
    let gaze = 0.5;
    if (L.length > 473) {
      const g1 = (L[468].x - L[33].x) / (L[133].x - L[33].x || 1),
        g2 = (L[473].x - L[362].x) / (L[263].x - L[362].x || 1);
      gaze = (g1 + g2) / 2;
    }
    {
      const P0 = c.pose0,
        dy = P0 ? yaw - P0.y : yaw - 0.5,
        dg = P0 ? gaze - P0.g : gaze - 0.5,
        pOk = P0 ? Math.abs(pit - P0.p) < 0.2 : pit > 0.2 && pit < 0.75;
      const raw =
        (c.yawD != null
          ? Math.abs(c.yawD - (P0 && P0.yd != null ? P0.yd : 0)) < 20 &&
            Math.abs(c.pitD - (P0 && P0.pd != null ? P0.pd : 0)) < (P0 ? 16 : 22)
          : Math.abs(dy) < 0.17 && pOk) &&
        Math.abs(dg) < 0.2 &&
        open;
      /* smooth over ~1 s with hysteresis, so a single glance or blink does not flip the state */
      c.onS = c.onS == null ? (raw ? 1 : 0) : c.onS * 0.72 + (raw ? 0.28 : 0);
      on = c.onS > (c.onPrev ? 0.38 : 0.62);
      c.onPrev = on;
    }
    c.state = on ? 'focus' : 'drift';
    /* fatigue: eyes closed (PERCLOS), yawns, head dropping */
    c.eyes.push([now, open ? 0 : 1]);
    while (c.eyes.length && now - c.eyes[0][0] > 30000) c.eyes.shift();
    const mar = (Math.abs(L[13].y - L[14].y) * ar) / (Math.abs(L[61].x - L[291].x) || 1);
    if (c.jawS != null ? c.jawS > 0.55 : mar > 0.5) {
      if (!c.yawnT) c.yawnT = now;
      else if (now - c.yawnT > 1200 && !c.yawned) {
        c.yawned = true;
        c.yawns.push(now);
      }
    } else {
      c.yawnT = 0;
      c.yawned = false;
    }
    while (c.yawns.length && now - c.yawns[0] > 90000) c.yawns.shift();
    if (c.eyes.length >= 60) {
      c.perclos = c.eyes.reduce((a, b) => a + b[1], 0) / c.eyes.length;
    } else c.perclos = 0;
    const droop = pit > 0.82;
    c.droop = droop ? c.droop || now : 0;
    c.tired = (c.eyes.length >= 100 && c.perclos > 0.35) || c.yawns.length >= 2 || (c.droop && now - c.droop > 6000);
    if (c.tired) c.state = 'tired';
    /* precise read-outs: head turn, eye openness, blinks, attention over the last 20 seconds */
    c.headDeg = c.yawD != null ? Math.round(c.yawD - (c.pose0 && c.pose0.yd != null ? c.pose0.yd : 0)) : Math.round((yaw - 0.5) * 120);
    {
      const eo = (ear([159, 145, 33, 133]) + ear([386, 374, 362, 263])) / 2;
      c.eoRaw = eo;
      c.eoBase = c.eoBase ? c.eoBase * 0.995 + (open ? eo : c.eoBase) * 0.005 : eo;
      c.eyeOpen = Math.max(0, Math.min(1.2, eo / (c.eoBase || eo || 1)));
    }
    if (c.wasOpen === false && open) c.blinks.push(now);
    c.wasOpen = open;
    while (c.blinks.length && now - c.blinks[0] > 60000) c.blinks.shift();
    c.att.push([now, on]);
    while (c.att.length && now - c.att[0][0] > 20000) c.att.shift();
    /* feelings: each score is compared with this child's own relaxed face, then smoothed over about a second */
    const fwN = Math.abs(L[454].x - L[234].x),
      talking = c.jawS != null ? c.jawS > 0.28 : false,
      P0 = c.pose0;
    c.tooFar = fwN < 0.14;
    if (open && !c.tooFar && !talking && Math.abs(yaw - (P0 ? P0.y : 0.5)) < 0.22 && (!P0 || Math.abs(pit - P0.p) < 0.22)) {
      const fw = fwN || 1,
        fh = Math.abs(L[152].y - L[10].y) || 1;
      let F, SC;
      if (res.bs && res.bs.length) {
        const g = n => {
            const x = res.bs.find(q => q.categoryName === n);
            return x ? x.score : 0;
          },
          av = (x, y) => (g(x) + g(y)) / 2;
        F = {
          browDown: av('browDownLeft', 'browDownRight'),
          browInnerUp: g('browInnerUp'),
          frown: av('mouthFrownLeft', 'mouthFrownRight'),
          press: av('mouthPressLeft', 'mouthPressRight'),
          sneer: av('noseSneerLeft', 'noseSneerRight'),
          squint: av('eyeSquintLeft', 'eyeSquintRight'),
          smile: av('mouthSmileLeft', 'mouthSmileRight'),
        };
        SC = { browDown: 0.38, browInnerUp: 0.38, frown: 0.32, press: 0.38, sneer: 0.32, squint: 0.4, smile: 0.4 };
      } else {
        const bg = (L[159].y - L[105].y + (L[386].y - L[334].y)) / 2 / fh,
          bd = Math.abs(L[336].x - L[107].x) / fw,
          inner = (L[159].y - L[107].y + (L[386].y - L[336].y)) / 2 / fh,
          outer = (L[33].y - L[70].y + (L[263].y - L[300].y)) / 2 / fh,
          mc = ((L[61].y + L[291].y) / 2 - (L[13].y + L[14].y) / 2) / fh,
          lip = (L[17].y - L[0].y) / fh,
          sq = (ear([159, 145, 33, 133]) + ear([386, 374, 362, 263])) / 2,
          mw = Math.abs(L[291].x - L[61].x) / fw;
        F = { browDown: -bg - 0.5 * bd, browInnerUp: inner - outer, frown: mc, press: -lip, sneer: 0, squint: -sq, smile: mw - mc };
        SC = { browDown: 0.016, browInnerUp: 0.01, frown: 0.012, press: 0.014, sneer: 1, squint: 0.06, smile: 0.04 };
      }
      if (!c.base || !c.base.F) c.base = { n: 0, F: {}, sd: {}, S: [] };
      const B = c.base,
        CAL = 40;
      if (B.n < CAL) {
        /* learn this child's relaxed face: median of ~6 s of frames (ignores a smile or frown during set-up) and how much each signal naturally wobbles */
        B.S.push({ F, y: yaw, p: pit, g: gaze, yd: c.yawD, pd: c.pitD });
        B.n++;
        c.mood = [];
        c.feel = { label: 'Getting to know their face', learning: true, pct: Math.round((B.n / CAL) * 100), engine: c.engine };
        if (B.n === CAL) {
          const med = a => {
            const s = a.slice().sort((x, y) => x - y),
              m = s.length >> 1;
            return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
          };
          for (const k in F) {
            const v = B.S.map(s => s.F[k]),
              m = med(v);
            B.F[k] = m;
            B.sd[k] = 1.4826 * med(v.map(x => Math.abs(x - m)));
          }
          c.pose0 = {
            y: med(B.S.map(s => s.y)),
            p: med(B.S.map(s => s.p)),
            g: med(B.S.map(s => s.g)),
            yd: B.S[0].yd != null ? med(B.S.map(s => s.yd || 0)) : null,
            pd: B.S[0].pd != null ? med(B.S.map(s => s.pd || 0)) : null,
          };
          B.S = [];
        }
      } else {
        const d = {};
        for (const k in F) {
          const sc = Math.max(SC[k], 3 * (B.sd[k] || 0));
          d[k] = Math.max(0, Math.min(1, (F[k] - B.F[k] - 1.5 * (B.sd[k] || 0)) / sc));
        }
        const raw = {
          happy: Math.min(1, d.smile * (1 - 0.5 * d.browDown)),
          frowning: d.browDown,
          frustrated: Math.min(1, 0.55 * d.browDown + 0.45 * d.press + 0.25 * d.sneer + 0.15 * d.squint),
          sad: Math.min(1, 0.6 * d.browInnerUp + 0.6 * d.frown) * (1 - 0.6 * d.smile),
        };
        const E = c.em || (c.em = { happy: 0, frowning: 0, frustrated: 0, sad: 0 });
        for (const k in raw) E[k] = E[k] * 0.7 + raw[k] * 0.3;
        const neg = Math.max(0.85 * E.frowning, E.frustrated, E.sad);
        c.mood.push([now, neg > 0.45]);
        while (c.mood.length && now - c.mood[0][0] > 8000) c.mood.shift();
        const share = c.mood.length ? c.mood.filter(x => x[1]).length / c.mood.length : 0;
        c.upset = c.mood.length >= 20 && share > 0.6;
        const top = [
          ['Frustrated', E.frustrated],
          ['Sad', E.sad],
          ['Frowning', E.frowning * 0.95],
        ].sort((x, y) => y[1] - x[1])[0];
        const label = c.upset
          ? 'Upset'
          : top[1] > 0.45
            ? top[0]
            : E.happy > 0.45 && neg < 0.35
              ? 'Happy'
              : neg > 0.25
                ? 'Not calm'
                : 'Calm';
        c.feel = {
          label,
          happy: E.happy,
          calm: Math.max(0, 1 - neg),
          frowning: E.frowning,
          frustrated: E.frustrated,
          sad: E.sad,
          upset: share,
          engine: c.engine,
        };
        c.hist.push([now, c.feel.calm]);
        while (c.hist.length && now - c.hist[0][0] > 60000) c.hist.shift();
        if (neg < 0.15 && !c.tired) {
          for (const k in F) B.F[k] += (F[k] - B.F[k]) * 0.01;
        }
      }
    }
    if (c.upset && !c.tired) c.state = 'upset';
  } else c.state = 'away';
  if (session && G && LEARNP.includes(cur) && !calmOpen && !document.hidden) {
    const d = todayStr(),
      f = G.focus[d] || (G.focus[d] = [0, 0]);
    f[1] += dt;
    if (on) f[0] += dt;
    c.recent.push([now, on]);
    while (c.recent.length && now - c.recent[0][0] > 20000) c.recent.shift();
    if (c.upset && L && !c.tired) nudge('upset');
    else if (!c.tired && c.recent.length >= 50 && (c.eyes.length >= 60 || !L)) {
      const r = c.recent.filter(x => x[1]).length / c.recent.length;
      if (r < 0.35) nudge('focus');
    }
    hsSaveSoon('cam');
  }
  /* sleepy: open the calm corner straight away, no question first */
  if (
    c.tired &&
    L &&
    session &&
    G &&
    kidMode() &&
    !calmOpen &&
    !document.hidden &&
    cur !== 'care' &&
    cur !== 'profile' &&
    Date.now() > (c.tcool || 0)
  ) {
    c.tcool = Date.now() + 10 * 60000;
    const tf = G.tiredN || (G.tiredN = {});
    tf[todayStr()] = (tf[todayStr()] || 0) + 1;
    autoCalm('tired');
    save();
  }
  hsUpdate();
}

async function micStart() {
  const m = HS.mic;
  if (m.on || m.state === 'starting') return;
  m.err = '';
  if (hsBlocked()) {
    m.err = 'blocked';
    hsUpdate();
    return;
  }
  m.state = 'starting';
  hsUpdate();
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw Object.assign(new Error('nodev'), { name: 'NoDevice' });
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) throw new Error('noaudio');
    m.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: false,
    });
    m.ctx = new AC();
    if (m.ctx.state === 'suspended') await m.ctx.resume();
    const src = m.ctx.createMediaStreamSource(m.stream),
      hp = m.ctx.createBiquadFilter(),
      lp = m.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 150;
    lp.type = 'lowpass';
    lp.frequency.value = 2500;
    m.an = m.ctx.createAnalyser();
    m.an.fftSize = 1024;
    src.connect(hp);
    hp.connect(lp);
    lp.connect(m.an);
    m.on = true;
    m.state = 'listen';
    m.env = [];
    m.ts = [];
    m.fast = 0;
    m.bpm = null;
    m.eval = Date.now();
    const push = (t, v) => {
      m.env.push(v);
      m.ts.push(t);
      if (m.env.length > 1000) {
        m.env.shift();
        m.ts.shift();
      }
    };

    let wk = false;
    try {
      if (m.ctx.audioWorklet && window.AudioWorkletNode) {
        const code =
          "class R extends AudioWorkletProcessor{constructor(){super();this.a=0;this.n=0}process(i){const c=i[0]&&i[0][0];if(c){for(let k=0;k<c.length;k++){this.a+=c[k]*c[k];this.n++}if(this.n>=sampleRate*.04){this.port.postMessage([currentTime*1000,Math.sqrt(this.a/this.n)]);this.a=0;this.n=0}}return true}}registerProcessor('ll-rms',R);";
        const url = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }));
        await m.ctx.audioWorklet.addModule(url);
        URL.revokeObjectURL(url);
        const node = new AudioWorkletNode(m.ctx, 'll-rms'),
          z = m.ctx.createGain();
        z.gain.value = 0;
        node.port.onmessage = e => {
          if (m.on) push(e.data[0], e.data[1]);
        };
        lp.connect(node);
        node.connect(z);
        z.connect(m.ctx.destination);
        m.node = node;
        wk = true;
      }
    } catch (e) {
      wk = false;
    }
    const buf = new Float32Array(m.an.fftSize);
    m.tick = setInterval(
      () => {
        if (!m.on) return;
        if (!wk) {
          m.an.getFloatTimeDomainData(buf);
          let s = 0;
          for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
          push(performance.now(), Math.sqrt(s / buf.length));
        }
        if (Date.now() - m.eval > 5000) {
          m.eval = Date.now();
          micEval();
        }
      },
      wk ? 500 : 40,
    );
  } catch (e) {
    const n = e && e.name;
    micStop();
    m.err =
      n === 'NotAllowedError' || n === 'SecurityError'
        ? 'denied'
        : n === 'NotFoundError' || n === 'NoDevice' || n === 'NotReadableError'
          ? 'nodev'
          : 'fail';
  }
  hsUpdate();
}

export function micStop() {
  const m = HS.mic;
  m.on = false;
  m.state = 'off';
  clearInterval(m.tick);
  try {
    m.stream && m.stream.getTracks().forEach(t => t.stop());
  } catch (e) {}
  try {
    m.ctx && m.ctx.close();
  } catch (e) {}
  m.stream = null;
  m.ctx = null;
  m.an = null;
  m.env = [];
  m.ts = [];
  m.bpm = null;
  m.fast = 0;
  m.base = 0;
  hsUpdate();
}

function breathRate(env, fs) {
  fs = fs || 25;
  const n = env.length;
  if (n < fs * 20) return null;
  const sm = [];
  for (let i = 0; i < n; i++) {
    let a = 0,
      k = 0;
    for (let j = Math.max(0, i - 5); j <= i; j++) {
      a += env[j];
      k++;
    }
    sm.push(a / k);
  }
  const mean = sm.reduce((a, b) => a + b, 0) / n;
  if (mean < 0.003) return { quiet: true };
  const x = sm.map(v => v - mean),
    sd = Math.sqrt(x.reduce((a, b) => a + b * b, 0) / n);
  if (sd < mean * 0.04) return { quiet: true };
  const raw = env.reduce((a, b) => a + Math.abs(b - mean), 0) / n;
  if (raw / mean > 1.6) return { noisy: true };
  let hv = 0;
  for (let i = 0; i < n; i++) {
    let a = 0,
      k = 0;
    for (let j = Math.max(0, i - 6); j <= Math.min(n - 1, i + 6); j++) {
      a += sm[j];
      k++;
    }
    const d = sm[i] - a / k;
    hv += d * d;
  }
  if (hv / (x.reduce((a, b) => a + b * b, 0) || 1) > 0.5) return { noisy: true };
  const ac0 = x.reduce((a, b) => a + b * b, 0),
    ac = [];
  let best = 0;
  const L0 = Math.max(3, Math.round(fs * 0.88)),
    L1 = Math.round(fs * 6);
  for (let lag = L0; lag <= L1; lag++) {
    let a = 0;
    for (let i = 0; i + lag < n; i++) a += x[i] * x[i + lag];
    a /= (ac0 * (n - lag)) / n;
    ac[lag] = a;
    if (a > best) best = a;
  }
  if (best < 0.28) return { unsure: true };
  let bl = 0;
  for (let lag = L0; lag <= L1; lag++) {
    if (ac[lag] >= best * 0.9 && ac[lag] >= (ac[lag - 1] || 0) && ac[lag] >= (ac[lag + 1] || 0)) {
      bl = lag;
      break;
    }
  }
  return bl ? { bpm: (60 * fs) / bl, conf: best } : { unsure: true };
}

function micEval() {
  const m = HS.mic,
    nn = m.ts.length,
    fs = nn > 1 && m.ts[nn - 1] > m.ts[0] ? ((nn - 1) * 1000) / (m.ts[nn - 1] - m.ts[0]) : 25,
    r = breathRate(m.env, fs);
  if (!r) {
    hsUpdate();
    return;
  }
  if (r.quiet) {
    m.state = 'quiet';
    m.fast = 0;
    m.bpm = null;
  } else if (r.noisy || r.unsure) {
    m.state = 'listen';
    m.fast = 0;
    m.bpm = null;
  } else {
    m.bpm = r.bpm;
    const nn2 = m.env.length,
      recent = m.env.slice(-Math.min(nn2, Math.round(fs * 8))),
      lvl = recent.reduce((a, b) => a + b, 0) / (recent.length || 1);
    if (!m.base) m.base = lvl;
    const heavy = lvl > m.base * 1.9 && r.bpm >= 26;
    if (!heavy && r.bpm < 28) m.base = m.base * 0.9 + lvl * 0.1;
    if (session && G) {
      const b = G.breath[todayStr()] || (G.breath[todayStr()] = [0, 0, 0]);
      b[1]++;
      b[2] += r.bpm;
      hsSaveSoon('mic');
    }
    if (r.bpm >= 34 || heavy) {
      m.fast++;
      m.state = 'fast';
      if (m.fast >= 2) nudge('breath');
    } else {
      m.fast = 0;
      m.state = r.bpm <= 28 ? 'calm' : 'steady';
    }
  }
  hsUpdate();
}

const HSTXT = {
  cam: {
    off: 'Off',
    starting: 'Starting…',
    away: 'No face seen',
    drift: 'Looking away',
    focus: 'Looking at the screen',
    tired: 'Looks sleepy',
    upset: 'Looks upset',
  },
  mic: {
    off: 'Off',
    starting: 'Starting…',
    listen: 'Listening…',
    quiet: 'Too quiet. Sit closer.',
    calm: 'Breathing is calm',
    steady: 'Breathing is steady',
    fast: 'Breathing is fast',
  },
};

const HSERR = {
  denied: 'Not allowed. Allow it in the browser address bar, then try again.',
  nodev: 'No device found.',
  fail: 'Could not start here. Try another browser or device.',
  blocked: 'Blocked in this preview window. Open the app file instead.',
};

function hsBlocked() {
  try {
    const pp = document.permissionsPolicy || document.featurePolicy;
    if (pp && pp.allowsFeature) return !(pp.allowsFeature('camera') && pp.allowsFeature('microphone'));
  } catch (e) {}
  return !(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}


export function setHelpers(box) {
  const blocked = hsBlocked();
  const card = (
    k,
    icn,
    title,
    body,
  ) => `<div class="card stack" style="gap:14px"><div class="row" style="flex-wrap:nowrap;gap:14px"><span class="x3ico" style="width:56px;height:56px;border-radius:18px;color:var(--brand)">${ic(icn, 26)}</span><div class="stack" style="gap:2px"><h3>${title}</h3><span class="muted small">${body}</span></div></div>
    <div class="row between"><span class="chip" id="hs-${k}-st"></span><span class="muted small tn" id="hs-${k}-n"></span></div>
    <p class="small" id="hs-${k}-err" style="color:var(--warn)"></p>
    <div class="row"><button class="btn pri" id="hs-${k}-b"></button>${k === 'cam' ? '<label class="row small" style="gap:8px;cursor:pointer"><input type="checkbox" id="hs-prev"> Show preview</label>' : ''}</div>
    ${k === 'cam' ? '<video id="hs-vid" muted playsinline hidden style="width:200px;max-width:100%;border-radius:16px;transform:scaleX(-1);background:#000"></video>' : ''}</div>`;
  box.innerHTML = `<p class="muted" style="max-width:60ch">For grown-ups. Pip offers a break when focus or breathing slips.</p>
   ${blocked ? `<div class="card stack" style="gap:10px;border-color:var(--sun)"><b>Camera and microphone are off in this preview</b><p class="muted small">This window does not allow them. Everything else works. To use the helpers, open lahlahlearn.com in its own tab in Chrome, Edge or Safari.</p></div>` : ''}
   <section class="hl" aria-live="polite" aria-label="Live check-in">
    <header class="hl-h"><div class="stack" style="gap:2px"><span class="hl-k">Live check-in</span><h3>How ${esc(P.name)} is doing right now</h3></div><span class="hl-st" id="hl-st" data-lv="off"><i></i><b>Helpers are off</b></span></header>
    <div class="hl-g">
     <article class="hl-c hl-face" id="hl-face" data-lv="off"><div class="hl-ch">${ic('smile', 18)}<span>Face</span><small id="hl-eng"></small></div>
      <div class="hl-big"><b id="hl-fl">Camera off</b><span id="hl-fs">Turn on the Focus helper below.</span></div>
      <div class="hl-bars">${[
        ['happy', 'Happy'],
        ['calm', 'Calm'],
        ['frowning', 'Frowning'],
        ['frustrated', 'Frustrated'],
        ['sad', 'Sad'],
        ['upset', 'Upset'],
      ]
        .map(
          ([k, l]) =>
            `<div class="hl-bar" data-k="${k}"><span>${l}</span><i><u id="hl-b-${k}"></u></i><b class="tn" id="hl-v-${k}">–</b></div>`,
        )
        .join('')}</div>
      <div class="hl-tr"><span class="hl-tl">Calm, last minute</span><svg viewBox="0 0 300 48" preserveAspectRatio="none" aria-hidden="true"><path id="hl-ta" d=""/><polyline id="hl-tp" points=""/></svg></div>
     </article>
     <article class="hl-c" id="hl-att" data-lv="off"><div class="hl-ch">${ic('eye', 18)}<span>Attention</span></div><div class="hl-num"><b class="tn" id="hl-an">–</b><span id="hl-al">focused, last 20 s</span></div><div class="hl-m"><u id="hl-am"></u></div><dl class="hl-dl"><div><dt>Looking</dt><dd id="hl-a1">–</dd></div><div><dt>Head turn</dt><dd class="tn" id="hl-a2">–</dd></div><div><dt>Blinks</dt><dd class="tn" id="hl-a3">–</dd></div></dl></article>
     <article class="hl-c" id="hl-eng2" data-lv="off"><div class="hl-ch">${ic('sun', 18)}<span>Energy</span></div><div class="hl-num"><b id="hl-en">–</b><span id="hl-el"></span></div><dl class="hl-dl"><div><dt>Eye openness</dt><dd class="tn" id="hl-e1">–</dd></div><div><dt>Eyes closed, last 30 s</dt><dd class="tn" id="hl-e2">–</dd></div><div><dt>Yawns, last 90 s</dt><dd class="tn" id="hl-e3">–</dd></div></dl></article>
     <article class="hl-c" id="hl-br" data-lv="off"><div class="hl-ch">${ic('mic', 18)}<span>Breathing</span></div><div class="hl-num"><b class="tn" id="hl-bn">–</b><span id="hl-bl">breaths a minute</span></div><svg class="hl-wave" viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true"><polyline id="hl-bw" points=""/></svg><dl class="hl-dl"><div><dt>Pattern</dt><dd id="hl-b1">–</dd></div><div><dt>Calm range</dt><dd class="tn">under 28 a minute</dd></div></dl></article>
    </div>
    <p class="hl-foot" id="hs-today"></p>
   </section>
   <div class="g2">${card('cam', 'eye', 'Focus helper', 'Camera · attention, feelings, tiredness')}${card('mic', 'mic', 'Breathing helper', 'Microphone · breathing speed')}</div>
   <div class="card flat stack" style="gap:8px"><b>Private</b><p class="muted small">Video and sound stay on this device and are never recorded. Readings are estimates, not medical advice.</p></div>`;
  if (!blocked) flWarm();
  const draw = () => {
    ['cam', 'mic'].forEach(k => {
      const h = HS[k],
        st = $('#hs-' + k + '-st');
      if (!st) return;
      st.textContent = blocked && !h.on ? 'Not available here' : HSTXT[k][h.state] || '';
      st.className = 'chip' + (h.state === 'fast' || h.state === 'drift' || h.state === 'away' || (blocked && !h.on) ? ' sun' : '');
      $('#hs-' + k + '-err').textContent = h.err ? HSERR[h.err] : '';
      const b = $('#hs-' + k + '-b');
      b.textContent = h.on
        ? 'Turn off'
        : h.state === 'starting'
          ? k === 'cam'
            ? !h.vid
              ? 'Opening camera…'
              : FL_STEP === 'model'
                ? 'Almost ready…'
                : 'Loading face reader…'
            : 'Starting…'
          : 'Turn on';
      b.disabled = h.state === 'starting' || (blocked && !h.on);
      b.classList.toggle('pri', !h.on);
      const n = $('#hs-' + k + '-n');
      if (k === 'mic') n.textContent = h.on && h.bpm ? 'about ' + Math.round(h.bpm) + ' breaths a minute' : '';
      else {
        const f = G.focus[todayStr()];
        n.textContent = f && f[1] > 10 ? 'Today: ' + Math.round((f[0] / f[1]) * 100) + '% focus' : '';
      }
    });
    {
      const c = HS.cam,
        m = HS.mic,
        co = c.on && c.state !== 'starting',
        mo = m.on && m.state !== 'starting',
        now = performance.now(),
        $i = id => document.getElementById(id),
        tx = (id, v) => {
          const e = $i(id);
          if (e && e.textContent !== v) e.textContent = v;
        },
        lv = (id, v) => {
          const e = $i(id);
          if (e) e.dataset.lv = v;
        },
        pc = v => Math.round(Math.max(0, Math.min(1, v)) * 100) + '%';
      const F = c.feel,
        face = co && c.state !== 'away';
      tx('hl-eng', co ? (c.engine === 'detailed' ? 'Detailed model · 52 face points' : 'Basic model') : '');
      ['happy', 'calm', 'frowning', 'frustrated', 'sad', 'upset'].forEach(k => {
        const has = face && F && !F.learning,
          v = has ? F[k] : 0,
          u = $i('hl-b-' + k);
        if (u) u.style.width = (has ? Math.round(v * 100) : 0) + '%';
        tx('hl-v-' + k, has ? pc(v) : '–');
      });
      if (!co) {
        tx('hl-fl', 'Camera off');
        tx('hl-fs', 'Turn on the Focus helper below.');
        lv('hl-face', 'off');
      } else if (!face) {
        tx('hl-fl', 'No face seen');
        tx('hl-fs', 'Sit ' + P.name + ' facing the screen, about an arm away.');
        lv('hl-face', 'off');
      } else if (HS.cam.tooFar && F && !F.learning) {
        tx('hl-fl', 'Move a little closer');
        tx('hl-fs', 'The face is too small for a clear read.');
        lv('hl-face', 'off');
      } else if (!F || F.learning) {
        tx('hl-fl', 'Getting to know their face');
        tx('hl-fs', 'Keep a relaxed face for a few seconds' + (F && F.pct ? ' · ' + F.pct + '%' : '') + '.');
        lv('hl-face', 'off');
      } else {
        const L = F.label;
        tx('hl-fl', L);
        tx(
          'hl-fs',
          L === 'Happy'
            ? 'Smiling and relaxed.'
            : L === 'Calm'
              ? 'Relaxed face, no frown.'
              : L === 'Not calm'
                ? 'A little tense. Watch for a few seconds.'
                : L === 'Frowning'
                  ? 'Brows pulled down and together.'
                  : L === 'Frustrated'
                    ? 'Brows down and lips pressed tight.'
                    : L === 'Sad'
                      ? 'Inner brows raised, mouth corners down.'
                      : 'Tense face for most of the last 8 seconds.',
        );
        lv('hl-face', L === 'Calm' || L === 'Happy' ? 'good' : L === 'Not calm' || L === 'Frowning' ? 'warn' : 'bad');
      }
      {
        const H = (c.hist || []).filter(h => now - h[0] <= 60000),
          tp = $i('hl-tp'),
          ta = $i('hl-ta');
        if (tp && ta) {
          if (face && H.length > 1) {
            const pts = H.map(h => [(300 - (now - h[0]) / 200).toFixed(1), (44 - h[1] * 40).toFixed(1)]);
            tp.setAttribute('points', pts.map(q => q.join(',')).join(' '));
            ta.setAttribute(
              'd',
              'M' + pts[0][0] + ',48 L' + pts.map(q => q.join(',')).join(' L') + ' L' + pts[pts.length - 1][0] + ',48 Z',
            );
          } else {
            tp.setAttribute('points', '');
            ta.setAttribute('d', '');
          }
        }
      }
      if (!co) {
        ['hl-an', 'hl-a1', 'hl-a2', 'hl-a3', 'hl-en', 'hl-e1', 'hl-e2', 'hl-e3'].forEach(i => tx(i, '–'));
        tx('hl-el', 'Camera off');
        tx('hl-al', 'Camera off');
        lv('hl-att', 'off');
        lv('hl-eng2', 'off');
        const am = $i('hl-am');
        if (am) am.style.width = '0%';
      } else {
        const A = (c.att || []).filter(x => now - x[0] <= 20000),
          ap = A.length >= 10 ? A.filter(x => x[1]).length / A.length : null;
        tx('hl-an', ap == null ? '…' : pc(ap));
        tx('hl-al', ap == null ? 'measuring…' : 'focused, last 20 s');
        const am = $i('hl-am');
        if (am) am.style.width = (ap == null ? 0 : Math.round(ap * 100)) + '%';
        lv('hl-att', ap == null ? 'off' : ap >= 0.7 ? 'good' : ap >= 0.4 ? 'warn' : 'bad');
        tx('hl-a1', c.state === 'away' ? 'Not at the screen' : c.state === 'drift' ? 'Looking away' : 'At the screen');
        tx(
          'hl-a2',
          c.state === 'away'
            ? '–'
            : Math.abs(c.headDeg || 0) + '° ' + ((c.headDeg || 0) > 4 ? 'right' : (c.headDeg || 0) < -4 ? 'left' : 'straight'),
        );
        tx('hl-a3', (c.blinks || []).length + ' a minute');
        tx('hl-en', c.state === 'away' ? '–' : c.tired ? 'Sleepy' : 'Awake');
        tx(
          'hl-el',
          c.state === 'away' ? 'No face seen' : c.tired ? 'Eyes closing or yawning. A calm break opens by itself.' : 'Eyes open and alert',
        );
        lv('hl-eng2', c.state === 'away' ? 'off' : c.tired ? 'warn' : 'good');
        tx('hl-e1', c.state === 'away' ? '–' : pc(Math.min(1, c.eyeOpen || 0)));
        tx('hl-e2', (c.eyes || []).length >= 20 ? pc(c.perclos || 0) : '…');
        tx('hl-e3', String((c.yawns || []).length));
      }
      if (!mo) {
        tx('hl-bn', '–');
        tx('hl-bl', 'Microphone off');
        tx('hl-b1', '–');
        lv('hl-br', 'off');
        const w = $i('hl-bw');
        if (w) w.setAttribute('points', '');
      } else {
        const st = m.state;
        tx('hl-bn', m.bpm ? String(Math.round(m.bpm)) : '…');
        tx('hl-bl', m.bpm ? 'breaths a minute' : st === 'quiet' ? 'Too quiet. Move the device closer.' : 'listening…');
        tx(
          'hl-b1',
          st === 'fast'
            ? 'Breathing hard'
            : st === 'calm'
              ? 'Calm and slow'
              : st === 'steady'
                ? 'Steady'
                : st === 'quiet'
                  ? 'Too quiet'
                  : 'Measuring',
        );
        lv('hl-br', st === 'fast' ? 'bad' : st === 'calm' || st === 'steady' ? 'good' : 'off');
        const E = m.env || [],
          n = Math.min(E.length, 240),
          w = $i('hl-bw');
        if (w && n > 2) {
          const seg = E.slice(-n);
          let mx = 0;
          seg.forEach(v => {
            if (v > mx) mx = v;
          });
          mx = mx || 1;
          w.setAttribute('points', seg.map((v, i) => ((i / (n - 1)) * 300).toFixed(1) + ',' + (38 - (v / mx) * 34).toFixed(1)).join(' '));
        }
      }
      const sm = $i('hl-st');
      if (sm) {
        const bad = (face && F && !F.learning && (c.upset || F.label === 'Frustrated' || F.label === 'Sad')) || (mo && m.state === 'fast'),
          warn = co && (c.state === 'drift' || c.state === 'away' || c.tired || (F && (F.label === 'Frowning' || F.label === 'Not calm')));
        const t = !co && !mo ? 'Helpers are off' : bad ? 'Needs a calm break' : warn ? 'Needs a little help' : 'All calm';
        sm.dataset.lv = !co && !mo ? 'off' : bad ? 'bad' : warn ? 'warn' : 'good';
        if (sm.lastChild.textContent !== t) sm.lastChild.textContent = t;
      }
      const td = $i('hs-today');
      if (td) {
        const d = todayStr(),
          up = (G.upsetN && G.upsetN[d]) || 0,
          fo = (G.focusN && G.focusN[d]) || 0,
          br = (G.breath && G.breath[d] && G.breath[d][0]) || 0;
        const tz = (G.tiredN && G.tiredN[d]) || 0;
        tx('hs-today', 'Breaks today: ' + up + ' upset · ' + tz + ' sleepy · ' + fo + ' focus · ' + br + ' breathing');
      }
    }
    const v = $('#hs-vid'),
      pv = $('#hs-prev');
    if (v && pv) {
      const show = pv.checked && HS.cam.stream;
      v.hidden = !show;
      if (show && v.srcObject !== HS.cam.stream) {
        v.srcObject = HS.cam.stream;
        v.play().catch(() => {});
      }
    }
  };
  $('#hs-cam-b').onclick = () => (HS.cam.on ? camStop() : camStart());
  $('#hs-mic-b').onclick = () => (HS.mic.on ? micStop() : micStart());
  $('#hs-prev').onchange = draw;
  hsRefresh = draw;
  draw();
}

export const focusPct = () => {
  const f = G.focus && G.focus[todayStr()];
  return f && f[1] > 10 ? Math.round((f[0] / f[1]) * 100) + '%' : '–';
};

export const restOffers = () => {
  const b = G.breath && G.breath[todayStr()],
    f = G.focusN && G.focusN[todayStr()];
  return (b ? b[0] : 0) + (f || 0);
};

export const breathAvg = () => {
  const b = G.breath && G.breath[todayStr()];
  return b && b[1] ? Math.round(b[2] / b[1]) + ' /min' : '–';
};

export function setHsRefresh(value) {
  return (hsRefresh = value);
}
