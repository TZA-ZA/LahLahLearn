import { qCount } from '../account/onboarding.js';
import { pip, sp } from '../core/buddy.js';
import { $, $$, esc, pick, ri, shuffle } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save, today } from '../core/progress.js';
import { go } from '../core/router.js';
import { R } from '../core/routes.js';
import { mkSeg, segPill } from '../core/segments.js';
import { G, P } from '../core/state.js';
import { plantCount, recordAnswer, touchDay } from '../family/stars.js';
import { askQ } from '../learn/ask.js';
import { doneTxt, needs, praiseTxt, stepTxt, tryTxt } from '../learn/support.js';
import { KIC } from '../learn/topic-icons.js';
import { SIGNS, signOf } from './data.js';
import { SGI, handSVG, letterHand, numberHands } from './hands.js';
import { SA, saStart, signFig } from './signer.js';
import { say } from '../voice/say.js';
import { backBtn } from '../world/goals.js';

function signVisual(x, s = 56) {
  if (SA[x.id]) return signFig(x.id, s >= 56 ? 240 : 120);
  if (x.cat === 'numbers') return `<span class="hsign">${numberHands(x.n, s >= 56 ? 150 : 84)}<b class="hs-l">${x.n}</b></span>`;
  if (x.cat === 'letters') return `<span class="hsign">${letterHand(x.ch, s >= 56 ? 150 : 84)}<b class="hs-l">${x.ch}</b></span>`;
  const g = SGI[x.id] || (x.id === 'hello' ? KIC.hand : '');
  return g ? `<span class="sgpic">${g}</span>` : ic('hand', s);
}

export const signChip = id => {
  if (!needs().deaf) return '';
  const s = signOf(id);
  return s ? `<button class="chip sun signchip" data-sign="${id}" aria-label="Show the sign for ${s.l}">${s.l} sign</button>` : '';
};

/* optional tutorial clips: put signs/<id>.mp4 (or .gif) next to this file, e.g. signs/hello.mp4, signs/L-a.mp4, signs/N-5.mp4. Without a clip the picture stays. */
function sgClip(x) {
  const box = $('#sgmedia');
  if (!box || SA[x.id]) return;
  const v = document.createElement('video');
  v.muted = true;
  v.loop = true;
  v.autoplay = true;
  v.playsInline = true;
  v.className = 'sgvid';
  v.setAttribute('aria-label', 'How to sign ' + x.l);
  const show = el => {
    if ($('#sgmedia') !== box) return;
    box.innerHTML = '';
    box.classList.add('hasvid');
    const md = box.closest('.modal');
    if (md) md.classList.add('vidwide');
    box.appendChild(el);
  };
  v.onloadeddata = () => {
    show(v);
    try {
      v.play();
    } catch (e) {}
  };
  v.onerror = () => {
    const im = new Image();
    im.className = 'sgvid';
    im.alt = 'How to sign ' + x.l;
    im.onload = () => show(im);
    im.src = 'signs/' + x.id + '.gif';
  };
  v.src = 'signs/' + x.id + '.mp4';
}

export function openSign(id) {
  const first = signOf(id);
  if (!first) return;
  const list = SIGNS.filter(x => x.cat === first.cat);
  let i = list.findIndex(x => x.id === id);
  const close = () => {
    $('#overlay').innerHTML = '';
    document.removeEventListener('keydown', esc3, true);
  };
  const esc3 = e => {
    if (e.key === 'Escape') close();
  };
  const draw = () => {
    const x = list[i];
    $('#overlay').innerHTML =
      `<div class="modal" role="dialog" aria-modal="true" aria-label="Sign for ${x.l}"><div class="card stack" style="gap:14px"><div class="signbig${SA[x.id] ? ' sabig' : x.cat === 'letters' || x.cat === 'numbers' ? ' sabig hbox' : ''}" id="sgmedia" aria-hidden="true">${signVisual(x)}</div><h3>${x.l}</h3><p>${x.how}</p><div class="row" style="justify-content:center"><button class="btn" id="sgp" aria-label="Previous sign"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 16)}</span></button><button class="btn pri" id="sgx">Done</button><button class="btn" id="sgn" aria-label="Next sign">${ic('arrow', 16)}</button></div></div></div>`;
    sgClip(x);
    saStart($('#overlay'));
    $('#sgx').onclick = close;
    $('#sgn').onclick = () => {
      i = (i + 1) % list.length;
      draw();
    };
    $('#sgp').onclick = () => {
      i = (i - 1 + list.length) % list.length;
      draw();
    };
    $('#sgx').focus();
  };
  document.addEventListener('keydown', esc3, true);
  draw();
}

const STABS = [
  ['words', 'Words'],
  ['feel', 'Feelings'],
  ['letters', 'Letters'],
  ['numbers', 'Numbers'],
  ['quiz', 'Quiz'],
];

function pageSigns(arg) {
  if (arg === 'quiz') return signQuiz();
  const tab = ['words', 'feel', 'letters', 'numbers'].includes(arg) ? arg : 'words',
    list = SIGNS.filter(x => x.cat === tab);
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:22px"><div class="row">${backBtn('learn', 'Back')}</div><div class="stack" style="gap:8px"><h2>${sp('Hand signs')}</h2><p class="muted rv">Tap a sign to see how. Practise with a friend.</p></div>
   ${mkSeg('sgseg', STABS, tab)}
   <div class="g4 sggrid">${list.map((x, i) => `<button class="card glow rv stack signcard" style="--d:${i % 6};align-items:center;gap:8px;padding:18px" data-sign="${x.id}"><span class="signbig${SA[x.id] ? ' sabox' : x.cat === 'letters' || x.cat === 'numbers' ? ' sabox hbox' : ''}" aria-hidden="true">${signVisual(x, 44)}</span><b>${x.l}</b></button>`).join('')}</div>
   <div class="card flat"><p class="muted small">Signs can be different in each country. These are simple ASL-style signs. Ask a teacher of the deaf to check them for your family.</p></div></div>`;
  const sgs = $('#sgseg');
  segPill(sgs);
  $$('button', sgs).forEach(b => (b.onclick = () => go('signs-' + b.dataset.k)));
  saStart($('#page'));
}

let SQ = null;

function genSign() {
  const t = pick(['num', 'num', 'word', 'word', 'letter']);
  const opt = (id, html, label) => ({ id, html, label });
  if (t === 'num') {
    const n = ri(1, 10),
      o = new Set([n]);
    while (o.size < 3) o.add(ri(1, 10));
    return {
      skill: 'talk',
      prompt: 'How many fingers?',
      spoken: 'How many fingers?',
      vis: `<span class="signbig" style="width:auto;padding:0 14px">${handSVG(n, 100)}</span>`,
      opts: shuffle([...o]).map(v => opt(String(v), String(v), String(v))),
      ans: String(n),
    };
  }
  if (t === 'letter') {
    const x = pick(SIGNS.filter(s => s.cat === 'letters')),
      o = shuffle(SIGNS.filter(s => s.cat === 'letters' && s.id !== x.id))
        .slice(0, 2)
        .concat([x]);
    return {
      skill: 'talk',
      prompt: 'Which letter is this?',
      spoken: 'Which letter is this? ' + x.how,
      vis: `<p class="wtext" style="text-align:center;max-width:26ch">${esc(x.how)}</p>`,
      opts: shuffle(o).map(s => opt(s.id, s.ch, s.ch)),
      ans: x.id,
    };
  }
  const pool = SIGNS.filter(s => s.cat === 'words' || s.cat === 'feel'),
    x = pick(pool),
    o = shuffle(pool.filter(s => s.id !== x.id))
      .slice(0, 2)
      .concat([x]);
  return {
    skill: 'talk',
    prompt: 'Which word is this sign?',
    spoken: 'Which word is this sign? ' + x.how,
    vis: `<div class="stack" style="align-items:center;gap:8px"><span class="signbig sabig" aria-hidden="true">${signFig(x.id, 200)}</span><p class="wtext" style="text-align:center;max-width:26ch">${esc(x.how)}</p></div>`,
    opts: shuffle(o).map(s => opt(s.id, `<span class="tx">${esc(s.l)}</span>`, s.l)),
    ans: x.id,
  };
}

function signQuiz() {
  SQ = { n: 0, total: qCount(), correct: 0, p0: plantCount() };
  signQ();
}

function signQ() {
  const q = genSign(),
    head = `<div class="row between"><span class="chip">Hand signs</span><div class="row" style="gap:12px">${stepTxt(SQ.n + 1, SQ.total)}<div class="stars" aria-label="Question ${SQ.n + 1} of ${SQ.total}">${Array.from({ length: SQ.total }, (_, i) => `<i class="${i < SQ.correct ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:20px;max-width:760px"><div><button class="btn sm ghost" data-go="learn"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 15)}</span> Back</button></div><div class="card stack" id="qbox" style="gap:20px"></div></div>`;
  setTimeout(() => saStart($('#qbox')), 50);
  askQ($('#qbox'), q, {
    head,
    onDone(ok, ms, setFb) {
      SQ.n++;
      if (ok) SQ.correct++;
      recordAnswer('talk', ok);
      const msg = ok ? praiseTxt() : tryTxt();
      setFb(
        `<div class="fb"><strong>${msg}</strong><button class="btn pri" id="nx">${SQ.n >= SQ.total ? 'Finish' : 'Next'} ${ic('arrow', 17)}</button></div>`,
      );
      $('#nx').onclick = () => (SQ.n >= SQ.total ? signEnd() : signQ());
      $('#nx').focus();
      if (ok && P.prefs.voice) say(msg);
    },
  });
}

function signEnd() {
  today().lessons++;
  G.lessons++;
  touchDay();
  save();
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:20px;max-width:760px"><div class="card stack" style="gap:20px;align-items:flex-start"><div class="pipline">${pip(96)}<p class="say">${doneTxt()}</p></div>
   <div class="stars big" aria-label="${SQ.correct} of ${SQ.total} stars">${Array.from({ length: SQ.total }, (_, i) => `<i class="${i < SQ.correct ? 'on' : ''}" style="animation-delay:${i * 120}ms"></i>`).join('')}</div><p><b>+${SQ.correct * 10} ★</b></p>
   <div class="row"><button class="btn pri" id="sagain">Again</button><button class="btn" data-go="signs">All signs</button><button class="btn" data-go="learn">Back to lessons</button><button class="btn ghost" data-go="dashboard">Home</button></div></div></div>`;
  $('#sagain').onclick = signQuiz;
}

export function init() {
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-sign]');
    if (b) {
      e.preventDefault();
      openSign(b.dataset.sign);
    }
  });
  R.signs = pageSigns;
}
