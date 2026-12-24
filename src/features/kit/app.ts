/* The doorway between the new React screens and the first version of the app (src/app). */
import { $, lsGet, lsSet, REDUCED, toast, todayStr } from '../../app/core/dom.js';
import { ic } from '../../app/core/icons.js';
import { save as saveApp, today } from '../../app/core/progress.js';
import { go, kidMode, setCareNext } from '../../app/core/router.js';
import * as state from '../../app/core/state.js';
import { award, gmAdd, recordAnswer, touchDay } from '../../app/family/stars.js';
import * as lang from '../../app/i18n/translate.js';
import { sfxStar } from '../../app/sound/effects.js';
import { hear, say } from '../../app/voice/say.js';

export type Lang = 'en' | 'ms' | 'zh';
export type Json = null | boolean | number | string | Json[] | { [k: string]: Json | undefined };

export interface Child {
  kid: string;
  name: string;
  firstName?: string;
  age: string;
  plan: 'free' | 'learn' | 'family';
  buddy: 'pip' | 'cloud' | 'fox';
  prefs: Record<string, unknown> & { voice?: boolean; lview?: 'words' | 'simple' };
  [k: string]: unknown;
}

export interface Progress {
  pts: number;
  lessons: number;
  streak: number;
  mastery: Record<string, number>;
  mins: Record<string, number>;
  /** hand signs the child can do, per sign language */
  sg?: Record<string, Record<string, number>>;
  /** what the buddy is wearing and what is in the wardrobe */
  wear?: { on: Record<string, string>; got: Record<string, number> };
  [k: string]: unknown;
}

export const child = (): Child | null => (state.session ? (state.P as Child | null) : null);
export const progress = (): Progress | null => state.G as Progress | null;
export const signedIn = (): boolean => !!state.session;
export const language = (): Lang => (lang.LANG as Lang) || 'en';
export const save = (withProfile = false): void => saveApp(withProfile);
export const firstName = (): string => {
  const c = child();
  return c ? (c.firstName || c.name || '').trim().split(/\s+/)[0] || '' : '';
};
export const store = {
  get<T>(key: string, fallback: T): T {
    try {
      const v = lsGet(key);
      return v == null ? fallback : (JSON.parse(v) as T);
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown): void {
    lsSet(key, JSON.stringify(value));
  },
};
/** Open a page that is only for grown-ups. In a child's view the PIN is asked first. */
export function goGrownUp(route: string): void {
  if (!signedIn() || !kidMode()) return go(route);
  setCareNext(route);
  go('care');
}
/** A small bell sound, higher for higher numbers. It follows the app's sound switch. */
export const chime = (n = 1, big = false): void => {
  try {
    sfxStar(n, big);
  } catch {
    /* no sound on this device */
  }
};
/** Read a sentence out loud by itself, only when the child has voice switched on. */
export const sayIfOn = (text: string): void => {
  if (child()?.prefs?.voice) say(text);
};
export const icon = (name: string, size = 20): string => ic(name, size) as string;

/** Keep a plain word on this device, for the first version of the app to read. */
export const lsSetPlain = (key: string, value: string): void => lsSet(key, value);

export { $, award, gmAdd, go, hear, kidMode, recordAnswer, REDUCED, say, toast, today, todayStr, touchDay };
