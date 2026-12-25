import { useState } from 'react';
import { num, type Stats } from './data';

const KINDS = [
  ['active_children', 'Active children'],
  ['minutes', 'Minutes'],
  ['signups', 'New families'],
] as const;

/** the next round number: 1, 2, 5, 10, 20 … */
const round = (n: number): number => {
  const s = 10 ** Math.floor(Math.log10(Math.max(1, n)));
  return [1, 2, 5, 10].map(m => m * s).find(x => x >= n) ?? n;
};
const short = (d: string): string => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export function Chart({ days }: { days: Stats['daily'] }) {
  const [k, setK] = useState<(typeof KINDS)[number][0]>('active_children');
  const [at, setAt] = useState<number | null>(null);
  const top = round(Math.max(1, ...days.map(d => d[k]))),
    seen = at === null ? null : days[at];
  return (
    <section className="t-box">
      <div className="t-row">
        <h2>Last 30 days</h2>
        <div className="t-seg" role="group" aria-label="What to show">
          {KINDS.map(([id, name]) => (
            <button key={id} type="button" aria-pressed={id === k} onClick={() => setK(id)}>
              {name}
            </button>
          ))}
        </div>
      </div>
      <p className="t-now" aria-live="polite">
        {seen
          ? `${short(seen.day)}: ${num(seen[k])}`
          : k === 'active_children'
            ? `Most on one day: ${num(Math.max(0, ...days.map(d => d[k])))}`
            : `Together: ${num(days.reduce((s, d) => s + d[k], 0))}`}
      </p>
      <div className="t-chart" onPointerLeave={() => setAt(null)}>
        <span className="t-top">{num(top)}</span>
        {days.map((d, i) => (
          <button
            key={d.day}
            type="button"
            className={i === at ? 'on' : ''}
            aria-label={`${short(d.day)}: ${num(d[k])}`}
            onPointerEnter={() => setAt(i)}
            onFocus={() => setAt(i)}
            onBlur={() => setAt(null)}
          >
            <i style={{ height: `${d[k] ? Math.max(1.5, (100 * d[k]) / top) : 0}%` }} />
          </button>
        ))}
      </div>
      <div className="t-days" aria-hidden="true">
        {[0, 7, 14, 21, 29].map(i => days[i] && <span key={i}>{short(days[i].day)}</span>)}
      </div>
    </section>
  );
}
