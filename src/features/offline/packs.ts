/* What this device keeps, so the app works without internet. The files are stored by the browser, in the same place
   the service worker (src/sw/sw.ts) reads them from. */
import { addressOf, CACHE, type FileList, keyOf, LISTS, type Pack } from '../../sw/files';
import { store } from '../kit/app';

export const canKeep = (): boolean => 'serviceWorker' in navigator && 'caches' in globalThis && isSecureContext;
const at = (path: string): string => new URL(path, document.baseURI.split('#')[0]).href;

let list: Promise<FileList | null> | null = null;
/** The newest list of files; without internet the one that was kept. */
export function fileList(): Promise<FileList | null> {
  list ??= (async () => {
    try {
      const r = await fetch(at('files.json'), { cache: 'no-cache' });
      if (r.ok) return (await r.json()) as FileList;
    } catch {
      /* no internet */
    }
    const c = await caches.open(LISTS),
      k = (await c.keys()).at(-1),
      r = k && (await c.match(k));
    return r ? ((await r.json()) as FileList) : null;
  })().catch(() => null);
  void list.then(l => {
    if (!l) list = null;
  });
  return list;
}

export interface Kept {
  all: number;
  got: number;
  /** bytes still to fetch, and of the whole pack */
  left: number;
  size: number;
}
type Entry = [path: string, mark: string, size: number];

async function missing(pack: Pack): Promise<{ all: Entry[]; want: Entry[] }> {
  const l = await fileList();
  if (!l) return { all: [], want: [] };
  const have = new Set((await (await caches.open(CACHE)).keys()).map(r => r.url)),
    all = Object.entries(l.files)
      .filter(([, f]) => f[2] === pack)
      .map(([p, f]): Entry => [p, f[0], f[1]]);
  return { all, want: all.filter(([p, mark]) => !have.has(at(keyOf(p, mark)))) };
}
const sum = (list: Entry[]): number => list.reduce((n, e) => n + e[2], 0);

export async function look(pack: Pack): Promise<Kept> {
  const { all, want } = await missing(pack);
  return { all: all.length, got: all.length - want.length, left: sum(want), size: sum(all) };
}

/** Fetch what is missing. Stops at once when told to; what is already here stays. */
export async function save(pack: Pack, o: { onStep?: (part: number) => void; signal?: AbortSignal; lines?: number } = {}): Promise<void> {
  const { all, want } = await missing(pack);
  const size = sum(all) || 1,
    box = await caches.open(CACHE);
  let done = size - sum(want);
  o.onStep?.(done / size);
  const line = async (): Promise<void> => {
    for (let f = want.shift(); f && !o.signal?.aborted; f = want.shift()) {
      const [path, mark, bytes] = f;
      const r = await fetch(at(addressOf(path)), { cache: path.startsWith('app/') ? 'default' : 'no-cache', signal: o.signal });
      if (r.ok) await box.put(at(keyOf(path, mark)), r.redirected ? new Response(await r.blob(), { headers: r.headers }) : r);
      // a file that is not there any more belongs to an older version
      else if (r.status !== 404) throw new Error('fetch ' + r.status);
      done += bytes;
      o.onStep?.(done / size);
    }
  };
  await Promise.all(Array.from({ length: o.lines ?? 6 }, line));
}

export async function remove(pack: Pack): Promise<void> {
  const l = await fileList(),
    box = await caches.open(CACHE);
  if (!l) return;
  await Promise.all(
    Object.entries(l.files)
      .filter(([, f]) => f[2] === pack)
      .map(([p]) => box.delete(at(p), { ignoreSearch: true })),
  );
}

/* ---- what a parent asked to keep, topped up quietly after an update */
const CHOSEN = 'll.packs';
export const chosen = (): Pack[] => store.get<Pack[]>(CHOSEN, []);
export function choose(pack: Pack, on: boolean): void {
  store.set(CHOSEN, on ? [...new Set([...chosen(), pack])] : chosen().filter(p => p !== pack));
}

interface Net {
  saveData?: boolean;
  effectiveType?: string;
  type?: string;
}
/** False on a slow line, on mobile data (where the browser tells), or when somebody asked their phone to save data. */
export const goodLine = (): boolean => {
  const c = (navigator as Navigator & { connection?: Net }).connection;
  return navigator.onLine && !c?.saveData && c?.type !== 'cellular' && !/2g|3g/.test(c?.effectiveType ?? '');
};

/** Lessons are always kept, without anybody having to think of it. */
export async function topUp(): Promise<void> {
  if (!canKeep() || !goodLine()) return;
  for (const p of ['core', 'learn', ...chosen()] as Pack[]) {
    const k = await look(p);
    if (k.left) await save(p, { lines: 2 }).catch(() => undefined);
  }
  dispatchEvent(new Event('packs:change'));
}

export async function space(): Promise<number | null> {
  const e = await navigator.storage?.estimate?.().catch(() => null);
  return e?.usage ?? null;
}
/** Ask the browser not to clear our files when the device runs low. */
export const holdOn = (): void => void navigator.storage?.persist?.().catch(() => undefined);
