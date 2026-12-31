/* What a child has in the city. It is kept on the device and, inside the app, with the child's other progress. */
import type { Dress } from '../people/crowd';

export const KEY = 'lahlah.city.v1';
export interface CitySave {
  v: 1;
  coins: number;
  bank: number;
  /** the day of the last interest */
  bankDay: string;
  /** lesson → best stars, 1 to 3 */
  lessons: Record<string, number>;
  /** skill for real life → best stars, 1 to 3 */
  skills: Record<string, number>;
  homes: string[];
  home: string;
  cars: { kind: string; paint: number }[];
  boats: string[];
  /** job → how often */
  jobs: Record<string, number>;
  dress: Dress | null;
  /** hints that were shown */
  seen: Record<string, 1>;
  set: {
    sound: number;
    voice: boolean;
    calm: boolean;
    pic: 'auto' | 'light' | 'normal' | 'beautiful' | 'cinema';
    day: 'move' | 'morning' | 'noon' | 'evening' | 'night';
    weather: 'change' | 'sun' | 'rain';
  };
  hour: number;
}
export const START_COINS = 100;
export const fresh = (): CitySave => ({
  v: 1,
  coins: START_COINS,
  bank: 0,
  bankDay: '',
  lessons: {},
  skills: {},
  homes: [],
  home: '',
  cars: [],
  boats: [],
  jobs: {},
  dress: null,
  seen: {},
  set: { sound: 0.7, voice: true, calm: false, pic: 'auto', day: 'move', weather: 'change' },
  hour: 9,
});
const num = (x: unknown, or: number, lo = 0, hi = 1e7): number =>
    typeof x === 'number' && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : or,
  words = (x: unknown): string[] =>
    Array.isArray(x) ? [...new Set(x.filter((y): y is string => typeof y === 'string' && y.length < 24))].slice(0, 40) : [],
  counts = (x: unknown, hi: number): Record<string, number> =>
    Object.fromEntries(
      Object.entries(x && typeof x === 'object' ? x : {})
        .filter(([k, v]) => k.length < 24 && typeof v === 'number')
        .slice(0, 60)
        .map(([k, v]) => [k, num(v, 0, 0, hi)]),
    );
/** Reads a save that may be old, broken or from another device. */
export function read(text: string | null): CitySave {
  const s = fresh();
  if (!text) return s;
  try {
    const o = JSON.parse(text) as Partial<CitySave>;
    if (!o || typeof o !== 'object') return s;
    s.coins = Math.round(num(o.coins, s.coins));
    s.bank = Math.round(num(o.bank, 0));
    s.bankDay = typeof o.bankDay === 'string' ? o.bankDay.slice(0, 10) : '';
    s.lessons = counts(o.lessons, 3);
    s.skills = counts(o.skills, 3);
    s.jobs = counts(o.jobs, 1e5);
    s.homes = words(o.homes);
    s.boats = words(o.boats);
    s.home = typeof o.home === 'string' && s.homes.includes(o.home) ? o.home : (s.homes[0] ?? '');
    s.cars = Array.isArray(o.cars)
      ? o.cars
          .filter(c => c && typeof c.kind === 'string')
          .slice(0, 20)
          .map(c => ({ kind: c.kind.slice(0, 12), paint: num(c.paint, 0, 0, 20) }))
      : [];
    if (o.dress && typeof o.dress === 'object' && Array.isArray(o.dress.skin)) s.dress = o.dress;
    s.seen = Object.fromEntries(
      Object.keys(o.seen ?? {})
        .slice(0, 60)
        .map(k => [k, 1 as const]),
    );
    if (o.set && typeof o.set === 'object')
      Object.assign(
        s.set,
        Object.fromEntries(Object.entries(o.set).filter(([k, v]) => k in s.set && typeof v === typeof s.set[k as keyof typeof s.set])),
      );
    s.hour = num(o.hour, 9, 0, 24);
  } catch {
    // a broken save starts again
  }
  return s;
}
/** Money in the bank grows a little every real day it stays there: one coin for every twenty. */
export function interest(s: CitySave, today: string): number {
  if (!s.bank || s.bankDay === today) {
    if (!s.bankDay) s.bankDay = today;
    return 0;
  }
  const days = s.bankDay ? Math.min(7, Math.max(1, Math.round((Date.parse(today) - Date.parse(s.bankDay)) / 864e5) || 1)) : 0;
  s.bankDay = today;
  const more = Math.min(200, Math.floor(s.bank / 20)) * days;
  s.bank += more;
  return more;
}
/** which licence opens what */
export const LICENCE = { car: 'drive', boat: 'sail', plane: 'fly' } as const;
export const may = (s: CitySave, what: keyof typeof LICENCE): boolean => (s.lessons[LICENCE[what]] ?? 0) > 0;
/** pay for a finished lesson: more the first time */
export const payFor = (stars: number, before: number): number => (before ? 5 * stars : 20 + 20 * stars);
