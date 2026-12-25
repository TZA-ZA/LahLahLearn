import { useCallback, useEffect, useRef, useState } from 'react';
import { BUDDIES, buddy } from '../../app/core/buddy.js';
import type { Kind } from '../../shared/outfits';
import { award, child, firstName, go, goGrownUp, kidMode, signedIn, today, touchDay } from '../kit/app';
import { cloud, friendly } from '../kit/cloud';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Pic } from '../kit/Pic';
import { Back, Icon, Tabs, useQuiet } from '../kit/ui';
import { type Level, makeSet, nickname, SET_SIZE, type Topic } from '../questions';
import { Beads, QuestionView } from '../questions/QuestionView';
import { Portrait } from '../wardrobe/Portrait';
import { wearing } from '../wardrobe/wear';
import { type Board, board as loadBoard, byCode, enter, type Entry, myEntry, sendWaiting, thisWeek } from './api';
import { saveCertificate } from './certificate';
import { countryList, countryName, guessCountry } from './countries';
import { HostPanel } from './HostPanel';
import { type Competition, daysLeft, worldWeek } from './week';
import { WorldMap } from './WorldMap';
import './strings';
import './challenge.css';

export const TOPIC: Record<Topic, { name: string; e: string }> = {
  mix: { name: 'A bit of everything', e: '🌈' },
  numbers: { name: 'Numbers', e: '🔢' },
  words: { name: 'Words and things', e: '🧸' },
  patterns: { name: 'Patterns', e: '🧩' },
  nature: { name: 'Nature', e: '🌳' },
  feelings: { name: 'Feelings and kindness', e: '💞' },
  world: { name: 'The world around us', e: '🌍' },
};
const AGES: { id: `${Level}`; label: string }[] = [
  { id: '1', label: '3 to 4' },
  { id: '2', label: '5 to 6' },
  { id: '3', label: '7 to 8' },
];
const levelOf = (): Level => (({ '3-4': 1, '5-6': 2, '7-8': 3 })[child()?.age ?? ''] as Level | undefined) ?? 2;

/** Only ever shown after someone asks for it, and always with a label. */
const EXAMPLE: Board = {
  children: 128,
  stars: 1066,
  countries: (
    [
      ['MY', 31, 262],
      ['ID', 18, 149],
      ['IN', 16, 131],
      ['SG', 11, 97],
      ['MM', 10, 84],
      ['PH', 9, 73],
      ['GB', 8, 68],
      ['AU', 7, 60],
      ['JP', 6, 52],
      ['KE', 5, 40],
      ['BR', 4, 29],
      ['CA', 3, 21],
    ] as const
  ).map(([country, children, stars]) => ({ country, children, stars })),
  latest: [],
};

function Lobby({
  c,
  data,
  setData,
  onPlay,
  onCode,
}: {
  c: Competition;
  data: Board | null;
  setData: (b: Board) => void;
  onPlay: (l: Level) => void;
  onCode: (c: Competition) => void;
}) {
  const [level, setLevel] = useState<Level>(levelOf);
  const [code, setCode] = useState('');
  const [err, setErr] = useState('');
  const [hosting, setHosting] = useState(false);
  const [example, setExample] = useState(false);
  const mine = myEntry(c);
  const shown = example ? EXAMPLE : data;
  const lit = shown?.countries.map(x => x.country) ?? [];
  if (mine && !example && !lit.includes(mine.country)) lit.push(mine.country);
  const left = daysLeft(c);
  const top = TOPIC[c.topic];

  const find = async () => {
    setErr('');
    if (!signedIn()) return setErr(t('Please log in to use this.'));
    try {
      const r = await byCode(code);
      if (!r) return setErr(t('No competition has that code. Check it with your teacher.'));
      onCode(r);
    } catch (e) {
      setErr(friendly(e));
    }
  };

  return (
    <>
      <section className="ch-top">
        <div className="ch-say">
          <p className="ch-when">
            {c.kind === 'hosted' ? c.host_name || t('A competition by your school') : t('Week {n}', { n: c.week?.slice(-2) ?? '' })}{' '}
            <span>{left > 1 ? t('{n} days left', { n: left }) : t('Last day')}</span>
          </p>
          <h1>{c.kind === 'hosted' ? c.title : t('World challenge')}</h1>
          <p className="ch-topic">
            <Pic e={top.e} size={44} /> {t(top.name)}
          </p>
          <p>{t('Ten questions, the same for every child everywhere. No clock. Everyone who finishes gets a ribbon.')}</p>
          {mine ? (
            <div className="ch-mine">
              <Ribbon stars={mine.stars} />
              <div>
                <b>{t('You did it!')}</b>
                <span>
                  {mine.nickname}, {countryName(mine.country)}
                </span>
                {!mine.sent && cloud() && <small>{t('Your answers will be sent when there is internet.')}</small>}
              </div>
            </div>
          ) : (
            <div className="fx-stack ch-age">
              <span className="fx-small">{t('How old is the player?')}</span>
              <Tabs
                label={t('How old is the player?')}
                value={`${level}`}
                options={AGES.map(a => ({ ...a, label: t(a.label) }))}
                onChange={v => setLevel(+v as Level)}
              />
            </div>
          )}
          <div className="fx-row">
            <button className="btn pri lg" onClick={() => onPlay(mine?.level ?? level)}>
              {mine ? t('Play again for fun') : t('Start')} <Icon name="arrow" size={18} />
            </button>
            {mine && (
              <button className="btn lg" onClick={() => void saveCertificate({ c, entry: mine, topic: t(top.name) })}>
                {t('Save certificate')}
              </button>
            )}
          </div>
        </div>
        <figure className="ch-map">
          <WorldMap lit={lit} home={mine?.country} />
          <figcaption>
            {example && <b className="ch-ex">{t('Example, not real results')}</b>}
            {shown && shown.children > 0
              ? t('{kids} children from {places} countries made {stars} stars together.', {
                  kids: shown.children,
                  places: shown.countries.length,
                  stars: shown.stars,
                })
              : t('The map lights up as children finish. You could be the first this week.')}
          </figcaption>
        </figure>
      </section>

      {shown && shown.countries.length > 0 ? (
        <section className="ch-board fx-sheet">
          <h2>{t('Countries taking part')}</h2>
          <ol>
            {shown.countries.slice(0, 12).map(x => (
              <li key={x.country} className={x.country === mine?.country ? 'me' : ''}>
                <b>{countryName(x.country)}</b>
                <span className="ch-bar" aria-hidden="true">
                  <i style={{ width: `${(100 * x.stars) / shown.countries[0]!.stars}%` }} />
                </span>
                <span>{t('{n} stars', { n: x.stars })}</span>
                <span className="fx-small">{x.children === 1 ? t('1 child') : t('{n} children', { n: x.children })}</span>
              </li>
            ))}
          </ol>
          {shown.latest.length > 0 && (
            <>
              <h3>{t('New ribbons')}</h3>
              <ul className="ch-new">
                {shown.latest.map((x, i) => (
                  <li key={i}>
                    <Pic e="🏅" size={26} /> {x.nickname} <small>{countryName(x.country)}</small>
                  </li>
                ))}
              </ul>
            </>
          )}
          {example && (
            <button className="btn sm ghost" onClick={() => setExample(false)}>
              {t('Back to the real map')}
            </button>
          )}
        </section>
      ) : (
        <p className="fx-small ch-try">
          {t('Want to see how it looks when many children take part?')}{' '}
          <button className="ch-link" onClick={() => setExample(true)}>
            {t('Show an example')}
          </button>
        </p>
      )}

      <section className="ch-school fx-sheet">
        <form
          onSubmit={e => {
            e.preventDefault();
            void find();
          }}
        >
          <h2>{t('Got a code from your teacher?')}</h2>
          <div className="fx-row">
            <input
              className="fx-input ch-code"
              value={code}
              maxLength={8}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              aria-label={t('Competition code')}
              placeholder="ABC234"
              onChange={e => setCode(e.target.value.toUpperCase())}
            />
            <button className="btn" disabled={code.trim().length < 6}>
              {t('Open')}
            </button>
          </div>
          {err && (
            <p className="fx-err" role="alert">
              {err}
            </p>
          )}
        </form>
        <div>
          <h2>{t('Hold your own')}</h2>
          <p className="fx-small">{t('Schools, teachers and families can hold a competition for their own group, with a private code.')}</p>
          <button className="btn" onClick={() => (kidMode() ? goGrownUp('challenge-host') : setHosting(true))}>
            {t('Set one up')}
          </button>
        </div>
      </section>
      {hosting && <HostPanel onClose={() => setHosting(false)} onBoard={setData} />}
    </>
  );
}

function Ribbon({ stars }: { stars: number }) {
  return (
    <span className="ch-ribbon" role="img" aria-label={t('A ribbon with {n} stars', { n: stars })}>
      <svg viewBox="0 0 90 116" width="78" height="100" aria-hidden="true">
        <path d="M24 62 12 112l19-9 13 13 6-42zM66 62l12 50-19-9-13 13-6-42z" fill="#e07a2f" />
        <path
          d="M45 4l8 7 11-3 5 10 11 2 0 11 9 7-5 10 5 10-9 7 0 11-11 2-5 10-11-3-8 7-8-7-11 3-5-10-11-2 0-11-9-7 5-10-5-10 9-7 0-11 11-2 5-10 11 3z"
          transform="translate(2.5 0) scale(.94)"
          fill="#ffcf3f"
        />
        <circle cx="45" cy="45" r="27" fill="#fff8df" />
      </svg>
      <b>{stars}</b>
    </span>
  );
}

function Who({ onReady, onBack }: { onReady: (nick: string, country: string) => void; onBack: () => void }) {
  const [nick, setNick] = useState(() => nickname());
  const [country, setCountry] = useState(guessCountry);
  const [list] = useState(countryList);
  return (
    <section className="ch-who">
      <h1>{t('Who is playing?')}</h1>
      <p>{t('Other children see a nickname and a country. They never see your name.')}</p>
      <div className="ch-nick">
        <Portrait kind={buddy() as Kind} wear={wearing()} size={150} />
        <div>
          <b>{nick}</b>
          <button className="btn sm" onClick={() => setNick(nickname())}>
            <Icon name="shuffle" size={16} /> {t('Another nickname')}
          </button>
        </div>
      </div>
      <label className="fx-field">
        {t('Country')}
        <select value={country} onChange={e => setCountry(e.target.value)}>
          {list.map(x => (
            <option key={x.code} value={x.code}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <div className="fx-row">
        <button className="btn pri lg" onClick={() => onReady(nick, country)}>
          {t('I am ready')} <Icon name="arrow" size={18} />
        </button>
        <button className="btn ghost" onClick={onBack}>
          {t('Back')}
        </button>
      </div>
    </section>
  );
}

function End({
  c,
  entry,
  again,
  data,
  onHome,
}: {
  c: Competition;
  entry: Entry;
  again: number | null;
  data: Board | null;
  onHome: () => void;
}) {
  const lit = [...(data?.countries.map(x => x.country) ?? []), entry.country];
  const stars = again ?? entry.stars;
  return (
    <section className="ch-end">
      <div className="ch-prize">
        <Portrait kind={buddy() as Kind} wear={wearing()} size={210} label={(BUDDIES as string[][]).find(b => b[0] === buddy())?.[1]} />
        <Ribbon stars={stars} />
      </div>
      <div className="ch-say">
        <h1>{t('You finished!')}</h1>
        <p>
          {stars === SET_SIZE
            ? t('All ten right on the first try.')
            : t('{n} right on the first try, and you found every other answer too.', { n: stars })}
        </p>
        {again === null && (
          <p className="fx-small">
            {entry.sent
              ? t('{country} is lit up on the map, thanks to you.', { country: countryName(entry.country) })
              : cloud()
                ? t('Your answers will be sent when there is internet.')
                : t('Your ribbon is saved on this device. With an account, your country lights up for everyone.')}
          </p>
        )}
        <div className="fx-row">
          <button className="btn pri" onClick={() => void saveCertificate({ c, entry, topic: t(TOPIC[c.topic].name), name: firstName() })}>
            {t('Save certificate')}
          </button>
          <button className="btn" onClick={onHome}>
            {t('See the map')}
          </button>
          {!signedIn() && (
            <button className="btn ghost" onClick={() => go('auth-register')}>
              {t('Make an account')}
            </button>
          )}
        </div>
      </div>
      <figure className="ch-map">
        <WorldMap lit={[...new Set(lit)]} home={entry.country} />
      </figure>
    </section>
  );
}

type View =
  | { at: 'lobby' }
  | { at: 'who'; level: Level }
  | { at: 'play'; level: Level; nick: string; country: string }
  | { at: 'end'; again: number | null };

function Challenge({ code, host }: { code: string; host: boolean }) {
  const [c, setC] = useState<Competition>(() => worldWeek());
  const [data, setData] = useState<Board | null>(null);
  const [view, setView] = useState<View>({ at: 'lobby' });
  const [i, setI] = useState(0);
  const [entry, setEntry] = useState<Entry | null>(null);
  const [hosting, setHosting] = useState(host);
  const answers = useRef<number[]>([]);
  const refresh = useCallback(async (x: Competition) => setData(await loadBoard(x)), []);

  useEffect(() => {
    let live = true;
    void (async () => {
      await sendWaiting();
      const got = code && signedIn() ? await byCode(code).catch(() => null) : null;
      const now = got ?? (await thisWeek());
      if (!live) return;
      setC(now);
      await refresh(now);
    })();
    const back = () => void sendWaiting().then(() => refresh(c));
    addEventListener('online', back);
    return () => {
      live = false;
      removeEventListener('online', back);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once for each link
  }, [code]);

  useQuiet(view.at === 'play');
  const set = view.at === 'play' ? makeSet(c.seed, c.topic, view.level) : [];
  const start = (level: Level) => {
    answers.current = [];
    setI(0);
    const had = myEntry(c);
    setView(had ? { at: 'play', level, nick: had.nickname, country: had.country } : { at: 'who', level });
  };
  const done = async () => {
    if (view.at !== 'play') return;
    const stars = answers.current.reduce((n, a, k) => n + (a === set[k]!.answer ? 1 : 0), 0);
    const had = myEntry(c);
    if (signedIn()) {
      award(had ? 1 : 3);
      today().games++;
      touchDay();
    }
    if (had) {
      setEntry(had);
      return setView({ at: 'end', again: stars });
    }
    const e = await enter(c, { level: view.level, nickname: view.nick, country: view.country, answers: answers.current, stars });
    setEntry(e);
    setView({ at: 'end', again: null });
    void refresh(c);
  };

  return (
    <div className="wrap ch fx-stack" data-at={view.at}>
      {view.at !== 'play' && <Back to={signedIn() ? 'dashboard' : 'welcome'}>{t('Home')}</Back>}
      {view.at === 'lobby' && (
        <Lobby
          c={c}
          data={data}
          setData={setData}
          onPlay={start}
          onCode={x => {
            setC(x);
            void refresh(x);
          }}
        />
      )}
      {view.at === 'who' && (
        <Who
          onReady={(nick, country) => setView({ at: 'play', level: view.level, nick, country })}
          onBack={() => setView({ at: 'lobby' })}
        />
      )}
      {view.at === 'play' && (
        <>
          <div className="ch-bar-top">
            <button className="btn sm ghost" onClick={() => setView({ at: 'lobby' })}>
              <Icon name="x" size={16} /> {t('Stop')}
            </button>
            <Beads n={set.length} done={i} />
          </div>
          <QuestionView
            key={i}
            q={set[i]!}
            onFirst={a => (answers.current[i] = a)}
            onNext={() => (i + 1 < set.length ? setI(i + 1) : void done())}
            nextLabel={i + 1 < set.length ? undefined : t('Finish')}
          />
        </>
      )}
      {view.at === 'end' && entry && <End c={c} entry={entry} again={view.again} data={data} onHome={() => setView({ at: 'lobby' })} />}
      {hosting && <HostPanel onClose={() => setHosting(false)} onBoard={setData} />}
    </div>
  );
}

export function open(arg: string): void {
  mountPage(<Challenge code={arg === 'host' ? '' : arg} host={arg === 'host'} />);
}
