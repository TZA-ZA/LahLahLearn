import { describe, expect, it } from 'vitest';
import hands from '../src/features/signs/data/hands.json';
import { type Hand, matchEither, mirror } from '../src/features/signs/match';

type Store = Record<string, Record<string, { r?: number[][]; l?: number[][] }>>;
const all = hands as unknown as Store;
const oneHand = (lang: string) => Object.entries(all[lang]!).filter(([, h]) => h.r && !h.l).map(([id, h]) => [id, h.r as unknown as Hand] as const);

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
/** a real child's hand: a little shaky, a little turned, a different size */
function real(h: Hand, noise = 0.045, turn = 12): Hand {
  const [a, b, c] = [rnd() * turn, rnd() * turn, rnd() * turn].map(x => (x * Math.PI) / 180) as [number, number, number];
  const k = 0.6 + Math.abs(rnd());
  return h.map(([x, y, z]) => {
    [y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
    [x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)];
    [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)];
    return [(x + rnd() * noise) * k, (y + rnd() * noise) * k, (z + rnd() * noise * 1.6) * k] as const;
  });
}

describe('hand shape check', () => {
  for (const lang of ['en', 'ms', 'zh', 'ta'])
    it(`${lang}: accepts a good try with either hand`, () => {
      const missed: string[] = [];
      for (const [id, h] of oneHand(lang)) {
        let good = 0;
        for (let i = 0; i < 40; i++) if (matchEither(i % 2 ? real(h) : mirror(real(h)), h).ok) good++;
        if (good < 34) missed.push(`${id} ${good}/40`);
      }
      expect(missed).toEqual([]);
    });

  it('does not accept a clearly different letter', () => {
    const list = oneHand('en').filter(([id]) => id.startsWith('L-') && !'jz'.includes(id[2]!));
    const mixed: string[] = [];
    // these pairs differ only in where the thumb hides, which a camera cannot see well
    const near = new Set(['a-s', 'a-t', 's-t', 'm-n', 'n-t', 'm-t', 'm-s', 'n-s', 'e-s', 'a-m', 'a-n', 'e-o', 'c-o', 'a-e', 'e-m', 'e-n', 'e-t', 'g-l', 'k-v', 'k-u', 'u-v', 'r-u']);
    for (const [a, ha] of list)
      for (const [b, hb] of list) {
        const [x, y] = [a[2]!, b[2]!];
        if (x === y || near.has(`${x}-${y}`) || near.has(`${y}-${x}`)) continue;
        let bad = 0;
        for (let i = 0; i < 20; i++) if (matchEither(real(ha), hb).ok) bad++;
        if (bad > 2) mixed.push(`${x} taken for ${y} ${bad}/20`);
      }
    expect(mixed).toEqual([]);
  });

  it('says which finger to fix', () => {
    const five = all.en!['N-5']!.r as unknown as Hand,
      four = all.en!['N-4']!.r as unknown as Hand,
      one = all.en!['N-1']!.r as unknown as Hand,
      two = all.en!['N-2']!.r as unknown as Hand;
    expect(matchEither(one, two).hint).toMatchObject({ kind: 'open', finger: 'middle' });
    expect(matchEither(two, one).hint).toMatchObject({ kind: 'bend', finger: 'middle' });
    expect(matchEither(five, four).ok).toBe(false);
  });
});
