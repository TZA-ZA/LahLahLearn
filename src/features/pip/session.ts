/* The talk with Pip. It stays when a child opens another page and comes back, and is gone when the app is closed. */
import { useSyncExternalStore } from 'react';
import { nfyAdd } from '../../app/care/alerts.js';
import { child, firstName, language } from '../kit/app';
import { t } from '../kit/i18n';
import { think } from './brain';
import { ageOf, askHelper, helperReady, levelOf, likesOf, type Task } from './helper';
import { ANSWER, NOTE, worry } from './kind';
import { openLibrary } from './library';
import { line, recall, remember } from './memory';
import { type L, langOf, plain } from './text';
import { type Choice, type Kid, type Reply, type Talk, newTalk } from './types';

export interface Turn {
  id: number;
  r: 'me' | 'pip';
  t: string;
  choices?: Choice[];
  next?: string[];
  kind?: Reply['kind'] | 'worry';
  /** what Pip will remember from the words before */
  kept?: string;
  /** the answer to a game was right */
  glad?: boolean;
  /** came from the thinking helper */
  helped?: boolean;
}
interface State {
  turns: Turn[];
  busy: boolean;
  task: Task;
}
let state: State = { turns: [], busy: false, task: null },
  talk: Talk | null = null,
  who = '',
  n = 0;
const heard = new Set<() => void>();
const set = (s: Partial<State>): void => {
  state = { ...state, ...s };
  heard.forEach(f => f());
};
export const useTalk = (): State =>
  useSyncExternalStore(
    f => (heard.add(f), () => heard.delete(f)),
    () => state,
  );
export const appLang = (): L => ({ en: 0, ms: 1, zh: 2 })[language()] as L;
export const kidNow = (): Kid => ({ name: firstName(), age: ageOf(), likes: likesOf(), level: levelOf() });

/** A new talk for another child, or when the child wants to begin again. */
export function begin(fresh = false): void {
  const id = String(child()?.kid ?? 'guest') + language();
  if (!fresh && id === who && talk) return;
  who = id;
  talk = newTalk(appLang());
  set({ turns: [], busy: false, task: null });
}
const add = (turn: Omit<Turn, 'id'>): void => set({ turns: [...state.turns, { ...turn, id: ++n }].slice(-80) });
export const pipSays = (text: string, more: Partial<Turn> = {}): void => add({ r: 'pip', t: text, ...more });

/** letters without a meaning: busy fingers, or too much of everything */
const mash = (s: string): boolean =>
  /^(.)\1{4,}$/.test(s) || (/^[a-z]{7,}$/.test(s) && (!/[aeiou]/.test(s) || /asdf|qwer|zxcv|hjkl|jkl|sdfg/.test(s)));
const wait = (ms: number): Promise<void> => new Promise(r => setTimeout(r, ms));

export async function send(raw: string, shown = raw): Promise<void> {
  const text = raw.trim().slice(0, 400);
  if (!text || state.busy) return;
  talk ??= newTalk(appLang());
  const l = langOf(text, appLang()),
    care = worry(text);
  if (care) {
    add({ r: 'me', t: care === 'bad' ? '…' : shown });
    pipSays(ANSWER[care][l], { kind: 'worry' });
    talk = { ...talk, wait: null, tale: null, last: ANSWER[care][l] };
    if (care !== 'mean') nfyAdd('safety', t(NOTE[care], { name: String(child()?.name ?? '') }));
    return;
  }
  add({ r: 'me', t: shown });
  set({ busy: true });
  const started = Date.now();
  try {
    const kept = remember(text, l),
      note = kept ? line(kept, l) : undefined,
      known = kept ? null : recall(text, l);
    if (known) return pipSays(known, { kind: 'talk' });
    const book = await openLibrary(),
      s = plain(text),
      before = state.turns.slice(0, -1);
    const thought = mash(s)
      ? think(['help me calm down', 'tolong saya bertenang', '帮我冷静'][l]!, talk, l, kidNow(), book)
      : think(text, talk, appLang(), kidNow(), book, new Date(), state.task === 'homework' ? 'homework' : null);
    let { reply } = thought;
    let helped = false;
    // his own books come first; the helper is asked when they do not know
    const unsure = reply.kind === 'none' || (reply.kind === 'fact' && reply.sure < 0.62);
    if (unsure && s.length > 3) {
      // the same question again costs nothing: Pip still has the answer
      const at = before.findIndex((x, i) => x.r === 'me' && plain(x.t) === s && before[i + 1]?.helped);
      if (at >= 0) {
        reply = { kind: 'fact', sure: 1, text: before[at + 1]!.t, choices: before[at + 1]!.choices };
        helped = true;
      } else if (helperReady()) {
        const said = await askHelper(text, before, state.task);
        if (said) {
          reply = { kind: 'fact', sure: 1, text: said.text, choices: said.choices };
          helped = true;
        }
      }
    }
    talk = helped ? { ...thought.talk, wait: null, tale: null, last: reply.text } : thought.talk;
    // a moment to look up from the keyboard
    await wait(Math.max(0, 650 - (Date.now() - started)));
    pipSays(reply.text, {
      choices: reply.choices,
      next: reply.next,
      kind: reply.kind,
      kept: note,
      helped,
      glad: !!reply.right,
    });
  } catch {
    pipSays(t('My books did not open. Check the internet, and try again.'), { kind: 'none' });
  } finally {
    set({ busy: false });
  }
}
export const setTask = (task: Task): void => set({ task });
