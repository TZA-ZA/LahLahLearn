import { lazyPage } from '../../features/kit/lazy';
import { go } from '../core/router.js';
import { drawStart } from './drawing.js';
import { writeStart } from './writing.js';

/* ===== Make and move: drawing, writing, stories, dances, move breaks and pretend play ===== */
const movesPage = lazyPage(() => import('../../features/moves/MovesPage')),
  storiesPage = lazyPage(() => import('../../features/stories/StoriesPage'));

export function mkStart(arg) {
  const [k, ...r] = arg.split('-'),
    id = r.join('-');
  if (k === 'draw') return drawStart();
  if (k === 'write') return writeStart(id);
  if (k === 'act' || k === 'dance' || k === 'move') return movesPage(arg);
  if (k === 'story') return storiesPage(id);
  go('learn');
}
