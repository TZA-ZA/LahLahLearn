/* Quiet lights: small fireflies that drift and slowly come to a finger. Nothing to win and nothing to do. */
import { useEffect, useRef } from 'react';
import { REDUCED } from '../kit/app';

interface Fly {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  p: number;
  c: string;
}
const COLOURS = ['255,224,138', '255,199,176', '191,232,200', '200,214,255'];

export function Lights() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!,
      g = c.getContext('2d')!,
      k = Math.min(2, devicePixelRatio || 1);
    let w = 0,
      h = 0,
      raf = 0,
      last = performance.now(),
      finger: { x: number; y: number } | null = null;
    const size = (): void => {
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * k;
      c.height = h * k;
    };
    size();
    const flies: Fly[] = Array.from({ length: Math.round(Math.min(34, 14 + (w * h) / 40_000)) }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: 0,
      vy: 0,
      r: 2.4 + Math.random() * 3.2,
      p: Math.random() * 7,
      c: COLOURS[i % COLOURS.length]!,
    }));
    const point = (e: PointerEvent): void => {
      const b = c.getBoundingClientRect();
      finger = { x: ((e.clientX - b.left) / b.width) * w, y: ((e.clientY - b.top) / b.height) * h };
    };
    const away = (): void => void (finger = null);
    const draw = (t: number): void => {
      raf = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (t - last) / 1000),
        s = t / 1000,
        slow = REDUCED ? 0.35 : 1;
      last = t;
      g.setTransform(k, 0, 0, k, 0, 0);
      g.clearRect(0, 0, w, h);
      flies.forEach((f, i) => {
        let ax = Math.sin(s * 0.31 + f.p) * 9 * slow,
          ay = Math.cos(s * 0.27 + f.p * 1.7) * 9 * slow;
        if (finger) {
          // each one has its own place around the finger
          const a = (i / flies.length) * 6.28 + s * 0.2,
            q = 34 + (i % 4) * 22,
            dx = finger.x + Math.cos(a) * q - f.x,
            dy = finger.y + Math.sin(a) * q - f.y,
            d = Math.hypot(dx, dy) || 1,
            pull = Math.min(46, d * 0.5);
          ax += (dx / d) * pull;
          ay += (dy / d) * pull;
        }
        f.vx = (f.vx + ax * dt) * (1 - 0.7 * dt);
        f.vy = (f.vy + ay * dt) * (1 - 0.7 * dt);
        f.x = (f.x + f.vx * dt + w + 40) % (w + 40);
        f.y = (f.y + f.vy * dt + h + 40) % (h + 40);
        const glow = 0.55 + 0.35 * Math.sin(s * 0.8 + f.p),
          R = f.r * 5,
          x = f.x - 20,
          y = f.y - 20,
          paint = g.createRadialGradient(x, y, 0, x, y, R);
        paint.addColorStop(0, `rgba(${f.c},${glow})`);
        paint.addColorStop(0.22, `rgba(${f.c},${glow * 0.6})`);
        paint.addColorStop(1, `rgba(${f.c},0)`);
        g.fillStyle = paint;
        g.beginPath();
        g.arc(x, y, R, 0, 7);
        g.fill();
      });
    };
    raf = requestAnimationFrame(draw);
    c.addEventListener('pointerdown', point);
    c.addEventListener('pointermove', point);
    for (const n of ['pointerup', 'pointerleave', 'pointercancel'] as const) c.addEventListener(n, away);
    addEventListener('resize', size);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener('resize', size);
    };
  }, []);
  return <canvas ref={ref} className="ca-lights" aria-hidden="true" />;
}
