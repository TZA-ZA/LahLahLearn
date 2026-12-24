import { ageLvlCap, qCount } from '../account/onboarding.js';
import { openCalm } from '../calm/session.js';
import { pip } from '../core/buddy.js';
import { $, avg, clamp, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { minsToday, save, today } from '../core/progress.js';
import { go } from '../core/router.js';
import { G, LVNAME, P, TOP, lvlOf } from '../core/state.js';
import { plantCount, recordAnswer, touchDay } from '../family/stars.js';
import { L, askQ, set_L } from './ask.js';
import { GEN } from './generators.js';
import { breakTxt, doneTxt, praiseTxt, stepTxt, tryTxt } from './support.js';
import { topM } from './topic-icons.js';
import { signChip } from '../signs/page.js';
import { say } from '../voice/say.js';

export const QCOUNT = { 2: 3, 3: 4, 5: 5, 10: 8 };

export function lessonStart(topic) {
  const m = topM(topic);
  set_L({
    topic,
    n: 0,
    total: qCount(),
    lvl: Math.min(lvlOf(m), ageLvlCap()),
    hist: [],
    times: [],
    correct: 0,
    t0: Date.now(),
    breakOffered: false,
    p0: plantCount(),
  });
  lessonQ();
}

function lessonQ() {
  const tp = TOP.find(x => x.id === L.topic),
    q = GEN[L.topic](L.lvl);
  const el = Math.floor((Date.now() - L.t0) / 1000),
    cap = Math.max(2, P.att) * 60;
  const head = `<div class="row between"><span class="chip">${tp.n} · ${LVNAME[L.lvl - 1]}</span><div class="row" style="gap:12px">${stepTxt(L.n + 1, L.total)}<span class="ring" style="width:44px;height:44px" title="Time in this lesson"><svg width="44" height="44"><circle cx="22" cy="22" r="18" fill="none" stroke="var(--surf2)" stroke-width="5"/><circle cx="22" cy="22" r="18" fill="none" stroke="var(--brand2)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(2 * Math.PI * 18).toFixed(1)}" stroke-dashoffset="${(2 * Math.PI * 18 * (1 - Math.min(1, el / cap))).toFixed(1)}"/></svg></span><div class="stars" aria-label="Question ${L.n + 1} of ${L.total}">${Array.from({ length: L.total }, (_, i) => `<i class="${i < L.correct ? 'on' : ''}"></i>`).join('')}</div></div></div><p class="gdesc">${esc(tp.d)}</p>`;
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:20px;max-width:760px"><div><button class="btn sm ghost" data-go="learn"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 15)}</span> Back</button></div><div class="card stack" id="qbox" style="gap:20px"></div></div>`;
  askQ($('#qbox'), q, {
    head,
    onDone(ok, ms, setFb) {
      L.times.push(ms);
      L.hist.push(ok);
      L.n++;
      if (ok) L.correct++;
      recordAnswer(q.skill, ok);
      const last2 = L.hist.slice(-2),
        last3 = L.hist.slice(-3);
      if (last2.length === 2 && last2.every(Boolean)) L.lvl = Math.min(ageLvlCap(), L.lvl + 1);
      if (last2.length === 2 && last2.every(h => !h)) L.lvl = Math.max(1, L.lvl - 1);
      const slow = L.times.length >= 4 && avg(L.times.slice(-2)) > 2 * avg(L.times.slice(0, 2));
      const tired = ((last3.length === 3 && last3.every(h => !h)) || slow) && L.n < L.total && !L.breakOffered;
      const msg = ok ? praiseTxt() : tryTxt();
      if (tired) {
        L.breakOffered = true;
        G.breaks++;
        today().breaks++;
        save();
        setFb(
          `<div class="fb"><strong>${msg}</strong><p>${breakTxt()}</p>${signChip('calm')}<div class="row"><button class="btn sun" id="brk">Calm break</button><button class="btn ghost" id="cont">Keep going</button></div></div>`,
        );
        $('#brk').onclick = () => {
          openCalm();
          lessonNext();
        };
        $('#cont').onclick = lessonNext;
      } else {
        setFb(
          `<div class="fb"><strong>${msg}</strong>${ok ? signChip('good') : ''}<button class="btn pri" id="nx">${L.n >= L.total ? 'Finish' : 'Next'} ${ic('arrow', 17)}</button></div>`,
        );
        $('#nx').onclick = lessonNext;
        $('#nx').focus();
      }
      if (ok && P.prefs.voice) say(msg);
    },
  });
}

function lessonNext() {
  L.n >= L.total ? lessonEnd() : lessonQ();
}

function lessonEnd() {
  const pts = L.correct * 10;
  today().lessons++;
  G.lessons++;
  touchDay();
  save();
  const grew = plantCount() > L.p0;
  const mins = minsToday();
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:20px;max-width:760px"><div class="card stack" style="gap:20px;align-items:flex-start"><div class="pipline">${pip(96)}<p class="say">${doneTxt()}</p>${signChip('done')}</div>
   <div class="stars big" aria-label="${L.correct} of ${L.total} stars">${Array.from({ length: L.total }, (_, i) => `<i class="${i < L.correct ? 'on' : ''}" style="animation-delay:${i * 120}ms"></i>`).join('')}</div>
   <p><b>+${pts} ★</b></p>
   ${mins >= P.att ? `<div class="fb"><strong>Time for a calm break</strong></div>` : ''}
   <div class="row"><button class="btn sun" id="lbrk">${ic('heart', 17)} Calm break</button><button class="btn" id="lagain">Again</button><button class="btn ghost" data-go="play">Play</button><button class="btn ghost" data-go="dashboard">Home</button></div></div></div>`;
  $('#lbrk').onclick = () => {
    today().breaks++;
    save();
    openCalm();
  };
  $('#lagain').onclick = () => go('learn-' + L.topic);
}

let PR = null;

const prLevel = t => clamp(lvlOf(topM(t)) + (PR.off[t] || 0), 1, ageLvlCap());

export function practiceStart() {
  PR = {
    n: 0,
    total: qCount(),
    correct: 0,
    hist: [],
    times: [],
    off: {},
    run: {},
    last: '',
    seen: {},
    breakOffered: false,
    p0: plantCount(),
  };
  practiceQ();
}

function prPick() {
  const ids = TOP.map(t => t.id),
    w = ids.map(id => Math.max(8, 110 - topM(id)) * (id === PR.last ? 0.2 : 1)),
    tot = w.reduce((a, b) => a + b, 0);
  let r = Math.random() * tot;
  for (let i = 0; i < ids.length; i++) {
    r -= w[i];
    if (r <= 0) return ids[i];
  }
  return ids[0];
}

function practiceQ() {
  const t = prPick(),
    lv = prLevel(t),
    tp = TOP.find(x => x.id === t),
    q = GEN[t](lv);
  PR.last = t;
  if (PR.seen[t] === undefined) PR.seen[t] = lv;
  const head = `<div class="row between"><span class="chip">${tp.n}</span><div class="row" style="gap:12px">${stepTxt(PR.n + 1, PR.total)}<span class="lvdots" role="img" aria-label="Level ${lv} of 4">${[1, 2, 3, 4].map(i => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</span><div class="stars" aria-label="Question ${PR.n + 1} of ${PR.total}">${Array.from({ length: PR.total }, (_, i) => `<i class="${i < PR.correct ? 'on' : ''}"></i>`).join('')}</div></div></div>`;
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:20px;max-width:760px"><div class="card stack" id="qbox" style="gap:20px"></div></div>`;
  askQ($('#qbox'), q, {
    head,
    onDone(ok, ms, setFb) {
      PR.times.push(ms);
      PR.hist.push(ok);
      PR.n++;
      if (ok) PR.correct++;
      recordAnswer(q.skill, ok);
      const run = PR.run[t] || (PR.run[t] = []);
      run.push(ok);
      let note = '';
      const l2 = run.slice(-2);
      if (l2.length === 2 && l2.every(Boolean)) {
        PR.off[t] = Math.min(3, (PR.off[t] || 0) + 1);
        PR.run[t] = [];
        if (prLevel(t) > lv) note = ' Level up!';
      } else if (l2.length === 2 && l2.every(h => !h)) {
        PR.off[t] = Math.max(-3, (PR.off[t] || 0) - 1);
        PR.run[t] = [];
        if (prLevel(t) < lv) note = ' Easier next';
      }
      const last3 = PR.hist.slice(-3),
        slow = PR.times.length >= 4 && avg(PR.times.slice(-2)) > 2 * avg(PR.times.slice(0, 2));
      const tired = ((last3.length === 3 && last3.every(h => !h)) || slow) && PR.n < PR.total && !PR.breakOffered;
      const msg = (ok ? praiseTxt() : tryTxt()) + note;
      if (tired) {
        PR.breakOffered = true;
        G.breaks++;
        today().breaks++;
        save();
        setFb(
          `<div class="fb"><strong>${msg}</strong><p>${breakTxt()}</p>${signChip('calm')}<div class="row"><button class="btn sun" id="brk">Calm break</button><button class="btn ghost" id="cont">Keep going</button></div></div>`,
        );
        $('#brk').onclick = () => {
          openCalm();
          practiceNext();
        };
        $('#cont').onclick = practiceNext;
      } else {
        setFb(
          `<div class="fb"><strong>${msg}</strong>${ok ? signChip('good') : ''}<button class="btn pri" id="nx">${PR.n >= PR.total ? 'Finish' : 'Next'} ${ic('arrow', 17)}</button></div>`,
        );
        $('#nx').onclick = practiceNext;
        $('#nx').focus();
      }
      if (ok && P.prefs.voice) say(msg);
    },
  });
}

function practiceNext() {
  PR.n >= PR.total ? practiceEnd() : practiceQ();
}

function practiceEnd() {
  const pts = PR.correct * 10;
  today().lessons++;
  G.lessons++;
  G.prac = (G.prac || 0) + 1;
  touchDay();
  save();
  const grew = plantCount() > PR.p0,
    ups = Object.keys(PR.seen)
      .filter(t => prLevel(t) > PR.seen[t])
      .map(t => TOP.find(x => x.id === t));
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:20px;max-width:760px"><div class="card stack" style="gap:20px;align-items:flex-start"><div class="pipline">${pip(96)}<p class="say">${doneTxt()}</p>${signChip('done')}</div>
   <div class="stars big" aria-label="${PR.correct} of ${PR.total} stars">${Array.from({ length: PR.total }, (_, i) => `<i class="${i < PR.correct ? 'on' : ''}" style="animation-delay:${i * 120}ms"></i>`).join('')}</div>
   <p><b>+${pts} ★</b></p>
   ${ups.length ? `<div class="row" style="gap:8px">${ups.map(x => `<span class="chip sun">${x.n} · level up</span>`).join('')}</div>` : ''}
   ${minsToday() >= P.att ? `<div class="fb"><strong>Time for a calm break</strong></div>` : ''}
   <div class="row"><button class="btn sun" id="lbrk">${ic('heart', 17)} Calm break</button><button class="btn" id="lagain">Again</button><button class="btn ghost" data-go="dashboard">Home</button></div></div></div>`;
  $('#lbrk').onclick = () => {
    today().breaks++;
    save();
    openCalm();
  };
  $('#lagain').onclick = practiceStart;
}
