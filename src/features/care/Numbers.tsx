/* "All the numbers": one chart that shows the figure you choose, and the answers for each skill. */
import { type KeyboardEvent, type PointerEvent, useState } from 'react';
import { SKN } from '../../app/core/state.js';
import { progress } from '../kit/app';
import { locale, t } from '../kit/i18n';
import { Tabs } from '../kit/ui';
import { type Bar, type Counted, type Figure, type Span, figures, round } from './figures';

const SPANS: { id: Span; label: string; before: string }[] = [
  { id: '7', label: '7 days', before: '7 days before: {n}' },
  { id: '30', label: '30 days', before: '30 days before: {n}' },
  { id: '91', label: '3 months', before: '3 months before: {n}' },
  { id: '12', label: '12 months', before: '12 months before: {n}' },
];
const KINDS: { id: Figure; label: string }[] = [
  { id: 'min', label: 'Minutes' },
  { id: 'les', label: 'Lessons' },
  { id: 'star', label: 'Stars' },
];
const num = (n: number): string => n.toLocaleString(locale());
const short = (d: Date): string => d.toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
function when(b: Bar, span: Span): string {
  if (span === '12') return b.from.toLocaleDateString(locale(), { month: 'long', year: 'numeric' });
  if (+b.from === +b.to) return b.from.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
  return `${short(b.from)} – ${short(b.to)}`;
}

function Chart() {
  const [span, setSpan] = useState<Span>('30');
  const [what, setWhat] = useState<Figure>('min');
  const [at, setAt] = useState<number | null>(null);
  const c = progress() as unknown as Counted;
  const f = figures(c, what, span),
    s = SPANS.find(x => x.id === span)!,
    top = round(Math.max(1, ...f.bars.map(b => b.n))),
    seen = at === null ? undefined : f.bars[at];
  const last = f.bars.length - 1;
  const point = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    setAt(Math.max(0, Math.min(last, Math.floor(((e.clientX - r.left) / r.width) * f.bars.length))));
  };
  const step = (e: KeyboardEvent) => {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.key === 'Escape') setAt(null);
    if (!d) return;
    e.preventDefault();
    setAt(i => Math.max(0, Math.min(last, (i ?? last + (d < 0 ? 1 : 0)) + d)));
  };
  // four or five dates under the bars
  const marks = f.bars.length === 7 ? f.bars.map((_, i) => i) : [0, 1, 2, 3, 4].map(i => Math.round((i * last) / 4));
  return (
    <section className="co-card cn">
      <div className="cn-pick">
        <Tabs
          small
          label={t('What to show')}
          value={what}
          onChange={k => {
            setWhat(k);
            setAt(null);
          }}
          options={KINDS.map(k => ({ id: k.id, label: t(k.label) }))}
        />
        <Tabs
          small
          label={t('Period')}
          value={span}
          onChange={k => {
            setSpan(k);
            setAt(null);
          }}
          options={SPANS.map(x => ({ id: x.id, label: t(x.label) }))}
        />
      </div>
      <p className="cn-now" aria-live="polite">
        <b>{num(seen ? seen.n : f.sum)}</b>
        <span>
          {seen
            ? when(seen, span)
            : [f.before ? t(s.before, { n: num(f.before) }) : '', t('Learned on {n} of {m} days', { n: f.days, m: f.of })]
                .filter(Boolean)
                .join(' · ')}
        </span>
      </p>
      <div
        className="cn-plot"
        role="group"
        tabIndex={0}
        aria-label={t('Chart. Use the arrow keys to read each bar.')}
        onPointerMove={point}
        onPointerDown={point}
        onPointerLeave={e => e.pointerType === 'mouse' && setAt(null)}
        onKeyDown={step}
        onBlur={() => setAt(null)}
      >
        <span className="cn-top">{num(top)}</span>
        <div className="cn-bars" aria-hidden="true">
          {f.bars.map((b, i) => (
            <span key={+b.from} className={i === at ? 'on' : undefined}>
              <i style={{ height: `${b.n ? Math.max(2, (100 * b.n) / top) : 0}%` }} />
            </span>
          ))}
        </div>
      </div>
      <div className="cn-days" aria-hidden="true">
        {marks.map(i => (
          <span key={i} style={{ left: `${((i + 0.5) / f.bars.length) * 100}%` }}>
            {span === '12'
              ? f.bars[i]!.from.toLocaleDateString(locale(), { month: 'short' })
              : span === '7'
                ? f.bars[i]!.from.toLocaleDateString(locale(), { weekday: 'short' })
                : short(f.bars[i]!.to)}
          </span>
        ))}
      </div>
    </section>
  );
}

function Skills() {
  const g = progress() as unknown as { st: Record<string, [number, number]>; speaks?: number };
  const all = Object.entries(SKN as Record<string, string>).map(([id, name]) => {
    const [n, ok] = id === 'talk' ? [g.speaks ?? 0, g.speaks ?? 0] : (g.st[id] ?? [0, 0]);
    return { id, name: t(name), n, ok };
  });
  const some = all.filter(x => x.n > 0).sort((a, b) => b.n - a.n),
    none = all.filter(x => !x.n);
  return (
    <section className="co-card">
      <h2>{t('Right answers')}</h2>
      {some.length > 0 && (
        <ul className="cn-skills">
          {some.map(x => (
            <li key={x.id}>
              <b>{x.name}</b>
              <span>{x.id === 'talk' ? t('{n} spoken answers', { n: num(x.n) }) : t('{n} of {m}', { n: num(x.ok), m: num(x.n) })}</span>
              {x.id !== 'talk' && (
                <i aria-hidden="true">
                  <u style={{ width: `${(100 * x.ok) / x.n}%` }} />
                </i>
              )}
            </li>
          ))}
        </ul>
      )}
      {none.length > 0 && <p className="fx-small">{t('No answers yet: {list}.', { list: none.map(x => x.name).join(', ') })}</p>}
    </section>
  );
}

export const Numbers = () => (
  <div className="cn-all">
    <Chart />
    <Skills />
  </div>
);
