import { useMemo, useState } from 'react';
import { growDone, growMark } from '../../app/grow/marks.js';
import { chime, go, save, sayIfOn, store, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Full, Head, Icon, Tabs, Toggle } from '../kit/ui';
import { ACTS, coverOf, DANCES, FEELS, type Feel, type FilmId, friendOf, type Kind, MOVES, type Routine, routine, say3 } from './data';
import './moves.css';
import { type Choices, Player } from './Player';
import './strings';

function Clip({ id, play }: { id: FilmId; play?: boolean }) {
  return play ? (
    <video src={`films/moves/${id}.mp4`} poster={`films/moves/${id}.webp`} autoPlay loop muted playsInline aria-hidden="true" />
  ) : (
    <img src={`films/moves/${id}.webp`} alt="" width={480} height={480} loading="lazy" draggable={false} />
  );
}

function Card({ r, kind }: { r: Routine; kind: Kind }) {
  const [over, setOver] = useState(false);
  const done = growDone('mk', kind + r.id) as boolean;
  return (
    <button
      className={'mv-card ' + friendOf(coverOf(r))}
      onClick={() => go(`learn-make-${kind}-${r.id}`)}
      onPointerEnter={e => e.pointerType === 'mouse' && setOver(true)}
      onPointerLeave={() => setOver(false)}
    >
      <Clip id={coverOf(r)} play={over} />
      <b>{say3(r.name)}</b>
      {done && (
        <i className="fx-tick" role="img" aria-label={t('Done')}>
          <Icon name="check" size={16} />
        </i>
      )}
    </button>
  );
}

function List({ kind }: { kind: Kind }) {
  const [feel, setFeel] = useState<Feel | 'all'>('all');
  const list = kind === 'dance' ? DANCES : kind === 'act' ? ACTS : MOVES.filter(m => feel === 'all' || m.feel === feel);
  return (
    <div className="wrap mv-list">
      <Head title={{ dance: t('Dance'), move: t('Move breaks'), act: t('Act it out') }[kind]} back="room-make">
        {
          {
            dance: t('Pick a dance. A friend shows you every move.'),
            move: t('How do you want to feel?'),
            act: t('Pretend and play. A friend goes first.'),
          }[kind]
        }
      </Head>
      {kind === 'move' && (
        <Tabs
          label={t('How do you want to feel?')}
          value={feel}
          onChange={setFeel}
          options={[{ id: 'all' as const, label: t('All') }, ...FEELS.map(f => ({ id: f.id, label: say3(f.name) }))]}
        />
      )}
      <div className="mv-cards">
        {list.map(r => (
          <Card key={r.id} r={r} kind={kind} />
        ))}
      </div>
    </div>
  );
}

const KEEP = 'll.moves';
const great = (k: Kind): string => ({ dance: t('Great dancing!'), move: t('Great moving!'), act: t('Great acting!') })[k];

function Ready({ r, kind, onStart }: { r: Routine; kind: Kind; onStart: (c: Choices) => void }) {
  const [c, setC] = useState<Choices>(() => store.get<Choices>(KEEP, { slow: false, music: true }));
  const set = (x: Partial<Choices>) => {
    const n = { ...c, ...x };
    setC(n);
    store.set(KEEP, n);
  };
  return (
    <Full className={'mv ready ' + friendOf(coverOf(r))}>
      <header className="mv-top">
        <button className="fx-round" onClick={() => go(`learn-make-${kind}`)} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
      </header>
      <div className="mv-film">
        <Clip id={coverOf(r)} play />
      </div>
      <div className="mv-about">
        <h1>{say3(r.name)}</h1>
        <p>
          {t('Make some space around you.')} {t('Watch first. Then it is your turn.')}
        </p>
        <button className="btn pri lg mv-start" data-autofocus onClick={() => onStart(c)}>
          <Icon name="play" size={22} /> {t('Start')}
        </button>
        <div className="mv-set">
          <Tabs
            small
            label={t('Speed')}
            value={c.slow ? 'slow' : 'normal'}
            onChange={v => set({ slow: v === 'slow' })}
            options={[
              { id: 'slow', label: t('Slow') },
              { id: 'normal', label: t('Normal') },
            ]}
          />
          <Toggle on={c.music} onChange={music => set({ music })}>
            {t('Music')}
          </Toggle>
        </div>
      </div>
    </Full>
  );
}

function End({ r, kind, first, onAgain }: { r: Routine; kind: Kind; first: boolean; onAgain: () => void }) {
  return (
    <Full className="mv ready end panda">
      <div className="mv-film">
        <Clip id="wave" play />
      </div>
      <div className="mv-about" role="status">
        <h1>{great(kind)}</h1>
        <p>
          {kind !== 'act' && t('You did {n} moves.', { n: r.steps.length })} {first && '+4 ★'}
        </p>
        <button className="btn pri lg mv-start" onClick={() => go(`learn-make-${kind}`)}>
          {t('Pick another')}
        </button>
        <button className="btn lg" onClick={onAgain}>
          {t('Do it again')}
        </button>
      </div>
    </Full>
  );
}

function One({ r, kind }: { r: Routine; kind: Kind }) {
  const [on, setOn] = useState<Choices | null>(null);
  const [end, setEnd] = useState<{ first: boolean } | null>(null);
  const done = useMemo(
    () => () => {
      const first = !!growMark('mk', kind + r.id, 4);
      touchDay();
      save();
      chime(5, true);
      sayIfOn(great(kind));
      setOn(null);
      setEnd({ first });
    },
    [kind, r],
  );
  if (on) return <Player routine={r} kind={kind} choices={on} onDone={done} />;
  if (end) return <End r={r} kind={kind} first={end.first} onAgain={() => setEnd(null)} />;
  return <Ready r={r} kind={kind} onStart={setOn} />;
}

/** arg: "dance", "dance-happy", "move", "move-bear", "act", "act-chef" */
export function open(arg: string): void {
  const [kind, id] = arg.split('-') as [Kind, string | undefined];
  const r = id ? routine(kind, id) : undefined;
  mountPage(r ? <One key={arg} r={r} kind={kind} /> : <List key={kind} kind={kind} />);
}
