/* Is a calm break open? Everything that moves, talks or plays asks this first. */
import { $$ } from '../core/dom.js';
import { BGM, bgmOn, bgmWanted } from '../sound/music.js';
import { stopSay } from '../voice/playback.js';

export let calmOpen = false;
export const setCalmOpen = value => (calmOpen = value);

/* every sound, film and reading waits while the calm break is open, and goes on after it */
let held = [];
const tell = on => dispatchEvent(new CustomEvent('ll:calm', { detail: { on } }));

export function hush() {
  held = [];
  stopSay();
  try {
    speechSynthesis.cancel();
  } catch (e) {}
  $$('audio,video').forEach(m => {
    if (m.paused) return;
    m.pause();
    held.push(m);
  });
  if (BGM && !BGM.paused) {
    BGM.pause();
    held.push('music');
  }
  tell(true);
}

export function unhush() {
  const list = held;
  held = [];
  list.forEach(m => {
    if (m === 'music') {
      if (bgmWanted && bgmOn() && BGM) BGM.play().catch(() => {});
    } else if (m.isConnected) m.play().catch(() => {});
  });
  tell(false);
}
