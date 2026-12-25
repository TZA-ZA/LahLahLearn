/** Something drawn on the map, with its place on the screen in pixels. */
export interface Dot<T> {
  x: number;
  y: number;
  list: T[];
}

/** Puts together what would lie on top of each other. The first of two keeps its place in the middle of both. */
export function joinClose<T>(dots: Dot<T>[], near: number): Dot<T>[] {
  const out: Dot<T>[] = [];
  // the big ones first, so that a small one joins them and not the other way round
  for (const d of [...dots].sort((a, b) => b.list.length - a.list.length)) {
    const other = out.find(o => Math.hypot(o.x - d.x, o.y - d.y) < near);
    if (!other) {
      out.push({ ...d, list: [...d.list] });
      continue;
    }
    const a = other.list.length,
      b = d.list.length;
    other.x = (other.x * a + d.x * b) / (a + b);
    other.y = (other.y * a + d.y * b) / (a + b);
    other.list.push(...d.list);
  }
  // joining moves the middle, which can bring two of them close again
  return out.length < dots.length ? joinClose(out, near) : out;
}
