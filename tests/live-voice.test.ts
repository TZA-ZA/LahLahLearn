/* Pip's own voice for sentences without a recording: what is said, when the large files may come, and the voice itself. */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import * as ort from 'onnxruntime-web/wasm';
import { describe, expect, it } from 'vitest';
import { voxSave } from '../src/app/voice/config.js';
import { FILES } from '../src/features/live/files';
import { type device, fits, liveFor, liveState, wantLive } from '../src/features/live/live';
import { nameless } from '../src/features/live/nameless';
import { inWords, spokenAs } from '../src/features/live/spoken';
import { FEEL, howFine, type Part, type Parts, RATE, Voice, wav } from '../src/features/live/voice';
import { appPolicy } from '../tools/headers';

describe('what is said', () => {
  it('numbers in English and Malay', () => {
    expect([0, 13, 21, 40, 105, 118, 1957, 12000].map(n => inWords(n, 'en'))).toEqual([
      'zero',
      'thirteen',
      'twenty-one',
      'forty',
      'one hundred and five',
      'one hundred and eighteen',
      'one thousand nine hundred and fifty-seven',
      'twelve thousand',
    ]);
    expect([0, 8, 11, 18, 25, 100, 108, 243, 1957, 2000].map(n => inWords(n, 'ms'))).toEqual([
      'kosong',
      'lapan',
      'sebelas',
      'lapan belas',
      'dua puluh lima',
      'seratus',
      'seratus lapan',
      'dua ratus empat puluh tiga',
      'seribu sembilan ratus lima puluh tujuh',
      'dua ribu',
    ]);
  });
  it.each([
    ['5 + 7 = 12.', 'five plus seven makes twelve.'],
    ['12 − 4 = ?', 'twelve take away four makes what?'],
    ['3 × 4 = 12', 'three times four makes twelve.'],
    ['It is 8:56 in the morning.', 'It is eight fifty-six in the morning.'],
    ['It is 7:05.', 'It is seven oh five.'],
    ['It is 7:00.', "It is seven o'clock."],
    ['It costs RM2.50.', 'It costs two ringgit fifty sen.'],
    ['C-A-T.', 'C, A, T.'],
    ['Today is Friday, 1 January 2027.', 'Today is Friday, one January twenty twenty-seven.'],
    ['Call 999.', 'Call nine nine nine.'],
    ['Hi Danial!', 'Hi Dan-yal!'],
    ['7, 10, 13, ?', 'seven, ten, thirteen, ...'],
    ['3.5', 'three point five.'],
  ])('%s', (text, said) => expect(spokenAs(text, 'en')).toBe(said));
  it('sums in Malay', () => {
    expect(spokenAs('5 + 8 = 13.', 'ms')).toBe('lima tambah lapan sama dengan tiga belas.');
    expect(spokenAs('RM3.20', 'ms')).toBe('tiga ringgit dua puluh sen.');
  });
  it('leaves the name out where somebody is only called by it', () => {
    expect(nameless('Hi Aisyah!', 'Aisyah')).toBe('Hi!');
    expect(nameless('Well done, Aisyah!', 'Aisyah')).toBe('Well done!');
    expect(nameless('Aisyah, look at this.', 'Aisyah')).toBe('Look at this.');
    expect(nameless('How do you feel now, Aisyah?', 'Aisyah')).toBe('How do you feel now?');
    expect(nameless('Aisyah is a good name.', 'Aisyah')).toBe('Aisyah is a good name.');
    expect(nameless('Hello!', '')).toBe('Hello!');
  });
});

describe('the large files', () => {
  const mac: ReturnType<typeof device> = { touch: false, cores: 8, memory: 8, saves: false, low: false, slow: false, able: true };
  it('come by themselves only to a quick computer', () => {
    expect(fits('auto', mac)).toBe(true);
    // Safari does not tell how much memory there is
    expect(fits('auto', { ...mac, memory: undefined })).toBe(true);
    for (const less of [{ touch: true }, { cores: 4 }, { memory: 4 }, { saves: true }, { low: true }, { slow: true }, { able: false }])
      expect(fits('auto', { ...mac, ...less }), JSON.stringify(less)).toBe(false);
  });
  it('a grown-up can have them on a phone, or not at all', () => {
    expect(fits('on', { ...mac, touch: true, memory: 4 })).toBe(true);
    expect(fits('off', mac)).toBe(false);
  });
  it('are the ones that were tested, and a page may fetch them from our own pages only', () => {
    for (const [name, [size, sha]] of Object.entries(FILES)) {
      const at = `public/voice-live/${name}`;
      expect(existsSync(at), at).toBe(true);
      expect(statSync(at).size).toBe(size);
      // GitHub warns about files above 50 MB
      expect(size).toBeLessThan(50e6);
      expect(createHash('sha256').update(readFileSync(at)).digest('hex')).toBe(sha);
    }
    expect(appPolicy()).toContain('https://tza-za.github.io');
  });
});

describe('the voice', () => {
  it('belongs to the girl only, until the boy is recorded again too', () => {
    voxSave({ engine: 'kokoro', kokoro: { voice: 'af_heart' } });
    expect(liveFor()).toBe(true);
    voxSave({ engine: 'kokoro', kokoro: { voice: 'am_puck' } });
    expect(liveFor()).toBe(false);
    wantLive();
    expect(liveState().step).toBe('off');
    voxSave({ engine: 'kokoro', kokoro: { voice: 'af_heart' } });
  });
  it('is the same Pip as in the recordings', () => {
    const py = readFileSync('tools/voice/record.py', 'utf8'),
      who = ['F1', 'F2', 'F3', 'F4', 'F5', 'M1', 'M2', 'M3', 'M4', 'M5'];
    for (const [name, moods] of Object.entries(FEEL)) {
      const part = py.slice(py.indexOf(`'${name}': {`));
      for (const [mood, [mix, pace, loud, height]] of Object.entries(moods)) {
        const m = new RegExp(`'${mood}': \\(\\{([^}]*)\\}, ([\\d.]+), ([\\d.]+), ([\\d.]+)\\)`).exec(part)!;
        expect(m, `${name} ${mood}`).toBeTruthy();
        expect(mix.map(([k, v]) => `${who[k]}: ${v}`).join(', ')).toBe(m[1]);
        expect([pace, loud, height]).toEqual([m[2], m[3], m[4]].map(Number));
        expect(mix.reduce((s, x) => s + x[1], 0)).toBeCloseTo(1);
      }
    }
  });
  it('takes as many steps as the device can make in good time', () => {
    // work for a second of speech with two and with four steps
    expect(howFine(0.1, 0.16)).toBe(6);
    expect(howFine(0.24, 0.44)).toBe(5);
    expect(howFine(0.3, 0.6)).toBe(3);
    expect(howFine(0.9, 1.7)).toBe(3);
  });
  it('says a sentence nobody has recorded', async () => {
    const at = 'public/voice-live/',
      file = (n: string): Uint8Array<ArrayBuffer> => new Uint8Array(readFileSync(at + n));
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmBinary = file('engine.wasm').buffer;
    const parts = {} as Parts;
    for (const p of ['duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder'] as Part[]) {
      const all = Object.keys(FILES).filter(n => n.startsWith(p + '.'));
      parts[p] = await ort.InferenceSession.create(new Uint8Array(Buffer.concat(all.map(file))), { executionProviders: ['wasm'] });
    }
    const voice = new Voice(
      parts,
      new Float32Array(file('speakers.bin').buffer),
      new Int32Array(file('letters.bin').buffer),
      (type, data, dims) => new ort.Tensor(type as 'float32', data as Float32Array, dims),
    );
    const s = (await voice.say({ text: 'Hi Danial! 5 + 7 = 12.', tongue: 'en', mood: 'cheer', who: 'girl' }, 2))!,
      secs = s.wave.length / RATE;
    expect(secs).toBeGreaterThan(1.5);
    expect(secs).toBeLessThan(8);
    expect(s.wave.reduce((a, v) => Math.max(a, Math.abs(v)), 0)).toBeLessThanOrEqual(0.9);
    expect(Math.sqrt(s.wave.reduce((a, v) => a + v * v, 0) / s.wave.length)).toBeGreaterThan(0.03);
    const head = new DataView(await wav(s).arrayBuffer());
    expect(head.getUint32(24, true)).toBe(Math.round(RATE * FEEL.girl.cheer[3]));
    expect(await voice.say({ text: 'Stop', tongue: 'en', mood: 'plain', who: 'boy' }, 2, () => true)).toBeNull();
  }, 120_000);
});
