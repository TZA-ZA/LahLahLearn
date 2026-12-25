/* Emoji as soft pictures from the app's own files: on signs and maps (canvas) and in every text on the screen. */
import { pictureOf, swapPictures } from '../../shared/pictures';

/** This page lives in /journey, the pictures one level up. */
const BASE = '../';
const loaded = new Map<string, HTMLImageElement>(),
  coming = new Map<string, Promise<HTMLImageElement | null>>();

function load(e: string): Promise<HTMLImageElement | null> {
  let p = coming.get(e);
  if (p) return p;
  const src = pictureOf(e, BASE);
  p = !src
    ? Promise.resolve(null)
    : new Promise(ok => {
        const i = new Image();
        i.onload = () => {
          loaded.set(e, i);
          ok(i);
        };
        i.onerror = () => ok(null);
        i.src = src;
      });
  coming.set(e, p);
  return p;
}
/** Fetch these before the signs are painted. */
export const loadPics = (list: string[]): Promise<unknown> => Promise.all(list.map(load));

interface Texture {
  needsUpdate: boolean;
}
type Ctx = CanvasRenderingContext2D;
/** `size` is the height of the picture, (x, y) its middle. A picture that is still on its way is painted when it arrives,
    unless `now` says that this canvas is painted again and again anyway. */
export function emo(c: Ctx, e: string, x: number, y: number, size: number, now = false): void {
  const put = (i: HTMLImageElement): void => c.drawImage(i, x - size / 2, y - size / 2, size, size),
    i = loaded.get(e);
  if (i) return put(i);
  const m = c.getTransform(),
    alpha = c.globalAlpha;
  void load(e).then(p => {
    if (!p || now) return;
    c.save();
    c.setTransform(m);
    c.globalAlpha = alpha;
    put(p);
    c.restore();
    const t = (c.canvas as HTMLCanvasElement & { tex?: Texture }).tex;
    if (t) t.needsUpdate = true;
  });
}

/** Swap emoji for pictures in everything that appears on the screen. */
export function watchPics(): void {
  let wait = false;
  const run = (): void => {
    wait = false;
    swapPictures(document.body, BASE);
  };
  new MutationObserver(() => {
    if (wait) return;
    wait = true;
    // before the next picture is shown, so no emoji flashes up first
    requestAnimationFrame(run);
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
  run();
}
