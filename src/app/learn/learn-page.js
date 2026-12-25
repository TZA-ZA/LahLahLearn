import { go } from '../core/router.js';
import { R } from '../core/routes.js';
import { P } from '../core/state.js';

/* 'simple' = big pictures with short names, 'full' = pictures with a line of words. Chosen in Settings. */
export const lvSimple = () => !!(P && P.prefs && P.prefs.lview !== 'full');

/* every address that starts with #learn */
function pageLearn(arg) {
  if (!arg) return R.class('');
  if (arg === 'plan') return R.plan('');
  if (arg.startsWith('exam') || arg.startsWith('cu-')) return R.lesson(arg);
  if (['practice', 'num', 'read', 'pat', 'feel'].includes(arg)) return R.practice(arg);
  if (arg.startsWith('story-')) return go('learn-make-' + arg); /* links from before the stories moved */
  if (arg === 'quest') return R.quest('');
  if (arg.startsWith('discover-')) return R.look(arg.slice(9));
  if (arg.startsWith('grow-')) return R.grow(arg.slice(5));
  if (arg.startsWith('make-')) return R.make(arg.slice(5));
  return R.class('');
}

export function init() {
  R.learn = pageLearn;
}
