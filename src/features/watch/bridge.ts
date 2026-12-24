/* What the rest of the app needs from the helpers, without loading the camera code before somebody switches it on. */
import { progress, todayStr } from '../kit/app';
import type { Why } from './nudge';

type Helpers = typeof import('./helpers');
let loaded: Helpers | null = null;
/** helpers.ts says hello when it is loaded. */
export const ready = (h: Helpers): void => {
  loaded = h;
};

/** Stories and films wait while nobody is looking. Always false when the camera helper is off. */
export const lookingAway = (): boolean => loaded?.lookingAway() ?? false;
export const stopHelpers = (): void => loaded?.stopHelpers();
export const helperChip = (): void => loaded?.helperChip();
/** After a calm break everything starts fresh, and nothing asks again for ten minutes. */
export const quiet = { until: 0 };
export function rested(): void {
  quiet.until = Date.now() + 10 * 60_000;
  loaded?.rested();
}
export function nudge(why: Why): void {
  if (Date.now() < quiet.until) return;
  void import('./nudge').then(m => m.nudge(why)).catch(() => undefined);
}

type Days = Record<string, number[]>;
const today = (name: string): number[] | undefined => (progress()?.[name] as Days | undefined)?.[todayStr()];
export const focusPct = (): string => {
  const f = today('focus');
  return f && f[1]! > 10 ? Math.round((f[0]! / f[1]!) * 100) + '%' : '–';
};
export const restOffers = (): number =>
  (today('breath')?.[0] ?? 0) + ((progress()?.focusN as Record<string, number> | undefined)?.[todayStr()] ?? 0);
export const breathAvg = (): string => {
  const b = today('breath');
  return b?.[1] ? Math.round(b[2]! / b[1]) + ' /min' : '–';
};
