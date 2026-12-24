import { CH } from '../challenges/pieces.js';
import { $, QS } from '../core/helpers.js';
import { S, nextStop } from '../core/save.js';
import { INPUT, PL } from './player.js';
import { GARDEN } from '../scene/garden.js';
import { sfx } from '../sound/audio.js';
import { W } from '../three/core.js';
import { nearestIdx } from '../three/paths.js';
import { modalOpen, toast } from '../ui/messages.js';
import { STOPS } from '../world/stops-plan.js';
import { NZ, zoneAt } from '../world/zones.js';

/* ---- play one game a day before exploring freely; the speedometer while driving ---- */
export const dayKey = () => {
  const d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
};

export const roamOK = () => S.roamDay === dayKey() || QS.get('demo') === '1';

let roamT = 0;

export function roamNudge() {
  const n = performance.now();
  if (n - roamT < 4500) return;
  roamT = n;
  toast('🎮 Play the next game to open the whole map!', 3800);
  try {
    sfx('tick');
  } catch (e) {}
}

/* a five-speed gearbox: shifts up as the car speeds up, down as it slows, R when reversing, N when stopped */
export const GEARBOX = [0, 2.4, 4.8, 7.4, 10.4];

function gearStep(P) {
  const v = Math.abs(P.vs || 0),
    g0 = P.gear || 1;
  let g = g0;
  if (P.vs < -0.15) P.gearL = 'R';
  else if (v < 0.15) P.gearL = 'N';
  else P.gearL = '';
  if (v >= 0.15 && P.vs > 0) {
    if (g < 5 && v > GEARBOX[g] + 0.15) g++;
    else if (g > 1 && v < GEARBOX[g - 1] * 0.82) g--;
  } else g = 1;
  if (g !== g0) {
    P.gear = g;
    P.shiftT = 0.28;
    if (g > g0) P.shiftKick = 1;
  } else P.gear = g;
}

/* a real-looking dial: 0 to 140 km/h across 240 degrees, fine and bold ticks, a red zone, a rev ring inside, and a needle on a spring */
const SPD_MAX = 140;

const SPD_A0 = -210;

const SPD_SW = 240;

function gaugeBuild() {
  const sv = $('#spdSvg');
  if (!sv || sv.dataset.ok) return;
  sv.dataset.ok = 1;
  const P2 = (a, r) => [100 + Math.cos((a * Math.PI) / 180) * r, 100 + Math.sin((a * Math.PI) / 180) * r];
  /* a real car dial: chrome rim, dark face, fine ticks, a red zone, a needle that comes out from under the centre cap, and the gear in the middle */
  let h =
    '<defs><radialGradient id="spF" cx="50%" cy="38%" r="70%"><stop offset="0" stop-color="#26303d"/><stop offset=".7" stop-color="#121821"/><stop offset="1" stop-color="#07090d"/></radialGradient>' +
    '<linearGradient id="spB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfcfd"/><stop offset=".45" stop-color="#8c96a1"/><stop offset=".55" stop-color="#6b7480"/><stop offset="1" stop-color="#dfe4e9"/></linearGradient>' +
    '<radialGradient id="spC" cx="50%" cy="35%" r="70%"><stop offset="0" stop-color="#3a4554"/><stop offset="1" stop-color="#0c1016"/></radialGradient>' +
    '<linearGradient id="spN" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff7a5c"/><stop offset=".5" stop-color="#ff3b2f"/><stop offset="1" stop-color="#c41f16"/></linearGradient>' +
    '<linearGradient id="spG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
    '<filter id="spGl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
  h +=
    '<circle cx="100" cy="100" r="99" fill="url(#spB)"/><circle cx="100" cy="100" r="93" fill="#05070a"/><circle cx="100" cy="100" r="91" fill="url(#spF)"/>';
  const arc = (a0, a1, r) => {
    const [x0, y0] = P2(a0, r),
      [x1, y1] = P2(a1, r);
    return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  };
  h += `<path d="${arc(SPD_A0 + (SPD_SW * 110) / SPD_MAX, SPD_A0 + SPD_SW, 83)}" stroke="#d93a3f" stroke-width="5" fill="none" opacity=".9"/>`;
  for (let k = 0; k <= SPD_MAX; k += 2.5) {
    const a = SPD_A0 + (SPD_SW * k) / SPD_MAX,
      big = k % 20 === 0,
      mid = k % 10 === 0,
      five = k % 5 === 0,
      [x0, y0] = P2(a, 86),
      [x1, y1] = P2(a, big ? 72 : mid ? 77 : five ? 80 : 82.5);
    h += `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="${k >= 110 ? '#ff8a8d' : '#eef2f6'}" stroke-width="${big ? 2.6 : mid ? 1.8 : five ? 1.1 : 0.7}" stroke-linecap="round" opacity="${five ? 1 : 0.6}"/>`;
    if (big) {
      const [tx, ty] = P2(a, 61);
      h += `<text x="${tx.toFixed(1)}" y="${(ty + 4.2).toFixed(1)}" text-anchor="middle" font-family="'Barlow','Segoe UI',system-ui,sans-serif" font-weight="600" font-size="12.5" fill="${k >= 120 ? '#ff9a9d' : '#eef2f6'}">${k}</text>`;
    }
  }
  h += `<path d="${arc(SPD_A0, SPD_A0 + SPD_SW, 44)}" stroke="#202a36" stroke-width="3" fill="none" stroke-linecap="round"/><path id="spdRevF" d="${arc(SPD_A0, SPD_A0 + SPD_SW, 44)}" stroke="#7bd389" stroke-width="3" fill="none" stroke-linecap="round" pathLength="100" stroke-dasharray="0 100"/>`;
  h += '<g id="spdN" filter="url(#spGl)"><path d="M97.6 62 L99.4 13 L100.6 13 L102.4 62 Z" fill="url(#spN)"/></g>';
  h +=
    '<circle cx="100" cy="100" r="38" fill="#05070a"/><circle cx="100" cy="100" r="36" fill="url(#spC)" stroke="#4a5767" stroke-width="1.2"/>';
  h += '<path d="M22 78 A80 80 0 0 1 178 78 A120 70 0 0 0 22 78 Z" fill="url(#spG)"/>';
  sv.innerHTML = h;
}

/* Keep the speedometer clear of everything else, whatever the play style, text size, screen size or open panel.
   It measures what is on screen, slides the dial down below anything in its way, shrinks it if space runs out,
   moves Teleport underneath it, and steps out of sight while a panel or menu is open over it. */
function hudLayout() {
  const g = $('#gauge');
  if (!g || g.hidden) {
    const t = $('#tele');
    if (t) {
      t.style.removeProperty('top');
      t.style.removeProperty('left');
    }
    return;
  }
  const vw = innerWidth,
    vh = innerHeight,
    land = vh <= 500 && vw > vh,
    base = vw <= 600 || land ? 0.74 : 1,
    W0 = 176 * base,
    x0 = Math.max(12, parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0);
  const vis = e => {
    if (!e || e.hidden || !e.getClientRects().length) return false;
    const cs = getComputedStyle(e);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0.05;
  };
  const pop = ['#setp', '#drawer', '#shop', '#panel'].some(q => vis($(q))) || (typeof modalOpen === 'function' && modalOpen());
  const R = [...document.querySelectorAll('.hud,#setp,#drawer,#toast,#say')]
    .filter(e => e !== g && e.id !== 'tele' && e.id !== 'top' && !g.contains(e) && vis(e))
    .map(e => e.getBoundingClientRect())
    .filter(r => r.width > 0 && r.height > 0 && r.width < vw * 0.9);
  const top = $('#top');
  if (top)
    [...top.children].forEach(c => {
      if (vis(c)) {
        const r = c.getBoundingClientRect();
        if (r.width > 0) R.push(r);
      }
    });
  let sc = base,
    y = 0,
    ok = false;
  for (let tries = 0; tries < 4 && !ok; tries++) {
    const W = 176 * sc;
    y = 70;
    for (let k = 0; k < 10; k++) {
      const hit = R.find(r => r.left < x0 + W + 6 && r.right > x0 - 6 && r.top < y + W + 6 && r.bottom > y - 6);
      if (!hit) {
        ok = true;
        break;
      }
      y = hit.bottom + 8;
      ok = false;
    }
    if (!ok || y + 176 * sc > vh - (land ? 20 : 150)) {
      ok = false;
      sc *= 0.85;
    }
  }
  const pv = g._lay || {};
  if (pv.y !== Math.round(y) || pv.sc !== sc || pv.pop !== pop) {
    g._lay = { y: Math.round(y), sc, pop };
    g.style.setProperty('top', Math.round(y) + 'px', 'important');
    g.style.setProperty('transform', `scale(${sc})`, 'important');
    g.style.transformOrigin = 'top left';
    g.style.visibility = pop || !ok ? 'hidden' : '';
  }
  const t = $('#tele');
  if (t) {
    if (land) {
      t.style.setProperty('top', Math.round(y + 6) + 'px', 'important');
      t.style.setProperty('left', Math.round(x0 + 176 * sc + 12) + 'px', 'important');
    } else {
      t.style.removeProperty('left');
      t.style.setProperty('top', Math.round(y + 176 * sc + 14) + 'px', 'important');
    }
  }
}

export function updHudExtra() {
  const P = PL;
  if (!P) return;
  if ((updHudExtra.lt = (updHudExtra.lt || 0) + 1) % 6 === 0)
    try {
      hudLayout();
    } catch (e) {}
  const rb = $('#roamb');
  if (rb) {
    const show = !roamOK() && !modalOpen() && !CH;
    if (rb.hidden === show) rb.hidden = !show;
  }
  const sp = $('#gauge');
  if (!sp) return;
  const on = P.vk === 'car' && P.veh && !P.veh.userData.pony && !CH;
  if (sp.hidden === on) sp.hidden = !on;
  if (document.body.classList.contains('drv') !== on) document.body.classList.toggle('drv', on);
  if (!on) return;
  gearStep(P);
  const gt = P.gearL || String(P.gear || 1),
    ge = $('#spdGr');
  if (ge && ge.textContent !== gt) {
    ge.textContent = gt;
    ge.classList.toggle('r', gt === 'R');
    ge.classList.toggle('n', gt === 'N');
    ge.classList.remove('sh');
    void ge.offsetWidth;
    ge.classList.add('sh');
  }
  gaugeBuild();
  const v = Math.abs(P.vs),
    kmh = v * 9,
    N = P.ndl || (P.ndl = { a: 0, v: 0 }),
    dtn = 1 / 60;
  /* the needle has a little weight: it lags, then settles with a tiny overshoot */
  N.v += ((kmh - N.a) * 90 - N.v * 14) * dtn;
  N.a += N.v * dtn;
  const ang = SPD_A0 + 90 + (SPD_SW * Math.max(0, Math.min(SPD_MAX + 4, N.a))) / SPD_MAX;
  const nd = $('#spdN');
  if (nd) nd.setAttribute('transform', `rotate(${ang.toFixed(2)} 100 100)`);
  const vt = String(Math.round(Math.max(0, N.a)));
  if ($('#spdV').textContent !== vt) $('#spdV').textContent = vt;
  const gi2 = Math.max(0, (P.gear || 1) - 1),
    lo2 = GEARBOX[gi2],
    hi2 = GEARBOX[gi2 + 1] || 16,
    rpm = v < 0.15 ? 0.08 : Math.max(0.08, Math.min(1, (v - lo2) / (hi2 - lo2)));
  P.rpmS = (P.rpmS || 0) + (rpm - (P.rpmS || 0)) * 0.2;
  const rf = $('#spdRevF');
  if (rf) {
    rf.setAttribute('stroke-dasharray', `${(P.rpmS * 100).toFixed(1)} 100`);
    rf.setAttribute('stroke', P.rpmS > 0.85 ? '#ff6b6b' : P.rpmS > 0.6 ? '#ffd23f' : '#7bd389');
  }
  $('#spdHB').classList.toggle('on', !!INPUT.drift);
}

/* before the first game of the day you can roam every island you have already reached (climb, jump, grab coins and chests)
   and the road up to the next stop; the islands further on open after one game */
export function roamClamp() {
  const P = PL;
  if (!P || roamOK() || P.walk) {
    if (P) {
      P.okX = P.x;
      P.okZ = P.z;
    }
    return;
  }
  const n = nextStop(),
    lim = (W.stopIdx[n] == null ? W.path.length - 1 : W.stopIdx[n]) + 14,
    i = nearestIdx(P.x, P.z),
    q = W.path[i],
    d = Math.hypot(P.x - q[0], P.z - q[1]);
  const zn = STOPS[n] ? STOPS[n].zone : NZ - 1,
    zi = zoneAt(P.x, P.z, -3);
  const ok = (d < 9 && i <= lim) || (zi >= 0 && zi <= zn) || Math.hypot(P.x - GARDEN.c[0], P.z - GARDEN.c[1]) < GARDEN.r + 3;
  if (ok) {
    P.okX = P.x;
    P.okZ = P.z;
    return;
  }
  if (P.okX != null) {
    P.x = P.okX;
    P.z = P.okZ;
    if (P.vs) P.vs *= -0.2;
    if (P.vx != null) {
      P.vx = 0;
      P.vz = 0;
    }
  }
  roamNudge();
}
