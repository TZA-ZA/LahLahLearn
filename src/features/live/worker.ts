/* Makes Pip's voice away from the page, so that nothing on the screen stops while he thinks of how to say it. */
import * as ort from 'onnxruntime-web/wasm';
import { ALL, FILES } from './files';
import { howFine, type Order, type Part, type Parts, RATE, Voice, wav } from './voice';

export type Ask = { t: 'open'; from: string } | { t: 'say'; id: number; order: Order } | { t: 'stop'; id: number };
export type Tell =
  | { t: 'got'; part: number }
  /** how long one second of speech takes to make, in seconds */
  | { t: 'ready'; cost: number }
  | { t: 'failed'; why: string }
  | { t: 'sound'; id: number; sound: Blob | null };
export const KEPT = 'lll-voice';
/** nobody hears it: it only shows how quick this device is */
const TRY = 'Hello! I am your learning buddy. Let us play and learn together.';

const scope = self as unknown as { postMessage(m: Tell): void; onmessage: ((e: MessageEvent<Ask>) => void) | null },
  tell = (m: Tell): void => scope.postMessage(m);
let voice: Voice | null = null,
  steps = 5,
  stopped = -1,
  line: Promise<unknown> = Promise.resolve();

const hex = (b: ArrayBuffer): string => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');

async function open(from: string): Promise<void> {
  const store = await caches.open(KEPT),
    data = new Map<string, Uint8Array<ArrayBuffer>>();
  let got = 0;
  const keys = new Set<string>();
  for (const [name, [size, sha]] of Object.entries(FILES)) {
    const key = `/voice-live/${name}?k=${sha.slice(0, 12)}`,
      have = await store.match(key);
    keys.add(key);
    let b = have && new Uint8Array(await have.arrayBuffer());
    if (!b) {
      const r = await fetch(from + name, { credentials: 'omit', referrerPolicy: 'no-referrer' });
      if (!r.ok) throw new Error(`${name} ${r.status}`);
      b = new Uint8Array(await r.arrayBuffer());
      // only the very file that was tested is ever run
      if (b.length !== size || hex(await crypto.subtle.digest('SHA-256', b)) !== sha) throw new Error(`${name} is not what it should be`);
      await store.put(key, new Response(b));
    }
    data.set(name, b);
    tell({ t: 'got', part: (got += size) / ALL });
  }
  for (const k of await store.keys()) {
    const u = new URL(k.url);
    if (!keys.has(u.pathname + u.search)) await store.delete(k);
  }
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmBinary = data.get('engine.wasm')!.buffer;
  const whole = (part: Part): Uint8Array => {
      const all = [...data].filter(([n]) => n.startsWith(part + '.')).map(([, b]) => b),
        out = new Uint8Array(all.reduce((s, b) => s + b.length, 0));
      let at = 0;
      for (const b of all) {
        out.set(b, at);
        at += b.length;
      }
      return out;
    },
    parts = {} as Parts;
  for (const p of ['duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder'] as const)
    parts[p] = await ort.InferenceSession.create(whole(p), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
  const speakers = new Float32Array(data.get('speakers.bin')!.buffer),
    letters = new Int32Array(data.get('letters.bin')!.buffer);
  voice = new Voice(parts, speakers, letters, (type, d, dims) => new ort.Tensor(type as 'float32', d as Float32Array, dims));
  // the first sentence is always slower, the second one shows how quick this device is
  const order: Order = { text: TRY, tongue: 'en', mood: 'plain', who: 'girl' };
  await voice.say(order, 2);
  const time = async (n: number): Promise<[ms: number, secs: number]> => {
      const a = performance.now(),
        s = await voice!.say(order, n);
      return [performance.now() - a, s!.wave.length / RATE];
    },
    [two, secs] = await time(2),
    [four] = await time(4);
  steps = howFine(two / 1000 / secs, four / 1000 / secs);
  tell({ t: 'ready', cost: (two + ((four - two) / 2) * (steps - 2)) / 1000 / secs });
}

scope.onmessage = ({ data: m }) => {
  if (m.t === 'open') void open(m.from).catch((e: unknown) => tell({ t: 'failed', why: String(e) }));
  else if (m.t === 'stop') stopped = Math.max(stopped, m.id);
  else
    line = line.then(async () => {
      const over = (): boolean => m.id <= stopped;
      let sound: Blob | null = null;
      try {
        // a moment to hear whether somebody said stop
        await new Promise(r => setTimeout(r));
        const s = over() ? null : await voice!.say(m.order, steps, over);
        sound = s && s.wave.length ? wav(s) : null;
      } catch (e) {
        console.warn('voice', e);
      }
      tell({ t: 'sound', id: m.id, sound });
    });
};
