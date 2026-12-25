/* Privacy, terms, refunds, storage and contact: one plain page for all of them. */
import { Fragment } from 'react';
import { go, language, signedIn } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Back } from '../kit/ui';
import { lineOf } from '../kit/voice';
import { CONTACT } from './contact';
import './legal.css';
import { PRIVACY } from './privacy';
import './strings';
import { COOKIES, REFUNDS, TERMS } from './terms';
import { bits, type Block, dateText, type Doc, type DocId, isList, isRows, SINCE, type T3 } from './types';

const DOCS: Record<DocId, Doc> = { privacy: PRIVACY, terms: TERMS, refunds: REFUNDS, cookies: COOKIES, contact: CONTACT };

function Text({ x }: { x: T3 }) {
  return bits(lineOf(x)).map((b, i) =>
    !b.to ? (
      <Fragment key={i}>{b.text}</Fragment>
    ) : b.to.startsWith('#') ? (
      <button key={i} className="lw-link" onClick={() => go(b.to!.slice(1))}>
        {b.text}
      </button>
    ) : (
      <a key={i} href={b.to} {...(b.to.startsWith('https') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
        {b.text}
      </a>
    ),
  );
}
function Part({ b }: { b: Block }) {
  if (isRows(b))
    return (
      <dl>
        {b.rows.map(([name, text]) => (
          <div key={name[0]}>
            <dt>{lineOf(name)}</dt>
            <dd>
              <Text x={text} />
            </dd>
          </div>
        ))}
      </dl>
    );
  if (isList(b))
    return (
      <ul>
        {b.list.map(x => (
          <li key={x[0]}>
            <Text x={x} />
          </li>
        ))}
      </ul>
    );
  return (
    <p>
      <Text x={b} />
    </p>
  );
}

function Legal({ d }: { d: Doc }) {
  const jump = (id: string) => document.getElementById('lw-' + id)?.scrollIntoView({ block: 'start' });
  return (
    <div className="wrap lw">
      <Back to={signedIn() ? 'dashboard' : 'welcome'} />
      <header>
        <h1>{lineOf(d.name)}</h1>
        <p>
          <Text x={d.lead} />
        </p>
        {d.id !== 'contact' && (
          <small>{t('In effect since {date}', { date: dateText(SINCE, { en: 0, ms: 1, zh: 2 }[language()] as 0 | 1 | 2) })}</small>
        )}
      </header>
      {d.s.length > 5 && (
        <details className="lw-toc" open={innerWidth > 900}>
          <summary>{t('On this page')}</summary>
          <ol>
            {d.s.map(s => (
              <li key={s.id}>
                <button onClick={() => jump(s.id)}>{lineOf(s.h)}</button>
              </li>
            ))}
          </ol>
        </details>
      )}
      <article>
        {d.s.map(s => (
          <section key={s.id} id={'lw-' + s.id} aria-labelledby={'lwh-' + s.id}>
            <h2 id={'lwh-' + s.id}>{lineOf(s.h)}</h2>
            {s.b.map((b, i) => (
              <Part key={i} b={b} />
            ))}
          </section>
        ))}
      </article>
    </div>
  );
}

export function open(id: string): void {
  mountPage(<Legal d={DOCS[id as DocId] ?? PRIVACY} />);
}
