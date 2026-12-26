/* Dance, move breaks and pretend play: the list on the chalkboard page, and one page to do each of them on. */
import { useCallback, useEffect, useState } from 'react';
import { growDone, growMark } from '../../app/grow/marks.js';
import { starTxt } from '../../app/family/stars.js';
import { chime, go, save, sayIfOn, touchDay } from '../kit/app';
import { Board, INK, nextOf, Tickets, type Ticket } from '../kit/board';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Icon } from '../kit/ui';
import { ACTS, coverOf, DANCES, FEELS, friendOf, type Kind, MOVES, type Routine, routine, say3 } from './data';
import './moves.css';
import { Player } from './Player';
import './strings';

const LISTS: Record<Kind, Routine[]> = { dance: DANCES, move: MOVES, act: ACTS };
const done = (kind: Kind, r: Routine): boolean => !!growDone('mk', kind + r.id);
/** what the chalkboard says, always the same on the list and on the page of one of them */
const board = (kind: Kind) =>
  ({
    dance: { title: t('Dance'), over: t('Make and move'), ink: INK.coral, sub: t('Follow the moves. Move your body with a friend.') },
    move: {
      title: t('Move breaks'),
      over: t('Make and move'),
      ink: INK.green,
      sub: t('Watch the video, then copy the move. Good for calm, focus, balance and strength.'),
    },
    act: { title: t('Act it out'), over: t('Make and move'), ink: INK.sun, sub: t('Pretend and play. Take your time.') },
  })[kind];

function List({ kind }: { kind: 'dance' | 'move' }) {
  const list: Ticket[] = LISTS[kind].map(r => ({
    id: r.id,
    name: say3(r.name),
    sub:
      kind === 'dance'
        ? `${t('Dance')} · ${t('{n} moves', { n: r.steps.length })}`
        : `${say3(FEELS.find(f => f.id === r.feel)?.name ?? FEELS[0]!.name)} · ${t('{n} steps', { n: r.steps.length })}`,
    done: done(kind, r),
    to: `learn-make-${kind}-${r.id}`,
  }));
  return (
    <Board {...board(kind)} back="learn" done={list.filter(x => x.done).length} total={list.length} start={nextOf(list)?.to}>
      <Tickets list={list} />
    </Board>
  );
}

function One({ r, kind }: { r: Routine; kind: 'dance' | 'move' }) {
  const [end, setEnd] = useState<{ first: boolean } | null>(null);
  const [round, setRound] = useState(0);
  const list = LISTS[kind],
    next = list[(list.indexOf(r) + 1) % list.length]!;
  const great = kind === 'dance' ? t('What a great dancer!') : t('Great moving!');
  const finish = useCallback(() => {
    const first = !!growMark('mk', kind + r.id, 4);
    touchDay();
    save();
    chime(5, true);
    sayIfOn(great);
    setEnd({ first });
  }, [great, kind, r]);
  const { sub, over, ink } = board(kind);
  return (
    <Board title={say3(r.name)} over={over} sub={sub} ink={ink} back={`learn-make-${kind}`} slim>
      <Player key={round} routine={r} over={!!end} onDone={finish} />
      {end && (
        <div className="card stack mv-after">
          <div className="fb" role="status">
            <strong>{great}</strong>
            <span>{end.first ? (starTxt() as string) : t('You did {n} moves.', { n: r.steps.length })}</span>
          </div>
          <div className="row">
            <button className="btn pri" onClick={() => go(`learn-make-${kind}-${next.id}`)}>
              {t('Next')} <Icon name="arrow" size={17} />
            </button>
            <button className="btn" onClick={() => go(`learn-make-${kind}`)}>
              {t('All')}
            </button>
            <button
              className="btn ghost"
              onClick={() => {
                setEnd(null);
                setRound(round + 1);
              }}
            >
              {t('Again')}
            </button>
          </div>
        </div>
      )}
    </Board>
  );
}

const SECONDS = 10;

/** One thing to act out. A friend shows it, then the child has ten seconds. */
function Act({ r }: { r: Routine }) {
  const [left, setLeft] = useState<number | null>(null);
  const [end, setEnd] = useState(false);
  const all = ACTS.filter(x => done('act', x)).length;
  const words = say3(r.steps[0]!.text),
    name = say3(r.name);
  useEffect(() => sayIfOn(`${name}. ${words}`), [name, words]);
  useEffect(() => {
    if (left === null) return;
    const w = window.setTimeout(() => {
      if (left > 1) return setLeft(left - 1);
      setLeft(null);
      setEnd(true);
      growMark('mk', 'act' + r.id, 4);
      touchDay();
      save();
      chime(4, true);
      sayIfOn(t('Great acting! Pip claps.'));
    }, 1000);
    return () => window.clearTimeout(w);
  }, [left, r]);
  const at = ACTS.indexOf(r);
  return (
    <Board {...board('act')} back="learn" done={all} total={ACTS.length} slim>
      <div className="gr-act mv-act">
        <div className={'mv-one ' + friendOf(coverOf(r))}>
          <video
            key={r.id}
            src={`films/moves/${coverOf(r)}.mp4`}
            poster={`films/moves/${coverOf(r)}.webp`}
            autoPlay
            loop
            muted
            playsInline
            aria-hidden="true"
          />
          {left !== null && (
            <b className="mv-count" role="timer">
              {left}
            </b>
          )}
        </div>
        <h3>{name}</h3>
        <p>{words}</p>
        <p className="mv-said" role="status">
          {end && t('Great acting! Pip claps.')}
        </p>
        <div className="row">
          <button
            className="btn sun lg"
            disabled={left !== null}
            onClick={() => {
              setEnd(false);
              setLeft(SECONDS);
            }}
          >
            {end ? t('Again') : t('Start (10 seconds)')}
          </button>
          <button className="btn lg" onClick={() => go(`learn-make-act-${ACTS[(at + 1) % ACTS.length]!.id}`)}>
            {t('Another')}
          </button>
        </div>
      </div>
    </Board>
  );
}

/** arg: "dance", "dance-happy", "move", "move-bear", "act", "act-chef" */
export function open(arg: string): void {
  const [kind, id] = arg.split('-') as [Kind, string | undefined];
  const r = id ? routine(kind, id) : undefined;
  if (kind === 'act') return mountPage(<Act key={arg} r={r ?? ACTS.find(x => !done('act', x)) ?? ACTS[0]!} />);
  mountPage(r ? <One key={arg} r={r} kind={kind} /> : <List key={kind} kind={kind} />);
}
