import { TF } from '../account/onboarding.js';
import { feat } from '../billing/prices.js';
import { calmOpen, setCalmOpen } from '../billing/trial.js';
import {
  calmHush,
  calmLast,
  calmLockUntil,
  escKey,
  foxPose,
  foxSVG,
  overlayClose,
  setCalmLast,
  setCalmLockUntil,
  setWrongRun,
  wrongRun,
} from './fox.js';
import { nfyAdd } from '../care/alerts.js';
import { $, toast, todayStr } from '../core/dom.js';
import { save, today } from '../core/progress.js';
import { go, kidMode, updateClock } from '../core/router.js';
import { cur } from '../core/routes.js';
import { G, P, session } from '../core/state.js';
import { STREAK_SEC, streakCheck } from '../family/stars.js';
import { tr } from '../i18n/translate.js';
import { curArg } from '../pip/config.js';
import { studyUI } from '../together/leaderboard.js';
import { stopSay } from '../voice/playback.js';
import { say, sayCalm, setSayCalm } from '../voice/say.js';

const CALM_IN = 4000;

const CALM_HOLD = 2000;

const CALM_OUT = 4000;

const CALM_CYC = CALM_IN + CALM_HOLD + CALM_OUT;

export let calmStop = null;

function calmSound() {
  /* soft pad + breath-like air, all made in the browser (no files) */
  let ctx = null,
    master,
    air,
    airF;
  return {
    on() {
      if (ctx) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0;
        master.connect(ctx.destination);
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 900;
        lp.connect(master);
        [
          [196, 0.22],
          [293.66, 0.14],
          [392, 0.07],
          [98, 0.16],
        ].forEach(([f, g]) => {
          const o = ctx.createOscillator(),
            v = ctx.createGain();
          o.type = f < 100 ? 'triangle' : 'sine';
          o.frequency.value = f;
          v.gain.value = g;
          o.connect(v);
          v.connect(lp);
          o.start();
        });
        const n = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
          d = n.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const src = ctx.createBufferSource();
        src.buffer = n;
        src.loop = true;
        airF = ctx.createBiquadFilter();
        airF.type = 'bandpass';
        airF.frequency.value = 700;
        airF.Q.value = 0.7;
        air = ctx.createGain();
        air.gain.value = 0;
        src.connect(airF);
        airF.connect(air);
        air.connect(ctx.destination);
        src.start();
        master.gain.setTargetAtTime(0.09, ctx.currentTime, 0.8);
      } catch (e) {
        ctx = null;
      }
    },
    set(b, flow) {
      if (!ctx) return;
      const t = ctx.currentTime;
      master.gain.setTargetAtTime(0.06 + 0.06 * b, t, 0.25);
      air.gain.setTargetAtTime(Math.min(0.06, flow * 0.05), t, 0.12);
      airF.frequency.setTargetAtTime(500 + 700 * b, t, 0.3);
    },
    off() {
      if (!ctx) return;
      const c = ctx;
      ctx = null;
      try {
        master.gain.setTargetAtTime(0, c.currentTime, 0.2);
        air.gain.setTargetAtTime(0, c.currentTime, 0.1);
        setTimeout(() => c.close(), 700);
      } catch (e) {}
    },
    get isOn() {
      return !!ctx;
    },
  };
}

export function openCalm(auto) {
  if (calmOpen) return;
  if (!feat('calm')) {
    if (!auto) go('locked-calm');
    return;
  }
  setCalmOpen(true);
  setCalmLast(Date.now());
  setWrongRun(0);
  setCalmLockUntil(Date.now() + CALM_CYC + 1000);
  document.body.classList.add('calming');
  calmHush();
  try {
    const nd = $('#nudge');
    nd && nd.remove();
  } catch (e) {}
  if (G) {
    G.calm++;
    if (auto) today().breaks++;
    save();
  }
  stopSay();
  const intro = auto
    ? tr(
        calmWhy === 'tired'
          ? 'You look a little sleepy. Let us breathe together.'
          : calmWhy === 'upset'
            ? 'It is okay to feel upset. Let us breathe together.'
            : calmWhy === 'breath'
              ? 'Your breathing sounds fast. Let us slow down together.'
              : calmWhy === 'taps' || calmWhy === 'wrong'
                ? 'That was tricky! Let us take a calm breath.'
                : "Let's take a deep breath!",
      )
    : tr("Let's take a deep breath!");
  const sysStill = document.body.classList.contains('noanim') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const gentle = true; /* always the gentle version: soft movement, no busy particles */
  const bub = Array.from(
    { length: 12 },
    (_, i) =>
      `<i style="--x:${(i * 83) % 100}%;--d:${7 + ((i * 37) % 7)}s;--w:${i % 3 ? '' : '-'}${2 + (i % 4)}s;--s:${0.6 + (i % 3) * 0.25}">${i % 4 === 1 ? '✦' : ''}</i>`,
  ).join('');
  $('#overlay').innerHTML =
    `<div class="calm cm${gentle ? ' gentle' : ''}" id="cm" role="dialog" aria-modal="true" aria-label="${tr('Calm breathing with Fox')}">
   <div class="cm-sky" aria-hidden="true">${bub}</div>
   <div class="calm-card cm-card" id="ccard">
    <p class="cm-msg" id="cmsg">${intro}</p>
    <div class="cm-stage" id="cstage">
      <div class="cm-ring r3"></div><div class="cm-ring r2"></div><div class="cm-ring r1"></div><div class="cm-glow"></div>
      <div class="cm-fox" id="cfox">${foxSVG()}</div>
    </div>
    <p class="cm-cue" id="cue" aria-live="polite">${tr('Get ready...')}</p>
    <div class="cm-phases" aria-hidden="true"><div data-ph="in"><b></b><span>${tr('In')}</span></div><div data-ph="hold"><b></b><span>${tr('Hold')}</span></div><div data-ph="out"><b></b><span>${tr('Out')}</span></div></div>
    <button class="btn ghost cm-done" id="cdone" hidden>${tr('I feel calmer')}</button>
   </div></div>`;
  const root = $('#cm'),
    fox = $('#cfox'),
    stage = $('#cstage'),
    cue = $('#cue'),
    msg = $('#cmsg'),
    phs = [...root.querySelectorAll('.cm-phases>div')];
  const snd = calmSound();
  /* state: t = time inside the exercise (ms), only moves while running and not paused */
  let running = false,
    paused = false,
    t = 0,
    cycles = 0,
    last = performance.now(),
    raf = 0,
    bShow = 0,
    prevB = 0,
    doneShown = false,
    autoT = 0;
  let blinkAt = performance.now() + 1800,
    blinkT = -1,
    twL = -9,
    twR = -9,
    twAt = performance.now() + 2500,
    lastPhase = '';
  const ease = x => 0.5 - Math.cos(Math.PI * Math.max(0, Math.min(1, x))) / 2,
    sm = (a, b2, x) => {
      const k = Math.max(0, Math.min(1, (x - a) / (b2 - a)));
      return k * k * (3 - 2 * k);
    };
  const PH_TXT = { in: 'Breathe In...', hold: 'Hold it...', out: 'Now slowly breathe Out...' };
  const phaseAt = ms => {
    const c = ms % CALM_CYC;
    return c < CALM_IN
      ? ['in', c / CALM_IN, CALM_IN - c]
      : c < CALM_IN + CALM_HOLD
        ? ['hold', (c - CALM_IN) / CALM_HOLD, CALM_IN + CALM_HOLD - c]
        : ['out', (c - CALM_IN - CALM_HOLD) / CALM_OUT, CALM_CYC - c];
  };
  const setBtns = () => {
    root.classList.toggle('running', running && !paused);
  };
  const start = () => {
    running = true;
    paused = false;
    doneShown = false;
    last = performance.now();
    lastPhase = '';
    setBtns();
  };
  const stop = text => {
    running = false;
    paused = false;
    t = 0;
    lastPhase = '';
    phs.forEach(d => {
      d.classList.remove('on');
      d.style.setProperty('--p', 1);
    });
    cue.textContent = text || '';
    setBtns();
  };
  const frame = now => {
    const dt = Math.max(0, Math.min(100, now - last));
    last = now;
    const sec = now / 1000;
    if (running && !paused) {
      const before = Math.floor(t / CALM_CYC);
      t += dt;
      const after = Math.floor(t / CALM_CYC);
      if (after > before && after > 0) {
        cycles = after;
        msg.textContent = tr(cycles % 2 ? "Amazing! You're doing great!" : "Let's do it again!");
        if (!doneShown) {
          doneShown = true;
          try {
            $('#cdone').hidden = false;
          } catch (x) {}
        }
      }
    }
    /* breath value */
    let target = 0,
      ph = 'rest',
      pp = 0,
      left = 0;
    if (running) {
      [ph, pp, left] = phaseAt(t);
      target = ph === 'in' ? ease(pp) : ph === 'hold' ? 1 : 1 - ease(pp);
    }
    bShow = running ? target : bShow + (0 - bShow) * Math.min(1, dt / 450);
    const b = bShow,
      flow = Math.abs(b - prevB) / (dt / 1000 || 1);
    prevB = b;
    if (running && ph !== lastPhase) {
      lastPhase = ph;
      cue.textContent = tr(PH_TXT[ph]);
      phs.forEach(d => d.classList.toggle('on', d.dataset.ph === ph));
      if (P && P.prefs && P.prefs.voice && !paused)
        try {
          setSayCalm(1);
          say(tr(PH_TXT[ph].replace('...', '')));
        } catch (x) {}
      setSayCalm(0);
    }
    if (running) {
      const order = ['in', 'hold', 'out'],
        i = order.indexOf(ph);
      phs.forEach((d, j) => d.style.setProperty('--p', j < i ? 1 : j === i ? pp : 0));
    }
    snd.set(b, running && !paused ? flow : 0);
    /* face: blinks, eyes close softly while breathing out, peaceful smile while holding */
    let lid = 0;
    if (running && ph === 'out') lid = sm(0.05, 0.35, pp) * (1 - sm(0.85, 1, pp));
    if (blinkT < 0 && now > blinkAt && lid < 0.2) {
      blinkT = now;
    }
    if (blinkT >= 0) {
      const k = (now - blinkT) / 170;
      lid = Math.max(lid, k < 1 ? k : k < 2 ? 2 - k : 0);
      if (k >= 2) {
        blinkT = -1;
        blinkAt = now + 2200 + Math.random() * 3200;
      }
    }
    let mouth = 0.28 + 0.08 * Math.sin(sec * 1.3);
    if (running) {
      mouth = ph === 'in' ? 0.2 + 0.45 * ease(pp) : ph === 'hold' ? 0.18 : 0.12 * (1 - ease(pp));
    }
    let look = Math.sin(sec * 0.45) * 0.25,
      lookY = 0;
    if (running && ph === 'hold') look = Math.sin(pp * Math.PI * 2) * 0.85;
    if (running && ph === 'in') lookY = -2.2 * b;
    if (now > twAt) {
      if (Math.random() < 0.5) twL = now;
      else twR = now;
      twAt = now + 2600 + Math.random() * 4200;
    }
    const tw = x => {
      const k = (now - x) / 320;
      return k > 0 && k < 1 ? Math.sin(k * Math.PI) * -16 : 0;
    };
    const A = gentle ? 0.35 : 1,
      sway = Math.sin(sec * 0.9) * 2.2 * A + (running ? 0 : Math.sin(sec * 2.1) * 0.6 * A);
    const lag = Math.sin(sec * 1.7) * 4 * A;
    foxPose(fox, {
      b,
      t: sec,
      lid,
      mouth,
      look,
      lookY,
      px: Math.sin(sec * 0.8) * 0.6,
      sway,
      armL: 12 + 92 * b + Math.sin(sec * 1.1) * 2 * A,
      armR: -12 - 92 * b - Math.sin(sec * 1.1 + 0.6) * 2 * A,
      wristL: -8 * b + lag - (running && ph === 'in' ? 6 : 0),
      wristR: 8 * b - lag + (running && ph === 'in' ? 6 : 0),
      tail: Math.sin(sec * 1.6) * 10 * A + 6 * b,
      earL: tw(twL) + Math.sin(sec * 1.2) * 1.5 * A - 4 * b,
      earR: -tw(twR) - Math.sin(sec * 1.2) * 1.5 * A + 4 * b,
      brow: running && ph === 'hold' ? 1.5 : 0,
      nod: Math.sin(sec * 0.9 + 1) * 1.2 * A,
      tilt: sway * 0.6,
      legL: Math.sin(sec * 0.9) * 1.5 * A,
      legR: Math.sin(sec * 0.9) * 1.5 * A,
    });
    {
      /* air into the nose while breathing in, out of the nose while breathing out */
      const ai = fox.querySelector('#fxAirIn'),
        ao = fox.querySelector('#fxAirOut');
      if (ai && ao) {
        const fade = x => Math.min(1, x / 0.12, (1 - x) / 0.12);
        const off = (-(now / 1000) * 32).toFixed(1);
        ai.setAttribute('opacity', running && ph === 'in' ? fade(pp).toFixed(2) : '0');
        ao.setAttribute('opacity', running && ph === 'out' ? fade(pp).toFixed(2) : '0');
        const T = now / 1000,
          sm = x => x * x * (3 - 2 * x),
          q = (a, c, e, t) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * c + t * t * e;
        if (running && ph === 'in')
          ai.querySelectorAll('circle').forEach((c, i) => {
            const sd = i % 2 ? 1 : -1,
              k = (T * 0.62 + i / 16) % 1,
              e = sm(k),
              sx = 150 + sd * (96 + (i % 4) * 18),
              sy = 168 + ((i * 37) % 46),
              ex = 150 + sd * 5,
              ey = 165;
            c.setAttribute('cx', q(sx, 150 + sd * 40, ex, e).toFixed(1));
            c.setAttribute('cy', q(sy, 180, ey, e).toFixed(1));
            c.setAttribute('r', (2 + 7 * (1 - e)).toFixed(2));
            c.setAttribute('opacity', Math.min(1, Math.sin(Math.PI * k) * 1.4).toFixed(2));
          });
        if (running && ph === 'out')
          ao.querySelectorAll('circle').forEach((c, i) => {
            const sd = i % 2 ? 1 : -1,
              k = (T * 0.5 + i / 16) % 1,
              e = sm(k),
              sx = 150 + sd * 4,
              sy = 168,
              ex = 150 + sd * (58 + (i % 4) * 24),
              ey = 172 + ((i * 29) % 58);
            c.setAttribute('cx', q(sx, 150 + sd * 22, ex, e).toFixed(1));
            c.setAttribute('cy', q(sy, 184, ey, e).toFixed(1));
            c.setAttribute('r', (2.5 + 9 * e).toFixed(2));
            c.setAttribute('opacity', (Math.min(1, (1 - e) * 1.6) * Math.min(1, k * 5)).toFixed(2));
          });
      }
    }
    stage.style.setProperty('--b', b.toFixed(3));
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  calmStop = () => {
    cancelAnimationFrame(raf);
    clearTimeout(autoT);
    clearTimeout(goT);
    snd.off();
  };
  $('#cdone').onclick = () => {
    setCalmLockUntil(0);
    overlayClose();
  };
  document.addEventListener('keydown', escKey, true);
  setBtns();
  const goT = setTimeout(() => {
    if (calmOpen && !running) start();
  }, 900);
}

let calmWhy = '';

/* Automatic calm breaks are rare: only for real signs (upset, sleepy, several wrong answers),
   never more than once every 10 minutes and at most 3 times a day. Drifting focus or fast breathing only shows a small note. */
const CALM_GAP = 10 * 60000;

const CALM_DAY = 3;

/* opens the calm break by itself when the helpers (camera, microphone) or play patterns say the child is not calm */
const CALM_SIGNS = ['upset', 'breath', 'tired', 'taps', 'wrong'];

export function autoCalm(why) {
  if (calmOpen || !session || !G || document.hidden || !kidMode()) return false;
  if (!CALM_SIGNS.includes(why)) return false;
  const helper = why === 'upset' || why === 'breath';
  if (Date.now() - calmLast < (helper ? 4 * 60000 : CALM_GAP)) return false;
  const ac = G.autoCalmN || (G.autoCalmN = {}),
    d = todayStr();
  if ((ac[d] || 0) >= (helper ? 6 : CALM_DAY)) return false;
  if (['care', 'profile', 'auth', 'onboard', 'pricing', 'privacy', 'terms', 'welcome'].includes(cur)) return false;
  ac[d] = (ac[d] || 0) + 1;
  calmWhy = why;
  save();
  openCalm(true);
  try {
    if (['upset', 'breath', 'taps', 'tired', 'focus'].includes(why) || helper)
      nfyAdd('upset', `${P.name} seemed ${why === 'tired' ? 'tired' : 'upset'}, so a calm break started.`);
  } catch (e) {}
  return true;
}

export function setCalmStop(value) {
  return (calmStop = value);
}

export function init() {
  /* many fast taps in a row usually means frustration: offer the calm break */
  (() => {
    let taps = [];
    document.addEventListener(
      'pointerdown',
      e => {
        if (!session || !G || calmOpen || !kidMode() || (e.pointerType === 'mouse' && e.button !== 0)) return;
        const n = Date.now();
        taps.push(n);
        taps = taps.filter(t => n - t < 2500);
        if (taps.length >= (TF().big ? 7 : 9)) {
          taps = [];
          if (!['learn', 'talk', 'study', 'dashboard'].includes(cur)) return;
          if (cur === 'learn' && /draw|trace|make|pop|bubble|game|memory/.test(curArg || '')) return;
          autoCalm('taps');
        }
      },
      true,
    );
  })();
  studyUI();
  setInterval(() => {
    if (document.hidden || calmOpen || !session || !G || !['learn', 'play', 'together', 'talk', 'explore', 'world'].includes(cur)) return;
    const d = todayStr();
    G.mins[d] = (G.mins[d] || 0) + 1;
    if (G.mins[d] === STREAK_SEC && streakCheck()) {
      save();
      try {
        toast(tr('5 minutes today! Your streak is now') + ' ' + G.streak + '.');
      } catch (e) {}
    }
    if (G.mins[d] % 10 === 0) save();
    updateClock();
  }, 1000);
}
