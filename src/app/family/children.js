import { OB } from '../account/onboarding.js';
import { KIDS, KID_MAX, set_KIDS } from '../billing/prices.js';
import { BUDDIES } from '../core/buddy.js';
import { lsDel, lsGet, lsSet, toast } from '../core/dom.js';
import { dpath, flush, normG, save } from '../core/progress.js';
import { go, kidMode } from '../core/router.js';
import { DB, G, P, UID, mode, set_G, set_P } from '../core/state.js';
import { applyA11y, setStyle, styleKey } from '../core/theme.js';
import { tr } from '../i18n/translate.js';
import { studyStop } from '../pip/focus.js';

/* Exact age: saved with the year it was given, so a child who was 3 in 2026 is 4 in 2027. The age band used by lessons follows it. */
function ageBand(n) {
  return n <= 4 ? '3-4' : n <= 6 ? '5-6' : '7-8';
}

/** Pip reads to every child who cannot read a sentence alone, except where sudden sounds are hard. Parents can change it. */
export const readsAloud = a => (a.sentence || (a.read === 'sent' ? 'yes' : 'no')) !== 'yes' && !(a.sens || []).includes('sound');

export function ageNow(p) {
  if (!p || !p.ageN) return null;
  const y = new Date().getFullYear();
  return p.ageN + Math.max(0, y - (p.ageYr || y));
}

export function ageSync(p) {
  const n = ageNow(p);
  if (n) {
    p.age = ageBand(n);
    if (p.traits) p.traits.age = p.age;
  }
  return p;
}

export function ageLabel(p) {
  const n = ageNow(p);
  return n ? 'Age ' + n : { '3-4': 'Age 3 to 4', '5-6': 'Age 5 to 6', '7-8': 'Age 7 to 8' }[p && p.age] || '';
}

export function ageOf(v) {
  return /^\d+$/.test(String(v || '')) ? ageBand(+v) : v;
}

export const kidNewId = () => 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const kidKey = id => 'll1.kid.' + id;

export const kidBud = k => (BUDDIES.some(b => b[0] === k) ? k : 'pip');

export const kidMeta = (p, g) => ({
  id: p.kid,
  name: p.name,
  age: p.age,
  ageN: p.ageN,
  ageYr: p.ageYr,
  gender: p.gender,
  buddy: p.buddy || 'pip',
  pts: (g && g.pts) || 0,
});

export const lbId = () => (!P || !P.kid || !KIDS || !KIDS.list.length || KIDS.list[0].id === P.kid ? UID : UID + '_' + P.kid);

export function kidsSync() {
  if (!KIDS || !P || !P.kid) return;
  const m = KIDS.list.find(k => k.id === P.kid);
  if (m) Object.assign(m, kidMeta(P, G));
}

export async function kidPut(id, p, g) {
  const snap = JSON.parse(JSON.stringify({ p, g }));
  lsSet(kidKey(id), JSON.stringify(snap));
  if (mode === 'cloud') {
    try {
      await DB.doc(dpath('kid_' + id)).set(snap);
    } catch (e) {}
  }
}

async function kidGet(id) {
  let snap = null;
  if (mode === 'cloud') {
    try {
      const d = await DB.doc(dpath('kid_' + id)).get();
      if (d.exists) snap = d.data();
    } catch (e) {}
  }
  if (!snap) {
    try {
      snap = JSON.parse(lsGet(kidKey(id)) || 'null');
    } catch (e) {}
  }
  return snap;
}

export async function kidDel(id) {
  lsDel(kidKey(id));
  if (mode === 'cloud') {
    try {
      await DB.doc(dpath('kid_' + id)).delete();
    } catch (e) {}
  }
}

async function kidsSave() {
  if (!KIDS) return;
  kidsSync();
  lsSet('ll1.kids', JSON.stringify(KIDS));
  if (mode === 'cloud') {
    try {
      await DB.doc(dpath('kids')).set(JSON.parse(JSON.stringify(KIDS)));
    } catch (e) {}
  }
}

export async function kidsLoad() {
  set_KIDS(null);
  if (mode === 'cloud') {
    try {
      const d = await DB.doc(dpath('kids')).get();
      if (d.exists) set_KIDS(d.data());
    } catch (e) {}
  }
  if (!KIDS) {
    try {
      set_KIDS(JSON.parse(lsGet('ll1.kids') || 'null'));
    } catch (e) {
      set_KIDS(null);
    }
  }
  if (!P) return;
  let fresh = false;
  if (!P.kid) {
    P.kid = kidNewId();
    fresh = true;
  }
  if (!KIDS || !Array.isArray(KIDS.list)) set_KIDS({ active: P.kid, list: [] });
  if (!KIDS.list.some(k => k.id === P.kid)) KIDS.list.unshift(kidMeta(P, G));
  KIDS.list = KIDS.list.slice(0, KID_MAX);
  KIDS.active = P.kid;
  await kidPut(P.kid, P, G);
  await kidsSave();
  if (fresh) save(true);
}

export function kidsAfterOb() {
  if (!KIDS) set_KIDS({ active: P.kid, list: [] });
  if (!KIDS.list.some(k => k.id === P.kid)) KIDS.list.push(kidMeta(P, G));
  KIDS.active = P.kid;
  kidPut(P.kid, P, G);
  kidsSave();
}

export async function kidSwitch(id, stay) {
  if (!KIDS || !P) return false;
  if (id === P.kid) {
    if (!stay) go('dashboard');
    return true;
  }
  const meta = KIDS.list.find(k => k.id === id);
  if (!meta) return false;
  const mine = KIDS.list.find(k => k.id === P.kid);
  if (mine) mine.style = styleKey();
  await flush();
  await kidPut(P.kid, P, G);
  const snap = await kidGet(id);
  if (!snap || !snap.p) {
    toast('Could not open that profile on this device.');
    return false;
  }
  try {
    studyStop();
  } catch (e) {}
  const plan = P.plan,
    trial = P.trial;
  set_P(snap.p);
  P.prefs = P.prefs || {};
  P.kid = id;
  P.plan = plan || 'free';
  if (trial) P.trial = trial;
  else delete P.trial;
  set_G(normG(snap.g || {}));
  KIDS.active = id;
  if (meta.style) setStyle(meta.style);
  lsSet('lala_buddy', P.buddy || 'pip');
  await kidsSave();
  save(true);
  await flush();
  applyA11y();
  if (!stay) {
    toast(P.name + ' is learning now');
    go('dashboard');
  }
  return true;
}

export function kidAdd() {
  if (KIDS && KIDS.list.length >= KID_MAX) {
    toast(tr('You have added the most children for one account (1 child plus 2 more).'));
    return;
  }
  if (kidMode()) {
    go('profile-kids');
    return;
  }
  OB.addKid = true;
  OB.start(null);
}

export async function kidRemove(id) {
  if (!KIDS || KIDS.list.length < 2) return;
  if (id === P.kid) {
    const other = KIDS.list.find(k => k.id !== id);
    if (!other || !(await kidSwitch(other.id, true))) return;
  }
  const gone = KIDS.list.find(k => k.id === id);
  KIDS.list = KIDS.list.filter(k => k.id !== id);
  await kidDel(id);
  if (mode === 'cloud') {
    try {
      await DB.doc('lb/' + UID + '_' + id).delete();
    } catch (e) {}
  }
  await kidsSave();
  toast((gone ? gone.name : 'Profile') + ' was removed');
}
