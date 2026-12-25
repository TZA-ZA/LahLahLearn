/* Write letters: first the ball shows the way, then the child writes the letter alone and Pip looks at it. */
import { type PointerEvent as Point, type ReactElement, useEffect, useRef, useState } from 'react';
import { GLY, glyLen, recognise } from '../../app/create/strokes.js';
import { award, chime, child, go, progress, recordAnswer, save, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import { Pic } from '../kit/Pic';
import { Full, Head, Icon, Tabs } from '../kit/ui';
import { lineOf, read, stopSay } from '../kit/voice';
import '../lesson/lesson.css';
import { letterDone } from '../lesson/classes';
import { End, Rest } from '../lesson/parts';
import { TaskView } from '../lesson/tasks';
import type { T3 } from '../lesson/types';
import { DECKS } from '../look/decks';
import './strings';
import './write.css';

type Stroke = [number, number][];
const letters = GLY as Record<string, Stroke[]>;
const UP = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const isDone = (ch: string): boolean => !!(progress()?.write as Record<string, number> | undefined)?.[ch];
const line = (s: Stroke): string =>
  s.map(([x, y]) => `${x * 100},${y * 100}`).join(' ') + (s.length === 1 ? ` ${s[0]![0] * 100 + 0.1},${s[0]![1] * 100}` : '');

function Glyph({ ch }: { ch: string }) {
  return (
    <svg viewBox="0 0 100 116" aria-hidden="true">
      {letters[ch]!.map((s, i) => (
        <polyline key={i} points={line(s)} />
      ))}
    </svg>
  );
}

function List({ low }: { low: boolean }) {
  const [small, setSmall] = useState(low);
  const all = small ? UP.map(x => x.toLowerCase()) : UP;
  return (
    <div className="wrap rm">
      <Head title={t('Write letters')} back="room-make">
        {t('Pick a letter.')}
      </Head>
      <Tabs
        label={t('Which letters')}
        value={small ? 'low' : 'up'}
        options={[
          { id: 'up', label: <b data-notr="">ABC</b> },
          { id: 'low', label: <b data-notr="">abc</b> },
        ]}
        onChange={k => setSmall(k === 'low')}
      />
      <div className="wr-grid">
        {all.map(ch => (
          <button
            key={ch}
            onClick={() => go('learn-make-write-' + ch)}
            aria-label={t('Letter {x}', { x: ch }) + (isDone(ch) ? '. ' + t('Done') : '')}
          >
            <Glyph ch={ch} />
            {isDone(ch) && (
              <span className="fx-tick">
                <Icon name="check" size={18} />
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Three lines, a sheet for the finger, and Pip who says what the letter looks like. */
function Alone({ ch, onDone }: { ch: string; onDone: () => void }) {
  const [ink, setInk] = useState<Stroke[]>([]),
    [note, setNote] = useState<{ text: string; ok?: boolean } | null>(null),
    [show, setShow] = useState(0);
  const on = useRef(false),
    next = useRef<HTMLButtonElement>(null);
  const ask: T3 = [`Now write ${ch} by yourself.`, `Sekarang tulis ${ch} sendiri.`, `现在自己写 ${ch}。`];
  useEffect(() => {
    if (child()?.prefs?.voice) return read([ask]);
    return stopSay;
    // the question is read once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (note?.ok) next.current?.focus({ preventScroll: true });
  }, [note]);
  const at = (e: Point<SVGSVGElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    return [(((e.clientX - r.left) / r.width) * 116 - 8) / 100, (((e.clientY - r.top) / r.height) * 116 - 8) / 100];
  };
  const tell = (text: string, ok = false) => {
    setNote({ text, ok });
    if (child()?.prefs?.voice) read([[text, text, text]]);
  };
  const check = () => {
    if (glyLen(ink) < 0.25) return tell(t('Write the letter first.'));
    const r = recognise(ch, ink) as { ok: boolean; best?: string };
    recordAnswer('read', r.ok);
    if (r.ok) {
      chime(4, true);
      return tell(t('Yes! That is a good {x}.', { x: ch }), true);
    }
    tell(
      r.best && r.best !== ch
        ? t('That looks like {y}. Watch how {x} goes and try again.', { y: r.best, x: ch })
        : t('Almost! Make it a little bigger and try again.'),
    );
    setShow(show + 1);
    setInk([]);
  };
  return (
    <div className="le-task">
      <div className="le-q">
        <button className="le-hear" onClick={() => read([ask], undefined, true)} aria-label={t('Hear it again')}>
          <Icon name="vol" size={24} />
        </button>
        <h1>{lineOf(ask)}</h1>
      </div>
      <div className="le-do">
        <svg
          className="le-trace wr-sheet"
          viewBox="-8 -8 116 116"
          role="img"
          aria-label={lineOf(ask)}
          onPointerDown={e => {
            if (note?.ok || !e.isPrimary) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            on.current = true;
            setNote(null);
            setShow(0);
            setInk([...ink, [at(e)]]);
          }}
          onPointerMove={e => {
            if (!on.current || !e.isPrimary) return;
            const p = at(e);
            setInk(x => [...x.slice(0, -1), [...x[x.length - 1]!, p]]);
          }}
          onPointerUp={() => (on.current = false)}
          onPointerCancel={() => (on.current = false)}
        >
          {[10, 50, 90].map(y => (
            <line key={y} x1="0" x2="100" y1={y} y2={y} className={y === 50 ? 'mid' : ''} />
          ))}
          {show > 0 && (
            <g key={show} className="wr-show">
              {letters[ch]!.map((s, i) => (
                <polyline key={i} points={line(s)} pathLength={1} style={{ animationDelay: i * 0.9 + 's' }} />
              ))}
            </g>
          )}
          {ink.map((s, i) => (
            <polyline key={i} points={line(s)} className="ink" />
          ))}
        </svg>
      </div>
      <div className="le-foot" aria-live="polite">
        {note && <p className={note.ok ? 'good' : ''}>{note.text}</p>}
      </div>
      <nav className="le-keys">
        {note?.ok ? (
          <button ref={next} className="btn pri lg" onClick={onDone}>
            {t('Next')} <Icon name="arrow" size={20} />
          </button>
        ) : (
          <>
            <button className="fx-round" onClick={() => setShow(show + 1)} aria-label={t('Show me how')}>
              <Icon name="play" size={24} />
            </button>
            <button className="fx-round" onClick={() => setInk([])} disabled={!ink.length} aria-label={t('Start again')}>
              <Icon name="eraser" size={24} />
            </button>
            <button className="fx-round go" onClick={check} aria-label={t('Look at my letter')}>
              <Icon name="check" size={34} />
            </button>
          </>
        )}
      </nav>
    </div>
  );
}

function Letter({ ch }: { ch: string }) {
  const [step, setStep] = useState(0);
  const low = ch !== ch.toUpperCase(),
    back = 'learn-make-write' + (low ? '-low' : ''),
    i = UP.indexOf(ch.toUpperCase()),
    after = UP[i + 1],
    next = after && (low ? after.toLowerCase() : after),
    card = DECKS.abc.cards[i]!,
    pic = typeof card.pic === 'string' ? card.pic : lineOf(card.pic!);
  const finish = () => {
    const first = !isDone(ch);
    letterDone(ch);
    if (first) {
      award(2);
      touchDay();
    }
    save();
    setStep(2);
  };
  const task: T3 = [`Move the ball along the ${ch}.`, `Gerakkan bola mengikut huruf ${ch}.`, `沿着${ch}移动小球。`];
  if (step === 2)
    return (
      <Full className="le" label={t('You wrote {x}!', { x: ch })}>
        <End
          pic="assets/rooms/write.webp"
          title={t('You wrote {x}!', { x: ch })}
          buttons={
            <>
              <button className="btn pri lg" onClick={() => go(next ? 'learn-make-write-' + next : back)}>
                {next ? t('Next letter: {x}', { x: next }) : t('All letters')}
              </button>
              {next && (
                <button className="btn lg" onClick={() => go(back)}>
                  {t('All letters')}
                </button>
              )}
            </>
          }
        />
      </Full>
    );
  return (
    <Full className="le" label={t('Letter {x}', { x: ch })}>
      <header className="le-top">
        <button className="fx-round" onClick={() => go(back)} aria-label={t('All letters')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <span className="wr-word" aria-hidden="true">
          {/^\w+\//.test(pic) ? <img src={`assets/${pic}.webp`} alt="" width={220} height={220} /> : <Pic e={pic} size={44} />}
          <b>{lineOf(card.name)}</b>
        </span>
        <Rest />
      </header>
      {step === 0 ? (
        <TaskView task={{ k: 'trace', q: task, ch }} help="full" onDone={() => setStep(1)} />
      ) : (
        <Alone ch={ch} onDone={finish} />
      )}
    </Full>
  );
}

/** id: a letter, "low" for the small letters, or nothing */
export function writePage(id: string): ReactElement {
  return letters[id] ? <Letter key={id} ch={id} /> : <List key={id} low={id === 'low'} />;
}
