import { calmOpen } from '../billing/trial.js';
import { lsGet, toast } from '../core/dom.js';
import { tr } from '../i18n/translate.js';
import { setPipTalk } from '../pip/config.js';
import { sndMuted } from '../sound/music.js';
import { voxGet } from './config.js';
import { sayDevice, speakable, tongueOf, voiceFor } from './device.js';
import { voxSpeak } from './engines.js';
import { pipSay, sayEnded, sayMood, sayPace, sayVol } from './moods.js';
import { haltOut, sayId, setSayAudio, stopSay, ttsAu, vpkGet } from './playback.js';

export let sayCalm = 0;

let sayForceUntil = 0;

/* somebody asked to hear this, so it plays even when sounds are off */
export const allowSay = ms => (sayForceUntil = Date.now() + ms);

/* "Hear it" buttons: the child asked to hear it, so it plays even when sounds are muted, one sentence at a time so long text is never cut off */
export function hear(text) {
  text = String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/_{2,}/g, ' blank ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text) return false;
  if (!('speechSynthesis' in window) && !window.Audio) {
    toast(tr('Your device cannot read aloud here.'));
    return false;
  }
  stopSay();
  allowSay(text.length * 120 + 6000);
  try {
    speechSynthesis.resume();
  } catch (e) {}
  const t0 = Date.now(),
    id0 = sayId;
  pipSay(text);
  /* watchdog: if nothing has started playing after a moment, read it with the plainest device voice, and say so if even that fails */
  clearTimeout(hear.t);
  hear.t = setTimeout(() => {
    if (sayStarted >= t0 || sayId !== id0) return;
    try {
      stopSay();
      const u = new SpeechSynthesisUtterance(speakable(text));
      u.lang = { ms: 'ms-MY', zh: 'zh-CN' }[tongueOf(text)] || 'en-US';
      {
        const v = voiceFor(tongueOf(text));
        if (v) u.lang = (u.voice = v).lang;
      }
      u.rate = 0.95;
      u.volume = sayVol();
      u.onstart = () => {
        sayStarted = Date.now();
      };
      speechSynthesis.speak(u);
      setTimeout(() => {
        if (sayStarted < t0) toast(tr('No sound came out. Please check the volume, or pick a voice in Settings.'));
      }, 2500);
    } catch (e) {
      toast(tr('Your device cannot read aloud here.'));
    }
  }, 1600);
  return true;
}

export let sayStarted = 0;

/* tongue: 'en' for an English word inside another language */
export function say(text, tongue) {
  const forced = Date.now() < sayForceUntil;
  if (!text || (!forced && typeof sndMuted === 'function' && sndMuted())) return false;
  if (typeof calmOpen !== 'undefined' && calmOpen && !sayCalm && !forced)
    return false; /* a calm break silences everything except its own breathing cues */
  /* until a grown-up picks a voice in Settings, Pip uses the recorded natural voice for every line it has, and the best device voice for the rest */
  let chosen = false;
  try {
    chosen = !!(JSON.parse(lsGet('ll.voice') || '{}') || {}).engine;
  } catch (e) {}
  if (!chosen) {
    const pk = vpkGet('af_heart', text);
    if (pk) {
      haltOut();
      const id = sayId,
        au = ttsAu();
      au.src = pk;
      setSayAudio(au);
      au.volume = sayVol();
      au.playbackRate = au.defaultPlaybackRate = 1;
      {
        const sp = (sayMood ? sayMood.speed : 1) * sayPace();
        if (sp !== 1) {
          au.playbackRate = au.defaultPlaybackRate = sp;
          au.preservesPitch = true;
        }
      }
      au.onplay = () => {
        setPipTalk(1);
        sayStarted = Date.now();
      };
      let fell = false;
      const fall = () => {
        if (fell || id !== sayId) return;
        fell = true;
        sayDevice(text, null, tongue);
      };
      au.onended = () => {
        if (!fell) sayEnded();
      };
      au.onerror = fall;
      au.play().catch(fall);
      return true;
    }
    return sayDevice(text, null, tongue);
  }
  const eng = voxGet().engine;
  /* the free natural voice only speaks English */
  if (eng === 'device' || (eng === 'kokoro' && (tongue || tongueOf(text)) !== 'en')) return sayDevice(text, null, tongue);
  voxSpeak(text, false);
  return true;
}

export function setSayCalm(value) {
  return (sayCalm = value);
}
export function setSayStarted(value) {
  return (sayStarted = value);
}
