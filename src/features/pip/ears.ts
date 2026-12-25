/* Speaking instead of typing. The browser turns speech into words; the sound is never kept by us. */
import { language } from '../kit/app';

interface SpeechEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
}
interface Speech {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
const Maker = (): (new () => Speech) | undefined => {
  const w = window as unknown as Record<string, new () => Speech>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};
export const hasEars = (): boolean => !!Maker();
export interface Ear {
  /** true: forget what was said */
  stop(drop?: boolean): void;
}
export function listen(on: { words: (w: string) => void; done: (w: string, why: 'ok' | 'silence' | 'blocked') => void }): Ear | null {
  const M = Maker();
  if (!M) return null;
  const r = new M();
  let words = '',
    why: 'ok' | 'silence' | 'blocked' = 'silence',
    over = false;
  const end = () => {
    if (over) return;
    over = true;
    window.clearTimeout(late);
    on.done(words.trim(), words.trim() ? 'ok' : why);
  };
  // nobody has to sit in front of an open microphone
  const late = window.setTimeout(() => r.stop(), 20_000);
  r.lang = { en: 'en-GB', ms: 'ms-MY', zh: 'zh-CN' }[language()];
  r.interimResults = true;
  r.continuous = false;
  r.onresult = e => {
    words = Array.from(e.results, x => x[0]!.transcript).join(' ');
    on.words(words);
  };
  r.onerror = e => {
    if (/not-allowed|service-not-allowed|audio-capture/.test(e.error)) why = 'blocked';
    if (e.error !== 'no-speech') window.setTimeout(end, 50);
  };
  r.onend = end;
  try {
    r.start();
  } catch {
    why = 'blocked';
    window.setTimeout(end, 0);
  }
  return {
    stop(drop = false) {
      if (drop) {
        over = true;
        window.clearTimeout(late);
        r.abort();
      } else r.stop();
    },
  };
}
