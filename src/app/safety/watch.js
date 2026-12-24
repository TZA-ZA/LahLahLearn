import { phoneShow, sfCountry } from '../care/alert-settings.js';
import { nfyAdd } from '../care/alerts.js';
import { cloudInvoke } from '../cloud/care.js';
import { cloudLive } from '../cloud/client.js';
import { pip } from '../core/buddy.js';
import { $, esc, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { kidMode } from '../core/router.js';
import { cur } from '../core/routes.js';
import { P, UID, session } from '../core/state.js';
import { HS } from './helpers.js';
import { loadPL, swNew, swStep } from './pose.js';
import { sfxStar } from '../sound/effects.js';
import { say } from '../voice/say.js';

/* with two people in view, keep following the same child (nearest to where they were), else the bigger one (nearest the camera) */
function swPick(r, S) {
  const all = (r && r.landmarks) || [];
  swPick.i = -1;
  if (!all.length) return null;
  let best = null,
    bs = -1,
    bi = -1;
  const prev = S && S.sm;
  all.forEach((lm, k) => {
    const v = lm.filter(p => p.visibility == null || p.visibility > 0.5);
    if (!v.length) return;
    const xs = v.map(p => p.x),
      ys = v.map(p => p.y);
    let a = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
    if (prev && prev[23] && prev[24] && lm[23] && lm[24]) {
      const d = Math.hypot((lm[23].x + lm[24].x - prev[23].x - prev[24].x) / 2, (lm[23].y + lm[24].y - prev[23].y - prev[24].y) / 2);
      a = a / (0.05 + d);
    }
    if (a > bs) {
      bs = a;
      best = lm;
      bi = k;
    }
  });
  swPick.i = bi;
  return best;
}

const swWl = r => (r && r.worldLandmarks && swPick.i >= 0 ? r.worldLandmarks[swPick.i] || null : null);

export const SW = { on: false, stream: null, own: false, vid: null, pl: null, timer: 0, S: null, ask: false, err: '' };

const swWanted = () =>
  !!(
    session &&
    P &&
    P.safety &&
    P.safety.on &&
    kidMode() &&
    !document.hidden &&
    !['auth', 'onboard', 'welcome', 'care', 'pricing'].includes(cur)
  );

async function swStart() {
  if (SW.on) return;
  SW.on = true;
  SW.err = '';
  swBadge();
  try {
    if (HS.cam.on && HS.cam.stream) {
      SW.stream = HS.cam.stream;
      SW.own = false;
    } else {
      SW.stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
      SW.own = true;
    }
    SW.vid = document.createElement('video');
    SW.vid.muted = true;
    SW.vid.playsInline = true;
    SW.vid.srcObject = SW.stream;
    await SW.vid.play();
    SW.pl = await loadPL();
    SW.S = swNew(P && P.safety && P.safety.sens);
    const tick = () => {
      if (!SW.on) return;
      try {
        if (SW.vid.readyState >= 2 && !SW.ask) {
          const r = SW.pl.detectForVideo(SW.vid, performance.now());
          const lm = swPick(r, SW.S),
            o = swStep(SW.S, { t: Date.now(), lm, wl: swWl(r) });
          SW.pose = o.pose;
          SW.pts = o.pts || 0;
          if (o.e) swAsk(o.e);
        }
      } catch (e) {}
      SW.timer = setTimeout(tick, 100);
    };
    tick();
  } catch (e) {
    SW.err = e && e.name === 'NotAllowedError' ? 'camera' : 'load';
    swStop();
    swBadge();
  }
}

function swStop() {
  SW.on = false;
  clearTimeout(SW.timer);
  if (SW.own && SW.stream) SW.stream.getTracks().forEach(t => t.stop());
  SW.stream = null;
  SW.vid = null;
  swBadge();
}

export function swSync() {
  if (swWanted()) swStart();
  else if (SW.on) swStop();
  else swBadge();
}

function swBadge() {
  let b = $('#swBadge');
  const show = !!(session && P && P.safety && P.safety.on && kidMode());
  if (!show) {
    if (b) b.remove();
    return;
  }
  if (!b) {
    b = document.createElement('button');
    b.id = 'swBadge';
    b.className = 'sw-badge';
    b.onclick = () =>
      toast(
        SW.err === 'camera'
          ? 'Safety watch needs the camera. Ask a grown-up to allow it.'
          : 'Safety watch is on. The camera checks you are safe. Nothing is recorded.',
      );
    document.body.appendChild(b);
  }
  b.classList.toggle('off', !SW.on);
  b.innerHTML = `${ic('shield', 16)}<span>${SW.on ? 'Safety watch' : 'Safety watch is off'}</span>`;
  b.setAttribute('aria-label', SW.on ? 'Safety watch is on' : 'Safety watch could not start');
}

export function swAsk(kind, test) {
  if (SW.ask) return;
  SW.ask = true;
  const nm = P.name,
    ctx = kind === 'fall' ? 'may have fallen' : 'has been lying very still';
  const o = document.createElement('div');
  o.className = 'sw-ov';
  o.setAttribute('role', 'alertdialog');
  o.setAttribute('aria-modal', 'true');
  o.setAttribute('aria-labelledby', 'swQ');
  o.innerHTML = `<div class="sw-card"><span class="sw-pip" aria-hidden="true">${pip(140)}</span><h2 id="swQ">Are you okay?</h2>
   <div class="sw-ring" aria-hidden="true"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--line)" stroke-width="10"/><circle id="swArc" cx="60" cy="60" r="52" fill="none" stroke="var(--coral)" stroke-width="10" stroke-linecap="round" stroke-dasharray="326.7" transform="rotate(-90 60 60)"/></svg><b id="swN" class="tn">20</b></div>
   <div class="sw-btns"><button class="sw-ok" id="swOk" aria-label="I am okay">${ic('check', 54)}<span>I'm okay</span></button><button class="sw-help" id="swHelp" aria-label="I need help">${ic('shield', 50)}<span>Help</span></button></div></div>`;
  document.body.appendChild(o);
  setTimeout(() => $('#swOk').focus(), 50);
  try {
    say('Are you okay? Tap the green button if you are okay.');
  } catch (e) {}
  let n = 20;
  const beep = () => {
    try {
      sfxStar(3, true);
    } catch (e) {}
  };
  beep();
  const iv = setInterval(() => {
    n--;
    const el = $('#swN');
    if (el) el.textContent = n;
    const a = $('#swArc');
    if (a) a.style.strokeDashoffset = 326.7 * (1 - n / 20);
    if (n % 4 === 0) beep();
    if (n <= 0) {
      done('timeout');
    }
  }, 1000);
  const done = how => {
    clearInterval(iv);
    o.remove();
    SW.ask = false;
    if (test) {
      if (how !== 'ok') swHelp(true);
      return;
    }
    if (how === 'ok') {
      nfyAdd('danger', `Safety watch thought ${nm} ${ctx}. ${nm} tapped "I'm okay".`);
      toast('Great! Keep going.');
      return;
    }
    nfyAdd('danger', `${nm} ${ctx} and ${how === 'timeout' ? 'did not answer' : 'asked for help'}. Please check on ${nm} now.`);
    swMail(how === 'asked' ? 'help' : kind, how !== 'timeout');
    swHelp();
  };
  $('#swOk').onclick = () => done('ok');
  $('#swHelp').onclick = () => done('asked');
}

/* email the family's grown-ups and the emergency contacts (server side, only to addresses the family saved) */
function swMail(kind, answered) {
  try {
    if (typeof cloudLive === 'function' && cloudLive() && UID && P && P.kid)
      cloudInvoke('safety-alert', { family_id: UID, child_id: P.kid, kind, answered }).catch(() => {});
  } catch (e) {}
}

/* Check the camera: shows the body points Safety watch sees, so a grown-up can place the device where the whole body fits.
   The video stays in this browser tab and stops when the window closes. */
export async function swCamCheck() {
  const o = document.createElement('div');
  o.className = 'sw-ov';
  o.setAttribute('role', 'dialog');
  o.setAttribute('aria-modal', 'true');
  o.setAttribute('aria-labelledby', 'swCh');
  o.innerHTML = `<div class="sw-card sw-cc"><h2 id="swCh">Camera check</h2><div class="sw-cv"><video id="swV" muted playsinline></video><canvas id="swC" aria-hidden="true"></canvas></div>
   <ul class="sw-st" aria-live="polite"><li id="swS1">Starting the camera…</li><li id="swS2"></li><li id="swS3"></li><li id="swS4"></li></ul>
   <p class="muted small" style="margin:0">Nothing is recorded. Try lying down slowly to see "Lying down", then stand up.</p><button class="btn pri" id="swCx">Done</button></div>`;
  document.body.appendChild(o);
  let on = true,
    stream = null,
    tm = 0;
  const S = swNew(P && P.safety && P.safety.sens);
  const stop = () => {
    on = false;
    clearTimeout(tm);
    if (stream) stream.getTracks().forEach(t => t.stop());
    o.remove();
  };
  $('#swCx').onclick = stop;
  o.addEventListener('keydown', e => {
    if (e.key === 'Escape') stop();
  });
  $('#swCx').focus();
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480, facingMode: 'user' }, audio: false });
    const v = $('#swV');
    v.srcObject = stream;
    await v.play();
    $('#swS1').textContent = 'Loading body tracking…';
    const pl = await loadPL();
    const c = $('#swC'),
      x = c.getContext('2d');
    const LINES = [
      [11, 12],
      [11, 13],
      [13, 15],
      [12, 14],
      [14, 16],
      [15, 17],
      [15, 19],
      [16, 18],
      [16, 20],
      [11, 23],
      [12, 24],
      [23, 24],
      [23, 25],
      [25, 27],
      [24, 26],
      [26, 28],
      [27, 29],
      [27, 31],
      [29, 31],
      [28, 30],
      [28, 32],
      [30, 32],
      [0, 11],
      [0, 12],
    ];
    const tick = () => {
      if (!on) return;
      try {
        c.width = v.videoWidth;
        c.height = v.videoHeight;
        x.clearRect(0, 0, c.width, c.height);
        const r = pl.detectForVideo(v, performance.now()),
          lm = swPick(r, S),
          st = swStep(S, { t: Date.now(), lm, wl: swWl(r) });
        if (lm) {
          x.lineWidth = 5;
          x.strokeStyle = '#3cd17a';
          x.fillStyle = '#ffd34d';
          LINES.forEach(([a, b]) => {
            if (lm[a] && lm[b] && lm[a].visibility > 0.5 && lm[b].visibility > 0.5) {
              x.beginPath();
              x.moveTo(lm[a].x * c.width, lm[a].y * c.height);
              x.lineTo(lm[b].x * c.width, lm[b].y * c.height);
              x.stroke();
            }
          });
          lm.forEach((p, i) => {
            if ((i === 0 || i > 10) && p.visibility > 0.5) {
              x.beginPath();
              x.arc(p.x * c.width, p.y * c.height, 5, 0, 7);
              x.fill();
            }
          });
        }
        const feet = lm && [27, 28].some(i => lm[i] && lm[i].visibility > 0.5),
          head = lm && lm[0] && lm[0].visibility > 0.5;
        if (feet && head && P && !(P.safety && P.safety.cam)) {
          P.safety = Object.assign({}, P.safety, { cam: 1 });
          save(true);
        }
        $('#swS1').innerHTML = lm ? `${ic('check', 16)} A body is in view` : `${ic('user', 16)} Step into the picture`;
        $('#swS2').innerHTML = !lm
          ? ''
          : feet && head
            ? `${ic('check', 16)} Whole body seen, head to feet`
            : `${ic('arrow', 16)} Move the device back so the ${head ? 'feet' : 'head'} fit${feet || head ? 's' : ''} too`;
        $('#swS4').innerHTML = !lm
          ? ''
          : `${ic('check', 16)} ${st.pts || 0} of 25 body points read` + (pl._m === 'full' ? ' (detailed model)' : '');
        $('#swS3').innerHTML = !lm
          ? ''
          : st.pose === 'down'
            ? `${ic('shield', 16)} Lying down`
            : st.pose === 'bend'
              ? `${ic('user', 16)} Bending or sitting`
              : `${ic('user', 16)} Standing or sitting up`;
      } catch (e) {}
      tm = setTimeout(tick, 120);
    };
    tick();
  } catch (e) {
    $('#swS1').textContent =
      e && e.name === 'NotAllowedError'
        ? 'The camera is blocked. Allow the camera for this site and try again.'
        : 'The camera or body tracking could not start on this device.';
  }
}

function swHelp(test) {
  const cts = (P.safety && P.safety.contacts) || [];
  const o = document.createElement('div');
  o.className = 'sw-ov sw-em';
  o.setAttribute('role', 'alertdialog');
  o.setAttribute('aria-modal', 'true');
  o.setAttribute('aria-labelledby', 'swH');
  o.innerHTML = `<div class="sw-card"><h2 id="swH">Help is on the way</h2><p>Your grown-ups have been told. Tap a picture to call.</p>
   <div class="sw-calls">${cts.map(c => `<a class="sw-call" href="tel:${esc(c.p.replace(/[^\d+]/g, ''))}">${ic('user', 30)}<b>${esc(c.n || 'Call')}</b><small>${esc(phoneShow(c.p))}</small></a>`).join('')}<a class="sw-call sos" href="tel:${sfCountry()[4]}">${ic('shield', 30)}<b>${sfCountry()[4]}</b><small>Emergency</small></a></div>
   <button class="btn lg" id="swClose">${ic('check', 20)} I'm okay now</button></div>`;
  document.body.appendChild(o);
  let k = 0;
  const loud = setInterval(() => {
    try {
      sfxStar(5, true);
    } catch (e) {}
    if (++k > 8) clearInterval(loud);
  }, 1500);
  $('#swClose').onclick = () => {
    clearInterval(loud);
    o.remove();
    if (!test) {
      nfyAdd('danger', `${P.name} says they are okay now.`);
      swMail('okay', true);
    }
  };
}

export function init() {
  setInterval(swSync, 4000);
  document.addEventListener('visibilitychange', swSync);
}
