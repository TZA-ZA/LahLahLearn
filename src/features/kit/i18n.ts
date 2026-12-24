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

/** Is there a translation? Used by the tests. */
export const known = (text: string): boolean => words.has(text);

/* words every screen may need */
addWords({
  Back: ['Kembali', '返回'],
  Close: ['Tutup', '关闭'],
  Loading: ['Memuatkan', '加载中'],
  Picture: ['Gambar', '图片'],
  'Picture {n}': ['Gambar {n}', '图片 {n}'],
  'Try again': ['Cuba lagi', '再试一次'],
  'Something went wrong on this page.': ['Ada masalah pada halaman ini.', '这个页面出了点问题。'],
  'This page could not load.': ['Halaman ini tidak dapat dimuatkan.', '这个页面无法加载。'],
  'Check your internet connection, then try again.': [
    'Semak sambungan internet anda, kemudian cuba lagi.',
    '请检查网络连接，然后再试一次。',
  ],
  'Please log in to use this.': ['Sila log masuk untuk menggunakan ini.', '请先登录再使用。'],
  'There is no internet connection right now.': ['Tiada sambungan internet sekarang.', '现在没有网络连接。'],
  'That did not work. Please try again in a moment.': ['Itu tidak berjaya. Sila cuba sebentar lagi.', '没有成功，请稍后再试。'],
  'That is a lot at once. Please wait a little and try again.': [
    'Terlalu banyak sekali gus. Sila tunggu sebentar dan cuba lagi.',
    '操作太频繁了，请稍等一下再试。',
  ],
});

export const locale = (): string => ({ en: 'en-GB', ms: 'ms-MY', zh: 'zh-Hans' })[language()];
