import { voxGet } from '../../app/voice/config.js';
import { LNG } from '../core/language.js';
import { S } from '../core/save.js';
import { speak } from '../sound/audio.js';
import { filmFile } from './film.js';

/* Pip tells the film. In English he was recorded with feeling, in the other languages the voice of the device reads. */
let au = null,
  going = false;
const boy = () => {
  try {
    return voxGet().kokoro.voice === 'am_puck';
  } catch (e) {
    return false;
  }
};
export function hush() {
  going = false;
  if (au) au.pause();
  try {
    speechSynthesis.cancel();
  } catch (e) {}
}
export function tell(words, name) {
  hush();
  if (!S.settings.voice) return;
  if (LNG() !== 'en') return void speak(words);
  going = true;
  au ??= new Audio();
  au.src = filmFile(`say/${boy() ? 'boy' : 'girl'}/${name}.mp3`);
  au.volume = 0.85;
  au.onerror = () => going && speak(words);
  // before the first tap a browser may refuse to make a sound. The words are on the screen
  au.play().catch(() => {});
}
/** The film stands still or goes on. */
export function waitTelling(still) {
  if (still) {
    if (au) au.pause();
    try {
      speechSynthesis.cancel();
    } catch (e) {}
  } else if (au && going && !au.ended) au.play().catch(() => {});
}
export const telling = () => !!au && !au.paused && !au.ended;
