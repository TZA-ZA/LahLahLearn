/* Opens and closes the calm corner, keeps the rest of the app still meanwhile, and writes down what helped. */
import { calmOpen, hush, setCalmOpen, unhush } from '../../app/calm/state.js';
import { nfyAdd } from '../../app/care/alerts.js';
import { firstName, progress, save, today } from '../kit/app';
import { holdPage } from '../kit/layers';
import { mountIn } from '../kit/mount';
import { rested as helpersRest } from '../watch/bridge';
import type { Opening, Reason } from './bridge';
import { Corner, type Ending } from './Corner';
import { learn, type Sign, wasNeeded } from './signs';
import { change, rested, settings } from './watcher';

export interface CalmNote {
  t: number;
  auto: boolean;
  why: Reason[];
  /** how it ended */
  end: Ending;
  breaths: number;
  /** a parent's answer: was it needed? */
  ok?: boolean;
}
/** The last breaks, for the grown-ups. */
export const notes = (): CalmNote[] => (progress()?.calmLog as CalmNote[] | undefined) ?? [];

/** Said to the grown-ups: what was noticed, in plain words. */
export const SEEN: Record<Reason, string> = {
  switch: 'jumping quickly between pages',
  taps: 'fast taps on the screen',
  shake: 'the tablet was shaken',
  keys: 'many keys at once',
  scroll: 'scrolling up and down quickly',
  wrong: 'several wrong answers in a row',
  face: 'the camera helper saw an upset face',
  body: 'Safety watch saw signs in the body',
  breath: 'fast breathing',
  loud: 'loud sounds for a while',
  cry: 'the microphone helper heard crying',
  tired: 'sleepy eyes',
};

/** The signs that led to a break count more or less from now on. Tired eyes are not one of them. */
function teach(why: Reason[], good: boolean, weight = 1): void {
  const signs = why.filter((w): w is Sign => w !== 'tired');
  if (signs.length) change({ learned: learn(settings().learned ?? {}, signs, good, weight) });
}
/** A parent says whether a break that began by itself was needed. */
export function answer(n: CalmNote, ok: boolean): void {
  n.ok = ok;
  teach(n.why, ok, 2);
  save();
}

export function open({ auto = false, why = [] }: Opening): void {
  const g = progress();
  if (calmOpen || !g) return;
  setCalmOpen(true);
  const free = holdPage(),
    before = document.activeElement as HTMLElement | null;
  // nothing behind the corner can be reached by the keyboard or a screen reader
  const behind = [...document.body.children].filter((x): x is HTMLElement => x instanceof HTMLElement && !x.inert);
  behind.forEach(x => (x.inert = true));
  hush();
  g.calm = ((g.calm as number | undefined) ?? 0) + 1;
  if (auto) (today() as { breaks: number }).breaks++;
  save();
  const name = firstName();
  if (auto && name) nfyAdd('upset', `${name} had a calm break. It started by itself${why[0] ? ' (' + SEEN[why[0]] + ')' : ''}.`);

  let over = false;
  const began = performance.now();
  const close = mountIn(
    document.body,
    <Corner
      auto={auto}
      why={why}
      onEnd={(end, breaths) => {
        if (over) return;
        over = true;
        close();
        setCalmOpen(false);
        free();
        behind.forEach(x => (x.inert = false));
        const list = (g.calmLog as CalmNote[] | undefined) ?? [];
        g.calmLog = [{ t: Date.now(), auto, why, end, breaths }, ...list].slice(0, 30) as never;
        const right = auto ? wasNeeded(end, breaths, (performance.now() - began) / 1000) : null;
        if (right !== null) teach(why, right);
        save();
        rested();
        helpersRest();
        before?.focus?.({ preventScroll: true });
        setTimeout(unhush, 300);
      }}
    />,
  );
}
