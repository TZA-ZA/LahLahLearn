/* Pip's voice, made on the device with Supertonic 3 (code MIT, model OpenRAIL-M, Supertone Inc.). A mixture of the
   model's own speakers is Pip, and the mixture, the pace and the height follow the mood of the sentence, just as in the
   recordings (tools/voice/record.py). */
import type { InferenceSession, Tensor } from 'onnxruntime-web';
import type { Mood } from '../kit/mood';
import { spokenAs, type Tongue } from './spoken';

const [F1, F2, F3, F5, M1, M4, M5] = [0, 1, 2, 4, 5, 8, 9];
/** mixture of speakers, pace, loudness, height. A smile makes the mouth smaller, so the whole voice sits a little higher */
type Feel = readonly [mix: readonly (readonly [who: number, part: number])[], pace: number, loud: number, height: number];
export const FEEL: Record<'girl' | 'boy', Record<Mood, Feel>> = {
  girl: {
    plain: [
      [
        [F5, 0.68],
        [F2, 0.32],
      ],
      0.92,
      1,
      1.035,
    ],
    ask: [
      [
        [F5, 0.58],
        [F2, 0.42],
      ],
      0.92,
      1,
      1.055,
    ],
    cheer: [
      [
        [F5, 0.48],
        [F2, 0.52],
      ],
      0.96,
      1.05,
      1.08,
    ],
    wow: [
      [
        [F5, 0.38],
        [F2, 0.62],
      ],
      1,
      1.1,
      1.11,
    ],
    tell: [
      [
        [F5, 0.6],
        [F2, 0.25],
        [F3, 0.15],
      ],
      0.86,
      0.98,
      1.04,
    ],
    care: [
      [
        [F5, 0.7],
        [F1, 0.3],
      ],
      0.86,
      1,
      1.01,
    ],
    gentle: [
      [
        [F5, 0.85],
        [F1, 0.15],
      ],
      0.84,
      0.86,
      1.01,
    ],
    calm: [
      [
        [F5, 0.7],
        [F3, 0.3],
      ],
      0.76,
      0.7,
      0.99,
    ],
  },
  boy: {
    plain: [
      [
        [M4, 0.7],
        [M1, 0.3],
      ],
      0.92,
      1,
      1.07,
    ],
    ask: [
      [
        [M4, 0.6],
        [M1, 0.4],
      ],
      0.92,
      1,
      1.09,
    ],
    cheer: [
      [
        [M4, 0.5],
        [M1, 0.5],
      ],
      0.96,
      1.05,
      1.11,
    ],
    wow: [
      [
        [M4, 0.4],
        [M1, 0.6],
      ],
      1,
      1.1,
      1.14,
    ],
    tell: [
      [
        [M4, 0.75],
        [M1, 0.25],
      ],
      0.86,
      0.98,
      1.07,
    ],
    care: [
      [
        [M4, 0.8],
        [M5, 0.2],
      ],
      0.86,
      1,
      1.05,
    ],
    gentle: [
      [
        [M4, 0.8],
        [M5, 0.2],
      ],
      0.84,
      0.86,
      1.05,
    ],
    calm: [
      [
        [M4, 0.6],
        [M5, 0.4],
      ],
      0.76,
      0.7,
      1.03,
    ],
  },
};
export const RATE = 44100;
const SOUND = 50 * 256,
  PACE = 8 * 16,
  WHO = 10;

export type Part = 'duration_predictor' | 'text_encoder' | 'vector_estimator' | 'vocoder';
export type Parts = Record<Part, Pick<InferenceSession, 'run'>>;
type Make = (type: 'int64' | 'float32', data: BigInt64Array | Float32Array, dims: number[]) => Tensor;

export interface Order {
  text: string;
  tongue: Tongue;
  mood: Mood;
  who: 'girl' | 'boy';
  /** stories are told slower */
  pace?: number;
}
export interface Sound {
  /** -1 to 1, at RATE dots a second; play it `height` times as fast */
  wave: Float32Array;
  height: number;
}

/** a mixture of speakers */
export function mix(speakers: Float32Array, feel: Feel): [sound: Float32Array, pace: Float32Array] {
  const out = [new Float32Array(SOUND), new Float32Array(PACE)] as [Float32Array, Float32Array];
  for (const [who, part] of feel[0]) {
    for (let i = 0; i < SOUND; i++) out[0][i]! += speakers[who * SOUND + i]! * part;
    for (let i = 0; i < PACE; i++) out[1][i]! += speakers[WHO * SOUND + who * PACE + i]! * part;
  }
  return out;
}

/** Cuts off the silence at both ends and brings every sentence to the same loudness. */
export function tidy(a: Float32Array, loud: number): Float32Array {
  const step = RATE / 100,
    n = Math.floor(a.length / step),
    level = new Float32Array(n);
  let top = 0;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = i * step; j < (i + 1) * step; j++) s += a[j]! * a[j]!;
    level[i] = Math.sqrt(s / step);
    top = Math.max(top, level[i]!);
  }
  const on = (v: number): boolean => v > Math.max(0.004, top * 0.022);
  let from = 0,
    to = n - 1;
  while (from < n && !on(level[from]!)) from++;
  while (to > from && !on(level[to]!)) to--;
  if (from >= n) return new Float32Array(0);
  const out = a.slice(Math.max(0, (from - 2) * step), Math.min(a.length, (to + 10) * step)),
    talk = level.filter(v => v > top * 0.15),
    k = (0.11 * loud) / Math.max(1e-4, Math.sqrt(talk.reduce((s, v) => s + v * v, 0) / talk.length));
  for (let i = 0; i < out.length; i++) {
    const v = out[i]! * k,
      edge = Math.min(1, i / step, (out.length - 1 - i) / step);
    // a loud moment is rounded off, never cut
    out[i] = (Math.abs(v) < 0.6 ? v : Math.sign(v) * (0.6 + 0.3 * Math.tanh((Math.abs(v) - 0.6) / 0.3))) * edge;
  }
  return out;
}

export class Voice {
  constructor(
    private readonly parts: Parts,
    /** ten speakers: how each one sounds, then how each one moves */
    private readonly speakers: Float32Array,
    /** the number of every letter */
    private readonly letters: Int32Array,
    private readonly tensor: Make,
    private readonly random: () => number = Math.random,
  ) {}
  async say(o: Order, steps = 5, stop: () => boolean = () => false): Promise<Sound | null> {
    const feel = FEEL[o.who][o.mood],
      [sound, pace] = mix(this.speakers, feel),
      // the model has read Indonesian, which is written and said almost like Malay
      tag = o.tongue === 'ms' ? 'id' : 'en',
      text = `<${tag}>${spokenAs(o.text, o.tongue).normalize('NFKD')}</${tag}>`,
      ids = BigInt64Array.from(
        [...text].map(c => this.letters[c.codePointAt(0)!] ?? -1).filter(i => i >= 0),
        BigInt,
      ),
      n = ids.length,
      T = this.tensor,
      text_ids = T('int64', ids, [1, n]),
      text_mask = T('float32', new Float32Array(n).fill(1), [1, 1, n]),
      style_ttl = T('float32', sound, [1, 50, 256]),
      P = this.parts;
    const long = await P.duration_predictor.run({ text_ids, text_mask, style_dp: T('float32', pace, [1, 8, 16]) }),
      secs = (long.duration!.data as Float32Array)[0]! / ((feel[1] * (o.pace ?? 1)) / feel[3]),
      { text_emb } = await P.text_encoder.run({ text_ids, style_ttl, text_mask }),
      size = Math.ceil((secs * RATE) / 3072),
      latent_mask = T('float32', new Float32Array(size).fill(1), [1, 1, size]),
      total_step = T('float32', Float32Array.of(steps), [1]);
    let x: Float32Array = new Float32Array(144 * size).map(
      () => Math.sqrt(-2 * Math.log(1 - this.random())) * Math.cos(2 * Math.PI * this.random()),
    );
    for (let i = 0; i < steps; i++) {
      if (stop()) return null;
      const r = await P.vector_estimator.run({
        noisy_latent: T('float32', x, [1, 144, size]),
        text_emb: text_emb!,
        style_ttl,
        latent_mask,
        text_mask,
        current_step: T('float32', Float32Array.of(i), [1]),
        total_step,
      });
      x = r.denoised_latent!.data as Float32Array;
    }
    if (stop()) return null;
    const { wav_tts } = await P.vocoder.run({ latent: T('float32', x, [1, 144, size]) });
    return { wave: tidy((wav_tts!.data as Float32Array).subarray(0, Math.floor(secs * RATE)), feel[2]), height: feel[3] };
  }
}

/** More steps make the voice finer, and a child waits longer. Two and four steps were timed (work for a second of speech);
    this many keep the work at about half of the speaking time. Three are always needed for clear words. */
export function howFine(two: number, four: number): number {
  const one = Math.max(1e-3, (four - two) / 2);
  return Math.max(3, Math.min(6, Math.floor((0.55 - (two - 2 * one)) / one)));
}

/** A sound file. Played at a higher rate than it was made, the voice sits higher. */
export function wav({ wave, height }: Sound): Blob {
  const view = new DataView(new ArrayBuffer(44 + wave.length * 2)),
    word = (at: number, s: string): void => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0))),
    rate = Math.round(RATE * height);
  word(0, 'RIFF');
  view.setUint32(4, 36 + wave.length * 2, true);
  word(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  word(36, 'data');
  view.setUint32(40, wave.length * 2, true);
  for (let i = 0; i < wave.length; i++) view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, wave[i]!)) * 32767, true);
  return new Blob([view], { type: 'audio/wav' });
}
