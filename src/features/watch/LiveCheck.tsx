/* Settings, "Helpers": how is my child doing right now? For grown-ups. */
import { type RefObject, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { firstName, progress, todayStr } from '../kit/app';
import { t } from '../kit/i18n';
import { mountIn } from '../kit/mount';
import { Icon } from '../kit/ui';
import type { FaceReading, Feeling, Tip } from './face';
import { LINES, PUPILS } from './faceLines';
import { type Moment, type Problem, cam, canUse, listen, mic, news, startCamera, startMic, stopCamera, stopMic } from './helpers';
import './strings';
import './watch.css';

const FEEL: Record<Feeling, { name: string; text: string; tone: 'good' | 'warn' | 'bad' }> = {
  happy: { name: 'Happy', text: 'Smiling and relaxed.', tone: 'good' },
  calm: { name: 'Calm', text: 'A relaxed face.', tone: 'good' },
  thinking: { name: 'Thinking hard', text: 'Brows together, eyes on the screen and a quiet head.', tone: 'good' },
  surprised: { name: 'Surprised', text: 'Brows up and eyes wide.', tone: 'good' },
  tense: { name: 'A little tense', text: 'Watch for a few seconds.', tone: 'warn' },
  frowning: { name: 'Frowning', text: 'Brows pulled down and together.', tone: 'warn' },
  frustrated: { name: 'Frustrated', text: 'Brows down and lips pressed tight.', tone: 'bad' },
  sad: { name: 'Sad', text: 'Inner brows up, corners of the mouth down.', tone: 'bad' },
  upset: { name: 'Upset', text: 'A tense or crying face for several seconds. A calm break is offered.', tone: 'bad' },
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
] as const;

const percent = (v: number): string => Math.round(Math.min(1, Math.max(0, v)) * 100) + '%';

/** Draws the face points, with or without the camera picture under them. */
function useFace(canvasRef: RefObject<HTMLCanvasElement | null>, tone: string, picture: boolean): void {
  useEffect(() => {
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
      if (picture) g.drawImage(v, 0, 0, w, h);
      const p = cam.points;
      if (!p) return;
      const ink = getComputedStyle(c).getPropertyValue(tone === 'bad' ? '--coral' : tone === 'warn' ? '--sun' : '--brand') || '#2f9e5b';
      g.fillStyle = picture ? 'rgba(255,255,255,.75)' : getComputedStyle(c).getPropertyValue('--muted') || '#888';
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
  }, [canvasRef, tone, picture]);
}

function Minute({ list }: { list: Moment[] }) {
  if (!list.length) return null;
  const end = list[list.length - 1]!.t,
    x = (at: number) => 300 - (end - at) / 200;
  // the calm line has gaps where nobody was in the picture
  const lines: string[] = [];
  let line: string[] = [];
  list.forEach((m, i) => {
    if (m.calm != null) line.push(`${x(m.t).toFixed(1)},${(34 - m.calm * 28).toFixed(1)}`);
    if ((m.calm == null || i === list.length - 1) && line.length) {
      if (line.length > 1) lines.push(line.join(' '));
      line = [];
    }
  });
  const spans = (yes: (m: Moment) => boolean): [number, number][] => {
    const out: [number, number][] = [];
    list.forEach((m, i) => {
      if (!yes(m)) return;
      const a = x(m.t),
        b = i < list.length - 1 ? x(list[i + 1]!.t) : 300,
        last = out[out.length - 1];
      if (last && a - last[1] < 0.6) last[1] = b;
      else out.push([a, b]);
    });
    return out;
  };
  return (
    <figure className="wa-minute">
      <figcaption>{t('The last minute')}</figcaption>
      <div>
        <span>{t('Calm')}</span>
        <svg viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true">
          <line x1="0" x2="300" y1="34" y2="34" />
          {lines.map(l => (
            <polyline key={l.slice(0, 12)} points={l} />
          ))}
        </svg>
      </div>
      <div>
        <span>{t('Eyes on the screen')}</span>
        <svg viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
          <rect className="wa-back" x="0" y="2" width="300" height="8" rx="2" />
          {spans(m => m.looking).map(([a, b]) => (
            <rect key={a} x={a} y="2" width={Math.max(0.8, b - a)} height="8" />
          ))}
        </svg>
      </div>
      <div>
        <span>{t('Eyes closed')}</span>
        <svg viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
          <rect className="wa-back" x="0" y="2" width="300" height="8" rx="2" />
          {spans(m => m.shut).map(([a, b]) => (
            <rect key={a} className="wa-shut" x={a} y="2" width={Math.max(0.8, b - a)} height="8" />
          ))}
        </svg>
      </div>
      <p aria-hidden="true">
        <i />
        <span>{t('1 minute ago')}</span>
        <span>{t('Now')}</span>
      </p>
    </figure>
  );
}

function sentence(r: FaceReading | null, name: string): { title: string; text: string; tone: 'off' | 'good' | 'warn' | 'bad' } {
  if (cam.state === 'camera') return { title: t('Opening the camera…'), text: t('Your browser may ask for permission.'), tone: 'off' };
  if (cam.state === 'model')
    return { title: t('Getting the face reader ready…'), text: t('The first time takes a little longer.'), tone: 'off' };
  if (cam.state === 'off')
    return { title: t('The camera helper is off'), text: t('Turn it on to see how {name} is doing.', { name }), tone: 'off' };
  if (!r?.here)
    return { title: t('Nobody in the picture'), text: t('Sit {name} in front of the screen, about an arm away.', { name }), tone: 'off' };
  if (r.learned < 1)
    return {
      title: t('Getting to know this face'),
      text: r.tip ? t(TIPS[r.tip], { name }) : t('A relaxed face for five seconds, please. {n}% done.', { n: Math.round(r.learned * 100) }),
      tone: 'off',
    };
  if (r.tired) return { title: t('Sleepy'), text: t('Eyes closing or yawning. A calm break opens by itself.'), tone: 'warn' };
  if (r.quality < 0.2) return { title: t('Hard to see'), text: t(TIPS[r.tip ?? 'turn'], { name }), tone: 'off' };
  const f = FEEL[r.feeling ?? 'calm'];
  return { title: t(f.name), text: t(f.text), tone: f.tone };
}

export function LiveCheck() {
  useSyncExternalStore(listen, news);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [picture, setPicture] = useState(false);
  const name = firstName() || t('your child'),
    r = cam.reading,
    on = cam.state === 'on',
    now = sentence(r, name),
    known = on && !!r?.here && r.learned >= 1 && !!r.feeling;
  useFace(canvasRef, now.tone, picture);

  const day = todayStr(),
    g = progress(),
    count = (k: string): number => (g?.[k] as Record<string, number> | undefined)?.[day] ?? 0,
    breaths = (g?.breath as Record<string, number[]> | undefined)?.[day]?.[0] ?? 0,
    look = (g?.focus as Record<string, number[]> | undefined)?.[day];
  const b = mic.reading,
    curve = mic.curve,
    top = Math.max(0.0001, ...curve),
    cries = mic.crying >= 0.5;

  return (
    <div className="wa">
      <p className="wa-lead">
        {t('For grown-ups. The helpers offer {name} a break when it gets too much. You can switch them on and off here.', { name })}
      </p>

      <section className="wa-face" aria-label={t('Camera helper')}>
        <div className={'wa-view' + (on ? '' : ' off')}>
          <canvas ref={canvasRef} hidden={!on} aria-hidden="true" />
          {!on && <Icon name="eye" size={44} />}
          {on && (
            <button className="btn ghost sm" onClick={() => setPicture(!picture)}>
              {picture ? t('Hide the camera picture') : t('Show the camera picture')}
            </button>
          )}
        </div>
        <div className="wa-say" data-tone={now.tone}>
          <h2 className="h3">
            <span role="status">{now.title}</span>
          </h2>
          <p>{now.text}</p>
          {known && r?.tip && <p className="wa-tip">{t(TIPS[r.tip], { name })}</p>}
          {cam.problem && (
            <p className="fx-err" role="alert">
              {t(PROBLEM[cam.problem])}
            </p>
          )}
          <button
            className={'btn ' + (cam.state === 'off' ? 'pri' : 'ghost')}
            disabled={!canUse('camera')}
            onClick={() => (cam.state === 'off' ? void startCamera() : stopCamera())}
          >
            {cam.state === 'off' ? t('Turn on the camera helper') : t('Turn off the camera helper')}
          </button>
          {!canUse('camera') && <p className="fx-small">{t(PROBLEM.here)}</p>}
          {known && r && (
            <dl className="wa-bars">
              {BARS.map(([k, label]) => (
                <div key={k} data-k={k}>
                  <dt>{t(label)}</dt>
                  <dd>
                    <i>
                      <u style={{ width: percent(r.scores[k]) }} />
                    </i>
                    <span>{percent(r.scores[k])}</span>
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {on && (
          <div className="wa-more">
            <Minute list={cam.minute} />
            <dl className="wa-facts">
              <div>
                <dt>{t('Eyes on the screen, last 20 seconds')}</dt>
                <dd>{r?.focus == null ? '…' : percent(r.focus)}</dd>
              </div>
              <div>
                <dt>{t('Head')}</dt>
                <dd>
                  {!r?.here || r.learned < 1
                    ? '–'
                    : Math.abs(r.turn) < 8 && Math.abs(r.nod) < 10
                      ? t('Facing the screen')
                      : Math.abs(r.turn) >= Math.abs(r.nod)
                        ? t(r.turn > 0 ? '{n}° to the left' : '{n}° to the right', { n: Math.abs(r.turn) })
                        : t(r.nod > 0 ? '{n}° down' : '{n}° up', { n: Math.abs(r.nod) })}
                </dd>
              </div>
              <div>
                <dt>{t('Blinks a minute')}</dt>
                <dd>{r?.blinks ?? '…'}</dd>
              </div>
              <div>
                <dt>{t('Eyes closed, last 30 seconds')}</dt>
                <dd>{r?.closed == null ? '…' : percent(r.closed)}</dd>
              </div>
              <div>
                <dt>{t('Yawns, last 90 seconds')}</dt>
                <dd>{r?.yawns ?? 0}</dd>
              </div>
              <div>
                <dt>{t('Face points read')}</dt>
                <dd>{cam.points ? cam.points.length : '–'}</dd>
              </div>
              <div>
                <dt>{t('Pictures read each second')}</dt>
                <dd>{cam.speed}</dd>
              </div>
            </dl>
            <p className="fx-small">
              {t(
                'Some children listen well without looking, and show feelings in their own way. Take this as a hint. You know {name} best.',
                { name },
              )}
            </p>
          </div>
        )}
      </section>

      <section className="wa-breath" aria-label={t('Microphone helper')}>
        <div>
          <h2 className="h3">
            <span role="status">
              {mic.state === 'off'
                ? t('The microphone helper is off')
                : cries
                  ? t('This sounds like crying')
                  : b?.rate
                    ? t('About {n} breaths a minute', { n: Math.round(b.rate) })
                    : b?.state === 'quiet'
                      ? t('Too quiet to hear the breathing')
                      : t('Listening…')}
            </span>
          </h2>
          <p>
            {mic.state === 'off'
              ? t('It hears crying and fast breathing. For the breathing, the device has to be close to {name}.', { name })
              : cries
                ? t('A calm break starts by itself when it goes on.')
                : b?.state === 'fast'
                  ? t('Fast breathing. A calm break is offered when it goes on.')
                  : b?.rate
                    ? t(
                        b.state === 'calm'
                          ? 'That is a calm speed for a child at rest.'
                          : 'A little quicker than at rest, as after playing.',
                      )
                    : b?.state === 'quiet'
                      ? t('Move the device a little closer.')
                      : t('It needs about 20 seconds without talking.')}
          </p>
          {mic.problem && (
            <p className="fx-err" role="alert">
              {t(PROBLEM[mic.problem])}
            </p>
          )}
        </div>
        {mic.state === 'on' && curve.length > 2 && (
          <svg viewBox="0 0 300 48" preserveAspectRatio="none" aria-hidden="true" data-fast={b?.state === 'fast' || undefined}>
            <polyline
              points={curve.map((v, i) => `${((i / (curve.length - 1)) * 300).toFixed(1)},${(45 - (v / top) * 41).toFixed(1)}`).join(' ')}
            />
          </svg>
        )}
        <button
          className={'btn ' + (mic.state === 'off' ? 'pri' : 'ghost')}
          disabled={mic.state === 'starting' || !canUse('microphone')}
          onClick={() => (mic.state === 'off' ? void startMic() : stopMic())}
        >
          {mic.state === 'off' ? t('Turn on the microphone helper') : t('Turn off the microphone helper')}
        </button>
        {mic.ears === 'on' && (
          <dl className="wa-bars">
            <div data-k="cry">
              <dt>{t('Crying')}</dt>
              <dd>
                <i>
                  <u style={{ width: percent(mic.crying) }} />
                </i>
                <span>{percent(mic.crying)}</span>
              </dd>
            </div>
          </dl>
        )}
        {mic.ears === 'coming' && <p className="fx-small">{t('Getting ready to hear crying…')}</p>}
        {mic.ears === 'cannot' && (
          <p className="fx-small">{t('This device cannot tell crying from other sounds. The breathing still works.')}</p>
        )}
      </section>

      <div className="wa-day">
        <h2 className="h3">{t('Today')}</h2>
        <dl className="wa-facts">
          <div>
            <dt>{t('Eyes on the screen while learning')}</dt>
            <dd>{look && look[1]! > 10 ? percent(look[0]! / look[1]!) : '–'}</dd>
          </div>
          <div>
            <dt>{t('Breaks because of feelings')}</dt>
            <dd>{count('upsetN')}</dd>
          </div>
          <div>
            <dt>{t('Breaks because of tiredness')}</dt>
            <dd>{count('tiredN')}</dd>
          </div>
          <div>
            <dt>{t('Breaks because of looking away')}</dt>
            <dd>{count('focusN')}</dd>
          </div>
          <div>
            <dt>{t('Breaks because of fast breathing')}</dt>
            <dd>{breaths}</dd>
          </div>
        </dl>
        <p className="fx-small">
          {t('Video and sound stay on this device and are never recorded. The readings are estimates and not medical advice.')}
        </p>
      </div>
    </div>
  );
}

export function show(box: HTMLElement): void {
  mountIn(box, <LiveCheck />);
}
