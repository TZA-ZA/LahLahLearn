import { T_ } from '../core/language.js';
import { MODE } from '../core/play-styles.js';
import { ICON } from '../art/icons.js';
import { $, esc } from '../core/helpers.js';
import { S, emit, nextStop, playChapter, save } from '../core/save.js';
import { FM_CH, FM_SUB, INTRO_DONE, filmHTML, set_INTRO_DONE } from './film.js';
import { fmConfetti, fmDrive } from './film-drive.js';
import { FA, FA_FX, faInit, faSched } from './film-sound.js';
import { walkToStop } from '../player/player.js';
import { calendar } from '../rewards/calendar.js';
import { auInit, speak } from '../sound/audio.js';
import { drawStopSign } from '../scene/stops.js';
import { enqueue, hideOv, qBusy, runQueue, say, setAfterQueue, showOv } from '../ui/messages.js';
import { goToStop } from '../ui/stop-card.js';
import { STOPS } from '../world/stops-plan.js';
import { CASTLE, ZONES } from '../world/zones.js';
import { pickMode } from '../ui/settings.js';

export function introPage() {
  emit('intro', { on: true });
  const el = document.createElement('div');
  el.id = 'intro';
  el.className = 'introp';
  el.innerHTML = filmHTML();
  document.body.appendChild(el);
  const fm = el.querySelector('#fm'),
    sc = [...el.querySelectorAll('.fm-sc')],
    seg = [...el.querySelectorAll('.fm-seg')],
    TOT = FM_CH.reduce((a, c) => a + c[2], 0),
    starts = FM_CH.map((c, i) => FM_CH.slice(0, i).reduce((a, x) => a + x[2], 0));
  let subP = -1,
    t = 0,
    last = performance.now(),
    playing = true,
    cur = -1,
    muted = !!(S.settings && S.settings.muted),
    raf = 0,
    ended = false;
  const sub = el.querySelector('#fmSub'),
    tm = el.querySelector('#fmTm'),
    pp = el.querySelector('#fmPP');
  const setCh = i => {
    if (i === cur) return;
    cur = i;
    sc.forEach((e, k) => {
      e.classList.remove('on');
      if (k === i) {
        void e.offsetWidth;
        e.classList.add('on');
      }
    });
    seg.forEach((g, k) => g.classList.toggle('done', k < i));
    subP = -1;
    fm.dataset.ch = i;
    subShow(i, 0);
    /* a small chapter card slides in, like the title of a TV episode */
    {
      const cd = el.querySelector('#fmCard');
      if (cd) {
        cd.querySelector('i').textContent = FM_CH[i][0];
        cd.querySelector('b').textContent = T_(FM_CH[i][1]);
        cd.classList.remove('in');
        void cd.offsetWidth;
        cd.classList.add('in');
      }
    }
    if (i === FM_CH.length - 1) setTimeout(() => fmConfetti(el), FM_CH[i][2] - 2600);
    FA.ch = i;
    FA.fired = {};
    if (FA.lp) FA.lp.frequency.setTargetAtTime(i === 6 ? 900 : 5200, FA.ctx.currentTime, 0.3);
  };
  const subShow = (i, k) => {
    const raw = typeof FM_SUB[i] === 'function' ? FM_SUB[i]() : FM_SUB[i],
      tx = Array.isArray(raw) ? raw[k] : raw;
    if (k === subP) return;
    subP = k;
    sub.textContent = tx;
    sub.classList.remove('in');
    void sub.offsetWidth;
    sub.classList.add('in');
    if (!muted) {
      try {
        speechSynthesis.cancel();
        speak(tx);
      } catch (e) {}
    }
  };
  const fin = () => {
    ended = true;
    playing = false;
    fm.classList.add('paused', 'ended');
    el.querySelector('#fmEnd').hidden = false;
    pp.textContent = '▶';
    setTimeout(() => el.querySelector('#fmGo').focus({ preventScroll: true }), 50);
  };
  const tick = now => {
    if (!el.isConnected) return;
    if (playing) {
      t += now - last;
      if (t >= TOT) {
        t = TOT;
        fin();
      }
    }
    last = now;
    let i = 0;
    while (i < FM_CH.length - 1 && t >= starts[i + 1]) i++;
    setCh(i);
    if (i === 3) fmDrive(el, t - starts[3]);
    {
      const raw = FM_SUB[i];
      if (Array.isArray(raw)) {
        const k = Math.min(raw.length - 1, Math.floor(((t - starts[i]) / FM_CH[i][2]) * raw.length));
        if (k !== subP) subShow(i, k);
      }
    }
    if (playing && !muted && FA.on && FA.ctx && FA.ctx.state === 'running') {
      faSched();
      const ct = t - starts[i];
      (FA_FX[i] || []).forEach(([ms, fn], j) => {
        if (ct >= ms && ct < ms + 400 && !FA.fired[j]) {
          FA.fired[j] = 1;
          try {
            fn();
          } catch (e) {}
        }
      });
    }
    seg.forEach((g, k) => (g.querySelector('i').style.width = Math.min(1, Math.max(0, (t - starts[k]) / FM_CH[k][2])) * 100 + '%'));
    const s = Math.floor(t / 1000);
    tm.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} / ${Math.floor(TOT / 60000)}:${String(Math.round(TOT / 1000) % 60).padStart(2, '0')}`;
    raf = requestAnimationFrame(tick);
  };
  const play = v => {
    if (v && FA.ctx) {
      faInit();
      FA.next = Math.max(FA.next, FA.ctx.currentTime + 0.05);
    }
    if (FA.mus) FA.mus.gain.setTargetAtTime(v && !muted ? 0.22 : 0, FA.ctx.currentTime, 0.1);
    if (ended && v) {
      t = 0;
      ended = false;
      cur = -1;
      el.querySelector('#fmEnd').hidden = true;
      fm.classList.remove('ended');
    }
    playing = v;
    fm.classList.toggle('paused', !v);
    pp.textContent = v ? '❚❚' : '▶';
    pp.setAttribute('aria-label', v ? 'Pause' : 'Play');
    if (!v)
      try {
        speechSynthesis.cancel();
      } catch (e) {}
  };
  pp.onclick = () => play(!playing);
  el.querySelector('#fmMute').onclick = e => {
    muted = !muted;
    e.currentTarget.textContent = muted ? '🔇' : '🔊';
    faInit();
    if (FA.mus) FA.mus.gain.setTargetAtTime(muted ? 0 : 0.22, FA.ctx.currentTime, 0.1);
    if (muted)
      try {
        speechSynthesis.cancel();
      } catch (x) {}
    const tp = el.querySelector('#fmTap');
    if (tp) tp.hidden = true;
  };
  seg.forEach(
    (g, k) =>
      (g.onclick = () => {
        faInit();
        t = starts[k];
        cur = -1;
        if (ended) {
          ended = false;
          el.querySelector('#fmEnd').hidden = true;
          fm.classList.remove('ended');
        }
        play(true);
      }),
  );
  fm.querySelector('.fm-screen').addEventListener('click', e => {
    if (e.target.closest('button')) return;
    if (!ended) play(!playing);
  });
  set_INTRO_DONE(
    new Promise(res => {
      const done = () => {
        cancelAnimationFrame(raf);
        FA.on = false;
        try {
          if (FA.out) {
            FA.out.gain.setTargetAtTime(0, FA.ctx.currentTime, 0.15);
            setTimeout(() => {
              try {
                FA.ctx.close();
              } catch (e) {}
              FA.ctx = null;
            }, 800);
          }
        } catch (e) {}
        try {
          speechSynthesis.cancel();
        } catch (e) {}
        try {
          auInit();
        } catch (e) {}
        el.classList.add('out');
        setTimeout(() => el.remove(), 450);
        emit('intro', { on: false });
        res();
      };
      el.querySelector('#fmSkip').onclick = done;
      el.querySelector('#fmGo').onclick = done;
      el.addEventListener('keydown', e => {
        if (e.key === 'Escape') done();
        else if (e.key === ' ' && !e.target.closest('button')) {
          e.preventDefault();
          if (!ended) play(!playing);
        }
      });
    }),
  );
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) fm.classList.add('rm');
  /* sound starts straight away when the browser allows it; otherwise the first tap turns it on */
  FA.on = true;
  FA.step = 0;
  FA.fired = {};
  faInit();
  if (FA.ctx) FA.next = FA.ctx.currentTime + 0.1;
  const tap = document.createElement('button');
  tap.id = 'fmTap';
  tap.className = 'fm-tap';
  tap.innerHTML = '🔊 <span>Tap for sound</span>';
  el.querySelector('.fm-screen').appendChild(tap);
  const chk = () => {
    tap.hidden = !FA.ctx || FA.ctx.state === 'running' || muted;
  };
  chk();
  setTimeout(chk, 400);
  const wake = () => {
    faInit();
    if (FA.ctx) {
      FA.next = Math.max(FA.next, FA.ctx.currentTime + 0.05);
      FA.ctx
        .resume()
        .then(chk)
        .catch(() => {});
    }
  };
  tap.onclick = e => {
    e.stopPropagation();
    wake();
  };
  el.addEventListener('pointerdown', wake, { capture: true });
  raf = requestAnimationFrame(tick);
  setTimeout(() => {
    try {
      el.querySelector('#fmSkip').focus({ preventScroll: true });
    } catch (e) {}
  }, 80);
}

/* children who had already reached the castle hear about the second chapter once */
function newIslands(done) {
  delete S.newIsles;
  save();
  showOv(
    `<div class="card reward" role="dialog" aria-modal="true" aria-label="Four new islands"><i class="tape"></i><h2>Four new islands!</h2><div class="nisl">${ZONES.slice(
      CASTLE + 1,
    )
      .map(Z => `<span style="--g:${Z.ground};--e:${Z.edge}"><i>${Z.icon}</i><b>${esc(Z.name)}</b></span>`)
      .join(
        '',
      )}</div><p>A bridge now leads from the castle to the islands beyond the rainbow.</p><div class="rowc"><button class="btn go pulse" data-focus id="niGo">${ICON('play', 26)}<span class="lb">Go there</span></button><button class="btn" id="niNo">Later</button></div></div>`,
  );
  speak('Four new islands! A bridge now leads from the castle to the islands beyond the rainbow.');
  $('#niGo').onclick = () => {
    hideOv();
    playChapter(1);
    for (let i = 0; i < STOPS.length; i++) drawStopSign(i);
    setAfterQueue(() => goToStop(nextStop()));
    done();
  };
  $('#niNo').onclick = () => {
    hideOv();
    done();
  };
}

export function welcome() {
  const go = () => {
    if (!S.welcomed) {
      S.welcomed = 1;
      save();
      if (!S.settings.picked) enqueue(d => pickMode(d));
      calendar();
      setAfterQueue(() => walkToStop(nextStop()));
      if (!qBusy) runQueue();
    } else {
      if (!S.settings.picked) enqueue(d => pickMode(d));
      if (S.newIsles) enqueue(d => newIslands(d));
      calendar();
      if (MODE().pops > 0)
        setTimeout(() => {
          say(S.daily.gift ? 'Welcome back!' : 'Welcome back! A gift is in your garden.', 3600);
        }, 900);
    }
  };
  if (INTRO_DONE) INTRO_DONE.then(go);
  else go();
}
