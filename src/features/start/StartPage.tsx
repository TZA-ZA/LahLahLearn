/* The first page: a question out of a real lesson, real screens of the app, hand signs in four languages, and plain facts. */
import { lazy, type ReactNode, Suspense, useState } from 'react';
import { LANG, setLang } from '../../app/i18n/translate.js';
import { go, language } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Icon, Tabs } from '../kit/ui';
import { lineOf } from '../kit/voice';
import { ADULTS, FAQ, INSIDE, type Inside, PRIVATE, type Where } from './content';
import './start.css';
import './strings';

const Try = lazy(() => import('./Try'));
const Signs = lazy(() => import('./Signs'));

const LANGS: ['en' | 'ms' | 'zh', string][] = [
  ['en', 'English'],
  ['ms', 'Bahasa Melayu'],
  ['zh', '中文'],
];
export const Languages = () => (
  <div className="sa-lang" role="radiogroup" aria-label={t('Language')}>
    {LANGS.map(([id, name]) => (
      <button key={id} role="radio" aria-checked={LANG === id} lang={id} onClick={() => setLang(id)}>
        {name}
      </button>
    ))}
  </div>
);
const Shot = ({ id, alt }: { id: string; alt: string }) => (
  <img
    className="sa-phone"
    src={`assets/start/${language()}/${id}.webp`}
    alt={alt}
    width={546}
    height={1120}
    loading="lazy"
    decoding="async"
    draggable={false}
  />
);

function Look() {
  const [id, setId] = useState<Inside['id']>('lesson');
  const x = INSIDE.find(o => o.id === id)!;
  return (
    <section className="sa-look" aria-labelledby="saLook">
      <h2 id="saLook">{t('Look inside')}</h2>
      <div className="sa-two">
        <Shot key={id} id={id} alt={t('A screen of the app: {x}', { x: lineOf(x.name) })} />
        <ul>
          {INSIDE.map(o => (
            <li key={o.id} className={o.id === id ? 'on' : ''}>
              <button aria-expanded={o.id === id} onClick={() => setId(o.id)}>
                <Icon name={o.icon} size={24} /> {lineOf(o.name)}
              </button>
              {o.id === id && (
                <>
                  <p>{lineOf(o.text)}</p>
                  <Shot id={o.id} alt={t('A screen of the app: {x}', { x: lineOf(o.name) })} />
                </>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Adults() {
  const [id, setId] = useState<Where>('home');
  const x = ADULTS.find(o => o.id === id)!;
  return (
    <section className="sa-adults" aria-labelledby="saAdults">
      <h2 id="saAdults">{t('For the grown-ups around the child')}</h2>
      <Tabs label={t('Where')} value={id} options={ADULTS.map(o => ({ id: o.id, label: lineOf(o.name) }))} onChange={setId} />
      <div className="sa-two turned">
        <div className="sa-text">
          <h3>{lineOf(x.title)}</h3>
          <p>{lineOf(x.text)}</p>
          <p>{lineOf(x.more)}</p>
          <button className="btn lg" onClick={() => go(x.go)}>
            {lineOf(x.button)} <Icon name="arrow" size={18} />
          </button>
        </div>
        <Shot key={id} id={x.shot} alt={t('A screen of the app: {x}', { x: lineOf(x.name) })} />
      </div>
    </section>
  );
}

export const Questions = () => (
  <section className="sa-faq" aria-labelledby="saFaq">
    <h2 id="saFaq">{t('Questions')}</h2>
    {FAQ.map(x => (
      <details key={x.q[0]}>
        <summary>
          {lineOf(x.q)} <Icon name="arrow" size={18} />
        </summary>
        <p>{lineOf(x.a)}</p>
      </details>
    ))}
  </section>
);
export const Begin = ({ children }: { children?: ReactNode }) => (
  <div className="sa-begin">
    <button className="btn pri lg" onClick={() => go('auth-register')}>
      {t('Start free')} <Icon name="arrow" size={20} />
    </button>
    {children}
  </div>
);

function Start() {
  return (
    <div className="sa">
      <section className="sa-hero">
        <Languages />
        <div className="sa-top">
          <div className="sa-say">
            <h1>{t('Lessons that wait for your child')}</h1>
            <p>{t('Short lessons, stories, games and hand signs for ages 3 to 8, made with special needs in mind.')}</p>
            <Begin>
              <button className="btn lg" onClick={() => go('auth-login')}>
                {t('Log in')}
              </button>
            </Begin>
            <small>{t('Free while we are building. No card needed.')}</small>
          </div>
          <div className="sa-try">
            <Suspense fallback={<div className="sa-wait" />}>
              <Try />
            </Suspense>
          </div>
        </div>
        <picture>
          <source media="(max-width: 700px)" srcSet="assets/start/friends-s.webp" width={1180} height={600} />
          <img
            src="assets/start/friends.webp"
            alt={t('Six friends in a meadow. One builds a tower, one reads, one signs, one wears headphones because it is loud.')}
            width={1920}
            height={600}
            fetchPriority="high"
            draggable={false}
          />
        </picture>
      </section>
      <div className="wrap">
        <Look />
        <Suspense fallback={<div className="sa-wait" />}>
          <Signs />
        </Suspense>
        <Adults />
        <section className="sa-private" aria-labelledby="saPrivate">
          <h2 id="saPrivate">{t('What happens with your child’s data')}</h2>
          <ul>
            {PRIVATE.map(x => (
              <li key={x.icon}>
                <Icon name={x.icon} size={26} />
                <p>{lineOf(x.text)}</p>
              </li>
            ))}
          </ul>
          <button className="btn ghost" onClick={() => go('privacy')}>
            {t('Privacy policy')}
          </button>
        </section>
        <Questions />
        <section className="sa-end">
          <img src="assets/pip/pip-cheer.webp" alt="" width={220} height={220} loading="lazy" draggable={false} />
          <h2>{t('Try it with your child today')}</h2>
          <Begin />
        </section>
      </div>
    </div>
  );
}

export function open(): void {
  mountPage(<Start />);
}
