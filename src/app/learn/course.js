import { nfyAdd } from '../care/alerts.js';
import { pip } from '../core/buddy.js';
import { $, $$, esc, lsSet, shuffle } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { guideClose, guideKey } from '../core/page-guide.js';
import { save, today } from '../core/progress.js';
import { go } from '../core/router.js';
import { R, cur } from '../core/routes.js';
import { G, P } from '../core/state.js';
import { calmMotion } from '../core/theme.js';
import { WR } from '../create/writing.js';
import { award, recordAnswer, touchDay } from '../family/stars.js';
import { askQ } from './ask.js';
import { CBANK, SEED_EXAM } from './card-bank.js';
import { CUR_PASS, CUR_Q, EXAM_PASS, EXAM_Q, curGet, curLv, curNext, curUnitDone } from './course-state.js';
import { CURR } from './curriculum.js';
import { lvSimple } from './learn-page.js';
import { si } from './scene-icons.js';
import { praiseTxt, stepTxt, tryTxt } from './support.js';
import { TEACH } from './teaching.js';
import { curArg } from '../pip/config.js';
import {
  ISLDECO,
  JR_O,
  JR_STAR,
  RW,
  RWI,
  RWNEW,
  RW_AT,
  rwChest,
  rwFor,
  rwGive,
  rwHas,
  rwKind,
  rwShow,
  rwSync,
  set_ISLDECO,
  set_RWNEW,
} from '../rewards/treasures.js';
import { stopSay } from '../voice/playback.js';
import { hear, say } from '../voice/say.js';

function jrView() {
  const c = curGet(),
    lvI = Math.max(0, CURR.indexOf(curLv())),
    lv = CURR[lvI],
    nx = curNext(),
    best = c.best[lv.id],
    rows = [];
  lv.units.forEach((u, i) => {
    const d = curUnitDone(u),
      now = u === nx,
      st = d ? 'done' : now ? 'now' : 'lock';
    const extra = u.k === 'write' && !d ? ` (${u.letters.filter(l => (G.write || {})[l]).length}/${u.letters.length})` : '';
    rows.push([
      `jr-l ${st}${st === 'lock' ? '' : ' go'}`,
      `${now ? `<span class="jr-me" aria-hidden="true">${pip(78)}</span>` : ''}<button class="jr-n" ${d || now ? `data-cu="${u.id}"` : 'disabled'} title="${esc(u.d)}" aria-label="${esc('Step ' + (i + 1) + ': ' + u.n + '. ' + (d ? 'Done. Tap to do it again' : now ? 'This is your next step. Tap to start' : 'Locked. Finish the step before it first'))}">${d ? JR_STAR : now ? `<span>${i + 1}</span>` : ic('lock', 26)}</button><span class="jr-t"><b>${esc(u.n)}</b><small>${esc(u.d)}${extra}</small>${now ? '<em>You are here</em>' : ''}</span>`,
    ]);
    const at = Object.keys(RW_AT).find(k => RW_AT[k] === i + 1),
      ch = at && rwChest(lvI, at);
    if (ch)
      rows.push([
        `jr-c ${ch.st}${ch.st === 'lock' ? '' : ' go'}`,
        (ch.st === 'ready'
          ? `<button class="jr-ch" data-chest="${ch.x.id}" aria-label="Treasure chest. Tap to open it.">${RWI.chest}</button>`
          : `<span class="jr-ch" aria-hidden="true">${ch.st === 'open' ? RWI[ch.x.id] : RWI.chest}</span>`) +
          `<span class="jr-t"><b>${ch.st === 'open' ? esc(ch.x.n) : 'Treasure chest'}</b><small>${ch.st === 'open' ? esc(rwKind(ch.x)) : ch.st === 'ready' ? 'Tap to open!' : 'Finish ' + RW_AT[at] + ' steps to open'}</small></span>`,
      ]);
  });
  const pz = rwFor(lvI, 'test'),
    gst = c.grad ? 'done' : 'ready';
  rows.push([
    `jr-g ${gst} go`,
    `<button class="jr-gate" data-go="learn-exam" aria-label="${esc(lv.n + ' test. ' + (gst === 'done' ? 'Passed. Tap to try again' : 'Tap to take the test. You can try it any time'))}">${si('medal', 58)}<i class="jr-spk" aria-hidden="true"></i><i class="jr-spk" aria-hidden="true"></i><i class="jr-spk" aria-hidden="true"></i></button><span class="jr-t"><b>${esc(lv.n)} test</b><small>${(best != null ? `Best: ${best}/${EXAM_Q}. ` : '') + `Try it any time. ${EXAM_PASS} of ${EXAM_Q} to move up`}${pz && !rwHas(pz.id) ? '. Prize: ' + esc(pz.n) : ''}</small></span>`,
  ]);
  const nl = CURR[lvI + 1];
  rows.push(
    nl
      ? [
          'jr-x lock',
          `<span class="jr-land" aria-hidden="true">${si(nl.e, 50)}</span><span class="jr-t"><b>Next: ${esc(nl.cls)}</b><small>${esc(nl.d)}</small></span>`,
        ]
      : [
          `jr-x ${c.grad ? 'end go' : 'lock'}`,
          `<span class="jr-land" aria-hidden="true">${JR_STAR.replace('currentColor', '#f2c14e').replace(/36/g, '48')}</span><span class="jr-t"><b>${c.grad ? 'You finished every class!' : 'The end of the path'}</b><small>${c.grad ? 'Play any step again whenever you like.' : 'Pass the test to finish.'}</small></span>`,
        ],
  );
  const mine = RW.filter(x => x.lv === lvI),
    doneN = lv.units.filter(curUnitDone).length;
  return `<div class="jr-h"><h3 class="sk-h">${esc(lv.cls)} journey</h3><small>${doneN} of ${lv.units.length} steps · ${mine.filter(x => rwHas(x.id)).length} of ${mine.length} treasures</small><span class="jr-nav"><button data-jrs="-1" aria-label="Scroll the journey back"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 18)}</span></button><button data-jrs="1" aria-label="Scroll the journey forward">${ic('arrow', 18)}</button></span></div>
    <ol class="jr${calmMotion() ? ' calm' : ''}" id="jrList" tabindex="0" aria-label="${esc(lv.cls)} journey, in order. Scroll sideways to see every step.">${rows
      .map(([cls, h], k) => {
        const o = JR_O[k % JR_O.length],
          po = k ? JR_O[(k - 1) % JR_O.length] : o;
        return `<li class="jr-s ${cls}${o > 0 ? ' lf' : ''}" style="--o:${o};--d:${po - o}">${h}</li>`;
      })
      .join('')}</ol>`;
}

function treView() {
  const has = RW.filter(x => rwHas(x.id)).length;
  return `<section class="tre" aria-labelledby="treT"><div class="tre-h"><h3 id="treT">My treasures <small class="muted" style="font:600 .9rem var(--f-b)">${has} of ${RW.length}</small></h3><button class="btn" id="treGo">Decorate My World ${ic('arrow', 16)}</button></div>
    <ul class="tre-g">${RW.map(x => {
      const h = rwHas(x.id);
      return `<li class="${h ? 'on' : 'lk'}"><span class="tre-i">${RWI[x.id]}</span><b>${esc(x.n)}</b><small>${h ? esc(rwKind(x)) : esc('On the ' + CURR[x.lv].cls + ' path')}</small></li>`;
    }).join('')}</ul></section>`;
}

export function curView() {
  set_RWNEW(rwSync());
  const c = curGet(),
    lv = curLv(),
    nx = curNext(),
    doneN = lv.units.filter(curUnitDone).length,
    pct = Math.round((doneN / lv.units.length) * 100),
    best = c.best[lv.id];
  const cls = CURR.map((l, i) => {
    const st = i < c.lv || (c.grad && i === c.lv) ? 'ok' : i === c.lv ? 'on' : 'lock';
    return `<li class="sk-cl ${st}" style="--lc:${l.c}"><span class="sk-ci">${si(l.e, 46)}</span><b>${l.cls}</b><small>${l.d}</small>${st === 'on' ? '<em>Your class</em>' : st === 'ok' ? `<i class="sk-tick">${ic('check', 14)}</i>` : `<i class="sk-lk">${ic('lock', 13)}</i>`}</li>`;
  }).join('');
  const unit = (u, i) => {
    const d = curUnitDone(u),
      open = d || u === nx,
      st = d ? 'done' : u === nx ? 'now' : 'lock';
    const extra = u.k === 'write' && !d ? `<small>${u.letters.filter(l => (G.write || {})[l]).length}/${u.letters.length}</small>` : '';
    return `<li><button class="sk-nb ${st}" ${open ? `data-cu="${u.id}"` : 'disabled'} title="${esc(u.d)}" aria-label="${esc('Lesson ' + (i + 1) + ': ' + u.n + '. ' + (d ? 'Done' : open ? 'Next' : 'Locked'))}">
      <span class="sk-pg">${i + 1}</span><b>${esc(u.n)}</b>${extra}<span class="sk-st">${d ? ic('check', 18) : st === 'lock' ? ic('lock', 16) : ic('arrow', 18)}</span></button></li>`;
  };
  return `<section class="skl rv" style="--lc:${lv.c}">
    <ol class="sk-cls" aria-label="Classes">${cls}</ol>
    <div class="sk-board">
      <div class="sk-chalk">
        <span class="sk-eb">${nx ? 'Today’s lesson' : c.grad ? 'Well done' : 'Class test'}</span>
        <h2>${nx ? esc(nx.n) : c.grad ? 'You finished every class!' : esc(lv.n) + ' test'}</h2>
        <div class="sk-prog"><span class="sk-bar"><i style="width:${pct}%"></i></span><small>${doneN}/${lv.units.length}</small></div>
        <div class="sk-btns">${nx ? `<button class="sk-go" data-cu="${nx.id}" aria-label="Start lesson: ${esc(nx.n)}"><span class="sk-play" aria-hidden="true">${ic('play', 22)}</span><span class="lv-w">Start lesson</span></button>` : ''}<button class="sk-go sk-test${nx ? ' alt' : ''}" data-go="learn-exam" aria-label="Take the ${esc(lv.n)} test"><span class="sk-medal" aria-hidden="true">${si('medal', 30)}</span><span class="lv-w">${nx ? 'Try the test' : 'Take the test'}</span></button></div>
      </div>
      <div class="sk-teacher" aria-hidden="true">${pip(150)}</div>
    </div>
    ${jrView()}
    ${treView()}
  </section>`;
}

export function curBind() {
  $$('[data-cu]').forEach(b => (b.onclick = () => go('learn-cu-' + b.dataset.cu)));
  $$('[data-chest]').forEach(
    b =>
      (b.onclick = () => {
        const x = RW.find(r => r.id === b.dataset.chest);
        if (!x || !rwGive(x.id)) return;
        rwShow([x], () => {
          if (cur === 'learn' && !curArg) R.learn();
        });
      }),
  );
  {
    const jl = $('#jrList');
    if (jl) {
      const nav = () => {
        const m = jl.scrollWidth - jl.clientWidth - 2;
        $$('[data-jrs]').forEach(b => (b.disabled = b.dataset.jrs < 0 ? jl.scrollLeft <= 2 : jl.scrollLeft >= m));
      };
      $$('[data-jrs]').forEach(
        b =>
          (b.onclick = () => {
            jl.scrollBy({ left: +b.dataset.jrs * jl.clientWidth * 0.8, behavior: calmMotion() ? 'auto' : 'smooth' });
          }),
      );
      jl.addEventListener('scroll', nav, { passive: true });
      /* start with the current step in view */
      const here = jl.querySelector('.jr-s.now') || jl.querySelector('.jr-c.ready,.jr-g.ready');
      if (here) jl.scrollLeft = Math.max(0, here.offsetLeft - jl.clientWidth / 2 + here.offsetWidth / 2);
      nav();
    }
  }
  const tg = $('#treGo');
  if (tg)
    tg.onclick = () => {
      set_ISLDECO(true);
      go('explore-island');
    };
  if (RWNEW && RWNEW.length) {
    const nw = RWNEW;
    set_RWNEW(null);
    rwShow(nw);
  }
}

let CUQ = null;

export function curStart(id, exam) {
  const c = curGet(),
    lv = curLv(),
    u = exam ? null : lv.units.find(x => x.id === id);
  if (!exam && !u) {
    go('learn');
    return;
  }
  if (u && !exam && TEACH[u.id] && !curStart.skip) {
    curStart.skip = false;
    return curTeach(u, 0);
  }
  curStart.skip = false;
  if (u && u.k === 'write') {
    const w = G.write || {};
    WR.ch = u.letters.find(l => !w[l]) || u.letters[0];
    WR.mode = 'trace';
    go('learn-make-write');
    return;
  }
  const pool = lv.units.filter(x => x.g);
  const seedExam = exam && lv.id === 'seed';
  CUQ = {
    id,
    exam: !!exam,
    lv: c.lv,
    n: 0,
    total: exam ? EXAM_Q : CUR_Q,
    correct: 0,
    qs: Array.from({ length: exam ? EXAM_Q : CUR_Q }, (_, i) =>
      seedExam
        ? i < 8
          ? shuffle(SEED_EXAM.slice())[0]()
          : CBANK[pool[i % pool.length].g]()
        : CBANK[exam ? pool[i % pool.length].g : u.g](),
    ),
    name: exam ? lv.n + ' exam' : u.n,
    t0: Date.now(),
  };
  if (exam) CUQ.qs = shuffle(CUQ.qs);
  curQ();
}

function curTeach(u, i) {
  const cards = TEACH[u.id],
    [t, p, v] = cards[i],
    last = i === cards.length - 1;
  $('#page').innerHTML =
    `<div class="wrap stack${lvSimple() ? ' lv-s' : ''}" style="gap:18px;max-width:820px"><div><button class="btn sm ghost" data-go="learn" aria-label="My lessons"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 15)}</span><span class="lv-w"> My lessons</span></button></div>
    <article class="tc" aria-live="polite"><div class="tc-top"><span class="chip">${esc(u.n)}</span><span class="tc-dots" aria-label="Card ${i + 1} of ${cards.length}">${cards.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</span></div>
      <div class="tc-in"><div class="tc-vis">${v}</div><div class="tc-txt"><h2>${t}</h2><p>${p}</p><button class="btn sm ghost" id="tcHear" aria-label="Hear it">${ic('vol', 16)}<span class="lv-w"> Hear it</span></button></div></div>
      <div class="tc-nav">${i > 0 ? `<button class="btn" id="tcBack" aria-label="Back"><span style="display:inline-flex;transform:rotate(180deg)" class="lv-i">${ic('arrow', 18)}</span><span class="lv-w">Back</span></button>` : '<span></span>'}<button class="btn pri lg" id="tcNext" aria-label="${last ? 'Start' : 'Next'}"><span class="lv-w">${last ? (u.k === 'write' ? 'Start tracing' : 'Let’s practise') : 'Next'} </span>${last ? ic('play', 22) : ic('arrow', 18)}</button></div>
    </article><div class="tc-pip" aria-hidden="true">${pip(96)}</div></div>`;
  try {
    lsSet('ll.g.' + guideKey(), '1');
  } catch (e) {}
  guideClose(); /* the help bubble would cover the Next button; the ? button still opens it */
  const read = () => hear(t + '. ' + p.replace(/<[^>]+>/g, ''));
  $('#tcHear').onclick = read;
  if (P.prefs.voice) setTimeout(read, 300);
  if (lvSimple()) $('.tc-vis').onclick = read;
  const b = $('#tcBack');
  if (b) b.onclick = () => curTeach(u, i - 1);
  $('#tcNext').onclick = () => {
    stopSay();
    if (last) {
      curStart.skip = true;
      curStart(u.id);
    } else curTeach(u, i + 1);
  };
  $('#tcNext').focus();
}

function curQ() {
  const q = CUQ.qs[CUQ.n],
    head = `<div class="row between"><span class="chip">${esc(CUQ.name)}</span>${stepTxt(CUQ.n + 1, CUQ.total)}</div>`;
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:20px;max-width:760px"><div><button class="btn sm ghost" data-go="learn"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 15)}</span> My lessons</button></div><div class="card stack" id="qbox" style="gap:20px"></div></div>`;
  askQ($('#qbox'), q, {
    head,
    onDone(ok, ms, setFb) {
      CUQ.n++;
      if (ok) CUQ.correct++;
      recordAnswer(q.skill, ok);
      const msg = ok ? praiseTxt() : tryTxt();
      setFb(
        `<div class="fb"><strong>${msg}</strong><button class="btn pri" id="nx">${CUQ.n >= CUQ.total ? 'Finish' : 'Next'} ${ic('arrow', 17)}</button></div>`,
      );
      $('#nx').onclick = () => (CUQ.n >= CUQ.total ? curEnd() : curQ());
      $('#nx').focus();
      if (ok && P.prefs.voice) say(msg);
    },
  });
}

function curEnd() {
  const c = curGet(),
    lv = CURR[CUQ.lv];
  let title,
    body,
    btns,
    prize = null,
    chest = null;
  today().lessons++;
  G.lessons++;
  touchDay();
  if (CUQ.correct > 0) award(1);
  if (CUQ.exam) {
    c.best[lv.id] = Math.max(c.best[lv.id] || 0, CUQ.correct);
    if (CUQ.correct >= EXAM_PASS) {
      try {
        nfyAdd('test', `${P.name} passed the ${lv.cls} test (${CUQ.correct} of ${CUQ.total}).`);
      } catch (e) {}
      {
        const pz = rwFor(CUQ.lv, 'test');
        if (pz && rwGive(pz.id)) prize = pz;
      }
      if (CUQ.lv < 2) {
        c.lv = CUQ.lv + 1;
        title = `Welcome to ${CURR[c.lv].cls}!`;
        body = `${CUQ.correct} of ${CUQ.total} right!`;
      } else {
        c.grad = true;
        title = 'You finished every class!';
        body = `${CUQ.correct} of ${CUQ.total} right!`;
      }
      btns = `<button class="btn pri lg" data-go="learn">See my path ${ic('arrow', 18)}</button>`;
    } else {
      title = 'So close!';
      body = `${CUQ.correct} of ${CUQ.total}. You need ${EXAM_PASS}.`;
      btns = `<button class="btn pri lg" data-go="learn">Back to my path</button><button class="btn" id="cuAgain">Try again</button>`;
    }
  } else {
    if (CUQ.correct >= CUR_PASS) {
      c.done[CUQ.id] = true;
      const nx = curNext();
      title = 'Lesson done!';
      body = `${CUQ.correct} of ${CUQ.total} right!`;
      chest = ['c1', 'c2'].map(a => rwChest(CUQ.lv, a)).find(x => x && x.st === 'ready') || null;
      btns = chest
        ? `<button class="btn pri lg" data-go="learn">Open my treasure ${ic('arrow', 18)}</button>${nx ? `<button class="btn" data-cu="${nx.id}">Next step</button>` : ''}`
        : nx
          ? `<button class="btn pri lg" data-cu="${nx.id}">Next ${ic('arrow', 18)}</button><button class="btn" data-go="learn">My path</button>`
          : `<button class="btn pri lg" data-go="learn-exam">Take the exam ${ic('arrow', 18)}</button><button class="btn" data-go="learn">My path</button>`;
    } else {
      title = 'Almost there!';
      body = `${CUQ.correct} of ${CUQ.total}. Try again!`;
      btns = `<button class="btn pri lg" id="cuAgain">Try again</button><button class="btn" data-go="learn">My path</button>`;
    }
  }
  save();
  const win = CUQ.exam ? CUQ.correct >= EXAM_PASS : CUQ.correct >= CUR_PASS;
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:20px;max-width:640px"><div class="card stack cu-end" style="gap:16px;align-items:center;text-align:center">${win && CUQ.exam ? `<div class="cu-conf">${si('medal', 90)}</div>` : ''}<div class="pipline">${pip(110)}</div><h2>${title}</h2><p>${body}</p>${prize ? `<div class="cu-prize">${RWI[prize.id]}<div><b>You won: ${esc(prize.n)}</b><small>${esc(rwKind(prize))}</small></div></div>` : chest ? `<div class="cu-prize">${RWI.chest}<div><b>A treasure chest is waiting!</b><small>Open it on your path.</small></div></div>` : ''}
    <div class="stars big" aria-label="${CUQ.correct} of ${CUQ.total} right">${Array.from({ length: CUQ.total }, (_, i) => `<i class="${i < CUQ.correct ? 'on' : ''}" style="animation-delay:${i * 90}ms"></i>`).join('')}</div><div class="row" style="justify-content:center;gap:10px">${btns}</div></div></div>`;
  curBind();
  const ag = $('#cuAgain');
  if (ag) {
    const id = CUQ.id,
      ex = CUQ.exam;
    ag.onclick = () => {
      curStart.skip = true;
      curStart(id, ex);
    };
  }
  if (P.prefs.voice) say(title + ' ' + body + (prize ? ' You won: ' + prize.n + '.' : chest ? ' A treasure chest is waiting!' : ''));
}
