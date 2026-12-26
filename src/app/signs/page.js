import { lazyPage } from '../../features/kit/lazy';
import { clipOf, pictureOf, sign, signLang } from '../../features/signs/library';
import { qCount } from '../account/onboarding.js';
import { pip } from '../core/buddy.js';
import { $, esc, pick, ri, shuffle } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save, today } from '../core/progress.js';
import { R } from '../core/routes.js';
import { G, P } from '../core/state.js';
import { plantCount, recordAnswer, touchDay } from '../family/stars.js';
import { askQ } from '../learn/ask.js';
import { doneTxt, needs, praiseTxt, stepTxt, tryTxt } from '../learn/support.js';
import { SIGNS, signOf } from './data.js';
import { say } from '../voice/say.js';
import { tr } from '../i18n/translate.js';

export const signChip = id => {
  if (!needs().deaf) return '';
  const s = signOf(id);
  return s ? `<button class="chip sun signchip" data-sign="${id}" aria-label="Show the sign for ${s.l}">${s.l} sign</button>` : '';
};

const signs = () => import('../../features/signs/SignsPage');

/* one sign on top of the page, with its steps, slow motion and camera practice */
export const openSign = id => signs().then(m => m.show(id));

const signsPage = lazyPage(signs);
const pageSigns = arg => (arg === 'quiz' ? signQuiz() : signsPage(arg || ''));

let SQ = null;

/* the clip in the sign language the family chose */
const signFilm = id => {
  const l = signLang();
  return `<video class="sq-pic" src="${clipOf(l, id)}" poster="${pictureOf(l, id)}" autoplay loop muted playsinline aria-label="${esc(sign(l, id).steps.join('. '))}"></video>`;
};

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
      vis: `<img class="sq-pic" src="signs/count/${n}.webp" alt="" width="480" height="480">`,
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
      spoken: 'Which letter is this?',
      vis: signFilm(x.id),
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
    spoken: 'Which word is this sign?',
    vis: signFilm(x.id),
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
      if (ok && P.prefs.voice) say(tr(msg));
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
