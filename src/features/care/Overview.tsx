/* The first page of the Care Circle: what happened today, this week, what goes well, and one thing to do together. */
import { useEffect, useRef } from 'react';
import { nfyList } from '../../app/care/alerts.js';
import { teardowns } from '../../app/core/routes.js';
import { SKN } from '../../app/core/state.js';
import { firstName, go, icon, progress, today, todayStr } from '../kit/app';
import { locale, t } from '../kit/i18n';
import { mountIn } from '../kit/mount';
import { Icon } from '../kit/ui';
import { lineOf } from '../kit/voice';
import { CLASSES, course, find, isDone, nextIn } from '../lesson/classes';
import { picOf } from '../lesson/parts';
import type { Unit } from '../lesson/types';
import './care.css';
import './strings';

const day = (back: number): Date => {
  const d = new Date(todayStr() + 'T12:00');
  d.setDate(d.getDate() - back);
  return d;
};
const iso = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const minutes = (back: number): number => Math.round((progress()?.mins[iso(day(back))] ?? 0) / 60);
const units = CLASSES.flatMap(c => c.units);

/** Skills with enough answers to say something about them. */
function skills(): { id: string; name: string; share: number }[] {
  const st = (progress() as unknown as { st: Record<string, [number, number]> }).st;
  return Object.entries(SKN as Record<string, string>)
    .map(([id, name]) => ({ id, name: t(name), share: (st[id]?.[0] ?? 0) >= 5 ? st[id]![1] / st[id]![0] : -1 }))
    .filter(x => x.share >= 0)
    .sort((a, b) => b.share - a.share);
}
/** A lesson that helps with a skill: one already done with the fewest right answers, or the next one. */
function lessonFor(skill: string): Unit | undefined {
  const open = units.filter(u => u.skill === skill && isDone(u.id));
  const m = course().mark ?? {};
  return (
    open.sort((a, b) => (m[a.id] ? m[a.id]![0] / m[a.id]![1] : 0.5) - (m[b.id] ? m[b.id]![0] / m[b.id]![1] : 0.5))[0] ?? nextIn(course().lv)
  );
}

function Week() {
  const now = Array.from({ length: 7 }, (_, i) => ({ d: day(6 - i), n: minutes(6 - i) }));
  const sum = now.reduce((a, x) => a + x.n, 0),
    before = Array.from({ length: 7 }, (_, i) => minutes(i + 7)).reduce((a, b) => a + b, 0);
  const top = Math.max(10, ...now.map(x => x.n));
  const diff = sum - before;
  return (
    <section className="co-card">
      <h2>{t('This week')}</h2>
      <p className="co-big">
        {t('{n} minutes', { n: sum })}{' '}
        <small>
          {!before
            ? ''
            : !diff
              ? t('The same as last week')
              : diff > 0
                ? t('{n} more than last week', { n: diff })
                : t('{n} fewer than last week', { n: -diff })}
        </small>
      </p>
      <ol className="co-week">
        {now.map((x, i) => (
          <li
            key={i}
            className={i === 6 ? 'now' : ''}
            aria-label={`${x.d.toLocaleDateString(locale(), { weekday: 'long' })}: ${t('{n} minutes', { n: x.n })}`}
          >
            <span aria-hidden="true">{x.n || ''}</span>
            <i style={{ height: Math.max(4, (x.n / top) * 92) + 'px' }} aria-hidden="true" />
            <b aria-hidden="true">{x.d.toLocaleDateString(locale(), { weekday: 'short' })}</b>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Overview({ numbers }: { numbers: (box: HTMLElement) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const name = firstName(),
    c = course(),
    mins = minutes(0);
  const done = Object.entries(c.mark ?? {})
    .filter(([, m]) => m[2] === todayStr())
    .map(([id]) => find(id)?.u)
    .filter((u): u is Unit => !!u);
  const n = Math.max(done.length, (today() as { lessons: number }).lessons),
    breaks = (today() as { breaks: number }).breaks;
  const hard = (nfyList() as { k: string; t: number }[]).filter(x => x.k === 'upset' && x.t > +day(6)).length;
  const all = skills(),
    well = all.filter(x => x.share >= 0.75).slice(0, 3),
    weak = all
      .filter(x => x.share < 0.7)
      .slice(-2)
      .reverse();
  const help = weak[0] ? lessonFor(weak[0].id) : undefined;
  const last = done.at(-1) ?? units.filter(u => isDone(u.id)).at(-1),
    idea = last ?? nextIn(c.lv);
  useEffect(() => {
    dispatchEvent(new Event('care:overview'));
  }, []);
  return (
    <div className="co">
      <section className="co-card co-today">
        <h2>{t('Today')}</h2>
        <p className="co-say">
          {!mins && !n
            ? t('{name} has not started yet today.', { name })
            : n === 1
              ? t('{name} learned for {n} minutes and finished one lesson.', { name, n: Math.max(1, mins) })
              : n
                ? t('{name} learned for {n} minutes and finished {m} lessons.', { name, n: Math.max(1, mins), m: n })
                : t('{name} learned for {n} minutes. No lesson finished yet.', { name, n: mins })}
        </p>
        {done.length > 0 && (
          <ul className="co-done">
            {done.map(u => (
              <li key={u.id}>
                <img src={picOf(u)} alt="" width={640} height={480} loading="lazy" />
                {lineOf(u.name)}
              </li>
            ))}
          </ul>
        )}
        {(breaks > 0 || hard > 0) && (
          <p className="co-calm">
            <Icon name="heart" size={19} />
            <span>
              {breaks > 0 && t('Calm breaks today: {n}.', { n: breaks })} {hard > 0 && t('Hard moments this week: {n}.', { n: hard })}
            </span>
          </p>
        )}
      </section>
      <Week />
      <section className="co-card">
        <h2>{t('How it is going')}</h2>
        {!all.length && <p>{t('After a few lessons you will see here what goes well and what needs practice.')}</p>}
        {well.length > 0 && (
          <p className="co-list good">
            <Icon name="check" size={20} />
            <span>
              <b>{t('Going well')}</b>
              {well.map(x => x.name).join(', ')}
            </span>
          </p>
        )}
        {weak.length > 0 && (
          <p className="co-list">
            <Icon name="star" size={20} />
            <span>
              <b>{t('Needs practice')}</b>
              {weak.map(x => x.name).join(', ')}
            </span>
          </p>
        )}
        {help && (
          <button className="btn" onClick={() => go('learn-cu-' + help.id)}>
            {t('Do this together: {lesson}', { lesson: lineOf(help.name) })}
          </button>
        )}
      </section>
      {idea && (
        <section className="co-card co-home">
          <img src={picOf(idea)} alt="" width={640} height={480} loading="lazy" />
          <div>
            <h2>{t('Try this at home')}</h2>
            <p>{lineOf(idea.real)}</p>
            <button className="btn ghost" onClick={() => go('learn-plan')}>
              {t('What each lesson teaches')}
            </button>
          </div>
        </section>
      )}
      <details
        className="co-all"
        onToggle={e => {
          if (e.currentTarget.open && box.current && !box.current.childElementCount) numbers(box.current);
        }}
      >
        <summary>
          <span dangerouslySetInnerHTML={{ __html: icon('chart', 20) }} /> {t('All the numbers')}
        </summary>
        <div ref={box} data-tr="" />
      </details>
    </div>
  );
}
export const show = (box: HTMLElement, numbers: (box: HTMLElement) => void): void => {
  box.innerHTML = '';
  mountIn(box, <Overview numbers={numbers} />, teardowns as (() => void)[]);
};
