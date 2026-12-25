import { describe, expect, it } from 'vitest';
import hands from '../src/features/signs/data/hands.json';
import { type Hand, matchEither, mirror } from '../src/features/signs/match';
import measured from './sim/measured-hands.json';

type Store = Record<string, Record<string, { r?: number[][]; l?: number[][] }>>;
const all = hands as unknown as Store;
const oneHand = (lang: string) =>
  Object.entries(all[lang]!)
    .filter(([, h]) => h.r && !h.l)
    .map(([id, h]) => [id, h.r as unknown as Hand] as const);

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

const minus = (a: readonly number[], b: readonly number[]) => [a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!];
/** People fold their fingers more loosely than a drawn hand does: every joint of a folded finger opens a little. */
function loose(h: Hand, much: number): Hand {
  const p = h.map(q => [...q]);
  for (let f = 1; f < 5; f++) {
    const b = 1 + f * 4,
      bone = [0, 1, 2].map(k => minus(h[b + k + 1]!, h[b + k]!));
    const tip = Math.hypot(...minus(h[b + 3]!, h[0]!)) / Math.hypot(...minus(h[b + 1]!, h[0]!));
    if (tip > 0.8) continue;
    for (const k of [1, 2]) {
      // turn this bone part of the way back towards the one before it
      const before = bone[k - 1]!,
        l0 = Math.hypot(...before),
        l1 = Math.hypot(...bone[k]!),
        mid = bone[k]!.map((v, i) => (v / l1) * (1 - much) + (before[i]! / l0) * much),
        l = Math.hypot(...mid);
      bone[k] = mid.map(v => (v / l) * l1);
    }
    for (let k = 0; k < 3; k++) p[b + k + 1] = p[b + k]!.map((v, i) => v + bone[k]![i]!);
  }
  return p as unknown as Hand;
}

describe('hand shape check', () => {
  for (const lang of ['en', 'ms', 'zh', 'ta'])
    it(`${lang}: accepts a good try with either hand`, () => {
      const missed: string[] = [];
      for (const [id, h] of oneHand(lang)) {
        let good = 0;
        for (let i = 0; i < 40; i++) {
          const x = loose(real(h), (i % 5) * 0.07);
          if (matchEither(i % 2 ? x : mirror(x), h).ok) good++;
        }
        if (good < 34) missed.push(`${id} ${good}/40`);
      }
      expect(missed).toEqual([]);
    });

  it('does not accept a clearly different letter', () => {
    const list = oneHand('en').filter(([id]) => id.startsWith('L-') && !'jz'.includes(id[2]!));
    const mixed: string[] = [];
    // these pairs differ only in where the thumb hides, which a camera cannot see well
    const near = new Set([
      'a-s',
      'a-t',
      's-t',
      'm-n',
      'n-t',
      'm-t',
      'm-s',
      'n-s',
      'e-s',
      'a-m',
      'a-n',
      'e-o',
      'c-o',
      'a-e',
      'e-m',
      'e-n',
      'e-t',
      'g-l',
      'k-v',
      'k-u',
      'u-v',
      'r-u',
    ]);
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

  it('understands real hands that were measured from photos', () => {
    const hands = measured as unknown as Record<string, { world: Hand; picture: Hand }>;
    const ok = (name: string, lang: string, id: string) => {
      const h = hands[name]!;
      return matchEither(h.world, all[lang]![id]!.r as unknown as Hand, 1, h.picture).ok;
    };
    for (const lang of ['en', 'ms', 'zh', 'ta']) {
      expect(ok('victory', lang, 'N-2'), lang).toBe(true);
      for (const n of ['pointing', 'pointing 03', 'pointing 04', 'pointing 05', 'pointing 06', 'pointing 07', 'pointing 08'])
        expect(ok(n, lang, 'N-1'), `${lang} ${n}`).toBe(true);
      for (const n of ['N-1', 'N-4', 'N-5']) expect(ok('victory', lang, n), `victory as ${lang} ${n}`).toBe(false);
      for (const n of ['N-2', 'N-4', 'N-5']) expect(ok('pointing', lang, n), `pointing as ${lang} ${n}`).toBe(false);
    }
    expect(ok('victory', 'en', 'L-v')).toBe(true);
    expect(ok('victory', 'en', 'L-w')).toBe(false);
    expect(ok('pointing', 'en', 'L-l')).toBe(false);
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
