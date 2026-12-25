/* Lantern Quest: a walk through a forest at night. Five short tasks, and every one lights a lantern. Nobody can lose:
   after two tries the answer is shown and the lantern is lit all the same. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { buddy } from '../../app/core/buddy.js';
import { clamp } from '../../app/core/dom.js';
import { lvlOf } from '../../app/core/state.js';
import { awardGame } from '../../app/family/stars.js';
import { chime, go, hear, language, progress, REDUCED, recordAnswer, save, sayIfOn, today, touchDay } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import '../kit/screen.css';
import { Icon } from '../kit/ui';
import { nameOf } from '../lesson/units/words';
import type { Level } from '../play3d/rounds';
import './quest.css';
import { hueName, quest, type Round } from './rounds';
import './strings';

const L = { en: 0, ms: 1, zh: 2 } as const;
const NAMES = { pip: 'Pip', cloud: 'Cloud', fox: 'Fox' } as const;
const SKILL: Record<Round['k'], string> = { flies: 'num', letter: 'read', path: 'pat', lamp: 'know', breath: 'att' };
/** the colours in which the five lanterns shine once they are lit */
const LIT = ['red', 'yellow', 'green', 'blue', 'purple'];
/** where the fireflies are, so that none hides another */
const SPOTS = [[14, 24], [44, 8], [74, 26], [28, 60], [58, 52], [86, 66], [8, 70], [44, 82], [70, 86]]; // prettier-ignore

const level = (skill: string): Level => lvlOf(progress()?.mastery[skill] ?? 20) as Level;
const img = (name: string): string => `assets/quest/${name}.webp`;
const title = (s: string): string => s.replace(/^./, c => c.toUpperCase());

interface Words {
  ask: string;
  hint: string;
  why: string;
}
function words(r: Round): Words {
  const l = L[language()];
  switch (r.k) {
    case 'flies':
      return {
        ask: t('How many fireflies are there?'),
        hint: t('Point to each one and count.'),
        why: t('There are {n} fireflies.', { n: r.n }),
      };
    case 'letter':
      return {
        ask: t('Which letter comes first in {word}?', { word: r.word }),
        hint: t('Say it slowly. What do you hear first?'),
        why: t('{word} starts with {letter}.', { word: title(r.word), letter: r.right }),
      };
    case 'path':
      return {
        ask: t('What comes next on the path?'),
        hint: t('Say the path out loud from the start.'),
        why: t('The path repeats. Next comes the {thing}.', { thing: nameOf(r.right)[l] }),
      };
    case 'lamp':
      return {
        ask: t('Tap the {colour} lantern.', { colour: hueName(r.right)[l] }),
        hint: t('Look at every lantern again.'),
        why: t('This one is {colour}.', { colour: hueName(r.right)[l] }),
      };
    default:
      return {
        ask: t('Breathe with the last lantern.'),
        hint: t('It grows: breathe in. It shrinks: breathe out.'),
        why: t('Three slow breaths. Well done!'),
      };
  }
}

function Quest() {
  const [rounds, setRounds] = useState(() => quest(level, language())),
    [at, setAt] = useState(-1),
    [lit, setLit] = useState(0),
    [out, setOut] = useState<string[]>([]),
    [note, setNote] = useState(''),
    [told, setTold] = useState(false),
    nextRef = useRef<HTMLButtonElement>(null),
    who = buddy() as keyof typeof NAMES,
    r = rounds[at],
    w = r && words(r),
    end = at >= rounds.length;

  const finish = useCallback(
    (ok: boolean) => {
      if (!r) return;
      const why = words(r).why;
      recordAnswer(SKILL[r.k], ok, true);
      setTold(true);
      setNote(why);
      setLit(at + 1);
      chime(at + 1);
      sayIfOn(why);
    },
    [at, r],
  );
  useEffect(() => {
    if (told) nextRef.current?.focus({ preventScroll: true });
  }, [told]);

  const pick = (id: string, right: string) => {
    if (told || out.includes(id) || !w) return;
    if (id === right) return finish(out.length === 0);
    const tried = [...out, id];
    setOut(tried);
    if (tried.length >= 2) return finish(false);
    setNote(w.hint);
    sayIfOn(w.hint);
  };
  const step = (n: number, list = rounds) => {
    setAt(n);
    setOut([]);
    setNote('');
    setTold(false);
    const nx = list[n];
    if (nx) sayIfOn(words(nx).ask);
    else {
      const g = progress();
      awardGame(20);
      if (g) g.mastery.att = clamp((g.mastery.att ?? 35) + 1, 5, 99) as number;
      today().games++;
      touchDay();
      save();
      chime(5, true);
    }
  };
  const again = () => {
    const list = quest(level, language());
    setRounds(list);
    setLit(0);
    step(0, list);
  };
  const button = (id: string, right: string, inner: React.ReactNode, label?: string) => (
    <button
      key={id}
      className={told && id === right ? 'yes' : ''}
      aria-label={label}
      disabled={out.includes(id) || (told && id !== right)}
      onClick={() => pick(id, right)}
    >
      {inner}
    </button>
  );

  return (
    <div className={'lq' + (end ? ' home' : '')} style={{ '--lit': lit } as React.CSSProperties}>
      <picture className="lq-bg">
        <source media="(max-aspect-ratio: 4/5)" srcSet={img('tall')} />
        <img src={img('wide')} alt="" />
      </picture>
      <button className="mh-r mh-back lq-back" aria-label={t('Back')} onClick={() => go('room-play')}>
        <Icon name="arrow" size={26} />
      </button>
      <div className="lq-in">
        <section className="mh-card lq-ask">
          <div className="mh-say">
            <h1>{end ? t('The way home is bright!') : w ? w.ask : t('{name} is in the dark forest.', { name: t(NAMES[who]) })}</h1>
            {!w && <p>{end ? t('You lit all five lanterns.') : t('Light five lanterns to find the way home.')}</p>}
            <div aria-live="polite">{note && !told && <p>{note}</p>}</div>
          </div>
          {w && (
            <button className="mh-hear" aria-label={t('Hear it')} onClick={() => hear(w.ask)}>
              <Icon name="vol" size={20} />
            </button>
          )}
        </section>
        <ol className="lq-row" aria-label={t('{n} of 5 lanterns are lit', { n: lit })}>
          {LIT.map((c, k) => (
            <li key={c} className={k < lit ? 'on' : ''}>
              <img src={img('off')} alt="" width={280} height={280} />
              <img src={img(c)} alt="" width={280} height={280} />
            </li>
          ))}
        </ol>
        <div className="lq-mid">
          {r?.k === 'flies' && (
            <div className="lq-flies" role="img" aria-label={told ? w!.why : t('How many fireflies are there?')}>
              {SPOTS.slice(0, r.n).map(([x, y], k) => (
                <img key={k} src={img('firefly')} alt="" style={{ left: x + '%', top: y + '%', animationDelay: k * -0.7 + 's' }} />
              ))}
            </div>
          )}
          {r?.k === 'letter' && (
            <figure className="lq-word">
              <img src={`assets/things/${r.id}.webp`} alt="" width={220} height={220} />
              <figcaption>{r.word}</figcaption>
            </figure>
          )}
          {r?.k === 'path' && (
            <div className="lq-path">
              {[...r.seen, told ? r.right : ''].map((x, k) => (
                <span key={k} className={x ? '' : 'what'}>
                  {x ? <img src={`assets/things/${x}.webp`} alt={nameOf(x)[L[language()]]} width={220} height={220} /> : '?'}
                </span>
              ))}
            </div>
          )}
          {r?.k === 'breath' && <Breaths onDone={() => finish(true)} />}
          {(at < 0 || end) && (
            <img
              className="lq-bud"
              src={`assets/pip/${end && who === 'pip' ? 'pip-cheer' : who + '-idle'}.webp`}
              alt=""
              width={420}
              height={420}
            />
          )}
        </div>
        <div className="lq-foot">
          <div aria-live="polite">{told && <p className="lq-note">{note}</p>}</div>
          {r?.k === 'flies' && !told && <div className="lq-pick">{r.answers.map(n => button(String(n), String(r.n), n))}</div>}
          {r?.k === 'letter' && !told && <div className="lq-pick">{r.answers.map(c => button(c, r.right, c))}</div>}
          {r?.k === 'path' && !told && (
            <div className="lq-pick pics">
              {r.answers.map(x =>
                button(x, r.right, <img src={`assets/things/${x}.webp`} alt="" width={220} height={220} />, nameOf(x)[L[language()]]),
              )}
            </div>
          )}
          {r?.k === 'lamp' && (
            <div className="lq-pick lamps">
              {(told ? [r.right] : r.answers).map(h =>
                button(
                  h,
                  r.right,
                  <img src={img(h)} alt="" width={280} height={280} />,
                  t('{colour} lantern', { colour: hueName(h)[L[language()]] }),
                ),
              )}
            </div>
          )}
          {told && (
            <button className="mh-go" ref={nextRef} onClick={() => step(at + 1)}>
              <span>{t('Next')}</span> <Icon name="arrow" size={22} />
            </button>
          )}
          {at < 0 && (
            <button className="mh-go" data-autofocus onClick={() => step(0)}>
              <span>{t('Start')}</span> <Icon name="arrow" size={22} />
            </button>
          )}
          {end && (
            <div className="lq-end">
              <button className="btn lg" onClick={again}>
                <Icon name="refresh" size={20} /> {t('Again')}
              </button>
              <button className="btn pri lg" data-autofocus onClick={() => go('room-play')}>
                {t('More games')} <Icon name="arrow" size={20} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const IN = 4000,
  OUT = 5000;
/** Three slow breaths. The lantern grows and shrinks; nothing counts down. */
function Breaths({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(0),
    done = useRef(onDone),
    inn = n % 2 === 0;
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (n >= 6) {
      done.current();
      return;
    }
    const id = setTimeout(() => setN(x => x + 1), n % 2 === 0 ? IN : OUT);
    return () => clearTimeout(id);
  }, [n]);
  return (
    <div className="lq-breath" data-way={n < 6 && inn ? 'in' : 'out'}>
      <img src={img('yellow')} alt="" width={280} height={280} style={{ transitionDuration: REDUCED ? '0s' : (inn ? IN : OUT) + 'ms' }} />
      <b aria-live="polite">{n < 6 ? (inn ? t('Breathe in') : t('Breathe out')) : ''}</b>
      <span className="mh-dots" aria-hidden="true">
        {[0, 1, 2].map(k => (
          <i key={k} className={n >= (k + 1) * 2 ? 'on' : k === Math.floor(n / 2) ? 'now' : ''} />
        ))}
      </span>
    </div>
  );
}

export function open(): void {
  mountPage(<Quest />);
}
