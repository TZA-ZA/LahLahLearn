import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Card } from '../../shared/visitors';
import { award, chime, today, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import { Pic } from '../kit/Pic';
import { Icon, useQuiet } from '../kit/ui';
import { makeSet } from '../questions';
import { Beads, QuestionView } from '../questions/QuestionView';
import { Portrait } from '../wardrobe/Portrait';
import { Jar } from './Jar';
import { leaveRoom, REACTIONS, type Room, useRoom } from './room';
import { Reactions, useBubbles } from './RoomBar';

const N = 8;

function Seat({ card, me, done, bubble }: { card: Card; me: boolean; done: boolean; bubble?: number }) {
  return (
    <li className={'tg-seat' + (done ? ' done' : '')}>
      <span className="tg-face">
        <Portrait kind={card.buddy} wear={card.wear} size={76} />
        {bubble !== undefined && <Pic e={REACTIONS[bubble]!} size={38} className="tg-pop" />}
      </span>
      <b>{me ? t('You') : card.name}</b>
      <small>{done ? t('Got it') : t('Thinking')}</small>
    </li>
  );
}

/** Everyone sees the same question. When you have found the answer you can send a friend a clue. */
export function LearnTogether({ room }: { room: Room }) {
  useRoom();
  const [seed, setSeed] = useState(room.info.seed);
  const [q, setQ] = useState(0);
  const [got, setGot] = useState<Record<string, Record<number, boolean>>>({});
  const [clue, setClue] = useState<{ q: number; n: number; from: string }>({ q: -1, n: 0, from: '' });
  const [helped, setHelped] = useState(false);
  const bubbles = useBubbles();
  const qRef = useRef(0);
  const first = useRef(true);
  const set = useMemo(() => makeSet(seed, room.info.topic, room.info.level, N), [seed, room]);
  const over = q >= N;
  useQuiet(!over);

  const note = useCallback((id: string, k: number, ok: boolean) => setGot(g => ({ ...g, [id]: { ...g[id], [k]: ok } })), []);
  const moveTo = useCallback((k: number) => {
    qRef.current = k;
    setQ(k);
    setHelped(false);
  }, []);

  useEffect(
    () =>
      room.on(e => {
        if (e.k === 'who') {
          // a friend who comes late starts where we are
          room.send({ t: 'at', q: qRef.current });
          return;
        }
        if (e.k !== 'msg') return;
        const m = e.m;
        if (m.t === 'ans') note(e.from, m.q, m.ok);
        if (m.t === 'help' && m.q === qRef.current) setClue(c => ({ q: m.q, n: c.n + 1, from: e.from }));
        if ((m.t === 'next' || m.t === 'at') && m.q > qRef.current && m.q <= N) moveTo(m.q);
        if (m.t === 'again') {
          setSeed(m.seed);
          setGot({});
          moveTo(0);
        }
      }),
    [room, note, moveTo],
  );
  // the computer friend listens for this to start thinking
  useEffect(() => {
    if (!over) room.send({ t: 'at', q });
  }, [room, q, over, seed]);

  const team = [room.me, ...room.others()];
  const waiting = team.filter(c => c.id !== room.me.id && got[c.id]?.[q] === undefined);
  const mine = got[room.me.id]?.[q] !== undefined;
  const stars = Object.values(got).reduce((n, x) => n + Object.values(x).filter(Boolean).length, 0);

  useEffect(() => {
    if (!over) return;
    award(3);
    today().games++;
    touchDay();
    chime(5, true);
  }, [over]);

  const next = () => {
    room.send({ t: 'next', q: q + 1 });
    moveTo(q + 1);
  };
  const again = () => {
    const s = 1 + Math.floor(Math.random() * 2147483645);
    room.send({ t: 'again', seed: s });
    setSeed(s);
    setGot({});
    moveTo(0);
  };

  if (over)
    return (
      <section className="tg-over">
        <Jar stars={stars} of={N * team.length} />
        <h1>{t('Look what you made together!')}</h1>
        <p>{t('{n} stars from {k} friends.', { n: stars, k: team.length })}</p>
        <ul className="tg-team">
          {team.map(c => (
            <li key={c.id}>
              <Portrait kind={c.buddy} wear={c.wear} size={130} />
              <b>{c.id === room.me.id ? t('You') : c.name}</b>
            </li>
          ))}
        </ul>
        <div className="fx-row">
          <button className="btn pri lg" onClick={again}>
            {t('Play again')}
          </button>
          <button className="btn lg" onClick={leaveRoom}>
            {t('All done')}
          </button>
        </div>
        <Reactions onPick={e => room.react(e)} />
      </section>
    );

  return (
    <>
      <div className="tg-head">
        <button className="btn sm ghost" onClick={leaveRoom}>
          <Icon name="x" size={16} /> {t('Leave')}
        </button>
        <Beads n={N} done={q} />
      </div>
      <div className="tg-learn">
        <QuestionView
          key={seed + '-' + q}
          q={set[q]!}
          clue={clue.q === q ? clue.n : 0}
          clueFrom={clue.q === q ? team.find(c => c.id === clue.from)?.name : undefined}
          onFirst={(_, right) => (first.current = right)}
          onSolved={() => {
            note(room.me.id, q, first.current);
            room.send({ t: 'ans', q, ok: first.current });
          }}
          after={
            waiting.length ? (
              <div className="tg-wait">
                <span>{t('{name} is still thinking.', { name: waiting.map(c => c.name).join(', ') })}</span>
                <button
                  className="btn"
                  disabled={helped}
                  onClick={() => {
                    setHelped(true);
                    room.send({ t: 'help', q });
                  }}
                >
                  <Pic e="💡" size={24} /> {helped ? t('Clue sent') : t('Send a clue')}
                </button>
              </div>
            ) : (
              <button className="btn pri lg" onClick={next}>
                {q + 1 < N ? t('Next') : t('Open the jar')} <Icon name="arrow" size={18} />
              </button>
            )
          }
        />
        <aside className="tg-side">
          <Jar stars={stars} of={N * Math.max(2, team.length)} />
          <ul className="tg-seats">
            {team.map(c => (
              <Seat
                key={c.id}
                card={c}
                me={c.id === room.me.id}
                done={c.id === room.me.id ? mine : got[c.id]?.[q] !== undefined}
                bubble={bubbles[c.id]}
              />
            ))}
          </ul>
          <Reactions onPick={e => room.react(e)} />
        </aside>
      </div>
    </>
  );
}
