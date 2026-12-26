/* The small program that listens to the microphone gives two numbers, how loud and how high, and keeps nothing. */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { dice } from './sim/child';

type Heard = [time: number, loud: number, pitch: number];
const HZ = 48_000;
function listen(sound: (t: number) => number, seconds = 1.2): Heard[] {
  const out: Heard[] = [];
  let clock = 0,
    Made: (new () => { process(i: Float32Array[][]): boolean }) | null = null;
  runInNewContext(readFileSync('public/worklets/loudness.js', 'utf8'), {
    AudioWorkletProcessor: class {
      port = { postMessage: (m: Heard) => out.push(m) };
    },
    registerProcessor: (_: string, c: typeof Made) => (Made = c),
    sampleRate: HZ,
    get currentTime() {
      return clock;
    },
  });
  const p = new Made!();
  for (let i = 0; i < seconds * HZ; i += 128) {
    p.process([[Float32Array.from({ length: 128 }, (_, j) => sound((i + j) / HZ))]]);
    clock = (i + 128) / HZ;
  }
  return out;
}
/** a voice: a tone with overtones that get weaker */
const voice =
  (pitch: number, loud = 0.2) =>
  (t: number): number =>
    [1, 0.7, 0.5, 0.3, 0.2].reduce((n, a, k) => n + (pitch * (k + 1) < 2500 ? a * Math.sin(2 * Math.PI * pitch * (k + 1) * t) : 0), 0) *
    loud;
const pitches = (h: Heard[]): number[] => h.slice(4).map(x => x[2]);
const middle = (v: number[]): number => [...v].sort((a, b) => a - b)[v.length >> 1]!;

describe('the listener', () => {
  it('says how loud it is, about 25 times a second', () => {
    const h = listen(t => 0.2 * Math.sin(2 * Math.PI * 300 * t));
    expect(h.length).toBeGreaterThan(26);
    expect(h.length).toBeLessThan(31);
    for (const x of h.slice(1)) expect(x[1]).toBeCloseTo(0.1414, 2);
  });
  it('hears how high a voice is', () => {
    for (const p of [110, 180, 260, 330, 420, 520, 700, 950]) {
      const got = middle(pitches(listen(voice(p))));
      expect(Math.abs(got - p), `${p} heard as ${got}`).toBeLessThan(p * 0.04);
    }
  });
  it('hears no voice in breath, silence, noise and clicks', () => {
    const r = dice(4);
    let soft = 0;
    const share = (h: Heard[]): number => pitches(h).filter(p => p > 0).length / pitches(h).length;
    expect(share(listen(() => 0))).toBe(0);
    expect(share(listen(() => (r() - 0.5) * 0.3))).toBeLessThan(0.05);
    // breath: noise that loses its high part
    expect(share(listen(() => (soft += ((r() - 0.5) * 0.5 - soft) * 0.2)))).toBeLessThan(0.08);
    expect(share(listen(t => (t % 0.25 < 0.002 ? 0.8 : 0)))).toBeLessThan(0.05);
  });
});
