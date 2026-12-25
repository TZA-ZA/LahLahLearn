/* Setting up a child: whom the questions are about, and what is saved at the end. The questions are in src/features/hello. */
import { KIDS, START_PLAN } from '../billing/prices.js';
import { clamp, lsSet } from '../core/dom.js';
import { newG, save } from '../core/progress.js';
import { go } from '../core/router.js';
import { G, P, setSession, set_G, set_P } from '../core/state.js';
import { applyA11y, setStyle, styleKey } from '../core/theme.js';
import { ageBand, kidNewId, kidPut, kidsAfterOb, kidsSync } from '../family/children.js';

export const OB = {
  /** somebody is answering the questions now */
  live: false,
  /** the child whose answers are changed, or null for a new one */
  old: null,
  /** another child for a family that has one */
  addKid: false,
  start(old) {
    this.live = true;
    this.old = old || null;
    go('onboard');
  },
  stop() {
    this.live = false;
    this.old = null;
    this.addKid = false;
  },
};

const START = {
  read: { pre: 15, letters: 35, words: 58, sent: 80 },
  num: { pre: 15, five: 35, ten: 58, add: 80 },
  talk: { speaks: 75, words: 50, cards: 30, point: 25, sign: 45 },
};

/** Saves the answers as a child of this family. */
export function saveChild(a) {
  const adding = OB.addKid,
    prev = P;
  if (adding && prev && prev.kid) {
    kidsSync();
    const c = KIDS && KIDS.list.find(k => k.id === prev.kid);
    if (c) c.style = styleKey();
    kidPut(prev.kid, prev, G);
  }
  const same = prev && !adding ? prev : {};
  set_P({
    ...same,
    v: 1,
    vx: 3,
    name: [a.first, a.last].filter(Boolean).join(' '),
    firstName: a.first,
    middleName: undefined,
    lastName: a.last,
    age: ageBand(a.age),
    ageN: a.age,
    ageYr: new Date().getFullYear(),
    read: a.read,
    num: a.num,
    cl: a.cl,
    comm: a.comm,
    ways: a.ways,
    att: a.ways.includes('short') ? 3 : 5,
    interests: a.loves,
    prefs: { ...same.prefs, ...a.prefs },
    plan: (prev && prev.plan) || START_PLAN,
    buddy: same.buddy || 'pip',
    kid: same.kid || kidNewId(),
  });
  if (prev && prev.trial) P.trial = prev.trial;
  const nudge = { '3-4': -10, '5-6': 0, '7-8': 8 }[P.age],
    from = {
      read: clamp(START.read[a.read] + nudge, 5, 95),
      num: clamp(START.num[a.num] + nudge, 5, 95),
      talk: START.talk[a.comm],
      att: 40,
    };
  if (!G || !same.kid) set_G(newG(from));
  // the class was changed by hand: the lessons follow
  if (G.cur && G.cur.lv !== a.cl) G.cur.lv = a.cl;
  setSession(true);
  lsSet('ll1.session', '1');
  if (a.ways.includes('quiet')) {
    lsSet('ll.music', '0');
    lsSet('lala_bgm', '0');
  }
  applyA11y();
  setStyle(a.style);
  kidsAfterOb();
  save(true);
}
