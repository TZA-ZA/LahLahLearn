/* What a device fetches by itself must stay small enough for a family's phone plan. */
import { globSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { things } from '../src/features/offline/OfflineTab';
import { packOf } from '../src/sw/files';

describe('files kept on a device', () => {
  const root = join(__dirname, '../public'),
    size: Record<string, number> = {};
  for (const p of globSync('**/*', { cwd: root })) {
    const s = statSync(join(root, p)),
      k = s.isFile() ? packOf(p.replaceAll('\\', '/')) : null;
    if (k) size[k] = (size[k] ?? 0) + s.size;
  }
  it('fetches less than 20 MB without being asked', () => {
    expect((size.core ?? 0) + (size.learn ?? 0)).toBeLessThan(20e6);
  });
  it('leaves films, voices, signs and the camera to the parent', () => {
    expect(packOf('films/books/kite-1.mp4')).toBe('films');
    expect(packOf('films/books/kite-1.webp')).toBe('learn');
    expect(packOf('audio/voice/a.bin')).toBe('voice');
    expect(packOf('audio/voice/boy/a.bin')).toBe('voice-boy');
    expect(packOf('signs/ta/W-hello.mp4')).toBe('signs-ta');
    expect(packOf('vision/models/pose.task')).toBe('camera');
    for (const f of ['worker.js', 'yamnet.tflite', 'audio_bundle.js', 'audio_wasm_internal.wasm'])
      expect(packOf('hearing/' + f), f).toBe('camera');
    // only very old devices need these
    expect(packOf('hearing/audio_wasm_nosimd_internal.wasm')).toBeNull();
  });
  it('never keeps the team page or the pages for visitors', () => {
    for (const p of ['admin.html', '_headers', 'about/index.html', 'pages.css', 'assets/img/share.png', 'sw.js'])
      expect(packOf(p), p).toBeNull();
  });
  it('packs the voice that the family chose', () => {
    const packs = () => things().map(x => x.id),
      pick = (voice: string) => localStorage.setItem('ll.voice', JSON.stringify({ kokoro: { voice } }));
    pick('af_heart');
    expect(packs()).toContain('voice');
    expect(packs()).not.toContain('voice-boy');
    pick('am_puck');
    expect(packs()).toContain('voice-boy');
    expect(packs()).not.toContain('voice');
  });
  it('has every sentence in both voices', () => {
    const list = (v: string) =>
      readFileSync(join(root, 'audio/voice', v, 'list.txt'), 'utf8')
        .split('\n')[1]!
        .match(/.{8}/g)!
        .map(x => x.slice(0, 6))
        .sort();
    expect(list('boy')).toEqual(list(''));
  });
});
