/* The two helpers a grown-up can switch on: the camera reads the face, the microphone hears fast breathing and crying.
   Everything is worked out on this device. Pictures and sound are never kept and never sent. */
import type { FaceLandmarker } from '@mediapipe/tasks-vision';
import { calmOpen } from '../../app/calm/state.js';
import { nfyAdd } from '../../app/care/alerts.js';
import { cur } from '../../app/core/routes.js';
import { ageNow } from '../../app/family/children.js';
import { BGM, MUS, stepBack } from '../../app/sound/music.js';
import { sayAudio } from '../../app/voice/playback.js';
import { child, firstName, icon, progress, save, signedIn, todayStr } from '../kit/app';
import { Ears } from '../kit/ears';
import { t } from '../kit/i18n';
import { type CameraProblem, closeCamera, faceModel, openCamera } from '../kit/vision';
import { type BreathReading, BreathReader } from './breath';
import { type FaceReading, FaceReader, type Point, box, pickFace } from './face';
import { offer, sense } from '../calm/bridge';
import { Crying, type Heard } from '../calm/cry';
import { Loud } from '../calm/signs';
import { ready } from './bridge';
import { setCrying, setHeard } from './heard';
import { type Helper, remember } from './remember';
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
  /** can it tell crying from other sounds? The model for that comes a little later than the breathing */
  ears: 'off' as 'off' | 'coming' | 'on' | 'cannot',
  /** how sure it is that somebody cries, 0 to 1 */
  crying: 0,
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
      write(cam.reading, at);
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
function write(r: FaceReading, at: number): void {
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
    // a clearly upset face says enough by itself, once it knows how this face looks when it is relaxed.
    // Before that it is good for a question. A cross or sad face adds to other signs
    sense(
      'face',
      r.upset
        ? r.learned === 1
          ? 1
          : 0.8
        : Math.max(r.scores.distress * 0.75, r.scores.upset * 0.7, r.scores.frustrated * 0.4, r.scores.sad * 0.35),
    );
    if (r.tired) offer('tired');
  }
}

/* ---------- microphone ---------- */
const playing = (a: unknown): boolean => (a as HTMLAudioElement | null)?.paused === false;
/** Is the app itself making a sound right now? */
const talking = (): boolean =>
  [...document.querySelectorAll<HTMLMediaElement>('audio,video')].some(m => !m.paused && !m.muted) ||
  playing(BGM) ||
  playing(MUS) ||
  playing(sayAudio) ||
  window.speechSynthesis?.speaking;

let sound: MediaStream | null = null,
  audio: AudioContext | null = null,
  breath = new BreathReader(),
  loud = new Loud(),
  crying = new Crying(),
  listener: Ears | null = null,
  beat = 0,
  micRun = 0;

/** How fast this child usually breathes: the middle of the last calm days, when there are enough of them. */
function usual(): number {
  const days = Object.entries(book<Days>('breath'))
    .filter(([day, d]) => day !== todayStr() && d[1]! >= 12)
    .sort()
    .slice(-10)
    .map(([, d]) => d[2]! / d[1]!)
    .sort((a, b) => a - b);
  return days.length < 3 ? 0 : days[days.length >> 1]!;
}
/** How old the child is; without a birthday, from the age group. */
export const age = (): number => {
  const c = child();
  return (ageNow(c) as number | null) ?? (c?.age === '7-8' ? 8 : 4);
};

/** When a helper comes back by itself, some browsers wait for the first touch before they let it listen. */
const awake = (ctx: AudioContext): Promise<void> =>
  new Promise(ok => {
    const events = ['pointerdown', 'keydown'],
      go = () => {
        void ctx.resume().catch(() => undefined);
      };
    ctx.onstatechange = () => {
      if (ctx.state !== 'running') return;
      events.forEach(e => removeEventListener(e, go, true));
      ctx.onstatechange = null;
      ok();
    };
    events.forEach(e => addEventListener(e, go, true));
    go();
  });

let toldAt = -Infinity;
/** Somebody has been crying for about a minute. Whoever looks after the child should know, also when they are in another room. */
function tellFamily(): void {
  const name = firstName();
  if (!name || !signedIn() || performance.now() - toldAt < 15 * 60_000) return;
  toldAt = performance.now();
  nfyAdd('upset', `The microphone helper has heard crying for about a minute. Please check on ${name}.`);
}

/** Keeps the last second of the sound as it is, for the model. The browser itself overwrites it all the time. */
function lastSecond(ctx: AudioContext, from: AudioNode): () => Float32Array<ArrayBuffer> {
  const SIZE = 32_768,
    now = ctx.createAnalyser(),
    before = ctx.createAnalyser(),
    wait = ctx.createDelay(1);
  now.fftSize = before.fftSize = SIZE;
  wait.delayTime.value = SIZE / ctx.sampleRate;
  from.connect(now);
  from.connect(wait).connect(before);
  return () => {
    // one reader holds two thirds of a second, so there are two, one after the other
    const all = new Float32Array(SIZE * 2);
    before.getFloatTimeDomainData(all.subarray(0, SIZE));
    now.getFloatTimeDomainData(all.subarray(SIZE));
    return all.slice(-Math.min(SIZE * 2, Math.round(ctx.sampleRate * 0.975)));
  };
}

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
    if (ctx.state !== 'running') await awake(ctx);
    const low = ctx.createBiquadFilter(),
      high = ctx.createBiquadFilter();
    low.type = 'highpass';
    low.frequency.value = 150;
    high.type = 'lowpass';
    high.frequency.value = 2500;
    const source = ctx.createMediaStreamSource(s),
      piece = lastSecond(ctx, source);
    source.connect(low).connect(high);
    breath = new BreathReader(age(), signedIn() && progress() ? usual() : 0);
    loud = new Loud();
    crying = new Crying();
    let noise = 0,
      peak = 0;
    // the app's own music and voice are not the child
    const hear = (t: number, v: number, pitch = 0): void => {
      breath.push(t, v, pitch);
      noise = loud.push(t, v, talking());
      if (v > peak) peak = v;
    };
    /** Once a second: is that crying? A quiet room is not worth the work. */
    const listenClosely = (): void => {
      const t = performance.now(),
        quiet = peak < Math.max(0.0025, loud.room * 1.5);
      if (!listener || listener.busy) return;
      peak = 0;
      if (quiet) return note(t, null);
      void listener.hear(piece(), ctx.sampleRate).then(h => {
        if (me !== micRun) return;
        note(t, h);
        // with music of its own it hears badly. If there may be crying, the music makes room for a while
        if (h && h.cry > 0.06 && (playing(BGM) || playing(MUS))) stepBack(8000);
      });
    };
    const note = (t: number, h: Heard | null): void => {
      crying.push(t, h);
      mic.crying = crying.cry;
      setCrying(crying.cry);
      // on the page with short films it may be the film that cries
      const film = cur === 'clips';
      sense('cry', crying.cry * (film ? 0.5 : 1));
      if (crying.long && !film) tellFamily();
    };
    let own = false;
    try {
      await ctx.audioWorklet.addModule(new URL('worklets/loudness.js', document.baseURI).href);
      const node = new AudioWorkletNode(ctx, 'll-loudness'),
        mute = ctx.createGain();
      mute.gain.value = 0;
      node.port.onmessage = (e: MessageEvent<[number, number, number]>) => hear(...e.data);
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
    mic.ears = 'coming';
    void Ears.open().then(e => {
      if (me !== micRun) return e?.close();
      listener = e;
      mic.ears = e ? 'on' : 'cannot';
      tell(true);
    });
    let checked = performance.now(),
      asked = checked;
    beat = window.setInterval(
      () => {
        if (!own) {
          meter.getFloatTimeDomainData(buf);
          hear(performance.now(), Math.sqrt(buf.reduce((n, x) => n + x * x, 0) / buf.length));
        }
        mic.curve = breath.curve();
        // a loud voice counts when it is an upset one. Laughing and the vacuum cleaner are loud too
        sense('loud', noise * (listener ? Math.max(0.45, crying.upset) : 1));
        if (performance.now() - asked > 960) {
          asked = performance.now();
          listenClosely();
        }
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
  listener?.close();
  sound = audio = listener = null;
  setHeard(null);
  setCrying(0);
  Object.assign(mic, { state: 'off', reading: null, curve: [], ears: 'off', crying: 0 });
  tell(true);
}

/* ---------- for the rest of the app ---------- */
export const start = (what: Helper): Promise<void> => (what === 'camera' ? startCamera() : startMic());
/** A grown-up pressed the button. The choice stays for this child on this device. */
export function turn(what: Helper, on: boolean): void {
  const kid = child()?.kid;
  if (!on) {
    if (what === 'camera') stopCamera();
    else stopMic();
    if (kid) remember(kid, what, false);
    return;
  }
  void start(what).then(() => {
    if (kid && (what === 'camera' ? cam : mic).state !== 'off') remember(kid, what, true);
  });
}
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
  crying = new Crying();
  mic.crying = 0;
  setCrying(0);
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
  age,
  start,
  turn,
  helpersOn,
  stopHelpers,
  lookingAway,
  rested,
  helperChip,
});
