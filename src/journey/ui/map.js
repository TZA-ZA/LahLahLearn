import { ICON } from '../art/icons.js';
import { $, TAU, esc } from '../core/helpers.js';
import { S, chapter2, nextStop, playChapter, stopOpen, zoneOpen } from '../core/save.js';
import { PL, teleport } from '../player/player.js';
import { MP, OP, crownArea, hasPiece, mpSlots, opGone, piecesN } from '../quests/treasure.js';
import { GARDEN } from '../scene/garden.js';
import { MAGIC } from '../scene/magic.js';
import { sfx } from '../sound/audio.js';
import { EMOJI_FONT, W, rr } from '../three/core.js';
import { closeDrawer, closePops } from './drawer.js';
import { flash, modalOpen, toast } from './messages.js';
import { goToStop } from './stop-card.js';
import { refreshCoins } from '../scene/collectibles.js';
import { drawStopSign } from '../scene/stops.js';
import { STOPS } from '../world/stops-plan.js';
import { CASTLE, CASTLE_POS, ROCKET_POS, TRANS, WEXT, WSC, ZONES } from '../world/zones.js';

/* pick a chapter: the eight islands up to the castle, or the four beyond the rainbow */
const chapters = () =>
  `<div class="mchap" role="group" aria-label="Chapters">${[
    ['1', 'To the castle', '🏰'],
    ['2', 'Beyond the rainbow', '🚀'],
  ]
    .map(([n, name, e], k) => {
      const on = (S.chap ? 1 : STOPS[nextStop()].zone > CASTLE ? 1 : 0) === k,
        shut = k === 1 && !chapter2();
      return `<button class="${on ? 'on' : ''}${shut ? ' shut' : ''}" data-ch="${k}" aria-pressed="${on}"><i>${shut ? '🔒' : e}</i><span><b>Chapter ${n}</b><small>${name}</small></span></button>`;
    })
    .join('')}</div>`;

export function openMap() {
  closePops();
  if (modalOpen()) return;
  closeDrawer();
  const o = $('#mapov');
  o.hidden = false;
  const nx = MAGIC[S.magic + 1];
  o.innerHTML = `<div class="card map" role="dialog" aria-modal="true" aria-label="World map"><button class="x" aria-label="Close">${ICON('x', 22)}</button><h2>${ICON('map', 40)} The Islands</h2>${chapters()}<div class="mscroll"><canvas id="mapc"></canvas></div><div class="mhint" aria-hidden="true"><i>⬆️</i><i>⬇️</i><span class="w2only">Scroll</span> · 👆 <span class="w2only">Tap a stop</span></div>
  <div class="mstat"><span>${ICON('star', 24)} ${S.starTotal}</span><span title="Babies home">${ICON('heart', 24)} ${S.babies.length}/${W.babies.length}</span><span title="Chests">${ICON('chest', 24)} ${S.chests.length}/${W.chests.length}</span><span title="Pearls">${ICON('pearl', 24)} ${S.pearls.length}/${W.pearls.length}</span></div>
  <div class="mmp"><b>🗺️ Map pieces ${piecesN()}/4</b>${mpSlots()}<small class="w2only">${piecesN() >= 4 ? 'Search inside the red circle!' : piecesN() ? 'More pieces make the circle smaller' : 'Look for 📜 on the islands'}</small></div>
  <div class="mmag"><b>${ICON('sparkle', 22)} World Magic ${S.magic}/${MAGIC.length - 1}</b><div class="mbar">${MAGIC.slice(1)
    .map((_, k) => `<i class="${k < S.magic ? 'on' : ''}"></i>`)
    .join('')}</div><small class="w2only">${nx ? 'Next: ' + esc(nx[2]) + ' ' + nx[1] : 'The world is full of magic!'}</small></div></div>`;
  $('#mapov .x').onclick = closeMap;
  o.querySelectorAll('[data-ch]').forEach(
    b =>
      (b.onclick = () => {
        const k = +b.dataset.ch;
        if (k === 1 && !chapter2()) {
          toast('Reach the Rainbow Castle first!');
          return;
        }
        playChapter(k);
        const n = nextStop();
        for (let i = 0; i < STOPS.length; i++) drawStopSign(i);
        refreshCoins();
        closeMap();
        goToStop(n);
      }),
  );
  o.onclick = e => {
    if (e.target === o) closeMap();
  };
  const cv = $('#mapc'),
    box = $('#mapov .mscroll');
  requestAnimationFrame(() => {
    const minX = WEXT.x0 - 12,
      maxX = WEXT.x1 + 12,
      minZ = WEXT.z0 - 12,
      maxZ = WEXT.z1 + 16,
      bw = box.clientWidth,
      bh = box.clientHeight,
      k = Math.max((bw / (maxX - minX)) * 1.3, bh / (maxZ - minZ)),
      w = Math.round((maxX - minX) * k),
      h = Math.round((maxZ - minZ) * k),
      d = Math.min(devicePixelRatio || 1, 2),
      ox = 0,
      oz = 0,
      X = v => ox + (v - minX) * k,
      Z = v => oz + (v - minZ) * k;
    cv.style.width = w + 'px';
    cv.style.height = h + 'px';
    cv.width = Math.min(w * d, 8000);
    cv.height = Math.min(h * d, 8000);
    const x = cv.getContext('2d');
    x.setTransform(cv.width / w, 0, 0, cv.height / h, 0, 0);
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#5cc3ea');
    g.addColorStop(1, '#3a9fd6');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    ZONES.forEach((z, i) => {
      const op = zoneOpen(i);
      x.fillStyle = '#8fe0ee';
      x.beginPath();
      x.arc(X(z.c[0]), Z(z.c[1]), (z.r + 9) * k, 0, TAU);
      x.fill();
      x.fillStyle = z.sand;
      x.beginPath();
      x.arc(X(z.c[0]), Z(z.c[1]), (z.r + 3) * k, 0, TAU);
      x.fill();
      x.fillStyle = op ? z.ground : '#cfd8dc';
      x.beginPath();
      x.arc(X(z.c[0]), Z(z.c[1]), z.r * k, 0, TAU);
      x.fill();
      x.font = `${Math.round(z.r * k * 0.9)}px ${EMOJI_FONT}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.globalAlpha = op ? 0.55 : 0.25;
      x.fillText(z.icon, X(z.c[0]), Z(z.c[1]));
      x.globalAlpha = 1;
      const fs = Math.max(15, Math.round(k * 3.2));
      x.font = `700 ${fs}px Fredoka,OpenMojiColor,system-ui,sans-serif`;
      const tw = x.measureText(z.name).width,
        ly = Z(z.c[1]) + (z.r + 5) * k + fs * 0.9;
      x.fillStyle = 'rgba(255,255,255,.92)';
      rr(x, X(z.c[0]) - tw / 2 - 10, ly - fs * 0.75, tw + 20, fs * 1.5, fs * 0.75);
      x.fill();
      x.fillStyle = '#1d3a2a';
      x.fillText(z.name, X(z.c[0]), ly);
    });
    TRANS.forEach(b => {
      x.strokeStyle = b.k < S.bridges ? (b.type === 'swim' ? '#ff7a7a' : '#b57a44') : 'rgba(255,255,255,.7)';
      x.setLineDash(b.k < S.bridges && b.type === 'bridge' ? [] : [4, 5]);
      x.lineWidth = 3.2 * k;
      x.beginPath();
      x.moveTo(X(b.A[0]), Z(b.A[1]));
      x.lineTo(X(b.B[0]), Z(b.B[1]));
      x.stroke();
    });
    x.setLineDash([]);
    x.strokeStyle = '#fff';
    x.lineWidth = Math.max(1.5, 2 * k);
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.beginPath();
    W.path.forEach((p, i) => {
      if (i % 3) return;
      i ? x.lineTo(X(p[0]), Z(p[1])) : x.moveTo(X(p[0]), Z(p[1]));
    });
    x.stroke();
    const n = nextStop();
    STOPS.forEach((st, i) => {
      const cx = X(st.pos[0]),
        cz = Z(st.pos[1]),
        r = Math.max(11, 2.2 * k);
      x.fillStyle = i in S.done ? '#ffc21a' : i === n ? ZONES[st.zone].stone : '#e2e7e4';
      x.strokeStyle = '#fff';
      x.lineWidth = 2;
      x.beginPath();
      x.arc(cx, cz, r, 0, TAU);
      x.fill();
      x.stroke();
      if (r > 8) {
        x.fillStyle = i in S.done || i === n ? '#fff' : '#8a948e';
        x.font = `700 ${Math.round(r)}px Fredoka,OpenMojiColor,system-ui,sans-serif`;
        x.fillText(String(i + 1), cx, cz + 1);
      }
    });
    x.font = Math.max(26, Math.round(k * 6)) + 'px ' + EMOJI_FONT;
    x.fillText('🏰', X(CASTLE_POS[0]), Z(CASTLE_POS[1]));
    x.fillText('🚀', X(ROCKET_POS[0]), Z(ROCKET_POS[1]));
    x.fillText('🏡', X(GARDEN.c[0]), Z(GARDEN.c[1]));
    x.fillText('🗼', X(62 * WSC), Z(-100 * WSC));
    MP.list.forEach(m => {
      if (!hasPiece(m.k) && zoneOpen(m.zi)) {
        x.fillText('📜', X(m.x), Z(m.z));
      }
    });
    if (OP.m && !opGone()) {
      if (S.treasure && S.treasure.won) x.fillText('👑', X(OP.x), Z(OP.z));
      else {
        const A = crownArea();
        if (A) {
          const cx = X(A.x),
            cz = Z(A.z),
            r = A.r * k;
          x.fillStyle = 'rgba(214,40,40,.14)';
          x.strokeStyle = '#d62828';
          x.lineWidth = 3;
          x.setLineDash([10, 8]);
          x.beginPath();
          x.arc(cx, cz, r, 0, TAU);
          x.fill();
          x.stroke();
          x.setLineDash([]);
          const fs = Math.max(18, Math.min(r * 0.6, 48));
          x.font = `900 ${fs}px Fredoka,system-ui,sans-serif`;
          x.fillStyle = '#d62828';
          x.fillText('?', cx, cz);
        }
      }
    }
    box.scrollLeft = X(PL.x) - bw / 2;
    box.scrollTop = Z(PL.z) - bh / 2;
    {
      let dn = null,
        mv = 0;
      box.onpointerdown = e => {
        if (e.pointerType !== 'mouse') return;
        dn = [e.clientX, e.clientY, box.scrollLeft, box.scrollTop];
        mv = 0;
        box.classList.add('drag');
      };
      box.onpointermove = e => {
        if (!dn) return;
        const dx = e.clientX - dn[0],
          dy = e.clientY - dn[1];
        mv = Math.max(mv, Math.hypot(dx, dy));
        box.scrollLeft = dn[2] - dx;
        box.scrollTop = dn[3] - dy;
      };
      const up = () => {
        dn = null;
        box.classList.remove('drag');
      };
      box.onpointerup = up;
      box.onpointerleave = up;
      box.addEventListener(
        'click',
        e => {
          if (mv > 6) {
            e.stopPropagation();
            e.preventDefault();
            mv = 0;
          }
        },
        true,
      );
    }
    x.save();
    x.translate(X(PL.x), Z(PL.z));
    x.scale(1.6, 1.6);
    x.rotate(Math.PI - PL.face);
    x.fillStyle = '#e0594a';
    x.strokeStyle = '#fff';
    x.lineWidth = 2.5;
    x.beginPath();
    x.moveTo(0, -11);
    x.lineTo(8, 9);
    x.lineTo(0, 4);
    x.lineTo(-8, 9);
    x.closePath();
    x.fill();
    x.stroke();
    x.restore();
    cv.onclick = e => {
      const r = cv.getBoundingClientRect(),
        mx = (e.clientX - r.left - ox) / k + minX,
        mz = (e.clientY - r.top - oz) / k + minZ;
      let best = -1,
        bd = 7;
      STOPS.forEach((st, i) => {
        const dd = Math.hypot(st.pos[0] - mx, st.pos[1] - mz);
        if (dd < bd) {
          bd = dd;
          best = i;
        }
      });
      if (best >= 0) {
        if (!stopOpen(best)) {
          toast('Finish stop ' + (nextStop() + 1) + ' first!');
          return;
        }
        closeMap();
        goToStop(best);
        return;
      }
      if (Math.hypot(GARDEN.c[0] - mx, GARDEN.c[1] - mz) < 8) {
        closeMap();
        flash();
        sfx('whoosh');
        teleport(GARDEN.c[0] + Math.cos(GARDEN.open) * (GARDEN.r + 2), GARDEN.c[1] + Math.sin(GARDEN.open) * (GARDEN.r + 2));
        return;
      }
      const zi = ZONES.findIndex(z => Math.hypot(z.c[0] - mx, z.c[1] - mz) < z.r + 4);
      if (zi >= 0) {
        closeMap();
        flash();
        sfx('whoosh');
        const s = STOPS.find(s => s.zone === zi);
        teleport(s.pos[0] + 2.6, s.pos[1] + 2.6);
        if (!zoneOpen(zi)) setTimeout(() => toast('Just looking around! Coins and treasure come later.'), 400);
      }
    };
  });
}

export function closeMap() {
  const o = $('#mapov');
  o.hidden = true;
  o.innerHTML = '';
}
