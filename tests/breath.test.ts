/* Breathing speed from loudness numbers, tested with made-up breathing. */
import { describe, expect, it } from 'vitest';
import { BreathReader, rhythm } from '../src/features/watch/breath';
import { dice } from './sim/child';

/** `rate` breaths a minute; breathing out is louder than breathing in by `out` */
function breathing(rate: number, sec: number, { hz = 25, noise = 0.25, out = 1.5, seed = 2, loud = 0.02 } = {}): number[] {
  const r = dice(seed),
    list: number[] = [];
  let phase = 0;
  for (let i = 0; i < sec * hz; i++) {
    phase += (rate / 60 / hz) * (1 + (r() - 0.5) * 0.5);
    const p = phase % 1,
      into = Math.max(0, Math.sin((p / 0.42) * Math.PI)) * (p < 0.42 ? 1 : 0),
      away = Math.max(0, Math.sin(((p - 0.46) / 0.44) * Math.PI)) * (p > 0.46 && p < 0.9 ? 1 : 0);
    list.push(loud * (0.35 + into + away * out + noise * (r() + r() - 0.6)));
  }
  return list;
}

describe('breathing', () => {
  it('finds the speed from slow to fast', () => {
    for (const rate of [14, 18, 22, 27, 34, 42, 52])
      for (const seed of [1, 2, 3]) {
        const x = rhythm(breathing(rate, 36, { seed }));
        expect(x?.kind, `${rate}`).toBe('heard');
        expect(Math.abs(x!.rate - rate), `${rate} read as ${x!.rate.toFixed(1)}`).toBeLessThan(rate * 0.12 + 1);
      }
  });
  it('says so when it cannot hear it', () => {
    const r = dice(9);
    expect(rhythm(Array.from({ length: 800 }, () => 0.0006 * r()))?.kind).toBe('quiet');
    // talking and playing: short sounds without a rhythm
    let v = 0.02;
    const talk = Array.from({ length: 900 }, () => (v = Math.max(0.004, v + (r() - 0.5) * 0.03 + (0.02 - v) * 0.3)));
    expect(rhythm(talk)?.kind).not.toBe('heard');
    expect(rhythm(breathing(20, 10))).toBe(null);
  });
  it('keeps the speed when a toy bangs on the table', () => {
    const x = breathing(24, 36);
    for (const i of [80, 81, 300, 301, 302, 640]) x[i] = 0.6;
    expect(Math.abs(rhythm(x)!.rate - 24)).toBeLessThan(3);
  });
  it('waits for a while before it calls the breathing fast', () => {
    const b = new BreathReader(),
      said: boolean[] = [];
    breathing(44, 60).forEach((v, i) => {
      b.push(i * 40, v);
      if (i % 125 === 124) said.push(b.check());
    });
    expect(b.reading.state).toBe('fast');
    expect(said.indexOf(true)).toBeGreaterThanOrEqual(5);
    const c = new BreathReader();
    breathing(20, 60).forEach((v, i) => {
      c.push(i * 40, v);
      if (i % 125 === 124) expect(c.check()).toBe(false);
    });
    expect(c.reading.state).toBe('calm');
  });
});
