/* The friend who breathes with the child. One whole breath was filmed picture by picture: the tummy starts, the ribs follow, then the
   shoulders and the head, and the air goes out through a small round mouth. All pictures are on one sheet. */
import { useEffect, useRef } from 'react';
import { buddy } from '../../app/core/buddy.js';

const SIZE = 440,
  COLS = 8,
  /** first picture and number of pictures */
  STRIPS = { in: [0, 20], out: [20, 28], hug: [48, 6] } as const,
  FADE = 220;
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
  strip: keyof typeof STRIPS;
  /** how far along the strip, 0 to 1 */
  u: number;
  /** how fast the air moves out, for the breath that can be seen in the cool night */
  blow: number;
}
interface Puff {
  x: number;
  y: number;
  vx: number;
  age: number;
  life: number;
  r: number;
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
      img = sheet(),
      puffs: Puff[] = [];
    let raf = 0,
      now: Pose | null = null,
      before: Pose | null = null,
      since = 0,
      last = 0,
      owed = 0;
    const put = (n: number, a: number): void => {
      if (a <= 0.004) return;
      g.globalAlpha = Math.min(1, a);
      g.drawImage(img, (n % COLS) * SIZE, Math.floor(n / COLS) * SIZE, SIZE, SIZE, 0, 0, SIZE, SIZE);
    };
    // between two pictures it fades, so a slow breath has no steps
    const draw = (p: Pose, a: number): void => {
      const [from, count] = STRIPS[p.strip],
        f = Math.min(count - 1, Math.max(0, p.u * (count - 1))),
        i = Math.floor(f);
      put(from + i, a);
      put(from + Math.min(count - 1, i + 1), a * (f - i));
    };
    const mist = (dt: number, blow: number): void => {
      owed = Math.min(3, owed + dt * 26 * blow);
      while (owed >= 1 && puffs.length < 34) {
        owed--;
        puffs.push({ x: 220 + Math.random() * 8 - 4, y: 208, vx: Math.random() * 60 - 30, age: 0, life: 1.7 + Math.random() * 0.9, r: 3 });
      }
      for (let k = puffs.length - 1; k >= 0; k--) {
        const p = puffs[k]!;
        p.age += dt;
        if (p.age > p.life) {
          puffs.splice(k, 1);
          continue;
        }
        const v = p.age / p.life,
          slow = 1 - v;
        p.x += p.vx * dt * slow;
        p.y += (74 * slow + 6) * dt;
        const r = p.r + 34 * Math.sqrt(v),
          fog = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        fog.addColorStop(0, 'rgb(236 242 255 / 34%)');
        fog.addColorStop(1, 'rgb(236 242 255 / 0%)');
        g.globalAlpha = Math.min(1, v * 3) * slow * 0.55;
        g.fillStyle = fog;
        g.fillRect(p.x - r, p.y - r, 2 * r, 2 * r);
      }
    };
    const frame = (time: number): void => {
      raf = requestAnimationFrame(frame);
      if (!img.complete || !img.naturalWidth) return;
      const p = { ...poseRef.current() };
      if (now && now.strip !== p.strip) {
        before = now;
        since = time;
      }
      now = p;
      g.globalAlpha = 1;
      g.clearRect(0, 0, SIZE, SIZE);
      const mix = before ? Math.min(1, (time - since) / FADE) : 1;
      if (before && mix < 1) draw(before, 1);
      else before = null;
      draw(p, mix);
      mist(Math.min(0.05, last ? (time - last) / 1000 : 0), p.blow);
      last = time;
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} width={SIZE} height={SIZE} className="ca-friend" aria-hidden="true" />;
}
