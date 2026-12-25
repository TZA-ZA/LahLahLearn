import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { flood } from '../src/features/draw/paper';
import { COLOURS, IDEAS, MORE, SHEETS, STAMPS } from '../src/features/draw/sheets';
import { nameOf } from '../src/features/lesson/units/words';
import { DECKS } from '../src/features/look/decks';
import { pictureOf } from '../src/shared/pictures';

const WHITE = 0xffffffff,
  RED = 0xff3f48e8;
const three = (x: readonly string[]): boolean => x.length === 3 && x.every(y => y.trim().length > 0);

describe('filling with colour', () => {
  it('stays inside a closed line and reaches under its soft edge', () => {
    const w = 40,
      h = 30,
      px = new Uint32Array(w * h).fill(WHITE),
      line = new Uint8Array(w * h);
    for (let x = 10; x <= 30; x++) for (const y of [8, 9, 20, 21]) line[y * w + x] = 255;
    for (let y = 8; y <= 21; y++) for (const x of [10, 11, 29, 30]) line[y * w + x] = 255;
    const n = flood(px, w, h, 20, 15, RED, line);
    expect(n).toBe(17 * 10);
    expect(px[15 * w + 20]).toBe(RED);
    expect(px[15 * w + 11]).toBe(RED); // under the line
    expect(px[15 * w + 5]).toBe(WHITE); // outside
    expect(px[0]).toBe(WHITE);
  });
  it('fills a whole empty paper, and does nothing on the same colour or on a line', () => {
    const px = new Uint32Array(100).fill(WHITE);
    expect(flood(px, 10, 10, 0, 0, RED)).toBe(100);
    expect(px.every(x => x === RED)).toBe(true);
    expect(flood(px, 10, 10, 4, 4, RED)).toBe(0);
    expect(flood(new Uint32Array(100).fill(WHITE), 10, 10, 3, 3, RED, new Uint8Array(100).fill(255))).toBe(0);
  });
});

describe('papers and stickers', () => {
  it('have their pictures and names', () => {
    for (const [id, name] of SHEETS) expect(existsSync(`public/assets/colour/${id}.webp`) && three(name), id).toBe(true);
    for (const id of [...IDEAS, ...STAMPS]) expect(existsSync(`public/assets/things/${id}.webp`) && three(nameOf(id)), id).toBe(true);
    const all = [...COLOURS, ...MORE];
    expect(new Set(all.map(x => x[0])).size).toBe(all.length);
    for (const [c, name] of all) expect(/^#[0-9a-f]{6}$/.test(c) && three(name)).toBe(true);
  });
});

describe('look and learn', () => {
  const there = (x: string): boolean => (/^\w+\//.test(x) ? existsSync(`public/assets/${x}.webp`) : !!pictureOf(x));
  it('has a picture, a name and a sentence in three languages on every card', () => {
    for (const [id, d] of Object.entries(DECKS)) {
      expect(existsSync(`public/assets/rooms/${id === 'fee' ? 'feelings' : id}.webp`)).toBe(true);
      for (const c of d.cards) {
        expect(three(c.name) && three(c.line), id + ' ' + c.id).toBe(true);
        for (const p of typeof c.pic === 'string' ? [c.pic] : (c.pic ?? [])) expect(there(p), id + ' ' + c.id + ' ' + p).toBe(true);
        for (const [p, name] of c.ex ?? []) expect(there(p) && three(name), id + ' ' + c.id + ' ' + p).toBe(true);
        expect(!!(c.pic || c.svg || c.ex || c.count), id + ' ' + c.id).toBe(true);
      }
    }
  });
  it('knows all the letters, and the words begin with them', () => {
    expect(DECKS.abc.cards.map(c => c.id).join('')).toBe('ABCDEFGHIJKLMNOPQRSTUVWXYZ');
    for (const c of DECKS.abc.cards) {
      const en = /^(?:. is for )?(.+)\.$/.exec(c.line[0])![1]!,
        ms = /untuk (.+)\.$/.exec(c.line[1])![1]!;
      if (c.id !== 'X') expect(en[0]!.toUpperCase()).toBe(c.id);
      expect(ms[0]!.toUpperCase()).toBe(c.id);
    }
    expect(DECKS.num.cards.length).toBe(20);
  });
});
