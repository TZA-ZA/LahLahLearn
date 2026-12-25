/* Talking with Pip: his answer in a big bubble, a few things to tap, and one line to type or speak. */
import { type CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { fmt } from '../../app/core/dom.js';
import { STUDY, setStudyRefresh } from '../../app/pip/config.js';
import { studyBegin, studyReset, studyTotal, studyUI } from '../../app/pip/focus.js';
import { child, chime, firstName, go, REDUCED, store } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Dialog, Full, Icon } from '../kit/ui';
import { pipTell, stopSay, tell } from '../kit/voice';
import { startCalm } from '../rooms/Rooms';
import { nudge } from '../watch/bridge';
import { animalById, many, nameOf } from './animals';
import { asked } from './brain';
import { type Ear, hasEars, listen } from './ears';
import { openLibrary } from './library';
import { MemoryList } from './MemoryList';
import { appLang, begin, kidNow, pipSays, send, setTask, type Turn, useTalk } from './session';
import type { Choice } from './types';
import './pip.css';
import './strings';

type Mood = 'idle' | 'talk' | 'think' | 'listen' | 'cheer' | 'calm';
const STILL: Record<Mood, string> = { idle: 'hello', talk: 'hello', think: 'teach', listen: 'hello', cheer: 'cheer', calm: 'calm' };

function Pip({ mood }: { mood: Mood }) {
  // all six films are fetched once, so a change of mood does not blink
  useEffect(() => {
    if (REDUCED) return;
    const keep = (['talk', 'think', 'idle', 'cheer', 'calm', 'listen'] as Mood[]).map(m => {
      const i = new Image();
      i.src = `assets/pip/pip-${m}.webp`;
      return i;
    });
    return () => keep.forEach(i => i.removeAttribute('src'));
  }, []);
  return (
    <img
      className="pi-pip"
      src={REDUCED ? `assets/img/pip-${STILL[mood]}.webp` : `assets/pip/pip-${mood}.webp`}
      alt=""
      width={440}
      height={440}
      draggable={false}
    />
  );
}

interface Tile {
  id: string;
  pic: string;
  name: string;
}
const TILES: Tile[] = [
  { id: 'why', pic: 'look', name: 'Ask why' },
  { id: 'story', pic: 'stories', name: 'Story' },
  { id: 'quiz', pic: 'practice', name: 'Quiz' },
  { id: 'riddle', pic: 'memory', name: 'Riddle' },
  { id: 'animals', pic: 'ani', name: 'Animals' },
  { id: 'feelings', pic: 'feelings', name: 'Feelings' },
  { id: 'sums', pic: 'num', name: 'Numbers' },
  { id: 'homework', pic: 'write', name: 'Homework' },
];
/** the youngest see six, the others all eight; a phone always shows six */
const ORDER: string[][] = [
  ['animals', 'story', 'quiz', 'feelings', 'riddle', 'sums', 'why', 'homework'],
  ['why', 'story', 'quiz', 'riddle', 'feelings', 'homework', 'animals', 'sums'],
  ['why', 'quiz', 'riddle', 'homework', 'story', 'feelings', 'sums', 'animals'],
];
const FEEL: [string, string][] = [
  ['happy', 'I am happy'],
  ['sad', 'I am sad'],
  ['angry', 'I am angry'],
  ['scared', 'I am scared'],
  ['worried', 'I am worried'],
  ['tired', 'I am tired'],
];
const PETS = [
  'cat',
  'elephant',
  'whale',
  'bee',
  'octopus',
  'turtle',
  'monkey',
  'butterfly',
  'frog',
  'lion',
  'rabbit',
  'crab',
  'duck',
  'cow',
  'fish',
];

/** what the child can tap below Pip's words */
interface Pick {
  key: string;
  text: string;
  /** what is sent; the same as the text when it is not there */
  say?: string;
  img?: string;
  dot?: string;
}
const picks = (list: Choice[]): Pick[] =>
  list.map((c, i) => ({ key: i + c.text, text: c.text, img: c.pic && `assets/things/${c.pic}.webp`, dot: c.dot }));

function useFocusTimer(): { left: number; on: boolean; paused: boolean; done: boolean } {
  const look = () => ({ left: STUDY.left, on: STUDY.run, paused: STUDY.pause, done: STUDY.done });
  const [s, set] = useState(look);
  useEffect(() => {
    setStudyRefresh(() => set(look()));
    return () => void setStudyRefresh(null);
  }, []);
  return s;
}

function PipPage() {
  const { turns, busy, task } = useTalk(),
    l = appLang(),
    [open, setOpen] = useState<'' | 'menu' | 'talk' | 'memory'>(''),
    [text, setText] = useState(''),
    [own, setOwn] = useState<Pick[] | null>(null),
    [loud, setLoud] = useState(() => store.get('ll.pipVoice', child()?.prefs?.voice !== false)),
    [mood, setMood] = useState<Mood>('idle'),
    [lit, setLit] = useState(-1),
    [ear, setEar] = useState<{ words: string } | null>(null),
    earRef = useRef<Ear | null>(null),
    stopRef = useRef<() => void>(() => undefined),
    inputRef = useRef<HTMLInputElement>(null),
    timer = useFocusTimer();
  const last = turns.at(-1),
    pip = [...turns].reverse().find((x): x is Turn => x.r === 'pip'),
    me = last?.r === 'me' ? last : turns.at(-2)?.r === 'me' ? turns.at(-2) : undefined,
    first = !turns.some(x => x.r === 'me');

  const list: Pick[] = useMemo(() => (own ? own : last?.r === 'pip' && last.choices ? picks(last.choices) : []), [own, last]),
    next = !own && last?.r === 'pip' && !last.choices ? (last.next ?? []) : [];

  // the first words
  useEffect(() => {
    begin();
  }, []);
  const greeting = firstName() ? t('Hi {name}! What shall we do?', { name: firstName() }) : t('Hi! What shall we do?');

  const quiet = useCallback(() => {
    stopRef.current();
    stopRef.current = () => undefined;
    setLit(-1);
  }, []);
  /** Pip reads his words, and then the answers one after another while each lights up */
  const readOut = useCallback(
    (words: string, answers: string[], asked = false) => {
      quiet();
      if (!loud && !asked) return;
      let gone = false,
        stop: () => void = () => undefined;
      const say = (i: number) => {
        if (gone) return;
        setLit(i);
        if (i >= answers.length) {
          setLit(-1);
          setMood('idle');
          return;
        }
        stop = tell(answers[i]!, () => say(i + 1));
      };
      setMood('talk');
      stop = pipTell(words, () => (answers.length ? say(0) : setMood('idle')), asked);
      stopRef.current = () => {
        gone = true;
        stop();
      };
    },
    [loud, quiet],
  );
  useEffect(() => () => (stopRef.current(), stopSay()), []);

  // something new from Pip
  const seen = useRef(0);
  useEffect(() => {
    if (!last || last.r !== 'pip' || last.id === seen.current) return;
    seen.current = last.id;
    if (last.glad) chime(3);
    const calm = last.kind === 'calm' || last.kind === 'worry';
    const id = window.setTimeout(() => {
      setMood(calm ? 'calm' : last.glad ? 'cheer' : 'idle');
      readOut(
        last.t,
        (last.choices ?? []).map(c => c.text),
      );
      if (calm) setMood('calm');
    }, 60);
    return () => window.clearTimeout(id);
  }, [last, readOut]);

  const say = (words: string, shown?: string) => {
    if (busy) return;
    quiet();
    setOwn(null);
    setText('');
    setMood('think');
    void send(words, shown);
  };
  const act = (id: string) => {
    chime(2);
    setTask(id === 'homework' ? 'homework' : null);
    if (id === 'story') return say(t('Tell me a story'));
    if (id === 'quiz') return say(t('Quiz me'));
    if (id === 'riddle') return say(t('Tell me a riddle'));
    if (id === 'sums') return say(t('Give me some sums'));
    if (id === 'homework') {
      pipSays(t('Read me your question, or type it. We will find the answer together.'), { kind: 'talk' });
      if (window.matchMedia('(pointer: fine)').matches) inputRef.current?.focus();
      return;
    }
    if (id === 'feelings') {
      pipSays(t('How do you feel right now?'), { kind: 'talk' });
      return setOwn(FEEL.map(([f, s]) => ({ key: f, text: t(s), img: `assets/faces/tiger-${f}.webp` })));
    }
    if (id === 'animals') {
      pipSays(t('Which animal shall we talk about?'), { kind: 'talk' });
      const six = [...PETS].sort(() => Math.random() - 0.5).slice(0, 6);
      return setOwn(
        six.map(a => {
          const x = animalById(a === 'fish' ? 'fish' : a) ?? animalById('cat')!;
          return {
            key: a,
            text: nameOf(x, l),
            img: `assets/things/${a}.webp`,
            say: [`Tell me about ${many(x, 0)}`, `Ceritakan tentang ${nameOf(x, 1)}`, `说说${nameOf(x, 2)}`][l]!,
          };
        }),
      );
    }
    // four questions out of the books
    void openLibrary().then(lib => {
      const all = lib.pages.filter(
          p =>
            ['sky', 'nature', 'things', 'food', 'body'].includes(p.book) &&
            /^(?:why|how|what|where)\b|^(?:kenapa|macam mana|apa|dari mana)\b|为什么|怎么|什么/.test(p.ask[l][0]!) &&
            !/\b(?:i|my|saya)\b|我/.test(p.ask[l][0]!),
        ),
        four = [...all].sort(() => Math.random() - 0.5).slice(0, 4);
      pipSays(t('Pick one, or ask me something else.'), { kind: 'talk' });
      setOwn(four.map(p => ({ key: p.id, text: asked(p, l) })));
    });
  };
  const submit = () => {
    if (text.trim()) say(text);
  };

  const talkNow = () => {
    if (ear) {
      earRef.current?.stop();
      return;
    }
    quiet();
    setMood('listen');
    setEar({ words: '' });
    earRef.current = listen({
      words: w => setEar({ words: w }),
      done: (w, why) => {
        earRef.current = null;
        setEar(null);
        if (w) say(w);
        else {
          setMood('idle');
          pipSays(
            why === 'blocked'
              ? t('The microphone is off. A grown-up can allow it in the browser.')
              : t('I did not hear you. Press the button and say it again.'),
            { kind: 'talk' },
          );
        }
      },
    });
  };
  useEffect(() => () => earRef.current?.stop(true), []);

  /* many deletes or a long stop in the middle of a sentence are signs of a tired child */
  const keys = useRef<{ at: number; del: boolean }[]>([]);
  const typed = (del: boolean) => {
    const at = performance.now(),
      k = keys.current,
      gap = k.length ? at - k[k.length - 1]!.at : 0;
    k.push({ at, del });
    keys.current = k.filter(x => at - x.at < 30_000);
    if (keys.current.length >= 8 && keys.current.filter(x => x.del).length / keys.current.length > 0.45) nudge('focus');
    if (gap > 14_000 && gap < 180_000 && k.length > 3) nudge('tired');
  };

  const level = kidNow().level,
    tiles = ORDER[level]!.map(id => TILES.find(x => x.id === id)!),
    face: Mood = ear ? 'listen' : busy ? 'think' : mood,
    calmNow = last?.kind === 'calm' || last?.kind === 'worry',
    cards = list.length > 0 && list.every(x => x.img || x.dot);

  return (
    <Full className="pi" label={t('Talk with Pip')}>
      <header className="pi-top">
        <button className="fx-round" onClick={() => go('dashboard')} aria-label={t('Back')}>
          <Icon name="arrow" size={20} />
        </button>
        {(timer.on || timer.done) && (
          <button className="pi-timer" onClick={() => setOpen('menu')}>
            <Icon name="clock" size={16} />
            {timer.done ? t('Well done!') : (timer.paused ? '⏸ ' : '') + fmt(timer.left)}
          </button>
        )}
        <span className="pi-gap" />
        <button
          className="fx-round"
          aria-pressed={loud}
          aria-label={loud ? t('Pip reads out loud') : t('Pip is quiet')}
          onClick={() => {
            store.set('ll.pipVoice', !loud);
            setLoud(!loud);
            if (loud) {
              quiet();
              setMood('idle');
            }
          }}
        >
          <Icon name={loud ? 'vol' : 'volx'} size={20} />
        </button>
        <button className="fx-round" onClick={() => setOpen('menu')} aria-label={t('More')} aria-haspopup="dialog">
          <Icon name="dots" size={20} />
        </button>
      </header>

      <div className={'pi-stage' + (first ? ' first' : '')}>
        <Pip mood={face} />
        <div className="pi-words">
          {me && !first && <p className="pi-me">{me.t}</p>}
          <div
            className={'pi-say' + (busy ? ' wait' : '') + ((pip?.t.length ?? 0) > (l === 2 ? 70 : 170) ? ' long' : '')}
            aria-live="polite"
          >
            {ear ? (
              <p>{ear.words || t('I am listening')}</p>
            ) : busy ? (
              <p className="pi-dots" aria-label={t('Pip is thinking')}>
                <i />
                <i />
                <i />
              </p>
            ) : (
              <>
                <Words text={pip?.t ?? greeting} />
                {pip?.kept && last === pip && <small className="pi-kept">{t('I will remember: {x}', { x: pip.kept })}</small>}
                <button
                  className="pi-hear"
                  onClick={() =>
                    readOut(
                      pip?.t ?? greeting,
                      list.map(x => x.text),
                      true,
                    )
                  }
                  aria-label={t('Hear it')}
                >
                  <Icon name="vol" size={18} />
                </button>
              </>
            )}
          </div>
          {!busy && !ear && (
            <div className="pi-picks">
              {first && !own && (
                <div className="pi-tiles">
                  {tiles.map((x, i) => (
                    <button key={x.id} onClick={() => act(x.id)} className={i > 5 ? 'wide' : undefined}>
                      <img src={`assets/rooms/${x.pic}.webp`} alt="" width={640} height={480} draggable={false} />
                      <b>{t(x.name)}</b>
                    </button>
                  ))}
                </div>
              )}
              {list.length > 0 && (
                <div className={cards ? 'pi-cards' : 'pi-list'} style={{ '--n': list.length } as CSSProperties}>
                  {list.map((x, i) => (
                    <button key={x.key} className={lit === i ? 'lit' : undefined} onClick={() => say(x.say ?? x.text, x.text)}>
                      {x.img && <img src={x.img} alt="" draggable={false} />}
                      {x.dot && <i style={{ background: x.dot }} />}
                      <b>{x.text}</b>
                    </button>
                  ))}
                </div>
              )}
              {!first && !list.length && (
                <div className="pi-next">
                  {calmNow && (
                    <button className="pi-calm" onClick={startCalm}>
                      <Icon name="heart" size={18} />
                      {t('Calm break')}
                    </button>
                  )}
                  {next.slice(0, 3).map(x => (
                    <button key={x} onClick={() => say(x)}>
                      {x}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <form
        className={'pi-bar' + (ear ? ' on' : '')}
        onSubmit={e => {
          e.preventDefault();
          submit();
        }}
      >
        <input
          ref={inputRef}
          value={ear ? ear.words : text}
          readOnly={!!ear}
          onChange={e => setText(e.target.value)}
          onKeyDown={e => typed(e.key === 'Backspace' || e.key === 'Delete')}
          placeholder={task === 'homework' ? t('Your homework question') : t('Ask Pip anything')}
          aria-label={t('Message to Pip')}
          maxLength={400}
          autoComplete="off"
          enterKeyHint="send"
        />
        {text.trim() || !hasEars() ? (
          <button className="pi-go" disabled={busy || !text.trim()} aria-label={t('Send')}>
            <Icon name="arrow" size={24} />
          </button>
        ) : (
          <button
            type="button"
            className={'pi-go mic' + (ear ? ' on' : '')}
            disabled={busy}
            onClick={talkNow}
            aria-label={ear ? t('Stop') : t('Speak to Pip')}
          >
            {ear ? <i className="pi-stop" /> : <Icon name="mic" size={26} />}
          </button>
        )}
      </form>

      {open === 'menu' && (
        <Dialog label={t('More')} onClose={() => setOpen('')}>
          <div className="pi-menu">
            <button
              onClick={() => {
                quiet();
                begin(true);
                setOwn(null);
                setMood('idle');
                setOpen('');
              }}
            >
              <Icon name="spark" size={20} />
              {t('Something new')}
            </button>
            {turns.length > 1 && (
              <button onClick={() => setOpen('talk')}>
                <Icon name="chat" size={20} />
                {t('Our talk so far')}
              </button>
            )}
            <button onClick={() => setOpen('memory')}>
              <Icon name="bookmark" size={20} />
              {t('What Pip remembers')}
            </button>
            {timer.on ? (
              <>
                <button
                  onClick={() => {
                    STUDY.pause = !STUDY.pause;
                    studyUI();
                  }}
                >
                  <Icon name="clock" size={20} />
                  {timer.paused ? t('I am ready again') : t('I need a stretch')}
                </button>
                <button onClick={() => (studyReset(), setOpen(''))}>
                  <Icon name="x" size={20} />
                  {t('Stop the timer')}
                </button>
              </>
            ) : (
              <button onClick={() => (studyBegin(), setOpen(''))}>
                <Icon name="clock" size={20} />
                {t('Work for {n} minutes with Pip', { n: studyTotal() / 60 })}
              </button>
            )}
          </div>
        </Dialog>
      )}
      {open === 'talk' && (
        <Dialog label={t('Our talk so far')} onClose={() => setOpen('')} wide>
          <h2 className="pi-h">{t('Our talk so far')}</h2>
          <ol className="pi-log">
            {turns.map(x => (
              <li key={x.id} className={x.r}>
                {x.t}
              </li>
            ))}
          </ol>
        </Dialog>
      )}
      {open === 'memory' && (
        <Dialog label={t('What Pip remembers')} onClose={() => setOpen('')} wide>
          <h2 className="pi-h">{t('What Pip remembers')}</h2>
          <MemoryList />
        </Dialog>
      )}
    </Full>
  );
}

/** The helper marks the words that matter with two stars. */
function Words({ text }: { text: string }) {
  return (
    <>
      {text.split('\n').map((p, i) => (
        <p key={i}>{p.split(/\*\*(.+?)\*\*/).map((x, j) => (j % 2 ? <b key={j}>{x}</b> : x))}</p>
      ))}
    </>
  );
}

export function open(): void {
  mountPage(<PipPage />);
}
