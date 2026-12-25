import { R } from '../core/routes.js';
import { lazyPage } from '../../features/kit/lazy';
import { playGate, playLocked } from '../world/my-world.js';

const games = lazyPage(() => import('../../features/play3d/PlayPage')),
  island = lazyPage(() => import('./trail.js').then(m => ({ open: m.islandStart })));

export function init() {
  R.explore = arg => {
    if (arg !== 'island') return games(arg || '');
    return playLocked() ? playGate() : island('');
  };
}
