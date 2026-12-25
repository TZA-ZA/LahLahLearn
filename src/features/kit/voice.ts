/* Reading sentences out loud and knowing when they are finished. */
import { pipSay, setSayNext } from '../../app/voice/moods.js';
import { stopSay } from '../../app/voice/playback.js';
import { allowSay, say } from '../../app/voice/say.js';
import { child, language } from './app';
import { warm } from './recorded';

/** A sentence in [English, Bahasa Melayu, Chinese]. A plain string is an English word or sentence the child is learning. */
export type Line = string | readonly [string, string, string];
export const lineOf = (x: Line): string => (typeof x === 'string' ? x : x[{ en: 0, ms: 1, zh: 2 }[language()]]!);

/** Fetches the recordings of a lesson or a story while its first picture is looked at, where Pip reads aloud in English. */
export function voiceFor(pack: string): void {
  if (language() === 'en' && child()?.prefs.voice) warm(pack);
}

/** Says one sentence, then calls `done`. Returns a function that stops it. */
export function tell(text: string, done: () => void, english = false): () => void {
  let over = false;
  const end = () => {
    if (over) return;
    over = true;
    window.clearTimeout(late);
    done();
  };
  stopSay();
  const heard = say(text, english ? 'en' : undefined);
  // a device without a voice still moves on, after the time it takes to read the words
  const late = window.setTimeout(end, heard ? 5000 + text.length * 170 : 1600 + text.length * 60);
  if (heard) setSayNext(end);
  return () => {
    if (over) return;
    over = true;
    window.clearTimeout(late);
    stopSay();
  };
}

/** Pip's own voice for a talk: softer, sentence by sentence, each with its mood. */
export function pipTell(text: string, done: () => void, asked = false): () => void {
  let over = false;
  const end = () => {
    if (over) return;
    over = true;
    window.clearTimeout(late);
    done();
  };
  stopSay();
  if (asked) allowSay(6000 + text.length * 150);
  const late = window.setTimeout(end, 6000 + text.length * 190);
  pipSay(text, end);
  return () => {
    if (over) return;
    over = true;
    window.clearTimeout(late);
    stopSay();
  };
}

/** Says a few sentences one after another. `asked` is for a "Hear it" button, which also works when sounds are off. */
export function read(lines: Line[], done?: () => void, asked = false): () => void {
  let stop: (() => void) | null = null,
    wait = 0,
    i = 0;
  const list = lines.filter(x => lineOf(x).trim());
  if (asked) allowSay(4000 + list.reduce((n, x) => n + lineOf(x).length * 130 + 900, 0));
  const next = () => {
    const x = list[i++];
    if (x === undefined) return done?.();
    stop = tell(lineOf(x), () => (wait = window.setTimeout(next, 260)), typeof x === 'string');
  };
  next();
  return () => {
    window.clearTimeout(wait);
    stop?.();
  };
}
export { stopSay };
