/* What the Care Circle counts, put into bars: by day, by week or by month. */
export interface Counted {
  /** seconds, lessons and stars of each day, by date (2026-12-25) */
  mins: Record<string, number>;
  dl?: Record<string, number>;
  ds?: Record<string, number>;
}
export type Figure = 'min' | 'les' | 'star';
export type Span = '7' | '30' | '91' | '12';
export interface Bar {
  from: Date;
  to: Date;
  n: number;
}

const pad = (n: number): string => String(n).padStart(2, '0');
export const key = (d: Date): string => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const back = (d: Date, days: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() - days, 12);

const onDay = (c: Counted, what: Figure, d: Date): number =>
  what === 'min' ? (c.mins[key(d)] ?? 0) / 60 : ((what === 'les' ? c.dl : c.ds)?.[key(d)] ?? 0);

function sum(c: Counted, what: Figure, from: Date, to: Date): number {
  let n = 0;
  for (let d = from; d <= to; d = back(d, -1)) n += onDay(c, what, d);
  return Math.round(n);
}

/** The bars of a span that ends today, and what the same span before it came to. */
export function figures(
  c: Counted,
  what: Figure,
  span: Span,
  today = new Date(),
): { bars: Bar[]; sum: number; before: number; days: number; of: number } {
  const end = back(today, 0),
    parts: [Date, Date][] = [];
  let first: Date;
  if (span === '12') {
    for (let i = 11; i >= 0; i--) {
      const a = new Date(end.getFullYear(), end.getMonth() - i, 1, 12);
      parts.push([a, i ? new Date(a.getFullYear(), a.getMonth() + 1, 0, 12) : end]);
    }
    first = parts[0]![0];
  } else {
    const all = +span,
      step = all > 31 ? 7 : 1;
    for (let i = all - step; i >= 0; i -= step) parts.push([back(end, i + step - 1), back(end, i)]);
    first = parts[0]![0];
  }
  const bars = parts.map(([from, to]) => ({ from, to, n: sum(c, what, from, to) }));
  const was: [Date, Date] =
    span === '12' ? [new Date(first.getFullYear() - 1, first.getMonth(), 1, 12), back(first, 1)] : [back(first, +span), back(first, 1)];
  let days = 0,
    of = 0;
  for (let d = first; d <= end; d = back(d, -1)) {
    of++;
    if ((c.mins[key(d)] ?? 0) > 0) days++;
  }
  return { bars, sum: sum(c, what, first, end), before: sum(c, what, ...was), days, of };
}

/** the next round number: 1, 2, 5, 10, 20, 50 */
export const round = (n: number): number => {
  const s = 10 ** Math.floor(Math.log10(Math.max(1, n)));
  return [1, 2, 5, 10].map(m => m * s).find(x => x >= n) ?? n;
};
