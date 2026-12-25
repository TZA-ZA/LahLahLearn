/* Pieces every lesson, test and practice round is made of. */
import { type ReactNode, useEffect, useRef } from 'react';
import { qCount } from '../../app/account/onboarding.js';
import { starsToday } from '../../app/family/stars.js';
import { tr } from '../../app/i18n/translate.js';
import { RWI, rwKind } from '../../app/rewards/treasures.js';
import { child, chime, go, sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { Icon } from '../kit/ui';
import { type Line, lineOf, read, stopSay } from '../kit/voice';
import { startCalm } from '../rooms/Rooms';
import type { Prize } from './classes';
import { Show } from './Show';
import type { Look, Make, T3, Task, Unit } from './types';

export type Stage = 'warm' | 'look' | 'play' | 'ask' | 'real';
export const STAGES: { id: Stage; icon: string; name: string }[] = [
  { id: 'warm', icon: 'sun', name: 'Warm up' },
  { id: 'look', icon: 'eye', name: 'Look' },
  { id: 'play', icon: 'hand', name: 'Together' },
  { id: 'ask', icon: 'star', name: 'Your turn' },
  { id: 'real', icon: 'home', name: 'At home' },
];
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

export function Top({ steps, at, back, onBack }: { steps: { in: Stage }[]; at: number; back: string; onBack?: () => void }) {
  const now = steps[at]!.in,
    parts = STAGES.filter(s => steps.some(x => x.in === s.id)),
    k = parts.findIndex(s => s.id === now);
  const mine = steps.map((x, i) => ({ x, i })).filter(o => o.x.in === now);
  return (
    <header className="le-top">
      <button className="fx-round" onClick={() => (onBack ? onBack() : go(back))} aria-label={t('My class')}>
        <Icon name="arrow" size={22} className="flip" />
      </button>
      <ol className="le-parts" aria-label={t('Parts of the lesson')}>
        {parts.map((s, i) => (
          <li
            key={s.id}
            className={i < k ? 'was' : i === k ? 'on' : ''}
            aria-current={i === k ? 'step' : undefined}
            style={i === k ? { ['--far' as string]: Math.round((mine.findIndex(o => o.i === at) / mine.length) * 100) + '%' } : undefined}
          >
            <Icon name={i < k ? 'check' : s.icon} size={20} />
            <b>{t(s.name)}</b>
            {i === k && mine.length > 1 && (
              <span className="le-dots" role="img" aria-label={t('{n} of {m}', { n: mine.findIndex(o => o.i === at) + 1, m: mine.length })}>
                {mine.map(o => (
                  <i key={o.i} className={o.i < at ? 'was' : o.i === at ? 'on' : ''} />
                ))}
              </span>
            )}
          </li>
        ))}
      </ol>
      <Rest />
    </header>
  );
}
/** A calm break is always one tap away. The lesson waits where it is. */
export const Rest = () => (
  <button className="fx-round le-rest" onClick={startCalm} aria-label={t('Take a calm break')}>
    <Icon name="heart" size={22} />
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
      <div className={'le-show' + (art || card.show?.film || card.show?.scene ? ' wide' : '')} aria-hidden="true">
        {art ?? (card.show && <Show o={card.show} />)}
      </div>
      <p aria-live="polite">{lineOf(card.text)}</p>
      <nav className="le-keys">
        <button className="fx-round" onClick={onBack} disabled={!onBack} aria-label={t('Back')}>
          <Icon name="arrow" size={24} className="flip" />
        </button>
        <button className="fx-round" onClick={() => (quiet.current = read([card.text], undefined, true))} aria-label={t('Hear it again')}>
          <Icon name="vol" size={24} />
        </button>
        <button ref={next} className="fx-round go" onClick={onNext} aria-label={t('Next')}>
          <Icon name="arrow" size={32} />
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
    <div className="le-look home">
      <img src="assets/img/pip-hello.webp" alt="" width={300} height={300} draggable={false} />
      <h1>{t('Try this at home')}</h1>
      <p>{lineOf(text)}</p>
      <nav className="le-keys">
        <button className="fx-round" onClick={() => read([text], undefined, true)} aria-label={t('Hear it again')}>
          <Icon name="vol" size={24} />
        </button>
        <button className="btn pri lg" onClick={onDone}>
          {t('I will try it')}
        </button>
      </nav>
    </div>
  );
}

export function End({
  pic,
  art,
  title,
  children,
  prize,
  buttons,
}: {
  pic?: string;
  /** a picture that is not a file */
  art?: ReactNode;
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
      <div className="le-badge">
        {art ?? <img src={pic} alt="" width={640} height={480} draggable={false} />}
        <i>
          <Icon name="check" size={34} />
        </i>
      </div>
      <h1>{title}</h1>
      {children}
      <p className="le-stars" role="img" aria-label={t('{n} of 5 stars today', { n })}>
        {[0, 1, 2, 3, 4].map(i => (
          <span key={i} className={i < n ? 'on' : ''} style={{ animationDelay: i * 90 + 'ms' }}>
            <Icon name="star" size={34} />
          </span>
        ))}
      </p>
      {prize && (
        <div className="le-prize">
          <span dangerouslySetInnerHTML={{ __html: (RWI as Record<string, string>)[prize.id] ?? '' }} />
          <div>
            <b>{t('You won: {x}', { x: tr(prize.n) as string })}</b>
            <small>{tr(rwKind(prize)) as string}</small>
          </div>
        </div>
      )}
      <nav className="le-keys">{buttons}</nav>
    </div>
  );
}
