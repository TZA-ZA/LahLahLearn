import { useCallback, useEffect, useRef, useState } from 'react';
import { calmOpen } from '../../app/calm/state.js';
import { stopSay } from '../../app/voice/playback.js';
import { chime, hear, sayIfOn, store } from '../kit/app';
import { t } from '../kit/i18n';
import { Icon } from '../kit/ui';
import { lookingAway } from '../watch/bridge';
import { Band } from './band';
import { beatsFor, FILMS, friendOf, type Routine, say3, type Step } from './data';
import { useBeat } from './useFilm';

interface Choices {
  slow: boolean;
  music: boolean;
}
const KEEP = 'll.moves';

/** The friend shows the move first, unless the step before was the same move. */
function watchBeats(r: Routine, i: number): number {
  const film = r.steps[i]!.film;
  if (i && r.steps[i - 1]!.film === film) return 0;
  return Math.max(8, FILMS[film][0]);
}
const speaking = (words: string): number => 900 + words.length * 75;

/** The film on its stage, the words under it, and Back, Pause and Next. */
export function Player({ routine, over, onDone }: { routine: Routine; over: boolean; onDone: () => void }) {
  const [choices, setChoices] = useState<Choices>(() => store.get<Choices>(KEEP, { slow: false, music: true }));
  const [i, setI] = useState(0);
  const [run, setPlaying] = useState(true);
  const [away, setAway] = useState(false);
  const playing = run && !over && !away;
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
      if (over || n < 0) return;
      if (n >= routine.steps.length) return onDone();
      setBeat(0);
      setI(n);
      setPlaying(true);
    },
    [i, onDone, over, routine],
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
    // with the camera helper on, the film waits while nobody is looking
    let since = 0;
    const eyes = window.setInterval(() => {
      if (!lookingAway()) {
        since = 0;
        return setAway(false);
      }
      since ||= performance.now();
      if (performance.now() - since > 3500) setAway(true);
    }, 400);
    return () => {
      window.clearInterval(eyes);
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
  const set = (x: Partial<Choices>) => {
    const n = { ...choices, ...x };
    setChoices(n);
    store.set(KEEP, n);
  };

  return (
    <>
      <div className={'gr-stage mv-stage ' + friendOf(step.film)}>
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
        </div>
        <span className={'mv-turn' + (mine ? ' mine' : '')}>
          <Icon name={mine ? 'star' : 'eye'} size={18} />
          {breath != null ? (breath < 5 ? t('Breathe in') : t('Breathe out')) : mine ? t('Your turn') : t('Watch')}
        </span>
        {!run && !over && (
          <button className="mv-big" onClick={() => setPlaying(true)} aria-label={t('Play')}>
            <Icon name="play" size={54} />
          </button>
        )}
        <div className="gr-cap" aria-live="polite">
          <span>{words}</span>
          <button className="mv-hear" onClick={() => hear(words)} aria-label={t('Hear it')}>
            <Icon name="vol" size={20} />
          </button>
        </div>
        {count != null && (
          <b className="mv-count" key={count} aria-hidden="true">
            {count}
          </b>
        )}
      </div>
      <div className="gr-seg" role="img" aria-label={t('Move {n} of {m}', { n: i + 1, m: routine.steps.length })}>
        {routine.steps.map((_, k) => (
          <i
            key={k}
            style={{ '--w': (over || k < i ? 100 : k === i ? Math.min(100, (beat / all) * 100) : 0) + '%' } as React.CSSProperties}
          />
        ))}
      </div>
      <div className="row mv-keys">
        <button className="btn" disabled={!i || over} onClick={() => move(-1)}>
          <Icon name="arrow" size={16} className="flip" /> {t('Back')}
        </button>
        <button className="btn" disabled={over} onClick={() => setPlaying(p => !p)}>
          <Icon name={run ? 'pause' : 'play'} size={16} /> {run ? t('Pause') : t('Play')}
        </button>
        <button className="btn" disabled={over} onClick={() => move(1)}>
          {t('Next')} <Icon name="arrow" size={16} />
        </button>
        <button className="btn ghost" aria-pressed={choices.slow} onClick={() => set({ slow: !choices.slow })}>
          {t('Slow')} {choices.slow && <Icon name="check" size={16} />}
        </button>
        <button className="btn ghost" aria-pressed={choices.music} onClick={() => set({ music: !choices.music })}>
          <Icon name={choices.music ? 'vol' : 'volx'} size={16} /> {t('Music')}
        </button>
      </div>
      {away && !over && (
        <p className="dv-away" role="status">
          {t('Paused. Look at the screen to keep going.')}
        </p>
      )}
      {!last && routine.steps[i + 1]!.film !== step.film && (
        <link rel="preload" as="video" type="video/mp4" href={`films/moves/${routine.steps[i + 1]!.film}.mp4`} />
      )}
    </>
  );
}
