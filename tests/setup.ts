/* What the browser has and jsdom does not. */
import { afterAll } from 'vitest';

if (typeof window !== 'undefined' && !window.matchMedia) {
  window.matchMedia = (media: string) =>
    ({
      matches: false,
      media,
      onchange: null,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

/* A test file takes its page away when it is finished. A timer that still runs then would look for the page and fail,
   and only on a slow machine: so what still waits at the end is called off. */
const waiting = new Set<ReturnType<typeof setTimeout>>(),
  start = globalThis.setTimeout;
globalThis.setTimeout = Object.defineProperties(
  ((...a: Parameters<typeof setTimeout>) => {
    const id = start(...a);
    waiting.add(id);
    return id;
  }) as typeof setTimeout,
  Object.getOwnPropertyDescriptors(start),
);
afterAll(() => waiting.forEach(id => clearTimeout(id)));
