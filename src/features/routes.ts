/* Every newer screen, fetched the first time it is opened. */
import { R } from '../app/core/routes.js';
import { PAGE_TITLE } from '../app/core/router.js';
import { lazyPage } from './kit/lazy';

const pages = R as Record<string, (arg: string) => void>;
const titles = PAGE_TITLE as Record<string, string>;

export function addRoutes(): void {
  pages.wardrobe = lazyPage(() => import('./wardrobe/WardrobePage'));
  titles.wardrobe = 'Dress up - LahLahLearn';
  pages.challenge = lazyPage(() => import('./challenge/ChallengePage'));
  titles.challenge = 'World challenge - LahLahLearn';
  pages.friends = lazyPage(() => import('./together/TogetherPage'));
  titles.friends = 'Play together - LahLahLearn';
  pages.clips = lazyPage(() => import('./clips/ClipsPage'));
  titles.clips = 'Clips - LahLahLearn';
}
