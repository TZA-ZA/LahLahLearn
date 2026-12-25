import { useEffect, useState } from 'react';
import { openCalm } from '../../app/calm/session.js';
import { buddy, buddySVG } from '../../app/core/buddy.js';
import { effStreak } from '../../app/core/progress.js';
import * as state from '../../app/core/state.js';
import { STREAK_SEC } from '../../app/family/stars.js';
import { tr } from '../../app/i18n/translate.js';
import { curNext } from '../../app/learn/course-state.js';
import { hpGoTo } from '../../app/learn/topic-icons.js';
import { RW, rwHas, RWI, set_ISLDECO } from '../../app/rewards/treasures.js';
import { award, child, chime, firstName, go, kidMode, progress, save, sayIfOn, today, todayStr } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Head, Icon } from '../kit/ui';
import { choices, type Door, open as inPlan, ROOMS, type RoomId, say3, waiting } from './doors';
import './rooms.css';
import './strings';

/** Pictures view shows a picture and its name; words view adds a line about it. */
const words = (): boolean => (child()?.prefs?.lview as string) === 'full';

export function startCalm(): void {
  const g = progress() as { breaks?: number } | null;
  if (g) {
    g.breaks = (g.breaks ?? 0) + 1;
    (today() as { breaks: number }).breaks++;
    save();
  }
  openCalm();
}

function DoorTile({ x, line }: { x: Door; line?: boolean }) {
  const wait = waiting(x),
    shut = !inPlan(x);
  return (
    <button
      className={'rm-door' + (wait || shut ? ' wait' : '')}
      onClick={() => {
        chime(2);
        sayIfOn(say3(x.name));
        if (x.to === 'calm!') startCalm();
        else go(x.to);
      }}
      aria-label={say3(x.name) + (wait ? '. ' + t('Opens after your lesson') : shut ? '. ' + t('Not in your plan yet') : '')}
    >
      <img src={`assets/rooms/${x.id}.webp`} alt="" width={640} height={480} loading="lazy" draggable={false} />
      <b>{say3(x.name)}</b>
      {line && <span>{say3(x.line)}</span>}
      {(wait || shut) && (
        <i className="rm-lock">
          <Icon name="lock" size={18} />
        </i>
      )}
    </button>
  );
}

function Room({ id }: { id: RoomId }) {
  const room = ROOMS[id];
  const list = room.doors.filter(x => !kidMode() || inPlan(x));
  return (
    <div className={'wrap rm rm-' + id}>
      <Head title={say3(room.name)} back={room.back ? 'room-' + room.back : undefined}>
        {say3(room.line)}
      </Head>
      <div className="rm-doors">
        {list.map(x => (
          <DoorTile key={x.id} x={x} line={words()} />
        ))}
      </div>
    </div>
  );
}

/** The picture for a lesson, by what it is about. */
const PIC: Record<string, string> = {
  colshape: 'col',
  count: 'num',
  abc: 'abc',
  sounds: 'abc',
  write: 'write',
  words: 'read',
  daily: 'daily',
  feelw: 'feelings',
  safe: 'world',
  vocab: 'look',
  addten: 'practice',
  taketen: 'practice',
  meaning: 'read',
  sight: 'read',
  readpic: 'stories',
  order: 'read',
  capital: 'write',
  ask: 'chat',
  sum20: 'practice',
  story: 'stories',
  money: 'treasure',
  time: 'daily',
  measure: 'games3d',
  groups: 'num',
  feels: 'feelings',
  parts: 'read',
  wordmean: 'read',
  tense: 'stories',
  readw: 'stories',
  life: 'daily',
  logic: 'pat',
  essay: 'write',
  water: 'world',
  food: 'talk',
  planet: 'world',
  ocean: 'world',
  land: 'myworld',
  together: 'friends',
};
interface Unit {
  id: string;
  n: string;
  g?: string;
}
const dayNumber = (): number => Math.floor(new Date(todayStr() + 'T12:00').getTime() / 864e5);

function Home() {
  const g = progress(),
    done = (today() as { lessons: number }).lessons > 0,
    next = curNext() as Unit | null,
    stars = g?.pts ?? 0,
    days = effStreak(state.G) as number;
  const name = next ? (tr(next.n) as string) : t('Class test');
  const pick = choices(dayNumber());
  useEffect(() => {
    dispatchEvent(new Event('dash:ready'));
  }, []);
  return (
    <div className="wrap hm">
      <section className="hm-hi">
        <button
          className="hm-bud"
          onClick={() => go('study')}
          aria-label={t('Talk with Pip')}
          dangerouslySetInnerHTML={{ __html: buddySVG(buddy(), 132, done ? 'cheer' : 'hello') }}
        />
        <div>
          <h1>{t('Hi {name}!', { name: firstName() })}</h1>
          <p>{done ? t('Your lesson is done. You choose!') : t('First your lesson. Then you choose.')}</p>
        </div>
        <button
          className="hm-stars"
          onClick={() => go('room-treasures')}
          aria-label={`${t('{n} stars', { n: stars })}. ${t('{n} days in a row', { n: days })}`}
        >
          <span>
            <Icon name="star" size={20} /> {stars}
          </span>
          {days > 0 && (
            <span>
              <Icon name="flame" size={20} /> {days}
            </span>
          )}
        </button>
      </section>
      <div id="hwStrip" />
      <div className={'hm-two' + (done ? ' done' : '')}>
        <section className="hm-first">
          <h2>{t('First')}</h2>
          <button
            className="hm-lesson"
            onClick={() => go(hpGoTo())}
            aria-label={done ? `${t('Done for today')}. ${name}` : t('Start my lesson: {name}', { name })}
          >
            <img
              src={`assets/rooms/${PIC[next?.g ?? (next ? 'write' : 'time')] ?? 'lessons'}.webp`}
              alt=""
              width={640}
              height={480}
              draggable={false}
            />
            <b>{name}</b>
            <i>
              <Icon name={done ? 'check' : 'play'} size={30} />
            </i>
          </button>
        </section>
        <section className="hm-then">
          <h2>{t('Then')}</h2>
          <div className="rm-doors three">
            {pick.map(x => (
              <DoorTile key={x.id} x={x} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function monday(): Date {
  const d = new Date(todayStr() + 'T12:00');
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}
const iso = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function openChest(week: string): void {
  const g = progress();
  if (!g) return;
  g.chest = week;
  award(20);
  save();
  chime(5, true);
  sayIfOn(t('Chest opened!'));
}

function Treasures() {
  const [, again] = useState(0);
  const g = progress() as { pts: number; mins: Record<string, number>; chest?: string; best?: number } | null;
  if (!g) return null;
  const start = monday(),
    week = iso(start),
    lang = document.documentElement.lang || 'en-GB';
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return {
      key: iso(d),
      name: d.toLocaleDateString(lang, { weekday: 'narrow' }),
      on: (g.mins[iso(d)] ?? 0) >= (STREAK_SEC as number),
      now: iso(d) === todayStr(),
    };
  });
  const n = days.filter(d => d.on).length,
    opened = g.chest === week,
    ready = n >= 5 && !opened,
    streak = effStreak(state.G) as number;
  return (
    <div className="wrap tr">
      <Head title={t('My treasures')} back="room-calm">
        {t('{n} stars', { n: g.pts })}
      </Head>
      <section className="tr-week">
        <h2>{t('This week')}</h2>
        <ol>
          {days.map(d => (
            <li key={d.key} className={(d.on ? 'on' : '') + (d.now ? ' now' : '')}>
              <i>{d.on && <Icon name="check" size={18} />}</i>
              {d.name}
            </li>
          ))}
        </ol>
        <p>{opened ? t('The chest is open. A new one comes on Monday.') : t('Learn a little on five days to open the chest.')}</p>
        {ready && (
          <button
            className="btn sun lg"
            onClick={() => {
              openChest(week);
              again(x => x + 1);
            }}
          >
            {t('Open the chest')}
          </button>
        )}
        <small>
          {t('{n} days in a row', { n: streak })} · {t('Best: {n} days', { n: Math.max(g.best ?? 0, streak) })} ·{' '}
          {t('Missed a day? That is okay.')}
        </small>
      </section>
      <section>
        <h2>{t('Prizes')}</h2>
        <ul className="tr-prizes">
          {(RW as { id: string; n: string }[]).map(x => (
            <li key={x.id} className={rwHas(x.id) ? 'on' : ''}>
              <span dangerouslySetInnerHTML={{ __html: (RWI as Record<string, string>)[x.id] ?? '' }} />
              <b>{tr(x.n) as string}</b>
            </li>
          ))}
        </ul>
        <button
          className="btn"
          onClick={() => {
            set_ISLDECO(true);
            go('explore-island');
          }}
        >
          {t('Put them in My World')}
        </button>
      </section>
    </div>
  );
}

export const home = (): void => mountPage(<Home />);
/** arg: the name of a room */
export function open(arg: string): void {
  if (arg === 'home') return home();
  if (arg === 'treasures') return mountPage(<Treasures />);
  const id = (arg in ROOMS ? arg : 'learn') as RoomId;
  mountPage(<Room key={id} id={id} />);
}
