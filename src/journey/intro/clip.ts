/* A short film in a card, for the two big moments: the end of the Journey and the lost crown. */
import { MODE } from '../core/play-styles.js';

const file = (name: string, type: string): string => `../films/journey/${name}.${type}`;

/** A picture that turns into its film as soon as the film really runs. It stays a picture when the child wants a still screen. */
export function clip(name: 'win' | 'crown'): string {
  const still = MODE().fx < 0.2 || matchMedia('(prefers-reduced-motion: reduce)').matches,
    run = still ? '' : `<video src="${file(name, 'mp4')}" autoplay muted loop playsinline aria-hidden="true"></video>`;
  return `<div class="jfilm"><img src="${file(name, 'webp')}" alt="">${run}</div>`;
}
document.addEventListener('playing', e => (e.target as HTMLElement).classList.add('on'), true);
