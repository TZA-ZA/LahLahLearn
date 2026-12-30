/* The introduction film: it plays every time the Journey opens, while the islands load behind it. */
import { T_ } from '../core/language.js';
import { S, emit } from '../core/save.js';
import { MODE } from '../core/play-styles.js';
import { auInit } from '../sound/audio.js';
import { fmConfetti } from './confetti.js';
import { FM_CH, FM_SUB, filmFile, filmHTML, set_INTRO_DONE, sign } from './film.js';
import { FA, FA_FX, faInit, faPlace, faSched } from './film-sound.js';
import { hush, tell, telling, waitTelling } from './narrator.js';

export function introPage() {
  emit('intro', { on: true });
  const el = document.createElement('div');
  el.id = 'intro';
  el.className = 'introp';
  el.innerHTML = filmHTML();
  document.body.appendChild(el);
  const fm = el.querySelector('#fm'),
    film = el.querySelector('#fmFilm'),
    still = el.querySelector('#fmStill'),
    seg = [...el.querySelectorAll('.fm-seg')],
    TOT = FM_CH.reduce((a, c) => a + c[1], 0),
    starts = FM_CH.map((c, i) => FM_CH.slice(0, i).reduce((a, x) => a + x[1], 0));
  let subP = -1,
    t = 0,
    last = performance.now(),
    playing = true,
    cur = -1,
    muted = !!(S.settings && S.settings.muted),
    raf = 0,
    ended = false,
    waited = 0;
  /* a child who wants little movement, or a screen reader user who asked for less, sees one picture for every chapter */
  let runs = !(MODE().fx < 0.2 || matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (runs) {
    film.addEventListener('error', () => {
      runs = false;
      fm.classList.remove('live');
    });
    film.addEventListener('playing', () => fm.classList.add('live'));
    film.src = filmFile(innerWidth * devicePixelRatio < 1000 ? 'opening-small.mp4' : 'opening.mp4');
  }
  const seek = () => {
    waited = 0;
    if (runs) film.currentTime = t / 1000;
  };
  const sub = el.querySelector('#fmSub'),
    tm = el.querySelector('#fmTm'),
    pp = el.querySelector('#fmPP');
  const setCh = i => {
    if (i === cur) return;
    cur = i;
    still.src = filmFile(`film-${i}.webp`);
    seg.forEach((g, k) => g.classList.toggle('done', k < i));
    subP = -1;
    fm.dataset.ch = i;
    /* a small chapter card slides in, like the title of a TV episode */
    {
      const cd = el.querySelector('#fmCard');
      if (cd) {
        cd.querySelector('b').textContent = T_(FM_CH[i][0]);
        cd.classList.remove('in');
        void cd.offsetWidth;
        cd.classList.add('in');
      }
    }
    if (i === FM_CH.length - 1) setTimeout(() => fmConfetti(el), FM_CH[i][1] - 2200);
    FA.ch = i;
    FA.fired = {};
    if (FA.lp) FA.lp.frequency.setTargetAtTime(i === 6 ? 900 : 5200, FA.ctx.currentTime, 0.3);
    faPlace(playing && !muted ? i : -1);
  };
  const subShow = (i, k) => {
    if (k === subP) return;
    subP = k;
    const [, words, name] = FM_SUB[i]()[k];
    sub.textContent = words;
    sub.classList.remove('in');
    void sub.offsetWidth;
    sub.classList.add('in');
    if (!muted) tell(words, name);
  };
  const fin = () => {
    ended = true;
    playing = false;
    fm.classList.add('paused', 'ended');
    fm.classList.remove('loading');
    film.pause();
    faPlace(-1);
    el.querySelector('#fmEnd').hidden = false;
    pp.innerHTML = sign('play');
    setTimeout(() => el.querySelector('#fmGo').focus({ preventScroll: true }), 50);
  };
  const tick = now => {
    if (!el.isConnected) return;
    if (playing) {
      const dt = now - last;
      /* the video leads. While it is still loading the film waits a little, and then goes on with pictures */
      if (runs && film.paused && !film.ended) film.play().catch(() => (waited += 50));
      if (runs && film.readyState > 2 && !film.paused) {
        t = Math.max(t, film.currentTime * 1000);
        waited = 0;
      } else if (runs && waited < 6000) waited += dt;
      else {
        if (runs && !film.ended) {
          runs = false;
          film.pause();
          fm.classList.remove('live');
        }
        t += dt;
      }
      fm.classList.toggle('loading', runs && !film.ended && waited > 700);
      if (film.ended) t = TOT;
      if (t >= TOT) {
        t = TOT;
        fin();
      }
    }
    last = now;
    let i = 0;
    while (i < FM_CH.length - 1 && t >= starts[i + 1]) i++;
    setCh(i);
    {
      const list = FM_SUB[i](),
        k = list.filter(x => t - starts[i] >= x[0]).length - 1;
      if (k >= 0) subShow(i, k);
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
    seg.forEach((g, k) => (g.querySelector('i').style.width = Math.min(1, Math.max(0, (t - starts[k]) / FM_CH[k][1])) * 100 + '%'));
    const s = Math.floor(t / 1000);
    tm.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} / ${Math.floor(TOT / 60000)}:${String(Math.round(TOT / 1000) % 60).padStart(2, '0')}`;
    raf = requestAnimationFrame(tick);
  };
  const play = v => {
    if (v && FA.ctx) {
      faInit();
      FA.next = Math.max(FA.next, FA.ctx.currentTime + 0.05);
    }
    if (FA.mus) FA.mus.gain.setTargetAtTime(v && !muted ? 0.2 : 0, FA.ctx.currentTime, 0.1);
    faPlace(v && !muted ? cur : -1);
    if (ended && v) {
      t = 0;
      seek();
      ended = false;
      cur = -1;
      el.querySelector('#fmEnd').hidden = true;
      fm.classList.remove('ended');
    }
    playing = v;
    fm.classList.toggle('paused', !v);
    pp.innerHTML = sign(v ? 'pause' : 'play');
    pp.setAttribute('aria-label', v ? 'Pause' : 'Play');
    if (!v) film.pause();
    if (!muted) waitTelling(!v);
  };
  pp.onclick = () => play(!playing);
  el.querySelector('#fmMute').onclick = e => {
    muted = !muted;
    e.currentTarget.innerHTML = sign(muted ? 'quiet' : 'sound');
    e.currentTarget.setAttribute('aria-pressed', String(!muted));
    faInit();
    if (FA.mus) FA.mus.gain.setTargetAtTime(muted ? 0 : 0.2, FA.ctx.currentTime, 0.1);
    faPlace(muted || !playing ? -1 : cur);
    if (muted) hush();
    const tp = el.querySelector('#fmTap');
    if (tp) tp.hidden = true;
  };
  seg.forEach(
    (g, k) =>
      (g.onclick = () => {
        faInit();
        t = starts[k];
        cur = -1;
        seek();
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
              FA.pl = null;
            }, 800);
          }
        } catch (e) {}
        hush();
        film.pause();
        film.removeAttribute('src');
        film.load();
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
  if (!runs) fm.classList.add('rm');
  /* sound starts straight away when the browser allows it; otherwise the first tap turns it on */
  FA.on = true;
  FA.step = 0;
  FA.fired = {};
  faInit();
  if (FA.ctx) FA.next = FA.ctx.currentTime + 0.1;
  const tap = document.createElement('button');
  tap.id = 'fmTap';
  tap.className = 'fm-tap';
  tap.innerHTML = `${sign('sound')} <span>Tap for sound</span>`;
  el.querySelector('.fm-screen').appendChild(tap);
  let woke = false;
  const chk = () => {
    tap.hidden = !FA.ctx || FA.ctx.state === 'running' || muted;
  };
  chk();
  setTimeout(chk, 400);
  const wake = () => {
    faInit();
    /* the first tap also gives Pip his voice back, when the browser had kept him quiet */
    if (!telling() && !muted && playing && !woke) {
      const x = cur >= 0 && FM_SUB[cur]()[Math.max(0, subP)];
      if (x && t - starts[cur] - x[0] < 2500) tell(x[1], x[2]);
    }
    woke = true;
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
