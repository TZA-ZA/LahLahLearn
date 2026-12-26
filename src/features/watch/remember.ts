/* Which helpers a grown-up switched on, for each child and only on this device. */
import { store } from '../kit/app';

export type Helper = 'camera' | 'microphone';
type Book = Record<string, Helper[]>;
const KEY = 'll.helpers';

export const remembered = (kid: string): Helper[] => store.get<Book>(KEY, {})[kid] ?? [];
export function remember(kid: string, what: Helper, on: boolean): void {
  const book = store.get<Book>(KEY, {}),
    list = (book[kid] ?? []).filter(x => x !== what);
  book[kid] = on ? [...list, what] : list;
  store.set(KEY, book);
}
/** Those that can start again without a question of the browser, which a child could not answer. */
export async function comeBack(kid: string): Promise<Helper[]> {
  const out: Helper[] = [];
  for (const name of remembered(kid))
    try {
      if ((await navigator.permissions.query({ name: name as PermissionName })).state === 'granted') out.push(name);
    } catch {
      // this browser does not tell, so a grown-up switches it on again
    }
  return out;
}
