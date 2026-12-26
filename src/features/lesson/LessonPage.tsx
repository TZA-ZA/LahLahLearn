/* One lesson: warm up, look, together, your turn, at home. The same five steps every time, one thing on the screen. */
import { useEffect, useRef, useState } from 'react';
import { child, go, recordAnswer, store, todayStr } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Icon } from '../kit/ui';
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
import { AtHome, Card, cook, End, Frame, short, type Stage, STAGES, START, Top } from './parts';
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

  const name = lineOf(u.name);
  if (end) {
    const nx = nextIn(lv);
    return (
      <Frame back="learn" name={t('My lessons')} label={t('Lesson done!')}>
        <End
          title={t('Lesson done!')}
          buttons={
            <>
              <button className="btn pri lg" onClick={() => go(end.chest || !nx ? 'learn' : 'learn-cu-' + nx.id)}>
                {end.chest ? t('Open my treasure chest') : nx ? t('Next lesson') : t('My lessons')} <Icon name="arrow" size={18} />
              </button>
              <button className="btn" onClick={() => go('dashboard')}>
                {t('Now I choose')}
              </button>
            </>
          }
        />
      </Frame>
    );
  }
  return (
    <Frame back="learn" name={t('My lessons')} label={name}>
      <Top name={`${name} · ${t(STAGES[stage])}`} at={at} of={steps.length} />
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
    </Frame>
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
  const [at, setAt] = useState(0);
  const right = useRef(0);
  const [end, setEnd] = useState<{ right: number; passed: boolean; prize: Prize | null } | null>(null);
  const name = t('{cls}: class test', { cls: lineOf(cls.name) });
  if (end) {
    const up = end.passed ? CLASSES[lv + 1] : undefined;
    const title = !end.passed ? t('Good try!') : up ? t('Welcome to {cls}!', { cls: lineOf(up.name) }) : t('You finished every class!');
    return (
      <Frame back="learn" name={t('My lessons')} label={title}>
        <End
          title={title}
          prize={end.prize}
          buttons={
            <>
              <button className="btn pri lg" onClick={() => go('learn')}>
                {t('My lessons')}
              </button>
              {!end.passed && (
                <button className="btn" onClick={() => open('exam-' + cls.id)}>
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
      </Frame>
    );
  }
  const q = tasks[at]!;
  return (
    <Frame back="learn" name={t('My lessons')} label={name}>
      <Top name={name} at={at} of={TEST_Q} />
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
    </Frame>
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
