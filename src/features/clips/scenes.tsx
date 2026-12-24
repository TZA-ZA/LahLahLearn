/* One small scene for each kind of clip. A scene runs only while it is on screen (`on`). */
import { useEffect, useRef, useState } from 'react';
import { GLY } from '../../app/create/strokes.js';
import { chime, go, language, REDUCED } from '../kit/app';
import { t } from '../kit/i18n';
import { Pic } from '../kit/Pic';
import { Icon } from '../kit/ui';
import { QuestionView } from '../questions/QuestionView';
import { clipOf, pictureOf, setSignLang, sign } from '../signs/library';
import { type Clip, LETTERS } from './library';
import { playerFor } from './partners';

export type Say = (text: string) => void;
interface P<K extends Clip['k']> {
  c: Extract<Clip, { k: K }>;
  on: boolean;
  say: Say;
}

/** Counts 0, 1, 2 … while the clip is on screen, then stops at the last step. */
function useSteps(on: boolean, n: number, ms: number, each?: (i: number) => void): number {
  const [i, setI] = useState(-1);
  const f = useRef(each);
  useEffect(() => {
    f.current = each;
  });
  useEffect(() => {
    if (!on) {
      const z = setTimeout(() => setI(-1), 300);
      return () => clearTimeout(z);
    }
    let k = -1;
    const tick = () => {
      k++;
      setI(k);
      f.current?.(k);
      if (k < n - 1) timer = window.setTimeout(tick, ms);
    };
    let timer = window.setTimeout(tick, 450);
    return () => clearTimeout(timer);
  }, [on, n, ms]);
  return i;
}

function SignScene({ c, on }: P<'sign'>) {
  const s = sign(c.lang, c.sign);
  const v = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const el = v.current;
    if (!el) return;
    if (on) {
      el.currentTime = 0;
      void el.play().catch(() => undefined);
    } else el.pause();
  }, [on]);
  return (
    <>
      <p className="cl-over">{t('Can you make this sign?')}</p>
      <h2 className="cl-title">{s.word}</h2>
      <video
        ref={v}
        className="cl-sign"
        src={clipOf(c.lang, c.sign)}
        poster={pictureOf(c.lang, c.sign)}
        muted
        loop
        playsInline
        preload={on ? 'auto' : 'none'}
      />
      <ol className="cl-steps">
        {s.steps.map((x, i) => (
          <li key={i}>{x}</li>
        ))}
      </ol>
      <button
        className="cl-act"
        onClick={() => {
          setSignLang(c.lang);
          go('signs-' + c.sign);
        }}
      >
        <Icon name="hand" size={20} /> {t('Learn this sign')}
      </button>
    </>
  );
}

type Pt = [number, number];
function LetterScene({ c, on, say }: P<'letter'>) {
  const [word, pic] = LETTERS[c.ch]!;
  const strokes = (GLY as Record<string, Pt[][]>)[c.ch] ?? [];
  const i = useSteps(on, strokes.length + 1, 1500, k => k === strokes.length && say(`${c.ch}. ${c.ch} ${'is for'} ${word}.`));
  return (
    <>
      <p className="cl-over">{t('Draw it in the air with your finger')}</p>
      <svg className="cl-letter" viewBox="-0.05 -0.02 1.1 1.04" role="img" aria-label={c.ch}>
        {strokes.map((s, k) => {
          const d = s.map(([x, y], j) => `${j ? 'L' : 'M'}${x.toFixed(3)} ${y.toFixed(3)}`).join('');
          return (
            <g key={k}>
              <path d={d} className="ghost" />
              <path d={d} pathLength={1} className={'ink' + (i >= k ? ' go' : '')} />
              {i === k && !REDUCED && (
                <circle r={0.05} className="tip">
                  <animateMotion dur="1.25s" fill="freeze" path={d} />
                </circle>
              )}
            </g>
          );
        })}
      </svg>
      <div className={'cl-word' + (i >= strokes.length ? ' here' : '')}>
        <Pic e={pic} size={96} />
        <b>{word}</b>
        {language() !== 'en' && <span>{t(word)}</span>}
      </div>
    </>
  );
}

function CountScene({ c, on, say }: P<'count'>) {
  const i = useSteps(on, c.n, 950, k => {
    chime(1 + (k % 5));
    say(String(k + 1));
  });
  return (
    <>
      <p className="cl-over">{t('Count with me')}</p>
      <h2 className="cl-num" aria-live="off">
        {Math.max(0, i + 1)}
      </h2>
      <div className="cl-count" data-n={c.n}>
        {Array.from({ length: c.n }, (_, k) => (
          <span key={k} className={k <= i ? 'here' : ''}>
            <Pic e={c.pic} size={92} />
          </span>
        ))}
      </div>
    </>
  );
}

/** A device voice in the right language; quietly does nothing where there is none. */
function sayIn(text: string, lang: string) {
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang;
    u.rate = 0.85;
    u.volume = 0.8;
    const v = speechSynthesis.getVoices().find(x => x.lang.replace('_', '-').toLowerCase().startsWith(lang.slice(0, 2)));
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch {
    /* no voice */
  }
}
const TONGUES: [string, string][] = [
  ['English', 'en-GB'],
  ['Bahasa Melayu', 'ms-MY'],
  ['中文', 'zh-CN'],
];
function WordScene({ c, on, say }: P<'word'>) {
  const i = useSteps(on, 3, 1700, k => k === 0 && say(c.words[0]));
  return (
    <>
      <p className="cl-over">{t('One thing, three names')}</p>
      <Pic e={c.pic} size={210} className="cl-big" />
      <ul className="cl-tongues">
        {TONGUES.map(([name, code], k) => (
          <li key={code} className={k <= i ? 'here' : ''}>
            <button onClick={() => sayIn(c.words[k]!, code)} aria-label={t('Hear it in {language}', { language: name })}>
              <small>{name}</small>
              <b lang={code}>{c.words[k]}</b>
              <Icon name="vol" size={20} />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function StoryScene({ c, on, say }: P<'story'>) {
  const i = Math.max(
    0,
    useSteps(on, c.frames.length, 4300, k => say(t(c.frames[k]!.text))),
  );
  const f = c.frames[i]!;
  return (
    <>
      <p className="cl-over">{t(c.title)}</p>
      <div className="cl-frame" key={i}>
        {f.pics.map((e, k) => (
          <Pic key={k} e={e} size={f.pics.length > 1 ? 150 : 200} />
        ))}
      </div>
      <p className="cl-line" key={'l' + i}>
        {t(f.text)}
      </p>
      <ol className="cl-dots" aria-hidden="true">
        {c.frames.map((_, k) => (
          <li key={k} className={k === i ? 'on' : ''} />
        ))}
      </ol>
    </>
  );
}

function MoveScene({ c, on, say }: P<'move'>) {
  const i = useSteps(on, 9, 1300, k => {
    if (k === 0) say(t(c.text));
    else chime(1 + (k % 4));
  });
  return (
    <>
      <p className="cl-over">{t('Stand up and copy me')}</p>
      <h2 className="cl-title">{t(c.text)}</h2>
      <div className={'cl-mover ' + c.how + (on ? ' go' : '')}>
        <Pic e={c.pic} size={220} />
      </div>
      <ol className="cl-beats" aria-hidden="true">
        {Array.from({ length: 8 }, (_, k) => (
          <li key={k} className={k < i ? 'on' : ''} />
        ))}
      </ol>
      {i >= 8 && <p className="cl-line">{t('Well moved!')}</p>}
    </>
  );
}

function BreatheScene({ on, say }: P<'breathe'>) {
  const i = useSteps(on, 7, 4000, k => k < 6 && say(k % 2 ? t('Breathe out') : t('Breathe in')));
  const done = i >= 6;
  return (
    <>
      <p className="cl-over">{t('Three slow breaths')}</p>
      <div className={'cl-breath' + (i >= 0 && !done && i % 2 === 0 ? ' big' : '')} aria-hidden="true">
        <i />
        <i />
        <i />
        <Pic e="🌸" size={120} />
      </div>
      <h2 className="cl-title">{done ? t('Nice and calm') : i < 0 ? t('Get comfortable') : i % 2 ? t('Breathe out') : t('Breathe in')}</h2>
    </>
  );
}

function FaceScene({ c, on, say }: P<'face'>) {
  const i = useSteps(on, 2, 3600, k => say(t(k ? c.tip : c.text)));
  return (
    <>
      <p className="cl-over">{t('Look closely')}</p>
      <Pic e={c.pic} size={240} className="cl-big" />
      <p className="cl-line">{t(c.text)}</p>
      {i >= 1 && <p className="cl-tip">{t(c.tip)}</p>}
    </>
  );
}

function PartnerScene({ c, on }: P<'partner'>) {
  const [play, setPlay] = useState(false);
  return (
    <>
      <p className="cl-over">{t('From {channel} on YouTube', { channel: c.channel })}</p>
      <h2 className="cl-title">{c.title}</h2>
      {play && on ? (
        <iframe
          className="cl-tube"
          src={playerFor(c.youtube)}
          title={c.title}
          allow="autoplay; encrypted-media; picture-in-picture"
          sandbox="allow-scripts allow-same-origin allow-presentation"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button className="cl-tube still" onClick={() => setPlay(true)}>
          <Icon name="play" size={54} />
          <span>{t('Play')}</span>
        </button>
      )}
    </>
  );
}

export function Scene({ c, on, say }: { c: Clip; on: boolean; say: Say }) {
  switch (c.k) {
    case 'sign':
      return <SignScene c={c} on={on} say={say} />;
    case 'letter':
      return <LetterScene c={c} on={on} say={say} />;
    case 'count':
      return <CountScene c={c} on={on} say={say} />;
    case 'word':
      return <WordScene c={c} on={on} say={say} />;
    case 'story':
      return <StoryScene c={c} on={on} say={say} />;
    case 'move':
      return <MoveScene c={c} on={on} say={say} />;
    case 'breathe':
      return <BreatheScene c={c} on={on} say={say} />;
    case 'face':
      return <FaceScene c={c} on={on} say={say} />;
    case 'partner':
      return <PartnerScene c={c} on={on} say={say} />;
    case 'ask':
      return (
        <>
          <p className="cl-over">{t('A quick question')}</p>
          <QuestionView q={c.q} />
        </>
      );
  }
}
