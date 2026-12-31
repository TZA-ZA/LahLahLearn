/* Two devices, one child. When a tablet was used without internet and a phone went on online, both copies hold
   learning that must not be lost. This puts them together, using the copy both started from (the base). */

export type J = null | boolean | number | string | J[] | { [k: string]: J };
type Obj = { [k: string]: J };

/** numbers that count things: what each device added is added up */
const COUNTS = new Set(['pts', 'lessons', 'calm', 'breaks', 'speaks', 'prac', 'gems', 'coins', 'bank', 'n', 'games', 'sprints']);
/** groups in which every number is a count */
const COUNT_GROUPS = new Set(['mins', 'st', 'focus', 'breath', 'focusN', 'upsetN', 'tiredN', 'today']);
/** records of one day or month: a newer day or month replaces the older one */
const PERIODS: Record<string, string> = { today: 'd', month: 'm', gm: 'm', sd: 'd', isl: 'd', ai: 'm', aiPrev: 'm' };
const LONGEST: Record<string, number> = { days: 60, nfy: 60 };

const isObj = (v: J | undefined): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v);
export const text = (v: J | undefined): string =>
  isObj(v)
    ? '{' +
      Object.keys(v)
        .sort()
        .map(k => k + ':' + text(v[k]))
        .join() +
      '}'
    : Array.isArray(v)
      ? '[' + v.map(text).join() + ']'
      : JSON.stringify(v) + '';
export const same = (a: J | undefined, b: J | undefined): boolean => a === b || text(a) === text(b);

/** a saved game kept as text inside the record */
const inside = (v: J | undefined): Obj | null => {
  if (typeof v !== 'string' || v[0] !== '{') return null;
  try {
    const o = JSON.parse(v) as J;
    return isObj(o) ? o : null;
  } catch {
    return null;
  }
};

function numbers(base: J | undefined, mine: number, theirs: number, name: string, counts: boolean): number {
  if (name === 'mastery') {
    const b = typeof base === 'number' ? base : Math.min(mine, theirs);
    return Math.max(0, Math.min(100, mine + theirs - b));
  }
  if (counts && typeof base === 'number') return Math.max(mine, theirs, mine + theirs - base);
  return Math.max(mine, theirs);
}

const idOf = (v: J): string => (isObj(v) && (typeof v.id === 'string' || typeof v.id === 'number') ? 'id:' + v.id : text(v));

function lists(base: J[] | null, mine: J[], theirs: J[], name: string, counts: boolean): J[] {
  if (counts && mine.length === theirs.length && [...mine, ...theirs].every(v => typeof v === 'number'))
    return mine.map((v, i) => numbers(base?.[i], v as number, theirs[i] as number, name, true));
  // a position or a colour is one value, although it is written as a list
  if ([...mine, ...theirs].some(v => typeof v === 'number')) return mine;
  const was = new Set((base ?? []).map(idOf)),
    hers = new Set(theirs.map(idOf)),
    his = new Set(mine.map(idOf));
  // something both knew and one of them removed stays removed
  const all = [...theirs.filter(v => his.has(idOf(v)) || !was.has(idOf(v))), ...mine.filter(v => !hers.has(idOf(v)) && !was.has(idOf(v)))];
  if (name === 'days') all.sort();
  return LONGEST[name] ? all.slice(-LONGEST[name]) : all;
}

function put(
  base: J | undefined,
  mine: J | undefined,
  theirs: J | undefined,
  name: string,
  counts: boolean,
  known: boolean,
): J | undefined {
  const isCount = counts || COUNTS.has(name) || name === 'mastery';
  if (!same(mine, theirs)) {
    if (base !== undefined && same(mine, base)) return theirs;
    if (base !== undefined && same(theirs, base)) return mine;
  }
  // both stand at 28 and both started at 27: that is one answer on each device, so 29
  else if (!known || !isCount || same(mine, base)) return mine;
  if (mine === undefined || mine === null) return theirs;
  if (theirs === undefined || theirs === null) return mine;

  const a = inside(mine),
    b = inside(theirs);
  if (a && b) return JSON.stringify(objects(inside(base) ?? {}, a, b, name, !!inside(base)));
  // a day that is new on both devices started at nought
  if (typeof mine === 'number' && typeof theirs === 'number')
    return numbers(known && isCount ? (base ?? 0) : base, mine, theirs, name, isCount);
  if (Array.isArray(mine) && Array.isArray(theirs))
    return lists(Array.isArray(base) ? base : known && counts ? mine.map(() => 0) : null, mine, theirs, name, counts);
  if (isObj(mine) && isObj(theirs)) {
    const day = PERIODS[name];
    if (day && mine[day] !== theirs[day]) return String(mine[day] ?? '') > String(theirs[day] ?? '') ? mine : theirs;
    const start = isObj(base) && (!day || base[day] === mine[day]) ? base : null;
    return objects(start ?? {}, mine, theirs, name, known, counts || COUNT_GROUPS.has(name));
  }
  if (typeof mine === 'boolean' && typeof theirs === 'boolean') return mine;
  // dates written as text: the later one
  if (typeof mine === 'string' && typeof theirs === 'string' && /^\d{4}-\d\d/.test(mine) && /^\d{4}-\d\d/.test(theirs))
    return mine > theirs ? mine : theirs;
  return mine;
}

function objects(base: Obj, mine: Obj, theirs: Obj, name: string, known: boolean, counts = false): Obj {
  const out: Obj = {};
  for (const k of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    // removed on one side and untouched on the other: it stays removed
    if (known && k in base && (!(k in mine) || !(k in theirs)) && same(base[k], k in mine ? mine[k] : theirs[k])) continue;
    const v = put(known ? base[k] : undefined, mine[k], theirs[k], name === 'mastery' ? 'mastery' : k, counts, known);
    if (v !== undefined) out[k] = v;
  }
  return out;
}

const back = (day: string): string => {
  const d = new Date(day + 'T12:00:00');
  d.setDate(d.getDate() - 1);
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};

/** Days in a row with at least five minutes of learning, up to the last one. */
function streak(g: Obj): number {
  const mins = isObj(g.mins) ? g.mins : {};
  let n = 0;
  for (let d = String(g.last || ''); d && Number(mins[d] ?? 0) >= 300; d = back(d)) n++;
  return n;
}

export function mergeProgress(base: Obj | null, mine: Obj, theirs: Obj): Obj {
  if (same(mine, theirs)) return mine;
  const out = objects(base ?? {}, mine, theirs, '', !!base);
  const last = String(out.last || '');
  out.streak = Math.max(streak(out), ...[mine, theirs].filter(g => g.last === last).map(g => Number(g.streak || 0)));
  out.best = Math.max(Number(mine.best || 0), Number(theirs.best || 0), out.streak);
  return out;
}

export const mergeProfile = (base: Obj | null, mine: Obj, theirs: Obj): Obj => objects(base ?? {}, mine, theirs, '', !!base);

/** The 3D Journey keeps its own save as text. */
export function mergeText(base: string, mine: string, theirs: string): string {
  const v = put(base, mine, theirs, 'journey', false, true);
  return typeof v === 'string' ? v : mine;
}
