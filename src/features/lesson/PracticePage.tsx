/* Practice: a few questions about one thing. It gets harder after two right answers and easier after two wrong ones. */
import { useState } from 'react';
import { child, go, progress, recordAnswer } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { CLASSES, course, finishPractice, isDone } from './classes';
import './lesson.css';
import { cook, End, Frame, short, Top } from './parts';
import './strings';
import { TaskView } from './tasks';
import type { Make } from './types';
import { PUZZLES } from './units/bloom';

type Topic = 'num' | 'read' | 'pat' | 'feel';
const TOPICS: Record<Topic, string> = { num: 'Numbers', read: 'Words', pat: 'Patterns', feel: 'Feelings' };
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

/** The questions of one round, one after another. */
function round(only?: Topic) {
  const ladders: Partial<Record<Topic, Ladder>> = {},
    had = new Set<string>();
  let last: boolean[] = [],
    right = 0;
  return {
    ask() {
      const topic = only ?? weakest(),
        way = (ladders[topic] ??= ladder(topic));
      const rung = Math.max(0, way.at - (Math.random() < 0.3 ? 1 : 0)),
        list = way.steps[rung]!;
      return { topic, ...cook([list[Math.floor(Math.random() * list.length)]!], had)[0]! };
    },
    answer(topic: Topic, ok: boolean) {
      const way = ladders[topic]!;
      if (ok) right++;
      last = [...last, ok].slice(-2);
      if (last.length === 2 && last[0] === last[1]) {
        way.at = Math.min(way.steps.length - 1, Math.max(0, way.at + (ok ? 1 : -1)));
        last = [];
      }
      return right;
    },
  };
}

function Practice({ only, onAgain }: { only?: Topic; onAgain: () => void }) {
  const total = short() ? 3 : 5;
  const [play] = useState(() => round(only));
  const [n, setN] = useState(0);
  const [q, setQ] = useState(() => play.ask());
  const [end, setEnd] = useState(false);
  const name = only ? t(TOPICS[only]) : t('Practice');
  return (
    <Frame back="learn" name={t('My lessons')} label={name}>
      {end ? (
        <End
          title={t('Practice done!')}
          buttons={
            <>
              <button className="btn pri lg" onClick={onAgain}>
                {t('Some more')}
              </button>
              <button className="btn" onClick={() => go('learn')}>
                {t('Enough for now')}
              </button>
            </>
          }
        />
      ) : (
        <>
          <Top name={name} at={n} of={total} />
          <TaskView
            key={n}
            task={q.task}
            help="some"
            onDone={ok => {
              recordAnswer(q.topic, ok, true);
              const right = play.answer(q.topic, ok);
              if (n + 1 < total) {
                setQ(play.ask());
                return setN(n + 1);
              }
              finishPractice(right);
              setEnd(true);
            }}
          />
        </>
      )}
    </Frame>
  );
}

/** arg: "num", "read", "pat" or "feel" for one topic, anything else for a mix */
export function open(arg: string): void {
  const only = arg in TOPICS ? (arg as Topic) : undefined;
  mountPage(<Practice key={`${arg}-${child()?.kid ?? ''}-${Math.random()}`} only={only} onAgain={() => open(arg)} />);
}
