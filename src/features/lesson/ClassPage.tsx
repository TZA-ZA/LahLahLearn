/* "My class": the lessons as stones on a path, with treasure chests on the way and the class test at the end. */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { rwGive, rwShow, rwSync } from '../../app/rewards/treasures.js';
import { chime, go, sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Head, Icon, Tabs } from '../kit/ui';
import { lineOf } from '../kit/voice';
import { chestAt, CLASSES, course, isDone, isOpen, nextIn, type Prize, TEST_Q } from './classes';
import './lesson.css';
import { picOf } from './parts';
import './strings';
import type { Unit } from './types';

type Stone = { k: 'unit'; u: Unit; n: number } | { k: 'chest'; x: Prize; st: 'open' | 'ready' | 'lock'; n: number } | { k: 'test' };

/** how many stones fit next to each other */
const WIDE = [matchMedia('(min-width: 620px)'), matchMedia('(min-width: 980px)')];
const listen = (f: () => void): (() => void) => {
  WIDE.forEach(q => q.addEventListener('change', f));
  return () => WIDE.forEach(q => q.removeEventListener('change', f));
};
const across = (): number => (WIDE[1]!.matches ? 5 : WIDE[0]!.matches ? 4 : 3);

/** The path runs to the right, turns, and comes back, like a river. */
const spot = (i: number, w: number): [col: number, row: number] => {
  const row = Math.floor(i / w),
    k = i % w;
  return [row % 2 ? w - 1 - k : k, row];
};
function trail(n: number, w: number): string {
  let d = '';
  for (let i = 0; i < n; i++) {
    const [c, r] = spot(i, w),
      x = c * 100 + 50,
      y = r * 100 + 34;
    if (!i) d = `M${x} ${y}`;
    else if (spot(i - 1, w)[1] === r) d += ` H${x}`;
    else {
      const out = x + (c ? 46 : -46);
      d += ` C${out} ${y - 100} ${out} ${y} ${x} ${y}`;
    }
  }
  return d;
}

function Path({ lv }: { lv: number }) {
  const [, again] = useState(0);
  const w = useSyncExternalStore(listen, across);
  const cls = CLASSES[lv]!,
    here = nextIn(lv),
    mine = lv === course().lv,
    best = course().best[cls.id];
  const stones: Stone[] = [];
  cls.units.forEach((u, i) => {
    stones.push({ k: 'unit', u, n: i + 1 });
    const c = chestAt(lv, i + 1);
    if (c) stones.push({ k: 'chest', ...c, n: i + 1 });
  });
  stones.push({ k: 'test' });
  const at = stones.findIndex(s => s.k === 'unit' && s.u === here);
  const been = at < 0 ? stones.length : at + 1;
  const rows = Math.ceil(stones.length / w);
  const openChest = (x: Prize) => {
    if (!rwGive(x.id)) return;
    chime(5, true);
    rwShow([x], () => again(v => v + 1));
  };
  return (
    <div className={'cl-map c-' + cls.id} style={{ ['--w' as string]: w, ['--rows' as string]: rows }}>
      <svg viewBox={`0 0 ${w * 100} ${rows * 100}`} preserveAspectRatio="none" aria-hidden="true">
        <path d={trail(stones.length, w)} className="way" />
        <path d={trail(been, w)} className="been" />
      </svg>
      <ol>
        {stones.map((s, i) => {
          const [c, r] = spot(i, w),
            style = { gridColumn: c + 1, gridRow: r + 1 };
          if (s.k === 'chest')
            return (
              <li key={'c' + s.n} style={style} className={'cl-stone chest ' + s.st}>
                <button
                  disabled={s.st !== 'ready'}
                  onClick={() => openChest(s.x)}
                  aria-label={
                    s.st === 'ready'
                      ? t('Open the treasure chest')
                      : s.st === 'open'
                        ? t('Treasure found')
                        : t('A treasure chest. It opens after {n} lessons.', { n: s.n })
                  }
                >
                  <img src="assets/rooms/treasure.webp" alt="" width={640} height={480} draggable={false} />
                  {s.st === 'open' && <Tick />}
                </button>
                <b>{s.st === 'ready' ? t('Tap to open') : t('Treasure')}</b>
              </li>
            );
          if (s.k === 'test')
            return (
              <li key="test" style={style} className="cl-stone test">
                <button onClick={() => go('learn-exam-' + cls.id)}>
                  <img src="assets/rooms/fame.webp" alt="" width={640} height={480} draggable={false} />
                  <span className="fx-sr">{t('Class test')}</span>
                </button>
                <b>{t('Class test')}</b>
                {best !== undefined && <small>{t('Best: {n} of {m}', { n: best, m: TEST_Q })}</small>}
              </li>
            );
          const done = isDone(s.u.id),
            open = isOpen(s.u.id),
            now = mine && s.u === here;
          const name = lineOf(s.u.name);
          return (
            <li
              key={s.u.id}
              style={style}
              className={'cl-stone' + (done ? ' done' : now ? ' now' : open ? '' : ' shut')}
              aria-current={now ? 'step' : undefined}
            >
              <button
                disabled={!open}
                onClick={() => {
                  sayIfOn(name);
                  go('learn-cu-' + s.u.id);
                }}
                aria-label={`${s.n}. ${name}. ${done ? t('Done') : now ? t('Your next lesson') : t('Opens after the lesson before it')}`}
              >
                <img src={picOf(s.u)} alt="" width={640} height={480} loading="lazy" draggable={false} />
                {done && <Tick />}
                {!open && (
                  <i className="cl-lock">
                    <Icon name="lock" size={18} />
                  </i>
                )}
                {now && (
                  <i className="cl-go">
                    <Icon name="play" size={22} />
                  </i>
                )}
              </button>
              <b>{name}</b>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
const Tick = () => (
  <i className="fx-tick">
    <Icon name="check" size={17} />
  </i>
);

function ClassPage() {
  const c = course();
  const [lv, setLv] = useState(c.lv);
  const cls = CLASSES[lv]!,
    n = cls.units.filter(u => isDone(u.id)).length;
  // treasures from classes this child has already passed
  useEffect(() => {
    const got = rwSync() as Prize[];
    if (got.length) rwShow(got);
  }, []);
  return (
    <div className="wrap cl-page">
      <Head title={lineOf(cls.name)} back="room-learn">
        {t('{n} of {m} lessons done.', { n, m: cls.units.length })}
      </Head>
      {c.lv > 0 && (
        <Tabs
          label={t('Class')}
          value={cls.id}
          onChange={id => setLv(CLASSES.findIndex(x => x.id === id))}
          options={CLASSES.slice(0, c.lv + 1).map(x => ({ id: x.id, label: lineOf(x.name) }))}
        />
      )}
      <Path key={cls.id} lv={lv} />
      <button className="btn ghost cl-plan" onClick={() => go('learn-plan')}>
        <Icon name="file" size={18} /> {t('For grown-ups: what each lesson teaches')}
      </button>
    </div>
  );
}

export const open = (): void => mountPage(<ClassPage />);
