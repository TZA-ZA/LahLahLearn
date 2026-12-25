/* Practice: a few questions about one thing. It gets harder after two right answers and easier after two wrong ones. */
import { useRef, useState } from 'react';
import { child, go, progress, recordAnswer } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Full, Icon } from '../kit/ui';
import { CLASSES, course, finishPractice, isDone } from './classes';
import './lesson.css';
import { cook, End, Rest, short } from './parts';
import './strings';
import { TaskView } from './tasks';
import type { Make } from './types';
import { PUZZLES } from './units/bloom';

type Topic = 'num' | 'read' | 'pat' | 'feel';
const TOPICS: Record<Topic, { name: string; pic: string }> = {
  num: { name: 'Numbers', pic: 'practice' },
  read: { name: 'Words', pic: 'read' },
  pat: { name: 'Patterns', pic: 'pat' },
  feel: { name: 'Feelings', pic: 'feelings' },
};
interface Ladder {
  steps: Make[][];
  /** where this child starts */
  at: number;
}
function ladder(topic: Topic): Ladder {
  const lv = course().lv,
    units = CLASSES.slice(0, lv + 1)
      .flatMap(c => c.units)
      .filter(u => u.skill === topic && u.id !== 's-write');
  const done = units.map(u => isDone(u.id)).lastIndexOf(true);
  // a child who starts in a higher class begins with that class
  const first = units.findIndex(u => CLASSES[lv]!.units.includes(u));
  const steps = units.map(u => u.ask);
  if (topic === 'pat') return { steps: [...steps, ...PUZZLES.slice(0, lv + 1)], at: Math.max(done, 0) };
  return { steps, at: Math.max(done, first, 0) };
}
/** The topic that needs it most comes up most often. */
function weakest(): Topic {
  const m = progress()?.mastery ?? {},
    ids = Object.keys(TOPICS) as Topic[];
  const share = ids.map(id => Math.max(8, 110 - (m[id] ?? 30)));
  let r = Math.random() * share.reduce((a, b) => a + b, 0);
  return ids.find((_, i) => (r -= share[i]!) <= 0) ?? 'num';
}

function Practice({ only }: { only?: Topic }) {
  const total = short() ? 3 : 5;
  const ladders = useRef<Partial<Record<Topic, Ladder>>>({});
  const run = useRef<{ had: Set<string>; last: boolean[]; right: number }>({ had: new Set(), last: [], right: 0 });
  const make = () => {
    const topic = only ?? weakest(),
      way = (ladders.current[topic] ??= ladder(topic));
    const rung = Math.max(0, way.at - (Math.random() < 0.3 ? 1 : 0)),
      list = way.steps[rung]!;
    return { topic, ...cook([list[Math.floor(Math.random() * list.length)]!], run.current.had)[0]! };
  };
  const [n, setN] = useState(0);
  const [q, setQ] = useState<ReturnType<typeof make> | null>(null);
  const [end, setEnd] = useState(false);
  const pic = `assets/rooms/${only ? TOPICS[only].pic : 'practice'}.webp`;
  const start = () => {
    run.current = { had: run.current.had, last: [], right: 0 };
    setEnd(false);
    setN(0);
    setQ(make());
  };
  if (end)
    return (
      <Full className="le c-sprout" label={t('Practice done!')}>
        <End
          pic={pic}
          title={t('Practice done!')}
          buttons={
            <>
              <button className="btn pri lg" onClick={start}>
                {t('Some more')}
              </button>
              <button className="btn lg" onClick={() => go('room-practice')}>
                {t('Enough for now')}
              </button>
            </>
          }
        />
      </Full>
    );
  if (!q)
    return (
      <Full className="le c-sprout" label={t('Practice')}>
        <header className="le-top">
          <button className="fx-round" onClick={() => go('room-practice')} aria-label={t('Back')}>
            <Icon name="arrow" size={22} className="flip" />
          </button>
          <Rest />
        </header>
        <div className="le-look home">
          <img src={pic} alt="" width={640} height={480} className="le-pic" draggable={false} />
          <h1>{only ? t(TOPICS[only].name) : t('Practice')}</h1>
          <p>{t('{n} questions. Pip helps you.', { n: total })}</p>
          <nav className="le-keys">
            <button className="btn pri lg" onClick={start}>
              {t('Start')}
            </button>
          </nav>
        </div>
      </Full>
    );
  return (
    <Full className="le c-sprout" label={t('Practice')}>
      <header className="le-top">
        <button className="fx-round" onClick={() => go('room-practice')} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <p className="le-bar" role="img" aria-label={t('{n} of {m}', { n: n + 1, m: total })}>
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={i < n ? 'was' : i === n ? 'on' : ''} />
          ))}
        </p>
        <Rest />
      </header>
      <TaskView
        key={n}
        task={q.task}
        help="some"
        onDone={ok => {
          recordAnswer(q.topic, ok, true);
          const r = run.current,
            way = ladders.current[q.topic]!;
          if (ok) r.right++;
          r.last = [...r.last, ok].slice(-2);
          if (r.last.length === 2 && r.last[0] === r.last[1]) {
            way.at = Math.min(way.steps.length - 1, Math.max(0, way.at + (ok ? 1 : -1)));
            r.last = [];
          }
          if (n + 1 < total) {
            setQ(make());
            return setN(n + 1);
          }
          finishPractice(r.right);
          setEnd(true);
        }}
      />
    </Full>
  );
}

/** arg: "num", "read", "pat" or "feel" for one topic, anything else for a mix */
export function open(arg: string): void {
  const only = arg in TOPICS ? (arg as Topic) : undefined;
  mountPage(<Practice key={arg + (child()?.kid ?? '')} only={only} />);
}
