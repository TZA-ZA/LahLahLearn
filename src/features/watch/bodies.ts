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
/** How big this body is in the picture, measured on the trunk and the head, so that it hardly changes when the child sits or bends. */
function sizeOf(d: Dot[]): number {
  const far = (a: number, b: number): number => {
      const p = d[a],
        q = d[b];
      return p && q && seen(p) && seen(q) ? Math.hypot((p.x - q.x) * 1.4, p.y - q.y) : 0;
    },
    trunk = Math.max(far(11, 23), far(12, 24)),
    wide = far(11, 12),
    face = far(7, 8);
  return Math.max(trunk, wide * 1.15, face * 1.9, 0.04);
}

interface Found {
  spot: Spot | null;
  size: number;
  points: number;
}
/** The reader sometimes draws two bodies on one person. Only the better one stays. */
function twins(list: Found[]): Found[] {
  return list.map((a, i) => {
    const s = a.spot;
    if (!s) return a;
    const better = list.some((b, k) => {
      const o = b.spot;
      if (k === i || !o || b.points < a.points || (b.points === a.points && k > i)) return false;
      const wide = Math.min(s.x + s.w / 2, o.x + o.w / 2) - Math.max(s.x - s.w / 2, o.x - o.w / 2),
        high = Math.min(s.y + s.h / 2, o.y + o.h / 2) - Math.max(s.y - s.h / 2, o.y - o.h / 2);
      return wide > 0 && high > 0 && (wide * high) / Math.max(1e-6, Math.min(s.w * s.h, o.w * o.h)) > 0.6;
    });
    return better ? { ...a, spot: null } : a;
  });
}

interface Track {
  spot: Spot;
  size: number;
  /** last seen, and since when */
  t: number;
  since: number;
  vx: number;
  vy: number;
  /** how long this one was in the picture next to the child, in milliseconds. That makes it somebody else for sure */
  beside: number;
}
/** Everybody in the picture gets a track of their own, so that a grown-up who walks past in front is never taken for the child. */
export class Follow {
  private tracks: Track[] = [];
  private child: Track | null = null;
  /** since when somebody much smaller than the one we follow has been in the picture */
  private smaller = 0;
  private at = 0;

  /** `i` is the child's body in `all`, or -1. `other` is true when it is somebody else than in the picture before. */
  next(all: Dot[][], t: number): { i: number; other: boolean } {
    const now = twins(all.map(d => ({ spot: spotOf(d), size: sizeOf(d), points: d.filter(seen).length }))),
      owner: (Track | null)[] = now.map(() => null),
      pairs: { i: number; k: Track; cost: number }[] = [];
    this.tracks = this.tracks.filter(k => t - k.t < 4000);
    now.forEach(({ spot, size }, i) => {
      if (!spot) return;
      for (const k of this.tracks) {
        const dt = Math.min(0.7, (t - k.t) / 1000),
          far = Math.hypot(spot.x - k.spot.x - k.vx * dt, spot.y - k.spot.y - k.vy * dt) / Math.max(0.15, k.spot.w, k.spot.h);
        pairs.push({ i, k, cost: far + Math.abs(Math.log(size / k.size)) * 0.8 });
      }
    });
    pairs.sort((a, b) => a.cost - b.cost);
    for (const { i, k, cost } of pairs) {
      if (owner[i] || owner.includes(k)) continue;
      // when only one person was there and only one is there now, it is the same one, however far they went
      const others = this.tracks.some(q => q !== k && t - q.t < 2500 && q.t - q.since > 500) || now.filter(n => n.spot).length > 1;
      if (cost > 1.5 && others) continue;
      owner[i] = k;
    }
    now.forEach(({ spot, size }, i) => {
      if (!spot) return;
      const k = owner[i];
      if (!k) {
        owner[i] = { spot, size, t, since: t, vx: 0, vy: 0, beside: 0 };
        this.tracks.push(owner[i]!);
        return;
      }
      const dt = (t - k.t) / 1000;
      if (dt > 0.02) {
        k.vx = k.vx * 0.6 + (Math.max(-1.5, Math.min(1.5, (spot.x - k.spot.x) / dt)) || 0) * 0.4;
        k.vy = k.vy * 0.6 + (Math.max(-1.5, Math.min(1.5, (spot.y - k.spot.y) / dt)) || 0) * 0.4;
      }
      k.size += (size - k.size) * 0.15;
      k.spot = spot;
      k.t = t;
    });
    const here = owner.filter((k): k is Track => !!k),
      before = this.child,
      step = Math.min(400, t - this.at);
    this.at = t;
    let other = false;
    if (!this.child) this.child = this.choose(here);
    else if (!here.includes(this.child)) {
      // The points of somebody who falls or lies are often lost and found again. So a body that turns up now is the child,
      // unless it was in the picture together with the child before
      const again = here.filter(k => k.beside < 800);
      if (again.length) this.child = this.choose(again);
      else if (here.length && t - this.child.t > 2500) {
        // the child is hidden behind somebody, or gone. Only after a while is it somebody else's turn
        this.child = this.choose(here);
        other = true;
      }
      if (before !== this.child && t - before!.t > 2500) other = true;
    } else if (here.length > 1) {
      // a parent often sits down next to the child or puts up the tablet first. The much smaller one is the child
      const small = this.choose(here);
      if (small !== this.child && small && small.size < this.child.size * 0.72) {
        this.smaller ||= t;
        if (t - this.smaller > 900) {
          this.child = small;
          other = true;
        }
      } else this.smaller = 0;
    } else this.smaller = 0;
    if (this.child !== before) this.smaller = 0;
    if (this.child && here.includes(this.child)) for (const k of here) if (k !== this.child) k.beside += step;
    return { i: this.child ? owner.indexOf(this.child) : -1, other };
  }

  /** The biggest body, because that one is the nearest. But next to a grown-up it is the smaller one. */
  private choose(here: Track[]): Track | null {
    const list = [...here].sort((a, b) => b.size - a.size),
      big = list[0];
    if (!big) return null;
    return list.find(k => k !== big && k.size < big.size * 0.72 && k.size > big.size * 0.38) ?? big;
  }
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
