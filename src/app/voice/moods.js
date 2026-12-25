import { cur } from '../core/routes.js';
import { curArg, pipTalk, setPipTalk } from '../pip/config.js';
import { speakable } from './device.js';
import { say } from './say.js';

/* Pip speaks with feeling: each sentence gets a mood (cheer, gentle, calm, question) that sets its pace and lift */
export const MOODS = {
  cheer: { speed: 1.06, rate: 1.02, pitch: 1.22 },
  gentle: { speed: 0.9, rate: 0.86, pitch: 1.05 },
  calm: { speed: 0.84, rate: 0.82, pitch: 1.0 },
  ask: { speed: 0.97, rate: 0.94, pitch: 1.18 },
  plain: { speed: 0.96, rate: 0.94, pitch: 1.12 },
};

function moodOf(t) {
  t = String(t || '');
  const l = t.toLowerCase();
  if (/breathe|slowly|rest|calm|quiet|take your time|close your eyes/.test(l)) return 'calm';
  if (/sorry|it is okay|it's okay|that is okay|sad|scared|worried|hard|hurt|tired|upset|not easy/.test(l)) return 'gentle';
  if (/!|hooray|yay|well done|great|amazing|wonderful|brilliant|love|happy|glad|lovely|fun|super|you did it|proud/.test(l)) return 'cheer';
  if (/\?$/.test(t.trim())) return 'ask';
  return 'plain';
}

export let sayMood = null;

export let sayQ = null;

/* stories are read slower and softer than everyday talk */
const storyVoice = () => {
  try {
    return cur === 'learn' && /^(story|make-story|grow-emo|read|world)/.test(curArg || '');
  } catch (e) {
    return false;
  }
};

/* Pip's chat voice is softer than lesson prompts so it never sounds loud */
export const sayVol = () => (storyVoice() ? 0.55 : pipTalk ? 0.6 : 0.85);

export const sayPace = () => (storyVoice() ? 0.8 : 1);

function sayChain(parts, done) {
  sayQ = { parts, i: 0 };
  const step = () => {
    if (!sayQ || sayQ.parts !== parts) return;
    if (sayQ.i >= parts.length) {
      sayQ = null;
      sayMood = null;
      setPipTalk(0);
      if (done) done();
      return;
    }
    const t = parts[sayQ.i++];
    sayMood = MOODS[moodOf(t)];
    sayNext = () => setTimeout(step, moodOf(t) === 'calm' ? 420 : 220);
    if (!say(t)) {
      sayNext = null;
      sayQ = null;
      sayMood = null;
      setPipTalk(0);
      if (done) done();
    }
  };
  step();
}

export let sayNext = null;

export function sayEnded() {
  const f = sayNext;
  sayNext = null;
  setPipTalk(0);
  if (f) f();
}

/* `done` is called after the last word, also on a device that cannot speak */
export function pipSay(text, done) {
  const t = speakable(String(text || ''));
  if (!t) {
    if (done) done();
    return;
  }
  setPipTalk(1);
  const parts = t.match(/[^.!?。！？]+[.!?。！？]+["'”]?|[^.!?。！？]+$/g) || [t];
  sayChain(parts.map(x => x.trim()).filter(Boolean), done);
}

export function setSayMood(value) {
  return (sayMood = value);
}
export function setSayQ(value) {
  return (sayQ = value);
}
export function setSayNext(value) {
  return (sayNext = value);
}
