import { useEffect, useRef, useState } from 'react';
import { num, type Stats } from './data';

const KINDS = [
  ['active_children', 'Active children', 'Active children per day'],
  ['minutes', 'Minutes', 'Learning minutes per day'],
  ['signups', 'New families', 'New families per day'],
] as const;
const H = 220,
  LEFT = 36,
  BOTTOM = 26,
  TOP = 8,
  ROOM = H - TOP - BOTTOM;

/** the next round number: 1, 2, 5, 10, 20 … */
const round = (n: number): number => {
  const s = 10 ** Math.floor(Math.log10(Math.max(1, n)));
  return [1, 2, 5, 10].map(m => m * s).find(x => x >= n) ?? n;
};
const short = (d: string): string => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

/** a bar with round corners at the top */
const bar = (x: number, w: number, h: number): string => {
  const r = Math.min(4, w / 2, h),
    y = H - BOTTOM;
  return `M${x},${y} V${y - h + r} Q${x},${y - h} ${x + r},${y - h} H${x + w - r} Q${x + w},${y - h} ${x + w},${y - h + r} V${y} Z`;
};

export function Chart({ days }: { days: Stats['daily'] }) {
  const [k, setK] = useState<(typeof KINDS)[number][0]>('active_children');
  const [at, setAt] = useState<number | null>(null);
  const [W, setW] = useState(1000);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const o = new ResizeObserver(() => setW(Math.max(320, el.clientWidth)));
    o.observe(el);
    return () => o.disconnect();
  }, []);
  const name = KINDS.find(x => x[0] === k)![2],
    top = round(Math.max(1, ...days.map(d => d[k]))),
    one = (W - LEFT) / Math.max(1, days.length),
    y = (v: number) => TOP + ROOM * (1 - v / top),
    seen = at === null ? undefined : days[at];
  return (
    <div className="card">
      <div className="chart-h">
        <b>{name}</b>
        <div className="seg" role="group" aria-label="Measure">
          {KINDS.map(([id, label]) => (
            <button key={id} type="button" aria-pressed={id === k} onClick={() => setK(id)}>
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="chart" ref={box} onPointerLeave={() => setAt(null)}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`${name}, last 30 days: ${days.map(d => `${short(d.day)} ${num(d[k])}`).join(', ')}`}
        >
          {(top % 2 ? [0, 1] : [0, 0.5, 1]).map(f => (
            <g key={f}>
              <line x1={LEFT} x2={W} y1={y(top * f)} y2={y(top * f)} stroke="var(--line)" />
              <text x={LEFT - 8} y={y(top * f) + 4} textAnchor="end">
                {num(Math.round(top * f))}
              </text>
            </g>
          ))}
          {days.map((d, i) => {
            const v = d[k],
              h = Math.max(v ? 2 : 0, (ROOM * v) / top);
            return (
              <g key={d.day} onPointerEnter={() => setAt(i)}>
                <rect x={LEFT + i * one} y="0" width={one} height={H - BOTTOM} fill="transparent" />
                {h > 0 && <path d={bar(LEFT + i * one + 2, Math.max(2, one - 4), h)} fill={i === at ? 'var(--brand)' : 'var(--bar)'} />}
                {(i === 0 || i % 5 === 4) && (
                  <text x={LEFT + i * one + one / 2} y={H - 6} textAnchor="middle">
                    {short(d.day)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        {seen && (
          <div className="tip" style={{ left: LEFT + at! * one + one / 2, top: y(seen[k]) }}>
            {short(seen.day)}: {num(seen[k])}
          </div>
        )}
      </div>
    </div>
  );
}
