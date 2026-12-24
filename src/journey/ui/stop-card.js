import { ICON } from '../art/icons.js';
import { playStop } from '../challenges/how-to.js';
import { CH } from '../challenges/pieces.js';
import { $, REDUCED, esc } from '../core/helpers.js';
import { MODE, stopName } from '../core/play-styles.js';
import { S, nextStop, stopOpen, zoneOpen } from '../core/save.js';
import { roamNudge, roamOK } from '../player/gears.js';
import { PL, puff, stopWalking, teleport, walkToStop } from '../player/player.js';
import { GARDEN } from '../scene/garden.js';
import { auInit, sfx } from '../sound/audio.js';
import { W } from '../three/core.js';
import { TIME } from '../three/loop.js';
import { flash, hideOv, modalOpen, say, showOv, toast } from './messages.js';
import { CH2, N_STOPS, STOPS } from '../world/stops-plan.js';
import { CASTLE, Y_W, ZONES } from '../world/zones.js';

/* ================= journey card ================= */
let jKey = '';

let nearStop = -1;

export function arrived(i) {
  jcard(true);
  if (i != null) {
    const st = STOPS[i];
    say((i in S.done ? 'Play again? ' : 'Stop ' + (i + 1) + '! ') + stopName(st), 3500, 'Stop ' + (i + 1) + '. ' + stopName(st) + '!');
    sfx('right');
  }
}

export function jcard(force) {
  const el = $('#jcard'),
    n = nextStop(),
    near = nearStop,
    done = Object.keys(S.done).length,
    walking = !!(PL && PL.walk);
  const key = [n, near, done, walking, !!CH, S.round, S.bridges].join('|');
  if (!force && key === jKey) return;
  jKey = key;
  /* the bar shows the islands of the chapter that is being played */
  const far = STOPS[n].zone > CASTLE;
  const segs = ZONES.map((Z, k) => {
    if (k > CASTLE !== far) return '';
    const ss = STOPS.filter(s => s.zone === k),
      d = ss.filter(s => s.idx in S.done).length;
    return `<span class="sg${d === ss.length ? ' full' : ''}${STOPS[n].zone === k ? ' cur' : ''}" title="${esc(Z.name)}"><i style="width:${(d / ss.length) * 100}%"></i><em>${Z.icon}</em></span>`;
  }).join('');
  let em,
    title,
    sub,
    btns = '';
  if (CH) {
    const st = CH.st;
    em = st.i;
    title = stopName(st);
    sub = 'Playing now!';
  } else if (near >= 0 && stopOpen(near)) {
    const st = STOPS[near],
      dn = near in S.done;
    em = st.i;
    title = stopName(st);
    sub = dn ? ICON('star', 18).repeat(S.done[near]) : '';
    btns = `<button class="btn go pulse" id="jplay" aria-label="Play">${ICON('play', 30)}<span class="lb">Play!</span></button>`;
  } else {
    const st = STOPS[n];
    em = st.i;
    title = walking ? 'On the way…' : n === CH2 - 1 ? '🏰' : n === N_STOPS - 1 ? '🚀' : n + 1 + ' / ' + N_STOPS;
    sub = esc(stopName(st) + ' · ' + ZONES[st.zone].name);
    btns = walking
      ? `<button class="btn" id="jstop" aria-label="Stop">${ICON('hand', 26)}<span class="lb">Stop</span></button>`
      : `<button class="btn sun pulse" id="jgo" aria-label="Go there">${ICON('feet', 30)}<span class="lb">Go</span></button>`;
  }
  const ns = STOPS[n],
    nn =
      MODE().nowNext && !CH
        ? `<div class="nn"><span class="tg">Now</span><span>${ns.i} ${esc(stopName(ns))}</span><span class="tg nx">Next</span><span>${n + 1 < N_STOPS ? STOPS[n + 1].i : '🏆'}</span></div>`
        : '';
  el.innerHTML = `<div class="jtop"><span class="jn">${ICON('map', 22)}</span><div class="segs">${segs}</div></div><div class="jmain"><div class="jem">${em}</div><div class="jtx"><b class="w1up">${esc(title)}</b><small class="w2only">${sub}</small></div>${btns}</div>${nn}`;
  const pb = $('#jplay');
  if (pb) pb.onclick = () => playStop(near);
  const gb = $('#jgo');
  if (gb)
    gb.onclick = () => {
      auInit();
      goToStop(n);
    };
  const sb = $('#jstop');
  if (sb)
    sb.onclick = () => {
      stopWalking();
      jcard(true);
    };
  requestAnimationFrame(() => document.documentElement.style.setProperty('--jh', el.offsetHeight + 'px'));
}

/* far away? fly there in a puff of magic instead of a long walk */
/* teleport: jump straight to any island you have opened, the garden or the castle */
export function openTeleport() {
  if (!PL || modalOpen() || CH) return;
  if (typeof roamOK === 'function' && !roamOK()) {
    roamNudge();
    return;
  }
  const spots = [
    [
      '🏡',
      'Your garden',
      () => [GARDEN.c[0] + Math.cos(GARDEN.open) * (GARDEN.r + 2), GARDEN.c[1] + Math.sin(GARDEN.open) * (GARDEN.r + 2)],
      true,
    ],
  ];
  ZONES.forEach((z, i) => {
    const st = STOPS.find(s => s.zone === i);
    spots.push([
      z.icon,
      z.name,
      () => {
        const k = W.stopIdx[st.idx],
          b = W.path[Math.max(0, k - 10)];
        return [b[0], b[1]];
      },
      zoneOpen(i),
    ]);
  });
  spots.push([
    '🏰',
    'The castle',
    () => {
      const b = W.path[W.stopIdx[CH2 - 1] - 12];
      return [b[0], b[1]];
    },
    zoneOpen(CASTLE),
  ]);
  showOv(
    `<div class="card tp" role="dialog" aria-modal="true" aria-label="Teleport"><button class="x" aria-label="Close">${ICON('x', 22)}</button><h2>✨ Teleport</h2><p class="tp-s">Where do you want to go?</p><div class="tp-g">${spots.map((p, i) => `<button class="tp-b${p[3] ? '' : ' lk'}" data-i="${i}" ${p[3] ? '' : 'aria-disabled="true"'}><b>${p[3] ? p[0] : '🔒'}</b><span>${esc(p[1])}</span></button>`).join('')}</div></div>`,
  );
  $('#ov .x').onclick = () => hideOv();
  document.querySelectorAll('#ov .tp-b').forEach(
    b =>
      (b.onclick = () => {
        const p = spots[+b.dataset.i];
        if (!p[3]) {
          toast('🔒 Reach this island first!');
          sfx('tick');
          return;
        }
        hideOv();
        flash();
        sfx('whoosh');
        const [x, z] = p[2]();
        teleport(x, z);
        setTimeout(() => {
          puff(PL.x, PL.y + 0.6, PL.z);
          say('Whoosh! ' + p[1] + '!', 1800, true);
        }, 120);
      }),
  );
}

export function goToStop(i) {
  const st = STOPS[i],
    d = Math.hypot(PL.x - st.pos[0], PL.z - st.pos[1]);
  if (d > 85 && zoneOpen(st.zone)) {
    flash();
    sfx('whoosh');
    const k = W.stopIdx[i],
      b = W.path[Math.max(0, k - 14)];
    teleport(b[0], b[1]);
    setTimeout(() => walkToStop(i), 350);
  } else walkToStop(i);
}

export function updStops(dt) {
  const P = PL,
    n = nextStop();
  let near = -1;
  W.stops.forEach((s, i) => {
    if (Math.abs(STOPS[i].pos[0] - P.x) > 60 || Math.abs(STOPS[i].pos[1] - P.z) > 60) return;
    s.sign.position.y = 3.8 + (REDUCED ? 0 : Math.sin(TIME * 1.6 + s.ph) * 0.15);
    if (i === n && !(i in S.done)) {
      const k = 1 + Math.sin(TIME * 4) * 0.04;
      s.ring.scale.set(k, k, 1);
    }
    if (Math.hypot(STOPS[i].pos[0] - P.x, STOPS[i].pos[1] - P.z) < 3.3 && P.y < 1.5) near = i;
  });
  if (CH) near = -1;
  if (near !== nearStop) {
    nearStop = near;
    if (near >= 0 && stopOpen(near) && !PL.walk) sfx('right');
  }
  const ns = STOPS[n],
    by = ns.raft ? Y_W : 0;
  W.beam.visible = !CH;
  W.arrow.visible = !CH;
  W.arrow.scale.setScalar(MODE().minimal ? 1.5 : 1);
  W.beam.position.set(ns.pos[0], by + 8, ns.pos[1]);
  W.beam.material.opacity = (MODE().minimal ? 0.8 : 0.55) + Math.sin(TIME * 2) * (MODE().gentle ? 0.05 : 0.2);
  W.arrow.position.set(ns.pos[0], by + 6.4 + Math.abs(Math.sin(TIME * 3)) * 0.8, ns.pos[1]);
  W.arrow.rotation.y += dt * 2;
  jcard(false);
}
