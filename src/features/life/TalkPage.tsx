/* Small talks with Kai. The child picks what to say or do and sees how Kai feels about it. */
import { type ReactElement, useEffect, useRef, useState } from 'react';
import { growDone, growMark } from '../../app/grow/marks.js';
import { chime, child, firstName, go, recordAnswer } from '../kit/app';
import { t } from '../kit/i18n';
import { Full, Head, Icon } from '../kit/ui';
import { lineOf, read, stopSay, tell } from '../kit/voice';
import { End, Rest } from '../lesson/parts';
import '../lesson/lesson.css';
import { mix } from '../lesson/make';
import { type Mood, nameOfChoice, type Reply, START, type Talk, talk, TALKS } from './data';
import './life.css';
import { Tile } from './LifePage';
import { Steps } from './Steps';
import './strings';

/** Puts in the child's name and the first thing the child loves. */
function fill(text: string): string {
  const love = nameOfChoice('interests', ((child()?.interests as string[] | undefined) ?? [])[0] ?? 'animals');
  return text.replace('{me}', firstName() || t('me')).replace('{int}', love ? lineOf(love).toLowerCase() : '');
}
const words = (r: Reply): string => (r.does ? fill(lineOf(r.text)) : `“${fill(lineOf(r.text))}”`);

function List() {
  return (
    <div className="wrap rm">
      <Head title={t('Let us talk')} back="room-calm">
        {t('Learn how to start, then talk with Kai.')}
      </Head>
      <div className="rm-doors four">
        <Tile
          pic={'scenes/' + START.pic}
          name={lineOf(START.name)}
          done={growDone('talk', START.id) as boolean}
          onClick={() => go('learn-grow-talk-start')}
        />
        {TALKS.map(x => (
          <Tile
            key={x.id}
            pic={'scenes/' + x.pic}
            name={lineOf(x.name)}
            done={growDone('talk', x.id) as boolean}
            onClick={() => go('learn-grow-talk-' + x.id)}
          />
        ))}
        <Tile pic="rooms/talk" name={t('Things I can say')} onClick={() => go('talk-chat')} />
      </div>
    </div>
  );
}

function Chat({ x }: { x: Talk }) {
  const [at, setAt] = useState(0),
    [order, setOrder] = useState(() => mix([0, 1, 2])),
    [no, setNo] = useState<number[]>([]),
    [yes, setYes] = useState<Reply | null>(null),
    [mood, setMood] = useState<Mood>('happy'),
    [why, setWhy] = useState(''),
    [lit, setLit] = useState(-1);
  const stop = useRef<() => void>(stopSay),
    next = useRef<HTMLButtonElement>(null);
  const turn = x.turns[at];

  /** Reads what Kai says, then each answer while it lights up. */
  const readAll = (asked: boolean) => {
    if (!turn) return;
    stop.current();
    let off = false,
      quiet: () => void = stopSay;
    const lines = order.map(i => turn.replies[i]!);
    const step = (k: number) => {
      if (off) return;
      setLit(k);
      const line = lines[k];
      if (line) quiet = tell(fill(lineOf(line.text)), () => step(k + 1));
      else setLit(-1);
    };
    quiet = asked ? read([turn.kai], () => step(0), true) : tell(fill(lineOf(turn.kai)), () => step(0));
    stop.current = () => {
      off = true;
      setLit(-1);
      quiet();
    };
  };
  useEffect(() => {
    if (child()?.prefs?.voice) readAll(false);
    return () => stop.current();
    // a new turn is read once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [at]);
  useEffect(() => {
    if (yes) next.current?.focus({ preventScroll: true });
  }, [yes]);

  if (!turn) {
    const all = [START.id, ...TALKS.map(y => y.id)],
      more = all[all.indexOf(x.id) + 1];
    return (
      <Full className="le lf" label={t('You did it!')}>
        <End
          pic={`assets/scenes/${x.pic}.webp`}
          title={t('You did it!')}
          buttons={
            <>
              <button className="btn pri lg" onClick={() => go('learn-grow-talk' + (more ? '-' + more : ''))}>
                {more ? t('Next talk') : t('All talks')}
              </button>
              {more && (
                <button className="btn lg" onClick={() => go('learn-grow-talk')}>
                  {t('All talks')}
                </button>
              )}
            </>
          }
        >
          <p>{t('Try it with someone at home today.')}</p>
        </End>
      </Full>
    );
  }
  const kai = (
    <img key={mood} src={`assets/faces/panda-${mood}.webp`} alt={t('Kai looks {how}', { how: t(mood) })} width={300} height={300} />
  );
  const answer = (i: number) => {
    const r = turn.replies[i]!;
    stop.current();
    recordAnswer('talk', !!r.ok);
    setMood(r.mood);
    setWhy(lineOf(r.why));
    if (r.ok) {
      chime(4);
      setYes(r);
    } else setNo([...no, i]);
    if (child()?.prefs?.voice) stop.current = read([r.why]);
  };
  const go2 = () => {
    if (at + 1 === x.turns.length) growMark('talk', x.id, 5);
    setAt(at + 1);
    setOrder(mix([0, 1, 2]));
    setNo([]);
    setYes(null);
    setMood('happy');
    setWhy('');
  };
  return (
    <Full className="le lf" label={lineOf(x.name)}>
      <header className="le-top">
        <button className="fx-round" onClick={() => go('learn-grow-talk')} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <p className="le-bar lf-bar" role="img" aria-label={t('{n} of {m}', { n: at + 1, m: x.turns.length })}>
          {x.turns.map((_, i) => (
            <i key={i} className={i < at ? 'was' : i === at ? 'on' : ''} />
          ))}
        </p>
        <Rest />
      </header>
      <div className="lf-talk">
        <img className="lf-scene" src={`assets/scenes/${x.pic}.webp`} alt="" width={640} height={480} draggable={false} />
        <div className={'lf-kai' + (turn.tells ? ' tells' : '')}>
          {!turn.tells && kai}
          <p>
            {fill(lineOf(turn.kai))}
            <button className="le-hear" onClick={() => readAll(true)} aria-label={t('Hear it again')}>
              <Icon name="vol" size={22} />
            </button>
          </p>
        </div>
        {yes ? (
          <div className="lf-mine">{words(yes)}</div>
        ) : (
          <div className="lf-say">
            {order.map((i, k) => (
              <button key={i} className={lit === k ? 'lit' : ''} disabled={no.includes(i)} onClick={() => answer(i)}>
                <Icon name={turn.replies[i]!.does ? 'hand' : 'chat'} size={24} />
                {words(turn.replies[i]!)}
              </button>
            ))}
          </div>
        )}
        <div className="le-foot" aria-live="polite">
          {turn.tells && why && kai}
          {why && <p className={yes ? 'good' : ''}>{why}</p>}
          {yes && (
            <button ref={next} className="btn pri" onClick={go2}>
              {t('Next')} <Icon name="arrow" size={20} />
            </button>
          )}
        </div>
      </div>
    </Full>
  );
}

export function talkPage(id: string): ReactElement {
  if (id === START.id)
    return (
      <Steps
        key="start"
        r={START}
        back="learn-grow-talk"
        more={t('Talk with Kai')}
        onEnd={() => {
          growMark('talk', START.id, 5);
        }}
      />
    );
  const x = talk(id);
  return x ? <Chat key={id} x={x} /> : <List />;
}
