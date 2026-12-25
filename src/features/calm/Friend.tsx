/* The friend who breathes with the child. All pictures of one breath are on one sheet; this shows the one that fits. */
import { useEffect, useRef } from 'react';
import { buddy } from '../../app/core/buddy.js';

const SIZE = 380,
  COLS = 6,
  STEPS = 18;
const sheets = new Map<string, HTMLImageElement>();
/** Fetched as soon as the app is quiet, so that the corner is there at once when it is needed. */
export function sheet(name = buddy() as string): HTMLImageElement {
  let i = sheets.get(name);
  if (!i) {
    i = new Image();
    i.src = `assets/calm/${name}.webp`;
    sheets.set(name, i);
  }
  return i;
}

export interface Pose {
  /** breath or squeeze, 0 to 1 */
  b: number;
  /** eyes, 0 open to 1 closed */
  lid: number;
  hug: boolean;
}

/** `pose` is asked for every picture, so nothing has to be drawn again by React. */
export function Friend({ pose }: { pose: () => Pose }) {
  const ref = useRef<HTMLCanvasElement>(null),
    poseRef = useRef(pose);
  useEffect(() => {
    poseRef.current = pose;
  });
  useEffect(() => {
    const g = ref.current!.getContext('2d')!,
      img = sheet();
    let raf = 0;
    const put = (n: number, a: number): void => {
      if (a <= 0.004) return;
      g.globalAlpha = a;
      g.drawImage(img, (n % COLS) * SIZE, Math.floor(n / COLS) * SIZE, SIZE, SIZE, 0, 0, SIZE, SIZE);
    };
    // between two pictures it fades, so a slow breath has no steps
    const strip = (from: number, count: number, v: number, a: number): void => {
      const f = Math.min(count - 1, Math.max(0, v * (count - 1))),
        i = Math.floor(f);
      put(from + i, a);
      put(from + Math.min(count - 1, i + 1), a * (f - i));
    };
    const draw = (): void => {
      raf = requestAnimationFrame(draw);
      if (!img.complete || !img.naturalWidth) return;
      const p = poseRef.current();
      g.clearRect(0, 0, SIZE, SIZE);
      if (p.hug) return strip(2 * STEPS, 6, p.b, 1);
      if (p.lid < 1) strip(0, STEPS, p.b, 1);
      if (p.lid > 0) strip(STEPS, STEPS, p.b, p.lid);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} width={SIZE} height={SIZE} className="ca-friend" aria-hidden="true" />;
}
