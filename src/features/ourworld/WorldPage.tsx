/* Our world: pick a picture, look at four cards, answer three questions. The 17 Global Goals are a page of their own. */
import { type ReactNode, useMemo, useRef, useState } from 'react';
import { fromIsl } from '../../app/pip/config.js';
import { jnStopDone } from '../../app/world3d/trail.js';
import { award, child, go, progress, recordAnswer, save, sayIfOn, today, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Full, Head, Icon, Tabs } from '../kit/ui';
import { lineOf } from '../kit/voice';
import '../lesson/lesson.css';
import { Card, End, Rest } from '../lesson/parts';
import { TaskView } from '../lesson/tasks';
import type { T3, Task } from '../lesson/types';
import '../rooms/rooms.css';
import { type Goal, GOALS } from './goals';
import './ourworld.css';
import { Stage } from './Stage';
import './strings';
import { type Art, type Group, GROUPS, type Topic, TOPICS } from './topics';
import { goalQuestions, nameOf, questions } from './words';

const seenIt = (): Record<string, number> => (progress() as unknown as { wd?: Record<string, number> } | null)?.wd ?? {};
/** A finished topic counts as a lesson of the day. */
function finish(id: string, right: number): void {
  const g = progress() as unknown as { wd?: Record<string, number>; lessons: number };
  g.wd ??= {};
  g.wd[id] = Math.max(g.wd[id] ?? 0, right);
  jnStopDone('world-' + id);
  (today() as { lessons: number }).lessons++;
  g.lessons++;
  if (right) award(1);
  touchDay();
  save();
}

function Tile({ art, name, done, n, onClick }: { art: Art; name: string; done?: boolean; n?: number; onClick: () => void }) {
  return (
    <button
      className="rm-door"
      onClick={() => {
        sayIfOn(name);
        onClick();
      }}
      aria-label={(n ? n + ' ' : '') + name + (done ? '. ' + t('Done') : '')}
    >
      <Stage art={art} still />
      {n && <Number_ n={n} />} <b>{name}</b>
      {done && (
        <span className="fx-tick">
          <Icon name="check" size={18} />
        </span>
      )}
    </button>
  );
}
const cover = (x: Topic): Art => x.cards[x.cover ?? 0]!.art;

/** the group a child looked at last stays open */
let open_: Group = 'planet';
function List() {
  const [g, setG] = useState<Group>(open_),
    done = seenIt();
  return (
    <div className="wrap rm gw">
      <Head title={t('Our world')} back={fromIsl ? 'explore-island' : 'room-learn'}>
        {t('What would you like to find out?')}
      </Head>
      <Tabs
        label={t('Topics')}
        value={g}
        options={GROUPS.map(x => ({ id: x.id, label: lineOf(x.name), icon: x.icon }))}
        onChange={x => setG((open_ = x))}
      />
      <div className="rm-doors four">
        {TOPICS.filter(x => x.g === g).map(x => (
          <Tile key={x.id} art={cover(x)} name={nameOf(x)} done={done[x.id] !== undefined} onClick={() => go('world-' + x.id)} />
        ))}
        {g === 'people' && (
          <Tile art={GOALS[12]!.art} name={t('17 goals for the world')} done={done.sdg !== undefined} onClick={() => go('world-sdg')} />
        )}
      </div>
    </div>
  );
}

const Bar = ({ at, all }: { at: number; all: number }) => (
  <p className="le-bar" role="img" aria-label={t('{n} of {m}', { n: at + 1, m: all })}>
    {Array.from({ length: all }, (_, i) => (
      <i key={i} className={i < at ? 'was' : i === at ? 'on' : ''} />
    ))}
  </p>
);
const Top = ({ back, children }: { back: string; children: ReactNode }) => (
  <header className="le-top">
    <button className="fx-round" onClick={() => go(back)} aria-label={t('Back')}>
      <Icon name="arrow" size={22} className="flip" />
    </button>
    {children}
    <Rest />
  </header>
);
const NOW: T3 = ['Now a few questions.', 'Sekarang ada beberapa soalan.', '现在有几个小问题。'];

function Questions(props: { tasks: Task[]; before: number; back: string; label: string; onEnd: (right: number) => void }) {
  const { tasks, before, back, label, onEnd } = props;
  const [at, setAt] = useState(0),
    right = useRef(0);
  return (
    <Full className="le gw-full" label={label}>
      <Top back={back}>
        <Bar at={before + at} all={before + tasks.length} />
      </Top>
      <TaskView
        key={at}
        task={tasks[at]!}
        help="some"
        intro={at ? undefined : NOW}
        onDone={ok => {
          recordAnswer('know', ok, true);
          if (ok) right.current++;
          if (at + 1 < tasks.length) return setAt(at + 1);
          onEnd(right.current);
        }}
      />
    </Full>
  );
}

function TopicView({ x, ask }: { x: Topic; ask: boolean }) {
  const n = x.cards.length,
    tasks = useMemo(() => questions(x), [x]);
  const [at, setAt] = useState(ask ? n : 0),
    [end, setEnd] = useState(false);
  const same = TOPICS.filter(o => o.g === x.g),
    done = seenIt();
  const next = same.find(o => o !== x && done[o.id] === undefined) ?? same[(same.indexOf(x) + 1) % same.length]!;
  if (end)
    return (
      <Full className="le gw-full" label={t('Well done!')}>
        <End
          art={<Stage art={cover(x)} still />}
          title={t('Well done!')}
          buttons={
            <>
              <button className="btn pri lg" onClick={() => go('world-' + next.id)}>
                {nameOf(next)} <Icon name="arrow" size={20} />
              </button>
              <button className="btn lg" onClick={() => go('world')}>
                {t('More topics')}
              </button>
            </>
          }
        />
      </Full>
    );
  if (at >= n)
    return (
      <Questions
        tasks={tasks}
        before={n}
        back="world"
        label={nameOf(x)}
        onEnd={right => {
          finish(x.id, right);
          setEnd(true);
        }}
      />
    );
  const card = x.cards[at]!;
  return (
    <Full className="le gw-full" label={nameOf(x)}>
      <Top back="world">
        <Bar at={at} all={n + tasks.length} />
      </Top>
      <Card
        key={at}
        card={card}
        art={<Stage art={card.art} />}
        first={at ? undefined : x.name}
        onNext={() => setAt(at + 1)}
        onBack={at ? () => setAt(at - 1) : undefined}
      />
    </Full>
  );
}

const Number_ = ({ n }: { n: number }) => <span className={'gw-no c' + (n % 6)}>{n}</span>;
function Goals() {
  return (
    <div className="wrap rm gw">
      <Head title={t('17 goals for the world')} back="world">
        {t('In 2015 all countries agreed on them. They want to reach them by 2030.')}
      </Head>
      <button className="btn pri lg gw-ask" onClick={() => go('world-sdg-quiz')}>
        <Icon name="star" size={20} /> {t('Questions')}
      </button>
      <div className="rm-doors four">
        {GOALS.map(g => (
          <Tile key={g.n} art={g.art} name={nameOf(g)} n={g.n} onClick={() => go('world-sdg-' + g.n)} />
        ))}
      </div>
      <p className="muted small">
        {t('The words, colours and pictures are our own. The official goals and logos belong to the United Nations.')}
      </p>
    </div>
  );
}
const CAN: T3 = ['I can help:', 'Saya boleh bantu:', '我可以帮忙：'];
function GoalView({ g }: { g: Goal }) {
  // one sentence for the voice, two lines on the screen
  const card = useMemo(
    () => ({ text: [0, 1, 2].map(i => g.line[i] + '\n' + CAN[i] + (i === 2 ? '' : ' ') + g.can[i]) as unknown as T3 }),
    [g],
  );
  return (
    <Full className="le gw-full gw-goal" label={nameOf(g)}>
      <Top back="world-sdg">
        <b className="gw-name">
          <Number_ n={g.n} /> {nameOf(g)}
        </b>
      </Top>
      <Card
        card={card}
        art={<Stage art={g.art} />}
        first={g.name}
        onNext={() => go(g.n < GOALS.length ? 'world-sdg-' + (g.n + 1) : 'world-sdg-quiz')}
        onBack={g.n > 1 ? () => go('world-sdg-' + (g.n - 1)) : undefined}
      />
    </Full>
  );
}
function GoalQuiz() {
  const [round, setRound] = useState(0),
    [end, setEnd] = useState(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- a new round is new questions
  const tasks = useMemo(() => goalQuestions(), [round]);
  if (end)
    return (
      <Full className="le gw-full" label={t('Well done!')}>
        <End
          art={<Stage art={GOALS[12]!.art} still />}
          title={t('Well done!')}
          buttons={
            <>
              <button
                className="btn pri lg"
                onClick={() => {
                  setEnd(false);
                  setRound(round + 1);
                }}
              >
                <Icon name="refresh" size={20} /> {t('Again')}
              </button>
              <button className="btn lg" onClick={() => go('world-sdg')}>
                {t('All goals')}
              </button>
            </>
          }
        />
      </Full>
    );
  return (
    <Questions
      key={round}
      tasks={tasks}
      before={0}
      back="world-sdg"
      label={t('17 goals for the world')}
      onEnd={right => {
        finish('sdg', right);
        setEnd(true);
      }}
    />
  );
}

/** arg: a topic, "quiz-<topic>" for its questions, "sdg", "sdg-<number>" or "sdg-quiz" */
export function open(arg: string): void {
  const ask = arg.startsWith('quiz-'),
    x = TOPICS.find(o => o.id === (ask ? arg.slice(5) : arg)),
    g = GOALS.find(o => 'sdg-' + o.n === arg);
  const key = arg + (child()?.kid ?? '');
  if (x) return mountPage(<TopicView key={key} x={x} ask={ask} />);
  if (g) return mountPage(<GoalView key={key} g={g} />);
  if (arg === 'sdg-quiz' || arg === 'quiz-sdg') return mountPage(<GoalQuiz key={key} />);
  mountPage(arg === 'sdg' ? <Goals key={key} /> : <List key={key} />);
}
