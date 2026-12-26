/* Stories: numbered cards on the chalkboard page, the page-turning book, and a small question at the end. */
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { nfyAdd } from '../../app/care/alerts.js';
import { starTxt } from '../../app/family/stars.js';
import { growDone, growMark } from '../../app/grow/marks.js';
import { backPage, coverPage, flipBook, wordPage } from '../../app/stories/book.js';
import { child, chime, go, recordAnswer, save, sayIfOn, store, touchDay } from '../kit/app';
import { BackRow, Board, INK, nextOf, Tickets, type Ticket } from '../kit/board';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Icon, useBusy } from '../kit/ui';
import { stopSay, voiceFor } from '../kit/voice';
import { FEELINGS, type Feeling, STORIES, type Story, storyOf, teller } from './data';
import './stories.css';
import './strings';

const LIST = 'learn-make-story',
  FEEL = 'learn-grow-emo',
  KEEP = 'll.stories';
const seen = (s: Story): boolean => !!(s.kind === 'feel' ? growDone('emo', s.id) : growDone('mk', 'story' + s.id));
/** Stories about feelings have a list of their own. */
const homeOf = (s: Story): string => (s.kind === 'feel' ? FEEL : LIST);
const COVERS = ['#3f8f63', '#d9783f', '#2f7fb0', '#c4577f', '#6a59c4', '#9a7a14'];
const colour = (s: Story): string => COVERS[STORIES.indexOf(s) % COVERS.length]!;

function List({ feelings }: { feelings: boolean }) {
  const list: Ticket[] = STORIES.filter(s => (s.kind === 'feel') === feelings).map(s => ({
    id: s.id,
    name: teller(s)(s.name),
    sub: `${t('Story')} · ${s.feel && feelings ? teller(s)(FEELINGS[s.feel]).toLowerCase() : t('{n} pages', { n: s.pages.length })}`,
    done: seen(s),
    to: `${LIST}-${s.id}`,
  }));
  return (
    <Board
      title={feelings ? t('Feelings in real life') : t('Stories')}
      over={feelings ? t('Feelings and life') : t('Make and move')}
      sub={
        feelings ? t('Watch a short story. Say how the person feels. Pick what they can do.') : t('Read along. Pip reads each page to you.')
      }
      ink={feelings ? INK.sun : INK.green}
      back="learn"
      done={list.filter(x => x.done).length}
      total={list.length}
      start={nextOf(list)?.to}
    >
      <Tickets list={list} />
    </Board>
  );
}

/** The same answers in a new order each time a question comes up. */
const mix = <T,>(list: T[]): T[] =>
  list
    .map(x => ({ x, r: Math.random() }))
    .sort((a, b) => a.r - b.r)
    .map(o => o.x);

interface Choice {
  id: string;
  text: string;
  face?: string;
}

/** One question with three answers. A wrong answer steps aside, and the page of the story that helps comes back. */
function Question(props: {
  q: string;
  skill: string;
  choices: Choice[];
  look: { film: string; text: string };
  done?: ReactNode;
  onRight: () => void;
}) {
  const { q, skill, choices, look, done, onRight } = props;
  const right = choices[0]!.id;
  const [order] = useState(() => mix(choices));
  const [not, setNot] = useState<string[]>([]);
  const [ok, setOk] = useState(false);
  const wait = useRef(0);
  useEffect(() => {
    sayIfOn(q);
    return () => {
      window.clearTimeout(wait.current);
      stopSay();
    };
  }, [q]);
  const pick = (id: string) => {
    if (ok) return;
    recordAnswer(skill, id === right);
    if (id !== right) {
      setNot([...not, id]);
      return sayIfOn(look.text);
    }
    setOk(true);
    chime(3, true);
    sayIfOn(t('Yes! You listened well.'));
    wait.current = window.setTimeout(onRight, done ? 0 : 1900);
  };
  return (
    <div className="card stack st-q">
      <h3>{q}</h3>
      <div className={choices[0]!.face ? 'gr-faces' : 'gr-opts'}>
        {order.map(c => (
          <button
            key={c.id}
            className={(c.face ? 'gr-face' : 'qopt') + (ok && c.id === right ? ' right' : not.includes(c.id) ? ' soft' : '')}
            disabled={ok || not.includes(c.id)}
            onClick={() => pick(c.id)}
          >
            {c.face && <img src={`assets/faces/${c.face}.webp`} alt="" width={256} height={256} draggable={false} />}
            <span>{c.text}</span>
          </button>
        ))}
      </div>
      {!!not.length && !ok && (
        <div className="fb st-look">
          <video
            src={`films/books/${look.film}.mp4`}
            poster={`films/books/${look.film}.webp`}
            autoPlay
            loop
            muted
            playsInline
            aria-hidden="true"
          />
          <div>
            <strong>{t('Think about the story. Try another.')}</strong>
            <p>{look.text}</p>
          </div>
        </div>
      )}
      <div role="status">
        {ok && (
          <div className="fb">
            <strong>{t('Yes! You listened well.')}</strong>
            {done}
          </div>
        )}
      </div>
    </div>
  );
}

/** Two other feelings that are not close to the right one, so the faces can be told apart. */
const FAR: Record<Feeling, [Feeling, Feeling]> = {
  happy: ['sad', 'angry'],
  sad: ['happy', 'angry'],
  angry: ['happy', 'sad'],
  scared: ['happy', 'proud'],
  excited: ['sad', 'angry'],
  worried: ['happy', 'proud'],
  lonely: ['excited', 'angry'],
  frustrated: ['happy', 'scared'],
  proud: ['sad', 'scared'],
  tired: ['excited', 'angry'],
};

/** The book itself is drawn by src/app/stories/book.js. */
function Pages({ s, onEnd }: { s: Story; onEnd: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    const say = teller(s),
      c = colour(s);
    const film = (id: string) => (live: boolean) =>
      `<div class="bk-art">${live ? `<video src="films/books/${id}.mp4" poster="films/books/${id}.webp" muted loop playsinline aria-hidden="true"></video>` : `<img src="films/books/${id}.webp" alt="">`}</div>`;
    return flipBook(host.current!, {
      title: say(s.name),
      films: true,
      pages: [
        coverPage(film(s.pages[0]!.film)(false), t('Story'), say(s.name), c),
        ...s.pages.map((p, i) => wordPage(film(p.film), say(p.text), i)),
        backPage('Now answer one little question.', c),
      ],
      read: store.get<{ read?: boolean }>(KEEP, {}).read,
      onRead: (read: boolean) => store.set(KEEP, { read }),
      onBack: () => go(homeOf(s)),
      endLabel: t('Answer the question'),
      onEnd: () => end.current(),
    }) as () => void;
  }, [s]);
  return <div ref={host} />;
}

function Tale({ s }: { s: Story }) {
  useBusy();
  const tell = useMemo(() => teller(s), [s]);
  const [stage, setStage] = useState<'read' | 'feel' | 'ask'>('read');
  const [first, setFirst] = useState(false);
  const title = tell(s.name),
    shelf = STORIES.filter(x => (x.kind === 'feel') === (s.kind === 'feel')),
    next = shelf[(shelf.indexOf(s) + 1) % shelf.length]!;
  const to = (x: 'feel' | 'ask') => {
    setStage(x);
    window.scrollTo(0, 0);
  };
  if (stage === 'read') return <Pages s={s} onEnd={() => to(s.feel ? 'feel' : 'ask')} />;
  const page = (i: number) => ({ film: s.pages[i]!.film, text: tell(s.pages[i]!.text) });
  const finish = () => {
    const isFirst = !!(s.kind === 'feel' ? growMark('emo', s.id, 5) : growMark('mk', 'story' + s.id, 4));
    touchDay();
    if (isFirst) nfyAdd('story', t('{name} finished "{title}".', { name: child()?.name ?? '', title }));
    save();
    setFirst(isFirst);
  };
  return (
    <div className="wrap stack st-ask">
      <BackRow to={homeOf(s)}>
        <h2>{title}</h2>
      </BackRow>
      {stage === 'feel' && s.feel ? (
        <Question
          key="feel"
          q={tell(['How does {A} feel?', 'Apa perasaan {A}?', '{A}有什么感受？'])}
          skill="feel"
          choices={[s.feel, ...FAR[s.feel]].map(f => ({ id: f, text: tell(FEELINGS[f]), face: `${s.who ?? 'bear'}-${f}` }))}
          look={page(2)}
          onRight={() => to('ask')}
        />
      ) : (
        <Question
          key="ask"
          q={tell(s.ask.q)}
          skill={s.feel ? 'feel' : 'know'}
          choices={s.ask.opts.map((o, i) => ({ id: String(i), text: tell(o) }))}
          look={page(s.ask.see)}
          onRight={finish}
          done={
            <>
              {first && <span>{starTxt() as string}</span>}
              <div className="row">
                <button className="btn pri" onClick={() => go(`${LIST}-${next.id}`)}>
                  {t('Next')} <Icon name="arrow" size={17} />
                </button>
                <button className="btn" onClick={() => go(homeOf(s))}>
                  {t('All stories')}
                </button>
              </div>
            </>
          }
        />
      )}
    </div>
  );
}

/** arg: "" for the list, "feel" for the stories about feelings, or the id of a story */
export function open(arg: string): void {
  const s = arg ? storyOf(arg) : undefined;
  if (s) voiceFor(`story-${s.id}`);
  mountPage(s ? <Tale key={s.id} s={s} /> : <List key={arg} feelings={arg === 'feel'} />);
}
