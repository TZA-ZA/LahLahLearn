/* Pip's recorded voice. Every English sentence the app says by itself was recorded once (tools/voice), and the
   sentences of a lesson lie together in one small file, a pack. A text is only played from recordings when every
   sentence of it is there, so the voice never changes in the middle. */
import { voxGet } from '../../app/voice/config.js';
import { sentences, voiceId } from './sentences';

/** the girl's recordings, or the boy's when a grown-up chose him */
export const boyVoice = (): boolean => (voxGet() as unknown as { kokoro: { voice: string } }).kokoro.voice === 'am_puck';
const folder = (): string => (boyVoice() ? 'audio/voice/boy/' : 'audio/voice/');
let from = '';
/** which pack a sentence is in: the names of the packs, then six letters for each sentence with two for its pack */
interface List {
  packs: string[];
  of: Map<string, number>;
}
let list: List | null = null,
  asked: Promise<List | null> | null = null;

export function readList(text: string): List {
  const [names = '', ids = ''] = text.split('\n'),
    of = new Map<string, number>();
  for (let i = 0; i + 8 <= ids.length; i += 8) of.set(ids.slice(i, i + 6), parseInt(ids.slice(i + 6, i + 8), 36));
  return { packs: names.split(' ').filter(Boolean), of };
}
/** Loads the list of what was recorded. Called shortly after the app has opened. */
export function openVoice(): Promise<List | null> {
  if (folder() !== from) {
    // the other voice was chosen
    from = folder();
    list = asked = null;
    open.clear();
  }
  return (asked ??= fetch(from + 'list.txt')
    .then(r => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
    .then(x => (list = readList(x)))
    .catch(() => {
      asked = null;
      return null;
    }));
}

/** A pack: how many sentences, then for each its name and length, then the sounds. */
export function readPack(data: ArrayBuffer): Map<string, Uint8Array<ArrayBuffer>> {
  const view = new DataView(data),
    n = view.getUint16(0),
    out = new Map<string, Uint8Array<ArrayBuffer>>();
  let at = 2 + n * 9;
  for (let i = 0; i < n; i++) {
    const p = 2 + i * 9,
      id = String.fromCharCode(...new Uint8Array(data, p, 6)),
      size = (view.getUint8(p + 6) << 16) | view.getUint16(p + 7);
    out.set(id, new Uint8Array(data, at, size));
    at += size;
  }
  return out;
}
type Pack = Map<string, Uint8Array<ArrayBuffer>>;
const open = new Map<number, Promise<Pack | null>>();
function pack(i: number): Promise<Pack | null> {
  const have = open.get(i);
  if (have) {
    // the packs used last stay in memory
    open.delete(i);
    open.set(i, have);
    return have;
  }
  const p = fetch(`${from}${list!.packs[i]}.bin`)
    .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then(readPack)
    .catch(() => {
      open.delete(i);
      return null;
    });
  open.set(i, p);
  if (open.size > 16) open.delete(open.keys().next().value!);
  return p;
}
/** Gets the voice of a lesson or a story ready while its first picture is being looked at. */
export function warm(...names: string[]): void {
  void openVoice().then(l => {
    if (!l) return;
    for (const n of ['common', ...names]) l.packs.forEach((p, i) => (p === n || p.startsWith(n + '.')) && void pack(i));
  });
}

/** The names of the sentences when all of them were recorded, or null. Undefined: the list is not here yet. */
export function recordingOf(text: string): string[] | null | undefined {
  if (!list || folder() !== from) {
    void openVoice();
    return undefined;
  }
  const ids = sentences(text).map(voiceId);
  return ids.length && ids.every(x => list!.of.has(x)) ? ids : null;
}
/** One sound with the whole text, with a short breath between the sentences. */
export async function sound(ids: string[]): Promise<Blob | null> {
  if (!list) return null;
  const parts = await Promise.all(ids.map(async id => (await pack(list!.of.get(id)!))?.get(id)));
  if (parts.some(x => !x)) return null;
  const breath = (await pack(0))?.get('breath');
  return new Blob(
    parts.flatMap((x, i) => (i && breath ? [breath, x!] : [x!])),
    { type: 'audio/mpeg' },
  );
}
