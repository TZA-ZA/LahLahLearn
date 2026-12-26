/* Pieces every lesson, test and practice round is made of. */
import { type ReactNode, useEffect, useRef } from 'react';
import { pip } from '../../app/core/buddy.js';
import { qCount } from '../../app/family/ways.js';
import { starsToday } from '../../app/family/stars.js';
import { tr } from '../../app/i18n/translate.js';
import { RWI, rwKind } from '../../app/rewards/treasures.js';
import { child, chime, go, sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { Icon, useBusy } from '../kit/ui';
import { type Line, lineOf, read, stopSay } from '../kit/voice';
import { startCalm } from '../calm/bridge';
import type { Prize } from './classes';
import { Show } from './Show';
import type { Look, Make, T3, Task, Unit } from './types';

export type Stage = 'warm' | 'look' | 'play' | 'ask' | 'real';
export const STAGES: Record<Stage, string> = {
  warm: 'Warm up',
  look: 'Look',
  play: 'Together',
  ask: 'Your turn',
  real: 'At home',
};
/** said out loud when a new part starts, so the change is no surprise */
export const START: Record<Stage, T3> = {
  warm: ['Let us warm up.', 'Mari panaskan badan.', '先来热热身。'],
  look: ['Let us look together.', 'Mari tengok bersama.', '我们一起看一看。'],
  play: ['Let us do it together.', 'Mari buat bersama-sama.', '我们一起做。'],
  ask: ['Now it is your turn.', 'Sekarang giliran kamu.', '现在轮到你了。'],
  real: ['Something to do at home.', 'Sesuatu untuk dibuat di rumah.', '在家里做的事。'],
};
/** what is being asked, without the wrong answers */
const sameness = (x: Task): string =>
  JSON.stringify([
    x.k,
    x.q,
    x.show,
    'bins' in x ? x.bins : 'pairs' in x ? x.pairs[0]?.[0] : 'items' in x ? x.items.length : 'parts' in x ? x.parts : 0,
    'n' in x ? x.n : 'a' in x ? [x.a, x.b] : 'sen' in x ? x.sen : 'h' in x ? x.h : 0,
  ]);
/** Turns the recipes into tasks, without asking the same thing twice. */
export function cook(makes: Make[], had: Set<string> = new Set()): { make: Make; task: Task }[] {
  return makes.map(make => {
    let task = make();
    for (let i = 0; i < 8 && had.has(sameness(task)); i++) task = make();
    had.add(sameness(task));
    return { make, task };
  });
}
/** Children who tire quickly get a shorter lesson with the same parts. */
export const short = (): boolean => (qCount() as number) <= 3;

/** The picture for a lesson: from the rooms, a scene ("s:road") or a film ("f:drop-1"). */
export const picOf = (u: Unit): string =>
  u.pic.startsWith('s:')
    ? `assets/scenes/${u.pic.slice(2)}.webp`
    : u.pic.startsWith('f:')
      ? `films/books/${u.pic.slice(2)}.webp`
      : `assets/rooms/${u.pic}.webp`;

/** The page around a lesson, a test or practice: the way back, and one white card. */
export function Frame({ back, name, label, children }: { back: string; name: string; label: string; children: ReactNode }) {
  useBusy();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <div className="wrap stack le-wrap">
      <div>
        <button className="btn sm ghost" onClick={() => go(back)}>
          <Icon name="arrow" size={15} className="flip" /> {name}
        </button>
      </div>
      <section className="card le" aria-label={label}>
        {children}
      </section>
    </div>
  );
}

/** The top of the card: what this is, how far it is, and a calm break. */
export function Top({ name, at, of }: { name: string; at: number; of: number }) {
  return (
    <header className="le-top">
      <span className="chip">{name}</span>
      <span className="tc-dots" role="img" aria-label={t('{n} of {m}', { n: at + 1, m: of })}>
        {Array.from({ length: of }, (_, i) => (
          <i key={i} className={i <= at ? 'on' : ''} />
        ))}
      </span>
      <Rest />
    </header>
  );
}
/** A calm break is always one tap away. The lesson waits where it is. */
const Rest = () => (
  <button className="ibtn le-rest" onClick={startCalm} aria-label={t('Take a calm break')}>
    <Icon name="heart" size={20} />
  </button>
);

export function Card({
  card,
  art,
  first,
  onNext,
  onBack,
}: {
  card: { show?: Look; text: T3 };
  /** a picture that is not made from a Look */
  art?: ReactNode;
  first?: Line;
  onNext: () => void;
  onBack?: () => void;
}) {
  const quiet = useRef<() => void>(stopSay);
  const next = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    next.current?.focus({ preventScroll: true });
    if (child()?.prefs?.voice) quiet.current = read(first ? [first, card.text] : [card.text]);
    return () => quiet.current();
  }, [card, first]);
  return (
    <div className="le-look">
      <div className="tc-in">
        <div className={'tc-vis' + (art || card.show?.film || card.show?.scene ? ' wide' : '')} aria-hidden="true">
          {art ?? (card.show && <Show o={card.show} />)}
        </div>
        <div className="tc-txt">
          <h2 aria-live="polite">{lineOf(card.text)}</h2>
          <button className="btn sm ghost" onClick={() => (quiet.current = read([card.text], undefined, true))}>
            <Icon name="vol" size={16} /> {t('Hear it')}
          </button>
        </div>
      </div>
      <nav className="tc-nav">
        {onBack ? (
          <button className="btn" onClick={onBack}>
            <Icon name="arrow" size={18} className="flip" /> {t('Back')}
          </button>
        ) : (
          <span />
        )}
        <button ref={next} className="btn pri" onClick={onNext}>
          {t('Next')} <Icon name="arrow" size={18} />
        </button>
      </nav>
    </div>
  );
}

export function AtHome({ text, onDone }: { text: T3; onDone: () => void }) {
  useEffect(() => {
    if (child()?.prefs?.voice) return read([START.real, text]);
  }, [text]);
  return (
    <div className="le-look">
      <div className="tc-in">
        <div className="tc-vis" aria-hidden="true">
          <img src="assets/img/pip-wave.webp" alt="" width={300} height={300} className="le-friend" draggable={false} />
        </div>
        <div className="tc-txt">
          <h2>{t('Try this at home')}</h2>
          <p>{lineOf(text)}</p>
          <button className="btn sm ghost" onClick={() => read([text], undefined, true)}>
            <Icon name="vol" size={16} /> {t('Hear it')}
          </button>
        </div>
      </div>
      <nav className="tc-nav">
        <span />
        <button className="btn pri" onClick={onDone}>
          {t('I will try it')} <Icon name="arrow" size={18} />
        </button>
      </nav>
    </div>
  );
}

/** The last card: Pip says well done, today's stars, perhaps a prize, and where to go next. */
export function End({
  title,
  children,
  prize,
  buttons,
}: {
  title: string;
  children?: ReactNode;
  prize?: Prize | null;
  buttons: ReactNode;
}) {
  useEffect(() => {
    chime(5, true);
    sayIfOn(title);
    return stopSay;
  }, [title]);
  const n = starsToday();
  return (
    <div className="le-end">
      <div className="pipline">
        <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: pip(96) }} />
        <h2 className="say">{title}</h2>
      </div>
      {children}
      <div className="stars big" role="img" aria-label={t('{n} of 5 stars today', { n })}>
        {[0, 1, 2, 3, 4].map(i => (
          <i key={i} className={i < n ? 'on' : ''} style={{ animationDelay: i * 120 + 'ms' }} />
        ))}
      </div>
      {prize && (
        <div className="le-prize">
          <span dangerouslySetInnerHTML={{ __html: (RWI as Record<string, string>)[prize.id] ?? '' }} />
          <div>
            <b>{t('You won: {x}', { x: tr(prize.n) as string })}</b>
            <small>{tr(rwKind(prize)) as string}</small>
          </div>
        </div>
      )}
      <div className="row">{buttons}</div>
    </div>
  );
}
