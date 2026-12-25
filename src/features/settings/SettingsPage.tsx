/* Settings: a short list, like on a phone. Each line opens one small page. On a wide screen the list stays on the left. */
import { type ReactNode, useEffect, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import { OB } from '../../app/account/onboarding.js';
import { accountPanel } from '../../app/account/profile.js';
import { alertsPanel, kidsPanel, namesPanel, safetyPanel, timePanel } from '../../app/account/settings.js';
import { pushOn } from '../../app/care/alerts.js';
import { cloudSignOut } from '../../app/cloud/sign-in.js';
import { applyA11y, applySat, isDark, satVal, setStyle, setTheme, STYLES, styleKey } from '../../app/core/theme.js';
import { BUD_NEED, BUDDIES, budOpen, buddy, buddySVG, setBuddyPref } from '../../app/core/buddy.js';
import { lbPush } from '../../app/family/stars.js';
import { LANGS } from '../../app/i18n/strings.js';
import { setLang } from '../../app/i18n/translate.js';
import { planName } from '../../app/pip/credits.js';
import { sfxPop, uiSndOn } from '../../app/sound/effects.js';
import { musOn, musSync } from '../../app/sound/music.js';
import { voxGet, voxSave } from '../../app/voice/config.js';
import { WTIME, wtMode } from '../../app/world3d/palette.js';
import { child, firstName, go, hear, language, lsSetPlain, progress, save } from '../kit/app';
import { userId } from '../kit/cloud';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Head, Icon, Tabs, Toggle } from '../kit/ui';
import { PipSettings } from '../pip/PipSettings';
import { CalmSettings } from '../calm/CalmSettings';
import { settings as calmSettings } from '../calm/watcher';
import './settings.css';
import './strings';

type Prefs = Record<string, boolean | string | number | undefined>;
const prefs = (): Prefs => (child()!.prefs ??= {}) as Prefs;
function setPref(k: string, v: boolean | string | number): void {
  prefs()[k] = v;
  save(true);
  applyA11y();
  if (k === 'lb') lbPush();
}
const useAgain = () => useReducer((n: number) => n + 1, 0)[1];

/** a panel from the first version of the app; it draws itself and is translated on the page */
function Panel({ draw }: { draw: (box: HTMLElement, again: () => void) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [n, again] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    if (box.current) draw(box.current, again);
  }, [draw, n]);
  return <div ref={box} className="se-old" data-tr="" />;
}
function Row({ name, hint, children }: { name: ReactNode; hint?: ReactNode; children: ReactNode }) {
  return (
    <div className="se-row">
      <div>
        <b>{name}</b>
        {hint && <small>{hint}</small>}
      </div>
      {children}
    </div>
  );
}
function Pref({ k, name, hint }: { k: string; name: string; hint: string }) {
  const again = useAgain();
  return (
    <Toggle
      on={!!prefs()[k]}
      hint={hint}
      onChange={on => {
        setPref(k, on);
        again();
      }}
    >
      {name}
    </Toggle>
  );
}

function Looks() {
  const again = useAgain();
  const [sat, setSat] = useState(() => satVal(prefs()) as number);
  const mine = buddy() as string,
    stars = progress()?.pts ?? 0;
  return (
    <>
      <Row name={t('Language')}>
        <Tabs
          label={t('Language')}
          value={language()}
          onChange={l => setLang(l)}
          options={(LANGS as [string, string][]).map(x => ({ id: x[0] as 'en' | 'ms' | 'zh', label: x[1] }))}
        />
      </Row>
      <Row name={t('Pages for {name}', { name: firstName() })} hint={t('With words, a line under each picture says what it is for.')}>
        <Tabs
          label={t('Pages for {name}', { name: firstName() })}
          value={prefs().lview === 'full' ? 'full' : 'simple'}
          onChange={v => {
            setPref('lview', v);
            again();
          }}
          options={[
            { id: 'simple', label: t('Pictures') },
            { id: 'full', label: t('Pictures and words') },
          ]}
        />
      </Row>
      <Row name={t('Buddy')}>
        <div className="se-buds" role="radiogroup" aria-label={t('Buddy')}>
          {(BUDDIES as [string, string][]).map(([k, n]) => {
            const open = budOpen(k) as boolean,
              need = (BUD_NEED as Record<string, number>)[k] ?? 0;
            return (
              <button
                key={k}
                role="radio"
                aria-checked={mine === k}
                disabled={!open}
                onClick={() => {
                  setBuddyPref(k);
                  again();
                }}
              >
                <span dangerouslySetInnerHTML={{ __html: buddySVG(k, 84) }} />
                <b>{n}</b>
                {!open && <small>{t('{n} more stars', { n: Math.max(1, need - stars) })}</small>}
              </button>
            );
          })}
        </div>
      </Row>
      <Pref k="big" name={t('Larger text')} hint={t('Bigger letters everywhere.')} />
      <Pref k="dys" name={t('Easy-read font')} hint={t('Wider spacing and a clearer typeface.')} />
      <Pref k="contrast" name={t('Stronger contrast')} hint={t('Darker text and clearer outlines.')} />
      <Pref k="calm" name={t('Calm motion')} hint={t('No animation or moving effects.')} />
      <details className="se-more">
        <summary>{t('Colours')}</summary>
        <Row name={t('Light or dark')}>
          <Tabs
            label={t('Light or dark')}
            value={isDark() ? 'dark' : 'light'}
            onChange={v => {
              setTheme(v);
              again();
            }}
            options={[
              { id: 'light', label: t('Light') },
              { id: 'dark', label: t('Dark') },
            ]}
          />
        </Row>
        <Row name={t('Style')}>
          <div className="se-styles" role="radiogroup" aria-label={t('Style')}>
            {(STYLES as [string, string, string, string[]][]).map(([k, n, , cols]) => (
              <button
                key={k}
                role="radio"
                aria-checked={styleKey() === k}
                onClick={() => {
                  setStyle(k);
                  again();
                }}
              >
                <i aria-hidden="true">
                  {cols.map(c => (
                    <span key={c} style={{ background: c }} />
                  ))}
                </i>
                {t(n)}
              </button>
            ))}
          </div>
        </Row>
        <Row name={t('Strength of colours')} hint={sat + '%'}>
          <input
            type="range"
            min={20}
            max={200}
            step={5}
            value={sat}
            aria-label={t('Strength of colours')}
            onChange={e => {
              setSat(+e.target.value);
              applySat(prefs(), +e.target.value);
            }}
            onPointerUp={() => setPref('sat', sat)}
            onKeyUp={() => setPref('sat', sat)}
          />
        </Row>
        <Row name={t('Sky in the 3D World')}>
          <Tabs
            small
            label={t('Sky in the 3D World')}
            value={wtMode() as string}
            onChange={v => {
              lsSetPlain('ll.wtime', v);
              again();
            }}
            options={(WTIME as [string, string][]).map(x => ({ id: x[0], label: t(x[1]) }))}
          />
        </Row>
      </details>
    </>
  );
}

interface Vox {
  engine: 'device' | 'pip';
  device: { voice: string };
}
const listen = (f: () => void): (() => void) => {
  if (!('speechSynthesis' in window)) return () => undefined;
  speechSynthesis.addEventListener('voiceschanged', f);
  return () => speechSynthesis.removeEventListener('voiceschanged', f);
};
function Sounds() {
  const again = useAgain();
  const v = voxGet() as Vox;
  const count = useSyncExternalStore(listen, () => ('speechSynthesis' in window ? speechSynthesis.getVoices().length : 0));
  const list = count ? speechSynthesis.getVoices().filter(x => /^en/i.test(x.lang)) : [];
  const change = (o: Partial<Vox>) => {
    voxSave({ ...v, ...o });
    again();
  };
  return (
    <>
      <Pref k="voice" name={t('Read questions aloud')} hint={t('Every question also shows on the screen.')} />
      <Row name={t('Voice')} hint={t('For English. Malay and Chinese use the voices on this device.')}>
        <Tabs
          label={t('Voice')}
          value={v.engine}
          onChange={engine => change({ engine })}
          options={[
            { id: 'pip', label: 'Pip' },
            { id: 'device', label: t('This device') },
          ]}
        />
        {v.engine === 'device' && list.length > 1 && (
          <label className="fx-field">
            <span className="fx-sr">{t('Voice on this device')}</span>
            <select value={v.device.voice} onChange={e => change({ device: { voice: e.target.value } })}>
              <option value="">{t('The best one on this device')}</option>
              {list.map(x => (
                <option key={x.voiceURI} value={x.voiceURI}>
                  {x.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="fx-row">
          <button className="btn" onClick={() => hear('Hello! I am your learning buddy. Let us play and learn together.')}>
            <Icon name="vol" size={18} /> {t('Hear it')}
          </button>
        </div>
      </Row>
      <Toggle
        on={uiSndOn() as boolean}
        hint={t('A soft sound for every tap.')}
        onChange={on => {
          lsSetPlain('ll.uisnd', on ? '1' : '0');
          if (on) sfxPop();
          again();
        }}
      >
        {t('Click sounds')}
      </Toggle>
      <Toggle
        on={musOn() as boolean}
        hint={t('Quiet music in the games.')}
        onChange={on => {
          lsSetPlain('ll.music', on ? '1' : '0');
          musSync();
          again();
        }}
      >
        {t('Music')}
      </Toggle>
      <Pref k="greet" name={t('Say hello')} hint={t('Pip greets {name} when the app opens.', { name: firstName() })} />
    </>
  );
}

const sits = (): number => (child() as unknown as { att?: number }).att ?? 5;
function setLength(short: boolean): void {
  (child() as unknown as { att: number }).att = short ? 3 : 5;
  save(true);
}
function Learning() {
  const again = useAgain();
  return (
    <>
      <Row name={t('Lesson length')} hint={t('Short lessons have the same five parts with fewer questions.')}>
        <Tabs
          label={t('Lesson length')}
          value={sits() <= 3 ? 'short' : 'full'}
          onChange={v => {
            setLength(v === 'short');
            again();
          }}
          options={[
            { id: 'short', label: t('Short') },
            { id: 'full', label: t('Full') },
          ]}
        />
      </Row>
      <Row name={t('What each lesson teaches')} hint={t('All lessons, their goals and ideas for home.')}>
        <button className="btn" onClick={() => go('learn-plan')}>
          {t('See the lessons')}
        </button>
      </Row>
      <Row name={t('About {name}', { name: firstName() })} hint={t('Your answers set the class, the pace and the tips.')}>
        <button className="btn" onClick={() => OB.start(child())}>
          {t('Change the answers')}
        </button>
      </Row>
      <Panel draw={namesPanel} />
    </>
  );
}

function Account() {
  return (
    <>
      <Row name={t('Plan')} hint={t(planName() as string)}>
        <button className="btn" onClick={() => go('pricing')}>
          {t('See plans')}
        </button>
      </Row>
      <Pref k="lb" name={t('Hall of Fame')} hint={t('Other children see the first name and the stars. Off unless you turn it on.')} />
      <Row name={t('Privacy')} hint={t('What we keep, and why.')}>
        <button className="btn" onClick={() => go('privacy')}>
          {t('Read it')}
        </button>
      </Row>
      <CopyRow />
      {userId() && <EverywhereRow />}
      <Panel draw={accountPanel} />
    </>
  );
}

function CopyRow() {
  const [now, setNow] = useState<'' | 'busy' | 'done' | 'bad'>('');
  return (
    <Row
      name={t('Copy of your data')}
      hint={
        now === 'done'
          ? t('Saved. The file opens in any browser.')
          : now === 'bad'
            ? t('That did not work. Please try again in a moment.')
            : t('Everything we keep about you and your children, in one file.')
      }
    >
      <button
        className="btn"
        disabled={now === 'busy'}
        onClick={() => {
          setNow('busy');
          void import('./copy')
            .then(m => m.saveCopy())
            .then(
              () => setNow('done'),
              e => {
                console.warn(e);
                setNow('bad');
              },
            );
        }}
      >
        {t(now === 'busy' ? 'One moment' : 'Download')}
      </button>
    </Row>
  );
}

/** For a lost phone, or a password that somebody else has seen. */
function EverywhereRow() {
  const [now, setNow] = useState<'' | 'sure' | 'busy' | 'bad'>('');
  return (
    <Row
      name={t('Log out everywhere')}
      hint={
        now === 'bad'
          ? t('That did not work. Please try again in a moment.')
          : t('On this device and every other one. Do this when a phone is lost, then choose a new password.')
      }
    >
      <button
        className="btn"
        disabled={now === 'busy'}
        onClick={() => {
          if (now !== 'sure') return setNow('sure');
          setNow('busy');
          (cloudSignOut(true) as Promise<void>).then(
            () => {
              applyA11y();
              go('auth-login');
            },
            () => setNow('bad'),
          );
        }}
      >
        {t(now === 'sure' ? 'Yes, everywhere' : now === 'busy' ? 'One moment' : 'Log out')}
      </button>
    </Row>
  );
}

function Helpers() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let here = true;
    void import('../watch/LiveCheck').then(m => here && box.current && m.show(box.current));
    return () => {
      here = false;
    };
  }, []);
  return <div ref={box} />;
}
function Offline() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let here = true;
    void import('../offline/OfflineTab').then(m => here && box.current && m.show(box.current));
    return () => {
      here = false;
    };
  }, []);
  return <div ref={box} />;
}

interface Section {
  id: string;
  icon: string;
  name: string;
  /** the line under the name: what is set now */
  now: () => string;
  body: () => ReactNode;
}
const list = (...x: (string | false | undefined)[]): string => x.filter(Boolean).join(' · ');
const GROUPS: { name: string; rows: Section[] }[] = [
  {
    name: 'For {name}',
    rows: [
      {
        id: 'look',
        icon: 'eye',
        name: 'Language and look',
        now: () =>
          list(
            (LANGS as [string, string][]).find(x => x[0] === language())?.[1],
            prefs().big ? t('Larger text') : '',
            prefs().calm ? t('Calm motion') : '',
          ),
        body: () => <Looks />,
      },
      {
        id: 'sound',
        icon: 'vol',
        name: 'Sound and voice',
        now: () => list(prefs().voice ? t('Reads aloud') : t('Does not read aloud'), musOn() ? t('Music') : ''),
        body: () => <Sounds />,
      },
      {
        id: 'learning',
        icon: 'book',
        name: 'Learning',
        now: () => (sits() <= 3 ? t('Short lessons') : t('Full lessons')),
        body: () => <Learning />,
      },
      {
        id: 'time',
        icon: 'sun',
        name: 'Time and breaks',
        now: () => {
          const m = (child() as unknown as { limit?: number }).limit;
          return m ? t('{n} minutes a day', { n: m }) : t('No daily limit');
        },
        body: () => <Panel draw={timePanel} />,
      },
    ],
  },
  {
    name: 'Safety',
    rows: [
      {
        id: 'safety',
        icon: 'heart',
        name: 'Safety watch',
        now: () => ((child() as unknown as { safety?: { on?: boolean } }).safety?.on ? t('On') : t('Off')),
        body: () => <Panel draw={safetyPanel} />,
      },
      {
        id: 'calm',
        icon: 'moon',
        name: 'Calm breaks',
        now: () => (calmSettings().auto !== false ? t('Starts by itself') : t('Only when {name} opens it', { name: firstName() })),
        body: () => <CalmSettings />,
      },
      { id: 'helpers', icon: 'smile', name: 'Calm helpers', now: () => t('Notices when a break would help'), body: () => <Helpers /> },
      { id: 'alerts', icon: 'bell', name: 'Alerts', now: () => (pushOn() ? t('On') : t('Off')), body: () => <Panel draw={alertsPanel} /> },
    ],
  },
  {
    name: 'Family',
    rows: [
      {
        id: 'kids',
        icon: 'users',
        name: 'Children',
        now: () => t('Add, change or remove a child'),
        body: () => <Panel draw={kidsPanel} />,
      },
      {
        id: 'pip',
        icon: 'chat',
        name: 'Pip’s answers',
        now: () => t('Where they come from and what he remembers'),
        body: () => <PipSettings />,
      },
      { id: 'offline', icon: 'nonet', name: 'Use without internet', now: () => t('Keep lessons on this device'), body: () => <Offline /> },
      { id: 'account', icon: 'user', name: 'Plan and account', now: () => t(planName() as string), body: () => <Account /> },
    ],
  },
];
const ALL = GROUPS.flatMap(g => g.rows);
/** names used in older links */
const OLD: Record<string, string> = { comfort: 'look', learn: 'learning' };

const wide = matchMedia('(min-width: 900px)');
const onWide = (f: () => void): (() => void) => {
  wide.addEventListener('change', f);
  return () => wide.removeEventListener('change', f);
};

function List({ on }: { on?: string }) {
  return (
    <nav className="se-list" aria-label={t('Settings')}>
      {GROUPS.map(g => (
        <section key={g.name}>
          <h2>{t(g.name, { name: firstName() })}</h2>
          <ul>
            {g.rows.map(r => (
              <li key={r.id}>
                <button aria-current={on === r.id ? 'page' : undefined} onClick={() => go('profile-' + r.id)}>
                  <Icon name={r.icon} size={22} />
                  <span>
                    <b>{t(r.name)}</b>
                    <small>{r.now()}</small>
                  </span>
                  <Icon name="arrow" size={18} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </nav>
  );
}

function SettingsPage({ id }: { id?: string }) {
  const big = useSyncExternalStore(onWide, () => wide.matches);
  const s = ALL.find(x => x.id === id) ?? (big ? ALL[0] : undefined);
  if (!big && s)
    return (
      <div className="wrap se">
        <Head title={t(s.name)} back="profile" />
        <div className="se-body">{s.body()}</div>
      </div>
    );
  return (
    <div className="wrap se">
      <Head title={t('Settings')} />
      <div className="se-two">
        <List on={big ? s?.id : undefined} />
        {s && (
          <section className="se-body" aria-label={t(s.name)}>
            <h2>{t(s.name)}</h2>
            {s.body()}
          </section>
        )}
      </div>
    </div>
  );
}

export function open(arg: string): void {
  if (!child()) return go('auth');
  const id = OLD[arg] ?? arg;
  mountPage(<SettingsPage key={id} id={id || undefined} />);
}
