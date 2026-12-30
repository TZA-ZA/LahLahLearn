/* The calm corner: a tent at night where the child's friend breathes, slower and slower. One thing at a time, few words,
   always the same order, and small lamps that show how much is left. */
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { mic } from '../watch/heard';
import { way } from '../../app/family/ways.js';
import { setSayCalm } from '../../app/voice/say.js';
import { chime, firstName, sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { Icon } from '../kit/ui';
import type { Reason } from './bridge';
import { Friend, type Pose } from './Friend';
import { Lights } from './Lights';
import { at, type Breath, BREATHS, breathOf, HUGS, hugOf, resting } from './pace';
import { WhereHurts } from '../hurt/WhereHurts';
import { calmSound } from './sound';
import './calm.css';
import './strings';

export type Ending = 'better' | 'left' | 'told';
type View = 'breathe' | 'hug' | 'lights' | 'how' | 'tell';

/** What the friend says first. Never what the child did wrong. */
function hello(auto: boolean, why: Reason[]): string {
  const w = why[0];
  if (!auto || !w) return t('Let us breathe together.');
  if (w === 'tired') return t('You look sleepy. Let us rest.');
  if (w === 'breath') return t('Let us slow down together.');
  if (w === 'wrong') return t('That was tricky. Let us rest a moment.');
  if (w === 'face' || w === 'body' || w === 'loud' || w === 'cry') return t('It is okay. I am here with you.');
  return t('That was a lot. Let us rest a moment.');
}
/** During a calm break every other voice is quiet. This one may speak, slowly. */
function speak(text: string): void {
  setSayCalm(1);
  sayIfOn(text);
  setSayCalm(0);
}
const SOUND = 'll.calmsound';
/** Quiet from the start for a child who does not like sounds, or when it was loud. */
function soundFirst(why: Reason[]): boolean {
  const mine = localStorage.getItem(SOUND);
  if (mine) return mine === 'on';
  return !why.includes('loud') && !way('quiet');
}

const TELL = [
  { id: 'break', pic: 'rooms/calm', say: 'I need a break.' },
  { id: 'loud', pic: 'faces/tiger-worried', say: 'It is too loud.' },
  { id: 'hug', pic: 'things/heart', say: 'I would like a hug.' },
  { id: 'stay', pic: 'rooms/friends', say: 'Please stay with me.' },
  { id: 'alone', pic: 'scenes/no', say: 'Please leave me alone.' },
  { id: 'hurt', pic: 'faces/panda-sad', say: 'Something hurts.' },
] as const;

export function Corner({ auto, why, onEnd }: { auto: boolean; why: Reason[]; onEnd: (e: Ending, breaths: number) => void }) {
  const [view, setView] = useState<View>('breathe'),
    [cue, setCue] = useState(() => hello(auto, why)),
    [lamps, setLamps] = useState(0),
    [sound, setSound] = useState(() => soundFirst(why)),
    [card, setCard] = useState<string | null>(null),
    [begun, setBegun] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null),
    poseRef = useRef<Pose>({ strip: 'in', u: 0.22, blow: 0 }),
    fullRef = useRef(0),
    breathsRef = useRef(0),
    calmRef = useRef<ReturnType<typeof calmSound>>(null);
  const hug = view === 'hug',
    moving = view === 'breathe' || view === 'hug',
    all = hug ? HUGS : BREATHS;

  useEffect(() => {
    boxRef.current?.focus({ preventScroll: true });
    speak(hello(auto, why));
    // only once, when it opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    calmRef.current = sound ? calmSound() : null;
    return () => calmRef.current?.stop();
  }, [sound]);

  /* the breath, or the squeeze */
  useEffect(() => {
    const list: Breath[] = moving
        ? hug
          ? Array.from({ length: HUGS }, hugOf)
          : Array.from({ length: BREATHS }, (_, i) => breathOf(i, mic()))
        : [],
      began = performance.now(),
      wait = hug ? 1.6 : breathsRef.current ? 1.2 : 2.6;
    let raf = 0,
      part = '',
      done = 0,
      last = began,
      b = fullRef.current;
    const step = (now: number): void => {
      raf = requestAnimationFrame(step);
      const dt = Math.min(0.1, (now - last) / 1000),
        s = (now - began) / 1000 - wait;
      last = now;
      // before the first breath the friend looks up, with the air already low
      let n = moving ? null : resting((now - began) / 1000),
        target = n ? n.b : 0;
      if (moving && s >= 0) {
        n = at(s, list);
        target = n.b;
        if (n.i > done) {
          done = n.i;
          if (!hug) breathsRef.current++;
          setLamps(done);
          setBegun(true);
        }
        if (n.over) {
          cancelAnimationFrame(raf);
          const words = firstName() ? t('How do you feel now, {name}?', { name: firstName() }) : t('How do you feel now?');
          setCue(words);
          speak(words);
          setView('how');
          return;
        }
        if (part !== n.part + n.i) {
          part = n.part + n.i;
          const text = hug ? (n.part === 'in' ? t('Hold tight') : t('Let go')) : n.part === 'in' ? t('Breathe in') : t('Breathe out');
          setCue(text);
          // the voice helps to start, then the light and the sound are enough
          if (n.i < 2) speak(text);
        }
      }
      const old = b;
      b += (target - b) * Math.min(1, dt * (n ? 60 : 2.4));
      fullRef.current = b;
      const flow = n ? Math.abs(b - old) / (dt || 1) : 0,
        out = n?.part === 'out';
      if (moving && hug) poseRef.current = { strip: 'hug', u: b, blow: 0 };
      else if (n) poseRef.current = { strip: n.part, u: n.u, blow: out && moving ? Math.min(1, flow * 2.2) : 0 };
      else poseRef.current = { strip: 'in', u: 0.22, blow: 0 };
      boxRef.current?.style.setProperty('--b', b.toFixed(3));
      calmRef.current?.breath(b, moving ? flow : 0, out);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [view, hug, moving]);

  const pose = useCallback(() => poseRef.current, []);
  const end = (e: Ending) => onEnd(e, breathsRef.current);
  const show = (v: View, words: string) => {
    chime(1);
    setLamps(0);
    setCard(null);
    setCue(words);
    speak(words);
    setView(v);
  };
  // nobody has to stay. When it opened by itself, the way out comes after the first breath, so that a wild tap does not close it
  const free = !auto || begun || !moving;
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !free) return;
      e.stopPropagation();
      onEnd('left', breathsRef.current);
    };
    document.addEventListener('keydown', key, true);
    return () => document.removeEventListener('keydown', key, true);
  }, [free, onEnd]);

  return (
    <div
      className="ca"
      data-view={view}
      ref={boxRef}
      role="dialog"
      aria-modal="true"
      aria-label={t('Calm corner')}
      tabIndex={-1}
      style={{ '--b': 0 } as CSSProperties}
    >
      <picture className="ca-place" aria-hidden="true">
        <source media="(max-aspect-ratio: 4/5)" srcSet="assets/calm/tall.webp" />
        <img src="assets/calm/wide.webp" alt="" draggable={false} />
      </picture>
      <div className="ca-spot" aria-hidden="true">
        <i className="ca-glow" />
        <i className="ca-shade" />
        <Friend pose={pose} />
      </div>
      {view === 'lights' && <Lights />}

      <button
        className="ca-round ca-snd"
        aria-pressed={sound}
        aria-label={sound ? t('Soft sound is on') : t('Soft sound is off')}
        onClick={() => {
          localStorage.setItem(SOUND, sound ? 'off' : 'on');
          setSound(!sound);
        }}
      >
        <Icon name={sound ? 'vol' : 'volx'} size={22} />
      </button>
      {free && view !== 'tell' && (
        <button className="ca-round ca-x" aria-label={t('Close')} onClick={() => end('left')}>
          <Icon name="x" size={22} />
        </button>
      )}

      {view !== 'tell' && (
        <div className="ca-top">
          {moving && <Lamps on={lamps} all={all} />}
          <p className="ca-cue" key={cue} aria-live="polite">
            {cue}
          </p>
        </div>
      )}

      {moving && free && (
        <div className="ca-foot">
          <button className="ca-ok" onClick={() => end('better')}>
            {t('I feel better')}
          </button>
          <div className="ca-more">
            {view !== 'hug' && <Way pic="things/heart" name={t('Big hug')} onClick={() => show('hug', t('Hug yourself. Hold tight.'))} />}
            {view === 'hug' && (
              <Way pic="things/cloud" name={t('Breathe')} onClick={() => show('breathe', t('Let us breathe together.'))} />
            )}
            <Way pic="things/star" name={t('Quiet lights')} onClick={() => show('lights', t('Move your finger slowly.'))} />
            <Way pic="rooms/talk" name={t('Tell somebody')} onClick={() => show('tell', t('What do you need?'))} />
          </div>
        </div>
      )}
      {view === 'lights' && (
        <div className="ca-foot">
          <button className="ca-ok" onClick={() => end('better')}>
            {t('I feel better')}
          </button>
        </div>
      )}

      {view === 'how' && (
        <How
          onBetter={() => end('better')}
          onSame={() =>
            hug || lamps === HUGS ? show('lights', t('Move your finger slowly.')) : show('hug', t('Hug yourself. Hold tight.'))
          }
          onSad={() => show('tell', t('What do you need?'))}
        />
      )}
      {view === 'tell' && (
        <div className="ca-tell">
          {card === 'hurt' ? (
            <div className="ca-where">
              <WhereHurts />
            </div>
          ) : card ? (
            <button className="ca-big" onClick={() => setCard(null)}>
              <img src={`assets/${TELL.find(x => x.id === card)!.pic}.webp`} alt="" draggable={false} />
              <b>{t(TELL.find(x => x.id === card)!.say)}</b>
              <span>{t('Show this to a grown-up.')}</span>
            </button>
          ) : (
            <>
              <h2>{t('What do you need?')}</h2>
              <div className="ca-cards">
                {TELL.map(x => (
                  <button
                    key={x.id}
                    onClick={() => {
                      setCard(x.id);
                      speak(t(x.say));
                    }}
                  >
                    <img src={`assets/${x.pic}.webp`} alt="" draggable={false} />
                    <b>{t(x.say)}</b>
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="ca-row">
            <button className="ca-ok" onClick={() => end('told')}>
              {t('I am okay now')}
            </button>
            <button className="ca-soft" onClick={() => (card ? setCard(null) : show('breathe', t('Let us breathe together.')))}>
              {card ? t('Back') : t('Breathe')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/** A string of lamps over the tent. With every breath one more is lit, so it is easy to see how much is left. */
function Lamps({ on, all }: { on: number; all: number }) {
  const spots = Array.from({ length: all }, (_, i) => {
    const u = (i + 1) / (all + 1);
    return { x: u * 300, y: 6 + 4 * 34 * u * (1 - u) };
  });
  return (
    <svg className="ca-lamps" viewBox="0 0 300 72" role="img" aria-label={t('{n} of {all}', { n: on, all })}>
      <path d="M0 6Q150 74 300 6" />
      {spots.map((p, i) => (
        <g key={i} className={i < on ? 'on' : i === on ? 'now' : ''} transform={`translate(${p.x} ${p.y})`}>
          <circle className="halo" cy="14" r="17" />
          <rect x="-3.4" y="-1" width="6.8" height="6" rx="1.6" />
          <ellipse cy="14" rx="8" ry="10" />
        </g>
      ))}
    </svg>
  );
}

function Way({ pic, name, onClick }: { pic: string; name: string; onClick: () => void }) {
  return (
    <button onClick={onClick}>
      <i className={pic.startsWith('things') ? '' : 'full'}>
        <img src={`assets/${pic}.webp`} alt="" draggable={false} />
      </i>
      <b>{name}</b>
    </button>
  );
}

function How(p: { onBetter: () => void; onSame: () => void; onSad: () => void }) {
  return (
    <div className="ca-how">
      {(
        [
          ['bear-happy', t('Better'), p.onBetter],
          ['bear-tired', t('The same'), p.onSame],
          ['bear-sad', t('Not good'), p.onSad],
        ] as const
      ).map(([pic, name, f]) => (
        <button key={pic} onClick={f}>
          <img src={`assets/faces/${pic}.webp`} alt="" draggable={false} />
          <b>{name}</b>
        </button>
      ))}
    </div>
  );
}
