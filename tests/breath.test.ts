/* Breathing speed from loudness numbers, tested with made-up breathing. */
import { describe, expect, it } from 'vitest';
import { atRest, BreathReader, fastFrom, rhythm } from '../src/features/watch/breath';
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

/** What a microphone really hears: a bump of air when breathing out, a much weaker one when breathing in, and nothing between them.
    Real recordings look like this, some loud and some a hundred times softer. */
function bumps(rate: number, sec: number, { hz = 25, into = 0.12, loud = 0.05, floor = 0.0004, seed = 5 } = {}): number[] {
  const r = dice(seed),
    list: number[] = [];
  let left = 60 / rate,
    span = left,
    big = 1;
  for (let i = 0; i < sec * hz; i++) {
    const p = 1 - left / span,
      hill = (from: number, wide: number): number => (p > from && p < from + wide ? Math.sin(((p - from) / wide) * Math.PI) ** 0.7 : 0);
    list.push(floor * (0.7 + 0.6 * r()) + loud * big * (hill(0.05, 0.34) + into * hill(0.55, 0.28)) * (0.9 + 0.2 * r()));
    left -= 1 / hz;
    if (left <= 0) {
      left += span = (60 / rate) * (0.86 + 0.28 * r());
      big = 0.6 + 0.8 * r();
    }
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
  it('hears breaths with silence between them, loud or soft', () => {
    for (const rate of [12, 15, 19, 26, 33, 41, 60, 70])
      for (const loud of [0.3, 0.02, 0.003])
        for (const into of [0, 0.12, 0.45]) {
          const x = rhythm(bumps(rate, 34, { loud, into, floor: loud / 60, seed: rate })),
            say = `${rate} at ${loud}, in ${into}: ${x?.kind} ${x?.rate.toFixed(1)}`;
          expect(x?.kind, say).toBe('heard');
          expect(Math.abs(x!.rate - rate), say).toBeLessThan(rate * 0.12 + 1);
        }
  });
  it('is not fooled by somebody who counts out loud or by a clock', () => {
    // one number a second looks like very fast breathing, but there is a voice in it
    const b = new BreathReader();
    for (let i = 0; i < 45 * 25; i++) {
      const p = (i / 25) % 1,
        on = p < 0.45;
      b.push(i * 40, on ? 0.08 * Math.sin((p / 0.45) * Math.PI) + 0.001 : 0.001, on ? 260 : 0);
      if (i % 125 === 124) expect(b.check()).toBe(false);
    }
    expect(b.reading.rate).toBe(null);
    const r = dice(3),
      clock = Array.from({ length: 900 }, (_, i) => 0.0006 + 0.0002 * r() + (i % 25 === 0 ? 0.02 : 0));
    expect(rhythm(clock)?.kind).not.toBe('heard');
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
    // fifteen seconds to hear it, and it has to go on after that
    expect(said.indexOf(true)).toBeGreaterThanOrEqual(4);
    const c = new BreathReader();
    breathing(20, 60).forEach((v, i) => {
      c.push(i * 40, v);
      if (i % 125 === 124) expect(c.check()).toBe(false);
    });
    expect(c.reading.state).toBe('calm');
  });
});

describe('what is fast for this child', () => {
  /** breathes for two minutes; how often did it say "fast for a while", and what did the page show? */
  const two = (rate: number, age: number, usual?: number): { fast: boolean; state: string } => {
    const b = new BreathReader(age, usual),
      x = bumps(rate, 120, { seed: rate });
    let fast = false;
    x.forEach((v, i) => {
      b.push(i * 40, v);
      if (i % 125 === 124) fast = b.check() || fast;
    });
    return { fast, state: b.reading.state };
  };
  it('depends on the age', () => {
    // breaths a minute at rest, from the tables that doctors use for children
    expect([1, 4, 8, 13].map(atRest)).toEqual([37, 28, 25, 20]);
    const limits = [1, 4, 8, 13].map(a => fastFrom(a));
    expect(limits).toEqual([44, 34, 30, 24]);
    // 36 is normal for a child of two and very fast for one of thirteen
    expect(two(36, 2)).toEqual({ fast: false, state: 'calm' });
    expect(two(36, 8).fast).toBe(true);
    expect(two(28, 13).fast).toBe(true);
    expect(two(28, 6).fast).toBe(false);
  });
  it('depends on how this child usually breathes', () => {
    expect(fastFrom(8, 15)).toBe(27);
    expect(fastFrom(8, 20)).toBe(28);
    // some children always breathe quickly. The limit moves only a little
    expect(fastFrom(8, 34)).toBeCloseTo(33.75);
    expect(two(27, 8).fast).toBe(false);
    expect(two(30, 8, 17).fast).toBe(true);
    expect(two(30, 8, 24).fast).toBe(false);
  });
});
