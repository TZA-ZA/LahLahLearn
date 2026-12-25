import { useCallback, useEffect, useRef, useState } from 'react';
import { calmOpen } from '../../app/billing/trial.js';
import { stopSay } from '../../app/voice/playback.js';
import { chime, go, hear, sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { Full, Icon } from '../kit/ui';
import { Band } from './band';
import { beatsFor, FILMS, friendOf, type Kind, type Routine, say3, type Step } from './data';
import { useBeat } from './useFilm';

export interface Choices {
  slow: boolean;
  music: boolean;
}

/** The friend shows the move first, unless the step before was the same move. */
function watchBeats(r: Routine, i: number): number {
  const film = r.steps[i]!.film;
  if (i && r.steps[i - 1]!.film === film) return 0;
  return Math.max(8, FILMS[film][0]);
}
const speaking = (words: string): number => 900 + words.length * 75;

export function Player({ routine, kind, choices, onDone }: { routine: Routine; kind: Kind; choices: Choices; onDone: () => void }) {
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [beat, setBeat] = useState(0);
  const filmRef = useRef<HTMLVideoElement>(null);
  const band = useRef<Band | null>(null);
  const step: Step = routine.steps[i]!;
  const words = say3(step.text);
  const show = watchBeats(routine, i);
  const all = show + beatsFor(step);
  const rate = choices.slow ? 0.7 : 1;
  const last = i === routine.steps.length - 1;

  const move = useCallback(
    (d: number) => {
      stopSay();
      const n = i + d;
      if (n >= routine.steps.length) return onDone();
      if (n < 0) return;
      setBeat(0);
      setI(n);
      setPlaying(true);
    },
    [i, onDone, routine],
  );

  useBeat(filmRef, i, step.film, playing, rate, b => {
    setBeat(Math.floor(b * 4) / 4);
    if (b >= all) {
      chime(last ? 5 : 2, last);
      move(1);
    }
  });

  // the band starts with the film and keeps its beat
  useEffect(() => {
    if (!choices.music) return;
    const b = (band.current = new Band(routine.tune));
    return () => {
      b.stop();
      band.current = null;
    };
  }, [choices.music, routine]);
  useEffect(() => {
    const b = band.current,
      v = filmRef.current;
    if (!b) return;
    if (!playing || !v) return b.stop();
    const from = () => b.play(v.currentTime / (2 / 3), rate);
    if (!v.paused && v.readyState > 2) from();
    v.addEventListener('playing', from);
    return () => v.removeEventListener('playing', from);
  }, [playing, rate, step.film, choices.music]);

  // the words are read out loud when the voice is on, and the band plays softer meanwhile
  useEffect(() => {
    sayIfOn(words);
    band.current?.soft(true);
    const w = window.setTimeout(() => band.current?.soft(false), speaking(words));
    return () => window.clearTimeout(w);
  }, [words]);

  useEffect(() => {
    const stop = () => (document.hidden || calmOpen) && setPlaying(false);
    const calm = () => setPlaying(false);
    document.addEventListener('visibilitychange', stop);
    addEventListener('ll:calm', calm);
    return () => {
      document.removeEventListener('visibilitychange', stop);
      removeEventListener('ll:calm', calm);
      stopSay();
    };
  }, []);

  const mine = beat >= show;
  const goBeats = FILMS[step.film][1];
  let count: number | null = null;
  if (mine && step.count && goBeats) {
    count = Math.min(step.count, Math.floor((beat - show) / goBeats) + 1);
    if (step.cycle) count = ((count - 1) % step.cycle) + 1;
  }
  const breath = step.film === 'breathe' ? beat % 12 : null;
  const list = `learn-make-${kind}`;

  return (
    <Full className={'mv ' + friendOf(step.film)}>
      <header className="mv-top">
        <button className="fx-round" onClick={() => go(list)} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <ol className="mv-steps" aria-label={t('Move {n} of {m}', { n: i + 1, m: routine.steps.length })}>
          {routine.steps.map((_, k) => (
            <li key={k} style={{ '--w': k < i ? 1 : k === i ? Math.min(1, beat / all) : 0 } as React.CSSProperties} />
          ))}
        </ol>
      </header>
      <div className="mv-film">
        <video
          ref={filmRef}
          key={step.film}
          src={`films/moves/${step.film}.mp4`}
          poster={`films/moves/${step.film}.webp`}
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
        />
        <span className={'mv-turn' + (mine ? ' mine' : '')}>
          <Icon name={mine ? 'star' : 'eye'} size={18} />
          {breath != null ? (breath < 5 ? t('Breathe in') : t('Breathe out')) : mine ? t('Your turn') : t('Watch')}
        </span>
        {count != null && (
          <b className="mv-count" key={count} aria-hidden="true">
            {count}
          </b>
        )}
        {!playing && (
          <button className="mv-big" onClick={() => setPlaying(true)} aria-label={t('Play')}>
            <Icon name="play" size={54} />
          </button>
        )}
      </div>
      <div className="mv-words" aria-live="polite">
        <p>{words}</p>
        <button className="mv-hear" onClick={() => hear(words)} aria-label={t('Hear it')}>
          <Icon name="vol" size={20} />
        </button>
      </div>
      <div className="mv-keys">
        <button className="fx-round" disabled={!i} onClick={() => move(-1)} aria-label={t('Move before')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <button className="fx-round main" onClick={() => setPlaying(p => !p)} aria-label={playing ? t('Pause') : t('Play')}>
          <Icon name={playing ? 'pause' : 'play'} size={30} />
        </button>
        <button className="fx-round" onClick={() => move(1)} aria-label={t('Next move')}>
          <Icon name="arrow" size={22} />
        </button>
      </div>
      {!last && routine.steps[i + 1]!.film !== step.film && (
        <link rel="preload" as="video" type="video/mp4" href={`films/moves/${routine.steps[i + 1]!.film}.mp4`} />
      )}
    </Full>
  );
}
