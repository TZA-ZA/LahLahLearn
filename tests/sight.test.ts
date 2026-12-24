import { describe, expect, it } from 'vitest';
import { jumped } from '../src/features/watch/sight';
import { dice } from './sim/child';

const W = 32,
  H = 24;
/** a room with furniture, seen by a camera that may have moved by dx, dy cells */
function room(dx = 0, dy = 0, light = 0, child = 0.5): number[] {
  const r = dice(3),
    things = Array.from({ length: 9 }, () => ({ x: r() * 40 - 4, y: r() * 30 - 3, w: 4 + r() * 9, h: 3 + r() * 9, g: 40 + r() * 170 }));
  return Array.from({ length: W * H }, (_, i) => {
    const x = (i % W) + dx,
      y = Math.floor(i / W) + dy;
    let g = 120 + y * 2;
    for (const b of things) if (x > b.x && x < b.x + b.w && y > b.y && y < b.y + b.h) g = b.g;
    if (Math.abs((i % W) / W - child) < 0.09 && i / W > 6) g = 30;
    return g + light;
  });
}
describe('was the camera moved', () => {
  const skip = { x: 0.5, y: 0.6, w: 0.3, h: 0.8 };
  it('notices a bump and a tilt', () => {
    expect(jumped(room(), room(5, 0), skip, W, H)).toBe(true);
    expect(jumped(room(), room(0, 6), skip, W, H)).toBe(true);
  });
  it('is not fooled by a child who runs or a lamp that goes on', () => {
    expect(jumped(room(0, 0, 0, 0.35), room(0, 0, 0, 0.6), skip, W, H)).toBe(false);
    expect(jumped(room(), room(0, 0, 45), skip, W, H)).toBe(false);
    expect(jumped(room(), room(), { x: 0.5, y: 0.5, w: 1, h: 1 }, W, H)).toBe(false);
  });
});
