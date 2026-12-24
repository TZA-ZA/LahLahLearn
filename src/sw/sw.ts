/* LahLahLearn without internet. The browser runs this file beside the app: it answers with the copy kept on this
   device when there is no connection, and opens the app when a parent taps an alert.
   It only ever keeps our own public files. Accounts, messages and camera pictures never pass through here. */
/// <reference lib="webworker" />
import { addressOf, CACHE, type FileList, keyOf, LISTS } from './files';

declare const self: ServiceWorkerGlobalScope;
declare const __BUILD__: string;

const base = new URL('./', self.location.href);
const LIST = new URL('files.json?v=' + __BUILD__, base).href;
const at = (path: string): string => new URL(path, base).href;
/** settings that can change without a new build */
const FRESH = /^assets\/(config\.js|partners\.json)$/;

let ready: Promise<FileList> | null = null;
const list = (): Promise<FileList> =>
  (ready ??= (async () => {
    const kept = await (await caches.open(LISTS)).match(LIST);
    return ((await (kept ?? (await fetch(LIST))).json()) as FileList) ?? { v: '', files: {} };
  })().catch(() => {
    ready = null;
    return { v: '', files: {} };
  }));

async function keep(path: string, mark: string): Promise<void> {
  const r = await fetch(at(addressOf(path)), { cache: path.startsWith('app/') ? 'default' : 'no-cache' });
  if (!r.ok) throw new Error(`${r.status} ${path}`);
  await (await caches.open(CACHE)).put(at(keyOf(path, mark)), await plain(r));
}
/** A page that was sent on from another address cannot be shown from a store: copy what is in it. */
const plain = async (r: Response): Promise<Response> => (r.redirected ? new Response(await r.blob(), { headers: r.headers }) : r);

self.addEventListener('install', e =>
  e.waitUntil(
    (async () => {
      const lists = await caches.open(LISTS),
        first = !(await lists.keys()).length,
        got = await fetch(LIST, { cache: 'no-cache' });
      if (!got.ok) throw new Error('no list of files');
      const { files } = (await got.clone().json()) as FileList;
      const have = new Set((await (await caches.open(CACHE)).keys()).map(r => r.url));
      const want = Object.entries(files).filter(([p, [mark, , pack]]) => pack === 'core' && !have.has(at(keyOf(p, mark))));
      const line = async () => {
        for (let f = want.shift(); f; f = want.shift()) await keep(f[0], f[1][0]);
      };
      await Promise.all([line(), line(), line(), line(), line(), line()]);
      await lists.put(LIST, got);
      // the first time there is nothing old to protect; later a new version waits until the app is closed
      if (first) await self.skipWaiting();
    })(),
  ),
);

self.addEventListener('activate', e =>
  e.waitUntil(
    (async () => {
      const lists = await caches.open(LISTS);
      for (const r of await lists.keys()) if (r.url !== LIST) await lists.delete(r);
      const { files } = await list();
      if (Object.keys(files).length) {
        const now = new Set(Object.entries(files).map(([p, [mark]]) => at(keyOf(p, mark)))),
          store = await caches.open(CACHE);
        for (const r of await store.keys()) if (!now.has(r.url)) await store.delete(r);
      }
      await self.clients.claim();
    })(),
  ),
);

self.addEventListener('message', e => {
  if (e.data === 'update') void self.skipWaiting();
});

/** Sound and film are asked for in pieces. */
async function piece(asked: Request, whole: Response): Promise<Response> {
  const m = /bytes=(\d*)-(\d*)/.exec(asked.headers.get('range') ?? '');
  if (!m || whole.status !== 200) return whole;
  const all = await whole.arrayBuffer(),
    from = m[1] ? +m[1] : Math.max(0, all.byteLength - +(m[2] || 0)),
    to = m[1] && m[2] ? Math.min(+m[2], all.byteLength - 1) : all.byteLength - 1;
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${all.byteLength}` } });
  return new Response(all.slice(from, to + 1), {
    status: 206,
    headers: {
      'Content-Type': whole.headers.get('Content-Type') ?? 'application/octet-stream',
      'Content-Range': `bytes ${from}-${to}/${all.byteLength}`,
      'Content-Length': String(to - from + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}

async function file(e: FetchEvent, path: string): Promise<Response> {
  const known = (await list()).files[path];
  if (!known) return fetch(e.request);
  const store = await caches.open(CACHE),
    key = at(keyOf(path, known[0])),
    kept = await store.match(key);
  if (kept) return piece(e.request, kept);
  const r = await fetch(at(path), { cache: path.startsWith('app/') ? 'default' : 'no-cache' }).catch(() => null);
  if (!r) {
    // it has changed since it was kept, but an older picture or sound is better than none
    const older = await store.match(at(path), { ignoreSearch: true });
    return older ? piece(e.request, older) : Response.error();
  }
  if (!r.ok) return r;
  // everything a child has used once works again without internet
  const copy = await plain(r.clone());
  e.waitUntil(store.put(key, copy).catch(() => undefined));
  return piece(e.request, r);
}

const after = <T>(ms: number, v: T): Promise<T> => new Promise(r => setTimeout(r, ms, v));

async function fresh(e: FetchEvent, path: string): Promise<Response> {
  const known = (await list()).files[path],
    kept = known && (await (await caches.open(CACHE)).match(at(keyOf(path, known[0])))),
    net = fetch(e.request).catch(() => null),
    r = await (kept ? Promise.race([net, after(3000, null)]) : net);
  return r?.ok ? r : (kept ?? (await net) ?? Response.error());
}

const NOT_HERE = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>No internet - LahLahLearn</title><style>body{margin:0;min-height:100vh;display:grid;place-content:center;justify-items:start;gap:14px;padding:32px;background:#eef6f0;color:#17322a;font:500 1.1rem/1.5 ui-rounded,system-ui,sans-serif}h1{margin:0;font-size:1.8rem}p{margin:0;max-width:34ch}a{padding:12px 22px;border-radius:99px;background:#1c6b50;color:#fff;font-weight:700;text-decoration:none}</style><h1>No internet right now</h1><p>This page needs a connection. Lessons still work without one.</p><a href="./">Open LahLahLearn</a></html>`;

async function page(e: FetchEvent, path: string): Promise<Response> {
  const name = path === '' || path.endsWith('/') ? path + 'index.html' : /\.\w+$/.test(path) ? path : path + '/index.html',
    known = (await list()).files[name],
    kept = known && (await (await caches.open(CACHE)).match(at(keyOf(name, known[0])))),
    net = fetch(e.request).catch(() => null),
    // a weak connection gets a few seconds, then the copy on this device opens
    r = await (kept ? Promise.race([net, after(3500, null)]) : net);
  if (r && (r.ok || r.type === 'opaqueredirect' || !kept)) return r;
  if (kept) return kept;
  return (
    (await net) ?? new Response(NOT_HERE.replace('./', base.href), { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } })
  );
}

self.addEventListener('fetch', e => {
  const r = e.request,
    u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const path = decodeURI(u.pathname.slice(base.pathname.length));
  if (/^(admin\.html|files\.json|sw\.js)/.test(path)) return;
  if (r.mode === 'navigate') e.respondWith(page(e, path));
  else if (FRESH.test(path)) e.respondWith(fresh(e, path));
  else e.respondWith(file(e, path));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const hash = (e.notification.data as { url?: string } | null)?.url ?? '#care',
    url = new URL(hash, base).href;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async open => {
      for (const c of open) {
        await c.navigate(url).catch(() => null);
        return c.focus();
      }
      return self.clients.openWindow(url);
    }),
  );
});
