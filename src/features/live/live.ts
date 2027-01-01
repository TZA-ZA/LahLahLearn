/* Pip's own voice for sentences that nobody could record before: a child's name, a sum, an answer that was just thought
   of, and everything in Malay. It is made on the device, so nothing a child says or hears is sent anywhere. The files
   are large (about 150 MB, once), so they only come by themselves to a computer that is quick enough. */
import { voxGet } from '../../app/voice/config.js';
import type { Mood } from '../kit/mood';
import { boyVoice } from '../kit/recorded';
import type { Tongue } from './spoken';
import type { Ask, Tell } from './worker';

/** our own pages on GitHub hold the files, so that a visit to lahlahlearn.com never has to carry them */
const HOME = 'https://tza-za.github.io/LahLahLearn/';
export const PAGES = new URL(HOME).origin;
const SLOW = 'll.voice.slow';
/** seconds of work for a second of speech: above this a child would wait too long */
const MOST = 0.85;

export type Step = 'off' | 'loading' | 'ready' | 'slow' | 'failed';
interface State {
  step: Step;
  /** 0 to 1 while the files are coming */
  part: number;
}
let state: State = { step: 'off', part: 0 },
  worker: Worker | null = null,
  count = 0;
const waiting = new Map<number, (b: Blob | null) => void>(),
  watchers = new Set<() => void>();
export const liveState = (): State => state;
export const watchLive = (f: () => void): (() => void) => (watchers.add(f), () => void watchers.delete(f));
const now = (s: Partial<State>): void => {
  state = { ...state, ...s };
  for (const f of watchers) f();
};

/** what a grown-up chose: by itself, always, never */
export type Wish = 'auto' | 'on' | 'off';
export const wish = (): Wish => {
  const w = (voxGet() as unknown as { kokoro: { live?: string } }).kokoro.live;
  return w === 'on' || w === 'off' ? w : 'auto';
};

interface Device {
  touch: boolean;
  cores: number;
  /** in GB; not every browser tells */
  memory: number | undefined;
  saves: boolean;
  /** on battery, and not much is left */
  low: boolean;
  slow: boolean;
  /** the browser has everything that is needed */
  able: boolean;
}
const battery = { low: false };
if (typeof navigator !== 'undefined' && 'getBattery' in navigator)
  void (navigator as unknown as { getBattery(): Promise<EventTarget & { charging: boolean; level: number }> })
    .getBattery()
    .then(b => {
      const look = (): void => void (battery.low = !b.charging && b.level < 0.25);
      look();
      for (const e of ['chargingchange', 'levelchange']) b.addEventListener(e, look);
    })
    .catch(() => undefined);
export const device = (): Device => {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  let slow = false;
  try {
    slow = localStorage.getItem(SLOW) === '1';
  } catch {
    // then it is measured again
  }
  return {
    touch: matchMedia('(pointer: coarse)').matches,
    cores: n.hardwareConcurrency || 2,
    memory: n.deviceMemory,
    saves: !!n.connection?.saveData || /2g|3g/.test(n.connection?.effectiveType ?? ''),
    low: battery.low,
    slow,
    able: 'Worker' in window && 'WebAssembly' in window && 'caches' in window && !!globalThis.crypto?.subtle,
  };
};
/** May the files come? A phone, a small laptop or a slow line never loads them unasked. */
export const fits = (w: Wish, d: Device): boolean =>
  d.able && w !== 'off' && (w === 'on' || (!d.touch && d.cores >= 6 && (d.memory ?? 8) >= 8 && !d.saves && !d.low && !d.slow));

/** the boy's sentences were recorded with an older voice: his names and sums would sound like another boy */
export const liveFor = (): boolean => !boyVoice();
export const liveReady = (): boolean => state.step === 'ready' && wish() !== 'off' && liveFor();

function close(step: Step): void {
  worker?.terminate();
  worker = null;
  for (const f of waiting.values()) f(null);
  waiting.clear();
  now({ step, part: 0 });
}

/** Gets the voice ready, if this device is made for it. Called when a sentence without a recording comes up. */
export function wantLive(): void {
  if (!liveFor() || worker || state.step === 'failed' || (state.step === 'slow' && wish() !== 'on') || !fits(wish(), device())) return;
  const own = location.origin === PAGES || !/(^|\.)lahlahlearn\.com$|\.netlify\.app$/.test(location.hostname),
    from = own ? new URL('voice-live/', document.baseURI).href : HOME + 'voice-live/';
  try {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  } catch {
    return now({ step: 'failed' });
  }
  now({ step: 'loading', part: 0 });
  worker.onerror = () => close('failed');
  worker.onmessage = ({ data: m }: MessageEvent<Tell>) => {
    if (m.t === 'got') now({ part: m.part });
    else if (m.t === 'failed') {
      console.warn('voice', m.why);
      close('failed');
    } else if (m.t === 'ready') {
      if (m.cost > MOST && wish() !== 'on') {
        try {
          localStorage.setItem(SLOW, '1');
          void caches.delete('lll-voice');
        } catch {
          // it stays as it is
        }
        return close('slow');
      }
      now({ step: 'ready', part: 1 });
    } else {
      waiting.get(m.id)?.(m.sound);
      waiting.delete(m.id);
    }
  };
  send({ t: 'open', from });
}
const send = (m: Ask): void => worker?.postMessage(m);

/** One sentence as a sound, or null when it did not work out or was called off. */
export function liveSound(text: string, tongue: Tongue, mood: Mood, pace = 1): Promise<Blob | null> {
  if (!worker) return Promise.resolve(null);
  const id = ++count;
  send({ t: 'say', id, order: { text, tongue, mood, who: boyVoice() ? 'boy' : 'girl', pace } });
  return new Promise(r => waiting.set(id, r));
}
/** What is being made now is not needed any more. */
export const liveHush = (): void => send({ t: 'stop', id: count });

/** A grown-up changed the choice: the files come, or go. */
export function liveChosen(): void {
  if (wish() === 'off') {
    close('off');
    void caches?.delete('lll-voice').catch(() => false);
  } else {
    if (state.step !== 'loading' && state.step !== 'ready') state = { step: 'off', part: 0 };
    wantLive();
  }
}
