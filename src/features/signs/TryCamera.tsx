import type { HandLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision';
import { useEffect, useRef, useState } from 'react';
import { child, say } from '../kit/app';
import { t } from '../kit/i18n';
import { Icon } from '../kit/ui';
import { type CameraProblem, closeCamera, handModel, openCamera } from '../kit/vision';
import targets from './data/hands.json';
import type { Sign, SignLang } from './library';
import { type FingerName, type Hand, type Hint, matchEither, type P3 } from './match';

type Targets = Record<string, Record<string, { r?: number[][]; l?: number[][] }>>;
/** One-handed letters and numbers can be checked. Signs that move or use both hands are for copying. */
export function targetOf(lang: SignLang, sign: Sign): Hand | null {
  const h = (targets as unknown as Targets)[lang]?.[sign.id];
  return h?.r && !h.l && !['L-j', 'L-z'].includes(sign.id) ? (h.r as unknown as Hand) : null;
}

const FINGER: Record<FingerName, string> = {
  thumb: 'thumb',
  pointer: 'pointer finger',
  middle: 'middle finger',
  ring: 'ring finger',
  little: 'little finger',
};
export function hintText(h: Hint | null): string {
  if (!h) return t('Hold it there.');
  if (h.kind === 'open') return t('Stretch out your {finger}.', { finger: t(FINGER[h.finger]) });
  if (h.kind === 'bend') return t('Curl in your {finger}.', { finger: t(FINGER[h.finger]) });
  if (h.kind === 'touch') return t('Touch your thumb to your {finger}.', { finger: t(FINGER[h.finger]) });
  if (h.kind === 'thumb') return t('Look at the thumb again.');
  if (h.kind === 'apart') return t('Open your fingers a little.');
  if (h.kind === 'together') return t('Put your fingers close together.');
  return t('Turn your hand to match the picture.');
}

const HOLD = 900;
const CHAINS = [
  [0, 1, 2, 3, 4],
  [0, 5, 6, 7, 8],
  [5, 9, 10, 11, 12],
  [9, 13, 14, 15, 16],
  [13, 17, 18, 19, 20],
];

const mix = (a: P3, b: P3): P3 => [a[0] * 0.45 + b[0] * 0.55, a[1] * 0.45 + b[1] * 0.55, a[2] * 0.45 + b[2] * 0.55];

function draw(c: HTMLCanvasElement, v: HTMLVideoElement, pts: NormalizedLandmark[] | undefined, fit: number[]) {
  const g = c.getContext('2d');
  if (!g) return;
  if (c.width !== v.videoWidth) {
    c.width = v.videoWidth;
    c.height = v.videoHeight;
  }
  g.clearRect(0, 0, c.width, c.height);
  if (!pts) return;
  g.lineCap = g.lineJoin = 'round';
  CHAINS.forEach((chain, f) => {
    const ok = (fit[f] ?? 0) > 0.7;
    for (const [w, col] of [
      [14, 'rgba(255,255,255,.9)'],
      [8, ok ? '#1f9d62' : '#f2a03d'],
    ] as const) {
      g.lineWidth = w;
      g.strokeStyle = col;
      g.beginPath();
      chain.forEach((i, k) => g[k ? 'lineTo' : 'moveTo'](pts[i]!.x * c.width, pts[i]!.y * c.height));
      g.stroke();
    }
  });
}

type Stage = 'ask' | 'loading' | 'on' | CameraProblem | 'failed';

export function TryCamera({ sign, lang, onDone }: { sign: Sign; lang: SignLang; onDone: () => void }) {
  const video = useRef<HTMLVideoElement>(null),
    canvas = useRef<HTMLCanvasElement>(null),
    ring = useRef<SVGCircleElement>(null);
  const [stage, setStage] = useState<Stage>('ask');
  const now = lang + sign.id;
  const [said, setSaid] = useState({ about: now, tip: '', done: false });
  const { tip, done } = said.about === now ? said : { tip: '', done: false };
  const target = targetOf(lang, sign);
  const goal = useRef({ about: now, target, onDone, held: 0, done: false });

  useEffect(() => {
    goal.current = { about: now, target, onDone, held: 0, done: false };
  }, [now, target, onDone]);

  const running = stage === 'loading' || stage === 'on';
  useEffect(() => {
    if (!running) return;
    let stream: MediaStream | null = null,
      model: HandLandmarker | null = null,
      raf = 0,
      alive = true,
      last = 0,
      spoke = 0,
      shown = '',
      next = '',
      since = 0,
      calm: Hand | null = null,
      flat: Hand | null = null;
    /* a tip has to be true for a moment before it changes, so the words do not flicker */
    const suggest = (s: string, now: number) => {
      if (s !== next) {
        next = s;
        since = now;
      }
      if (now - since > 320) tell(s, now);
    };
    const tell = (s: string, now: number) => {
      const { about, done } = goal.current;
      if (about + s === shown) return;
      shown = about + s;
      setSaid({ about, tip: s, done });
      if (child()?.prefs.voice && now - spoke > 5000) {
        spoke = now;
        say(s);
      }
    };
    const loop = () => {
      raf = requestAnimationFrame(loop);
      const v = video.current,
        now = performance.now();
      if (!v || !model || now - last < 60 || v.readyState < 2) return;
      const dt = Math.min(200, now - last);
      last = now;
      const g = goal.current;
      const r = model.detectForVideo(v, now);
      const world = r.worldLandmarks[0];
      if (!world || !g.target) {
        draw(canvas.current!, v, r.landmarks[0], [1, 1, 1, 1, 1]);
        g.held = Math.max(0, g.held - dt);
        calm = flat = null;
        if (g.target && !g.done) suggest(t('Show me your hand.'), now);
      } else {
        // ease each point towards where it is now: less shake, still quick
        const seen: Hand = world.map(p => [p.x, -p.y, -p.z] as const);
        const before = calm;
        calm = before ? seen.map((p, i) => mix(before[i]!, p)) : seen;
        const wide = v.videoWidth / v.videoHeight,
          seen2: Hand = r.landmarks[0]!.map(p => [p.x * wide, -p.y, -p.z * wide] as const);
        const old = flat;
        flat = old ? seen2.map((p, i) => mix(old[i]!, p)) : seen2;
        const m = matchEither(calm, g.target, 1, flat);
        draw(canvas.current!, v, r.landmarks[0], m.fingers);
        g.held = m.ok ? g.held + dt : Math.max(0, g.held - dt * 1.5);
        if (!g.done) suggest(m.ok ? t('Yes! Hold it there.') : hintText(m.hint), now);
        if (g.held >= HOLD && !g.done) {
          g.done = true;
          tell(t('You did it!'), now + 6000);
          g.onDone();
        }
      }
      if (ring.current) ring.current.style.strokeDashoffset = String(100 - Math.min(100, ((g.done ? HOLD : g.held) / HOLD) * 100));
    };
    (async () => {
      try {
        stream = await openCamera(video.current!);
        if (!alive) return closeCamera(stream);
        model = await handModel(1);
        if (!alive) return model.close();
        setStage('on');
        loop();
      } catch (e) {
        closeCamera(stream);
        if (alive) setStage(typeof e === 'string' ? (e as CameraProblem) : 'failed');
      }
    })();
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      closeCamera(stream);
      model?.close();
    };
    // starts once when the camera is turned on, stops when it is turned off
  }, [running]);

  if (!running) {
    const problem: Record<string, string> = {
      blocked: t('The camera is switched off for this site. A grown-up can allow it in the browser settings.'),
      none: t('No camera was found on this device.'),
      busy: t('Another app is using the camera. Close it and try again.'),
      failed: t('The hand helper could not load. Check your internet connection and try again.'),
    };
    return (
      <div className="sl-ask">
        <h3>{t('Your turn')}</h3>
        <p>
          {target
            ? t('Turn on the camera and copy the hand. You will see which fingers are right.')
            : t('Turn on the camera and copy {name}, like in a mirror.', { name: t(sign.meaning) })}
        </p>
        {stage !== 'ask' && (
          <p className="fx-err" role="alert">
            {problem[stage]}
          </p>
        )}
        <button className="btn sun" onClick={() => setStage('loading')}>
          <Icon name="eye" size={18} /> {t('Try with the camera')}
        </button>
        <small className="fx-small">{t('The camera picture stays on this device. Nothing is saved or sent.')}</small>
      </div>
    );
  }
  return (
    <div className={'sl-cam' + (done ? ' done' : '')}>
      <div className="sl-cam-view">
        <video ref={video} muted playsInline />
        <canvas ref={canvas} />
        {stage === 'loading' && (
          <span className="sl-cam-wait" role="status">
            {t('Getting the camera ready')}
          </span>
        )}
        {target && (
          <svg className="sl-ring" viewBox="0 0 40 40" aria-hidden="true">
            <circle cx="20" cy="20" r="15.9" />
            <circle ref={ring} cx="20" cy="20" r="15.9" pathLength={100} strokeDasharray="100" strokeDashoffset="100" />
            {done && <path d="M13 20.500l5 5 9.500-10.500" />}
          </svg>
        )}
      </div>
      <p className="sl-tip" role="status" aria-live="polite">
        {done ? t('You did it!') : tip || (target ? t('Show me your hand.') : t('Copy the hands. Take your time.'))}
      </p>
      <button className="btn sm" onClick={() => setStage('ask')}>
        {t('Turn the camera off')}
      </button>
    </div>
  );
}
