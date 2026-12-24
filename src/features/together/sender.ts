import type { Place } from '../../shared/visitors';

/** How often a child's place is sent: five times a second while moving, now and then while standing. */
export class Sender {
  private last: Place | null = null;
  private wait = 0;
  tick(dt: number, p: Place): Place | null {
    this.wait += dt;
    const l = this.last;
    const moved =
      !l || Math.hypot(l.x - p.x, l.z - p.z) > 0.03 || Math.abs(l.y - p.y) > 0.05 || Math.abs(l.h - p.h) > 0.15 || l.go !== p.go;
    if (this.wait < (moved ? 0.2 : 3)) return null;
    this.wait = 0;
    const r = (n: number) => Math.round(n * 100) / 100;
    return (this.last = { x: r(p.x), y: r(p.y), z: r(p.z), h: r(p.h), go: p.go });
  }
}
