/* The two helpers a grown-up can switch on: the camera reads the face, the microphone hears how fast the child breathes.
   Everything is worked out on this device. Pictures and sound are never kept and never sent. */
import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { calmOpen } from '../../app/calm/state.js';
import { cur } from '../../app/core/routes.js';
import { BGM } from '../../app/sound/music.js';
import { sayAudio } from '../../app/voice/playback.js';
import { icon, progress, save, signedIn, todayStr } from '../kit/app';
import { t } from '../kit/i18n';
import { type CameraProblem, closeCamera, faceModel, openCamera } from '../kit/vision';
import { type BreathReading, BreathReader } from './breath';
import { type FaceReading, FaceReader, type Point, box, pickFace } from './face';
import { offer, sense } from '../calm/bridge';
import { Loud } from '../calm/signs';
import { ready } from './bridge';
import { setHeard } from './heard';
import { Sight } from './sight';

/** Pages where learning time counts. */
const LEARNING = ['learn', 'play', 'together', 'talk', 'explore', 'world', 'signs', 'clips', 'study'];
export type Problem = CameraProblem | 'failed' | 'here';

export interface Moment {
  t: number;
  calm: number | null;
  looking: boolean;
  here: boolean;
  shut: boolean;
}
export const cam = {
  state: 'off' as 'off' | 'camera' | 'model' | 'on',
  problem: null as Problem | null,
  video: null as HTMLVideoElement | null,
  reading: null as FaceReading | null,
  points: null as Point[] | null,
  faces: 0,
  /** the last minute, a few moments a second */
  minute: [] as Moment[],
  /** pictures read in the last second */
  speed: 0,
};
export const mic = {
  state: 'off' as 'off' | 'starting' | 'on',
  problem: null as Problem | null,
  reading: null as BreathReading | null,
  curve: [] as number[],
};

/* ---------- screens can listen ---------- */
const ears = new Set<() => void>();
let version = 0;
export const listen = (f: () => void): (() => void) => {
  ears.add(f);
  return () => ears.delete(f);
};
export const news = (): number => version;
let lastTold = 0;
function tell(now = false): void {
  const at = performance.now();
  if (!now && at - lastTold < 110) return;
  lastTold = at;
  version++;
  ears.forEach(f => f());
  if (now) helperChip();
}

let saved = 0;
function saveSoon(): void {
  if (Date.now() - saved < 15_000) return;
  saved = Date.now();
  save();
}
type Days = Record<string, number[]>;
const book = <T extends object>(name: string): T => {
  const g = progress()!;
  return ((g[name] as T | undefined) ?? ((g[name] as unknown) = {})) as T;
};
const learning = (): boolean => signedIn() && !!progress() && LEARNING.includes(cur) && !calmOpen && !document.hidden;

/* ---------- camera ---------- */
let stream: MediaStream | null = null,
  model: FaceLandmarker | null = null,
  reader = new FaceReader(),
  sight: Sight | null = null,
  timer = 0,
  run = 0,
  last: { x: number; y: number; w: number; h: number } | null = null,
  lastAt = 0,
  recent: { t: number; dt: number; yes: boolean }[] = [];
const ticks: number[] = [];

const allowed = (what: 'camera' | 'microphone'): boolean => {
  const d = document as Document & {
    permissionsPolicy?: { allowsFeature(n: string): boolean };
    featurePolicy?: { allowsFeature(n: string): boolean };
  };
  try {
    return (d.permissionsPolicy ?? d.featurePolicy)?.allowsFeature(what) ?? true;
  } catch {
    return true;
  }
};
export const canUse = (what: 'camera' | 'microphone'): boolean => !!navigator.mediaDevices?.getUserMedia && allowed(what);

export async function startCamera(): Promise<void> {
  if (cam.state !== 'off') return;
  const me = ++run;
  cam.problem = null;
  if (!canUse('camera')) {
    cam.problem = 'here';
    return tell(true);
  }
  cam.state = 'camera';
  tell(true);
  const v = document.createElement('video');
  v.setAttribute('playsinline', '');
  v.setAttribute('aria-hidden', 'true');
  // some browsers stop a video that is not on the page
  v.style.cssText = 'position:fixed;width:2px;height:2px;opacity:0;pointer-events:none;left:0;top:0';
  document.body.append(v);
  cam.video = v;
  try {
    stream = await openCamera(v);
    if (me !== run) return;
    cam.state = 'model';
    tell(true);
    model = await faceModel(2);
    if (me !== run) return;
    reader = new FaceReader();
    sight = new Sight();
    last = null;
    recent = [];
    cam.minute = [];
    cam.reading = cam.points = null;
    cam.state = 'on';
    tell(true);
    look();
  } catch (e) {
    if (me !== run) return;
    stopCamera();
    cam.problem = typeof e === 'string' ? (e as CameraProblem) : 'failed';
    tell(true);
  }
}
export function stopCamera(): void {
  run++;
  clearTimeout(timer);
  closeCamera(stream);
  model?.close();
  cam.video?.remove();
  stream = model = sight = null;
  Object.assign(cam, { state: 'off', video: null, reading: null, points: null, faces: 0, minute: [], speed: 0 });
  tell(true);
}

function look(): void {
  const began = performance.now();
  if (cam.state !== 'on' || !cam.video || !model) return;
  if (!document.hidden && cam.video.readyState >= 2) {
    try {
      const at = began,
        r = model.detectForVideo(cam.video, at),
        faces = r.faceLandmarks,
        i = pickFace(faces, last && at - lastAt < 4000 ? last : null),
        points = faces[i] ?? null;
      if (points) {
        last = box(points);
        lastAt = at;
      }
      const spot = points ? last : null,
        { light } = sight!.look(cam.video, at, spot),
        shapes = r.faceBlendshapes[i]?.categories;
      cam.faces = faces.length;
      cam.points = points;
      cam.reading = reader.step({
        t: at,
        face: points,
        shapes: shapes ? Object.fromEntries(shapes.map(c => [c.categoryName, c.score])) : null,
        matrix: r.facialTransformationMatrixes[i]?.data ?? null,
        aspect: (cam.video.videoWidth || 4) / (cam.video.videoHeight || 3),
        light,
      });
      remember(cam.reading, at);
    } catch (e) {
      console.warn('face', e);
    }
  }
  ticks.push(began);
  while (ticks.length && began - ticks[0]! > 1000) ticks.shift();
  cam.speed = ticks.length;
  tell();
  // up to 15 pictures a second, and always time left for the lesson itself
  const took = performance.now() - began;
  timer = window.setTimeout(look, Math.max(66 - took, took * 0.6, 12));
}

let wasAt = 0;
function remember(r: FaceReading, at: number): void {
  const dt = Math.min(1, wasAt ? (at - wasAt) / 1000 : 0);
  wasAt = at;
  const old = cam.minute[cam.minute.length - 1];
  if (!old || at - old.t > 240) {
    cam.minute = cam.minute.filter(m => at - m.t < 60_000);
    cam.minute.push({
      t: at,
      here: r.here,
      calm: r.here && r.feeling ? r.scores.calm : null,
      looking: r.looking,
      shut: r.here && r.eyes < 0.45,
    });
  }
  const p = progress();
  if (!p || !signedIn()) return;
  if (learning()) {
    const days = book<Days>('focus'),
      d = (days[todayStr()] ??= [0, 0]);
    d[1]! += dt;
    if (r.looking) d[0]! += dt;
    recent.push({ t: at, dt, yes: r.looking });
    while (recent.length && at - recent[0]!.t > 20_000) recent.shift();
    const all = recent.reduce((n, x) => n + x.dt, 0),
      looked = recent.reduce((n, x) => n + (x.yes ? x.dt : 0), 0);
    if (!r.tired && all > 15 && looked / all < 0.35) offer('focus');
    saveSoon();
  }
  if (r.here) {
    // a clearly upset face says enough by itself; a cross or sad one adds to other signs
    sense('face', r.upset ? 1 : Math.max(r.scores.upset * 0.7, r.scores.frustrated * 0.5, r.scores.sad * 0.45));
    if (r.tired) offer('tired');
  }
}

/* ---------- microphone ---------- */
/** Is the app itself making a sound right now? */
const talking = (): boolean =>
  [...document.querySelectorAll<HTMLMediaElement>('audio,video')].some(m => !m.paused && !m.muted) ||
  (BGM as HTMLAudioElement | null)?.paused === false ||
  !!((sayAudio as HTMLAudioElement | null) && !(sayAudio as unknown as HTMLAudioElement).paused) ||
  window.speechSynthesis?.speaking;

let sound: MediaStream | null = null,
  audio: AudioContext | null = null,
  breath = new BreathReader(),
  loud = new Loud(),
  beat = 0,
  micRun = 0;

export async function startMic(): Promise<void> {
  if (mic.state !== 'off') return;
  const me = ++micRun;
  mic.problem = null;
  if (!canUse('microphone')) {
    mic.problem = 'here';
    return tell(true);
  }
  mic.state = 'starting';
  tell(true);
  try {
    // the browser's own clean-up would remove the breathing
    const s = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: false,
    });
    if (me !== micRun) return s.getTracks().forEach(x => x.stop());
    sound = s;
    const ctx = new AudioContext();
    audio = ctx;
    if (ctx.state === 'suspended') await ctx.resume();
    const low = ctx.createBiquadFilter(),
      high = ctx.createBiquadFilter();
    low.type = 'highpass';
    low.frequency.value = 150;
    high.type = 'lowpass';
    high.frequency.value = 2500;
    ctx.createMediaStreamSource(s).connect(low).connect(high);
    breath = new BreathReader();
    loud = new Loud();
    let noise = 0;
    // the app's own music and voice are not the child
    const hear = (t: number, v: number): void => {
      breath.push(t, v);
      noise = loud.push(t, v, talking());
    };
    let own = false;
    try {
      await ctx.audioWorklet.addModule(new URL('worklets/loudness.js', document.baseURI).href);
      const node = new AudioWorkletNode(ctx, 'll-loudness'),
        mute = ctx.createGain();
      mute.gain.value = 0;
      node.port.onmessage = (e: MessageEvent<[number, number]>) => hear(e.data[0], e.data[1]);
      high.connect(node).connect(mute).connect(ctx.destination);
      own = true;
    } catch {
      // older browsers: read the sound from the page itself
    }
    const meter = ctx.createAnalyser(),
      buf = new Float32Array(1024);
    meter.fftSize = 1024;
    if (!own) high.connect(meter);
    if (me !== micRun) return stopMic();
    mic.state = 'on';
    mic.reading = breath.reading;
    let checked = performance.now();
    beat = window.setInterval(
      () => {
        if (!own) {
          meter.getFloatTimeDomainData(buf);
          hear(performance.now(), Math.sqrt(buf.reduce((n, x) => n + x * x, 0) / buf.length));
        }
        mic.curve = breath.curve();
        sense('loud', noise);
        if (performance.now() - checked > 5000) {
          checked = performance.now();
          const fast = breath.check();
          mic.reading = breath.reading;
          setHeard(mic.reading.rate);
          if (mic.reading.rate && signedIn() && progress()) {
            const b = (book<Days>('breath')[todayStr()] ??= [0, 0, 0]);
            b[1]!++;
            b[2]! += mic.reading.rate;
            saveSoon();
          }
          if (fast) {
            (book<Days>('breath')[todayStr()] ??= [0, 0, 0])[0]!++;
            sense('breath', 1);
          }
          helperChip();
        }
        tell();
      },
      own ? 250 : 40,
    );
  } catch (e) {
    if (me !== micRun) return;
    stopMic();
    const n = (e as DOMException).name;
    mic.problem =
      n === 'NotAllowedError' || n === 'SecurityError'
        ? 'blocked'
        : n === 'NotFoundError'
          ? 'none'
          : n === 'NotReadableError'
            ? 'busy'
            : 'failed';
  }
  tell(true);
}
export function stopMic(): void {
  micRun++;
  clearInterval(beat);
  sound?.getTracks().forEach(x => x.stop());
  void audio?.close().catch(() => {});
  sound = audio = null;
  setHeard(null);
  Object.assign(mic, { state: 'off', reading: null, curve: [] });
  tell(true);
}

/* ---------- for the rest of the app ---------- */
export const helpersOn = (): boolean => cam.state !== 'off' || mic.state !== 'off';
export function stopHelpers(): void {
  if (cam.state !== 'off') stopCamera();
  if (mic.state !== 'off') stopMic();
}
/** Stories and films wait while nobody is looking. Always false when the camera helper is off. */
export const lookingAway = (): boolean => cam.state === 'on' && !!cam.reading && (!cam.reading.here || !cam.reading.looking);
/** After a calm break everything starts fresh, and nothing asks again for ten minutes. */
export function rested(): void {
  recent = [];
  if (cam.state === 'on') reader.rest();
}
/** The small sign in the top bar that says a helper is on. */
export function helperChip(): void {
  const el = document.getElementById('helperchip');
  if (!el) return;
  const c = cam.state !== 'off',
    m = mic.state !== 'off';
  el.hidden = !(signedIn() && (c || m));
  if (el.hidden) return;
  el.innerHTML = (c ? icon('eye', 16) : '') + (m ? icon('mic', 16) : '');
  el.style.color = mic.reading?.state === 'fast' ? 'var(--coral)' : '';
  const label =
    c && m ? t('The camera and the microphone helper are on') : c ? t('The camera helper is on') : t('The microphone helper is on');
  el.setAttribute('data-notr', '');
  el.setAttribute('aria-label', label);
  el.title = label;
}

ready({
  cam,
  mic,
  listen,
  news,
  canUse,
  startCamera,
  stopCamera,
  startMic,
  stopMic,
  helpersOn,
  stopHelpers,
  lookingAway,
  rested,
  helperChip,
});
