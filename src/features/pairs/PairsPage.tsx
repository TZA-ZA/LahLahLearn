/* Memory: turn two cards and find the ones that are the same. No clock, no losing, and help after a few misses. */
import { type CSSProperties, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { bump } from '../../app/care/reports.js';
import { buddy } from '../../app/core/buddy.js';
import { clamp } from '../../app/core/dom.js';
import { awardGame } from '../../app/family/stars.js';
import { child, chime, go, hear, language, progress, REDUCED, save, sayIfOn, store, today, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import '../kit/screen.css';
import { Icon } from '../kit/ui';
import { mix, one, some } from '../lesson/make';
import { type Kind, kinds, nameOf } from '../lesson/units/words';
import './pairs.css';
import './strings';

const SIZES = [2, 3, 4, 6, 8];
const SETS: Kind[][] = [['animal'], ['sea', 'animal'], ['fruit', 'food', 'sweet'], ['go', 'home'], ['wear', 'school', 'home'], ['nature']];
const START: Record<string, number> = { '3-4': 1, '5-6': 2, '7-8': 3 };

interface Card {
  key: number;
  id: string;
}
const deal = (pairs: number): Card[] => {
  const pool = kinds(...one(SETS)).map(x => x.id);
  return mix(some(pool, pairs).flatMap(id => [id, id])).map((id, key) => ({ key, id }));
};
const name = (id: string): string => nameOf(id)[{ en: 0, ms: 1, zh: 2 }[language()] as 0 | 1 | 2];

/** Rows and columns that make the cards as large as the free room allows. Full rows look calmer, so they win a close race. */
export function fit(n: number, w: number, h: number, gap: number): { cols: number; size: number } {
  let best = { cols: 2, size: 0, score: 0 };
  for (let cols = 2; cols <= n; cols++) {
    const rows = Math.ceil(n / cols),
      size = Math.min((w - gap * (cols - 1)) / cols, (h - gap * (rows - 1)) / rows, 210),
      score = size * (n % cols ? 0.86 : 1);
    if (score > best.score + 0.5) best = { cols, size: Math.floor(size), score };
  }
  return best;
}

function Pairs() {
  const [size, setSize] = useState(() => store.get('ll.pairs', START[child()?.age ?? ''] ?? 3)),
    pairs = SIZES[size] ?? 4,
    [cards, setCards] = useState(() => deal(pairs)),
    [open, setOpen] = useState<number[]>([]),
    [found, setFound] = useState<string[]>([]),
    [nudge, setNudge] = useState<number | null>(null),
    misses = useRef(0),
    timer = useRef<ReturnType<typeof setTimeout>>(undefined),
    roomRef = useRef<HTMLDivElement>(null),
    [room, setRoom] = useState({ w: 340, h: 480 }),
    gap = room.w < 600 ? 10 : 14,
    grid = fit(cards.length, room.w, room.h, gap),
    done = found.length === pairs;

  useLayoutEffect(() => {
    const el = roomRef.current!,
      look = () => setRoom({ w: el.clientWidth, h: el.clientHeight }),
      ro = new ResizeObserver(look);
    ro.observe(el);
    look();
    return () => ro.disconnect();
  }, []);

  const start = useCallback((n: number) => {
    clearTimeout(timer.current);
    misses.current = 0;
    setCards(deal(SIZES[n]!));
    setOpen([]);
    setFound([]);
    setNudge(null);
  }, []);
  const change = (by: number) => {
    const n = clamp(size + by, 0, SIZES.length - 1) as number;
    setSize(n);
    store.set('ll.pairs', n);
    start(n);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const turn = (c: Card) => {
    if (found.includes(c.id) || open.includes(c.key)) return;
    clearTimeout(timer.current);
    setNudge(null);
    // two cards that did not match go back as soon as the child is ready for the next one
    const now = open.length === 2 ? [c.key] : [...open, c.key];
    setOpen(now);
    sayIfOn(name(c.id));
    if (now.length < 2) {
      if (misses.current >= 3) {
        const other = cards.find(x => x.id === c.id && x.key !== c.key);
        timer.current = setTimeout(() => setNudge(other?.key ?? null), 1800);
      }
      return;
    }
    const [a, b] = now.map(k => cards.find(x => x.key === k)!) as [Card, Card];
    if (a.id === b.id) {
      misses.current = 0;
      const all = [...found, a.id];
      setFound(all);
      setOpen([]);
      chime(all.length);
      if (all.length === pairs) finish();
      return;
    }
    misses.current++;
    timer.current = setTimeout(() => setOpen([]), REDUCED ? 2600 : 2200);
  };
  const finish = () => {
    const g = progress();
    awardGame(20);
    if (g) g.mastery.att = clamp((g.mastery.att ?? 35) + 2, 5, 99) as number;
    bump('att');
    today().games++;
    touchDay();
    save();
    setTimeout(() => chime(5, true), 500);
  };

  return (
    <div className="pa">
      <div className="mh">
        <button className="mh-r mh-back" aria-label={t('Back')} onClick={() => go('room-play')}>
          <Icon name="arrow" size={26} />
        </button>
        <div className="mh-right">
          <button className="mh-r" aria-label={t('Fewer cards')} disabled={size === 0} onClick={() => change(-1)}>
            <span className="pa-n few" aria-hidden="true">
              <i />
              <i />
            </span>
          </button>
          <button className="mh-r" aria-label={t('More cards')} disabled={size === SIZES.length - 1} onClick={() => change(1)}>
            <span className="pa-n" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          </button>
        </div>
        <div className="mh-slot">
          <section className="mh-card pa-ask">
            <div className="mh-say">
              <span className="mh-dots" role="img" aria-label={t('{n} of {all} pairs found', { n: found.length, all: pairs })}>
                {Array.from({ length: pairs }, (_, k) => (
                  <i key={k} className={k < found.length ? 'on' : ''} />
                ))}
              </span>
              <h1>{t('Find two that are the same.')}</h1>
            </div>
            <button className="mh-hear" aria-label={t('Hear it')} onClick={() => hear(t('Find two that are the same.'))}>
              <Icon name="vol" size={20} />
            </button>
          </section>
        </div>
      </div>
      <div className="pa-room" ref={roomRef}>
        <ul className="pa-grid" style={{ '--c': grid.cols, '--w': grid.size + 'px', gap } as CSSProperties}>
          {cards.map((c, i) => {
            const got = found.includes(c.id),
              up = got || open.includes(c.key);
            return (
              <li key={c.key}>
                <button
                  className={'pa-card' + (up ? ' up' : '') + (got ? ' got' : '') + (nudge === c.key ? ' nudge' : '')}
                  aria-label={up ? name(c.id) + (got ? ', ' + t('found') : '') : t('Card {n}', { n: i + 1 })}
                  aria-disabled={got}
                  onClick={() => turn(c)}
                >
                  <span className="pa-back" />
                  <span className="pa-front">
                    {up && <img src={`assets/things/${c.id}.webp`} alt="" width={220} height={220} draggable={false} />}
                    <b>{up ? name(c.id) : ''}</b>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
      {done && (
        <div className="pa-end">
          <section role="status">
            <img src={`assets/pip/${buddy() === 'pip' ? 'pip-cheer' : buddy() + '-idle'}.webp`} alt="" width={180} height={180} />
            <h1>{t('You found them all!')}</h1>
            <div>
              <button className="btn lg" onClick={() => start(size)}>
                <Icon name="refresh" size={20} /> {t('Again')}
              </button>
              <button className="btn pri lg" onClick={() => go('explore')}>
                {t('More games')} <Icon name="arrow" size={20} />
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export function open(): void {
  mountPage(<Pairs />);
}
