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
import { feel } from '../calm/bridge';
import { startCalm } from '../rooms/Rooms';
import { ANIMALS, PETS, many, nameOf } from './animals';
import { asked } from './brain';
import { type Ear, hasEars, listen } from './ears';
import { openLibrary } from './library';
import { MemoryList } from './MemoryList';
import { type Act, HELP, QUIET } from '../hurt/matter';
import { HelpNumbers } from '../hurt/Numbers';
import { WhereHurts } from '../hurt/WhereHurts';
import { answer, appLang, begin, forget, kidNow, pipSays, secret, send, setTask, showHelp, tellAbout, type Turn, useTalk } from './session';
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

/** what the child can tap below Pip's words */
interface Pick {
  key: string;
  text: string;
  /** what is sent; the same as the text when it is not there */
  say?: string;
  img?: string;
  dot?: string;
  act?: Act;
}
const picks = (list: Choice[]): Pick[] =>
  list.map((c, i) => ({ key: i + c.text, text: c.text, img: c.img ?? (c.pic && `assets/things/${c.pic}.webp`), dot: c.dot, act: c.act }));
const TOLD = {
  sent: 'I have told your family.',
  again: 'I have told your family.',
  later: 'I will tell your family when the internet is back.',
  here: 'I have left a note for your family.',
} as const;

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
    [open, setOpen] = useState<'' | 'menu' | 'talk' | 'memory' | 'where'>(''),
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
    // what is for the child only does not wait on the screen for somebody else
    return () => {
      if (secret()) forget();
    };
  }, []);
  const greeting = firstName() ? t('Hi {name}! What shall we do?', { name: firstName() }) : t('Hi! What shall we do?');
  // said at the start of every talk: this is a program and nobody is typing
  const what = t('I am a computer program. I can be wrong.');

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
      if (last.matter && QUIET.has(last.matter)) return;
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
  const reply = (x: Pick) => {
    if (!x.act) return say(x.say ?? x.text, x.text);
    if (busy) return;
    quiet();
    chime(1);
    void answer(x.act, x.text);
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
      const six = ANIMALS.filter(x => PETS.includes(x.id))
        .sort(() => Math.random() - 0.5)
        .slice(0, 6);
      return setOwn(
        six.map(x => ({
          key: x.id,
          text: nameOf(x, l),
          img: `assets/things/${x.id}.webp`,
          say: [`Tell me about ${many(x, 0)}`, `Ceritakan tentang ${nameOf(x, 1)}`, `说说${nameOf(x, 2)}`][l]!,
        })),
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

  /* writing and deleting again and again can be frustrating. It counts a little */
  const keys = useRef<{ at: number; del: boolean }[]>([]);
  const typed = (del: boolean) => {
    const at = performance.now();
    keys.current = [...keys.current.filter(x => at - x.at < 30_000), { at, del }];
    if (keys.current.length >= 8 && keys.current.filter(x => x.del).length / keys.current.length > 0.45) feel('keys', 0.1);
  };

  const level = kidNow().level,
    tiles = ORDER[level]!.map(id => TILES.find(x => x.id === id)!),
    face: Mood = ear ? 'listen' : busy ? 'think' : mood,
    calmNow = last?.kind === 'calm' || last?.kind === 'worry',
    // the page with the phone numbers: nothing else, and a way to make it go away quickly
    helps = !!last?.matter && HELP.has(last.matter),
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
        {helps && (
          <button
            className="pi-hide"
            onClick={() => {
              quiet();
              forget();
              setOwn(null);
              setMood('idle');
            }}
          >
            {t('Hide this talk')}
          </button>
        )}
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
        {!helps && (
          <button className="fx-round" onClick={() => setOpen('menu')} aria-label={t('More')} aria-haspopup="dialog">
            <Icon name="dots" size={20} />
          </button>
        )}
      </header>

      <div className={'pi-stage' + (first ? ' first' : '') + (last?.matter ? ' matter' : '')}>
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
                {!pip && <small className="pi-kept">{what}</small>}
                {pip?.kept && last === pip && <small className="pi-kept">{t('I will remember: {x}', { x: pip.kept })}</small>}
                {pip?.told && last === pip && (
                  <small className="pi-told">
                    <Icon name="check" size={16} />
                    {t(TOLD[pip.told])}
                  </small>
                )}
                <button
                  className="pi-hear"
                  onClick={() =>
                    readOut(
                      pip?.t ?? `${greeting} ${what}`,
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
                <div
                  className={cards ? (list.length === 4 ? 'pi-cards four' : 'pi-cards') : 'pi-list'}
                  style={{ '--n': list.length } as CSSProperties}
                >
                  {list.map((x, i) => (
                    <button key={x.key} className={lit === i ? 'lit' : undefined} onClick={() => reply(x)}>
                      {x.img && <img src={x.img} alt="" draggable={false} />}
                      {x.dot && <i style={{ background: x.dot }} />}
                      <b>{x.text}</b>
                    </button>
                  ))}
                </div>
              )}
              {helps && <HelpNumbers />}
              {!first && !list.length && !helps && (
                <div className="pi-next">
                  {last?.nowhere && (
                    <button className="pi-tell" onClick={() => setOpen('where')}>
                      <Icon name="hand" size={18} />
                      {t('Where does it hurt?')}
                    </button>
                  )}
                  {last?.offer === 'help' && (
                    <button className="pi-tell" onClick={showHelp}>
                      <Icon name="heart" size={18} />
                      {t('Who can help me?')}
                    </button>
                  )}
                  {last?.offer && last.offer !== 'help' && (
                    <button
                      className="pi-tell"
                      onClick={() => void tellAbout(last.offer as Exclude<typeof last.offer, 'help' | undefined>)}
                    >
                      <Icon name="bell" size={18} />
                      {t('Tell my family')}
                    </button>
                  )}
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
      {open === 'where' && (
        <Dialog label={t('Where does it hurt?')} onClose={() => setOpen('')}>
          <WhereHurts />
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
