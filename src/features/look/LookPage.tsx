/* Look and learn. The child taps through one card at a time, or presses play and watches them all. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { calmOpen } from '../../app/calm/state.js';
import { award, child, chime, go, language, progress, save, say, today, todayStr, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Pic } from '../kit/Pic';
import { Full, Icon } from '../kit/ui';
import { type Line, lineOf, read, stopSay } from '../kit/voice';
import '../lesson/lesson.css';
import { numberWord } from '../lesson/numbers';
import { End, Rest } from '../lesson/parts';
import { lookingAway } from '../watch/bridge';
import { type Card, type Deck, type DeckId, DECKS } from './decks';
import './look.css';
import './strings';

const Picture = ({ src, size = 220 }: { src: string; size?: number }) =>
  /^\w+\//.test(src) ? (
    <img src={`assets/${src}.webp`} alt="" width={size} height={size} draggable={false} decoding="async" />
  ) : (
    <Pic e={src} size={size} />
  );
const picOf = (c: Card): string => (typeof c.pic === 'string' ? c.pic : c.pic ? lineOf(c.pic) : '');
const lines = (c: Card): Line[] => (c.say ? [c.say] : [c.name, c.line]);

function Count({ n, pic }: { n: number; pic: string }) {
  const [on, setOn] = useState<number[]>([]);
  return (
    <div className={'lk-count' + (n > 10 ? ' lots' : n > 4 ? ' some' : '')}>
      {Array.from({ length: n }, (_, i) => (
        <button
          key={i}
          aria-label={String(i + 1)}
          onClick={() => {
            if (on.includes(i)) return;
            const at = on.length + 1;
            setOn([...on, i]);
            chime(at);
            say(lineOf(numberWord(at)));
          }}
        >
          <Picture src={'things/' + pic} />
          {on.includes(i) && <i>{on.indexOf(i) + 1}</i>}
        </button>
      ))}
    </div>
  );
}

function Face({ c, onTap }: { c: Card; onTap: () => void }) {
  if (c.count) return <Count n={c.count[0]} pic={c.count[1]} />;
  if (c.ex)
    return (
      <div className="lk-colour">
        <button className="lk-blob" style={{ background: c.colour }} onClick={onTap} aria-label={lineOf(c.name)} />
        {c.ex.map(([pic, name]) => (
          <button key={pic} className="lk-ex" onClick={() => read([name], undefined, true)}>
            <Picture src={pic} size={110} />
            {lineOf(name)}
          </button>
        ))}
      </div>
    );
  return (
    <button className="lk-pic" onClick={onTap} aria-label={t('Hear it again')}>
      {c.svg ? (
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <path d={c.svg} fill={c.colour} stroke={c.colour} strokeWidth="5" strokeLinejoin="round" />
        </svg>
      ) : (
        <Picture src={picOf(c)} size={300} />
      )}
    </button>
  );
}

function Look({ id, deck }: { id: DeckId; deck: Deck }) {
  const all = deck.cards;
  const [at, setAt] = useState(0),
    [play, setPlay] = useState(false),
    [away, setAway] = useState(false);
  const stop = useRef<() => void>(stopSay),
    row = useRef<HTMLOListElement>(null),
    next = useRef<HTMLButtonElement>(null);
  const card = all[at];

  const move = useCallback((n: number) => setAt(Math.max(0, Math.min(all.length, n))), [all.length]);
  useEffect(() => {
    if (!card) return;
    row.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    if (!play) {
      if (child()?.prefs?.voice) stop.current = read(lines(card));
      return () => stop.current();
    }
    // watching them all: the sentence is said, there is time to look, then the next card comes
    let wait = 0,
      gone = false;
    const quiet = read(
      lines(card),
      () => {
        const on = () => {
          if (gone) return;
          const paused = lookingAway() || calmOpen || document.hidden;
          setAway(paused && !document.hidden && !calmOpen);
          wait = window.setTimeout(paused ? on : () => move(at + 1), paused ? 600 : card.count ? 2600 : 1700);
        };
        on();
      },
      true,
    );
    return () => {
      gone = true;
      window.clearTimeout(wait);
      setAway(false);
      quiet();
    };
  }, [card, at, play, move]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') move(at + 1);
      if (e.key === 'ArrowLeft') move(at - 1);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [at, move]);

  /* everything was looked at: once a day this counts and brings a star */
  const over = at >= all.length;
  useEffect(() => {
    if (!over) return;
    const g = progress() as { disc?: Record<string, string> } | null;
    if (!g) return;
    g.disc ??= {};
    if (g.disc[id] === todayStr()) return;
    g.disc[id] = todayStr();
    (today() as { looks?: number }).looks = ((today() as { looks?: number }).looks ?? 0) + 1;
    award(5);
    touchDay();
    save();
  }, [over, id]);

  if (!card)
    return (
      <Full className="le lk" label={t('You saw them all!')}>
        <End
          pic={`assets/rooms/${id === 'fee' ? 'feelings' : id}.webp`}
          title={t('You saw them all!')}
          buttons={
            <>
              <button className="btn pri lg" onClick={() => go(deck.go)}>
                {t('Practise')}
              </button>
              <button
                className="btn lg"
                onClick={() => {
                  setPlay(false);
                  setAt(0);
                }}
              >
                <Icon name="refresh" size={20} /> {t('Again')}
              </button>
              <button className="btn lg" onClick={() => go('room-look')}>
                {t('More to look at')}
              </button>
            </>
          }
        />
      </Full>
    );
  return (
    <Full className="le lk" label={lineOf(deck.name)}>
      <header className="le-top">
        <button className="fx-round" onClick={() => go('room-look')} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <b className="lk-n">{t('{n} of {m}', { n: at + 1, m: all.length })}</b>
        <button
          className={'fx-round' + (play ? ' lk-on' : '')}
          onClick={() => setPlay(!play)}
          aria-label={play ? t('Pause') : t('Play them all')}
        >
          <Icon name={play ? 'pause' : 'play'} size={22} />
        </button>
        <Rest />
      </header>
      <div className="lk-card" key={at}>
        <Face c={card} onTap={() => (stop.current = read(lines(card), undefined, true))} />
        <h1>{lineOf(card.name)}</h1>
        <p aria-live="polite">{away ? t('Paused. Look at the screen to go on.') : lineOf(card.line)}</p>
      </div>
      <nav className="le-keys">
        <button className="fx-round" onClick={() => move(at - 1)} disabled={!at} aria-label={t('Back')}>
          <Icon name="arrow" size={24} className="flip" />
        </button>
        <button className="fx-round" onClick={() => (stop.current = read(lines(card), undefined, true))} aria-label={t('Hear it again')}>
          <Icon name="vol" size={24} />
        </button>
        {card.sign && language() !== 'zh' && (
          <button
            className="fx-round"
            onClick={() => void import('../signs/SignsPage').then(m => m.show(card.sign!))}
            aria-label={t('See the hand sign')}
          >
            <Icon name="hand" size={24} />
          </button>
        )}
        <button ref={next} className="fx-round go" onClick={() => move(at + 1)} aria-label={t('Next')}>
          <Icon name="arrow" size={32} />
        </button>
      </nav>
      <ol className="lk-row" ref={row}>
        {all.map((x, i) => (
          <li key={x.id}>
            <button aria-current={i === at ? 'true' : undefined} onClick={() => move(i)} aria-label={lineOf(x.name)}>
              {id === 'abc' || id === 'num' ? (
                x.id
              ) : x.svg ? (
                <svg viewBox="0 0 100 100" aria-hidden="true">
                  <path d={x.svg} fill={x.colour} />
                </svg>
              ) : x.colour ? (
                <i style={{ background: x.colour }} />
              ) : (
                <Picture src={picOf(x)} size={44} />
              )}
            </button>
          </li>
        ))}
      </ol>
    </Full>
  );
}

/** arg: the id of a deck */
export function open(arg: string): void {
  const deck = DECKS[arg as DeckId];
  if (!deck) return go('room-look');
  mountPage(<Look key={arg} id={arg as DeckId} deck={deck} />);
}
