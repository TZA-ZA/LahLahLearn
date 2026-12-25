/* All about me: the child picks pictures. The answers choose the pictures in lessons, what Pip talks about and how the calm
   corner begins. A grown-up can print the page for a teacher or a therapist. */
import { type ReactElement, useState } from 'react';
import { buddy, buddySVG } from '../../app/core/buddy.js';
import { growG } from '../../app/grow/marks.js';
import { award, chime, child, firstName, go, kidMode, save, sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { Full, Head, Icon } from '../kit/ui';
import { lineOf } from '../kit/voice';
import { Rest } from '../lesson/parts';
import '../lesson/lesson.css';
import { ABOUT, type Choice, type Part } from './data';
import './life.css';
import { printAbout } from './print';
import './strings';

const saved = (part: Part): string[] => ((child() as Record<string, unknown> | null)?.[part] as string[] | undefined) ?? [];
const picked = (part: Part): Choice[] => {
  const mine = saved(part);
  return ABOUT.find(x => x.id === part)!.list.filter(x => mine.includes(x[0]));
};

function Pick({ at, all, onNext, onBack }: { at: number; all: boolean; onNext: () => void; onBack: () => void }) {
  const part = ABOUT[at]!;
  const [on, setOn] = useState(() => saved(part.id).filter(x => part.list.some(y => y[0] === x)));
  const full = !!part.max && on.length >= part.max;
  const tap = ([id, , name]: Choice) => {
    const now = on.includes(id) ? on.filter(x => x !== id) : full ? on : [...on, id];
    if (now === on) return;
    if (now.length > on.length) {
      chime(now.length);
      sayIfOn(lineOf(name));
    }
    setOn(now);
    const c = child() as Record<string, unknown> | null;
    if (c) c[part.id] = now;
    const g = growG() as { intDone?: number };
    if (!g.intDone) {
      g.intDone = 1;
      award(3);
    }
    save(true);
  };
  return (
    <Full className="le lf" label={lineOf(part.name)}>
      <header className="le-top">
        <button className="fx-round" onClick={onBack} aria-label={t('Back')}>
          <Icon name="arrow" size={22} className="flip" />
        </button>
        {all && (
          <p className="le-bar lf-bar" role="img" aria-label={t('{n} of {m}', { n: at + 1, m: ABOUT.length })}>
            {ABOUT.map((x, i) => (
              <i key={x.id} className={i < at ? 'was' : i === at ? 'on' : ''} />
            ))}
          </p>
        )}
        <Rest />
      </header>
      <div className="lf-pick">
        <h1>{lineOf(part.name)}</h1>
        <p>
          {lineOf(part.line)}
          {part.max && <b>{t('{n} of {m}', { n: on.length, m: part.max })}</b>}
        </p>
        <div className="lf-tiles">
          {part.list.map(x => (
            <button key={x[0]} aria-pressed={on.includes(x[0])} disabled={full && !on.includes(x[0])} onClick={() => tap(x)}>
              <img src={`assets/things/${x[1]}.webp`} alt="" width={220} height={220} draggable={false} />
              {lineOf(x[2])}
              {on.includes(x[0]) && (
                <span className="fx-tick">
                  <Icon name="check" size={18} />
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      <nav className="lf-foot">
        <button className="btn pri lg" onClick={onNext}>
          {all && at + 1 < ABOUT.length ? t('Next') : t('Done')} <Icon name={all && at + 1 < ABOUT.length ? 'arrow' : 'check'} size={22} />
        </button>
      </nav>
    </Full>
  );
}

function About() {
  const any = ABOUT.some(x => picked(x.id).length);
  // the first time all four questions come one after another
  const [at, setAt] = useState(() => (any ? -1 : 0)),
    [all, setAll] = useState(!any);
  if (at >= 0)
    return (
      <Pick
        key={at}
        at={at}
        all={all}
        onBack={() => (all && at > 0 ? setAt(at - 1) : any || at > 0 ? setAt(-1) : go('room-calm'))}
        onNext={() => {
          if (all && at + 1 < ABOUT.length) return setAt(at + 1);
          setAll(false);
          setAt(-1);
        }}
      />
    );
  return (
    <div className="wrap rm">
      <Head
        title={t('All about {name}', { name: firstName() || t('me') })}
        back="room-calm"
        right={
          kidMode() ? undefined : (
            <button className="btn" onClick={() => printAbout(picked)}>
              <Icon name="file" size={18} /> {t('Print')}
            </button>
          )
        }
      >
        {t('Pip uses this to choose your pictures and your games.')}
      </Head>
      <div className="lf-me">
        <div className="lf-bud" aria-hidden="true" dangerouslySetInnerHTML={{ __html: buddySVG(buddy(), 160, 'cheer') }} />
        {ABOUT.map((part, i) => (
          <section key={part.id}>
            <h2>{lineOf(part.name)}</h2>
            <button className="btn sm ghost" onClick={() => setAt(i)} aria-label={t('Change') + ': ' + lineOf(part.name)}>
              <Icon name="pen" size={16} /> {t('Change')}
            </button>
            <ul>
              {picked(part.id).map(([id, pic, name]) => (
                <li key={id}>
                  <img src={`assets/things/${pic}.webp`} alt="" width={220} height={220} draggable={false} />
                  {lineOf(name)}
                </li>
              ))}
              {!picked(part.id).length && <li className="none">{t('Nothing yet')}</li>}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
export const about = (): ReactElement => <About />;
