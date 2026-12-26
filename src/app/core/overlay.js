/* The first version's sheet over the page (#overlay). */
import { $ } from './dom.js';
import { teardowns } from './routes.js';

/* a window belongs to the page it was opened on and goes with it, also with the browser's Back button */
export const withPage = shut => teardowns.push(shut);

export function overlayClose() {
  $('#overlay').innerHTML = '';
  document.removeEventListener('keydown', escKey, true);
}

export const escKey = e => {
  if (e.key !== 'Escape') return;
  e.preventDefault();
  e.stopPropagation();
  overlayClose();
};
