/* One lesson: warm up, look, together, your turn, at home. The same five steps every time, one thing on the screen. */
import { useEffect, useRef, useState } from 'react';
import { child, go, recordAnswer, store, todayStr } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Full, Icon } from '../kit/ui';
import { lineOf, voiceFor } from '../kit/voice';
import {
  CLASSES,
  course,
  find,
  finishLesson,
  finishTest,
  isDone,
  letterDone,
  markOf,
  nextIn,
  type Prize,
  TEST_PASS,
  TEST_Q,
} from './classes';
import './lesson.css';
import { some } from './make';
import { AtHome, Card, cook, End, picOf, Rest, short, type Stage, START, Top } from './parts';
import './strings';
import { type Help, TaskView } from './tasks';
import type { Look, Make, T3, Task, Unit } from './types';

interface Step {
  in: Stage;
  card?: { show: Look; text: T3 };
  make?: Make;
  task?: Task;
  help?: Help;
  skill?: Unit['skill'];
  again?: boolean;
}

/** A finished lesson that would be good to see again: the one with the fewest right first tries. */
function earlier(u: Unit): Unit | undefined {
  const all = CLASSES.flatMap(c => c.units).filter(x => x.id !== u.id && isDone(x.id) && x.id !== 's-write');
  const share = (x: Unit): number => {
    const m = markOf(x.id);
    return m ? m[0] / m[1] : 0.5;
  };
  return some(all, 3).sort((a, b) => share(a) - share(b))[0];
}
function plan(u: Unit): Step[] {
  const had = new Set<string>(),
    before = earlier(u),
    play = short() ? u.play.slice(0, 2) : u.play,
    ask = u.ask.slice(0, short() ? 3 : 5);
  return [
    ...(before ? cook(before.ask.slice(0, 1)).map(x => ({ in: 'warm' as const, help: 'full' as const, skill: before.skill, ...x })) : []),
    ...u.look.map(card => ({ in: 'look' as const, card })),
    ...cook(play, had).map(x => ({ in: 'play' as const, help: 'full' as const, ...x })),
    ...cook(ask, had).map(x => ({ in: 'ask' as const, help: 'some' as const, skill: u.skill, ...x })),
    { in: 'real' as const },
  ];
}
const KEEP = 'll.lesson';
interface Kept {
  kid: string;
  id: string;
  day: string;
  stage: Stage;
}

function Lesson({ u, lv }: { u: Unit; lv: number }) {
  const [steps, setSteps] = useState(() => plan(u));
  const [at, setAt] = useState(() => {
    const k = store.get<Partial<Kept>>(KEEP, {});
    if (k.id !== u.id || k.day !== todayStr() || k.kid !== child()?.kid) return 0;
    return Math.max(
      0,
      steps.findIndex(s => s.in === k.stage),
    );
  });
  const [end, setEnd] = useState<{ chest: Prize | null; right: number; all: number } | null>(null);
  const score = useRef({ right: 0, all: 0 });
  const step = steps[at]!;
  const stage = step.in;
  useEffect(() => {
    if (!end) store.set(KEEP, { kid: child()?.kid ?? '', id: u.id, day: todayStr(), stage } satisfies Kept);
  }, [stage, u.id, end]);
  const next = () => setAt(at + 1);
  const answered = (ok: boolean) => {
    if (step.task?.k === 'trace') letterDone(step.task.ch);
    if (step.skill) recordAnswer(step.skill, ok, true);
    if (stage === 'ask' && !step.again) {
      score.current.all++;
      if (ok) score.current.right++;
      else if (step.make) {
        // the same kind of question comes back once at the end, so the lesson finishes with a right answer
        const extra: Step = { ...step, task: step.make(), help: 'full', again: true };
        const home = steps.findIndex(s => s.in === 'real');
        setSteps([...steps.slice(0, home), extra, ...steps.slice(home)]);
      }
    }
    next();
  };
  const finish = () => {
    const { right, all } = score.current;
    store.set(KEEP, {});
    setEnd({ chest: finishLesson(u, right, Math.max(all, 1)), right, all });
  };
  const starts = !at || steps[at - 1]!.in !== stage;

  if (end) {
    const nx = nextIn(lv);
    return (
      <Full className={'le c-' + CLASSES[lv]!.id} label={t('Lesson done!')}>
        <End
          pic={picOf(u)}
          title={t('Lesson done!')}
          buttons={
            <>
              {end.chest ? (
                <button className="btn pri lg" onClick={() => go('learn')}>
                  {t('Open my treasure chest')}
                </button>
              ) : (
                <button className="btn pri lg" onClick={() => go('dashboard')}>
                  {t('Now I choose')}
                </button>
              )}
              <button className="btn lg" onClick={() => go(nx ? 'learn-cu-' + nx.id : 'learn')}>
                {nx ? t('Next lesson') : t('My class')}
              </button>
            </>
          }
        />
      </Full>
    );
  }
  return (
    <Full className={'le c-' + CLASSES[lv]!.id} label={lineOf(u.name)}>
      <Top steps={steps} at={at} back="learn" />
      {step.card ? (
        <Card
          key={at}
          card={step.card}
          first={starts ? START.look : undefined}
          onNext={next}
          onBack={at && steps[at - 1]!.card ? () => setAt(at - 1) : undefined}
        />
      ) : step.task ? (
        <TaskView key={at} task={step.task} help={step.help!} intro={starts ? START[stage] : undefined} onDone={answered} />
      ) : (
        <AtHome text={u.real} onDone={finish} />
      )}
    </Full>
  );
}

/** Ten questions from the whole class. It can be tried any time and as often as the child likes. */
function Test({ lv }: { lv: number }) {
  const cls = CLASSES[lv]!;
  const [tasks] = useState(() => {
    const from = some(
      cls.units.filter(u => u.id !== 's-write'),
      TEST_Q,
    );
    const had = new Set<string>();
    return Array.from({ length: TEST_Q }, (_, i) => {
      const u = from[i % from.length]!;
      return { skill: u.skill, ...cook([some(u.ask, 1)[0]!], had)[0]! };
    });
  });
  const [at, setAt] = useState(-1);
  const right = useRef(0);
  const [end, setEnd] = useState<{ right: number; passed: boolean; prize: Prize | null } | null>(null);
  const name = lineOf(cls.name);
  if (end) {
    const up = end.passed ? CLASSES[lv + 1] : undefined;
    const title = !end.passed ? t('Good try!') : up ? t('Welcome to {cls}!', { cls: lineOf(up.name) }) : t('You finished every class!');
    return (
      <Full className={'le c-' + (up ?? cls).id} label={title}>
        <End
          pic={end.passed ? 'assets/rooms/fame.webp' : 'assets/rooms/practice.webp'}
          title={title}
          prize={end.prize}
          buttons={
            <>
              <button className="btn pri lg" onClick={() => go('learn')}>
                {t('My class')}
              </button>
              {!end.passed && (
                <button className="btn lg" onClick={() => open('exam-' + cls.id)}>
                  {t('Try again')}
                </button>
              )}
            </>
          }
        >
          <p>
            {t('{n} of {m} right.', { n: end.right, m: TEST_Q })}{' '}
            {!end.passed && t('{n} right opens the next class. You can try as often as you like.', { n: TEST_PASS })}
          </p>
        </End>
      </Full>
    );
  }
  if (at < 0)
    return (
      <Full className={'le c-' + cls.id} label={t('Class test')}>
        <header className="le-top">
          <button className="fx-round" onClick={() => go('learn')} aria-label={t('My class')}>
            <Icon name="arrow" size={22} className="flip" />
          </button>
          <Rest />
        </header>
        <div className="le-look home">
          <img src="assets/img/pip-teach.webp" alt="" width={300} height={300} draggable={false} />
          <h1>{t('{cls}: show what you know', { cls: name })}</h1>
          <p>{t('Ten questions. No clock. You can take a break any time.')}</p>
          <nav className="le-keys">
            <button className="btn pri lg" onClick={() => setAt(0)}>
              {t('Start')}
            </button>
          </nav>
        </div>
      </Full>
    );
  const q = tasks[at]!;
  return (
    <Full className={'le c-' + cls.id} label={t('Class test')}>
      <header className="le-top">
        <button className="fx-round" onClick={() => go('learn')} aria-label={t('My class')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <p className="le-bar" role="img" aria-label={t('{n} of {m}', { n: at + 1, m: TEST_Q })}>
          {tasks.map((_, i) => (
            <i key={i} className={i < at ? 'was' : i === at ? 'on' : ''} />
          ))}
        </p>
        <Rest />
      </header>
      <TaskView
        key={at}
        task={q.task}
        help="none"
        onDone={ok => {
          recordAnswer(q.skill, ok, true);
          if (ok) right.current++;
          if (at + 1 < TEST_Q) return setAt(at + 1);
          setEnd({ right: right.current, ...finishTest(lv, right.current) });
        }}
      />
    </Full>
  );
}

/** arg: "exam" or "exam-seed" for a class test, or "cu-" and the id of a lesson. Homework may open a lesson early. */
export function open(arg: string): void {
  if (arg.startsWith('exam')) {
    const lv = CLASSES.findIndex(c => c.id === arg.slice(5));
    return mountPage(<Test key={Math.random()} lv={lv >= 0 ? Math.min(lv, course().lv) : course().lv} />);
  }
  const f = find(arg.replace(/^cu-/, ''));
  if (!f) return go('learn');
  voiceFor(`learn-${f.u.id}`);
  mountPage(<Lesson key={f.u.id} u={f.u} lv={f.lv} />);
}
