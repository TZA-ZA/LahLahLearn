/* The class on the home page: the path with its steps, treasure chests and the test. The lessons are in src/features/lesson. */
import { pip } from '../core/buddy.js';
import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { go } from '../core/router.js';
import { R, cur } from '../core/routes.js';
import { G } from '../core/state.js';
import { calmMotion } from '../core/theme.js';
import { EXAM_PASS, EXAM_Q, curGet, curLv, curNext, curUnitDone } from './course-state.js';
import { CURR } from './curriculum.js';
import { si } from './scene-icons.js';
import { curArg } from '../pip/config.js';
import {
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
    pct = Math.round((doneN / lv.units.length) * 100);
  const cls = CURR.map((l, i) => {
    const st = i < c.lv || (c.grad && i === c.lv) ? 'ok' : i === c.lv ? 'on' : 'lock';
    return `<li class="sk-cl ${st}" style="--lc:${l.c}"><span class="sk-ci">${si(l.e, 46)}</span><b>${l.cls}</b><small>${l.d}</small>${st === 'on' ? '<em>Your class</em>' : st === 'ok' ? `<i class="sk-tick">${ic('check', 14)}</i>` : `<i class="sk-lk">${ic('lock', 13)}</i>`}</li>`;
  }).join('');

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
