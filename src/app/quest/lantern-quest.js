import { pip } from '../core/buddy.js';
import { $, $$, clamp, ri, shuffle } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save, today } from '../core/progress.js';
import { cur, teardowns } from '../core/routes.js';
import { G } from '../core/state.js';
import { awardGame, recordAnswer, touchDay } from '../family/stars.js';
import { tr } from '../i18n/translate.js';
import { ABCW } from '../learn/discover.js';
import { fromIsl } from '../pip/config.js';
import { sfxStar } from '../sound/effects.js';
import { say } from '../voice/say.js';
import { backBtn } from '../world/goals.js';

/* ===== Lantern Quest: a short adventure through the Moon Forest ===== */
const LQ_CH = [
  { id: 'fly', skill: 'num', t: 'The Firefly Gate', say: 'How many fireflies can you see?' },
  { id: 'wrd', skill: 'read', t: 'The Word Bridge', say: 'Which letter does this word start with?' },
  { id: 'pat', skill: 'pat', t: 'The Stepping Stones', say: 'What comes next on the path?' },
  { id: 'col', skill: 'know', t: 'The Colour Cave', say: 'Find the colour to light the lantern.' },
  { id: 'brh', skill: 'att', t: 'The Calm Pond', say: 'Breathe with the glowing light. Three slow breaths.' },
];

const LQ_COL = [
  ['red', '#e0463c'],
  ['blue', '#3f86d8'],
  ['yellow', '#f5c842'],
  ['green', '#4fae62'],
  ['purple', '#8a5fd0'],
  ['orange', '#f28c28'],
];

let LQ = null;

export function questStart() {
  LQ = { i: -1, ok: 0, tries: 0, firsts: 0 };
  questDraw();
}

function lqShell(inner, n) {
  return `<div class="wrap lq-w"><div class="lq-top">${fromIsl ? backBtn('explore-island', 'Back to My World') : backBtn('learn', 'Back')}</div><div class="lq" data-n="${n}"><div class="lq-sky" aria-hidden="true"><svg class="lq-moon" viewBox="0 0 80 80"><circle cx="40" cy="40" r="26" fill="#fff4c9"/><circle cx="50" cy="34" r="22" fill="#12183a" opacity=".0"/></svg>${Array.from({ length: 26 }, (_, k) => `<i style="left:${(k * 37) % 100}%;top:${(k * 23) % 58}%;animation-delay:${(k % 7) * 0.45}s"></i>`).join('')}</div>
   <svg class="lq-tr b" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true"><path d="M0 300V170l30-60 30 70 40-90 40 100 40-70 40 80 50-110 40 100 50-80 40 90 50-100 40 90 50-70 40 80 50-110 40 100 40-70 40 80 50-90 40 90 50-60 40 70 50-100 40 90 40-60 40 80V300z" fill="#10203a"/></svg>
   <svg class="lq-tr f" viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true"><path d="M0 300V210l40-80 40 90 50-110 50 120 50-90 50 100 60-130 50 120 50-90 60 110 50-120 50 100 60-90 50 110 50-130 50 120 50-80 60 100 50-120 40 90V300z" fill="#0a1628"/></svg>
   <div class="lq-ff" aria-hidden="true">${Array.from({ length: 9 }, (_, k) => `<i style="left:${8 + k * 10}%;top:${35 + ((k * 17) % 40)}%;animation-delay:${k * 0.6}s"></i>`).join('')}</div>
   <ol class="lq-lan" aria-label="Lanterns found">${LQ_CH.map((c, k) => `<li class="${k < LQ.ok ? 'on' : ''}"><svg viewBox="0 0 40 56" width="30" height="42"><path d="M20 2v8M12 10h16l5 10v20l-5 8H12l-5-8V20z" fill="currentColor" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/><path d="M13 48h14v5H13z" fill="#7a5a2a"/></svg></li>`).join('')}</ol>
   <div class="lq-stage">${inner}</div></div></div>`;
}

function questDraw() {
  if (LQ.i < 0) {
    $('#page').innerHTML = lqShell(
      `<div class="lq-card center"><div class="lq-pip dim">${pip(120)}</div><h2>Lantern Quest</h2><p class="lq-say">Pip lost her light in the Moon Forest. Help her find 5 lanterns.</p><div class="row" style="justify-content:center"><button class="btn sun lg" id="lqgo">Start the quest</button><button class="btn ghost light" data-go="learn">Not now</button></div></div>`,
      0,
    );
    $('#lqgo').onclick = () => {
      LQ.i = 0;
      questDraw();
    };
    return;
  }
  if (LQ.i >= LQ_CH.length) return questEnd2();
  const c = LQ_CH[LQ.i],
    n = LQ.i;
  let tries = 0,
    done = false;
  const head = `<div class="lq-card"><div class="lq-h"><span class="lq-k">Chapter ${n + 1} of 5</span><h3>${c.t}</h3></div><div class="lq-q"><div class="lq-pip">${pip(84)}</div><p class="lq-say">${c.say}</p><button class="lq-spk" id="lqsay" aria-label="Hear it">${ic('vol', 18)}</button></div><div class="lq-body" id="lqb"></div><div class="lq-fb" id="lqfb" aria-live="polite"></div></div>`;
  $('#page').innerHTML = lqShell(head, n);
  $('#lqsay').onclick = () => say(c.say);
  const body = $('#lqb'),
    fb = $('#lqfb');
  const win = () => {
    if (done) return;
    done = true;
    const first = tries === 0;
    LQ.ok++;
    if (first) LQ.firsts++;
    try {
      recordAnswer(c.skill, first);
    } catch (e) {}
    const li = $$('.lq-lan li')[n];
    if (li) li.classList.add('on', 'pulse');
    sfxStar && sfxStar(n + 1);
    fb.innerHTML = `<div class="lq-ok"><b>${tr(['Lovely!', 'You did it!', 'Great thinking!', 'Wonderful!', 'Beautiful breathing!'][n])}</b><span>${tr('A lantern lights up.')}</span><button class="btn pri lg" id="lqnx">${n < 4 ? 'Next' : 'Finish'} ${ic('arrow', 18)}</button></div>`;
    $('#lqnx').onclick = () => {
      LQ.i++;
      questDraw();
    };
    $('#lqnx').focus();
  };
  const pick = (btn, ok, right) => {
    if (done) return;
    if (ok) {
      btn.classList.add('good');
      win();
      return;
    }
    tries++;
    btn.classList.add('soft');
    setTimeout(() => btn.classList.remove('soft'), 700);
    fb.innerHTML = `<p class="lq-try">${tr('Nice try. Look again.')}</p>`;
    if (tries >= 2 && right) right.classList.add('hint');
  };
  const opts = (arr, mk, okFn) => {
    body.innerHTML = `<div class="lq-opts">${arr.map((o, k) => mk(o, k)).join('')}</div>`;
    const bs = $$('.lq-o', body);
    const right = bs.find((b, k) => okFn(arr[k]));
    bs.forEach((b, k) => (b.onclick = () => pick(b, okFn(arr[k]), right)));
  };
  if (c.id === 'fly') {
    const N = ri(2, 6),
      set = [N];
    [N - 1, N + 1, N + 2, N - 2].forEach(v => {
      if (set.length < 3 && v >= 1 && !set.includes(v)) set.push(v);
    });
    body.innerHTML = `<div class="lq-flies" aria-label="${N} fireflies">${Array.from({ length: N }, (_, k) => `<i style="left:${10 + ((k * 83) % 78)}%;top:${12 + ((k * 47) % 64)}%;animation-delay:${k * 0.4}s"></i>`).join('')}</div><div class="lq-opts" id="lqo"></div>`;
    const o = $('#lqo');
    o.innerHTML = shuffle(set)
      .map(v => `<button class="lq-o num" data-v="${v}">${v}</button>`)
      .join('');
    const bs = $$('.lq-o', o),
      right = bs.find(b => +b.dataset.v === N);
    bs.forEach(b => (b.onclick = () => pick(b, +b.dataset.v === N, right)));
  } else if (c.id === 'wrd') {
    const w = ABCW[ri(0, 25)],
      L = w[0][0].toUpperCase();
    let ls = [L];
    while (ls.length < 3) {
      const x = String.fromCharCode(65 + ri(0, 25));
      if (!ls.includes(x)) ls.push(x);
    }
    body.innerHTML = `<div class="lq-word"><span class="e" aria-hidden="true">${w[1]}</span><b>${w[0]}</b></div><div class="lq-opts" id="lqo"></div>`;
    const o = $('#lqo');
    o.innerHTML = shuffle(ls)
      .map(v => `<button class="lq-o num" data-v="${v}">${v}</button>`)
      .join('');
    const bs = $$('.lq-o', o),
      right = bs.find(b => b.dataset.v === L);
    bs.forEach(b => (b.onclick = () => pick(b, b.dataset.v === L, right)));
    $('#lqsay').onclick = () => say('Which letter does ' + w[0] + ' start with?');
  } else if (c.id === 'pat') {
    const cs = shuffle(LQ_COL).slice(0, 3),
      S = [
        [0, 1, 0, 1, 0, 1],
        [0, 0, 1, 0, 0, 1],
        [0, 1, 2, 0, 1, 2],
        [0, 1, 1, 0, 1, 1],
      ][ri(0, 3)];
    const shown = S.slice(0, -1).map(k => cs[k]),
      answer = cs[S[S.length - 1]];
    body.innerHTML = `<div class="lq-path">${shown.map(x => `<i style="background:${x[1]}" aria-label="${x[0]}"></i>`).join('')}<i class="q">?</i></div><div class="lq-opts" id="lqo"></div>`;
    const o = $('#lqo');
    o.innerHTML = shuffle(cs)
      .map(x => `<button class="lq-o col" data-v="${x[0]}" style="--cc:${x[1]}" aria-label="${x[0]}"></button>`)
      .join('');
    const bs = $$('.lq-o', o),
      right = bs.find(b => b.dataset.v === answer[0]);
    bs.forEach(b => (b.onclick = () => pick(b, b.dataset.v === answer[0], right)));
  } else if (c.id === 'col') {
    const cs = shuffle(LQ_COL).slice(0, 4),
      t = cs[ri(0, 3)];
    body.innerHTML = `<p class="lq-big">${tr('Tap')} <b style="color:${t[1]}">${tr(t[0])}</b></p><div class="lq-opts" id="lqo"></div>`;
    const o = $('#lqo');
    o.innerHTML = cs.map(x => `<button class="lq-o col" data-v="${x[0]}" style="--cc:${x[1]}" aria-label="${x[0]}"></button>`).join('');
    const bs = $$('.lq-o', o),
      right = bs.find(b => b.dataset.v === t[0]);
    bs.forEach(b => (b.onclick = () => pick(b, b.dataset.v === t[0], right)));
    $('#lqsay').onclick = () => say('Tap ' + t[0] + '.');
  } else {
    let br = 0,
      tm = 0;
    body.innerHTML = `<div class="lq-pond"><div class="lq-orb bout" id="lqorb"><span id="lqor"></span></div><p class="lq-big" id="lqbt">${tr('Get ready')}</p><p class="lq-cnt" id="lqbc">0 / 3</p></div>`;
    const orb = $('#lqorb'),
      bt = $('#lqbt'),
      bc = $('#lqbc'),
      or = $('#lqor');
    const cyc = inh => {
      if (done || cur !== 'learn') return;
      bt.textContent = tr(inh ? 'Breathe in' : 'Breathe out');
      orb.className = 'lq-orb ' + (inh ? 'bin' : 'bout');
      let s = inh ? 4 : 5;
      or.textContent = s;
      const iv = setInterval(() => {
        s--;
        if (s > 0) or.textContent = s;
        else clearInterval(iv);
      }, 1000);
      tm = setTimeout(
        () => {
          clearInterval(iv);
          if (!inh) {
            br++;
            bc.textContent = br + ' / 3';
            if (br >= 3) {
              bt.textContent = tr('Well done');
              or.textContent = '';
              win();
              return;
            }
          }
          cyc(!inh);
        },
        inh ? 4000 : 5000,
      );
    };
    tm = setTimeout(() => cyc(true), 700);
    teardowns.push(() => clearTimeout(tm));
  }
}

function questEnd2() {
  const r = LQ.firsts;
  awardGame(20 + r * 2);
  G.mastery.att = clamp(G.mastery.att + 1, 5, 99);
  today().games++;
  touchDay();
  save();
  $('#page').innerHTML = lqShell(
    `<div class="lq-card center"><div class="lq-pip lit">${pip(150)}</div><h2>${tr('Pip found her light!')}</h2><p class="lq-say">${tr('All 5 lanterns are glowing. Thank you for helping!')}</p><p class="lq-stars"><b>+${20 + r * 2}</b> ${tr('stars')}</p><div class="row" style="justify-content:center"><button class="btn sun lg" id="lqagain">${tr('Play again')}</button><button class="btn light" data-go="explore-island">${tr('Back to My World')}</button><button class="btn ghost light" data-go="learn">${tr('More lessons')}</button></div></div>`,
    5,
  );
  $$('.lq-lan li').forEach(l => l.classList.add('on'));
  $('#lqagain').onclick = () => {
    LQ = { i: 0, ok: 0, tries: 0, firsts: 0 };
    questDraw();
  };
  sfxStar && sfxStar(5, true);
}
