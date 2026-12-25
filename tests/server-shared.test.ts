/* What every server function relies on: who may call, how much may be sent, and what may go into an email. */
import { beforeAll, describe, expect, it, vi } from 'vitest';

interface Http {
  allowedOrigin(req: Request): string;
  plainName(s: unknown, most?: number): string;
  sameSecret(a: string, b: string): boolean;
  readJson(req: Request): Promise<unknown>;
}
let http: Http;
// written for Deno and checked by Deno; the name in a variable keeps this project's own type check out of it
const FILE = '../supabase/functions/_shared/http.ts';
const env: Record<string, string> = { SUPABASE_URL: 'https://x.supabase.co' };
beforeAll(async () => {
  vi.stubGlobal('Deno', { env: { get: (k: string) => env[k] } });
  http = (await import(/* @vite-ignore */ FILE)) as Http;
});
const from = (origin: string) => http.allowedOrigin(new Request('https://x.supabase.co/functions/v1/a', { headers: { Origin: origin } }));

describe('server functions', () => {
  it('answer only our own websites', () => {
    for (const o of ['https://lahlahlearn.com', 'https://lahlahlearn.netlify.app', 'https://preview-12--lahlahlearn.netlify.app'])
      expect(from(o)).toBe(o);
    for (const o of [
      'https://evil.example',
      'https://lahlahlearn.com.evil.example',
      'https://evil--lahlahlearn.netlify.app.evil.io',
      'null',
      'http://localhost:5173',
    ])
      expect(from(o)).toBe('https://lahlahlearn.com');
    env.SUPABASE_URL = 'http://127.0.0.1:54321';
    expect(from('http://localhost:5173')).toBe('http://localhost:5173');
    env.SUPABASE_URL = 'https://x.supabase.co';
  });
  it('put nothing into an email that could be a link or a second address', () => {
    expect(http.plainName('Aisyah binti Abdul-Rahman')).toBe('Aisyah binti Abdul-Rahman');
    expect(http.plainName('Dr. Lim O’Neil')).toBe('Dr. Lim O’Neil');
    expect(http.plainName('李小明')).toBe('李小明');
    for (const x of [
      'You won! http://evil.example/pay',
      'www.evil.com',
      'a\r\nBcc: all@evil.com',
      '<a href=//evil.com>x</a>',
      'evil.xyz/login',
      'EVIL.example',
    ])
      expect(http.plainName(x), x).not.toMatch(/https?|www|[@<>/\r\n]|\w\.\w/i);
    expect(http.plainName('x'.repeat(500))).toHaveLength(40);
  });
  it('compare secrets as a whole', () => {
    expect(http.sameSecret('abc', 'abc')).toBe(true);
    for (const x of ['', 'ab', 'abd', 'abcabc', 'ABC']) expect(http.sameSecret(x, 'abc'), x).toBe(false);
  });
  it('stop reading when somebody sends too much', async () => {
    const ask = (body: string) => http.readJson(new Request('https://x', { method: 'POST', body }));
    await expect(ask('{"a":1}')).resolves.toEqual({ a: 1 });
    await expect(ask(JSON.stringify({ a: 'x'.repeat(40000) }))).rejects.toMatchObject({ status: 413 });
    for (const x of ['', '[]', '7', 'null', '{']) await expect(ask(x)).rejects.toMatchObject({ status: 400 });
  });
});
