import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { existsSync } from 'node:fs';
import { FINDS, todaysFinds } from '../src/features/meadow/finds';
import { free } from '../src/features/meadow/ground';
import { LETTER_WORDS } from '../src/features/meadow/sand';
import { at, EDGE, PLACES, ROAD } from '../src/features/meadow/world';
import { pixOf } from '../src/app/learn/pixels.js';

describe('the meadow', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('hides five different things every day, all of them within reach', () => {
    for (let d = 0; d < 400; d++) {
      vi.setSystemTime(new Date(2027, 0, 1 + d, 10));
      const list = todaysFinds();
      expect(list).toHaveLength(5);
      expect(new Set(list.map(f => f.id)).size).toBe(5);
      list.forEach(f => {
        expect(Math.hypot(f.x, f.z)).toBeLessThan(EDGE);
        expect(free(f.x, f.z, 1)).toBe(true);
      });
    }
  });

  it('keeps today’s finds in the same place all day', () => {
    vi.setSystemTime(new Date(2027, 2, 3, 8));
    const morning = todaysFinds();
    vi.setSystemTime(new Date(2027, 2, 3, 19));
    expect(todaysFinds()).toEqual(morning);
  });

  it('leaves the roads and the places clear', () => {
    for (let k = 0; k < 8; k++) {
      const [x, z] = at(k);
      expect(free(x, z)).toBe(false);
      const [a, b] = at(k, (ROAD + PLACES) / 2);
      expect(free(a, b)).toBe(false);
    }
    expect(free(ROAD, 0)).toBe(false);
    expect(free(200, 0)).toBe(false);
  });

  it('has a picture and seven letters or fewer for every word in the sand', () => {
    for (const list of LETTER_WORDS)
      for (const [word, pic] of Object.values(list).flat()) {
        expect(new Set(word).size, word).toBeLessThanOrEqual(7);
        const file = pixOf(pic);
        expect(file, word).toBeTruthy();
        expect(existsSync(`public/${file}`), `${word} ${file}`).toBe(true);
      }
  });

  it('has a different name for everything in the book', () => {
    expect(new Set(FINDS.map(f => f.name)).size).toBe(FINDS.length);
  });
});
