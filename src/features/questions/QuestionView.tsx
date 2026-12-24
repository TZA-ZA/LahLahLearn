import { useEffect, useRef, useState } from 'react';
import { chime, hear, sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { Pic } from '../kit/Pic';
import { Icon } from '../kit/ui';
import { type Option, type Question, THINGS } from './index';
import './words';
import './question.css';

const CHEERS = ['Yes!', 'You found it!', 'Good thinking!'];

/** The question as one sentence, for reading out loud. */
export function sentence(q: Question): string {
  const thing = q.vars?.thing;
  return t(q.ask, thing ? { thing: t(String(thing)) } : (q.vars as Record<string, string>));
}

const optionText = (o: Option, i: number) =>
  o.n !== undefined ? String(o.n) : o.text ? t(o.text) : o.pic && THINGS[o.pic] ? t(THINGS[o.pic]!.w) : t('Picture {n}', { n: i + 1 });

export interface Props {
  q: Question;
  /** called once, with the first answer the child tries */
  onFirst?: (answer: number, right: boolean) => void;
  onSolved?: () => void;
  onNext?: () => void;
  nextLabel?: string;
  /** shown in place of the next button, for example while waiting for a friend */
  after?: React.ReactNode;
  /** a friend sent a clue: one wrong answer fades each time this number goes up */
  clue?: number;
  clueFrom?: string;
}

/**
 * One question. There is no timer and no red cross: a wrong try fades, a clue appears and the child picks again.
 * Pictures in counting questions can be tapped, and each one gets its number.
 */
export function QuestionView({ q, onFirst, onSolved, onNext, nextLabel, after, clue = 0, clueFrom }: Props) {
  const [tried, setTried] = useState<number[]>([]);
  const [solved, setSolved] = useState(false);
  const [counted, setCounted] = useState<number[]>([]);
  const next = useRef<HTMLButtonElement>(null);
  const ask = sentence(q);
  // clues never take the last wrong answer away, so there is always something to choose
  const wrong = q.options.map((_, i) => i).filter(i => i !== q.answer);
  const faded = wrong.slice(0, Math.min(clue, wrong.length - 1));
  const off = (i: number) => tried.includes(i) || faded.includes(i);
  const cheer = CHEERS[(q.ask.length + q.answer) % CHEERS.length]!;

  useEffect(() => sayIfOn(ask), [ask]);
  useEffect(() => {
    if (solved) next.current?.focus({ preventScroll: true });
  }, [solved]);

  const choose = (i: number) => {
    if (solved || off(i)) return;
    const right = i === q.answer;
    if (!tried.length) onFirst?.(i, right);
    if (right) {
      setSolved(true);
      chime(3, !tried.length);
      onSolved?.();
      return;
    }
    setTried([...tried, i]);
    if (q.why) sayIfOn(t(q.why));
  };
  const count = (i: number) => {
    if (counted.includes(i)) return setCounted(counted.filter(x => x !== i));
    setCounted([...counted, i]);
    chime(Math.min(5, 1 + (counted.length % 5)));
    sayIfOn(String(counted.length + 1));
  };
  const canCount = q.kind === 'count' || (q.kind === 'sum' && !!q.show);
  const kind = q.options[0]!.n !== undefined ? 'n' : q.options[0]!.text ? (q.options.some(o => o.pic) ? 'mix' : 'text') : 'pic';

  return (
    <section className={'qv qv-' + q.kind + (solved ? ' solved' : '')} aria-label={ask}>
      <div className="qv-ask">
        <h2>{ask}</h2>
        <button className="qv-hear" aria-label={t('Hear the question')} onClick={() => hear(ask)}>
          <Icon name="vol" size={22} />
        </button>
      </div>

      {q.show && canCount && (
        <>
          <div className={'qv-count' + (q.show.includes('+') ? ' two' : '') + (q.show.length > 10 ? ' many' : '')}>
            {q.show.map((e, i) =>
              e === '+' ? (
                <b key={i} className="qv-plus" aria-label={t('plus')}>
                  +
                </b>
              ) : (
                <button
                  key={i}
                  className={counted.includes(i) ? 'on' : ''}
                  aria-label={counted.includes(i) ? String(counted.indexOf(i) + 1) : t(THINGS[e]?.w ?? 'Picture')}
                  onClick={() => count(i)}
                >
                  <Pic e={e} size={72} />
                  {counted.includes(i) && <i>{counted.indexOf(i) + 1}</i>}
                </button>
              ),
            )}
          </div>
          <p className="fx-small qv-tip">{t('Tap each one to count it.')}</p>
        </>
      )}
      {q.show && !canCount && (
        <div className={'qv-row' + (q.show.length === 1 ? ' one' : '')}>
          {q.show.map((e, i) =>
            e ? (
              <Pic
                key={i}
                e={e}
                size={q.show!.length === 1 ? 132 : 64}
                label={THINGS[e] && q.kind !== 'read' ? t(THINGS[e]!.w) : undefined}
              />
            ) : solved ? (
              <Pic key={i} e={q.options[q.answer]!.pic!} size={64} className="qv-fill" />
            ) : (
              <span key={i} className="qv-gap" role="img" aria-label={t('gap')} />
            ),
          )}
        </div>
      )}
      {q.line && (
        <div className="qv-row line">
          {q.line.map((v, i) =>
            v === -1 ? (
              solved ? (
                <b key={i} className="qv-num qv-fill">
                  {q.options[q.answer]!.n}
                </b>
              ) : (
                <span key={i} className="qv-gap" role="img" aria-label={t('gap')} />
              )
            ) : (
              <b key={i} className={typeof v === 'number' ? 'qv-num' : 'qv-sign'}>
                {v}
              </b>
            ),
          )}
        </div>
      )}

      <div className={'qv-options ' + kind} data-n={q.options.length}>
        {q.options.map((o, i) => (
          <button
            key={i}
            className={(solved && i === q.answer ? 'right' : '') + (off(i) ? ' tried' : '')}
            disabled={off(i) || (solved && i !== q.answer)}
            aria-label={optionText(o, i)}
            onClick={() => choose(i)}
          >
            {o.pic && <Pic e={o.pic} size={kind === 'mix' ? 68 : 104} />}
            {o.n !== undefined && <b>{o.n}</b>}
            {o.text && <span>{t(o.text)}</span>}
          </button>
        ))}
      </div>

      <div className="qv-foot" aria-live="polite">
        {solved ? (
          <>
            <p className="qv-cheer">
              <b>{t(cheer)}</b> {q.why && <span>{t(q.why)}</span>}
            </p>
            {after ??
              (onNext && (
                <button ref={next} className="btn pri lg" onClick={onNext}>
                  {nextLabel ?? t('Next')} <Icon name="arrow" size={18} />
                </button>
              ))}
          </>
        ) : faded.length > 0 && !tried.length ? (
          <p className="qv-clue">
            <b>{t('{name} sent you a clue.', { name: clueFrom ?? '' })}</b>
          </p>
        ) : (
          tried.length > 0 && (
            <p className="qv-clue">
              <b>{q.why ? t('Nice try. Here is a clue.') : t('Look again and pick another one.')}</b> {q.why && <span>{t(q.why)}</span>}
            </p>
          )
        )}
      </div>
    </section>
  );
}

/** Where we are in a set: one bead for each question. */
export function Beads({ n, done }: { n: number; done: number }) {
  return (
    <ol className="qv-beads" aria-label={t('Question {n} of {all}', { n: Math.min(n, done + 1), all: n })}>
      {Array.from({ length: n }, (_, i) => (
        <li key={i} className={i < done ? 'done' : i === done ? 'now' : ''} />
      ))}
    </ol>
  );
}
