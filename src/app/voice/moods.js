import { cur } from '../core/routes.js';
import { curArg, pipTalk, setPipTalk } from '../pip/config.js';
import { sayDevice, speakable } from './device.js';
import { sentences } from '../../features/kit/sentences';
import { wantLive } from '../../features/live/live';
import { mayTalk, pipCan, say } from './say.js';
import { moodOf } from '../../features/kit/mood';

/* the voice of the device speaks with feeling: every sentence has a mood that sets its pace, its height and how loud it is */
export let sayMood = null;

export let sayQ = null;

/* stories are read slower and softer than everyday talk */
export const storyVoice = () => {
  try {
    return cur === 'learn' && /^(story|make-story|grow-emo|read|world)/.test(curArg || '');
  } catch (e) {
    return false;
  }
};

/* Pip's chat voice is softer than lesson prompts so it never sounds loud */
export const sayVol = () => (storyVoice() ? 0.55 : pipTalk ? 0.6 : 0.85);

export const sayPace = () => (storyVoice() ? 0.8 : 1);

/* a breath after a calm sentence, hardly any after a cheer (milliseconds) */
export const PAUSE = { calm: 480, gentle: 320, care: 320, ask: 260, cheer: 170, wow: 170 };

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
    sayMood = moodOf(t, storyVoice());
    sayNext = () => setTimeout(step, PAUSE[sayMood] || 220);
    if (!mayTalk() || !sayDevice(t)) {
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
  /* the device voice reads sentence by sentence, so that a long text is never cut off */
  const chain = () => {
    sayNext = null;
    sayChain(sentences(t), done);
    return true;
  };
  if (!pipCan(t)) {
    wantLive();
    return void chain();
  }
  sayNext = done || null;
  if (say(t, null, chain)) return;
  sayNext = null;
  setPipTalk(0);
  if (done) done();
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
