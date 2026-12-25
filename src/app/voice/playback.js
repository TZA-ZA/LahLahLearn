import { setSayMood, setSayNext, setSayQ } from './moods.js';

export let sayId = 0;

export let sayAudio = null;

/* one audio player reused for every spoken line. Phones (Safari especially) only let a page play sound after a tap,
   so the first tap anywhere unlocks this player and the device voice, and later lines can play by themselves */
export let TTS_AU = null;

export const ttsAu = () => TTS_AU || (TTS_AU = new Audio());

const SILENT_WAV = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

export function haltOut() {
  try {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  } catch (e) {}
  if (sayAudio) {
    try {
      sayAudio.pause();
    } catch (e) {}
  }
}

export function stopSay() {
  sayId++;
  setSayQ(null);
  setSayNext(null);
  setSayMood(null);
  haltOut();
  sayAudio = null;
}

export function setSayAudio(value) {
  return (sayAudio = value);
}

export function init() {
  const un = () => {
    try {
      const a = ttsAu();
      if (!a.src || a.src === location.href) {
        a.src = SILENT_WAV;
        a.play()
          .then(() => a.pause())
          .catch(() => {});
      }
    } catch (e) {}
    try {
      if ('speechSynthesis' in window && !speechSynthesis.speaking) {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        speechSynthesis.speak(u);
      }
    } catch (e) {}
  };
  document.addEventListener('pointerdown', un, { once: true, capture: true });
  document.addEventListener('keydown', un, { once: true, capture: true });
}
