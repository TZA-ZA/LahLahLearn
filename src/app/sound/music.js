import { $, lsGet, lsSet } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { cur } from '../core/routes.js';
import { session } from '../core/state.js';
import { sfxPop } from './effects.js';
import { TTS_AU, stopSay } from '../voice/playback.js';

/* app music: plays after login, pauses on narration pages and in My World */
export let MUS = null;

let musRetry = false;

/* one switch that silences everything: voice, music, tap sounds. Used on the sign-up screens */
export const sndMuted = () => lsGet('ll.mute') === '1';

export function sndBtn() {
  const m = sndMuted();
  return `<button class="snd-tg" id="sndTg" type="button" aria-pressed="${!m}" aria-label="${m ? 'Sound is off. Tap to turn it on' : 'Sound is on. Tap to turn it off'}" title="${m ? 'Sound off' : 'Sound on'}">${ic(m ? 'volx' : 'vol', 22)}</button>`;
}

export function sndBind(onOn) {
  const b = $('#sndTg');
  if (!b) return;
  b.onclick = () => {
    const m = !sndMuted();
    lsSet('ll.mute', m ? '1' : '0');
    if (m) {
      try {
        stopSay();
      } catch (e) {}
      if (MUS) MUS.pause();
      if (BGM) BGM.pause();
    } else {
      try {
        sfxPop();
      } catch (e) {}
      try {
        musSync();
      } catch (e) {}
      if (onOn) onOn();
    }
    b.outerHTML = sndBtn();
    sndBind(onOn);
  };
}

export const musOn = () => lsGet('ll.music') !== '0' && !sndMuted();

const MUS_OFF_ROUTES = ['welcome', 'auth', 'onboard', 'pick', 'explore', 'learn', 'signs', 'talk', 'world', 'journey', 'city'];

function musEl() {
  if (MUS) return MUS;
  try {
    MUS = new Audio('audio/music.mp3');
    MUS.loop = true;
    MUS.volume = 0.55;
  } catch (e) {
    MUS = null;
  }
  return MUS;
}

export function musSync() {
  const want = !!session && !document.hidden && musOn() && !duckOn && !MUS_OFF_ROUTES.includes(cur);
  if (!want) {
    if (MUS && !MUS.paused) MUS.pause();
    return;
  }
  const a = musEl();
  if (!a || !a.paused) return;
  const pr = a.play();
  if (pr && pr.catch)
    pr.catch(() => {
      if (musRetry) return;
      musRetry = true;
      const f = () => {
        musRetry = false;
        removeEventListener('pointerdown', f);
        removeEventListener('keydown', f);
        musSync();
      };
      addEventListener('pointerdown', f);
      addEventListener('keydown', f);
    });
}

export let BGM = null;

export let bgmWanted = false;

export const bgmOn = () => lsGet('lala_bgm') !== '0' && !sndMuted();

export function bgmPlay() {
  bgmWanted = true;
  if (!BGM) {
    BGM = new Audio('audio/island.mp3');
    BGM.loop = true;
    BGM.volume = 0.45;
    BGM.preload = 'auto';
  }
  if (!bgmOn() || duckOn) return;
  const pr = BGM.play();
  if (pr && pr.catch)
    pr.catch(() => {
      const f = () => {
        if (bgmWanted && bgmOn() && BGM) BGM.play().catch(() => {});
      };
      addEventListener('pointerdown', f, { once: true });
      addEventListener('keydown', f, { once: true });
    });
}

export function bgmStop() {
  bgmWanted = false;
  if (BGM) {
    BGM.pause();
    setTimeout(() => {
      if (!bgmWanted && BGM) BGM.currentTime = 0;
    }, 400);
  }
}

/* One sound at a time. Background music steps aside while a voice, story, video or other sound is playing,
   and comes back a moment after it ends. Every media element that plays is noted so Audio objects outside the page count too. */
const MEDIA_SEEN = new Set();

let duckOn = false;

let duckT = 0;

let backUntil = 0;

/** The music makes room for a while, for example when the microphone helper thinks that it hears crying. */
export function stepBack(ms) {
  backUntil = Math.max(backUntil, Date.now() + ms);
}

function otherSound() {
  if (Date.now() < backUntil) return true;
  try {
    if (window.speechSynthesis && speechSynthesis.speaking) return true;
  } catch (e) {}
  for (const m of MEDIA_SEEN) {
    if (m === MUS || m === BGM) {
      MEDIA_SEEN.delete(m);
      continue;
    }
    if (!m.paused && !m.ended && !m.muted && m.volume > 0) return true;
    if (!m.isConnected && (m.paused || m.ended) && m !== TTS_AU) MEDIA_SEEN.delete(m);
  }
  for (const m of document.querySelectorAll('audio,video'))
    if (m !== MUS && m !== BGM && !m.paused && !m.ended && !m.muted && m.volume > 0) return true;
  return false;
}

function duckFade(a, on) {
  if (!a) return;
  clearInterval(a._fd);
  const base = a === BGM ? 0.45 : 0.55;
  if (on) {
    if (a.paused) return;
    a._duck = 1;
    a._fd = setInterval(() => {
      a.volume = Math.max(0, a.volume - 0.09);
      if (a.volume <= 0.01) {
        clearInterval(a._fd);
        a.pause();
        a.volume = base;
      }
    }, 30);
  } else {
    a.volume = 0;
    a._fd = setInterval(() => {
      a.volume = Math.min(base, a.volume + 0.03);
      if (a.volume >= base) clearInterval(a._fd);
    }, 40);
  }
}

export function init() {
  document.addEventListener('visibilitychange', musSync);
  document.addEventListener('visibilitychange', () => {
    if (!BGM) return;
    if (document.hidden) BGM.pause();
    else if (bgmWanted && bgmOn() && !duckOn) BGM.play().catch(() => {});
  });
  (() => {
    try {
      const op = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        try {
          if (this !== MUS && this !== BGM) MEDIA_SEEN.add(this);
        } catch (e) {}
        return op.apply(this, arguments);
      };
    } catch (e) {}
  })();
  setInterval(() => {
    let o = false;
    try {
      o = otherSound();
    } catch (e) {}
    if (o) {
      duckT = Date.now();
      if (!duckOn) {
        duckOn = true;
        duckFade(MUS, true);
        duckFade(BGM, true);
      }
    } else if (duckOn && Date.now() - duckT > 1200) {
      duckOn = false;
      try {
        if (MUS && MUS._duck) {
          MUS._duck = 0;
          musSync();
          if (!MUS.paused) duckFade(MUS, false);
        }
      } catch (e) {}
      try {
        if (BGM && BGM._duck) {
          BGM._duck = 0;
          if (bgmWanted && bgmOn() && BGM.paused) {
            BGM.play()
              .then(() => duckFade(BGM, false))
              .catch(() => {});
          }
        }
      } catch (e) {}
    }
  }, 250);
}
