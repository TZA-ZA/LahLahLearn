/* How the app fits itself to a child. Parents pick what helps from a list, and nothing here names a condition. */
import { START_PLAN } from '../billing/prices.js';
import { P } from '../core/state.js';

/** [id, name, what the app does then]. The first five are kept in the child's profile, the others are ordinary settings. */
export const WAYS = [
  ['short', 'Short lessons', 'Fewer questions, then a break.'],
  ['plain', 'Short, plain sentences', 'Pip says exactly what he means.'],
  ['calm', 'A calm break early', 'The calm corner opens sooner when it gets too much.'],
  ['quiet', 'Quiet', 'Pip speaks only when somebody taps. No music.'],
  ['soft', 'Soft colours', 'Colours are less strong.'],
];

export const way = k => !!P && (P.ways || []).includes(k);

/** Pip reads to every child who cannot read sentences alone, except where it should be quiet. Parents can change it. */
export const readsAloud = p => p.read !== 'sent' && !(p.ways || []).includes('quiet');

/** The class a new child starts in. Parents see it and can choose another one. */
export const classFor = (read, age) => (read === 'sent' && age >= 6 ? 2 : read === 'sent' || read === 'words' ? 1 : 0);

/* questions in one lesson, by how many minutes a child likes to sit */
const QCOUNT = { 2: 3, 3: 4, 5: 5, 10: 8 };
export function qCount() {
  let n = QCOUNT[P && P.att] || 5;
  if (P && P.age === '3-4') n = Math.min(n, 3);
  if (way('short')) n = Math.min(n, 4);
  return n;
}

/** The longer questions of earlier versions said the same with other words. */
function waysFrom(p) {
  const t = p.traits || {},
    d = p.diffs || [],
    sens = t.sens || p.sens || [],
    any = (l, ...x) => (l || []).some(k => x.includes(k));
  const yes = {
    short: any(t.energy, 'restless', 'distracted', 'impulsive') || d.includes('adhd'),
    plain: any(d, 'autism', 'speech', 'hearing'),
    calm: any(t.react, 'tantrum', 'irritable', 'meltdown', 'hit'),
    quiet: sens.includes('sound'),
    soft: any(sens, 'light', 'busy'),
  };
  return WAYS.map(w => w[0]).filter(k => yes[k]);
}

/** Keeps only what the app uses. Older profiles lose the answers about behaviour, and what was concluded from them, for good. */
export function tidyProfile(p) {
  const prefs = p.prefs || (p.prefs = {});
  if (!p.ways) p.ways = waysFrom(p);
  if ((p.diffs || []).includes('dyslexia') && prefs.dys == null) prefs.dys = true;
  if (!p.comm && p.traits) p.comm = p.traits.comm;
  // earlier versions kept reading aloud off for everybody; the lessons are now made to be heard
  if ((p.vx || 0) < 2) prefs.voice = prefs.voice || readsAloud(p);
  if (p.names?.hero && !p.names.says && ['girl', 'boy'].includes(p.gender)) p.names.says = p.gender === 'girl' ? 'she' : 'he';
  for (const k of ['diffs', 'traits', 'sens', 'gender', 'time', 'tone', 'abc', 'words', 'sentence', 'world']) delete p[k];
  // the free week is gone: everything is free while we are building, so nobody is locked out by its end
  if (p.trial || p.trialEnded) p.plan = START_PLAN;
  delete p.trial;
  delete p.trialEnded;
  p.vx = 3;
  return p;
}
