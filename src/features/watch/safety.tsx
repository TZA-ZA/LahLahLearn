/* Safety watch: while a child plays, the camera looks for a fall, lying very still, slumping over, and (if a grown-up wants it) an empty picture.
   It asks "Are you okay?" first. Without an answer the family is told. When a child keeps hitting the own head, the calm corner opens
   (see ../calm/watcher.ts) and the parents are told at once. No picture is ever kept or sent. */
import type { PoseLandmarker, PoseLandmarkerResult } from '@mediapipe/tasks-vision';
import { watchLetter } from '../../../supabase/functions/safety-alert/text';
import { nfyAdd } from '../../app/care/alerts.js';
import { cloudInvoke } from '../../app/cloud/care.js';
import { cloudLive } from '../../app/cloud/client.js';
import * as state from '../../app/core/state.js';
import { child, icon, kidMode, language, store, toast } from '../kit/app';
import { t } from '../kit/i18n';
import { mountIn } from '../kit/mount';
import { type CameraProblem, closeCamera, openCamera, poseModel } from '../kit/vision';
import { AskOkay, HelpNow } from './Ask';
import { Follow, type Spot, spotOf } from './bodies';
import { AfterFall } from './after';
import { Overload } from '../calm/body';
import { sense } from '../calm/bridge';
import { type BodyReading, BodyWatch, type Care, type Danger } from './body';
import { crying } from './heard';
import { Sight } from './sight';
import { wanted } from './start';
import { saw } from './strings';
import './watch.css';

export interface SafetySettings {
  on?: boolean;
  sens?: Care;
  /** seconds outside the picture before a grown-up is told; 0 is never */
  away?: number;
  contacts?: { n?: string; p?: string; e?: string; cc?: string }[];
  cc?: string;
  /** the last camera check: 1 saw the whole body, 2 only the upper body */
  cam?: number;
}
export const settings = (): SafetySettings => (child()?.safety as SafetySettings | undefined) ?? {};

export const watch = {
  on: false,
  ready: false,
  dark: false,
  problem: null as CameraProblem | 'failed' | null,
  reading: null as BodyReading | null,
};

/* ---------- one body reader, also used by the camera check ---------- */
/** Milliseconds for one picture. Above this the smaller model takes over, because many quick looks notice a fall better than a few exact ones. */
const TOO_SLOW = 240;
export class Eye {
  body: BodyWatch;
  spot: Spot | null = null;
  light = 128;
  private seenAt = 0;
  private follow = new Follow();
  private sight = new Sight();
  private overload = new Overload();
  private took: number[] = [];
  private closed = false;
  private constructor(
    private model: PoseLandmarker,
    private quick: boolean,
    care: Care,
  ) {
    this.body = new BodyWatch(care);
  }
  static async open(care: Care = 'normal'): Promise<Eye> {
    const quick = store.get('ll.quickBody', false);
    return new Eye(await poseModel(2, quick), quick, care);
  }
  read(
    video: HTMLVideoElement,
    now: number,
  ): { reading: BodyReading; dots: PoseLandmarkerResult['landmarks'][number] | null; people: number; hits: number } {
    const r = this.model.detectForVideo(video, now),
      { i, other } = this.follow.next(r.landmarks, now),
      dots = r.landmarks[i] ?? null,
      spot = dots ? spotOf(dots) : null;
    const s = this.sight.look(video, now, spot ?? (now - this.seenAt < 700 ? this.spot : null));
    this.light = s.light;
    if (spot) {
      this.spot = spot;
      this.seenAt = now;
    }
    const reading = this.body.step({
      t: now,
      dots,
      world: r.worldLandmarks[i] ?? null,
      aspect: video.videoWidth / video.videoHeight,
      bumped: s.bumped,
      other,
      stir: s.stir,
    });
    // hands over the ears, rocking, hitting the own head: a calm break may help
    const { amount, hits } = this.overload.step(now, dots, video.videoWidth / video.videoHeight);
    sense('body', amount);
    this.pace(performance.now() - now);
    return { reading, dots, people: r.landmarks.length, hits };
  }
  private pace(ms: number): void {
    if (this.quick || this.took.length > 30) return;
    this.took.push(ms);
    // the first pictures are always slow
    const late = this.took.slice(6);
    if (late.length < 10 || [...late].sort((a, b) => a - b)[late.length >> 1]! < TOO_SLOW) return;
    this.quick = true;
    poseModel(2, true)
      .then(m => {
        if (this.closed) return m.close();
        this.model.close();
        this.model = m;
        store.set('ll.quickBody', true);
      })
      .catch(() => undefined);
  }
  close(): void {
    this.closed = true;
    this.model.close();
  }
}

let stream: MediaStream | null = null,
  video: HTMLVideoElement | null = null,
  eye: Eye | null = null,
  timer = 0,
  run = 0,
  retryAt = 0,
  /** since when it has been too dark to see anybody well */
  darkAt = 0,
  hitsTold = -1e9,
  asking: { kind: Danger; upFor: number; last: number; up: () => void; cries: () => void } | null = null;
const after = new AfterFall();

async function start(): Promise<void> {
  if (watch.on || Date.now() < retryAt) return;
  const me = ++run;
  watch.on = true;
  watch.ready = false;
  watch.problem = null;
  badge();
  try {
    video = document.createElement('video');
    video.setAttribute('playsinline', '');
    stream = await openCamera(video);
    if (me !== run) return;
    // a phone call or another app can take the camera away
    stream.getVideoTracks()[0]?.addEventListener('ended', () => me === run && (stop(), (retryAt = Date.now() + 5000)));
    const e = await Eye.open(settings().sens);
    if (me !== run) return e.close();
    eye = e;
    eye.body.away = settings().away ?? 0;
    watch.ready = true;
    badge();
    look();
  } catch (e) {
    if (me !== run) return;
    stop();
    watch.problem = typeof e === 'string' ? (e as CameraProblem) : 'failed';
    // asking for the camera again every few seconds would only annoy
    retryAt = Date.now() + (watch.problem === 'blocked' ? 10 : 1) * 60_000;
    badge();
  }
}
function stop(): void {
  run++;
  clearTimeout(timer);
  closeCamera(stream);
  eye?.close();
  stream = video = eye = null;
  Object.assign(watch, { on: false, ready: false, dark: false, reading: null });
  darkAt = 0;
  badge();
}
function look(): void {
  const began = performance.now();
  if (!watch.on || !eye || !video) return;
  try {
    if (video.readyState >= 2) {
      const { reading, hits } = eye.read(video, began);
      watch.reading = reading;
      darkAt = eye.light < 32 ? darkAt || began : 0;
      if (watch.dark !== (!!darkAt && began - darkAt > 8000)) {
        watch.dark = !watch.dark;
        badge();
      }
      if (hits >= HITS && began - hitsTold > 15 * 60_000) {
        hitsTold = began;
        hurtsItself();
      }
      // no countdown for a child who fell and cries. With the microphone helper off this is never heard
      if (after.hurt(began, crying())) {
        if (asking) asking.cries();
        else fellAndCries();
      }
      if (asking) gotUp(reading, began);
      else if (reading.danger) ask(reading.danger);
    }
  } catch (e) {
    console.warn('safety', e);
  }
  const took = performance.now() - began;
  timer = window.setTimeout(look, Math.max(80 - took, took * 0.7, 15));
}
/** So many hits on the own head within twelve seconds are no scratching and no game. */
const HITS = 8;
function hurtsItself(): void {
  const { line, more } = watchLetter('hits', undefined, language(), child()?.name ?? '');
  nfyAdd('hurt', [line, ...more].join(' '));
  mail('hits', true);
}
function fellAndCries(): void {
  nfyAdd('danger', t('{what}. Please check now.', { what: what('cries', child()?.name ?? '') }));
  mail('cries', true);
}
/** They stood up and move about: no need to frighten the family. */
function gotUp(r: BodyReading, now: number): void {
  const a = asking!,
    dt = Math.min(500, now - a.last);
  a.last = now;
  const fine = a.kind === 'away' ? r.view !== 'none' : (r.pose === 'up' || r.pose === 'sit') && r.tilt < 40 && r.still < 1.5;
  a.upFor = fine ? a.upFor + dt : Math.max(0, a.upFor - dt * 2);
  if (a.upFor > (a.kind === 'away' ? 1500 : 3500)) a.up();
}

export function syncSafety(): void {
  if (wanted()) void start();
  else if (watch.on) stop();
  else badge();
}
/** New settings count at once. */
export function newSettings(): void {
  if (eye) {
    eye.body.care = settings().sens ?? 'normal';
    eye.body.away = settings().away ?? 0;
  }
  retryAt = 0;
  syncSafety();
}

function badge(): void {
  let b = document.getElementById('swBadge');
  if (!child() || !settings().on || !kidMode()) return b?.remove();
  if (!b) {
    b = document.createElement('button');
    b.id = 'swBadge';
    b.className = 'sw-badge';
    b.setAttribute('data-notr', '');
    b.onclick = () =>
      toast(
        watch.problem === 'blocked'
          ? t('Safety watch needs the camera. Ask a grown-up to allow it.')
          : watch.problem
            ? t('Safety watch could not start. It tries again by itself.')
            : watch.dark
              ? t('It is too dark to see you. Please turn on a lamp.')
              : t('Safety watch is on. The camera checks that you are safe. Nothing is recorded.'),
      );
    document.body.append(b);
  }
  b.classList.toggle('off', !watch.on || watch.dark);
  b.innerHTML = `${icon('shield', 16)}<span>${!watch.on ? t('Safety watch is off') : watch.dark ? t('Too dark to see') : t('Safety watch')}</span>`;
}

/* ---------- asking ---------- */
const what = (kind: Danger | 'cries', name: string): string => t(saw(kind), { name });

export function ask(kind: Danger, practice = false): void {
  if (asking || document.getElementById('waAsk')) return;
  const c = child();
  if (!c) return;
  const name = c.name;
  const done = (how: 'ok' | 'help' | 'silent' | 'up' | 'cries') => {
    close();
    asking = null;
    eye?.body.okay(kind);
    if (practice) {
      if (how === 'help' || how === 'silent') help(kind, true);
      return;
    }
    if (how === 'ok') {
      nfyAdd('danger', t('{what}. {name} pressed “I’m okay”.', { what: what(kind, name), name }));
      toast(t('Great! Keep going.'));
    } else if (how === 'up') {
      nfyAdd(
        'danger',
        t(kind === 'away' ? '{what}, and is back now.' : '{what}, then got up and moved about again.', { what: what(kind, name) }),
      );
      toast(t('Good to see you!'));
    } else if (how === 'cries') {
      fellAndCries();
      help(kind, false);
    } else {
      after.over();
      nfyAdd(
        'danger',
        t(how === 'help' ? '{what} and asked for help. Please check now.' : '{what} and did not answer. Please check now.', {
          what: what(kind, name),
        }),
      );
      mail(how === 'help' ? 'help' : kind, how === 'help');
      help(kind, false);
    }
  };
  if (!practice && kind === 'fall') after.fell(performance.now());
  if (!practice) asking = { kind, upFor: 0, last: performance.now(), up: () => done('up'), cries: () => done('cries') };
  const close = mountIn(document.body, <AskOkay kind={kind} onDone={done} />);
}
function help(kind: Danger, practice: boolean): void {
  const close = mountIn(
    document.body,
    <HelpNow
      practice={practice}
      told={!practice && !!cloudLive() && navigator.onLine}
      onClose={() => {
        close();
        if (practice) return;
        const name = child()?.name ?? '';
        nfyAdd('danger', t('{name} says everything is okay now.', { name }));
        mail('okay', true);
        eye?.body.okay(kind);
      }}
    />,
  );
}
/** The server writes the email and only uses addresses that the family has saved. */
function mail(kind: Danger | 'cries' | 'help' | 'okay' | 'hits', answered: boolean): void {
  const id = child()?.kid,
    family = state.UID as string | null;
  if (cloudLive() && family && id)
    void Promise.resolve(cloudInvoke('safety-alert', { family_id: family, child_id: id, kind, answered, lang: language() })).catch(
      () => undefined,
    );
}
