/* Safety watch on real people. The body points come from recorded falls and everyday scenes (see real/README.md), read with
   the same model as in the app. The people are grown-ups who act; there are no recordings of children in here. */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { Follow } from '../src/features/watch/bodies';
import { BodyWatch, type Danger, type Dot } from '../src/features/watch/body';
import { Overload } from '../src/features/calm/body';

interface Clip {
  clip: string;
  what: string;
  fall: boolean;
  aspect: number;
  frames: number;
  at: number;
}
const file = gunzipSync(readFileSync('tests/real/bodies.bin.gz')),
  top = file.readUInt32LE(0),
  clips = JSON.parse(file.toString('utf8', 4, 4 + top)) as Clip[],
  data = file.subarray(4 + top);

function* frames(c: Clip): Generator<{ t: number; people: { dots: Dot[]; world: Dot[] }[] }> {
  let at = c.at;
  for (let i = 0; i < c.frames; i++) {
    const t = data.readUInt16LE(at) * 10,
      n = data.readUInt8(at + 2);
    at += 3;
    const people = Array.from({ length: n }, () => {
      const dots: Dot[] = [],
        world: Dot[] = [];
      for (let k = 0; k < 33; k++, at += 8) {
        const visibility = data.readUInt8(at + 4) / 100;
        dots.push({ x: data.readInt16LE(at) / 10_000, y: data.readInt16LE(at + 2) / 10_000, visibility });
        world.push({ x: data.readInt8(at + 5) / 100, y: data.readInt8(at + 6) / 100, z: data.readInt8(at + 7) / 100, visibility });
      }
      return { dots, world };
    });
    yield { t: t + 1000, people };
  }
}
function run(c: Clip): { said: Danger[]; hits: number } {
  const body = new BodyWatch(),
    follow = new Follow(),
    signs = new Overload(),
    said: Danger[] = [];
  let hits = 0;
  for (const { t, people } of frames(c)) {
    const { i, other } = follow.next(
        people.map(p => p.dots),
        t,
      ),
      p = people[i];
    const x = body.step({ t, dots: p?.dots ?? null, world: p?.world ?? null, aspect: c.aspect, other });
    if (x.danger) said.push(x.danger);
    hits = Math.max(hits, signs.step(t, p?.dots ?? null, c.aspect).hits);
  }
  return { said, hits };
}

describe('recorded people', () => {
  it('notices the falls', () => {
    const all = clips.filter(c => c.fall),
      missed = all.filter(c => !run(c).said.includes('fall'));
    expect(all.length).toBeGreaterThan(8);
    expect(missed.map(c => c.what)).toEqual([]);
  });
  it('stays quiet when they sit down, lie down, bend, read and eat', () => {
    const all = clips.filter(c => !c.fall),
      asked = all.filter(c => run(c).said.length);
    expect(all.length).toBeGreaterThan(8);
    expect(asked.map(c => c.what)).toEqual([]);
  });
  it('sees nobody hitting the own head', () => {
    expect(clips.filter(c => run(c).hits > 3).map(c => c.what)).toEqual([]);
  });
});
