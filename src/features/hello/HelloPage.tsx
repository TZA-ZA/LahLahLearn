/* A new child in six short steps. Only the first one is needed. Every answer changes something in the app, and the
   card beside the questions shows what. */
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { OB, saveChild } from '../../app/account/onboarding.js';
import { portalGet } from '../../app/care/portal.js';
import { buddySVG } from '../../app/core/buddy.js';
import { setCareNext } from '../../app/core/router.js';
import { STYLES, styleKey } from '../../app/core/theme.js';
import { ageNow } from '../../app/family/children.js';
import { WAYS, classFor, qCount, readsAloud } from '../../app/family/ways.js';
import { child, chime, go } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Full, Icon, Tabs } from '../kit/ui';
import { lineOf } from '../kit/voice';
import { ABOUT } from '../life/data';
import './hello.css';
import './strings';

type Read = 'pre' | 'letters' | 'words' | 'sent';
type Num = 'pre' | 'five' | 'ten' | 'add';
type Tell = 'speaks' | 'words' | 'cards' | 'point' | 'sign';
interface Answers {
  first: string;
  last: string;
  age: number;
  read: Read;
  num: Num;
  /** 0 Seed, 1 Sprout, 2 Bloom; null while it follows the answers */
  cl: 0 | 1 | 2 | null;
  comm: Tell;
  ways: string[];
  loves: string[];
  prefs: { voice: boolean | null; big: boolean; dys: boolean; calm: boolean; lview: 'simple' | 'full' };
  style: string;
}
const READ: [Read, string][] = [
  ['pre', 'Not yet'],
  ['letters', 'Knows some letters'],
  ['words', 'Reads short words, like cat'],
  ['sent', 'Reads sentences alone'],
];
const COUNT: [Num, string][] = [
  ['pre', 'Not yet'],
  ['five', 'Counts to 5'],
  ['ten', 'Counts to 10 or more'],
  ['add', 'Adds small numbers'],
];
const TELL: [Tell, string][] = [
  ['speaks', 'In sentences'],
  ['words', 'With a few words'],
  ['cards', 'With pictures or a device'],
  ['point', 'By pointing or taking my hand'],
  ['sign', 'With signs'],
];
const CLASS = [
  ['Seed class', 'First words, counting, feelings and my day.'],
  ['Sprout class', 'Sentences, sums to 20, money and time.'],
  ['Bloom class', 'Reading about the world and thinking it through.'],
] as const;
/** settings that are easier to choose among the other things that help */
const PREF = [
  ['voice', 'Hearing it read aloud', 'Pip reads every question.'],
  ['still', 'Nothing that moves', 'Pictures stand still.'],
  ['big', 'Big letters', 'Text is larger everywhere.'],
  ['dys', 'An easy-read font', 'Clearer letters with more space.'],
] as const;
const LOVES = ABOUT.find(x => x.id === 'interests')!;

function answersOf(p: Record<string, unknown> | null): Answers {
  const prefs = (p?.prefs ?? {}) as Partial<Answers['prefs']> & { calm?: boolean };
  return {
    first: ((p?.firstName as string) || (p?.name as string) || '').trim(),
    last: ((p?.lastName as string) || '').trim(),
    age: (p && (ageNow(p) as number | null)) || 0,
    read: (p?.read as Read) ?? 'pre',
    num: (p?.num as Num) ?? 'pre',
    cl: (p?.cl as 0 | 1 | 2) ?? null,
    comm: (p?.comm as Tell) ?? 'words',
    ways: (p?.ways as string[]) ?? [],
    loves: (p?.interests as string[]) ?? [],
    prefs: {
      voice: p ? !!prefs.voice : null,
      big: !!prefs.big,
      dys: !!prefs.dys,
      calm: !!prefs.calm,
      lview: prefs.lview === 'full' ? 'full' : 'simple',
    },
    style: p ? (styleKey() as string) : 'sunmoon',
  };
}
const aloud = (a: Answers): boolean => a.prefs.voice ?? (readsAloud(a) as boolean);
const classOf = (a: Answers): 0 | 1 | 2 => a.cl ?? (classFor(a.read, a.age) as 0 | 1 | 2);

function Choice<K extends string>({ label, value, list, pick }: { label: string; value: K; list: [K, string][]; pick: (k: K) => void }) {
  return (
    <fieldset className="ny-one">
      <legend>{label}</legend>
      {list.map(([id, name]) => (
        <label key={id}>
          <input type="radio" name={label} checked={value === id} onChange={() => pick(id)} />
          <span>{t(name)}</span>
        </label>
      ))}
    </fieldset>
  );
}
function Help({ on, name, line, set }: { on: boolean; name: string; line: string; set: () => void }) {
  return (
    <label className="ny-way">
      <input type="checkbox" checked={on} onChange={set} />
      <span>
        <b>{t(name)}</b>
        <small>{t(line)}</small>
      </span>
    </label>
  );
}

/** A small lesson that looks the way the answers will make it look. */
function Preview({ a, name }: { a: Answers; name: string }) {
  const s =
      (STYLES as [string, string, string, string[]][]).find(x => x[0] === a.style) ?? (STYLES as [string, string, string, string[]][])[0]!,
    [main = '#2f8a5b', sky = '#a9d9f3', sun = '#ffe27a'] = s[3],
    n = Math.min(a.age && a.age <= 4 ? 3 : 5, a.ways.includes('short') ? 4 : 5);
  const mode = [a.prefs.big && 'big', a.prefs.dys && 'dys', a.ways.includes('soft') && 'soft', a.prefs.calm && 'still']
    .filter(Boolean)
    .join(' ');
  return (
    <aside
      className={'ny-show ' + mode}
      aria-hidden="true"
      style={{ background: `linear-gradient(${sky}, color-mix(in srgb, ${sky} 30%, #fff))` }}
    >
      <p>{t('How it will look for {name}', { name })}</p>
      <div className="ny-card">
        <h3>
          {aloud(a) && <Icon name="vol" size={20} />} {t('How many ducks?')}
        </h3>
        <div className="ny-ducks">
          {[0, 1, 2].map(i => (
            <img key={i} src="assets/things/duck.webp" alt="" width={72} height={72} style={{ animationDelay: `${i * 0.25}s` }} />
          ))}
        </div>
        <div className="ny-keys">
          {[2, 3, 4].map(k => (
            <span key={k} style={k === 3 ? { background: main, color: '#fff' } : undefined}>
              {k}
              {a.prefs.lview === 'full' && <small>{t(['two', 'three', 'four'][k - 2]!)}</small>}
            </span>
          ))}
        </div>
        <div className="ny-dots">
          {Array.from({ length: n }, (_, i) => (
            <i key={i} style={{ background: i < 2 ? main : sun }} />
          ))}
        </div>
      </div>
      <span className="ny-pip" dangerouslySetInnerHTML={{ __html: buddySVG('pip', 120, 'hello') }} />
    </aside>
  );
}

function Hello() {
  const old = OB.old as Record<string, unknown> | null;
  const [a, setA] = useState<Answers>(() => answersOf(old));
  const [at, setAt] = useState(0);
  const [done, setDone] = useState(false);
  const head = useRef<HTMLHeadingElement>(null);
  const first = a.first.trim(),
    name = first || t('your child'),
    ready = !!first && a.age > 0;
  const set = (x: Partial<Answers>) => setA(v => ({ ...v, ...x }));
  const pref = (x: Partial<Answers['prefs']>) => setA(v => ({ ...v, prefs: { ...v.prefs, ...x } }));
  const way = (k: string) =>
    setA(v => {
      const on = !v.ways.includes(k);
      // quiet and reading aloud do not go together
      return {
        ...v,
        ways: on ? [...v.ways, k] : v.ways.filter(x => x !== k),
        prefs: k === 'quiet' && on ? { ...v.prefs, voice: false } : v.prefs,
      };
    });
  useEffect(() => {
    head.current?.focus({ preventScroll: true });
    document.querySelector('.ny')?.scrollTo(0, 0);
  }, [at, done]);

  const steps: { title: string; line?: string; body: ReactNode }[] = [
    {
      title: old ? t('About {name}', { name }) : t('Who is learning?'),
      body: (
        <>
          <div className="ny-names">
            <label className="fx-field">
              {t('First name')}
              <input value={a.first} maxLength={40} autoComplete="off" onChange={e => set({ first: e.target.value })} />
            </label>
            <label className="fx-field">
              <span>
                {t('Family name')} <small>{t('if you like')}</small>
              </span>
              <input value={a.last} maxLength={40} autoComplete="off" onChange={e => set({ last: e.target.value })} />
            </label>
          </div>
          <fieldset className="ny-age">
            <legend>{first ? t('How old is {name}?', { name }) : t('How old is your child?')}</legend>
            {[3, 4, 5, 6, 7, 8].map(n => (
              <label key={n}>
                <input type="radio" name="age" checked={a.age === n} onChange={() => set({ age: n })} />
                <span>{n}</span>
              </label>
            ))}
          </fieldset>
          <p className="ny-why">
            {t('That is all we need. The next questions fit the app to your child, and you can skip them or change them later.')}
          </p>
        </>
      ),
    },
    {
      title: t('What can {name} do already?', { name }),
      body: (
        <>
          <Choice label={t('Reading')} value={a.read} list={READ} pick={read => set({ read, cl: null })} />
          <Choice label={t('Numbers')} value={a.num} list={COUNT} pick={num => set({ num })} />
          <div className="ny-class">
            <b>{t('{name} starts here:', { name })}</b>
            <Tabs
              label={t('Class')}
              value={String(classOf(a)) as '0' | '1' | '2'}
              onChange={k => set({ cl: +k as 0 | 1 | 2 })}
              options={CLASS.map((c, i) => ({ id: String(i) as '0' | '1' | '2', label: t(c[0]) }))}
            />
            <p>{t(CLASS[classOf(a)][1])}</p>
          </div>
        </>
      ),
    },
    {
      title: t('How does {name} tell you things?', { name }),
      body: (
        <>
          <Choice label={t('Most of the time')} value={a.comm} list={TELL} pick={comm => set({ comm })} />
          {(a.comm === 'cards' || a.comm === 'point') && (
            <p className="ny-why">{t('The board with talking pictures will be on the home page every day.')}</p>
          )}
          {a.comm === 'sign' && <p className="ny-why">{t('Hand signs will be on the home page every day.')}</p>}
        </>
      ),
    },
    {
      title: t('What helps {name}?', { name }),
      line: t('Pick any.'),
      body: (
        <div className="ny-ways">
          {PREF.map(([k, n, line]) => (
            <Help
              key={k}
              name={n}
              line={line}
              on={k === 'voice' ? aloud(a) : k === 'still' ? a.prefs.calm : a.prefs[k]}
              set={() => {
                if (k === 'voice') {
                  const on = !aloud(a);
                  setA(v => ({ ...v, ways: on ? v.ways.filter(x => x !== 'quiet') : v.ways, prefs: { ...v.prefs, voice: on } }));
                } else pref(k === 'still' ? { calm: !a.prefs.calm } : { [k]: !a.prefs[k] });
              }}
            />
          ))}
          {(WAYS as [string, string, string][]).map(([k, n, line]) => (
            <Help key={k} name={n} line={line} on={a.ways.includes(k)} set={() => way(k)} />
          ))}
        </div>
      ),
    },
    {
      title: t('What does {name} love?', { name }),
      line: t('Pick up to 5. They turn up in lessons and when Pip talks.'),
      body: (
        <div className="ny-loves">
          {LOVES.list.map(([id, pic, n]) => {
            const on = a.loves.includes(id);
            return (
              <button
                type="button"
                key={id}
                aria-pressed={on}
                disabled={!on && a.loves.length >= 5}
                onClick={() => {
                  if (!on) chime(a.loves.length + 1);
                  set({ loves: on ? a.loves.filter(x => x !== id) : [...a.loves, id] });
                }}
              >
                <img src={`assets/things/${pic}.webp`} alt="" width={72} height={72} />
                {lineOf(n)}
              </button>
            );
          })}
        </div>
      ),
    },
    {
      title: t('How should it look?'),
      body: (
        <>
          <fieldset className="ny-one two">
            <legend>{t('Pages')}</legend>
            {(
              [
                ['simple', 'Pictures'],
                ['full', 'Pictures and words'],
              ] as const
            ).map(([id, n]) => (
              <label key={id}>
                <input type="radio" name="pages" checked={a.prefs.lview === id} onChange={() => pref({ lview: id })} />
                <span>{t(n)}</span>
              </label>
            ))}
          </fieldset>
          <fieldset className="ny-colours">
            <legend>{t('Colours')}</legend>
            {(STYLES as [string, string, string, string[]][]).map(([id, n, , c]) => (
              <label key={id}>
                <input type="radio" name="colours" checked={a.style === id} onChange={() => set({ style: id })} />
                <span>
                  <i aria-hidden="true">
                    {c.slice(0, 3).map(x => (
                      <u key={x} style={{ background: x }} />
                    ))}
                  </i>
                  {t(n)}
                </span>
              </label>
            ))}
          </fieldset>
        </>
      ),
    },
  ];

  const finish = () => {
    saveChild({
      ...a,
      first,
      last: a.last.trim(),
      cl: classOf(a),
      prefs: {
        ...a.prefs,
        voice: aloud(a),
        ...(a.ways.includes('soft') ? { sat: 55 } : old?.prefs && (old.prefs as { sat?: number }).sat === 55 ? { sat: 100 } : {}),
      },
    });
    setDone(true);
  };
  const leave = () => {
    const another = OB.addKid || !!old;
    OB.stop();
    if (another || (portalGet() as { acc: unknown[] }).acc.length) return go(old ? 'profile-learning' : 'dashboard');
    setCareNext('dashboard');
    go('care');
  };
  if (done) {
    const n = qCount() as number;
    return (
      <Full className="ny ny-end" label={t('{name} is ready', { name })}>
        <div>
          <span className="ny-pip" aria-hidden="true" dangerouslySetInnerHTML={{ __html: buddySVG('pip', 200, 'cheer') }} />
          <h1 ref={head} tabIndex={-1}>
            {t('{name} is ready', { name })}
          </h1>
          <ul>
            {[
              t(CLASS[classOf(a)][0]),
              t('{n} questions in a lesson', { n }),
              aloud(a) ? t('Pip reads every question.') : t('Pip speaks only when somebody taps.'),
            ].map(x => (
              <li key={x}>
                <Icon name="check" size={18} /> {x}
              </li>
            ))}
          </ul>
          <button className="btn pri lg" onClick={leave}>
            {old
              ? t('Back to settings')
              : OB.addKid || (portalGet() as { acc: unknown[] }).acc.length
                ? t('Start')
                : t('Choose a PIN for grown-ups')}{' '}
            <Icon name="arrow" size={18} />
          </button>
        </div>
      </Full>
    );
  }
  const s = steps[at]!,
    last = at === steps.length - 1;
  return (
    <Full className="ny" label={s.title}>
      <header>
        <button
          className="fx-round"
          aria-label={t('Back')}
          onClick={() => {
            if (at) return setAt(at - 1);
            const to = old ? 'profile-learning' : OB.addKid ? 'profile-kids' : 'auth-register';
            OB.stop();
            go(to);
          }}
        >
          <Icon name="arrow" size={22} className="flip" />
        </button>
        <p role="img" aria-label={t('Step {n} of {m}', { n: at + 1, m: steps.length })}>
          {steps.map((_, i) => (
            <i key={i} className={i < at ? 'was' : i === at ? 'on' : ''} />
          ))}
        </p>
        {at > 0 && !last ? (
          <button className="btn sm ghost" onClick={finish}>
            {old ? t('Save now') : t('Skip the rest')}
          </button>
        ) : (
          <span />
        )}
      </header>
      <form
        className={at === 0 ? 'one' : undefined}
        onSubmit={e => {
          e.preventDefault();
          if (!ready) return;
          if (last) finish();
          else setAt(at + 1);
        }}
      >
        <div className="ny-q">
          <h1 ref={head} tabIndex={-1}>
            {s.title}
          </h1>
          {s.line && <p>{s.line}</p>}
          {s.body}
        </div>
        {at > 0 && <Preview a={a} name={name} />}
        <footer>
          <button className="btn pri lg" disabled={!ready}>
            {last ? (old ? t('Save') : t('Finish')) : t('Next')} <Icon name={last ? 'check' : 'arrow'} size={18} />
          </button>
        </footer>
      </form>
    </Full>
  );
}

export function open(): void {
  if (!OB.live) return go(child() ? 'dashboard' : 'auth');
  mountPage(<Hello />);
}
