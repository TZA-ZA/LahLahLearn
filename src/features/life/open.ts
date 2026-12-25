import { go } from '../kit/app';
import { mountPage } from '../kit/mount';
import { about } from './AboutPage';
import { lifePage } from './LifePage';
import { talkPage } from './TalkPage';

/** arg: "life", "life-teeth", "talk", "talk-hi", "int", or "emo-…" from old links */
export function open(arg: string): void {
  const [part, ...rest] = arg.split('-'),
    id = rest.join('-');
  if (part === 'emo') return go('learn-make-story-' + (id || 'feel'));
  if (part === 'int') return mountPage(about());
  if (part === 'talk') return mountPage(talkPage(id));
  mountPage(lifePage(part === 'life' ? id : ''));
}
