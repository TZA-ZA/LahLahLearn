import { LANG, tr } from '../i18n/translate.js';

const NO_NET = /fetch|network|load failed|timeout|aborted/i,
  TECHNICAL = /function|relation|column|schema|violates|syntax|JWT/i;

/** What went wrong, in one English sentence a family can understand. Null when only a programmer could. */
export function plainError(e) {
  const m = String((e && e.message) ?? e ?? '').trim();
  if (!navigator.onLine || NO_NET.test(m)) return 'There is no internet connection right now.';
  // our own messages are written for people; anything else is not
  return /^[A-Z][^{}<>_]{3,120}$/.test(m) && !TECHNICAL.test(m) ? m : null;
}

/** The same in the language of the family, for the older pages. */
export function kindError(e) {
  const m = plainError(e),
    said = m && tr(m);
  if (said && (LANG === 'en' || said !== m)) return said;
  console.warn(e);
  return tr('Something went wrong. Please try again.');
}
