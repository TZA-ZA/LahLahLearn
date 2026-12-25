import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NEEDS, SOURCES } from '../src/features/guides/needs';
import { type L, SITUATIONS } from '../src/features/guides/situations';
import { pictureOf } from '../src/shared/pictures';

const lines: L[] = [
  ...SITUATIONS.flatMap(s => [s.title, s.why, ...s.now, s.say, ...Object.values(s.next)]),
  ...NEEDS.flatMap(n => [n.title, n.intro, n.ask, ...Object.values(n.tips).flat()]),
];

describe('guides', () => {
  it('say everything in three languages', () => {
    for (const l of lines) {
      expect(l).toHaveLength(3);
      for (const x of l) expect(x.trim().length).toBeGreaterThan(1);
      expect(l[2]).toMatch(/[\u4e00-\u9fff]/);
      expect(l[1]).not.toMatch(/[\u4e00-\u9fff]/);
      expect(l[0]).not.toMatch(/[—–]/);
    }
  });
  it('name real sources and real situations', () => {
    const ids = SITUATIONS.map(s => s.id);
    for (const x of [...SITUATIONS, ...NEEDS]) for (const f of x.from) expect(SOURCES).toHaveProperty(f);
    for (const n of NEEDS) for (const s of n.see) expect(ids).toContain(s);
    expect(new Set([...ids, ...NEEDS.map(n => n.id)]).size).toBe(ids.length + NEEDS.length);
    for (const s of Object.values(SOURCES)) expect(s.url).toMatch(/^https:\/\//);
  });
  it('have a picture each', () => {
    for (const x of [...SITUATIONS, ...NEEDS]) {
      const pic = pictureOf(x.e, '');
      expect(pic, x.e).toBeTruthy();
      expect(existsSync(join(__dirname, '../public', pic!)), pic).toBe(true);
    }
  });
});
