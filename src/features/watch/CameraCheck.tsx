/* "Check the camera": shows what Safety watch sees, so a grown-up can put the device in a good place. */
import { useEffect, useRef, useState } from 'react';
import { teardowns } from '../../app/core/routes.js';
import { child, firstName, progress, save } from '../kit/app';
import { t } from '../kit/i18n';
import { mountIn } from '../kit/mount';
import { Dialog, Icon } from '../kit/ui';
import { type CameraProblem, closeCamera, openCamera } from '../kit/vision';
import { drawBody } from './bodies';
import type { BodyReading, View } from './body';
import { Eye, settings } from './safety';
import './strings';
import './watch.css';

type Stage = 'camera' | 'model' | 'on' | CameraProblem | 'failed';
interface Seen {
  view: View;
  pose: BodyReading['pose'];
  points: number;
  tilt: number;
  moving: boolean;
  dark: boolean;
  small: boolean;
  people: number;
  speed: number;
}

const POSE: Record<BodyReading['pose'], string> = {
  up: 'Standing up',
  sit: 'Sitting up',
  bend: 'Bending or leaning',
  down: 'Lying down',
  none: 'Nobody in the picture',
};

function Line({ ok, children }: { ok: boolean | null; children: string }) {
  return (
    <li data-ok={ok ?? undefined}>
      <Icon name={ok ? 'check' : ok === null ? 'user' : 'arrow'} size={16} /> {children}
    </li>
  );
}

export function CameraCheck({ onClose }: { onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null),
    canvasRef = useRef<HTMLCanvasElement>(null);
  const [stage, setStage] = useState<Stage>('camera'),
    [seen, setSeen] = useState<Seen | null>(null),
    [good, setGood] = useState<0 | 1 | 2>(0);
  const name = firstName() || t('your child');

  useEffect(() => {
    let alive = true,
      stream: MediaStream | null = null,
      eye: Eye | null = null,
      timer = 0,
      shown = 0,
      goodFor = 0,
      sees: 1 | 2 = 2,
      last = 0;
    const ticks: number[] = [];
    const loop = () => {
      if (!alive || !eye) return;
      const v = videoRef.current!,
        at = performance.now();
      if (v.readyState >= 2) {
        const { reading: r, dots, people } = eye.read(v, at);
        drawBody(canvasRef.current!, v, dots);
        const dark = eye.light < 32,
          small = !!eye.spot && r.view === 'whole' && r.pose === 'up' && eye.spot.h < 0.32,
          now = r.view === 'whole' ? 1 : 2,
          fine = r.view !== 'none' && r.view !== 'head' && !dark && !small && now === sees;
        goodFor = fine ? goodFor + Math.min(600, at - last) : 0;
        sees = now;
        last = at;
        if (goodFor > 2000) setGood(g => (g === 1 ? 1 : now));
        ticks.push(at);
        while (ticks.length && at - ticks[0]! > 1000) ticks.shift();
        if (at - shown > 220) {
          shown = at;
          setSeen({
            view: r.view,
            pose: r.pose,
            points: r.points,
            tilt: r.tilt,
            moving: r.still < 1,
            dark,
            small,
            people,
            speed: ticks.length,
          });
        }
      }
      timer = window.setTimeout(loop, Math.max(70 - (performance.now() - at), 15));
    };
    void (async () => {
      try {
        stream = await openCamera(videoRef.current!);
        if (!alive) return closeCamera(stream);
        setStage('model');
        const e = await Eye.open(settings().sens);
        if (!alive) return e.close();
        eye = e;
        setStage('on');
        loop();
      } catch (e) {
        closeCamera(stream);
        if (alive) setStage(typeof e === 'string' ? (e as CameraProblem) : 'failed');
      }
    })();
    return () => {
      alive = false;
      clearTimeout(timer);
      closeCamera(stream);
      eye?.close();
    };
  }, []);

  // remember that the camera was in a good place once
  useEffect(() => {
    const c = child();
    if (!good || !c || !progress() || settings().cam === 1 || settings().cam === good) return;
    c.safety = { ...settings(), cam: good };
    save(true);
  }, [good]);

  const problem: Partial<Record<Stage, string>> = {
    blocked: t('The camera is blocked. Allow the camera for this site and try again.'),
    none: t('No camera was found on this device.'),
    busy: t('Another app is using the camera. Close it and try again.'),
    failed: t('The body reader could not load. Check your internet connection and try again.'),
  };
  const s = seen,
    here = !!s && s.view !== 'none';
  return (
    <Dialog label={t('Camera check')} onClose={onClose} wide>
      <div className="wa-check">
        <h2>{t('Camera check')}</h2>
        <div className="wa-screen">
          <video ref={videoRef} muted playsInline aria-hidden="true" />
          <canvas ref={canvasRef} aria-hidden="true" />
          {stage === 'on' && here && s && (
            <p>
              <b>{t(s.view !== 'whole' && (s.pose === 'up' || s.pose === 'sit') ? 'Upright' : POSE[s.pose])}</b>
              <span>{t('{n} of 33 body points', { n: s.points })}</span>
            </p>
          )}
        </div>
        {problem[stage] ? (
          <p className="fx-err" role="alert">
            {problem[stage]}
          </p>
        ) : (
          <ul aria-live="polite">
            {stage !== 'on' || !s ? (
              <Line ok={null}>{stage === 'camera' ? t('Opening the camera…') : t('Getting the body reader ready…')}</Line>
            ) : !here ? (
              <Line ok={false}>{t('Step into the picture, or let {name} stand where they play.', { name })}</Line>
            ) : (
              <>
                {s.view === 'whole' ? (
                  <Line ok>{t('Head to feet are in the picture. Falls, lying still and slumping can be noticed.')}</Line>
                ) : (
                  <Line ok={s.view === 'upper' || s.view === 'body'}>
                    {t(
                      'Only part of the body is in the picture. Slumping and dropping out of the picture can be noticed. For falls, move the device back until the feet show.',
                    )}
                  </Line>
                )}
                {s.dark && <Line ok={false}>{t('It is dark here. Turn on a lamp so the points stay steady.')}</Line>}
                {s.small && <Line ok={false}>{t('Very far away. Move the device a little closer.')}</Line>}
                {s.people > 1 && <Line ok={null}>{t('More than one person. It keeps following the one it saw first.')}</Line>}
                <Line ok={null}>
                  {t('{n} checks a second. The back is {d}° from upright.', { n: s.speed, d: s.tilt }) +
                    (s.moving ? '' : ' ' + t('Holding still.'))}
                </Line>
              </>
            )}
          </ul>
        )}
        <p className="fx-small">
          {t(
            'Try it: lie down slowly until it says “Lying down”, then stand up again. The picture stays on this device and stops when you close this window.',
          )}
        </p>
        <button className="btn pri" onClick={onClose}>
          {good ? t('Good place. Done') : t('Done')}
        </button>
      </div>
    </Dialog>
  );
}

export function openCheck(onDone?: () => void): void {
  const close = mountIn(
    document.body,
    <CameraCheck
      onClose={() => {
        close();
        onDone?.();
      }}
    />,
    teardowns as (() => void)[],
  );
}
