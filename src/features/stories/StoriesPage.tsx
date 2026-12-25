import { useEffect, useMemo, useRef, useState } from 'react';
import { nfyAdd } from '../../app/care/alerts.js';
import { growDone, growMark } from '../../app/grow/marks.js';
import { child, chime, go, recordAnswer, save, sayIfOn, store, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Full, Head, Icon, Tabs } from '../kit/ui';
import { stopSay, voiceFor } from '../kit/voice';
import { Book } from './Book';
import { FEELINGS, type Feeling, type Shelf, STORIES, type Story, storyOf, teller } from './data';

const LIST = 'learn-make-story';
const SHELVES: Shelf[] = ['book', 'life', 'feel'];
const isShelf = (x: string): x is Shelf => (SHELVES as string[]).includes(x);
const seen = (s: Story): boolean => !!(s.kind === 'feel' ? growDone('emo', s.id) : growDone('mk', 'story' + s.id));

function Shelves({ first }: { first: Shelf }) {
  const [on, setOn] = useState(first);
  return (
    <div className="wrap st-list">
      <Head title={t('Stories')} back="room-learn">
        {t('Pick a story. The pictures move.')}
      </Head>
      <Tabs
        label={t('Stories')}
        value={on}
        onChange={k => {
          setOn(k);
          store.set('ll.shelf', k);
        }}
        options={[
          { id: 'book', label: t('Picture books') },
          { id: 'life', label: t('Friends and school') },
          { id: 'feel', label: t('Feelings') },
        ]}
      />
      <div className="st-cards">
        {STORIES.filter(s => s.kind === on).map(s => (
          <button key={s.id} className="st-card" onClick={() => go(`${LIST}-${s.id}`)}>
            <img src={`films/books/${s.pages[0]!.film}.webp`} alt="" width={576} height={375} loading="lazy" draggable={false} />
            <b>{teller(s)(s.name)}</b>
            {seen(s) && (
              <i className="fx-tick" role="img" aria-label={t('Done')}>
                <Icon name="check" size={16} />
              </i>
            )}
          </button>
        ))}
      </div>
    </div>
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

/** One question with three answers. A wrong answer shows the page again, and that answer steps aside. */
function Question(props: {
  q: string;
  skill: string;
  back: string;
  choices: Choice[];
  not: string[];
  onRight: () => void;
  onWrong: (id: string) => void;
}) {
  const { q, choices, not } = props;
  const right = choices[0]!.id;
  const [order] = useState(() => mix(choices));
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
    recordAnswer(props.skill, id === right);
    if (id !== right) return props.onWrong(id);
    setOk(true);
    chime(3, true);
    sayIfOn(t('Yes! You listened well.'));
    wait.current = window.setTimeout(props.onRight, 2200);
  };
  return (
    <Full className="st ask" label={t('Question time')}>
      <header className="st-top">
        <button className="fx-round" onClick={() => go(props.back)} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
      </header>
      <div className="st-q">
        <h1>{q}</h1>
        <div className={choices[0]!.face ? 'st-faces' : 'st-opts'}>
          {order.map(c => {
            const yes = ok && c.id === right;
            return (
              <button
                key={c.id}
                className={'st-opt' + (yes ? ' yes' : '')}
                disabled={not.includes(c.id) || (ok && !yes)}
                onClick={() => pick(c.id)}
              >
                {c.face && <img src={`assets/faces/${c.face}.webp`} alt="" width={256} height={256} draggable={false} />}
                <span>{c.text}</span>
                {yes && !c.face && <Icon name="check" size={24} />}
              </button>
            );
          })}
        </div>
        <p className="st-say" role="status">
          {ok ? t('Yes! You listened well.') : not.length ? t('Let us look again.') : ''}
        </p>
      </div>
    </Full>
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

type Stage = 'read' | 'feel' | 'feel-look' | 'ask' | 'ask-look' | 'end';

function Tale({ s }: { s: Story }) {
  const tell = useMemo(() => teller(s), [s]);
  const leaves = useMemo(() => s.pages.map(p => ({ film: p.film, text: tell(p.text) })), [s, tell]);
  const [stage, setStage] = useState<Stage>('read');
  const [not, setNot] = useState<string[]>([]);
  const [first, setFirst] = useState(false);
  const title = tell(s.name),
    shelf = `${LIST}-${s.kind}`;
  const next = (to: Stage) => {
    setNot([]);
    setStage(to);
  };
  const finish = () => {
    const isFirst = !!(s.kind === 'feel' ? growMark('emo', s.id, 5) : growMark('mk', 'story' + s.id, 4));
    touchDay();
    if (isFirst) nfyAdd('story', t('{name} finished "{title}".', { name: child()?.name ?? '', title }));
    save();
    setFirst(isFirst);
    setStage('end');
  };
  if (stage === 'read') return <Book key="read" title={title} leaves={leaves} back={shelf} onEnd={() => next(s.feel ? 'feel' : 'ask')} />;
  if (stage === 'feel-look' || stage === 'ask-look') {
    const from = stage === 'feel-look' ? 2 : s.ask.see;
    return (
      <Book
        key={stage}
        title={title}
        leaves={leaves}
        back={shelf}
        from={from}
        only
        onEnd={() => setStage(stage === 'feel-look' ? 'feel' : 'ask')}
      />
    );
  }
  if (stage === 'feel' && s.feel)
    return (
      <Question
        key={'feel' + not.length}
        q={tell(['How does {A} feel?', 'Apa perasaan {A}?', '{A}有什么感受？'])}
        skill="feel"
        back={shelf}
        choices={[s.feel, ...FAR[s.feel]].map(f => ({ id: f, text: tell(FEELINGS[f]), face: `${s.who ?? 'bear'}-${f}` }))}
        not={not}
        onRight={() => next('ask')}
        onWrong={id => {
          setNot([...not, id]);
          setStage('feel-look');
        }}
      />
    );
  if (stage === 'ask')
    return (
      <Question
        key={'ask' + not.length}
        q={tell(s.ask.q)}
        skill={s.feel ? 'feel' : 'know'}
        back={shelf}
        choices={s.ask.opts.map((o, i) => ({ id: String(i), text: tell(o) }))}
        not={not}
        onRight={finish}
        onWrong={id => {
          setNot([...not, id]);
          setStage('ask-look');
        }}
      />
    );
  const last = s.pages.at(-1)!.film;
  return (
    <Full className="st end" label={t('The end')}>
      <div className="st-book">
        <article className="st-page">
          <video src={`films/books/${last}.mp4`} poster={`films/books/${last}.webp`} className="st-art" autoPlay loop muted playsInline />
          <h1>{t('The end')}</h1>
          <p>
            {title} {first && <b>{s.kind === 'feel' ? '+5 ★' : '+4 ★'}</b>}
          </p>
        </article>
      </div>
      <nav className="st-keys">
        <button className="btn pri lg" onClick={() => go(shelf)}>
          {t('Another story')}
        </button>
        <button className="btn lg" onClick={() => next('read')}>
          {t('Read it again')}
        </button>
      </nav>
    </Full>
  );
}

/** arg: "" or the name of a shelf for the list, or the id of a story */
export function open(arg: string): void {
  const s = arg ? storyOf(arg) : undefined;
  if (s) voiceFor(`story-${s.id}`);
  const kept = store.get<string>('ll.shelf', 'book');
  const first = isShelf(arg) ? arg : isShelf(kept) ? kept : 'book';
  mountPage(s ? <Tale key={s.id} s={s} /> : <Shelves key={first} first={first} />);
}
