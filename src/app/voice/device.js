import { LANG } from '../i18n/translate.js';
import { setPipTalk } from '../pip/config.js';
import { voxGet } from './config.js';
import { sayEnded, sayMood, sayPace, sayVol, storyVoice } from './moods.js';
import { sayId } from './playback.js';
import { setSayStarted } from './say.js';
import { moodOf, SPEAK } from '../../features/kit/mood';

/* Malay and Chinese words need a voice that speaks them. Indonesian voices read Malay well when a device has no Malay one. */
const TONGUE = { ms: [/^ms/i, /^id/i], zh: [/^(zh|cmn)[-_](Hans[-_])?CN/i, /^(zh|cmn)[-_](Hant[-_])?TW/i, /^(zh|cmn|yue)/i] };
export const tongueOf = text =>
  /[\u3400-\u9fff]/.test(text)
    ? 'zh'
    : LANG === 'ms' && !/\b(the|is|are|you|and|of|to|with|this|that|what|your)\b/i.test(text)
      ? 'ms'
      : 'en';
export function voiceFor(tongue) {
  if (tongue === 'en') return bestVoice();
  const vs = speechSynthesis.getVoices();
  for (const re of TONGUE[tongue]) {
    const fit = vs.filter(v => re.test(v.lang)).sort((a, b) => good(b) - good(a));
    if (fit.length) return fit[0];
  }
  return null;
}
const good = v => (v.localService ? 2 : 0) + (/natural|neural|premium|enhanced|siri/i.test(v.name) ? 3 : 0);

/* Pip should sound like a warm person, not a robot: pick the most natural English voice this device has
   (the Natural/Neural/Premium/Enhanced ones first), speak at an easy pace with a little lift, and never read emoji aloud. */
let BESTV = null;

export function bestVoice() {
  if (BESTV && speechSynthesis.getVoices().includes(BESTV)) return BESTV;
  const vs = speechSynthesis.getVoices().filter(v => /^en[-_]/i.test(v.lang) || v.lang === 'en');
  if (!vs.length) return null;
  const sc = v => {
    const n = v.name;
    let s = 0;
    if (v.localService) s += 45; /* online voices (like Chrome's Google voices) can fail silently, so voices on the device come first */
    if (/natural|neural/i.test(n)) s += 60;
    if (/premium|enhanced|siri/i.test(n)) s += 50;
    if (/^Google (US|UK) English/i.test(n)) s += 35;
    if (/Ava|Samantha|Allison|Susan|Joelle|Nicky|Zoe|Serena|Kate|Moira|Tessa|Karen|Aria|Jenny|Ana|Emma|Libby|Sonia|Michelle|Clara/i.test(n))
      s += 20;
    if (/en[-_](US|GB|AU)/i.test(v.lang)) s += 8;
    if (
      /compact|eloquence|espeak|robot|Fred|Albert|Zarvox|Trinoids|Bad News|Bells|Boing|Bubbles|Cellos|Wobble|Whisper|Junior|Ralph|Kathy|Organ|Hysterical/i.test(
        n,
      )
    )
      s -= 80;
    return s;
  };
  BESTV = vs.slice().sort((a, b) => sc(b) - sc(a))[0];
  return BESTV;
}

export const speakable = t =>
  String(t)
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}→←↑↓★●▲♥✓✔✦]/gu, ' ')
    .replace(/[_*#~`|<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

export function sayDevice(text, pref, speak) {
  if (!('speechSynthesis' in window)) return false;
  try {
    text = speakable(text);
    if (!text) return false;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    const how = SPEAK[sayMood || moodOf(text, storyVoice())];
    u.rate = how.rate * sayPace();
    u.pitch = how.pitch;
    u.volume = Math.min(1, sayVol() * how.loud);
    const want = pref || voxGet().device.voice;
    const tongue = speak || tongueOf(text);
    let v = want && tongue === 'en' ? speechSynthesis.getVoices().find(x => x.voiceURI === want || x.name === want) : null;
    if (!v) v = voiceFor(tongue);
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else if (tongue !== 'en') u.lang = tongue === 'zh' ? 'zh-CN' : 'ms-MY';
    u.onstart = () => {
      setPipTalk(1);
      setSayStarted(Date.now());
    };
    u.onend = () => sayEnded();
    u.onerror = e => {
      if (e && e.error === 'interrupted') return;
      sayEnded();
    };
    const id = sayId;
    try {
      speechSynthesis.resume();
    } catch (e) {}
    /* speak straight away when nothing else is talking, so it still counts as part of the tap (Safari needs that) */
    if (!speechSynthesis.speaking && !speechSynthesis.pending) speechSynthesis.speak(u);
    else {
      speechSynthesis.cancel();
      setTimeout(() => {
        if (id !== sayId) return;
        try {
          speechSynthesis.resume();
        } catch (e) {}
        speechSynthesis.speak(u);
      }, 80);
    }
    return true;
  } catch (e) {
    return false;
  }
}
