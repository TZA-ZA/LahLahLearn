/* Which files belong together on a device. Used when the site is built, and by the page where a parent chooses what to keep. */

/** core: needed to open the app. learn: lessons, stories and both 3D worlds. The rest is chosen by a parent. */
export type Pack = 'core' | 'learn' | 'girl' | 'boy' | 'music' | 'camera' | 'signs-en' | 'signs-ms' | 'signs-zh' | 'signs-ta';

export interface FileList {
  /** the build */
  v: string;
  /** address → [mark of the contents, size in bytes, pack] */
  files: Record<string, [mark: string, size: number, pack: Pack]>;
}

/** Null: this file is never kept (the team's own page, pictures for other websites). */
export function packOf(path: string): Pack | null {
  if (/^(sw\.js|files\.json|admin\.html|robots\.txt|sitemap\.xml|llms\.txt|_|\.|404)/.test(path)) return null;
  if (/^assets\/(vendor\/|img\/share\.png)|\.map$|LICENSE|README/.test(path)) return null;
  const sign = /^signs\/(en|ms|zh|ta)\//.exec(path);
  if (sign) return `signs-${sign[1] as 'en'}`;
  if (/^signs\//.test(path)) return 'learn';
  if (/^audio\/voice\/af_/.test(path)) return 'girl';
  if (/^audio\/voice\/am_/.test(path)) return 'boy';
  if (/^audio\/island/.test(path)) return 'learn';
  if (/^audio\//.test(path)) return 'music';
  if (/^vision\//.test(path)) return /nosimd/.test(path) ? null : 'camera';
  if (/^journey\/|^app\/(journey|three)[.-]/.test(path)) return 'learn';
  if (/^app\/vision_bundle/.test(path)) return 'camera';
  if (/^assets\/img\/(world3d|journey)\.webp/.test(path)) return 'learn';
  if (/^(index\.html$|manifest|favicon|icon-|app-|app\/|assets\/(fonts|img|config\.js|partners\.json))/.test(path)) return 'core';
  return 'learn';
}

/** The address a page is asked for: folders without index.html, because some hosts send the long form somewhere else. */
export const addressOf = (path: string): string => path.replace(/(^|\/)index\.html$/, '$1');
/** The name a file is kept under. A changed file gets a new mark, so an old copy is never shown by mistake. */
export const keyOf = (path: string, mark: string): string => `${path}?k=${mark}`;
export const CACHE = 'lll-files';
export const LISTS = 'lll-lists';
