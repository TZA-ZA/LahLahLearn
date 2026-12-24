import { ICON } from '../art/icons.js';
import { CH } from './pieces.js';
import { startChallenge } from './start.js';
import { $, clamp, esc } from '../core/helpers.js';
import { GENTLE_GAME, MODE, stopName } from '../core/play-styles.js';
import { S, save, stopOpen } from '../core/save.js';
import { PL, stopWalking, toggleRide } from '../player/player.js';
import { runMemory } from '../quiz/memory.js';
import { QZ } from '../quiz/questions.js';
import { runQuiz } from '../quiz/quiz.js';
import { finishStop } from '../rewards/finish-stop.js';
import { auInit, speak, speakHL } from '../sound/audio.js';
import { hideOv, modalOpen, showOv } from '../ui/messages.js';
import { jcard } from '../ui/stop-card.js';
import { LEARN_TYPES, N_STOPS, STOPS } from '../world/stops-plan.js';
import { ZONES } from '../world/zones.js';

/* a short, predictable preview before each game (Calm and Read Along) */
const HOWTO = {
  coins: 'Walk into the coins to collect them.',
  balloons: 'Jump into the balloons to pop them.',
  catch: 'Stand under the falling stars to catch them.',
  hop: 'Jump from step to step up to the star.',
  lantern: 'Walk and find every lantern!',
  eggs: 'Walk and find every egg!',
  race: 'Walk to each flag, one by one.',
  rings: 'Swim through each ring, one by one.',
  pearls: 'Tap Dive and swim down to the pearls.',
  moles: 'Tap the moles!',
  sort: 'Pick up a shell and take it to the basket with the same colour.',
  music: 'Listen to the tune, then step on the stones in the same order.',
  sled: 'Steer left and right to collect the coins.',
  party: 'Catch the rainbow stars.',
  kites: 'Run and steer your kite through the rings in the sky.',
  plant: 'Walk over every square to plant the rice.',
  dig: 'Dig in the sand. The sound gets faster when you are close.',
  stars: 'Walk to the stars in number order to draw a picture.',
  rocket: 'Count down, then steer the rocket through the stars.',
  memory: 'Turn over two cards to find a pair.',
};

const DEMO = {
  lantern: {
    bg: 'linear-gradient(#1d2a5a,#3b3f7a)',
    gr: '#2f5a3e',
    who: '🐰',
    e: '🏮',
    m: 'walk',
    dim: 'grayscale(1) brightness(.7)',
    lit: 'drop-shadow(0 0 12px #ffcf4d) drop-shadow(0 0 22px #ffb020)',
    fx: '✨',
  },
  eggs: { bg: 'linear-gradient(#9fe3ff,#d8f6ff)', gr: '#7cc468', who: '🐰', e: '🥚', m: 'walk', cover: '🌿', fx: '⭐' },
  coins: { bg: 'linear-gradient(#9fe3ff,#e6f8ff)', gr: '#8fd47a', who: '🐰', e: '🪙', m: 'walk', fx: '✨' },
  balloons: { bg: 'linear-gradient(#9fe3ff,#e6f8ff)', gr: '#8fd47a', who: '🐰', e: '🎈', m: 'jump', y: 86, fx: '💥' },
  hop: { bg: 'linear-gradient(#bfe9ff,#f0fbff)', gr: '#8fd47a', who: '🐰', e: '🍄', m: 'hop', fx: '⭐', keep: 1 },
  moles: { bg: 'linear-gradient(#bfe9ff,#f0fbff)', gr: '#8fd47a', who: '👆', e: '🐹', m: 'tap', fx: '💫' },
  catch: { bg: 'linear-gradient(#1d2a5a,#4a5aa0)', gr: '#2f5a3e', who: '🐰', e: '⭐', m: 'catch', fx: '✨' },
};

function demoHTML(t) {
  const D = DEMO[t];
  if (!D) return '';
  const id = 'd' + t,
    X = [30, 55, 80],
    T = [22, 46, 70],
    H = [0, 30, 60],
    K = [];
  let wk = [],
    items = '';

  if (D.m === 'hop') {
    wk = ['0%{left:8%;bottom:24px}'];
    X.forEach((x, k) => {
      const b = 34 + H[k] + 28;
      wk.push(
        `${T[k] - 9}%{left:${x - 14}%;bottom:${k ? 34 + H[k - 1] + 28 : 24}px}`,
        `${T[k] - 4}%{left:${x - 6}%;bottom:${b + 40}px}`,
        `${T[k]}%{left:${x}%;bottom:${b}px}`,
      );
    });
    wk.push('90%{left:80%;bottom:122px}', '100%{left:80%;bottom:122px}');
  } else if (D.m === 'tap') {
    wk = ['0%{left:90%;bottom:120px;transform:translate(-50%,0)}'];
    X.forEach((x, k) => {
      wk.push(
        `${T[k] - 6}%{left:${x}%;bottom:96px;transform:translate(-50%,0)}`,
        `${T[k]}%{left:${x}%;bottom:70px;transform:translate(-50%,0) scale(.85)}`,
        `${T[k] + 4}%{left:${x}%;bottom:96px;transform:translate(-50%,0)}`,
      );
    });
    wk.push('100%{left:90%;bottom:120px;transform:translate(-50%,0)}');
  } else {
    wk = ['0%{left:8%}'];
    X.forEach((x, k) => {
      wk.push(`${T[k]}%{left:${x}%;bottom:${D.m === 'jump' ? '24px' : '24px'}}`);
      if (D.m === 'jump') wk.push(`${T[k] - 5}%{bottom:24px}`, `${T[k] + 1}%{bottom:84px}`, `${T[k] + 7}%{bottom:24px}`);
    });
    wk.push('90%{left:92%}', '100%{left:92%}');
  }
  K.push(`@keyframes ${id}w{${wk.join('')}}`);
  X.forEach((x, k) => {
    const y = D.m === 'hop' ? 34 + H[k] : D.m === 'jump' ? D.y || 86 : D.m === 'tap' ? 24 : 34,
      t = T[k],
      cov = D.cover
        ? `<span class="it" style="left:${x + 3}%;--y:30px;font-size:44px;animation:${id}c${k} 5s infinite">${D.cover}</span>`
        : '';
    if (D.m === 'tap')
      K.push(
        `@keyframes ${id}i${k}{0%,${t - 12}%{transform:translate(-50%,40px);opacity:0}${t - 8}%,${t}%{transform:translate(-50%,0);opacity:1}${t + 3}%{transform:translate(-50%,0) scale(1.2,.6)}${t + 8}%,100%{transform:translate(-50%,40px);opacity:0}}`,
      );
    else if (D.m === 'catch')
      K.push(
        `@keyframes ${id}i${k}{0%,${t - 20}%{bottom:180px;opacity:1}${t}%{bottom:60px;opacity:1}${t + 1}%,100%{bottom:60px;opacity:0}}`,
      );
    else
      K.push(
        `@keyframes ${id}i${k}{0%,${t - 1}%{filter:${D.dim || 'none'};transform:translate(-50%,0)}${t + 2}%{filter:${D.lit || 'none'};transform:translate(-50%,-8px) scale(1.35)}${t + 6}%,100%{filter:${D.lit || 'none'};transform:translate(-50%,0) scale(${D.lit || D.keep ? 1.1 : 0});${D.lit || D.keep ? '' : 'opacity:0;'}}}`,
      );
    K.push(
      `@keyframes ${id}f${k}{0%,${t}%{opacity:0;transform:translate(-50%,0)}${t + 2}%{opacity:1}${t + 12}%,100%{opacity:0;transform:translate(-50%,-50px)}}`,
      `@keyframes ${id}n${k}{0%,${t}%{background:#d6dcdc}${t + 1}%,96%{background:#ffd23f}100%{background:#d6dcdc}}`,
    );
    if (D.cover)
      K.push(
        `@keyframes ${id}c${k}{0%,${t - 6}%{transform:translate(-50%,0)}${t - 2}%,96%{transform:translate(-20%,6px) rotate(25deg);opacity:.5}100%{transform:translate(-50%,0)}}`,
      );
    const plat =
      D.m === 'hop'
        ? `<i style="position:absolute;left:${x}%;bottom:${y - 6}px;width:58px;height:10px;margin-left:-29px;border-radius:6px;background:#b57a44;border:2px solid var(--ink)"></i>`
        : D.m === 'tap'
          ? `<i style="position:absolute;left:${x}%;bottom:18px;width:54px;height:18px;margin-left:-27px;border-radius:50%;background:#4a3220"></i>`
          : '';
    items += `${plat}<span class="it" style="left:${x}%;--y:${y}px;animation:${id}i${k} 5s infinite">${D.m === 'hop' && k === 2 ? '⭐' : D.e}</span>${cov}<span class="fx" style="left:${x}%;bottom:${y + 30}px;animation:${id}f${k} 5s infinite">${D.fx}</span>`;
  });
  const wkStyle = D.m === 'catch' ? `left:20%;animation:${id}cw 5s ease-in-out infinite` : `animation:${id}w 5s ease-in-out infinite`;
  if (D.m === 'catch')
    K.push(
      `@keyframes ${id}cw{0%{left:12%}${T[0] - 6}%,${T[0]}%{left:30%}${T[1] - 6}%,${T[1]}%{left:55%}${T[2] - 6}%,${T[2]}%{left:80%}100%{left:12%}}`,
    );
  return `<div class="demo" aria-hidden="true" style="--dbg:${D.bg};--dgr:${D.gr}"><style>${K.join('')}</style><div class="gr"></div>${items}<span class="wk" style="${wkStyle}">${D.who}</span>
  <div class="cnt">${X.map((_, k) => `<i style="animation:${id}n${k} 5s infinite"></i>`).join('')}</div></div>`;
}

function gameIntro(st, go) {
  const nx = STOPS[Math.min(N_STOPS - 1, st.idx + 1)],
    learn = LEARN_TYPES.includes(st.t) && st.t !== 'memory',
    gv = MODE().calmGames && GENTLE_GAME[st.t];
  const how = learn
    ? `${MODE().rounds} questions. Tap the answer you think is right.`
    : gv
      ? GENTLE_GAME[st.t][1]
      : (st.t === 'lantern' || st.t === 'eggs') && MODE().short
        ? 'Find the lights close by.'
        : HOWTO[st.t] || '';
  showOv(`<div class="card intro" role="dialog" aria-modal="true"><div class="plan"><span class="pnow"><i>${st.i}</i><small>Now</small></span><b>${ICON('arrow', 30)}</b><span><i>${ICON('star', 46)}</i><small>Star</small></span><b>${ICON('arrow', 30)}</b><span><i>${st.idx + 1 < N_STOPS ? nx.i : '🏆'}</i><small>Next</small></span></div>
  <h2 class="w1up">${esc(stopName(st))}${gv ? `<span class="gl">${ICON('leaf', 16)} Gentle</span>` : ''}</h2>${learn ? '' : demoHTML(st.t)}<p class="rl2 w1up" id="rl">${esc(how)}</p><div class="rowc"><button class="btn go" data-focus id="inGo" aria-label="Start">${ICON('play', 28)}<span class="lb">Start</span></button><button class="btn" id="inNo" aria-label="Not now">${ICON('x', 22)}<span class="lb">Not now</span></button></div></div>`);
  const t = stopName(st) + '. ' + how + ' No hurry.';
  if (MODE().read) speakHL(t, $('#rl'));
  else speak(t);
  $('#inGo').onclick = () => {
    (S.seenHow = S.seenHow || {})[st.t] = 1;
    save();
    hideOv();
    go();
  };
  $('#inNo').onclick = () => {
    hideOv();
    speak('');
    jcard(true);
  };
}

/* ================= starting a stop ================= */
export function playStop(i) {
  if (CH || modalOpen() || !stopOpen(i)) return;
  const st = STOPS[i];
  stopWalking();
  auInit();
  if (PL.vk) toggleRide();
  if (
    (MODE().nowNext || MODE().read || (DEMO[st.t] && (st.t === 'lantern' || st.t === 'eggs' || !(S.seenHow || {})[st.t]))) &&
    !playStop.ok
  ) {
    gameIntro(st, () => {
      playStop.ok = 1;
      playStop(i);
      playStop.ok = 0;
    });
    return;
  }
  const host =
    window.LahLahJourney && typeof window.LahLahJourney.playStop === 'function' && LEARN_TYPES.includes(st.t)
      ? window.LahLahJourney.playStop
      : null;
  const done = stars => {
    if (stars > 0) finishStop(i, stars);
    else jcard(true);
  };
  if (host) {
    Promise.resolve()
      .then(() => host({ index: i, number: i + 1, type: st.t, name: st.n, zone: ZONES[st.zone].id, round: S.round }))
      .then(s => done(clamp(+s || 0, 0, 3)))
      .catch(() => done(0));
    return;
  }
  if (st.t === 'memory') return runMemory(st, done);
  if (QZ[st.t]) return runQuiz(st, done);
  startChallenge(st);
}
