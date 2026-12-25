import { useMemo, useRef, useState } from 'react';
import { BUDDIES } from '../../app/core/buddy.js';
import type { Kind } from '../../shared/outfits';
import { award, chime, today, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import { type Level, makeSet, type Topic } from '../questions';
import { QuestionPage, QuestionView } from '../questions/QuestionView';
import { Portrait } from '../wardrobe/Portrait';
import { Jar } from './Jar';
import { myCard } from './room';

const N = 10;

/** Two children, one screen: they take turns and fill one jar. No account and no internet needed. */
export function SideBySide({ topic, level, onDone }: { topic: Topic; level: Level; onDone: () => void }) {
  const [me] = useState(myCard);
  const [other, setOther] = useState<Kind | null>(null);
  const [seed, setSeed] = useState(() => 1 + Math.floor(Math.random() * 2147483645));
  const [q, setQ] = useState(0);
  const [stars, setStars] = useState(0);
  const first = useRef(true);
  const set = useMemo(() => makeSet(seed, topic, level, N), [seed, topic, level]);

  if (!other)
    return (
      <section className="tg-pick">
        <h2>{t('Who sits next to you?')}</h2>
        <div className="tg-three">
          {(BUDDIES as string[][])
            .filter(b => b[0] !== me.buddy)
            .map(b => (
              <button key={b[0]} onClick={() => setOther(b[0] as Kind)}>
                <Portrait kind={b[0] as Kind} wear={{}} size={150} />
                <b>{t(b[1]!)}</b>
              </button>
            ))}
        </div>
        <button className="btn ghost" onClick={onDone}>
          {t('Back')}
        </button>
      </section>
    );

  const players = [
    { kind: me.buddy, wear: me.wear, name: me.name },
    { kind: other, wear: {}, name: t((BUDDIES as string[][]).find(b => b[0] === other)![1]!) },
  ];
  if (q >= N)
    return (
      <section className="tg-over">
        <Jar stars={stars} of={N} />
        <h1>{t('Look what you made together!')}</h1>
        <ul className="tg-team">
          {players.map((p, i) => (
            <li key={i}>
              <Portrait kind={p.kind} wear={p.wear} size={130} />
            </li>
          ))}
        </ul>
        <div className="fx-row">
          <button
            className="btn pri lg"
            onClick={() => {
              setSeed(1 + Math.floor(Math.random() * 2147483645));
              setQ(0);
              setStars(0);
            }}
          >
            {t('Play again')}
          </button>
          <button className="btn lg" onClick={onDone}>
            {t('All done')}
          </button>
        </div>
      </section>
    );

  const turn = q % 2;
  return (
    <QuestionPage label={t('Play together')} out={t('Stop')} onOut={onDone} n={N} done={q} corner={<Jar stars={stars} of={N} />}>
      <div className="tg-turns" role="status">
        {players.map((p, i) => (
          <span key={i} className={i === turn ? 'on' : ''}>
            <Portrait kind={p.kind} wear={p.wear} size={i === turn ? 104 : 72} />
            {i === turn && <b>{t('Your turn, {name}', { name: p.name })}</b>}
          </span>
        ))}
      </div>
      <QuestionView
        key={seed + '-' + q}
        q={set[q]!}
        onFirst={(_, right) => (first.current = right)}
        onSolved={() => first.current && setStars(s => s + 1)}
        onNext={() => {
          if (q + 1 === N) {
            award(3);
            today().games++;
            touchDay();
            chime(5, true);
          }
          setQ(q + 1);
        }}
        nextLabel={q + 1 < N ? t('Pass it over') : t('Open the jar')}
      />
    </QuestionPage>
  );
}
