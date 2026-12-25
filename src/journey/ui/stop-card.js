import { ic } from '../../app/core/icons.js';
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
  const key = [n, near, done, walking, !!CH, S.round, S.bridges, MODE().nowNext].join('|');
  if (!force && key === jKey) return;
  jKey = key;
  // during a game the scoreboard takes this place
  el.hidden = !!CH;
  if (CH) return;
  const here = near >= 0 && stopOpen(near),
    st = STOPS[here ? near : n],
    /* the five stops of this island */
    dots = STOPS.filter(s => s.zone === st.zone)
      .map(s => `<i class="${s.idx in S.done ? 'on' : s.idx === n ? 'now' : ''}"></i>`)
      .join('');
  const small = walking
    ? '<span>On the way to</span>'
    : here && near in S.done
      ? ICON('star', 17).repeat(S.done[near])
      : `<span class="jd" role="img" aria-label="Stop ${st.idx + 1} of ${N_STOPS}">${dots}</span>`;
  const btn = walking
    ? `<button class="jb stop" id="jstop" aria-label="Stop">${ic('x', 20)}<span>Stop</span></button>`
    : here
      ? `<button class="jb" id="jplay"><span>Play</span>${ic('arrow', 22)}</button>`
      : `<button class="jb" id="jgo"><span>Go</span>${ic('arrow', 22)}</button>`;
  const then =
    MODE().nowNext && !here && n + 1 < N_STOPS
      ? `<div class="jthen"><span>Then</span> <em>${STOPS[n + 1].i}</em> <span>${esc(stopName(STOPS[n + 1]))}</span></div>`
      : '';
  el.innerHTML = `<div class="jem">${st.i}</div><div class="jtx"><small>${small}</small><b>${esc(stopName(st))}</b></div>${btn}${then}`;
  const on = (id, f) => {
    const b = $(id);
    if (b) b.onclick = f;
  };
  on('#jplay', () => playStop(near));
  on('#jgo', () => {
    auInit();
    goToStop(n);
  });
  on('#jstop', () => {
    stopWalking();
    jcard(true);
  });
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
  W.beam.position.set(ns.pos[0], by + 4.5, ns.pos[1]);
  W.beam.material.opacity = 0.6 + Math.sin(TIME * 1.6) * (MODE().gentle ? 0.03 : 0.1);
  W.arrow.position.set(ns.pos[0], by + 6.4 + Math.abs(Math.sin(TIME * 3)) * 0.8, ns.pos[1]);
  W.arrow.rotation.y += dt * 2;
  jcard(false);
}
