import heart from './data/af-heart.json';
import puck from './data/am-puck.json';
import { sayMood, sayNext, sayQ, setSayMood, setSayNext, setSayQ } from './moods.js';

/* ready-made recordings: every line is its own small mp3 in audio/voice/VOICE/, found through these two lists and downloaded only when it is spoken */
const VOICE_INDEX = { af_heart: heart, am_puck: puck };
const vpkLoad = v => VOICE_INDEX[v] || null;

export function vpkGet(v, text) {
  const ix = vpkLoad(v);
  if (!ix) return null;
  const e = ix[text.replace(/\s+/g, ' ').trim()];
  return e ? 'audio/voice/' + v + '/' + e[0] + '.mp3' : null;
}

export let sayId = 0;

export let sayAudio = null;

export let sayNote = 0;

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
  try {
    if ('speechSynthesis' in window) speechSynthesis.cancel();
  } catch (e) {}
  if (sayAudio) {
    try {
      sayAudio.pause();
    } catch (e) {}
    sayAudio = null;
  }
}

export function setSayId(value) {
  return (sayId = value);
}
export function setSayAudio(value) {
  return (sayAudio = value);
}
export function setSayNote(value) {
  return (sayNote = value);
}

export function init() {
  (() => {
    const un = () => {
      try {
        const a = ttsAu();
        if (!a.src || a.src === location.href) {
          a.src = SILENT_WAV;
          a.play()
            .then(() => {
              a.pause();
            })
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
  })();
}
