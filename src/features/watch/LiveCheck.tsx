/* Settings, "Helpers": how is my child doing right now? For grown-ups. */
import { type ReactNode, type RefObject, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CalmSettings } from '../calm/CalmSettings';
import { firstName, progress, todayStr } from '../kit/app';
import { t } from '../kit/i18n';
import { mountIn } from '../kit/mount';
import { Icon } from '../kit/ui';
import { atRest } from './breath';
import type { FaceReading, Feeling, Tip } from './face';
import { LINES, PUPILS } from './faceLines';
import { type Moment, type Problem, age, cam, canUse, listen, mic, news, turn } from './helpers';
import './strings';
import './watch.css';

type Level = 'off' | 'good' | 'warn' | 'bad';
const FEEL: Record<Feeling, { name: string; text: string; level: Level }> = {
  happy: { name: 'Happy', text: 'Smiling and relaxed.', level: 'good' },
  calm: { name: 'Calm', text: 'A relaxed face.', level: 'good' },
  thinking: { name: 'Thinking hard', text: 'Brows together, eyes on the screen and a quiet head.', level: 'good' },
  surprised: { name: 'Surprised', text: 'Brows up and eyes wide.', level: 'good' },
  tense: { name: 'A little tense', text: 'Watch for a few seconds.', level: 'warn' },
  frowning: { name: 'Frowning', text: 'Brows pulled down and together.', level: 'warn' },
  frustrated: { name: 'Frustrated', text: 'Brows down and lips pressed tight.', level: 'bad' },
  sad: { name: 'Sad', text: 'Inner brows up, corners of the mouth down.', level: 'bad' },
  upset: { name: 'Upset', text: 'A tense or crying face for several seconds. A calm break is offered.', level: 'bad' },
};
const TIPS: Record<Tip, string> = {
  closer: 'Move a little closer. The face is small in the picture.',
  back: 'Move back a little. The face does not fit in the picture.',
  light: 'It is too dark. Turn on a lamp in front of {name}.',
  edge: 'Move to the middle of the picture.',
  turn: 'Turn the screen towards {name}.',
};
const PROBLEM: Record<Problem, string> = {
  blocked: 'Not allowed yet. Open the site settings next to the web address, allow it, then try again.',
  none: 'None was found on this device.',
  busy: 'Another app is using it. Close that app, then try again.',
  failed: 'It could not start. Check your internet connection, then try again.',
  here: 'This window does not allow it. Open lahlahlearn.com in its own tab in Chrome, Edge or Safari.',
};
const BARS = [
  ['happy', 'Happy'],
  ['calm', 'Calm'],
  ['frowning', 'Frowning'],
  ['frustrated', 'Frustrated'],
  ['sad', 'Sad'],
  ['upset', 'Upset'],
] as const;

const percent = (v: number): string => Math.round(Math.min(1, Math.max(0, v)) * 100) + '%';

/** Draws the camera picture with the face points on it. */
function useFace(canvasRef: RefObject<HTMLCanvasElement | null>, level: Level, on: boolean): void {
  useEffect(() => {
    if (!on) return;
    const draw = () => {
      const c = canvasRef.current,
        v = cam.video;
      if (!c || !v?.videoWidth) return;
      const w = 640,
        h = Math.round((w * v.videoHeight) / v.videoWidth);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const g = c.getContext('2d')!;
      g.clearRect(0, 0, w, h);
      g.drawImage(v, 0, 0, w, h);
      const p = cam.points;
      if (!p) return;
      const ink = getComputedStyle(c).getPropertyValue(level === 'bad' ? '--coral' : level === 'warn' ? '--sun' : '--brand') || '#2f9e5b';
      g.fillStyle = 'rgba(255,255,255,.75)';
      g.globalAlpha = 0.55;
      for (const q of p) g.fillRect(q.x * w - 0.8, q.y * h - 0.8, 1.6, 1.6);
      g.globalAlpha = 1;
      g.lineWidth = 2.6;
      g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = ink;
      for (const line of LINES) {
        g.beginPath();
        line.forEach((i, k) => g[k ? 'lineTo' : 'moveTo'](p[i]!.x * w, p[i]!.y * h));
        g.stroke();
      }
      g.fillStyle = ink;
      for (const i of PUPILS)
        if (p[i]) {
          g.beginPath();
          g.arc(p[i].x * w, p[i].y * h, 4, 0, 7);
          g.fill();
        }
    };
    draw();
    return listen(draw);
  }, [canvasRef, level, on]);
}

/** How calm the face was in the last minute. The line has gaps where nobody was in the picture. */
function Minute({ list }: { list: Moment[] }) {
  const end = list[list.length - 1]?.t ?? 0,
    lines: [number, number][][] = [];
  let line: [number, number][] = [];
  for (const m of [...list, null]) {
    if (m && m.calm != null) line.push([300 - (end - m.t) / 200, 44 - m.calm * 40]);
    else {
      if (line.length > 1) lines.push(line);
      line = [];
    }
  }
  const at = (p: [number, number][]): string => p.map(q => q.map(n => n.toFixed(1)).join(',')).join(' ');
  return (
    <div className="hl-tr">
      <span className="hl-tl">{t('Calm, last minute')}</span>
      <svg viewBox="0 0 300 48" preserveAspectRatio="none" aria-hidden="true">
        {lines.map(p => (
          <g key={p[0]![0]}>
            <path d={`M${p[0]![0].toFixed(1)},48 L${at(p).replaceAll(' ', ' L')} L${p[p.length - 1]![0].toFixed(1)},48 Z`} />
            <polyline points={at(p)} />
          </g>
        ))}
      </svg>
    </div>
  );
}

function sentence(r: FaceReading | null, name: string): { title: string; text: string; level: Level } {
  const off = (title: string, text: string) => ({ title, text, level: 'off' as const });
  if (cam.state === 'camera') return off(t('Opening the camera…'), t('Your browser may ask for permission.'));
  if (cam.state === 'model') return off(t('Getting the face reader ready…'), t('The first time takes a little longer.'));
  if (cam.state === 'off') return off(t('Camera off'), t('Turn on the Focus helper below.'));
  if (!r?.here) return off(t('No face seen'), t('Sit {name} in front of the screen, about an arm away.', { name }));
  if (r.learned < 1)
    return off(
      t('Getting to know this face'),
      r.tip ? t(TIPS[r.tip], { name }) : t('A relaxed face for five seconds, please. {n}% done.', { n: Math.round(r.learned * 100) }),
    );
  if (r.quality < 0.2) return off(t('Hard to see'), t(TIPS[r.tip ?? 'turn'], { name }));
  const f = FEEL[r.feeling ?? 'calm'];
  return { title: t(f.name), text: t(f.text), level: f.level };
}

function head(r: FaceReading): string {
  if (Math.abs(r.turn) < 8 && Math.abs(r.nod) < 10) return t('Straight');
  return Math.abs(r.turn) >= Math.abs(r.nod)
    ? t(r.turn > 0 ? '{n}° to the left' : '{n}° to the right', { n: Math.abs(r.turn) })
    : t(r.nod > 0 ? '{n}° down' : '{n}° up', { n: Math.abs(r.nod) });
}

const Box = (p: { icon: string; name: string; level: Level; big: string; small: string; children: ReactNode }) => (
  <article className="hl-c" data-lv={p.level} data-k={p.icon}>
    <div className="hl-ch">
      <Icon name={p.icon} size={18} />
      <span>{p.name}</span>
    </div>
    <div className="hl-num">
      <b className="tn">{p.big}</b>
      <span>{p.small}</span>
    </div>
    {p.children}
  </article>
);
const Facts = ({ list }: { list: (readonly [string, string | number] | null)[] }) => (
  <dl className="hl-dl">
    {list.map(
      x =>
        x && (
          <div key={x[0]}>
            <dt>{x[0]}</dt>
            <dd className="tn">{x[1]}</dd>
          </div>
        ),
    )}
  </dl>
);

function Helper(p: {
  icon: string;
  name: string;
  about: string;
  state: string;
  alert?: boolean;
  today?: string;
  problem: Problem | null;
  on: boolean;
  starting: boolean;
  can: boolean;
  onTurn: () => void;
  children?: ReactNode;
}) {
  return (
    <div className="card stack wa-help">
      <div className="row">
        <span className="x3ico">
          <Icon name={p.icon} size={26} />
        </span>
        <div className="stack">
          <h3>{p.name}</h3>
          <span className="muted small">{p.about}</span>
        </div>
      </div>
      <div className="row between">
        <span className={'chip' + (p.alert ? ' sun' : '')}>{p.can || p.on ? p.state : t('Not available here')}</span>
        <span className="muted small tn">{p.today}</span>
      </div>
      {(p.problem || !p.can) && (
        <p className="fx-err" role="alert">
          {t(PROBLEM[p.problem ?? 'here'])}
        </p>
      )}
      <div className="row">
        <button className={'btn' + (p.on ? '' : ' pri')} disabled={p.starting || (!p.can && !p.on)} onClick={p.onTurn}>
          {p.starting ? t('Starting…') : p.on ? t('Turn off') : t('Turn on')}
        </button>
        {p.children}
      </div>
    </div>
  );
}

export function LiveCheck() {
  useSyncExternalStore(listen, news);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [picture, setPicture] = useState(false);
  const name = firstName() || t('your child'),
    on = cam.state === 'on',
    r = on ? cam.reading : null,
    here = !!r?.here,
    known = here && r!.learned >= 1,
    face = sentence(r, name),
    b = mic.reading,
    hears = mic.state === 'on',
    cries = hears && mic.crying >= 0.5,
    top = Math.max(0.0001, ...mic.curve);
  useFace(canvasRef, face.level, on && picture);

  const day = todayStr(),
    g = progress(),
    count = (k: string): number => (g?.[k] as Record<string, number> | undefined)?.[day] ?? 0,
    breaths = (g?.breath as Record<string, number[]> | undefined)?.[day]?.[0] ?? 0,
    look = (g?.focus as Record<string, number[]> | undefined)?.[day];

  const sum: [Level, string] =
    !on && !hears
      ? ['off', t('Helpers are off')]
      : face.level === 'bad' || cries || b?.state === 'fast'
        ? ['bad', t('Needs a calm break')]
        : on && (!here || (known && (face.level === 'warn' || r!.tired || !r!.looking)))
          ? ['warn', t('Needs a little help')]
          : ['good', t('All calm')];
  const focus = r?.focus ?? null;

  return (
    <>
      <p className="muted wa-lead">
        {t('For grown-ups. The helpers offer {name} a break when it gets too much. They stay on until you switch them off.', { name })}
      </p>
      <section className="hl" aria-label={t('Live check-in')}>
        <header className="hl-h">
          <div className="stack">
            <span className="hl-k">{t('Live check-in')}</span>
            <h3>{t('How {name} is doing right now', { name })}</h3>
          </div>
          <span className="hl-st" data-lv={sum[0]} role="status">
            <i />
            <b>{sum[1]}</b>
          </span>
        </header>
        <div className="hl-g">
          <article className="hl-c hl-face" data-lv={face.level}>
            <div className="hl-ch">
              <Icon name="smile" size={18} />
              <span>{t('Face')}</span>
              <small>{on && cam.points ? t('{n} face points', { n: cam.points.length }) : ''}</small>
            </div>
            <div className="hl-big">
              <b>{face.title}</b>
              <span>{face.text}</span>
            </div>
            <div className="hl-bars">
              {BARS.map(([k, label]) => (
                <div className="hl-bar" data-k={k} key={k}>
                  <span>{t(label)}</span>
                  <i>
                    <u style={{ width: known ? percent(r!.scores[k]) : 0 }} />
                  </i>
                  <b className="tn">{known ? percent(r!.scores[k]) : '–'}</b>
                </div>
              ))}
            </div>
            <Minute list={on ? cam.minute : []} />
          </article>

          <Box
            icon="eye"
            name={t('Attention')}
            level={focus == null ? 'off' : focus >= 0.7 ? 'good' : focus >= 0.4 ? 'warn' : 'bad'}
            big={!on ? '–' : focus == null ? '…' : percent(focus)}
            small={!on ? t('Camera off') : focus == null ? t('Measuring') : t('looking, last 20 s')}
          >
            <div className="hl-m">
              <u style={{ width: percent(focus ?? 0) }} />
            </div>
            <Facts
              list={[
                [t('Looking'), !on ? '–' : !here ? t('Not at the screen') : r!.looking ? t('At the screen') : t('Looking away')],
                [t('Head turn'), known ? head(r!) : '–'],
                [t('Blinks a minute'), on ? (r?.blinks ?? '…') : '–'],
              ]}
            />
          </Box>

          <Box
            icon="sun"
            name={t('Energy')}
            level={!here ? 'off' : r!.tired ? 'warn' : 'good'}
            big={!here ? '–' : r!.tired ? t('Sleepy') : t('Awake')}
            small={
              !on
                ? t('Camera off')
                : !here
                  ? t('No face seen')
                  : r!.tired
                    ? t('Eyes closing or yawning. A calm break opens by itself.')
                    : t('Eyes open and alert')
            }
          >
            <Facts
              list={[
                [t('Eye openness'), known ? percent(r!.eyes) : '–'],
                [t('Eyes closed, last 30 s'), !on ? '–' : r?.closed == null ? '…' : percent(r.closed)],
                [t('Yawns, last 90 s'), on ? (r?.yawns ?? 0) : '–'],
              ]}
            />
          </Box>

          <Box
            icon="mic"
            name={t('Breathing')}
            level={!hears ? 'off' : cries || b?.state === 'fast' ? 'bad' : b?.rate ? 'good' : 'off'}
            big={!hears ? '–' : b?.rate ? String(Math.round(b.rate)) : '…'}
            small={
              !hears
                ? t('Microphone off')
                : cries
                  ? t('This sounds like crying')
                  : b?.rate
                    ? t('breaths a minute')
                    : b?.state === 'quiet'
                      ? t('Too quiet to hear the breathing')
                      : t('It needs about 20 seconds without talking.')
            }
          >
            <svg className="hl-wave" viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true">
              {hears && mic.curve.length > 2 && (
                <polyline
                  points={mic.curve
                    .map((v, i) => `${((i / (mic.curve.length - 1)) * 300).toFixed(1)},${(38 - (v / top) * 34).toFixed(1)}`)
                    .join(' ')}
                />
              )}
            </svg>
            <Facts
              list={[
                [
                  t('Pattern'),
                  !hears
                    ? '–'
                    : t(
                        b?.state === 'fast'
                          ? 'Fast'
                          : b?.state === 'calm'
                            ? 'Calm and slow'
                            : b?.state === 'steady'
                              ? 'Steady'
                              : b?.state === 'quiet'
                                ? 'Too quiet'
                                : 'Measuring',
                      ),
                ],
                [t('Calm range'), t('under {n} a minute', { n: atRest(age()) })],
                [t('Crying'), mic.ears === 'on' ? percent(mic.crying) : mic.ears === 'coming' ? '…' : '–'],
              ]}
            />
          </Box>
        </div>
        <p className="hl-foot">
          {t('Breaks today: {a} upset · {b} sleepy · {c} focus · {d} breathing', {
            a: count('upsetN'),
            b: count('tiredN'),
            c: count('focusN'),
            d: breaths,
          })}
        </p>
      </section>

      <div className="g2">
        <Helper
          icon="eye"
          name={t('Focus helper')}
          about={t('Camera · attention, feelings, tiredness')}
          state={
            cam.state === 'off'
              ? t('Off')
              : !on
                ? t('Starting…')
                : !here
                  ? t('No face seen')
                  : known && r!.upset
                    ? t('Looks upset')
                    : known && r!.tired
                      ? t('Looks sleepy')
                      : r!.looking
                        ? t('Looking at the screen')
                        : t('Looking away')
          }
          alert={on && (!here || !r!.looking)}
          today={look && look[1]! > 10 ? t('Today: {n}% focus', { n: Math.round((look[0]! / look[1]!) * 100) }) : ''}
          problem={cam.problem}
          on={cam.state !== 'off'}
          starting={cam.state === 'camera' || cam.state === 'model'}
          can={canUse('camera')}
          onTurn={() => turn('camera', cam.state === 'off')}
        >
          <label className="row small">
            <input type="checkbox" checked={picture} onChange={e => setPicture(e.target.checked)} /> {t('Show preview')}
          </label>
          <canvas ref={canvasRef} hidden={!on || !picture} aria-hidden="true" />
        </Helper>
        <Helper
          icon="mic"
          name={t('Breathing helper')}
          about={t('Microphone · fast breathing and crying')}
          state={
            mic.state === 'off'
              ? t('Off')
              : !hears
                ? t('Starting…')
                : cries
                  ? t('This sounds like crying')
                  : t(
                      b?.state === 'fast'
                        ? 'Breathing is fast'
                        : b?.state === 'calm'
                          ? 'Breathing is calm'
                          : b?.state === 'steady'
                            ? 'Breathing is steady'
                            : b?.state === 'quiet'
                              ? 'Too quiet. Sit closer.'
                              : 'Listening…',
                    )
          }
          alert={cries || b?.state === 'fast'}
          today={b?.rate ? t('about {n} breaths a minute', { n: Math.round(b.rate) }) : ''}
          problem={mic.problem}
          on={mic.state !== 'off'}
          starting={mic.state === 'starting'}
          can={canUse('microphone')}
          onTurn={() => turn('microphone', mic.state === 'off')}
        >
          {mic.ears === 'cannot' && (
            <p className="muted small">{t('This device cannot tell crying from other sounds. The breathing still works.')}</p>
          )}
        </Helper>
      </div>

      <CalmSettings />

      <div className="card flat stack">
        <b>{t('Private')}</b>
        <p className="muted small">
          {t('Video and sound stay on this device and are never recorded. The readings are estimates and not medical advice.')}{' '}
          {t('Some children listen well without looking, and show feelings in their own way. Take this as a hint. You know {name} best.', {
            name,
          })}
        </p>
      </div>
    </>
  );
}

export function show(box: HTMLElement): void {
  mountIn(box, <LiveCheck />);
}
