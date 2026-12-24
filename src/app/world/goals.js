import { qCount } from '../account/onboarding.js';
import { openCalm } from '../calm/session.js';
import { pip, sp } from '../core/buddy.js';
import { $, avg, esc, pick, shuffle } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { minsToday, save, today } from '../core/progress.js';
import { go } from '../core/router.js';
import { R } from '../core/routes.js';
import { G, P, lvlOf } from '../core/state.js';
import { plantCount, recordAnswer, touchDay } from '../family/stars.js';
import { askQ } from '../learn/ask.js';
import { breakTxt, doneTxt, needs, praiseTxt, stepTxt, tryTxt } from '../learn/support.js';
import { fromIsl } from '../pip/config.js';
import { signChip } from '../signs/page.js';
import { flipBook, worldPages } from '../stories/books.js';
import { hear, say } from '../voice/say.js';
import { WEMO, WGRP, WTOP, wico } from './goals-data.js';
import { jnStopDone } from '../world3d/trail.js';

const SDG = [
  [1, 'No poverty', 'Every family has enough money for a home, food and clothes.', 'Share what you can.', 'End poverty in all its forms'],
  [2, 'Zero hunger', 'Everyone has enough good food to eat.', 'Never waste food.', 'End hunger and improve nutrition'],
  [3, 'Good health', 'Everyone can stay well and see a doctor.', 'Wash hands. Sleep well.', 'Good health and well-being'],
  [4, 'Quality education', 'Every child can go to school and learn.', 'Help a friend learn.', 'Quality education for all'],
  [5, 'Gender equality', 'Girls and boys have the same chances.', 'Take turns. Play together.', 'Gender equality'],
  [6, 'Clean water', 'Everyone has clean water and a safe toilet.', 'Turn the tap off.', 'Clean water and sanitation'],
  [7, 'Clean energy', 'Power from the sun and wind, for everyone.', 'Switch off lights.', 'Affordable and clean energy'],
  [8, 'Decent work', 'Grown-ups have fair jobs and safe places to work.', 'Say thank you to workers.', 'Decent work and economic growth'],
  [
    9,
    'Innovation',
    'New ideas, strong roads and bridges, and the internet for all.',
    'Try making something new.',
    'Industry, innovation and infrastructure',
  ],
  [10, 'Reduced inequalities', 'Everyone is treated fairly, whoever they are.', 'Include everyone.', 'Reduced inequalities'],
  [
    11,
    'Sustainable cities',
    'Safe, clean towns where everyone can live well.',
    'Keep your street clean.',
    'Sustainable cities and communities',
  ],
  [12, 'Responsible consumption', 'Use only what we need and waste less.', 'Reuse and recycle.', 'Responsible consumption and production'],
  [13, 'Climate action', 'Protect our planet from getting too warm.', 'Plant a tree.', 'Climate action'],
  [14, 'Life below water', 'Keep seas and rivers clean for fish and sea animals.', 'Never drop litter in water.', 'Life below water'],
  [15, 'Life on land', 'Look after forests, animals and soil.', 'Care for plants and animals.', 'Life on land'],
  [
    16,
    'Peace and justice',
    'Peaceful places where everyone is safe and treated fairly.',
    'Use kind words. Say sorry.',
    'Peace, justice and strong institutions',
  ],
  [17, 'Partnerships', 'Countries, groups and people work together.', 'Do things as a team.', 'Partnerships for the goals'],
];

const SDGC = [
  ['#3f7a58', '#ffffff'],
  ['#f5c86a', '#3b2a00'],
  ['#d4604a', '#ffffff'],
  ['#23857a', '#ffffff'],
  ['#7a8f4a', '#ffffff'],
  ['#2f7d4f', '#ffffff'],
];

const SDGL = { 3: 'body', 4: 'kind', 6: 'water', 10: 'kind', 12: 'waste', 13: 'climate', 14: 'nature', 15: 'nature', 16: 'peace' };

const sdgCol = n => SDGC[(n - 1) % SDGC.length];

const sdgTile = g => {
  const c = sdgCol(g[0]);
  return `<button class="sdgt rv" data-go="world-sdg-${g[0]}" style="--bg:${c[0]};--fg:${c[1]}" aria-label="Goal ${g[0]}: ${esc(g[1])}"><b aria-hidden="true">${g[0]}</b><span>${esc(g[1])}</span></button>`;
};

export const backBtn = (to, t) =>
  `<button class="btn sm ghost" data-go="${to}"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 15)}</span> ${t}</button>`;

const wSpeak = t => {
  if (P.prefs.voice) setTimeout(() => say(t), 350);
};

function pageWorld(arg) {
  arg = arg || '';
  if (arg === 'sdg') return sdgGrid();
  if (arg === 'sdg-quiz') return wStart('sdg');
  if (/^sdg-\d+$/.test(arg)) {
    const n = +arg.slice(4);
    if (n >= 1 && n <= 17) return sdgOne(n);
    return sdgGrid();
  }
  const t = WTOP.find(x => x.id === arg);
  if (t) return wSlides(t, 0);
  const wd = G.wd || {},
    done = Object.keys(wd).length,
    tot = WTOP.length + 1;
  const tc = x =>
    `<button class="card glow tcard rv" data-go="world-${x.id}"><div class="row" style="flex-wrap:nowrap;justify-content:space-between"><span class="glyph wglyph" aria-hidden="true">${WEMO[x.id] || ic(x.ic, 26)}</span>${wd[x.id] !== undefined ? '<span class="lvlpill">Done</span>' : ''}</div><h3>${x.n}</h3><p class="muted small">${x.d}</p></button>`;
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:24px"><div class="row">${fromIsl ? backBtn('explore-island', 'Back to My World') : backBtn('learn', 'Back')}</div><div class="stack" style="gap:8px"><div class="row"><span class="chip sun">General knowledge</span><span class="chip tn">${done} of ${tot} explored</span></div><h2>${sp('Our world')}</h2><p class="muted rv">Read a little. Then a quick quiz.</p></div>
   <button class="card glow rv row between" data-go="world-sdg" style="flex-wrap:nowrap;gap:16px;text-align:left;background:linear-gradient(135deg,var(--mint),var(--surf) 70%)"><div class="stack" style="gap:10px"><h3>17 Global Goals</h3><p class="muted">A better world for everyone, by 2030.</p><div class="row" style="gap:5px" aria-hidden="true">${SDG.map(g => `<i style="width:16px;height:16px;border-radius:5px;background:${sdgCol(g[0])[0]}"></i>`).join('')}</div></div>${ic('arrow', 22)}</button>
   ${WGRP.map(
     (gn, gi) =>
       `<div class="stack" style="gap:12px"><h3>${gn}</h3><div class="g3">${WTOP.filter(x => x.g === gi)
         .map(tc)
         .join('')}</div></div>`,
   ).join('')}</div>`;
}

function sdgGrid() {
  const wd = G.wd || {};
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:22px"><div class="row">${backBtn('world', 'All topics')}</div><div class="stack" style="gap:8px"><span class="chip sun" style="align-self:flex-start">17 Global Goals</span><h2>${sp('A better world for everyone')}</h2><p class="muted rv" style="max-width:52ch">In 2015, all countries agreed on 17 goals. The aim is to reach them by 2030. Tap a goal.</p></div>
   <div class="sdgs">${SDG.map(sdgTile).join('')}</div>
   <div class="row"><button class="btn sun lg" data-go="world-sdg-quiz">Quiz me</button>${wd.sdg !== undefined ? '<span class="lvlpill">Quiz done</span>' : ''}</div>
   <div class="card flat"><p class="muted small">These tiles use our own colours. The official goals and logos belong to the United Nations.</p></div></div>`;
}

function sdgOne(n) {
  const g = SDG[n - 1],
    c = sdgCol(n),
    lk = SDGL[n];
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:18px;max-width:760px"><div class="row between">${backBtn('world-sdg', 'All goals')}<span class="chip tn">Goal ${n} of 17</span></div>
   <div class="card stack" style="gap:18px;align-items:center;text-align:center;padding:30px 22px"><span class="sdgbig" style="--bg:${c[0]};--fg:${c[1]}" aria-hidden="true">${n}</span><h2 style="font-size:clamp(1.6rem,4vw,2.4rem)">${esc(g[1])}</h2><p class="wtext" style="max-width:26ch">${esc(g[2])}</p>
    <div class="fb" style="align-items:center;text-align:center;width:100%"><span class="eb">I can</span><strong>${esc(g[3])}</strong></div>
    <span class="muted small">Official name: ${esc(g[4])}</span>
    <div class="row" style="justify-content:center"><button class="btn sm ghost" id="whear">${ic('vol', 16)} Hear it</button>${lk ? `<button class="btn sm" data-go="world-${lk}">Read more</button>` : ''}</div></div>
   <div class="row between"><button class="btn" id="sgp" aria-label="Previous goal"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 16)}</span></button><button class="btn sun" data-go="world-sdg-quiz">Quiz me</button><button class="btn" id="sgn" aria-label="Next goal">${ic('arrow', 16)}</button></div></div>`;
  const txt = g[1] + '. ' + g[2] + ' I can: ' + g[3];
  $('#whear').onclick = () => hear(txt);
  $('#sgp').onclick = () => go('world-sdg-' + (n === 1 ? 17 : n - 1));
  $('#sgn').onclick = () => go('world-sdg-' + (n === 17 ? 1 : n + 1));
  wSpeak(txt);
}

function wSlides(t, i) {
  return flipBook({ title: t.n, pages: worldPages(t), back: 'world', endLabel: 'Quiz time', onEnd: () => wStart(t.id) });
  const s = t.slides[i],
    n = t.slides.length,
    last = i === n - 1;
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:18px;max-width:760px"><div class="row between">${backBtn('world', 'All topics')}<div class="row" style="gap:10px">${stepTxt(i + 1, n)}<span class="chip">${esc(t.n)}</span></div></div>
   <ol class="trail" aria-label="Part ${i + 1} of ${n}">${t.slides.map((_, k) => `<li class="${k < i ? 'done' : k === i ? 'now' : ''}"></li>`).join('')}</ol>
   <div class="card stack wslide" style="gap:20px;align-items:center;text-align:center;padding:30px 22px">${WEMO[t.id] ? `<span class="wemo" aria-hidden="true">${WEMO[t.id]}</span>` : wico(s[0], 48)}<p class="wtext" style="max-width:24ch">${esc(s[1])}</p>
    <div class="row" style="justify-content:center"><button class="btn sm ghost" id="whear">${ic('vol', 16)} Hear it</button>${t.id === 'peace' ? `<button class="btn sm sun" id="wcalm">${ic('heart', 16)} Calm break</button>${signChip('calm')}` : ''}</div>${needs().autism && i === 0 ? '<span class="muted small">First read. Then a quiz.</span>' : ''}</div>
   <div class="row between">${i ? '<button class="btn" id="wprev">Back</button>' : '<span></span>'}<button class="btn pri lg" id="wnext">${last ? 'Quiz time' : 'Next'} ${ic('arrow', 18)}</button></div></div>`;
  $('#whear').onclick = () => hear(s[1]);
  const wc = $('#wcalm');
  if (wc)
    wc.onclick = () => {
      today().breaks++;
      save();
      openCalm();
    };
  const pv = $('#wprev');
  if (pv) pv.onclick = () => wSlides(t, i - 1);
  $('#wnext').onclick = () => (last ? wStart(t.id) : wSlides(t, i + 1));
  $('#wnext').focus({ preventScroll: true });
  window.scrollTo(0, 0);
  wSpeak(s[1]);
}

let WQ = null;

function wStart(id) {
  const t = WTOP.find(x => x.id === id) || null,
    cnt = qCount();
  WQ = {
    id,
    t,
    n: 0,
    total: t ? Math.min(cnt, t.qs.length) : cnt,
    correct: 0,
    hist: [],
    times: [],
    bag: t ? shuffle(t.qs) : [],
    lvl: lvlOf(G.mastery.know),
    breakOffered: false,
    p0: plantCount(),
  };
  wQ();
}

function sdgQ(l) {
  const g = pick(SDG),
    oth = shuffle(SDG.filter(x => x[0] !== g[0])).slice(0, 2),
    t = pick(l <= 1 ? ['a', 'b'] : l === 2 ? ['a', 'b', 'c'] : ['a', 'b', 'c', 'd']);
  const nm = x => ({ id: String(x[0]), html: `<span class="tx">${esc(x[1])}</span>`, label: x[1] });
  if (t === 'b') {
    const o = [g, ...oth];
    return {
      skill: 'know',
      prompt: 'What can we do for “' + g[1] + '”?',
      spoken: 'What can we do for ' + g[1] + '?',
      vis: wico('globe'),
      opts: shuffle(o).map(x => ({ id: String(x[0]), html: `<span class="tx">${esc(x[3])}</span>`, label: x[3] })),
      ans: String(g[0]),
    };
  }
  if (t === 'c') {
    const nums = shuffle([g[0], ...oth.map(x => x[0])]);
    return {
      skill: 'know',
      prompt: 'Which number is “' + g[1] + '”?',
      spoken: 'Which number is ' + g[1] + '?',
      vis: wico('globe'),
      opts: nums.map(v => ({ id: String(v), html: String(v), label: String(v) })),
      ans: String(g[0]),
    };
  }
  if (t === 'd')
    return {
      skill: 'know',
      prompt: 'Goal ' + g[0] + ' is…',
      spoken: 'Goal ' + g[0] + ' is',
      vis: `<span class="sdgbig" style="--bg:${sdgCol(g[0])[0]};--fg:${sdgCol(g[0])[1]}" aria-hidden="true">${g[0]}</span>`,
      opts: shuffle([g, ...oth]).map(nm),
      ans: String(g[0]),
    };
  return {
    skill: 'know',
    prompt: 'Which goal is this?',
    spoken: g[2] + ' Which goal is this?',
    vis: `<p class="wtext" style="text-align:center;max-width:24ch">${esc(g[2])}</p>`,
    opts: shuffle([g, ...oth]).map(nm),
    ans: String(g[0]),
  };
}

function wMake() {
  if (!WQ.t) return sdgQ(WQ.lvl);
  const [p, r, ws] = WQ.bag[WQ.n],
    big = w => w.length <= 3;
  return {
    skill: 'know',
    prompt: p,
    spoken: p,
    vis: wico(WQ.t.ic),
    opts: shuffle([r, ...ws]).map(w => ({
      id: w,
      html: big(w) ? `<span class="tx" style="font:600 1.6rem var(--f-d)">${esc(w)}</span>` : `<span class="tx">${esc(w)}</span>`,
      label: w,
    })),
    ans: r,
  };
}

function wQ() {
  const q = wMake(),
    name = WQ.t ? WQ.t.n : '17 Global Goals';
  const head = `<div class="row between"><span class="chip">${esc(name)}</span><div class="row" style="gap:12px">${stepTxt(WQ.n + 1, WQ.total)}<div class="stars" aria-label="Question ${WQ.n + 1} of ${WQ.total}">${Array.from({ length: WQ.total }, (_, i) => `<i class="${i < WQ.correct ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:20px;max-width:760px"><div class="card stack" id="qbox" style="gap:20px"></div></div>`;
  askQ($('#qbox'), q, {
    head,
    onDone(ok, ms, setFb) {
      WQ.times.push(ms);
      WQ.hist.push(ok);
      WQ.n++;
      if (ok) WQ.correct++;
      recordAnswer('know', ok);
      const l2 = WQ.hist.slice(-2),
        l3 = WQ.hist.slice(-3);
      if (!WQ.t) {
        if (l2.length === 2 && l2.every(Boolean)) WQ.lvl = Math.min(4, WQ.lvl + 1);
        if (l2.length === 2 && l2.every(h => !h)) WQ.lvl = Math.max(1, WQ.lvl - 1);
      }
      const slow = WQ.times.length >= 4 && avg(WQ.times.slice(-2)) > 2 * avg(WQ.times.slice(0, 2));
      const tired = ((l3.length === 3 && l3.every(h => !h)) || slow) && WQ.n < WQ.total && !WQ.breakOffered;
      const msg = ok ? praiseTxt() : tryTxt();
      if (tired) {
        WQ.breakOffered = true;
        G.breaks++;
        today().breaks++;
        save();
        setFb(
          `<div class="fb"><strong>${msg}</strong><p>${breakTxt()}</p>${signChip('calm')}<div class="row"><button class="btn sun" id="brk">Calm break</button><button class="btn ghost" id="cont">Keep going</button></div></div>`,
        );
        $('#brk').onclick = () => {
          openCalm();
          wNext();
        };
        $('#cont').onclick = wNext;
      } else {
        setFb(
          `<div class="fb"><strong>${msg}</strong>${ok ? signChip('good') : ''}<button class="btn pri" id="nx">${WQ.n >= WQ.total ? 'Finish' : 'Next'} ${ic('arrow', 17)}</button></div>`,
        );
        $('#nx').onclick = wNext;
        $('#nx').focus();
      }
      if (ok && P.prefs.voice) say(msg);
    },
  });
}

function wNext() {
  WQ.n >= WQ.total ? wEnd() : wQ();
}

function wEnd() {
  const pts = WQ.correct * 10;
  G.wd = G.wd || {};
  G.wd[WQ.id] = Math.max(G.wd[WQ.id] || 0, WQ.correct);
  try {
    jnStopDone('world-' + WQ.id);
  } catch (e) {}
  today().lessons++;
  G.lessons++;
  touchDay();
  save();
  const grew = plantCount() > WQ.p0,
    again = WQ.t ? 'world-' + WQ.t.id : 'world-sdg-quiz';
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:20px;max-width:760px"><div class="card stack" style="gap:20px;align-items:flex-start"><div class="pipline">${pip(96)}<p class="say">${doneTxt()}</p>${signChip('done')}</div>
   <div class="stars big" aria-label="${WQ.correct} of ${WQ.total} stars">${Array.from({ length: WQ.total }, (_, i) => `<i class="${i < WQ.correct ? 'on' : ''}" style="animation-delay:${i * 120}ms"></i>`).join('')}</div>
   <p><b>+${pts} ★</b></p><p class="muted">Thank you for caring about our world.</p>
   ${minsToday() >= P.att ? `<div class="fb"><strong>Time for a calm break</strong></div>` : ''}
   <div class="row"><button class="btn pri" data-go="world">More topics</button><button class="btn" data-go="${again}">Again</button><button class="btn sun" id="lbrk">${ic('heart', 17)} Calm break</button><button class="btn ghost" data-go="dashboard">Home</button></div></div></div>`;
  $('#lbrk').onclick = () => {
    today().breaks++;
    save();
    openCalm();
  };
}

export function init() {
  R.world = pageWorld;
}
