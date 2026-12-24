import { tr } from '../../app/i18n/translate.js';
import { language } from './app';

/** English text -> [Bahasa Melayu, Chinese]. Each feature adds its own words when it loads. */
export type Words = Record<string, readonly [string, string]>;

const words = new Map<string, readonly [string, string]>();

export function addWords(w: Words): void {
  for (const k in w) words.set(k, w[k]!);
}

/** Translate a sentence. `{name}` parts are filled in after translating, so word order can change per language. */
export function t(text: string, vars?: Record<string, string | number>): string {
  const l = language();
  let out = text;
  if (l !== 'en') {
    const w = words.get(text);
    out = w ? w[l === 'ms' ? 0 : 1] : (tr(text) as string);
  }
  if (vars) for (const k in vars) out = out.replaceAll(`{${k}}`, String(vars[k]));
  return out;
}

export const locale = (): string => ({ en: 'en-GB', ms: 'ms-MY', zh: 'zh-Hans' })[language()];
