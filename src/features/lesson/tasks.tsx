/* The hands-on parts of a lesson. Everything works with a tap; nothing is timed and nothing needs dragging. */
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { GLY } from '../../app/create/strokes.js';
import { sfxPop } from '../../app/sound/effects.js';
import { child, chime, language } from '../kit/app';
import { t } from '../kit/i18n';
import { Icon } from '../kit/ui';
import { type Line, lineOf, read, stopSay } from '../kit/voice';
import { clipOf, pictureOf, signLang } from '../signs/library';
import { fill, mix, numbers } from './make';
import { numberWord, spoken } from './numbers';
import { Cash, Clock, COINS_AND_NOTES, Many, moneyName, seen, Show, split, thingUrl, Words } from './Show';
import type { Opt, T3, Task, Txt } from './types';

/** full: the hint comes early. some: after a try. none: the class test. */
export type Help = 'full' | 'some' | 'none';
type Of<K extends Task['k']> = Extract<Task, { k: K }>;
interface Part<K extends Task['k']> {
  task: Of<K>;
  /** point at the right answer */
  glow: boolean;
  over: boolean;
  /** the answer that is being read out right now */
  lit: number;
  miss: (why?: Txt) => void;
  win: (...said: (Txt | undefined)[]) => void;
}
const L = (): 0 | 1 | 2 => ({ en: 0, ms: 1, zh: 2 })[language()] as 0 | 1 | 2;
/** the way a text is read out: sums and prices in words; English stays English */
const aloud = (x: Txt): Line => {
  const s = lineOf(x);
  if (typeof x !== 'string') return [spoken(s, L()), spoken(s, L()), spoken(s, L())];
  if (/^\d+$/.test(x) && +x <= 20) return numberWord(+x);
  return /^[\d\s+−=?.,RMsen]+$/.test(x) ? [spoken(x, 0), spoken(x, 1), spoken(x, 2)] : spoken(x, 0);
};
const nameOf = (o: Opt): string => lineOf(o.say ?? o.text ?? '');
const voiceOn = (): boolean => !!child()?.prefs?.voice;
const hearsLittle = (): boolean => child()?.comm === 'sign';

function Choice(props: { o: Opt; onClick: () => void; state?: 'yes' | 'no' | 'glow' | 'lit' | ''; className?: string; badge?: ReactNode }) {
  const { o, state } = props,
    text = o.text === undefined ? '' : lineOf(o.text);
  return (
    <button
      className={
        'le-opt' +
        (seen(o) ? ' pic' : text.length < 4 ? ' big' : '') +
        (state ? ' ' + state : '') +
        (props.className ? ' ' + props.className : '')
      }
      onClick={props.onClick}
      disabled={state === 'no'}
      aria-label={nameOf(o) || undefined}
    >
      <Show o={o} words={false} />
      {text && <b>{text}</b>}
      {state === 'yes' && (
        <i className="le-tick">
          <Icon name="check" size={18} />
        </i>
      )}
      {props.badge}
    </button>
  );
}

const cols = (n: number): React.CSSProperties => ({ ['--n' as string]: n });
/** a long word does not fit under three pictures side by side on a phone */
const wordy = (list: Opt[]): string => (list.some(o => o.text !== undefined && /[A-Za-z]{9}/.test(lineOf(o.text))) ? ' wordy' : '');
const isNumber = (o: Opt): boolean => typeof o.text === 'string' && /^\d+$/.test(o.text);
function Choose({ task, glow, over, lit, miss, win }: Part<'pick'>) {
  const [order] = useState(() => {
    const all = task.opts.map((o, i) => ({ o, i }));
    return all.every(x => isNumber(x.o)) ? all.sort((a, b) => +(a.o.text as string) - +(b.o.text as string)) : mix(all);
  });
  const [not, setNot] = useState<number[]>([]);
  const pics = task.opts.every(seen),
    short = task.opts.every(o => !seen(o) && lineOf(o.text ?? '').length < 8);
  return (
    <div
      className={'le-opts' + (pics ? ' pics n' + order.length + wordy(task.opts) : short ? ' short' : '')}
      style={cols(order.length)}
      role="group"
    >
      {order.map(({ o, i }, k) => (
        <Choice
          key={i}
          o={o}
          state={over && i === 0 ? 'yes' : not.includes(i) || over ? 'no' : glow && i === 0 ? 'glow' : lit === k ? 'lit' : ''}
          onClick={() => {
            if (over) return;
            if (i === 0) return win(o.say ?? o.text);
            setNot([...not, i]);
            miss();
          }}
        />
      ))}
    </div>
  );
}
/** the answers of a "pick" in the order they are shown is not known outside, so reading them follows the buttons on the page */
const buttons = (box: HTMLElement | null): HTMLButtonElement[] => [...(box?.querySelectorAll<HTMLButtonElement>('.le-opts .le-opt') ?? [])];

function HowMany({ n, glow, over, miss, win, lo = 1, hi = 20 }: { n: number; lo?: number; hi?: number } & Answer) {
  const [opts] = useState(() => numbers(n, lo, hi).sort((a, b) => +(a.text as string) - +(b.text as string)));
  const [not, setNot] = useState<string[]>([]);
  return (
    <div className="le-opts short" role="group" aria-label={t('How many?')}>
      {opts.map(o => {
        const x = o.text as string,
          right = +x === n;
        return (
          <Choice
            key={x}
            o={o}
            state={over && right ? 'yes' : not.includes(x) || over ? 'no' : glow && right ? 'glow' : ''}
            onClick={() => {
              if (over) return;
              if (right) return win(numberWord(n));
              setNot([...not, x]);
              miss();
            }}
          />
        );
      })}
    </div>
  );
}
type Answer = Pick<Part<'count'>, 'glow' | 'over' | 'miss' | 'win'>;

function Count({ task, ...p }: Part<'count'>) {
  const [on, setOn] = useState<number[]>([]);
  const all = on.length === task.n;
  return (
    <>
      <div className={'le-field' + (task.n > 10 ? ' lots' : task.n === 4 ? ' few four' : task.n < 5 ? ' few' : '')}>
        {Array.from({ length: task.n }, (_, i) => {
          const at = on.indexOf(i);
          return (
            <button
              key={i}
              className={'le-item' + (at >= 0 ? ' on' : '')}
              aria-label={at >= 0 ? String(at + 1) : t('Count this one')}
              aria-pressed={at >= 0}
              onClick={() => {
                if (at >= 0) return;
                setOn([...on, i]);
                chime(Math.min(on.length + 1, 8));
                if (voiceOn()) read([numberWord(on.length + 1)]);
              }}
            >
              <img src={thingUrl(task.pic)} alt="" width={220} height={220} draggable={false} />
              {at >= 0 && <i>{at + 1}</i>}
            </button>
          );
        })}
      </div>
      {all ? (
        <HowMany n={task.n} {...p} />
      ) : (
        <p className="le-tip">{on.length ? t('Keep going until every one has a number.') : t('Tap them one by one.')}</p>
      )}
    </>
  );
}

function Give({ task, glow, over, miss, win }: Part<'give'>) {
  const [given, setGiven] = useState<number[]>([]);
  const n = given.length;
  const Item = ({ i }: { i: number }) => (
    <button
      className="le-item"
      disabled={over}
      aria-label={given.includes(i) ? t('Take it back') : t('Give this one')}
      onClick={() => {
        sfxPop();
        const now = given.includes(i) ? given.filter(x => x !== i) : [...given, i];
        setGiven(now);
        if (voiceOn()) read([numberWord(now.length)]);
      }}
    >
      <img src={thingUrl(task.pic)} alt="" width={220} height={220} draggable={false} />
    </button>
  );
  return (
    <>
      <div className="le-pip">
        <img src={`assets/img/pip-${over ? 'cheer' : 'wave'}.webp`} alt="Pip" width={300} height={300} draggable={false} />
        <div className="le-mat" aria-label={t('Pip has {n}', { n })}>
          {given.map(i => (
            <Item key={i} i={i} />
          ))}
          {glow && Array.from({ length: Math.max(0, task.n - n) }, (_, i) => <span key={'e' + i} className="le-place" />)}
        </div>
        <b className="le-num">{n}</b>
      </div>
      <div className="le-field">
        {Array.from({ length: task.of }, (_, i) => i)
          .filter(i => !given.includes(i))
          .map(i => (
            <Item key={i} i={i} />
          ))}
      </div>
      {!over && (
        <button
          className={'btn pri lg le-ready' + (glow && n === task.n ? ' glow' : '')}
          disabled={!n}
          onClick={() =>
            n === task.n
              ? win(numberWord(n))
              : miss(
                  fill(
                    n < task.n
                      ? [
                          'That is {a}. Pip asked for {b}. Give some more.',
                          'Itu {a}. Pip minta {b}. Beri lagi.',
                          '现在是{a}个，Pip要{b}个，再给一些。',
                        ]
                      : [
                          'That is {a}. Pip asked for {b}. Take some back.',
                          'Itu {a}. Pip minta {b}. Ambil semula sedikit.',
                          '现在是{a}个，Pip要{b}个，拿回一些。',
                        ],
                    { a: String(n), b: String(task.n) },
                  ),
                )
          }
        >
          {t('Ready')}
        </button>
      )}
    </>
  );
}

function Add({ task, ...p }: Part<'add'>) {
  const [one, setOne] = useState(false);
  return (
    <>
      <div className={'le-sum' + (one ? ' one' : '')}>
        <span className="le-plate">
          <Many pic={task.pic} n={one ? task.a + task.b : task.a} />
        </span>
        {!one && (
          <>
            <b aria-hidden="true">+</b>
            <span className="le-plate">
              <Many pic={task.pic} n={task.b} />
            </span>
          </>
        )}
      </div>
      {one ? (
        <HowMany n={task.a + task.b} {...p} />
      ) : (
        <button
          className="btn pri lg le-ready"
          onClick={() => {
            chime(3);
            setOne(true);
          }}
        >
          {t('Put them together')}
        </button>
      )}
    </>
  );
}

function Take({ task, ...p }: Part<'take'>) {
  const [gone, setGone] = useState<number[]>([]);
  const left = task.out - gone.length;
  return (
    <>
      <div className="le-field">
        {Array.from({ length: task.n }, (_, i) => (
          <button
            key={i}
            className={'le-item' + (gone.includes(i) ? ' gone' : '')}
            disabled={!left || gone.includes(i)}
            aria-label={gone.includes(i) ? t('Taken away') : t('Take this one away')}
            onClick={() => {
              sfxPop();
              setGone([...gone, i]);
              if (voiceOn()) read([numberWord(gone.length + 1)]);
            }}
          >
            <img src={thingUrl(task.pic)} alt="" width={220} height={220} draggable={false} />
          </button>
        ))}
      </div>
      {left ? (
        <p className="le-tip">{gone.length ? t('{n} more to take away.', { n: left }) : t('Tap the ones to take away.')}</p>
      ) : (
        <HowMany n={task.n - task.out} lo={0} {...p} />
      )}
    </>
  );
}

function Sort({ task, glow, over, miss, win }: Part<'sort'>) {
  const [at, setAt] = useState(0);
  const [not, setNot] = useState<number[]>([]);
  const [in_, setIn] = useState<number[]>([]);
  const now = task.items[at];
  // each new thing is named when it comes up
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (now && voiceOn() && nameOf(now.o)) return read([aloud(now.o.say ?? now.o.text ?? '')]);
  }, [now]);
  return (
    <>
      <div className="le-now" aria-live="polite">
        {now && (
          <span className="le-card" key={at}>
            <Show o={now.o} />
            {!now.o.text && <span className="fx-sr">{nameOf(now.o)}</span>}
          </span>
        )}
        {over && <img src="assets/img/pip-cheer.webp" alt="" width={300} height={300} className="le-cheer" draggable={false} />}
      </div>
      <div className={'le-bins n' + task.bins.length}>
        {task.bins.map((b, i) => (
          <button
            key={i}
            className={'le-bin' + (now && glow && now.in === i ? ' glow' : '')}
            disabled={over || not.includes(i)}
            aria-label={nameOf(b)}
            onClick={() => {
              if (!now) return;
              if (now.in !== i) {
                setNot([...not, i]);
                return miss();
              }
              chime(2);
              setNot([]);
              setIn([...in_, i]);
              setAt(at + 1);
              if (at + 1 === task.items.length) win();
            }}
          >
            <span className="le-lid">
              <Show o={b} />
            </span>
            <span className="le-in">
              {task.items.map((x, k) =>
                in_[k] === i ? (
                  <span key={k} className={seen(x.o) ? '' : 'w'}>
                    <Show o={x.o} words={!seen(x.o)} />
                  </span>
                ) : null,
              )}
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

function Match({ task, glow, over, miss, win }: Part<'match'>) {
  const [at, setAt] = useState(0);
  const [order] = useState(() => mix(task.pairs.map((_, i) => i)));
  const [not, setNot] = useState<number[]>([]);
  const now = task.pairs[Math.min(at, task.pairs.length - 1)]!;
  return (
    <>
      <div className="le-now" aria-live="polite">
        <span className="le-card" key={at}>
          <Show o={now[0]} />
          {!now[0].text && <span className="fx-sr">{nameOf(now[0])}</span>}
        </span>
      </div>
      <div
        className={
          'le-opts' +
          (now[1].text && !seen(now[1]) ? (lineOf(now[1].text).length < 8 ? ' short' : '') : ' pics n3' + wordy(task.pairs.map(x => x[1])))
        }
        role="group"
      >
        {order.map(i => {
          const o = task.pairs[i]![1],
            done = i < at || over;
          return (
            <Choice
              key={i}
              o={o}
              state={done ? 'yes' : not.includes(i) ? 'no' : glow && i === at ? 'glow' : ''}
              onClick={() => {
                if (done) return;
                if (i !== at) {
                  setNot([...not, i]);
                  return miss();
                }
                chime(2);
                setNot([]);
                if (at + 1 === task.pairs.length) win();
                else {
                  if (voiceOn()) {
                    const nx = task.pairs[at + 1]![0];
                    read([nx.say ?? nx.text ?? '']);
                  }
                  setAt(at + 1);
                }
              }}
            />
          );
        })}
      </div>
    </>
  );
}

function Order({ task, glow, over, miss, win }: Part<'order'>) {
  const [n, setN] = useState(0);
  const [order] = useState(() => {
    let a = mix(task.items.map((_, i) => i));
    while (a.every((x, i) => x === i)) a = mix(a);
    return a;
  });
  const words = !task.items.some(seen),
    short = words && task.items.every(o => lineOf(o.text ?? '').length < 8);
  const tap = (i: number) => {
    if (i !== n) return miss();
    chime(Math.min(n + 1, 8));
    const o = task.items[i]!;
    setN(n + 1);
    if (n + 1 === task.items.length) win();
    else if (voiceOn()) read([o.say ?? o.text ?? '']);
  };
  const rest = order.filter(i => i >= n);
  // sentences: the ones already in order move to the top of the same list
  if (words && !short)
    return (
      <ol className="le-list">
        {[...task.items.slice(0, n).map((_, i) => i), ...rest].map(i => (
          <li key={i}>
            <button className={i < n ? 'on' : glow && i === n ? 'glow' : ''} disabled={i < n} onClick={() => tap(i)}>
              <i>{i < n ? i + 1 : ''}</i>
              {nameOf(task.items[i]!)}
            </button>
          </li>
        ))}
      </ol>
    );
  return (
    <>
      <ol className={'le-slots' + (short ? ' short' : '')} style={cols(task.items.length)}>
        {task.items.map((o, i) => (
          <li key={i} className={i < n ? 'on' : i === n && !over ? 'next' : ''}>
            <i aria-hidden="true">{i + 1}</i>
            {i < n && <Show o={o} />}
          </li>
        ))}
      </ol>
      {!over && (
        <div className={'le-opts' + (short ? ' short' : ' pics n4')} style={cols(task.items.length)} role="group">
          {rest.map(i => (
            <Choice key={i} o={task.items[i]!} state={glow && i === n ? 'glow' : ''} onClick={() => tap(i)} />
          ))}
        </div>
      )}
    </>
  );
}

function Build({ task, glow, over, miss, win }: Part<'build'>) {
  const [n, setN] = useState(0);
  const [used, setUsed] = useState<number[]>([]);
  const [chips] = useState(() => {
    const all = [...task.parts, ...(task.extra ?? [])].map((x, i) => ({ x, i }));
    let a = mix(all);
    while (a.slice(0, task.parts.length).every((c, i) => c.x === task.parts[i])) a = mix(all);
    return a;
  });
  const glue = task.join ?? '',
    whole = task.parts.join(glue);
  const next = chips.find(c => !used.includes(c.i) && c.x === task.parts[n]);
  return (
    <>
      <p className={'le-line' + (glue ? ' words' : '')} aria-live="polite">
        {task.parts.map((x, i) => (
          <span key={i} className={i < n ? 'on' : i === n && !over ? 'next' : ''}>
            {i < n ? x : ' '}
          </span>
        ))}
      </p>
      {!over && (
        <div className="le-chips">
          {chips.map(c => (
            <button
              key={c.i}
              className={'le-chip' + (glow && c === next ? ' glow' : '')}
              disabled={used.includes(c.i)}
              onClick={() => {
                if (c.x !== task.parts[n]) return miss();
                chime(Math.min(n + 1, 8));
                setUsed([...used, c.i]);
                setN(n + 1);
                if (n + 1 === task.parts.length) win(whole);
                else if (voiceOn() && glue) read([c.x]);
              }}
            >
              {c.x}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

function Pay({ task, glow, over, miss, win }: Part<'pay'>) {
  const [down, setDown] = useState<number[]>([]);
  const sum = down.reduce((a, b) => a + b, 0),
    need = task.sen - sum;
  const wallet = COINS_AND_NOTES.filter(v => v <= Math.max(task.sen, 100)).slice(0, 5);
  const best = need > 0 ? split(need)[0] : undefined;
  // too much on the counter: the piece to take back lights up
  const back =
    need < 0
      ? Math.max(
          0,
          down.findIndex(v => v <= -need),
        )
      : -1;
  const say = (sen: number): string => (sen % 100 && sen > 100 ? `RM${(sen / 100).toFixed(2)}` : moneyName(sen));
  return (
    <>
      <div className="le-till" aria-label={t('On the counter: {m}', { m: say(sum) })}>
        <div>
          {down.map((v, i) => (
            <button
              key={i}
              className={glow && i === back ? 'glow' : ''}
              disabled={over}
              aria-label={t('Take back {m}', { m: moneyName(v) })}
              onClick={() => setDown(down.filter((_, k) => k !== i))}
            >
              <Cash sen={v} />
            </button>
          ))}
        </div>
        <b className="le-num">{sum ? say(sum) : 'RM0'}</b>
      </div>
      {!over && (
        <>
          <div className="le-wallet">
            {wallet.map(v => (
              <button
                key={v}
                className={glow && v === best ? 'glow' : ''}
                aria-label={moneyName(v)}
                onClick={() => {
                  sfxPop();
                  setDown([...down, v].sort((a, b) => b - a));
                }}
              >
                <Cash sen={v} />
              </button>
            ))}
          </div>
          <button
            className={'btn pri lg le-ready' + (glow && !need ? ' glow' : '')}
            disabled={!sum}
            onClick={() =>
              !need
                ? win(say(task.sen))
                : miss(
                    need > 0
                      ? fill(['You need {m} more.', 'Kamu perlu {m} lagi.', '还差{m}。'], { m: say(need) })
                      : fill(
                          [
                            'That is {m} too much. Tap the money to take it back.',
                            'Itu lebih {m}. Tekan wang untuk ambil semula.',
                            '多了{m}，点一下钱就能拿回来。',
                          ],
                          { m: say(-need) },
                        ),
                  )
            }
          >
            {t('Pay')}
          </button>
        </>
      )}
    </>
  );
}

function SetClock({ task, glow, over, miss, win }: Part<'clock'>) {
  const [h, setH] = useState(() => (task.h === 12 ? 3 : 12));
  const [half, setHalf] = useState(false);
  const want = !!task.half;
  return (
    <div className="le-timer">
      <Clock h={h} half={half} onHour={over ? undefined : setH} glow={glow && h !== task.h ? task.h : undefined} />
      {!over && (
        <div>
          <p className="le-tip">{t('Tap a number to move the short hand.')}</p>
          <div className="le-hands" role="radiogroup" aria-label={t('The long hand')}>
            <button role="radio" aria-checked={!half} className={glow && !want ? 'glow' : ''} onClick={() => setHalf(false)}>
              {t('o’clock')}
            </button>
            <button role="radio" aria-checked={half} className={glow && want ? 'glow' : ''} onClick={() => setHalf(true)}>
              {t('half past')}
            </button>
          </div>
          <button
            className="btn pri lg le-ready"
            onClick={() =>
              h === task.h && half === want
                ? win()
                : miss(
                    h !== task.h
                      ? fill(
                          [
                            'Tap the number {n}. The short hand shows the hour.',
                            'Tekan nombor {n}. Jarum pendek menunjukkan jam.',
                            '点数字{n}，短针指小时。',
                          ],
                          { n: String(task.h) },
                        )
                      : want
                        ? [
                            'At half past, the long hand points down. Tap “half past”.',
                            'Pada setengah jam, jarum panjang ke bawah. Tekan “setengah”.',
                            '半点时长针朝下，点“半”。',
                          ]
                        : [
                            'At o’clock, the long hand points up. Tap “o’clock”.',
                            'Pada jam tepat, jarum panjang ke atas. Tekan “tepat”.',
                            '整点时长针朝上，点“整”。',
                          ],
                  )
            }
          >
            {t('Ready')}
          </button>
        </div>
      )}
    </div>
  );
}

function Find({ task, glow, over, miss, win }: Part<'find'>) {
  const [got, setGot] = useState<number[]>([]);
  const [not, setNot] = useState<number[]>([]);
  const all = task.items.filter(x => x.ok).length;
  return (
    <>
      <div className={'le-opts pics n3 find' + wordy(task.items.map(x => x.o))} role="group">
        {task.items.map((x, i) => (
          <Choice
            key={i}
            o={x.o}
            state={got.includes(i) ? 'yes' : not.includes(i) || over ? 'no' : glow && x.ok ? 'glow' : ''}
            onClick={() => {
              if (over || got.includes(i)) return;
              if (!x.ok) {
                setNot([...not, i]);
                return miss();
              }
              chime(got.length + 1);
              setGot([...got, i]);
              if (got.length + 1 === all) win();
            }}
          />
        ))}
      </div>
      {!over && (
        <p className="le-tip" role="status">
          {t('{n} of {m} found', { n: got.length, m: all })}
        </p>
      )}
    </>
  );
}

/** points along a line, close together */
function along(line: number[][]): [number, number][] {
  const out: [number, number][] = [];
  line.forEach(([x, y], i) => {
    const [px, py] = line[i - 1] ?? [x!, y!],
      n = Math.max(1, Math.round(Math.hypot(x! - px!, y! - py!) / 0.02));
    for (let k = i ? 1 : 0; k <= (i ? n : 0); k++) out.push([(px! + ((x! - px!) * k) / n) * 100, (py! + ((y! - py!) * k) / n) * 100]);
  });
  return out;
}
const pts = (list: [number, number][]): string => list.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ');

/** A letter to trace. The ball stays on the path, so the letter always comes out right. */
function Trace({ task, over, win }: Part<'trace'>) {
  const [lines] = useState(() => ((GLY as Record<string, number[][][]>)[task.ch] ?? []).map(along));
  const [at, setAt] = useState<[number, number]>([0, 0]);
  const svg = useRef<SVGSVGElement>(null);
  const [k, i] = at,
    line = lines[k] ?? [];
  const go = (to: number) => {
    if (over) return;
    if (to < line.length - 2) return setAt([k, to]);
    chime(k + 2);
    if (k + 1 < lines.length) return setAt([k + 1, 0]);
    setAt([lines.length, 0]);
    win(task.ch);
  };
  const move = (e: React.PointerEvent) => {
    if (over || !(e.buttons || e.pointerType === 'touch')) return;
    const r = svg.current!.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * 116 - 8,
      y = ((e.clientY - r.top) / r.height) * 116 - 8;
    let best = -1,
      near = 13;
    for (let j = i; j < Math.min(line.length, i + 9); j++) {
      const d = Math.hypot(line[j]![0] - x, line[j]![1] - y);
      if (d <= near) {
        near = d;
        best = j;
      }
    }
    if (best > i) go(best);
  };
  const ball = line[i],
    ahead = line[Math.min(i + 5, line.length - 1)];
  return (
    <svg
      ref={svg}
      className="le-trace"
      viewBox="-8 -8 116 116"
      role="slider"
      tabIndex={0}
      aria-label={lineOf(task.q)}
      aria-valuemin={0}
      aria-valuemax={lines.length}
      aria-valuenow={k}
      onPointerDown={e => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onKeyDown={e => {
        if (!e.key.startsWith('Arrow') && e.key !== ' ') return;
        e.preventDefault();
        go(i + 2);
      }}
    >
      {lines.map((l, j) => (
        <polyline key={j} points={pts(l)} className="way" />
      ))}
      {lines.map((l, j) => (j < k ? <polyline key={j} points={pts(l)} className="ink" /> : null))}
      {ball && i > 0 && <polyline points={pts(line.slice(0, i + 1))} className="ink" />}
      {ball && <polyline points={pts(line)} className="dots" />}
      {ball && ahead && (
        <g
          transform={`translate(${ball[0]} ${ball[1]}) rotate(${(Math.atan2(ahead[1] - ball[1], ahead[0] - ball[0]) * 180) / Math.PI})`}
          className="ball"
        >
          <circle r="9" />
          <path d="M-3.4-4.6 3.8 0-3.4 4.6" />
        </g>
      )}
    </svg>
  );
}

const PRAISE: T3[] = [
  ['Yes, that is right!', 'Ya, betul!', '对了！'],
  ['You did it!', 'Kamu berjaya!', '你做到了！'],
  ['Well done!', 'Syabas!', '做得好！'],
  ['Good thinking!', 'Bagus fikiran kamu!', '想得好！'],
];
const LOOK_AGAIN: T3 = ['Not that one. Look again.', 'Bukan yang itu. Tengok lagi.', '不是那个，再看一看。'];
const YELLOW: T3 = ['Look for the yellow light.', 'Cari cahaya kuning.', '找一找黄色的光。'];
/** With several steps in one task, one slip is still a good answer. */
const slips = (k: Task['k']): number => (['sort', 'match', 'order', 'build', 'find', 'pay', 'give'].includes(k) ? 1 : 0);

/** One task: the question, something to look at, something to do, and a line of help. */
export function TaskView(props: { task: Task; help: Help; intro?: Line; onDone: (firstTry: boolean) => void }) {
  const { task, help, intro, onDone } = props;
  const [misses, setMisses] = useState(0);
  const [hints, setHints] = useState(0);
  const [over, setOver] = useState(false);
  const [note, setNote] = useState<{ text: Txt; good?: boolean } | null>(null);
  const [lit, setLit] = useState(-1);
  const quiet = useRef<() => void>(stopSay);
  const box = useRef<HTMLDivElement>(null),
    next = useRef<HTMLButtonElement>(null);
  const shown = task.show?.text !== undefined && task.show.pic !== 'row' ? task.show.text : undefined;
  /* what the child should read alone is not read out before the first try */
  const alone =
    typeof shown === 'string' &&
    (shown.length < 3 || (task.hint !== undefined && lineOf(task.hint) === shown) || lineOf(task.q).includes(shown));
  const lines: Line[] = [aloud(task.q), ...(shown !== undefined && !alone ? [aloud(shown)] : [])];

  const start = useRef(() => undefined as (() => void) | undefined);
  useEffect(() => {
    start.current = () => {
      if (!voiceOn()) return;
      let go = true,
        stop: () => void = () => undefined;
      const opts = task.k === 'pick' && task.opts.every(o => !seen(o) && typeof o.text === 'object') ? buttons(box.current) : [];
      const one = (i: number) => {
        if (!go || i >= opts.length) return setLit(-1);
        setLit(i);
        stop = read([[0, 1, 2].map(() => opts[i]!.textContent ?? '') as unknown as T3], () => one(i + 1));
      };
      stop = read(intro ? [intro, ...lines] : lines, () => one(0));
      return () => {
        go = false;
        setLit(-1);
        stop();
      };
    };
  });
  useEffect(() => {
    const stop = start.current();
    quiet.current = stop ?? stopSay;
    return () => quiet.current();
  }, [task]);
  useEffect(() => {
    if (over) next.current?.focus({ preventScroll: true });
  }, [over]);

  const miss = (why?: Txt) => {
    quiet.current();
    const n = misses + 1;
    setMisses(n);
    const text = why ?? (help !== 'none' && task.hint ? task.hint : LOOK_AGAIN);
    setNote({ text });
    sfxPop();
    if (voiceOn()) quiet.current = read([aloud(text)]);
  };
  const win = (...said: (Txt | undefined)[]) => {
    if (over) return;
    quiet.current();
    const text = PRAISE[Math.floor(Math.random() * PRAISE.length)]!;
    setOver(true);
    setNote({ text, good: true });
    chime(4, true);
    if (voiceOn()) quiet.current = read([text, ...said.filter((x): x is Txt => x !== undefined).map(aloud)]);
  };
  /* asking for a hint brings the words first, then a light on the right answer */
  const shownBy = hints > (task.hint ? 1 : 0);
  const hint = () => {
    quiet.current();
    const text = hints || !task.hint ? YELLOW : task.hint;
    setHints(hints + 1);
    setNote({ text });
    quiet.current = read([aloud(text)], undefined, true);
  };
  const part = { glow: !over && (shownBy || misses >= (help === 'full' ? 1 : 2)), over, miss, win, lit };
  const show = task.show,
    side = !!show && seen(show);
  return (
    <div className={'le-task k-' + task.k + (side ? ' side' : '')} ref={box}>
      <h2 className="qtext">{lineOf(task.q)}</h2>
      {show && (
        <div className={'le-show' + (show.film || show.scene ? ' wide' : '')}>
          <Show o={show} words={!side || show.pic === 'row'} />
          {side && show.pic !== 'row' && show.text !== undefined && (
            <span className="le-words">
              <Words text={lineOf(show.text)} />
            </span>
          )}
        </div>
      )}
      <div className="le-do">
        {task.k === 'pick' ? (
          <Choose task={task} {...part} />
        ) : task.k === 'count' ? (
          <Count task={task} {...part} />
        ) : task.k === 'give' ? (
          <Give task={task} {...part} />
        ) : task.k === 'add' ? (
          <Add task={task} {...part} />
        ) : task.k === 'take' ? (
          <Take task={task} {...part} />
        ) : task.k === 'sort' ? (
          <Sort task={task} {...part} />
        ) : task.k === 'match' ? (
          <Match task={task} {...part} />
        ) : task.k === 'order' ? (
          <Order task={task} {...part} />
        ) : task.k === 'build' ? (
          <Build task={task} {...part} />
        ) : task.k === 'pay' ? (
          <Pay task={task} {...part} />
        ) : task.k === 'clock' ? (
          <SetClock task={task} {...part} />
        ) : task.k === 'trace' ? (
          <Trace task={task} {...part} />
        ) : (
          <Find task={task} {...part} />
        )}
      </div>
      {!over && (
        <div className="row le-help">
          <button
            className="btn sm ghost"
            onClick={() => (quiet.current = read([...lines, ...(alone && misses ? [aloud(shown!)] : [])], undefined, true))}
          >
            <Icon name="vol" size={16} /> {t('Hear it')}
          </button>
          <button className="btn sm ghost" onClick={hint}>
            <span aria-hidden="true">💡</span> {t('Hint')}
          </button>
        </div>
      )}
      <div role="status">
        {note && !note.good && (
          <div className="qx hint">
            <p>{lineOf(note.text)}</p>
          </div>
        )}
        {note?.good && (
          <div className="fb le-good">
            <strong>{lineOf(note.text)}</strong>
            {hearsLittle() && (
              <video
                className="le-sign"
                src={clipOf(signLang(), 'good')}
                poster={pictureOf(signLang(), 'good')}
                autoPlay
                muted
                loop
                playsInline
                role="img"
                aria-label={t('The hand sign for “good”')}
              />
            )}
            <button ref={next} className="btn pri le-next" onClick={() => onDone(misses <= slips(task.k) && !shownBy)}>
              {t('Next')} <Icon name="arrow" size={17} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
