/* What a device fetches by itself must stay small enough for a family's phone plan. */
import { globSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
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
    expect(packOf('signs/ta/W-hello.mp4')).toBe('signs-ta');
    expect(packOf('vision/models/pose.task')).toBe('camera');
  });
  it('never keeps the team page or the pictures for visitors', () => {
    for (const p of ['admin.html', '_headers', 'assets/start/en/home.webp', 'assets/img/share.png', 'sw.js'])
      expect(packOf(p), p).toBeNull();
  });
});
