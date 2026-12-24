/* Following one child when there are more people in the picture, and drawing the body points. */
import type { Dot } from './body';

export interface Spot {
  x: number;
  y: number;
  w: number;
  h: number;
}
const seen = (d: Dot): boolean => (d.visibility ?? 1) > 0.5;
export function spotOf(dots: Dot[]): Spot | null {
  const v = dots.filter(seen);
  if (v.length < 4) return null;
  const x = v.map(d => d.x),
    y = v.map(d => d.y),
    a = Math.min(...x),
    b = Math.max(...x),
    c = Math.min(...y),
    d = Math.max(...y);
  return { x: (a + b) / 2, y: (c + d) / 2, w: b - a, h: d - c };
}
/** The body we were following, or the biggest one when we were not following anybody. */
export function pickBody(all: Dot[][], last: Spot | null): number {
  let best = -1,
    top = 0;
  all.forEach((dots, i) => {
    const s = spotOf(dots);
    if (!s) return;
    const size = Math.sqrt(s.w * s.h),
      far = last ? Math.hypot(s.x - last.x, s.y - last.y) / Math.max(0.15, last.w, last.h) : 0,
      score = size / (0.3 + far);
    if (score > top) {
      top = score;
      best = i;
    }
  });
  return best;
}

export const BONES: [number, number][] = [
  [11, 12], [11, 23], [12, 24], [23, 24], // the trunk
  [11, 13], [13, 15], [15, 17], [15, 19], [17, 19], [15, 21], // left arm and hand
  [12, 14], [14, 16], [16, 18], [16, 20], [18, 20], [16, 22], // right arm and hand
  [23, 25], [25, 27], [27, 29], [29, 31], [27, 31], // left leg and foot
  [24, 26], [26, 28], [28, 30], [30, 32], [28, 32], // right leg and foot
]; // prettier-ignore

export function drawBody(c: HTMLCanvasElement, video: HTMLVideoElement, dots: Dot[] | null): void {
  const w = video.videoWidth,
    h = video.videoHeight,
    g = c.getContext('2d');
  if (!g || !w) return;
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  g.clearRect(0, 0, w, h);
  if (!dots) return;
  const k = h / 480;
  g.lineCap = 'round';
  for (const [width, colour] of [
    [9 * k, 'rgba(255,255,255,.85)'],
    [5 * k, '#1f9d62'],
  ] as const) {
    g.lineWidth = width;
    g.strokeStyle = colour;
    g.beginPath();
    for (const [a, b] of BONES) {
      const p = dots[a],
        q = dots[b];
      if (!p || !q || !seen(p) || !seen(q)) continue;
      g.moveTo(p.x * w, p.y * h);
      g.lineTo(q.x * w, q.y * h);
    }
    g.stroke();
  }
  for (const p of dots) {
    if (!seen(p)) continue;
    g.beginPath();
    g.arc(p.x * w, p.y * h, 5.5 * k, 0, 7);
    g.fillStyle = '#fff';
    g.fill();
    g.beginPath();
    g.arc(p.x * w, p.y * h, 3.8 * k, 0, 7);
    g.fillStyle = '#f2a03d';
    g.fill();
  }
}
