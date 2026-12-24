import { calmOpen } from '../billing/trial.js';
import { $, $$, esc, lsGet, lsSet, shuffle, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { teardowns } from '../core/routes.js';
import { P } from '../core/state.js';
import { ACTS } from './acts.js';
import { RIG_SKIN, rigPlay, rigSVG } from './movement.js';
import { award, starTxt, touchDay } from '../family/stars.js';
import { growG, growShell } from '../grow/grow.js';
import { confettiAt } from '../learn/star-rush.js';
import { HS } from '../safety/helpers.js';
import { sfxCtx, sfxStar } from '../sound/effects.js';
import { stopSay } from '../voice/playback.js';
import { say } from '../voice/say.js';

/* generic player: pages with pictures and words, read aloud, pauses when the child looks away */
/* sing-along music: a soft synth tune per line, independent of the voice setting */
export const TUNES = {
  hello: [
    [
      [0, 1],
      [4, 1],
      [7, 1],
      [4, 1],
      [0, 2],
    ],
    [
      [7, 1],
      [7, 1],
      [9, 1],
      [7, 1],
      [4, 2],
    ],
    [
      [0, 1],
      [4, 1],
      [7, 1],
      [4, 1],
      [0, 2],
    ],
    [
      [7, 1],
      [9, 1],
      [7, 1],
      [4, 1],
      [0, 2],
    ],
  ],
  breath: [
    [
      [0, 2],
      [4, 2],
      [7, 3],
    ],
    [
      [9, 2],
      [7, 2],
      [4, 3],
    ],
    [
      [7, 2],
      [4, 2],
      [0, 3],
    ],
    [
      [4, 2],
      [2, 2],
      [0, 4],
    ],
  ],
  hands: [
    [
      [0, 1],
      [2, 1],
      [4, 1],
      [7, 1],
      [4, 2],
    ],
    [
      [7, 1],
      [7, 1],
      [9, 1],
      [7, 1],
      [4, 2],
    ],
    [
      [4, 1],
      [7, 1],
      [9, 1],
      [7, 1],
      [4, 2],
    ],
    [
      [2, 1],
      [4, 1],
      [2, 1],
      [0, 3],
    ],
  ],
  star: [
    [
      [0, 1],
      [0, 1],
      [7, 1],
      [7, 1],
      [9, 1],
      [9, 1],
      [7, 2],
    ],
    [
      [5, 1],
      [5, 1],
      [4, 1],
      [4, 1],
      [2, 1],
      [2, 1],
      [0, 2],
    ],
    [
      [7, 1],
      [7, 1],
      [5, 1],
      [5, 1],
      [4, 1],
      [4, 1],
      [2, 2],
    ],
    [
      [7, 1],
      [7, 1],
      [5, 1],
      [5, 1],
      [4, 1],
      [4, 1],
      [2, 2],
    ],
  ],
  boat: [
    [
      [0, 2],
      [0, 2],
      [0, 1.5],
      [2, 0.5],
      [4, 2],
    ],
    [
      [4, 1.5],
      [2, 0.5],
      [4, 1.5],
      [5, 0.5],
      [7, 3],
    ],
    [
      [12, 0.7],
      [12, 0.7],
      [12, 0.7],
      [7, 0.7],
      [7, 0.7],
      [7, 0.7],
      [4, 0.7],
      [4, 0.7],
      [4, 0.7],
      [0, 0.7],
      [0, 0.7],
      [0, 0.7],
    ],
    [
      [7, 1.5],
      [5, 0.5],
      [4, 1.5],
      [2, 0.5],
      [0, 3],
    ],
  ],
  spider: [
    [
      [0, 0.5],
      [2, 0.5],
      [4, 0.5],
      [5, 0.5],
      [7, 1],
      [9, 0.5],
      [7, 0.5],
      [5, 1],
      [4, 0.5],
      [5, 0.5],
      [7, 0.5],
      [9, 0.5],
      [11, 0.5],
      [12, 1.5],
    ],
    [
      [12, 0.5],
      [11, 0.5],
      [9, 0.5],
      [7, 1],
      [5, 0.5],
      [4, 0.5],
      [2, 0.5],
      [0, 2],
    ],
    [
      [0, 0.5],
      [2, 0.5],
      [4, 0.5],
      [5, 0.5],
      [7, 1],
      [9, 0.5],
      [7, 0.5],
      [5, 1],
      [4, 0.5],
      [2, 0.5],
      [0, 2],
    ],
    [
      [0, 0.5],
      [2, 0.5],
      [4, 0.5],
      [5, 0.5],
      [7, 1],
      [9, 0.5],
      [7, 0.5],
      [5, 0.5],
      [4, 0.5],
      [2, 0.5],
      [0, 3],
    ],
  ],
  farm: [
    [
      [0, 1],
      [0, 1],
      [0, 1],
      [7, 1],
      [9, 1],
      [9, 1],
      [7, 2],
      [5, 1],
      [5, 1],
      [4, 1],
      [2, 1],
      [2, 1],
      [0, 2],
    ],
    [
      [0, 1],
      [0, 1],
      [0, 1],
      [7, 1],
      [9, 1],
      [9, 1],
      [7, 2],
      [5, 1],
      [5, 1],
      [4, 1],
      [2, 1],
      [2, 1],
      [0, 2],
    ],
    [
      [7, 1],
      [7, 1],
      [7, 1],
      [2, 2],
      [7, 1],
      [7, 1],
      [7, 1],
      [2, 2],
    ],
    [
      [7, 1],
      [7, 0.5],
      [5, 0.5],
      [5, 1],
      [4, 1],
      [4, 0.5],
      [2, 0.5],
      [2, 1],
      [0, 3],
    ],
  ],
  joy: [
    [
      [0, 0.5],
      [0, 0.5],
      [0, 0.5],
      [0, 0.5],
      [2, 0.5],
      [4, 1],
      [4, 0.5],
      [2, 0.5],
      [0, 1],
      [0, 1],
    ],
    [
      [0, 0.5],
      [0, 0.5],
      [0, 0.5],
      [0, 0.5],
      [2, 0.5],
      [4, 1],
      [4, 0.5],
      [2, 0.5],
      [0, 1],
      [0, 1],
    ],
    [
      [0, 0.5],
      [0, 0.5],
      [0, 0.5],
      [0, 0.5],
      [2, 0.5],
      [4, 0.5],
      [5, 0.5],
      [4, 0.5],
      [2, 0.5],
      [0, 0.5],
      [2, 0.5],
      [0, 1.5],
    ],
    [
      [0, 0.5],
      [0, 0.5],
      [0, 0.5],
      [0, 0.5],
      [2, 0.5],
      [4, 1],
      [4, 0.5],
      [2, 0.5],
      [0, 1],
      [0, 1],
    ],
  ],
  body: [
    [
      [0, 0.5],
      [0, 0.5],
      [5, 0.5],
      [5, 0.5],
      [9, 0.5],
      [9, 0.5],
      [5, 1],
      [9, 0.5],
      [9, 0.5],
      [5, 1],
    ],
    [
      [0, 0.5],
      [0, 0.5],
      [5, 0.5],
      [5, 0.5],
      [9, 0.5],
      [9, 0.5],
      [5, 1],
      [9, 0.5],
      [9, 0.5],
      [5, 1],
    ],
    [
      [9, 0.5],
      [9, 0.5],
      [7, 0.5],
      [7, 0.5],
      [5, 0.5],
      [5, 0.5],
      [4, 0.5],
      [4, 0.5],
      [2, 1],
    ],
    [
      [0, 0.5],
      [0, 0.5],
      [5, 0.5],
      [5, 0.5],
      [9, 0.5],
      [9, 0.5],
      [5, 1],
      [9, 0.5],
      [9, 0.5],
      [5, 1.5],
    ],
  ],
  sheep: [
    [
      [0, 1],
      [0, 1],
      [7, 1],
      [7, 1],
      [9, 1],
      [9, 1],
      [7, 2],
    ],
    [
      [5, 1],
      [5, 1],
      [4, 1],
      [4, 1],
      [2, 1],
      [2, 1],
      [0, 2],
    ],
    [
      [7, 1],
      [7, 1],
      [5, 1],
      [5, 1],
      [4, 1],
      [4, 1],
      [2, 2],
    ],
    [
      [7, 1],
      [7, 1],
      [5, 1],
      [5, 1],
      [4, 1],
      [4, 1],
      [2, 2],
    ],
  ],
  bus: [
    [
      [0, 0.5],
      [0, 0.5],
      [0, 0.5],
      [2, 0.5],
      [4, 1],
      [4, 0.5],
      [2, 0.5],
      [0, 1.5],
    ],
    [
      [4, 0.5],
      [2, 0.5],
      [0, 1],
      [4, 0.5],
      [2, 0.5],
      [0, 1.5],
    ],
    [
      [0, 0.5],
      [0, 0.5],
      [0, 0.5],
      [2, 0.5],
      [4, 1],
      [4, 0.5],
      [2, 0.5],
      [0, 1.5],
    ],
    [
      [5, 0.5],
      [4, 0.5],
      [2, 0.5],
      [0, 2],
    ],
  ],
  abc: [
    [
      [0, 1],
      [0, 1],
      [7, 1],
      [7, 1],
      [9, 1],
      [9, 1],
      [7, 2],
    ],
    [
      [5, 0.5],
      [5, 0.5],
      [4, 0.5],
      [4, 0.5],
      [2, 0.5],
      [2, 0.5],
      [2, 0.5],
      [0, 0.5],
      [0, 1.5],
    ],
    [
      [7, 1],
      [7, 1],
      [5, 1],
      [5, 1],
      [4, 1],
      [4, 1],
      [2, 2],
    ],
    [
      [7, 1],
      [7, 1],
      [5, 1],
      [5, 1],
      [4, 1],
      [4, 1],
      [2, 2],
    ],
    [
      [0, 1],
      [0, 1],
      [7, 1],
      [7, 1],
      [9, 1],
      [9, 1],
      [7, 2],
    ],
    [
      [5, 1],
      [5, 1],
      [4, 1],
      [4, 1],
      [2, 1],
      [2, 1],
      [0, 3],
    ],
  ],
};

let TUNE_ND = [];

let TUNE_ON = true;

function stopTune() {
  TUNE_ND.forEach(o => {
    try {
      o.stop();
    } catch (e) {}
  });
  TUNE_ND = [];
}

function playTune(line, ms) {
  stopTune();
  if (!TUNE_ON || !line) return;
  try {
    const c = sfxCtx();
    if (!c) return;
    const tot = line.reduce((a, n) => a + n[1], 0),
      beat = Math.min(0.55, Math.max(0.25, (ms / 1000 - 0.9) / tot));
    let t = c.currentTime + 0.08;
    const m = c.createGain();
    m.gain.value = 0.5;
    m.connect(c.destination);
    line.forEach(([n, b], k) => {
      const f = 261.63 * Math.pow(2, n / 12),
        d = b * beat;
      [
        ['triangle', f, 0.17],
        ['sine', f * 2, 0.04],
      ].forEach(([ty, fr, v]) => {
        const o = c.createOscillator(),
          g = c.createGain();
        o.type = ty;
        o.frequency.value = fr;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(v, t + 0.04);
        g.gain.exponentialRampToValueAtTime(v * 0.55, t + d * 0.6);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d * 0.96);
        o.connect(g);
        g.connect(m);
        o.start(t);
        o.stop(t + d);
        TUNE_ND.push(o);
      });
      if (k === 0) {
        const o = c.createOscillator(),
          g = c.createGain();
        o.type = 'sine';
        o.frequency.value = 130.81;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.06, t + 0.1);
        g.gain.exponentialRampToValueAtTime(0.0001, t + tot * beat);
        o.connect(g);
        g.connect(m);
        o.start(t);
        o.stop(t + tot * beat + 0.05);
        TUNE_ND.push(o);
      }
      t += d;
    });
  } catch (e) {}
}

export function sceneShow(o) {
  const sc = o.scenes,
    n = sc.length;
  let i = 0,
    playing = true,
    t0 = Date.now(),
    dur = 0,
    tm = 0,
    away = 0,
    manual = false,
    fin = false,
    rigCur = null;
  const tn = () => {
    if (o.tune) playTune(o.tune[i], dur);
  };
  const dFor = s => (o.rig ? 11500 + s[2].length * 45 : (o.sing ? 4200 : 3800) + s[2].length * 55);
  $('#page').innerHTML = growShell(
    o.title,
    o.back,
    `<div class="gr-stage" id="grst"><div class="gr-chars" id="grch" aria-hidden="true"></div><div class="gr-cap" id="grcap" aria-live="polite"></div><div class="gr-cnt" id="grcnt" aria-hidden="true"></div><video class="gr-vid" id="grvid" muted playsinline hidden></video></div><div class="gr-seg">${sc.map(() => '<i></i>').join('')}</div>
   <div class="row" style="justify-content:center;gap:10px"><button class="btn" id="grpv">${ic('arrow', 16).replace('<svg', '<svg style="transform:rotate(180deg)"')} Back</button><button class="btn" id="grp">${ic('pause', 16)} <span id="grpt">Pause</span></button><button class="btn" id="grn">Next ${ic('arrow', 16)}</button>${o.tune ? `<button class="btn" id="grmu" aria-pressed="${TUNE_ON}"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg> <span>Music ${TUNE_ON ? 'on' : 'off'}</span></button>` : ''}</div><p class="dv-away" id="graway" hidden>Paused. Look at the screen to keep going.</p><div id="grbox"></div>`,
    o.hero,
  );
  const draw = () => {
    const s = sc[i];
    dur = dFor(s);
    t0 = Date.now();
    $('#grst').className = 'gr-stage bg-' + s[0] + (s[3] ? ' mv-' + s[3] : '');
    const ch = $('#grch');
    if (o.rig) {
      if (!ch.querySelector('.rig')) {
        ch.classList.add('rigon');
        ch.innerHTML =
          rigSVG({
            shirt: ['#ff8a3d', '#e2574c', '#3f9a62', '#7b5cd6'][((P && P.name) || 'a').length % 4],
            skin: RIG_SKIN[((P && P.name) || 'ab').charCodeAt(0) % 3],
            pants: '#3d6fd6',
          }) + '<span class="rg-badge"></span><span class="rg-live">▶</span><span class="rg-beat" aria-hidden="true">1</span>';
      }
      $('.rg-badge', ch).textContent = s[1];
      if (rigCur) rigCur.stop();
      rigCur = rigPlay($('.rig', ch), s[3] || 'stand');
      if (!playing) rigCur.pause();
    } else {
      ch.textContent = s[1];
      ch.classList.remove('gin');
      void ch.offsetWidth;
      ch.classList.add('gin');
    }
    $('#grcap').textContent = s[2];
    $('#grcap').setAttribute('data-notr', '');
    $('#grcnt').textContent = i + 1 + ' / ' + n;
    $$('.gr-seg i').forEach((e, k) => e.style.setProperty('--w', k < i ? '100%' : '0'));
    say(s[2]);
    tn();
  };
  const end = () => {
    fin = true;
    clearInterval(tm);
    stopSay();
    stopTune();
    if (rigCur) rigCur.pause();
    $('#grp').disabled = true;
    $('#grn').disabled = true;
    if (o.after) o.after($('#grbox'));
  };
  const adv = () => {
    if (i < n - 1) {
      i++;
      draw();
    } else end();
  };
  $('#grn').onclick = () => {
    if (!fin) adv();
  };
  $('#grpv').onclick = () => {
    if (!fin && i > 0) {
      i--;
      draw();
    }
  };
  $('#grp').onclick = () => {
    if (fin) return;
    if (playing) {
      playing = false;
      manual = true;
      stopSay();
      stopTune();
      if (rigCur) rigCur.pause();
      $('#grpt').textContent = 'Play';
    } else {
      playing = true;
      manual = false;
      t0 = Date.now();
      say(sc[i][2]);
      tn();
      if (rigCur) rigCur.play();
      $('#grpt').textContent = 'Pause';
    }
  };
  if (o.tune) {
    $('#grmu').onclick = () => {
      TUNE_ON = !TUNE_ON;
      try {
        lsSet('ll.singm', TUNE_ON ? '1' : '0');
      } catch (e) {}
      $('#grmu').setAttribute('aria-pressed', TUNE_ON);
      $('#grmu span').textContent = 'Music ' + (TUNE_ON ? 'on' : 'off');
      if (TUNE_ON && playing && !fin) tn();
      else stopTune();
    };
  }
  if (o.video) {
    const vd = $('#grvid');
    vd.onloadeddata = () => {
      vd.hidden = false;
      $('#grch').hidden = true;
      $('#grcap').hidden = true;
      vd.controls = true;
      clearInterval(tm);
      stopSay();
      stopTune();
      vd.onended = end;
    };
    vd.src = o.video;
  }
  tm = setInterval(() => {
    if (fin || calmOpen) return;
    const c = HS.cam,
      aw = c.on && (c.state === 'away' || c.state === 'drift');
    if (aw) {
      if (!away) away = Date.now();
      if (playing && Date.now() - away > 3500) {
        playing = false;
        stopSay();
        stopTune();
        if (rigCur) rigCur.pause();
        $('#graway').hidden = false;
        $('#grpt').textContent = 'Play';
      }
    } else {
      away = 0;
      if (!playing && !manual) {
        playing = true;
        if (rigCur) rigCur.play();
        $('#graway').hidden = true;
        $('#grpt').textContent = 'Pause';
        t0 = Date.now();
        say(sc[i][2]);
        tn();
      }
    }
    if (!playing) return;
    const f = (Date.now() - t0) / dur,
      sg = $$('.gr-seg i');
    if (sg[i]) sg[i].style.setProperty('--w', Math.min(100, f * 100) + '%');
    if (f >= 1) adv();
  }, 200);
  teardowns.push(() => {
    clearInterval(tm);
    stopSay();
    stopTune();
  });
  draw();
}

export function actStart() {
  let deck = shuffle(ACTS.slice()),
    i = 0,
    tm = 0,
    left = 0;
  const draw = () => {
    const a = deck[i % deck.length],
      dn = growG().mk.act || 0;
    $('#page').innerHTML = growShell(
      'Act it out',
      'learn',
      `<div class="gr-act"><div class="gr-ae" aria-hidden="true">${a[0]}</div><h3>${esc(a[1])}</h3><p>${esc(a[2])}</p><div class="gr-tm" id="actt" aria-live="polite"></div><div class="row" style="justify-content:center"><button class="btn sun lg" id="actgo">Start (10 seconds)</button><button class="btn lg" id="actnx">Another</button></div></div>`,
      { e: '🎭', sub: 'Pretend and play. Take your time.', c: '--sun', done: Math.min(dn, 12), total: 12 },
    );
    say(a[1] + '. ' + a[2]);
    $('#actnx').onclick = () => {
      clearInterval(tm);
      i++;
      draw();
    };
    $('#actgo').onclick = () => {
      clearInterval(tm);
      left = 10;
      const b = $('#actgo');
      b.disabled = true;
      const tick = () => {
        $('#actt').textContent = left > 0 ? left : '';
        if (left <= 0) {
          clearInterval(tm);
          b.disabled = false;
          b.textContent = 'Again';
          $('#actt').innerHTML = '<span class="gr-tip ok">Great acting! Pip claps.</span>';
          sfxStar(4);
          confettiAt(innerWidth / 2, innerHeight / 2);
          const g = growG();
          g.mk.act = (g.mk.act || 0) + 1;
          if (g.mk.act % 3 === 0) {
            award(3);
            toast(starTxt());
          }
          touchDay();
          save();
          return;
        }
        left--;
      };
      tick();
      tm = setInterval(tick, 1000);
    };
  };
  teardowns.push(() => clearInterval(tm));
  draw();
}

export function init() {
  try {
    TUNE_ON = lsGet('ll.singm') !== '0';
  } catch (e) {}
}
