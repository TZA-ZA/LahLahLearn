import { webcrypto } from 'node:crypto';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const box = new Map<string, unknown>();
vi.mock('../src/features/kit/app', () => ({
  store: { get: (k: string, f: unknown) => (box.has(k) ? box.get(k) : f), set: (k: string, v: unknown) => box.set(k, v) },
}));
let pin: typeof import('../src/features/care/pin');
beforeAll(async () => {
  if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, 'crypto', { value: webcrypto });
  pin = await import('../src/features/care/pin');
});
beforeEach(() => box.clear());

describe('the PIN for grown-ups', () => {
  it('is stored as a slow hash with its own salt, and only the right PIN fits', async () => {
    const a = pin.salt(),
      b = pin.salt();
    expect(a).not.toBe(b);
    const h = await pin.lock('4827', a);
    expect(h).toMatch(/^p2\$310000\$[0-9a-f]{64}$/);
    expect(h.length).toBeLessThanOrEqual(128); // the database takes no more
    expect(h).not.toContain('4827');
    expect(await pin.fits('4827', a, h)).toEqual({ ok: true, old: false });
    expect((await pin.fits('4828', a, h)).ok).toBe(false);
    expect((await pin.fits('4827', b, h)).ok).toBe(false);
  }, 20_000);
  it('still opens for a PIN from the first version, and asks for a stronger hash', async () => {
    const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('abc:1234'));
    const h = [...new Uint8Array(d)].map(x => x.toString(16).padStart(2, '0')).join('');
    expect(await pin.fits('1234', 'abc', h)).toEqual({ ok: true, old: true });
    expect((await pin.fits('1235', 'abc', h)).ok).toBe(false);
  });
  it('makes everybody wait longer after more wrong tries, also after a reload', () => {
    const t = 1_000_000_000_000;
    const waits: number[] = [];
    for (let i = 0; i < 25; i++) waits.push(pin.wrong(t));
    expect(waits.filter(Boolean)).toEqual([60, 300, 900, 3600, 3600]);
    expect(waits.slice(0, 5)).toEqual([0, 0, 0, 0, 60]);
    expect(pin.waiting(t)).toBe(3600);
    expect(pin.waiting(t - 9e9)).toBe(3600); // the clock was set back
    pin.right();
    expect(pin.waiting(t)).toBe(0);
  });
  it('gives recovery codes without signs that look alike', () => {
    const all = new Set(Array.from({ length: 300 }, pin.recovery));
    expect(all.size).toBe(300);
    for (const c of all) expect(c).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
  });
});
