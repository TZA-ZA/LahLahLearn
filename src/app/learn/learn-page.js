import { pip } from '../core/buddy.js';
import { $, $$, esc } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { chrome, go } from '../core/router.js';
import { R, cur } from '../core/routes.js';
import { P, session } from '../core/state.js';
import { mkStart } from '../create/acts.js';
import { growStart } from '../grow/grow.js';
import { tr } from '../i18n/translate.js';
import { KLCAT, klItems, klPick, set_KLCAT, shortL } from './ask.js';
import { curBind, curStart, curView } from './course.js';
import { curGet, curLv, curNext, curUnitDone } from './course-state.js';
import { CURR } from './curriculum.js';
import { discoverStart } from './discover.js';
import { GEN } from './generators.js';
import { lessonStart, practiceStart } from './lessons.js';
import { si } from './scene-icons.js';
import { questStart } from '../quest/lantern-quest.js';
import { JR_STAR, RW, RWI, RWNEW, rwHas, rwSync, set_RWNEW } from '../rewards/treasures.js';
import { sfxPop } from '../sound/effects.js';
import { BOOKS, bkScene, storyShelf, storyStart } from '../stories/books.js';
import { say } from '../voice/say.js';

/* Learn page look: 'simple' = big pictures and almost no words, 'full' = pictures with words and details */
export const lvSimple = () => !!(P && P.prefs && P.prefs.lview !== 'full');

export function lvSwitch() {
  const s = lvSimple();
  return `<div class="lv-sw" role="radiogroup" aria-label="How the Learn page looks"><button role="radio" aria-checked="${s}" data-lv="simple" aria-label="Simple: pictures"><svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="2.5" fill="currentColor"/><rect x="13" y="3" width="8" height="8" rx="2.5" fill="currentColor" opacity=".7"/><rect x="3" y="13" width="8" height="8" rx="2.5" fill="currentColor" opacity=".7"/><rect x="13" y="13" width="8" height="8" rx="2.5" fill="currentColor"/></svg><span class="lv-w">Pictures</span></button><button role="radio" aria-checked="${!s}" data-lv="full" aria-label="Detailed: pictures and words"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><rect x="3" y="4" width="6" height="6" rx="2" fill="currentColor" stroke="none"/><path d="M12 6h9M12 9h6M3 15h18M3 19h13"/></svg><span class="lv-w">Words</span></button></div>`;
}

export function lvBind() {
  $$('[data-lv]').forEach(
    b =>
      (b.onclick = () => {
        if (!P) return;
        P.prefs = P.prefs || {};
        P.prefs.lview = b.dataset.lv;
        save(true);
        try {
          sfxPop && sfxPop();
        } catch (e) {}
        if (cur === 'dashboard') {
          chrome();
          R.dashboard();
        } else R.learn();
      }),
  );
  if (!lvSimple()) return;
  /* Simple look: Pip says what a picture is when the child points at it, since the words are hidden */
  $$('.lv-s [data-cu],.lv-s [data-go],.lv-s [data-kc],.lv-s [data-chest],.lv-s #treGo').forEach(el => {
    let t = 0;
    el.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      const l = el.getAttribute('aria-label') || el.textContent;
      clearTimeout(t);
      t = setTimeout(() => {
        try {
          if (P.prefs.voice) say(String(l).split('.')[0]);
        } catch (_) {}
      }, 500);
    });
    el.addEventListener('pointerleave', () => clearTimeout(t));
  });
}

/* Pictures mode: one big thing to tap, no reading needed. Every picture is spoken when tapped or pointed at (if voice is on). */
export const BACK_SVG =
  '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M17 8 5 20l12 12v-7.5h9.5a5.5 5.5 0 0 0 0-11H17z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>';

export const LVP_HAND =
  '<svg class="lpx-hand" width="58" height="58" viewBox="0 0 64 64" aria-hidden="true"><path d="M26 30V12a5 5 0 0110 0v14l12 3a6 6 0 014.6 6.9L50 50a8 8 0 01-8 6H32a8 8 0 01-6.3-3L14 38a4.6 4.6 0 016.8-6.2z" fill="#ffe0bd" stroke="#2b2b2b" stroke-width="3" stroke-linejoin="round"/></svg>';

function lvPicView(CATS, hosted) {
  set_RWNEW(rwSync());
  const c = curGet(),
    lvI = Math.max(0, CURR.indexOf(curLv())),
    lv = CURR[lvI],
    nx = curNext();
  const dots = lv.units
    .map(u => {
      const d = curUnitDone(u),
        now = u === nx;
      return `<i class="${d ? 'd' : now ? 'n' : ''}">${d ? JR_STAR : ''}</i>`;
    })
    .join('');
  const has = RW.filter(x => rwHas(x.id)).length;
  return `<section class="lpx" style="--lc:${lv.c}">
    ${
      hosted
        ? ''
        : `<div class="lpx-hero">
      <span class="lpx-pip" aria-hidden="true">${pip(170)}</span>
      ${
        nx
          ? `<button class="lpx-play" data-cu="${nx.id}" aria-label="${esc('Play: ' + nx.n)}">${ic('play', 64)}${LVP_HAND}</button>`
          : `<button class="lpx-play" data-go="learn-exam" aria-label="Test">${si('medal', 80)}${LVP_HAND}</button>`
      }
      ${nx ? `<button class="lpx-test" data-go="learn-exam" aria-label="Test">${si('medal', 54)}</button>` : ''}
    </div>`
    }
    <div class="lpx-dots" role="img" aria-label="${lv.units.filter(curUnitDone).length} of ${lv.units.length} done"><span class="lpx-cl" aria-hidden="true">${si(lv.e, 40)}</span>${dots}<span class="lpx-cl" aria-hidden="true">${si('medal', 34)}</span></div>
    <div class="lpx-grid">
      ${CATS.map(k => `<button class="lpx-t" style="--c:var(${k[3]})" data-kc="${k[0]}" aria-label="${esc(k[1])}">${ic(k[2], 70)}<span class="lv-cap" aria-hidden="true">${esc(tr(shortL(k[1])))}</span></button>`).join('')}
      ${hosted ? `<button class="lpx-t" style="--c:var(--sun)" data-go="learn-exam" aria-label="Test">${si('medal', 66)}<span class="lv-cap" aria-hidden="true">${'Test'}</span></button>` : ''}
      ${hosted ? '' : `<button class="lpx-t lpx-st" style="--c:var(--kb)" data-kc="story" aria-label="Story time"><span class="lpx-stc" aria-hidden="true">${bkScene(BOOKS[0].pages[0][0], BOOKS[0]).replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ')}</span><span class="lpx-ear" aria-hidden="true">${ic('vol', 24)}</span><span class="lv-cap" aria-hidden="true">${'Story time'}</span></button>`}
      <button class="lpx-t tr" style="--c:var(--sun)" id="treGo" aria-label="${esc('My treasures: ' + has)}">${RWI.chest}<span class="lpx-n" aria-hidden="true">${has}</span><span class="lv-cap" aria-hidden="true">${'My treasures'}</span></button>
    </div>
  </section>`;
}

function lvPicStory() {
  return `<div class="lpx-books">${BOOKS.map(s => `<button class="lpx-bk" data-go="learn-story-${s.id}" style="--bc:${s.c}" aria-label="${esc(s.title)}">${bkScene(s.pages[0][0], s)}<span class="lpx-ear" aria-hidden="true">${ic('vol', 26)}</span></button>`).join('')}</div>`;
}

/* In kid mode the lesson path is drawn inside the home page (#learnHost); elsewhere it fills the page */
const LT = () => $('#learnHost') || $('#page');

export let LH_GO = false;

function klTop() {
  const h = $('#learnHost');
  if (h) h.scrollIntoView({ behavior: 'smooth', block: 'start' });
  else window.scrollTo(0, 0);
}

function pageLearn(arg) {
  if (arg === 'exam') return curStart(null, true); /* the class test can be tried any time, even before every step is done */
  if (arg && arg.startsWith('cu-')) return curStart(arg.slice(3));
  if (arg && arg.startsWith('story-')) return storyStart(arg.slice(6));
  if (arg === 'quest') return questStart();
  if (arg && arg.startsWith('discover-')) return discoverStart(arg.slice(9));
  if (arg && arg.startsWith('grow-')) return growStart(arg.slice(5));
  if (arg && arg.startsWith('make-')) return mkStart(arg.slice(5));
  if (arg === 'practice') return practiceStart();
  if (GEN[arg]) return lessonStart(arg);
  if (!arg && session && P && !$('#learnHost')) {
    LH_GO = true;
    return go('dashboard');
  } /* one home page for kids and parents: lessons live on it */
  const items = klItems(),
    pick = klPick(items);
  const CATS = [
    ['grow', 'Feelings and life', 'smile', '--sun'],
    ['discover', 'Look and learn', 'book', '--coral'],
    ['create', 'Make and move', 'palette', '--brand2'],
    ['practice', 'Practice and play', 'star', '--kb'],
  ];
  const tile = x =>
    `<button class="kq-t" style="--c:var(${x.c})" data-go="${x.go}" aria-label="${esc(x.n + '. ' + x.d)}"><span class="kq-ic">${x.ico}</span><b>${esc(x.n)}</b><small class="kq-sh" aria-hidden="true">${esc(tr(shortL(x.n)))}</small>${x.lv ? `<span class="kq-lv" aria-hidden="true">${[1, 2, 3, 4].map(n => `<i class="${n <= x.lv ? 'on' : ''}"></i>`).join('')}</span>` : ''}</button>`;
  if (KLCAT === 'story' && lvSimple()) {
    LT().innerHTML = `<div class="wrap kl2 lv-s"><div class="kq-top"><button class="lpx-back" id="klBack" aria-label="Back">${BACK_SVG}</button></div>${lvPicStory()}</div>`;
    $('#klBack').onclick = () => {
      set_KLCAT(null);
      R.learn();
      klTop();
    };
    lvBind();
    return;
  }
  if (KLCAT === 'story') set_KLCAT(null);
  const cat = CATS.find(c => c[0] === KLCAT);
  if (cat) {
    LT().innerHTML = `<div class="wrap kl2${lvSimple() ? ' lv-s' : ''}"><div class="kq-top">${lvSimple() ? `<button class="lpx-back" id="klBack" aria-label="Back">${BACK_SVG}</button>` : `<button class="btn lg kq-back" id="klBack"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 22)}</span> Back</button>`}${lvSimple() ? `<span class="lpx-ct" style="--c:var(${cat[3]})" aria-hidden="true">${ic(cat[2], 40)}</span><b class="lpx-cth">${esc(tr(shortL(cat[1])))}</b>` : `<h2>${esc(cat[1])}</h2>`}</div><div class="kq-g kq-in">${items
      .filter(x => x.cat === cat[0])
      .map(tile)
      .join('')}</div></div>`;
    $('#klBack').onclick = () => {
      set_KLCAT(null);
      R.learn();
      klTop();
    };
    lvBind();
    return;
  }
  if (lvSimple()) {
    LT().innerHTML = `<div class="wrap kl2 lv-s">${$('#learnHost') ? '' : lvSwitch()}${lvPicView(CATS, !!$('#learnHost'))}</div>`;
    $$('[data-kc]').forEach(
      b =>
        (b.onclick = () => {
          set_KLCAT(b.dataset.kc);
          R.learn();
          klTop();
        }),
    );
    curBind();
    lvBind();
    return;
  }
  LT().innerHTML = `<div class="wrap kl2${lvSimple() ? ' lv-s' : ''}">${$('#learnHost') ? '' : lvSwitch()}${curView()}
   ${storyShelf()}
   <h3 class="kq-h">More to explore</h3>
   <div class="kq-cats">${CATS.map(c => `<button class="kq-cat" style="--c:var(${c[3]})" data-kc="${c[0]}"><span class="kq-ic">${ic(c[2], 46)}</span><b>${c[1]}</b><span class="kq-arr" aria-hidden="true">${ic('arrow', 24)}</span></button>`).join('')}</div></div>`;
  $$('[data-kc]').forEach(
    b =>
      (b.onclick = () => {
        set_KLCAT(b.dataset.kc);
        R.learn();
        klTop();
      }),
  );
  curBind();
  lvBind();
}

export function set_LH_GO(value) {
  return (LH_GO = value);
}

export function init() {
  R.learn = pageLearn;
}
