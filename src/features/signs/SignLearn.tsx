import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { hear, language } from '../kit/app';
import { t } from '../kit/i18n';
import { Dialog, Icon } from '../kit/ui';
import { clipOf, learned, pictureOf, setLearned, SIGN_LANGS, sign as getSign, type Sign, type SignLang } from './library';
import { TryCamera } from './TryCamera';

/** Zoom so the hands fill the picture. */
function closeUp(s: Sign): string {
  const [x0, y0, x1, y1] = s.hands;
  const scale = Math.min(2.4, Math.max(1.15, 0.94 / Math.max(x1 - x0, y1 - y0, 0.2)));
  const edge = (c: number) => Math.min(1 - 0.5 / scale, Math.max(0.5 / scale, c));
  const cx = edge((x0 + x1) / 2),
    cy = edge((y0 + y1) / 2);
  return `scale(${scale.toFixed(2)}) translate(${((0.5 - cx) * 100).toFixed(1)}%, ${((0.5 - cy) * 100).toFixed(1)}%)`;
}

export function SignPlayer({ lang, id }: { lang: SignLang; id: string }) {
  const s = getSign(lang, id);
  const video = useRef<HTMLVideoElement>(null),
    bar = useRef<HTMLSpanElement>(null);
  const [slow, setSlow] = useState(false);
  const [near, setNear] = useState(false);
  const [flip, setFlip] = useState(false);
  const [paused, setPaused] = useState(false);
  const [step, setStep] = useState(0);
  const [only, setOnly] = useState<number | null>(null);
  const cut = s.cut;

  useEffect(() => {
    const v = video.current!;
    v.playbackRate = slow ? 0.45 : 1;
    if (paused) v.pause();
    else v.play().catch(() => setPaused(true));
  }, [slow, paused]);

  useEffect(() => {
    let raf = 0;
    const v = video.current!;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const now = v.currentTime,
        end = v.duration || s.seconds;
      if (cut) {
        if (only === 0 && now > cut + 0.08) v.currentTime = 0;
        if (only === 1 && (now < cut - 0.35 || now > end - 0.09)) v.currentTime = Math.max(0, cut - 0.3);
        setStep(now < cut ? 0 : 1);
      }
      if (bar.current) bar.current.style.setProperty('--at', String(Math.min(1, now / end)));
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [only, cut, s.seconds]);

  const tools: [string, boolean, (b: boolean) => void, string][] = [
    [t('Slow'), slow, setSlow, 'clock'],
    [t('Hands close up'), near, setNear, 'hand'],
    [t('Mirror'), flip, setFlip, 'users'],
  ];
  return (
    <div className="sl-play">
      <div className="sl-stage">
        <video
          ref={video}
          src={clipOf(lang, id)}
          poster={pictureOf(lang, id)}
          loop
          muted
          playsInline
          preload="auto"
          style={{ transform: `${flip ? 'scaleX(-1) ' : ''}${near ? closeUp(s) : ''}` || undefined }}
          onLoadedData={e => (e.currentTarget.playbackRate = slow ? 0.45 : 1)}
          aria-label={t('How to sign {word}', { word: t(s.meaning) })}
        />
        <button className="sl-pause" aria-label={paused ? t('Play') : t('Pause')} onClick={() => setPaused(!paused)}>
          <Icon name={paused ? 'play' : 'pause'} size={22} />
        </button>
      </div>
      <span
        ref={bar}
        className={'sl-bar' + (cut ? ' two' : '')}
        style={cut ? ({ '--cut': cut / s.seconds } as CSSProperties) : undefined}
        aria-hidden="true"
      >
        <i />
      </span>
      <div className="sl-tools" role="group" aria-label={t('How to watch')}>
        {tools.map(([label, on, set, ic]) => (
          <button key={ic} aria-pressed={on} onClick={() => set(!on)}>
            <Icon name={ic} size={17} /> {label}
          </button>
        ))}
      </div>
      <ol className="sl-steps">
        {s.steps.map((text, i) => (
          <li key={i} className={cut && step === i ? 'on' : ''}>
            {cut ? (
              <button aria-pressed={only === i} onClick={() => (setOnly(only === i ? null : i), setPaused(false))}>
                <b>{i + 1}</b>
                <span>{text}</span>
                <em>{only === i ? t('Playing only this step') : t('Repeat this step')}</em>
              </button>
            ) : (
              <div>
                <b>{i + 1}</b>
                <span>{text}</span>
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

interface Props {
  lang: SignLang;
  id: string;
  list: string[];
  onMove: (id: string) => void;
  onClose: () => void;
  onLearned?: () => void;
}

export function SignLearn({ lang, id, list, onMove, onClose, onLearned }: Props) {
  const s = getSign(lang, id),
    l = SIGN_LANGS.find(x => x.id === lang)!;
  const [, redraw] = useState(0);
  const can = !!learned(lang)[id];
  const move = useCallback((d: number) => onMove(list[(list.indexOf(id) + d + list.length) % list.length]!), [id, list, onMove]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') move(1);
      if (e.key === 'ArrowLeft') move(-1);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [move]);
  const mark = useCallback(
    (on: boolean) => {
      setLearned(lang, id, on);
      redraw(n => n + 1);
      onLearned?.();
    },
    [lang, id, onLearned],
  );
  const passed = useCallback(() => mark(true), [mark]);
  const symbol = s.group === 'letters' || s.group === 'numbers';
  const own = !symbol && language() !== (lang === 'ta' ? '' : lang);
  return (
    <Dialog wide className="sl" label={t('How to sign {word}', { word: t(s.meaning) })} onClose={onClose}>
      <div className="sl-in">
        <header>
          <p className="sl-lang">
            {l.name} · {l.tag}
          </p>
          <h2 lang={lang === 'ms' ? 'ms' : lang}>{s.word}</h2>
          {own && <p className="sl-mean">{t(s.meaning)}</p>}
          {!symbol && (
            <button className="btn sm" onClick={() => hear(t(s.meaning))}>
              <Icon name="vol" size={16} /> {t('Hear it')}
            </button>
          )}
        </header>
        <SignPlayer key={lang + id} lang={lang} id={id} />
        <div className="sl-side">
          <TryCamera sign={s} lang={lang} onDone={passed} />
          <button className={'sl-star' + (can ? ' on' : '')} aria-pressed={can} onClick={() => mark(!can)}>
            <Icon name="star" size={24} />
            <span>
              <b>{can ? t('I can do this one') : t('I can do it')}</b>
              <small>{can ? t('Tap to take the star back.') : t('Tap when you can sign it without looking.')}</small>
            </span>
          </button>
        </div>
      </div>
      <div className="sl-nav">
        <button className="btn" onClick={() => move(-1)}>
          <Icon name="arrow" size={17} className="flip" /> {t('Before')}
        </button>
        <button className="btn pri" data-autofocus onClick={() => move(1)}>
          {t('Next')} <Icon name="arrow" size={17} />
        </button>
      </div>
    </Dialog>
  );
}
