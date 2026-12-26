import { useEffect, useMemo, useRef, useState } from 'react';
import { go, hear, language, store } from '../kit/app';
import { t } from '../kit/i18n';
import { Pic } from '../kit/Pic';
import { Icon, Tabs } from '../kit/ui';
import { openGrown } from '../grownups/frame';
import { printPart } from '../grownups/print';
import { NEEDS, SOURCES } from './needs';
import { type L, SITUATIONS, type Where } from './situations';
import './guides.css';
import './strings';

const say = (l: L): string => l[{ en: 0, ms: 1, zh: 2 }[language()]]!;
const PLACES: { id: Where; name: string; icon: string }[] = [
  { id: 'home', name: 'At home', icon: 'home' },
  { id: 'class', name: 'In class', icon: 'book' },
  { id: 'around', name: 'Around the school', icon: 'school' },
];
const plain = (x: string) =>
  x
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

function GuidesPage({ arg }: { arg: string }) {
  const [where, setWhere] = useState<Where>(() => store.get<Where>('ll.guide', 'home'));
  const [open, setOpen] = useState(() => (SITUATIONS.some(s => s.id === arg) || NEEDS.some(n => n.id === arg) ? arg : 'loud'));
  const [q, setQ] = useState('');
  const paper = useRef<HTMLElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const found = useMemo(() => {
    const w = plain(q).split(/\s+/).filter(Boolean);
    if (!w.length) return null;
    const hit = (ls: readonly L[]) => {
      const x = plain(ls.flat().join(' '));
      return w.every(y => x.includes(y));
    };
    return {
      s: SITUATIONS.filter(s => hit([s.title, s.why, ...s.now, ...Object.values(s.next)])),
      n: NEEDS.filter(n => hit([n.title, n.intro, ...Object.values(n.tips).flat()])),
    };
  }, [q]);
  const s = SITUATIONS.find(x => x.id === open);
  const n = NEEDS.find(x => x.id === open);
  const pick = (id: string) => {
    setOpen(id);
    history.replaceState(null, '', '#guides-' + id);
    // on a phone the text is below the list
    if (matchMedia('(max-width: 900px)').matches)
      requestAnimationFrame(() => detail.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };
  useEffect(() => store.set('ll.guide', where), [where]);
  // a link to one guide lands on that guide, also where the list stands above it
  useEffect(() => {
    if (!arg || arg !== open || !matchMedia('(max-width: 900px)').matches) return;
    // the app first puts every new page to its top
    const w = window.setTimeout(() => detail.current?.scrollIntoView({ block: 'start' }), 80);
    return () => window.clearTimeout(w);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const list = found?.s ?? SITUATIONS;
  const needs = found?.n ?? NEEDS;
  return (
    <>
      <div className="gu-top">
        <Tabs<Where>
          label={t('Where are you?')}
          value={where}
          onChange={setWhere}
          options={PLACES.map(p => ({ id: p.id, label: t(p.name), icon: p.icon }))}
        />
        <label className="gd-find">
          <Icon name="search" size={18} />
          <span className="fx-sr">{t('Search the guides')}</span>
          <input type="search" value={q} placeholder={t('Noise, reading, biting…')} onChange={e => setQ(e.target.value)} />
        </label>
      </div>
      <div className="gd-two">
        <nav className="gd-list" aria-label={t('What is happening?')}>
          {list.length > 0 && <h2>{t('What is happening?')}</h2>}
          <ul>
            {list.map(x => (
              <li key={x.id}>
                <button aria-current={x.id === open || undefined} onClick={() => pick(x.id)}>
                  <Pic e={x.e} size={34} />
                  {say(x.title)}
                </button>
              </li>
            ))}
          </ul>
          {needs.length > 0 && <h2>{t('Guides by need')}</h2>}
          <ul>
            {needs.map(x => (
              <li key={x.id}>
                <button aria-current={x.id === open || undefined} onClick={() => pick(x.id)}>
                  <Pic e={x.e} size={34} />
                  {say(x.title)}
                </button>
              </li>
            ))}
          </ul>
          {!list.length && !needs.length && <p className="fx-small">{t('Nothing found. Try one simple word.')}</p>}
        </nav>
        <div ref={detail} className="gd-open">
          {s && (
            <article ref={paper} className="gu-box gd-card" key={s.id + where}>
              <header>
                <Pic e={s.e} size={76} />
                <div>
                  <h2>{say(s.title)}</h2>
                  <p>{say(s.why)}</p>
                </div>
              </header>
              <h3>{t('Right now')}</h3>
              <ol>
                {s.now.map(x => (
                  <li key={x[0]}>{say(x)}</li>
                ))}
              </ol>
              <h3>{t('You could say')}</h3>
              <blockquote>
                <span>{say(s.say)}</span>
                <button className="gd-hear" aria-label={t('Hear it')} onClick={() => hear(say(s.say))}>
                  <Icon name="vol" size={19} />
                </button>
              </blockquote>
              <h3>{t('For next time')}</h3>
              <p className="gd-next">{say(s.next[where])}</p>
              <Foot from={s.from} onPrint={() => printPart(paper.current)}>
                {s.tool && (
                  <button className="btn" onClick={() => go(s.tool!.route)}>
                    {t(s.tool.name)} <Icon name="arrow" size={16} />
                  </button>
                )}
              </Foot>
            </article>
          )}
          {n && (
            <article ref={paper} className="gu-box gd-card" key={n.id + where}>
              <header>
                <Pic e={n.e} size={76} />
                <div>
                  <h2>{say(n.title)}</h2>
                  <p>{say(n.intro)}</p>
                </div>
              </header>
              <h3>{t(PLACES.find(p => p.id === where)!.name)}</h3>
              <ul className="gd-tips">
                {n.tips[where].map(x => (
                  <li key={x[0]}>{say(x)}</li>
                ))}
              </ul>
              <h3>{t('Often comes with it')}</h3>
              <div className="fx-row">
                {n.see.map(id => {
                  const x = SITUATIONS.find(y => y.id === id)!;
                  return (
                    <button key={id} className="btn sm" onClick={() => pick(id)}>
                      {say(x.title)}
                    </button>
                  );
                })}
              </div>
              <h3>{t('When to ask for help')}</h3>
              <p>{say(n.ask)}</p>
              <Foot from={n.from} onPrint={() => printPart(paper.current)}>
                <button className="btn pri" onClick={() => go('places')}>
                  <Icon name="pin" size={17} /> {t('Find a therapist near you')}
                </button>
              </Foot>
            </article>
          )}
        </div>
      </div>
      <p className="fx-small gd-note">
        {t(
          'These guides are general. Someone who knows your child, like a therapist or a doctor, comes first. In danger, call the emergency number: 999 in Malaysia.',
        )}
      </p>
    </>
  );
}

function Foot({ from, children, onPrint }: { from: readonly string[]; children?: React.ReactNode; onPrint: () => void }) {
  return (
    <footer>
      <div className="fx-row gd-do">
        {children}
        <button className="btn ghost" onClick={onPrint}>
          <Icon name="file" size={17} /> {t('Print')}
        </button>
      </div>
      <p className="fx-small">
        {t('Written in our own words, with this public advice as our guide:')}{' '}
        {from.map((id, i) => (
          <span key={id}>
            {i > 0 && ', '}
            <a href={SOURCES[id]!.url} target="_blank" rel="noopener noreferrer">
              {SOURCES[id]!.who}
            </a>
          </span>
        ))}
        .
      </p>
    </footer>
  );
}

export function open(arg: string): void {
  openGrown(
    'guides',
    t('Guides'),
    t('What to do when it happens, for home, the classroom and everyone else at school.'),
    <GuidesPage arg={arg} />,
  );
}
