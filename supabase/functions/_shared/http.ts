// Small HTTP helpers shared by every function.
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

// Browsers may only call the functions from our own sites (plus local development).
// Add more with the ALLOWED_ORIGINS secret (comma separated). Calls without an Origin (servers, Stripe, cron) are unaffected.
const SITE_ORIGINS = [
  'https://lahlahlearn.com',
  'https://www.lahlahlearn.com',
  'https://lahlahlearn.netlify.app',
  'https://tza-za.github.io',
];
export function allowedOrigin(req: Request): string {
  const o = req.headers.get('Origin') ?? '';
  const extra = (lookup('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map(x => x.trim())
    .filter(Boolean);
  if (SITE_ORIGINS.includes(o) || extra.includes(o)) return o;
  if (/^https:\/\/[a-z0-9-]+--lahlahlearn\.netlify\.app$/.test(o)) return o; // Netlify deploy previews
  // a page on a developer's own computer may only talk to a developer's own server
  if (
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o) &&
    /^http:\/\/(localhost|127\.0\.0\.1|kong)[:/]/.test((Deno.env.get('SUPABASE_URL') ?? '') + '/')
  )
    return o;
  return SITE_ORIGINS[0];
}
function withCors(req: Request, res: Response): Response {
  res.headers.set('Access-Control-Allow-Origin', allowedOrigin(req));
  res.headers.append('Vary', 'Origin');
  return res;
}

export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': 'https://lahlahlearn.com',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

/** Wraps a handler with CORS, OPTIONS handling and friendly error responses. */
export function serveJson(handler: (req: Request) => Promise<Response>): (req: Request) => Promise<Response> {
  return async (req: Request) => {
    if (req.method === 'OPTIONS') return withCors(req, new Response('ok', { headers: corsHeaders }));
    await loadSettings();
    try {
      return withCors(req, await handler(req));
    } catch (e) {
      if (e instanceof HttpError) return withCors(req, json({ error: e.message }, e.status));
      console.error(e);
      return withCors(req, json({ error: 'Something went wrong. Please try again.' }, 500));
    }
  };
}

/** The most a request may bring along. The longest honest one is a talk with Pip. */
const MOST = 32_000;
export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  if (Number(req.headers.get('content-length') ?? 0) > MOST) throw new HttpError(413, 'That is too long.');
  const parts: Uint8Array[] = [];
  let size = 0;
  if (req.body) {
    for await (const p of req.body) {
      size += p.byteLength;
      if (size > MOST) throw new HttpError(413, 'That is too long.');
      parts.push(p);
    }
  }
  try {
    const v = JSON.parse(new TextDecoder().decode(await new Blob(parts as BlobPart[]).arrayBuffer()));
    if (v && typeof v === 'object' && !Array.isArray(v)) return v as T;
  } catch {
    /* said below */
  }
  throw new HttpError(400, 'Expected a JSON body.');
}

/** Compares two secrets without telling, by the time it takes, how much of them was right. */
export function sameSecret(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a),
    y = new TextEncoder().encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < y.length; i++) d |= (x[i % Math.max(1, x.length)] ?? 0) ^ y[i];
  return d === 0;
}

/** A name that goes into an email to somebody else: letters only, no links, no new lines, never long. */
export const plainName = (s: unknown, most = 40): string =>
  String(s ?? '')
    .replace(/https?:|www\.|\S+\.(com|net|org|my|io|co|xyz|top|ru|link|site|info)\b\S*/gi, ' ')
    .replace(/[^\p{L}\p{M}\p{N} .'’-]/gu, ' ')
    .replace(/\.(?=\p{L})/gu, '. ') // "evil.example" must not turn into a link
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, most)
    .trim();

// Settings can come from function secrets (Deno env) or, as a fallback, from Supabase Vault:
// any vault secret named "app.<NAME>" is used as <NAME> when the env var is not set.
// They are read once per cold start through public.get_app_settings() (service role only).
const SETTINGS: Record<string, string> = {};
let loading: Promise<void> | null = null;
export function loadSettings(): Promise<void> {
  if (loading) return loading;
  loading = (async () => {
    const url = Deno.env.get('SUPABASE_URL'),
      key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!url || !key || Deno.env.get('LLL_NO_VAULT')) return;
    try {
      const r = await fetch(`${url}/rest/v1/rpc/get_app_settings`, {
        method: 'POST',
        body: '{}',
        signal: AbortSignal.timeout(4000),
        headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      });
      if (r.ok) Object.assign(SETTINGS, await r.json());
    } catch (e) {
      console.warn('settings not loaded', e);
    }
  })();
  return loading;
}
const lookup = (name: string): string | undefined => {
  const v = Deno.env.get(name);
  return v === undefined || v === '' ? SETTINGS[name] || undefined : v;
};

export function env(name: string, fallback?: string): string {
  const v = lookup(name);
  if (v === undefined || v === '') {
    if (fallback !== undefined) return fallback;
    throw new HttpError(500, `Server is missing the ${name} setting.`);
  }
  return v;
}

/** the time zone of most families; the day of a report and "today" are counted in it */
export const TZ = (): string => env('APP_TIMEZONE', 'Asia/Kuala_Lumpur');

export const optionalEnv = (name: string): string | undefined => lookup(name);

export const isEmail = (s: unknown): s is string => typeof s === 'string' && s.length <= 254 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s);

export const esc = (s: unknown): string =>
  String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
