import { pictureOf, swapPictures } from '../../shared/pictures';
import { cur } from '../core/routes.js';

/* Emoji in lessons are swapped for soft 3D pictures, so lessons show pictures and not text symbols. */

/** The picture file for an emoji, or '' when there is none. */
export const pixOf = e => pictureOf(String(e));

const PIX_ROUTES = /^(learn|lesson|signs|world|explore-|study)/;

let pixMO = null;

export function pixWatch() {
  const pg = document.getElementById('page');
  if (!pg || pixMO) return;
  let q = false;
  pixMO = new MutationObserver(() => {
    if (q || !PIX_ROUTES.test(cur || '')) return;
    q = true;
    requestAnimationFrame(() => {
      q = false;
      try {
        swapPictures(pg);
      } catch (e) {}
    });
  });
  pixMO.observe(pg, { childList: true, subtree: true, characterData: true });
}
