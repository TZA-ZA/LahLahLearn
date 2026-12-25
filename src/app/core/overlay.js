/* The first version's sheet over the page (#overlay). */
import { $ } from './dom.js';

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
