/* Decides when Safety watch and the calm helpers have to run. The code for them is only fetched when a family uses it. */
import { cur } from '../../app/core/routes.js';
import { child, kidMode } from '../kit/app';
import { comeBack, remembered } from './remember';
import type { SafetySettings } from './safety';

/** Pages where nobody is playing. */
const GROWN = [
  'auth',
  'onboard',
  'welcome',
  'care',
  'pricing',
  'school',
  'guides',
  'places',
  'chat',
  'profile',
  'helpers',
  'team',
  'privacy',
  'terms',
];
export const wanted = (): boolean =>
  !!child() && !!(child()!.safety as SafetySettings | undefined)?.on && kidMode() && !document.hidden && !GROWN.includes(cur);

let safety: typeof import('./safety') | null = null;
export const watching = (): boolean => !!safety?.watch.on;

export async function sync(): Promise<void> {
  if (!safety && !wanted()) return;
  safety ??= await import('./safety');
  safety.syncSafety();
}
/** New settings count at once. */
export async function settingsChanged(): Promise<void> {
  if (!safety && !wanted()) return;
  safety ??= await import('./safety');
  safety.newSettings();
}
/** the child whose helpers have come back already */
let back = '';
async function helpersAgain(): Promise<void> {
  const kid = child()?.kid;
  if (!kid || back === kid || !kidMode() || document.hidden || GROWN.includes(cur)) return;
  back = kid;
  if (!remembered(kid).length) return;
  const list = await comeBack(kid);
  if (!list.length) return;
  const h = await import('./helpers');
  if (child()?.kid === kid) for (const what of list) void h.start(what);
}
export function init(): void {
  setInterval(() => {
    void sync().catch(() => undefined);
    void helpersAgain().catch(() => undefined);
  }, 4000);
  document.addEventListener('visibilitychange', () => void sync().catch(() => undefined));
}
