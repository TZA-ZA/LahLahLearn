import { penCursor } from '../../shared/mouse';
import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { teardowns } from '../core/routes.js';
import { segPill } from '../core/segments.js';
import { G } from '../core/state.js';
import { mkCanvas } from './drawing.js';
import { GLY, checkTrace, glyLen, recognise } from './strokes.js';
import { award, recordAnswer, touchDay } from '../family/stars.js';
import { growShell } from '../grow/grow.js';
import { trAs } from '../i18n/translate.js';
import { ABCW } from '../learn/discover.js';
import { confettiAt } from '../learn/star-rush.js';
import { sfxStar } from '../sound/effects.js';
import { hear } from '../voice/say.js';

/* write letters: trace with a guide, or write on a blank canvas. Pip checks the letter. */
export const WR = { ch: 'A', mode: 'trace' };

export function writeStart(id) {
  if (id && GLY[id]) WR.ch = id;
  const ch = WR.ch,
    up = ch === ch.toUpperCase(),
    idx = ch.toUpperCase().charCodeAt(0) - 65,
    wd = ABCW[idx],
    done = G.write || (G.write = {});
  let strokes = [],
    cur = null,
    anim = 0,
    drawing = false;
  const letters = [...(up ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' : 'abcdefghijklmnopqrstuvwxyz')];
  $('#page').innerHTML = growShell(
    'Write letters',
    'learn',
    `<div class="wr"><div class="row" style="justify-content:center;gap:10px"><div class="seg" id="wrcase" role="group"></div><div class="seg" id="wrmode" role="group"></div></div>
    <div class="wr-chips">${letters.map(l => `<button class="wr-ch ${l === ch ? 'on' : ''} ${done[l] ? 'ok' : ''}" data-l="${l}" aria-label="Letter ${l}">${l}</button>`).join('')}</div>
    <div class="wr-top"><div class="wr-pic" aria-hidden="true">${wd[1]}</div><div><b class="wr-big" data-notr>${ch.toUpperCase()}${ch.toLowerCase()}</b><div class="muted"><span data-notr>${ch.toUpperCase()}</span> for ${wd[0][0].toUpperCase() + wd[0].slice(1)}</div></div><button class="btn sm" id="wrHear">${ic('vol', 16)} Hear it</button></div>
    <div class="wr-box" id="wrbox"></div><p class="gr-tip" id="wrfb" hidden aria-live="polite"></p>
    <div class="row" style="justify-content:center;gap:10px"><button class="btn" id="wrShow">${ic('play', 16)} Show me how</button><button class="btn" id="wrClr" data-notr>${trAs('Clear', 'Clear all')}</button><button class="btn pri lg" id="wrChk">Check ${ic('check', 18)}</button></div></div>`,
    {
      e: '✏️',
      sub: WR.mode === 'trace' ? 'Trace the letter with your finger.' : 'Write the letter yourself. Pip will check.',
      c: '--sun',
      done: Object.keys(done).length,
      total: 52,
    },
  );
  const mk = (el, items, cur2, cb) => {
    el.innerHTML =
      '<i class="pill"></i>' +
      items.map(([k, l]) => `<button data-k="${k}" aria-pressed="${k === cur2}" class="${k === cur2 ? 'on' : ''}">${l}</button>`).join('');
    segPill(el);
    $$('button', el).forEach(b => (b.onclick = () => cb(b.dataset.k)));
  };
  mk(
    $('#wrcase'),
    [
      ['up', 'ABC'],
      ['low', 'abc'],
    ],
    up ? 'up' : 'low',
    k => {
      WR.ch = k === 'up' ? ch.toUpperCase() : ch.toLowerCase();
      writeStart();
    },
  );
  mk(
    $('#wrmode'),
    [
      ['trace', 'Trace'],
      ['write', 'Write'],
    ],
    WR.mode,
    k => {
      WR.mode = k;
      writeStart();
    },
  );
  $$('.wr-ch').forEach(
    b =>
      (b.onclick = () => {
        WR.ch = b.dataset.l;
        writeStart();
      }),
  );
  const S = Math.min(Math.max(innerWidth - 56, 240), 380),
    box = $('#wrbox');
  box.style.width = S + 'px';
  box.style.height = S + 'px';
  const g = mkCanvas(box, { size: S }),
    d = mkCanvas(box, { size: S });
  g.cv.classList.add('wr-g');
  d.cv.classList.add('wr-d');
  const gc = g.c,
    dc = d.c;
  const drawGuide = (prog = 1) => {
    gc.clearRect(0, 0, S, S);
    gc.strokeStyle = 'rgba(0,0,0,.06)';
    gc.lineWidth = 1;
    [0.1, 0.5, 0.9].forEach(v => {
      gc.beginPath();
      gc.moveTo(0, v * S);
      gc.lineTo(S, v * S);
      gc.stroke();
    });
    if (WR.mode !== 'trace' && prog >= 1) return;
    gc.lineWidth = S * 0.075;
    gc.strokeStyle = WR.mode === 'trace' ? 'rgba(120,140,130,.28)' : 'rgba(240,190,60,.55)';
    gc.setLineDash(WR.mode === 'trace' && prog >= 1 ? [S * 0.03, S * 0.03] : []);
    const sts = GLY[ch],
      tot = glyLen(sts);
    let left = tot * prog;
    sts.forEach((s, si) => {
      if (left <= 0) return;
      gc.beginPath();
      gc.moveTo(s[0][0] * S, s[0][1] * S);
      if (s.length === 1) gc.lineTo(s[0][0] * S + 0.1, s[0][1] * S);
      for (let i = 1; i < s.length; i++) {
        const sl = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
        if (left >= sl) {
          gc.lineTo(s[i][0] * S, s[i][1] * S);
          left -= sl;
        } else {
          const f = left / sl;
          gc.lineTo((s[i - 1][0] + (s[i][0] - s[i - 1][0]) * f) * S, (s[i - 1][1] + (s[i][1] - s[i - 1][1]) * f) * S);
          left = 0;
          break;
        }
      }
      gc.stroke();
    });
    gc.setLineDash([]);
    if (WR.mode === 'trace' && prog >= 1)
      GLY[ch].forEach((s, i) => {
        gc.fillStyle = '#3f7a58';
        gc.beginPath();
        gc.arc(s[0][0] * S, s[0][1] * S, S * 0.032, 0, 7);
        gc.fill();
        gc.fillStyle = '#fff';
        gc.font = '700 ' + S * 0.04 + 'px sans-serif';
        gc.textAlign = 'center';
        gc.textBaseline = 'middle';
        gc.fillText(i + 1, s[0][0] * S, s[0][1] * S + 1);
      });
  };
  const redraw = () => {
    dc.clearRect(0, 0, S, S);
    dc.strokeStyle = '#2f6bd0';
    dc.lineWidth = S * 0.045;
    strokes.forEach(s => {
      dc.beginPath();
      dc.moveTo(s[0][0] * S, s[0][1] * S);
      s.forEach(p => dc.lineTo(p[0] * S, p[1] * S));
      if (s.length === 1) dc.lineTo(s[0][0] * S + 0.1, s[0][1] * S);
      dc.stroke();
    });
  };
  const pos = e => {
    const r = d.cv.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  };
  d.cv.style.touchAction = 'none';
  d.cv.addEventListener('pointerenter', () => (d.cv.style.cursor = penCursor(d.cv.getBoundingClientRect().width * 0.045, '#2f6bd0')));
  d.cv.onpointerdown = e => {
    e.preventDefault();
    d.cv.setPointerCapture(e.pointerId);
    drawing = true;
    cur = [pos(e)];
    strokes.push(cur);
    redraw();
    $('#wrfb').hidden = true;
  };
  d.cv.onpointermove = e => {
    if (!drawing) return;
    cur.push(pos(e));
    redraw();
  };
  d.cv.onpointerup = d.cv.onpointercancel = () => {
    drawing = false;
  };
  drawGuide();
  $('#wrClr').onclick = () => {
    strokes = [];
    redraw();
    $('#wrfb').hidden = true;
  };
  $('#wrHear').onclick = () => hear(ch.toUpperCase() + ' for ' + wd[0] + '.');
  $('#wrShow').onclick = () => {
    cancelAnimationFrame(anim);
    const t0 = performance.now();
    const step = t => {
      const p = Math.min(1, (t - t0) / 1800);
      drawGuide(p);
      if (p < 1) anim = requestAnimationFrame(step);
      else {
        drawGuide(1);
      }
    };
    if (WR.mode !== 'trace') {
      /* in write mode the hint shows briefly */ const keep = WR.mode;
      WR.mode = 'trace';
      const s2 = t => {
        const p = Math.min(1, (t - t0) / 1800);
        drawGuide(p);
        if (p < 1) anim = requestAnimationFrame(s2);
        else
          setTimeout(() => {
            WR.mode = keep;
            drawGuide(1);
          }, 1200);
      };
      anim = requestAnimationFrame(s2);
    } else anim = requestAnimationFrame(step);
  };
  teardowns.push(() => cancelAnimationFrame(anim));
  $('#wrChk').onclick = () => {
    const fb = $('#wrfb');
    fb.hidden = false;
    fb.className = 'gr-tip';
    if (!strokes.length || glyLen(strokes) < 0.25) {
      fb.textContent = 'Draw the letter first. Then press Check.';
      return;
    }
    let ok, msg;
    if (WR.mode === 'trace') {
      const r = checkTrace(ch, strokes);
      ok = r.ok;
      msg = ok
        ? 'Great tracing!'
        : r.len > 1.6 || r.many
          ? 'Too many lines. Press Clear and trace once, slowly.'
          : r.len < 0.75
            ? 'Keep going. Trace the whole letter.'
            : r.pre < 0.88 || r.dev > 0.04
              ? 'Stay on the grey path. Go slowly. Try again.'
              : 'Trace every part of the letter. Try again.';
    } else {
      const r = recognise(ch, strokes);
      ok = r.ok;
      msg = ok
        ? 'Yes! That is a good ' + ch + '.'
        : r.best && r.best !== ch
          ? 'That looks like a ' + r.best + '. Try ' + ch + ' again. Press "Show me how".'
          : 'Almost! Make it a bit bigger and neater. Try again.';
    }
    if (ok) {
      fb.classList.add('ok');
      fb.textContent = msg;
      const first = !done[ch];
      done[ch] = 1;
      recordAnswer('read', true);
      if (first) {
        award(2);
        touchDay();
        save();
      }
      sfxStar(4, true);
      confettiAt(innerWidth / 2, innerHeight / 2.2);
      const nx = letters[(letters.indexOf(ch) + 1) % 26];
      fb.innerHTML = esc(msg) + ` <button class="btn pri sm" id="wrNx">Next: ${nx} ${ic('arrow', 15)}</button>`;
      $('#wrNx').onclick = () => {
        WR.ch = nx;
        writeStart();
      };
      $$('.wr-ch').forEach(b => b.classList.toggle('ok', !!done[b.dataset.l]));
    } else {
      fb.textContent = msg;
      recordAnswer('read', false);
    }
  };
  window.__wr = { strokesRef: () => strokes };
}
