/* Opens and closes the calm corner, keeps the rest of the app still meanwhile, and writes down what helped. */
import { calmOpen, hush, setCalmOpen, unhush } from '../../app/calm/state.js';
import { nfyAdd } from '../../app/care/alerts.js';
import { firstName, progress, save, today } from '../kit/app';
import { mountIn } from '../kit/mount';
import { rested as helpersRest } from '../watch/bridge';
import type { Opening, Reason } from './bridge';
import { Corner, type Ending } from './Corner';
import { rested } from './watcher';

export interface CalmNote {
  t: number;
  auto: boolean;
  why: Reason[];
  /** how it ended */
  end: Ending;
  breaths: number;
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
  tired: 'sleepy eyes',
};

export function open({ auto = false, why = [] }: Opening): void {
  const g = progress();
  if (calmOpen || !g) return;
  setCalmOpen(true);
  document.documentElement.classList.add('fx-lock');
  // nothing behind the corner can be reached by the keyboard or a screen reader
  const behind = [...document.body.children].filter((x): x is HTMLElement => x instanceof HTMLElement && !x.inert);
  behind.forEach(x => (x.inert = true));
  hush();
  g.calm = ((g.calm as number | undefined) ?? 0) + 1;
  if (auto) (today() as { breaks: number }).breaks++;
  save();
  const before = document.activeElement as HTMLElement | null,
    name = firstName();
  if (auto && name) nfyAdd('upset', `${name} had a calm break. It started by itself${why[0] ? ' (' + SEEN[why[0]] + ')' : ''}.`);

  let over = false;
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
        document.documentElement.classList.remove('fx-lock');
        behind.forEach(x => (x.inert = false));
        const list = (g.calmLog as CalmNote[] | undefined) ?? [];
        g.calmLog = [{ t: Date.now(), auto, why, end, breaths }, ...list].slice(0, 30) as never;
        save();
        rested();
        helpersRest();
        before?.focus?.({ preventScroll: true });
        setTimeout(unhush, 300);
      }}
    />,
  );
}
