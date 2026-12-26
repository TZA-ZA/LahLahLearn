import { calmOpen } from '../calm/state.js';
import { toast } from '../core/dom.js';
import { tr } from '../i18n/translate.js';
import { setPipTalk } from '../pip/config.js';
import { sndMuted } from '../sound/music.js';
import { openVoice, recordingOf, sound } from '../../features/kit/recorded';
import { voxGet } from './config.js';
import { sayDevice, speakable, tongueOf, voiceFor } from './device.js';
import { pipSay, sayEnded, sayVol } from './moods.js';
import { haltOut, sayId, setSayAudio, stopSay, ttsAu } from './playback.js';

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

/* is this one of Pip's recorded lines? null: no. undefined: the list of recordings is still on its way */
export const pipHas = (text, tongue) => (voxGet().engine === 'kokoro' && (tongue || tongueOf(text)) === 'en' ? recordingOf(text) : null);

let turn = 0;

/* plays the recording. If it does not come, the voice of the device says the whole text instead */
function sayRecorded(text, ids, instead) {
  haltOut();
  const id = sayId,
    me = ++turn,
    au = ttsAu();
  setSayAudio(au);
  let over = false;
  const fall = () => {
    if (over || me !== turn || id !== sayId) return;
    over = true;
    instead();
  };
  const late = setTimeout(fall, 2600);
  (ids ? Promise.resolve(ids) : openVoice().then(() => recordingOf(text)))
    .then(x => (x ? sound(x) : null))
    .catch(() => null)
    .then(blob => {
      clearTimeout(late);
      if (over || me !== turn || id !== sayId) return;
      if (!blob) return fall();
      const url = URL.createObjectURL(blob);
      au.onplay = () => {
        setPipTalk(1);
        sayStarted = Date.now();
      };
      au.onended = () => {
        URL.revokeObjectURL(url);
        if (over || me !== turn) return;
        over = true;
        sayEnded();
      };
      au.onerror = fall;
      au.src = url;
      au.volume = sayVol();
      au.play().catch(fall);
    });
  return true;
}

/* may anything be said right now? Not when sounds are off, and a calm break silences everything except its own breathing cues */
export const mayTalk = () => Date.now() < sayForceUntil || (!sndMuted() && (!calmOpen || !!sayCalm));

/* tongue: 'en' for an English word inside another language. instead: how the device reads it when there is no recording */
export function say(text, tongue, instead) {
  if (!text || !mayTalk()) return false;
  const device = instead || (() => sayDevice(text, null, tongue)),
    ids = pipHas(text, tongue);
  if (ids !== null) return sayRecorded(text, ids, device);
  turn++;
  /* a service the family chose, with their own key */
  if (!['kokoro', 'device'].includes(voxGet().engine)) {
    import('./engines.js').then(m => m.voxSpeak(text, false, device)).catch(device);
    return true;
  }
  /* while building: which lines still need a recording (tools/voice) */
  if (import.meta.env.DEV && voxGet().engine === 'kokoro' && (tongue || tongueOf(text)) === 'en')
    (window.__unrecorded ??= new Set()).add(text);
  return device();
}

export function setSayCalm(value) {
  return (sayCalm = value);
}
export function setSayStarted(value) {
  return (sayStarted = value);
}
