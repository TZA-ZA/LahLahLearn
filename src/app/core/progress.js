import { KIDS, set_KIDS } from '../billing/prices.js';
import { CLOUD, cloudContext, cloudHelps, cloudInit, cloudWorks, famPick } from '../cloud/client.js';
import { cloudUseFamily } from '../cloud/storage.js';
import { wait } from '../../features/offline/keep';
import { $, lsDel, lsGet, lsSet, toast, todayStr, yesterStr } from './dom.js';
import { DB, G, P, UID, mode, setMode, setSession, set_G, set_P } from './state.js';
import { ageSync, kidDel, kidKey, kidsLoad, kidsSync, readsAloud } from '../family/children.js';
import { lbPush } from '../family/stars.js';

export const newG = m => ({
  v: 1,
  mastery: Object.assign({ read: 25, num: 25, pat: 35, feel: 40, know: 35, life: 35, att: 35, talk: 35 }, m || {}),
  st: {},
  pts: 0,
  streak: 0,
  best: 0,
  last: '',
  days: [],
  mins: {},
  today: { d: '', lessons: 0, games: 0, sprints: 0, breaks: 0 },
  lessons: 0,
  calm: 0,
  breaks: 0,
  speaks: 0,
  notes: '',
  gameBest: 0,
  month: { m: '', pts: 0 },
  gm: { m: '', pts: 0 },
  prac: 0,
  wd: {},
  focus: {},
  breath: {},
  focusN: {},
});

export function normG(g) {
  const b = newG();
  g = Object.assign(b, g);
  g.mastery = Object.assign(b.mastery, g.mastery);
  for (const k in g.mastery) if (!Number.isFinite(+g.mastery[k])) g.mastery[k] = 35;
  g.mins = g.mins || {};
  g.days = g.days || [];
  g.st = g.st || {};
  g.today = g.today || b.today;
  return g;
}

export const today = () => {
  if (G.today.d !== todayStr()) G.today = { d: todayStr(), lessons: 0, games: 0, sprints: 0, breaks: 0 };
  return G.today;
};

export const minsToday = () => Math.floor((G.mins[todayStr()] || 0) / 60);

export const monthStr = () => todayStr().slice(0, 7);

export const monthPts = () => (G && G.month && G.month.m === monthStr() ? G.month.pts : 0);

const daysLeft = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate() - d.getDate();
};

export const leftTxt = () => {
  const n = daysLeft();
  return n === 0 ? 'Last day' : n === 1 ? '1 day left' : n + ' days left';
};

export const effStreak = e => (e.last === todayStr() || e.last === yesterStr() ? e.streak || 0 : 0);

export const setSync = () => {
  const s = $('#syncState');
  if (!s) return;
  s.textContent = '';
  s.style.color = mode === 'cloud' ? 'var(--good)' : 'var(--warn)';
};

export async function initStore() {
  if (CLOUD.on) {
    if ((await cloudInit()) && CLOUD.user) {
      try {
        await cloudContext();
      } catch (e) {
        try {
          CLOUD.ctx = JSON.parse(lsGet('lll.ctx') || 'null');
          CLOUD.fam = famPick(CLOUD.ctx && CLOUD.ctx.memberships);
        } catch (_) {}
      }
      if (CLOUD.fam) cloudUseFamily();
      else if (cloudHelps().length || cloudWorks()) CLOUD.helperOnly = true;
    }
    setSync();
    return;
  }
  setSync();
}

export const dpath = n => 'data/users/' + UID + '/' + n;

export async function loadAll() {
  let p = null,
    g = null;
  if (mode === 'cloud') {
    try {
      const [a, b] = await Promise.all([DB.doc(dpath('profile')).get(), DB.doc(dpath('progress')).get()]);
      p = a.exists ? a.data() : null;
      g = b.exists ? b.data() : null;
    } catch (e) {
      setMode('local');
    }
  }
  if (mode === 'local' || (!p && !g)) {
    try {
      const lp = JSON.parse(lsGet('ll1.profile') || 'null'),
        lg = JSON.parse(lsGet('ll1.progress') || 'null');
      if (lp && (!p || mode === 'local')) {
        p = lp;
        g = lg;
      }
    } catch (e) {}
  }
  set_P(p ? JSON.parse(JSON.stringify(p)) : null);
  if (P) {
    ageSync(P);
    P.prefs = P.prefs || {};
    // earlier versions kept reading aloud off for everybody; the lessons are now made to be heard
    if ((P.vx || 0) < 2) {
      P.prefs.voice = P.prefs.voice || readsAloud(P);
      P.vx = 2;
    }
  }
  try {
    if (P && !lsGet('ll.style') && P.gender && P.gender !== 'na')
      document.documentElement.dataset.style = P.gender === 'girl' ? 'candy' : 'lagoon';
  } catch (e) {}
  set_G(P ? normG(g ? JSON.parse(JSON.stringify(g)) : {}) : null);
  setSession(lsGet('ll1.session') === '1' && !!P);
  setSync();
  await kidsLoad();
}

export let saveT = 0;

let saving = false;

let dirtyP = false;

let unsaved = false;

export function save(p = false) {
  if (p) dirtyP = true;
  unsaved = true;
  clearTimeout(saveT);
  saveT = setTimeout(flush, 700);
  lbPush();
}

function keepHere() {
  if (P) lsSet('ll1.profile', JSON.stringify(P));
  if (G) lsSet('ll1.progress', JSON.stringify(G));
  if (KIDS && P && P.kid) {
    kidsSync();
    lsSet('ll1.kids', JSON.stringify(KIDS));
    lsSet(kidKey(P.kid), JSON.stringify({ p: P, g: G }));
  }
}

/* the page may be closed before the next save: keep the last answers on this device first */
export function init() {
  const last = () => {
    if (!unsaved || CLOUD.readonly) return;
    keepHere();
    if (mode === 'cloud' && P && P.kid) {
      wait(P.kid, 'g');
      if (dirtyP) wait(P.kid, 'p');
    }
    clearTimeout(saveT);
    flush();
  };
  addEventListener('pagehide', last);
  document.addEventListener('visibilitychange', () => document.hidden && last());
}

export async function flush() {
  if (saving) {
    saveT = setTimeout(flush, 400);
    return;
  }
  saving = true;
  unsaved = false;
  const doP = dirtyP;
  dirtyP = false;
  try {
    keepHere();
    if (mode === 'cloud') {
      if (doP && P) await DB.doc(dpath('profile')).set(P);
      if (G) await DB.doc(dpath('progress')).set(G);
    } else if (P && P.kid && !CLOUD.readonly && lsGet('lll.owner')) {
      /* a family's device that could not reach the account: send it another time */
      wait(P.kid, 'g');
      if (doP) wait(P.kid, 'p');
    }
  } catch (e) {
    if (mode === 'cloud') {
      setMode('local');
      setSync();
      toast('Saved on this device only. Your account is read-only here.');
    }
  }
  saving = false;
}

export async function wipe() {
  try {
    if (mode === 'cloud') {
      await DB.doc(dpath('profile')).delete();
      await DB.doc(dpath('progress')).delete();
      await DB.doc('lb/' + UID).delete();
    }
  } catch (e) {}
  if (KIDS) {
    for (const k of KIDS.list) {
      await kidDel(k.id);
      if (mode === 'cloud') {
        try {
          await DB.doc('lb/' + UID + '_' + k.id).delete();
        } catch (e) {}
      }
    }
    if (mode === 'cloud') {
      try {
        await DB.doc(dpath('kids')).delete();
      } catch (e) {}
    }
  }
  ['ll1.profile', 'll1.progress', 'll1.session', 'll1.kids'].forEach(lsDel);
  set_P(null);
  set_G(null);
  set_KIDS(null);
  setSession(false);
}
