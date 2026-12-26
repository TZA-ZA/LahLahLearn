/* The talk with Pip. It stays when a child opens another page and comes back, and is gone when the app is closed. */
import { useSyncExternalStore } from 'react';
import { nfyAdd } from '../../app/care/alerts.js';
import { aiModel } from '../../app/pip/credits.js';
import { child, firstName, language } from '../kit/app';
import { t } from '../kit/i18n';
import { family } from '../hurt/family';
import { type Act, after, CHOICES, first, OTHER, PAIN, PATIENCE, QUIET, silent, type Step, TEXT, URGENT } from '../hurt/matter';
import type { Outcome } from '../hurt/tell';
import { told } from '../hurt/words';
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
  /** the credits this answer used, and which model gave it */
  cost?: number;
  model?: string;
  /** somebody hurt the child: where the talk about it is */
  matter?: Step;
  /** the family knows, or will know when the internet is back */
  told?: Outcome;
  /** something hurts, and the child did not say where */
  nowhere?: boolean;
  /** the child can tell the family about it, or see who can help */
  offer?: Offer | 'help';
}
export interface Offer {
  kind: 'pain' | 'person';
  /** a part of the body, or who it was */
  detail: string;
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
export const look = (): State => state;
export const useTalk = (): State => useSyncExternalStore(f => (heard.add(f), () => heard.delete(f)), look);
export const appLang = (): L => ({ en: 0, ms: 1, zh: 2 })[language()] as L;
export const kidNow = (): Kid => ({ name: firstName(), age: ageOf(), likes: likesOf(), level: levelOf() });

/** A new talk for another child, or when the child wants to begin again. */
export function begin(fresh = false): void {
  const id = String(child()?.kid ?? 'guest') + language();
  if (!fresh && id === who && talk) return;
  who = id;
  talk = newTalk(appLang());
  about = null;
  set({ turns: [], busy: false, task: null });
}
const add = (turn: Omit<Turn, 'id'>): void => set({ turns: [...state.turns, { ...turn, id: ++n }].slice(-80) });
export const pipSays = (text: string, more: Partial<Turn> = {}): void => add({ r: 'pip', t: text, ...more });
export const childSays = (text: string): void => add({ r: 'me', t: text });

/* ---------- somebody hurt the child ---------- */
let about: { step: Step; detail: string; l: L } | null = null,
  waiting: ReturnType<typeof setTimeout> | undefined;
/** Pip says the words that belong to this step, with the answers that can be tapped. */
function matter(step: Step, detail: string, l: L): void {
  clearTimeout(waiting);
  about = { step, detail, l };
  pipSays(TEXT[step][l], {
    kind: 'worry',
    matter: step,
    choices: CHOICES[step]?.map(([act, img, words]) => ({ text: words[l], img: `assets/${img}.webp`, act })),
  });
  talk = { ...(talk ?? newTalk(appLang())), wait: null, tale: null, last: TEXT[step][l] };
  // a child who walks away has not said no
  if (silent(step) === 'tell') waiting = setTimeout(() => void tellThem(detail, l), PATIENCE);
}
async function tellThem(detail: string, l: L): Promise<void> {
  clearTimeout(waiting);
  const done = await family.tell('person', detail);
  matter(done === 'again' ? 'sent' : done, detail, l);
}
/** The child tapped an answer. */
export async function answer(act: Act, shown: string): Promise<void> {
  if (!about) return;
  const { step, detail, l } = about,
    next = after(step, act);
  if (!next) return;
  add({ r: 'me', t: shown });
  if (next === 'tell') return tellThem(detail, l);
  matter(next, act === 'child' || act === 'outside' ? act : detail, l);
}
/** What was typed instead of tapped: "my teacher", "no". */
function typed(text: string): Act | null {
  if (!about) return null;
  const s = plain(text);
  if (about.step === 'who') {
    const w = told(/\p{Script=Han}/u.test(text) ? `${text}打我` : `${s} hit me`);
    if (/^(?:i do not (?:want|know)|do not know|not telling|secret|tidak (?:mahu|nak|tahu)|不想说|不知道|不说)/.test(s)) return 'unsaid';
    if (w?.kind !== 'person' || w.who === 'unknown' || s.split(' ').length > 6) return null;
    return w.who === 'child' || w.who === 'outside' ? w.who : 'home';
  }
  if (about.step === 'offer' || about.step === 'ask') {
    if (/^(?:no|nope|nah|do not|not|never|please do not|jangan|tidak|不|别)/.test(s)) return 'no';
    if (/^(?:yes|yeah|yep|ok|okay|sure|please|ya|boleh|baik|好|可以|是|行)/.test(s)) return 'yes';
  }
  return null;
}
/** The child chose to tell the family about something small. */
export async function tellAbout(o: Offer): Promise<void> {
  const l = appLang(),
    done = await family.tell(o.kind, o.detail),
    step = done === 'again' ? 'sent' : done;
  pipSays(TEXT[step][l], { kind: 'worry', matter: step });
}
export const showHelp = (): void => matter('home', '', appLang());
/** Something in this talk is for the child only. */
export const secret = (): boolean => state.turns.some(x => (x.matter && QUIET.has(x.matter)) || x.offer === 'help');
/** Nothing of the talk stays on the screen. */
export function forget(): void {
  // an answer that is still awaited keeps its clock: the family is told if nobody says no
  begin(true);
}

/** letters without a meaning: busy fingers, or too much of everything */
const mash = (s: string): boolean =>
  /^(.)\1{4,}$/.test(s) || (/^[a-z]{7,}$/.test(s) && (!/[aeiou]/.test(s) || /asdf|qwer|zxcv|hjkl|jkl|sdfg/.test(s)));
const wait = (ms: number): Promise<void> => new Promise(r => setTimeout(r, ms));

export async function send(raw: string, shown = raw): Promise<void> {
  const text = raw.trim().slice(0, 400);
  if (!text || state.busy) return;
  talk ??= newTalk(appLang());
  const l = langOf(text, appLang()),
    care = worry(text),
    said = typed(text);
  if (said) return answer(said, shown);
  if (care === 'hurt') {
    add({ r: 'me', t: shown });
    pipSays(ANSWER.hurt[l], { kind: 'worry', told: await family.tell('words') });
    talk = { ...talk, wait: null, tale: null, last: ANSWER.hurt[l] };
    return;
  }
  // before the check for rude words: a child who tells what happened may need them
  const hurt = told(text);
  if (hurt?.kind === 'person' && !hurt.soft) {
    add({ r: 'me', t: shown });
    return matter(first(hurt.who!), hurt.who === 'unknown' ? '' : hurt.who!, l);
  }
  if (care && hurt?.kind !== 'pain') {
    add({ r: 'me', t: care === 'bad' ? '…' : shown });
    pipSays(ANSWER[care][l], { kind: 'worry' });
    talk = { ...talk, wait: null, tale: null, last: ANSWER[care][l] };
    if (care !== 'mean') nfyAdd('safety', t(NOTE[care], { name: String(child()?.name ?? '') }));
    return;
  }
  add({ r: 'me', t: shown });
  // whoever is hurt does not go on with a quiz or a story
  if (hurt) talk = { ...talk, wait: null, tale: null, open: null };
  const pain =
    hurt?.kind === 'pain' && !hurt.soft ? await family.tell('pain', hurt.other ? 'other' : (hurt.part ?? ''), !!hurt.urgent) : undefined;
  if (hurt?.urgent) {
    const words = (hurt.other ? OTHER : URGENT)[l];
    pipSays(words, { kind: 'worry', told: pain });
    talk = { ...talk, wait: null, tale: null, last: words };
    return;
  }
  const offer: Turn['offer'] = !hurt?.soft
    ? undefined
    : hurt.who === 'home'
      ? 'help'
      : {
          kind: hurt.kind,
          detail: hurt.kind === 'pain' ? (hurt.other ? 'other' : (hurt.part ?? '')) : hurt.who === 'unknown' ? '' : hurt.who!,
        };
  set({ busy: true });
  const started = Date.now();
  try {
    const kept = remember(text, l),
      note = kept ? line(kept, l) : undefined,
      known = kept ? null : recall(text, l);
    if (known && !hurt) return pipSays(known, { kind: 'talk' });
    const book = await openLibrary(),
      s = plain(text),
      before = state.turns.slice(0, -1);
    const thought = mash(s)
      ? think(['help me calm down', 'tolong saya bertenang', '帮我冷静'][l]!, talk, l, kidNow(), book)
      : think(text, talk, appLang(), kidNow(), book, new Date(), state.task === 'homework' ? 'homework' : null);
    let { reply } = thought;
    let helped = false,
      cost = 0;
    // his own books come first; the helper is asked when they do not know
    const unsure = reply.kind === 'none' || (reply.kind === 'fact' && reply.sure < 0.62);
    if (unsure && hurt?.kind === 'pain') reply = { kind: 'calm', sure: 1, text: PAIN[l] };
    else if (unsure && s.length > 3) {
      // the same question again costs nothing: Pip still has the answer
      const at = before.findIndex((x, i) => x.r === 'me' && plain(x.t) === s && before[i + 1]?.helped);
      if (at >= 0) {
        reply = { kind: 'fact', sure: 1, text: before[at + 1]!.t, choices: before[at + 1]!.choices };
        helped = true;
      } else if (helperReady()) {
        const said = await askHelper(text, before, state.task);
        if (said?.hurt === 'pain') return pipSays(PAIN[l], { kind: 'calm', told: await family.tell('pain') });
        if (said?.hurt) return matter(first(said.hurt), said.hurt === 'unknown' ? '' : said.hurt, l);
        if (said) {
          reply = { kind: 'fact', sure: 1, text: said.text, choices: said.choices };
          helped = true;
          cost = said.cost ?? 0;
        }
      }
    }
    talk = helped ? { ...thought.talk, wait: null, tale: null, last: reply.text } : thought.talk;
    // a moment to look up from the keyboard
    await wait(Math.max(0, 650 - (Date.now() - started)));
    pipSays(reply.text, {
      choices: reply.choices,
      // somebody who is hurt does not need a quiz
      next: hurt?.kind === 'pain' ? reply.next?.slice(0, 1) : reply.next,
      kind: reply.kind,
      kept: note,
      helped,
      cost,
      model: cost ? (aiModel() as { name: string }).name : undefined,
      glad: !!reply.right,
      told: pain,
      nowhere: hurt?.kind === 'pain' && !hurt.part && !hurt.other,
      offer,
    });
  } catch {
    pipSays(t('My books did not open. Check the internet, and try again.'), { kind: 'none' });
  } finally {
    set({ busy: false });
  }
}
export const setTask = (task: Task): void => set({ task });
