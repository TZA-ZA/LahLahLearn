/* A routine: one picture, one short sentence, one big button. The row of small pictures shows what comes next. */
import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { chime, go, sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { Full, Icon } from '../kit/ui';
import { lineOf, read, stopSay } from '../kit/voice';
import { End, Rest } from '../lesson/parts';
import '../lesson/lesson.css';
import type { Routine } from './data';
import './life.css';
import './strings';

/** Counts whole seconds while the page is open and in front. */
function useSeconds(total: number): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!total) return;
    const id = window.setInterval(() => {
      if (!document.hidden) setN(x => Math.min(x + 1, total));
    }, 1000);
    return () => window.clearInterval(id);
  }, [total]);
  return n;
}

function Keep({ secs, onEnd }: { secs: number; onEnd: () => void }) {
  const n = useSeconds(secs),
    left = secs - n;
  const told = useRef(false);
  useEffect(() => {
    if (left || told.current) return;
    told.current = true;
    chime(3);
    onEnd();
  }, [left, onEnd]);
  return (
    <div className="lf-keep" role="timer" aria-label={t('{n} seconds left', { n: left })}>
      <i style={{ '--far': n / secs } as CSSProperties} />
      <b>{left || <Icon name="check" size={20} />}</b>
    </div>
  );
}

export function Steps({ r, back, onEnd, more }: { r: Routine; back: string; onEnd: () => void; more: string }) {
  const [at, setAt] = useState(0);
  // the step whose time is up
  const [over, setOver] = useState(-1);
  const done = useRef<HTMLButtonElement>(null);
  const step = r.steps[at];
  useEffect(() => {
    if (!step) return;
    sayIfOn(lineOf(step.text));
    done.current?.focus({ preventScroll: true });
    return stopSay;
  }, [step]);
  if (!step)
    return (
      <Full className="le lf" label={t('All done!')}>
        <End
          pic={`assets/scenes/${r.pic}.webp`}
          title={t('All done!')}
          buttons={
            <>
              <button className="btn pri lg" onClick={() => go(back)}>
                {more}
              </button>
              <button className="btn lg" onClick={() => setAt(0)}>
                <Icon name="refresh" size={20} /> {t('Again')}
              </button>
            </>
          }
        />
      </Full>
    );
  const next = () => {
    chime(at + 1);
    if (at + 1 === r.steps.length) onEnd();
    setAt(at + 1);
  };
  return (
    <Full className="le lf" label={lineOf(r.name)}>
      <header className="le-top">
        <button className="fx-round" onClick={() => go(back)} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <ol className="lf-row" aria-label={t('Step {n} of {m}', { n: at + 1, m: r.steps.length })}>
          {r.steps.map((s, i) => (
            <li key={i} className={i < at ? 'was' : i === at ? 'on' : ''}>
              <img src={`assets/scenes/${s.pic}.webp`} alt="" width={640} height={480} draggable={false} />
              {i < at && <Icon name="check" size={18} />}
            </li>
          ))}
        </ol>
        <Rest />
      </header>
      <div className="le-look" key={at}>
        <div className="le-show wide">
          <img className="le-scene" src={`assets/scenes/${step.pic}.webp`} alt="" width={640} height={480} draggable={false} />
        </div>
        <p aria-live="polite">{lineOf(step.text)}</p>
        <nav className="le-keys">
          <button className="fx-round" onClick={() => setAt(at - 1)} disabled={!at} aria-label={t('Back')}>
            <Icon name="arrow" size={24} className="flip" />
          </button>
          <button className="fx-round" onClick={() => read([step.text], undefined, true)} aria-label={t('Hear it again')}>
            <Icon name="vol" size={24} />
          </button>
          <button ref={done} className={'fx-round go' + (over === at ? ' glow' : '')} onClick={next} aria-label={t('I did it')}>
            <Icon name="check" size={36} />
          </button>
        </nav>
        {step.secs && <Keep secs={step.secs} onEnd={() => setOver(at)} />}
      </div>
    </Full>
  );
}
