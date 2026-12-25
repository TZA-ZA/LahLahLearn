/* Pip's books are loaded the first time a child talks to him, and kept for offline use like every other part of the app. */
import { ANIMALS } from './animals';
import { Library, readBook } from './search';
import { lexicon } from './words';

const files = import.meta.glob<string>('./book/*.txt', { query: '?raw', import: 'default' });
/** words Pip knows from somewhere else; they are spelled right and must stay as they are */
export const knownWords = (): string[] => [...ANIMALS.flatMap(a => [...a.names[0], ...a.names[1]]), ...lexicon.flatMap(w => [w[0], w[1]])];
let ready: Promise<Library> | null = null;
export function openLibrary(): Promise<Library> {
  ready ??= Promise.all(Object.entries(files).map(async ([path, load]) => readBook(/([a-z]+)\.txt$/.exec(path)![1]!, await load())))
    .then(books => new Library(books.flat(), knownWords()))
    .catch((e: unknown) => {
      ready = null; // try again next time
      throw e;
    });
  return ready;
}
