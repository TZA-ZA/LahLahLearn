import { go } from '../core/router.js';
import { R } from '../core/routes.js';
import { P } from '../core/state.js';
import { mkStart } from '../create/acts.js';
import { growStart } from '../grow/grow.js';
import { questStart } from '../quest/lantern-quest.js';
import { discoverStart } from './discover.js';

/* 'simple' = big pictures with short names, 'full' = pictures with a line of words. Chosen in Settings. */
export const lvSimple = () => !!(P && P.prefs && P.prefs.lview !== 'full');

export const BACK_SVG =
  '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path d="M17 8 5 20l12 12v-7.5h9.5a5.5 5.5 0 0 0 0-11H17z" fill="currentColor" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/></svg>';

/* every address that starts with #learn */
function pageLearn(arg) {
  if (!arg) return R.class('');
  if (arg === 'plan') return R.plan('');
  if (arg.startsWith('exam') || arg.startsWith('cu-')) return R.lesson(arg);
  if (['practice', 'num', 'read', 'pat', 'feel'].includes(arg)) return R.practice(arg);
  if (arg.startsWith('story-')) return go('learn-make-' + arg); /* links from before the stories moved */
  if (arg === 'quest') return questStart();
  if (arg.startsWith('discover-')) return discoverStart(arg.slice(9));
  if (arg.startsWith('grow-')) return growStart(arg.slice(5));
  if (arg.startsWith('make-')) return mkStart(arg.slice(5));
  return R.class('');
}

export function init() {
  R.learn = pageLearn;
}
