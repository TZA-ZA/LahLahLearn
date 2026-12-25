/* "Make and move": drawing, writing, stories, dances, move breaks and pretend play. */
import { go } from './kit/app';
import { lazyPage } from './kit/lazy';
import { mountPage } from './kit/mount';

const moves = lazyPage(() => import('./moves/MovesPage')),
  stories = lazyPage(() => import('./stories/StoriesPage')),
  draw = lazyPage(() => import('./draw/DrawPage').then(m => ({ open: (id: string) => mountPage(m.drawPage(id)) }))),
  write = lazyPage(() => import('./write/WritePage').then(m => ({ open: (id: string) => mountPage(m.writePage(id)) })));

/** arg: "draw", "draw-cat", "write-B", "story-…", "dance-…", "move-…" or "act-…" */
export function open(arg: string): void {
  const [part, ...rest] = arg.split('-'),
    id = rest.join('-');
  if (part === 'draw') return draw(id);
  if (part === 'write') return write(id);
  if (part === 'act' || part === 'dance' || part === 'move') return moves(arg);
  if (part === 'story') return stories(id);
  go('room-make');
}
