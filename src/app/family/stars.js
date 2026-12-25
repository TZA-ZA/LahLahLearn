import { TF } from '../account/onboarding.js';
import { setWrongRun, wrongRun } from '../calm/fox.js';
import { autoCalm } from '../calm/session.js';
import { budCheck } from '../core/buddy.js';
import { clamp, todayStr, yesterStr } from '../core/dom.js';
import { effStreak, monthPts, monthStr, save } from '../core/progress.js';
import { DB, G, P, mode } from '../core/state.js';
import { lbId } from './children.js';
import { tr } from '../i18n/translate.js';
import { comboHit } from '../learn/star-rush.js';

let LB = [];

let lbSub = null;

let lbT = 0;

export let lbRefresh = null;

export function lbStart() {
  if (mode !== 'cloud' || lbSub) return;
  try {
    lbSub = DB.collection('lb')
      .limit(200)
      .onSnapshot(
        s => {
          LB = s.docs.map(d => ({ id: d.id, ...d.data() }));
          if (lbRefresh) lbRefresh();
        },
        () => {
          lbSub = null;
        },
      );
  } catch (e) {}
}

export function lbPush() {
  if (mode !== 'cloud' || !P || !G) return;
  clearTimeout(lbT);
  lbT = setTimeout(async () => {
    try {
      const ref = DB.doc('lb/' + lbId());
      if (!P.prefs.lb) {
        await ref.delete();
        return;
      }
      await ref.set({
        /* never more than a first name */
        name: String(P.name || '')
          .trim()
          .split(/\s+/)[0],
        streak: G.streak,
        last: G.last,
        best: G.best,
        pts: G.pts,
        mpts: monthPts(),
        gmpts: gamePts(),
        mkey: monthStr(),
        ts: Date.now(),
      });
    } catch (e) {}
  }, 1800);
}

export function lbRows(kind) {
  let rows = (mode === 'cloud' ? LB : []).filter(e => e.name && e.id !== lbId());
  if (P && G && P.prefs.lb)
    rows = rows.concat([
      {
        id: lbId() || 'me',
        name: P.name,
        streak: G.streak,
        last: G.last,
        best: G.best,
        pts: G.pts,
        mpts: monthPts(),
        gmpts: gamePts(),
        mkey: monthStr(),
        me: true,
      },
    ]);
  const key =
    kind === 'games'
      ? e => (e.mkey === monthStr() ? e.gmpts || 0 : 0)
      : kind === 'month'
        ? e => (e.mkey === monthStr() ? e.mpts || 0 : 0)
        : kind === 'pts'
          ? e => e.pts || 0
          : e => effStreak(e);
  rows.sort((a, b) => key(b) - key(a) || (a.name > b.name ? 1 : -1));
  return rows.map((e, i) => ({ ...e, rank: i + 1, val: key(e) }));
}

export function gmAdd(p) {
  if (!G.gm || G.gm.m !== monthStr()) G.gm = { m: monthStr(), pts: 0 };
  G.gm.pts += p;
}

const gamePts = () => (G && G.gm && G.gm.m === monthStr() ? G.gm.pts : 0);

export function awardGame(p) {
  award(p);
  gmAdd(p);
}

/* Stars: one per reward, at most 5 a day from everything (lessons, games, My World, chests). */
const STAR_DAY = 5;

let lastStar = 0;

export const starsToday = () => (G && G.sd && G.sd.d === todayStr() ? G.sd.n : 0);

export function award(pts) {
  lastStar = 0;
  if (!(pts > 0)) return 0;
  const d = todayStr();
  if (!G.sd || G.sd.d !== d) G.sd = { d, n: 0 };
  if (G.sd.n >= STAR_DAY) return 0;
  G.sd.n++;
  lastStar = 1;
  G.pts += 1;
  budCheck();
  if (!G.month || G.month.m !== monthStr()) G.month = { m: monthStr(), pts: 0 };
  G.month.pts += 1;
  return 1;
}

export const starTxt = () =>
  lastStar
    ? tr('+1 star') + ' · ' + starsToday() + '/' + STAR_DAY + ' ' + tr('today')
    : starsToday() >= STAR_DAY
      ? tr('All 5 stars found today. More tomorrow!')
      : tr('Well done.');

/* Streak: a day only counts once the child has learned for at least 5 minutes in total that day. */
export const STREAK_SEC = 300;

export function streakCheck() {
  const d = todayStr();
  if (G.last === d || (G.mins[d] || 0) < STREAK_SEC) return false;
  G.streak = G.last === yesterStr() ? (G.streak || 0) + 1 : 1;
  G.last = d;
  G.best = Math.max(G.best || 0, G.streak);
  return true;
}

export function touchDay() {
  const d = todayStr();
  if (!G.days.includes(d)) {
    G.days.push(d);
    if (G.days.length > 60) G.days.shift();
  }
  streakCheck();
}

/* quiet: no confetti or messages on top of the page */
export function recordAnswer(skill, ok, quiet) {
  const m = G.mastery[skill] ?? 35,
    s = G.st[skill] || (G.st[skill] = [0, 0]);
  s[0]++;
  if (ok) s[1]++;
  G.mastery[skill] = clamp(ok ? m + (100 - m) * 0.12 : m - m * 0.04, 5, 99);
  if (ok) {
    award(10);
    setWrongRun(0);
  } else if (setWrongRun(wrongRun + 1) >= (TF().big ? 3 : 4)) {
    setWrongRun(0);
    setTimeout(() => autoCalm('wrong'), 1400);
  }
  touchDay();
  save();
  if (quiet) return;
  try {
    comboHit(ok);
  } catch (e) {}
}

export const plantCount = () => Math.floor(G.pts / 5);

export function setLbRefresh(value) {
  return (lbRefresh = value);
}
