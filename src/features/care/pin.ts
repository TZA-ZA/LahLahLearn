/* The PIN that keeps a child out of the grown-ups' pages. A PIN has only four numbers, so three things protect it: it is
   stored as a slow, salted hash, wrong tries make everybody wait longer and longer, and the wait survives a reload. */
import { store } from '../kit/app';

const ROUNDS = 310_000;
const hex = (b: ArrayBuffer | Uint8Array): string =>
  [...new Uint8Array(b as ArrayBuffer)].map(x => x.toString(16).padStart(2, '0')).join('');
const bytes = (s: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(s) as Uint8Array<ArrayBuffer>;

export const salt = (): string => hex(crypto.getRandomValues(new Uint8Array(16)));
const SIGNS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Eight signs that cannot be mixed up when they are written down. 32 signs, so every byte is used fairly. */
export const recovery = (): string => [...crypto.getRandomValues(new Uint8Array(8))].map(x => SIGNS[x % 32]).join('');

async function slow(secret: string, s: string, rounds: number): Promise<string> {
  const key = await crypto.subtle.importKey('raw', bytes(secret), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(s), iterations: rounds }, key, 256));
}
/** The first version of the app: one round of SHA-256, or a tiny checksum on pages without encryption. */
async function first(secret: string, s: string): Promise<string> {
  return hex(await crypto.subtle.digest('SHA-256', bytes(s + ':' + secret)));
}
export const lock = async (secret: string, s: string, rounds = ROUNDS): Promise<string> => `p2$${rounds}$${await slow(secret, s, rounds)}`;

/** Takes the same time for every wrong answer. */
function same(a: string, b: string): boolean {
  let d = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i % Math.max(1, b.length));
  return d === 0;
}
/** `old` says that the stored hash is from the first version and should be made again. */
export async function fits(secret: string, s: string, stored: string): Promise<{ ok: boolean; old: boolean }> {
  const m = /^p2\$(\d{4,7})\$([0-9a-f]{64})$/.exec(stored);
  if (m) return { ok: same(await slow(secret, s, Number(m[1])), m[2]!), old: Number(m[1]) < ROUNDS };
  return { ok: same(await first(secret, s), stored), old: true };
}

/* ---- wrong tries ---- */
const KEY = 'll.pinTries';
interface Tries {
  n: number;
  until: number;
}
const tries = (): Tries => {
  const x = store.get<Partial<Tries>>(KEY, {});
  return { n: Number(x.n) || 0, until: Number(x.until) || 0 };
};
/** Seconds to wait before the next try. A clock that was set back does not help: the wait is never longer than an hour. */
export const waiting = (now = Date.now()): number => Math.min(3600, Math.max(0, Math.ceil((tries().until - now) / 1000)));
/** After every five wrong tries: one minute, then five, then a quarter of an hour, then an hour. */
export function wrong(now = Date.now()): number {
  const n = tries().n + 1,
    mins = n % 5 ? 0 : [1, 5, 15, 60][Math.min(3, n / 5 - 1)]!;
  store.set(KEY, { n, until: mins ? now + mins * 60_000 : 0 });
  return mins * 60;
}
export const right = (): void => store.set(KEY, { n: 0, until: 0 });
