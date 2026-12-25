/* Reading aloud: sentences are cut in the right places, and what the app says by itself has a recording. */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readList } from '../src/features/kit/recorded';
import { sentences, voiceId } from '../src/features/kit/sentences';
import { spokenLines } from '../tools/voice/lines';

describe('sentences', () => {
  it('are cut where a reader takes a breath', () => {
    expect(sentences('How many ducks are there? Tap each one.')).toEqual(['How many ducks are there?', 'Tap each one.']);
    expect(sentences('It costs RM2.50 today. Dr. Lim said "Hello!" Then he left')).toEqual([
      'It costs RM2.50 today.',
      'Dr. Lim said "Hello!"',
      'Then he left',
    ]);
    expect(sentences('有几只鸭子？一只一只点。')).toEqual(['有几只鸭子？', '一只一只点。']);
    expect(sentences(' … !')).toEqual([]);
  });
  it('sound the same with or without capitals and a full stop', () => {
    expect(voiceId('Well done.')).toBe(voiceId('well  done'));
    expect(voiceId('It’s time')).toBe(voiceId("It's time"));
    expect(voiceId('Yes!')).not.toBe(voiceId('Yes?'));
  });
});

describe('recordings', () => {
  it('there is a list of everything the app says, and no two sentences share a name', async () => {
    const list = await spokenLines();
    expect(list.length).toBeGreaterThan(2500);
    const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9?!]/g, '');
    const names = new Map<string, string>();
    for (const x of list) expect(names.set(x.id, names.get(x.id) ?? clean(x.text)).get(x.id)).toBe(clean(x.text));
    if (process.env.VOICE_LINES) writeFileSync(process.env.VOICE_LINES, JSON.stringify(list, null, 1));

    const have = readList(readFileSync('public/audio/voice/list.txt', 'utf8'));
    for (const p of have.packs) expect(existsSync(`public/audio/voice/${p}.bin`), p).toBe(true);
    const missing = list.filter(x => !have.of.has(x.id)).map(x => x.in + ': ' + x.text);
    // questions made with random numbers bring a few new sentences every time; the device's voice reads those
    if (!process.env.VOICE_LINES) expect(missing.length, missing.slice(0, 40).join('\n')).toBeLessThan(list.length * 0.02);
  }, 60000);
});
