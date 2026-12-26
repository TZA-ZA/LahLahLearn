/* Settings, Helpers, "Calm breaks": when they begin by themselves, and what the last ones were like. */
import { useState } from 'react';
import { child, firstName, language } from '../kit/app';
import { locale, t } from '../kit/i18n';
import { Icon, Toggle } from '../kit/ui';
import { openCalm } from './bridge';
import { answer, notes, SEEN } from './open';
import type { When } from './signs';
import './strings';
import { change, settings } from './watcher';

const WHEN: [When, string][] = [
  ['early', 'Early'],
  ['usual', 'Normal'],
  ['late', 'Late'],
];
const END = { better: 'Felt better', left: 'Closed it', told: 'Used the cards to tell somebody' } as const;

export function CalmSettings() {
  const [, again] = useState(0),
    s = settings(),
    name = firstName(),
    auto = s.auto !== false,
    list = notes().slice(0, 6),
    [colon, stop] = language() === 'zh' ? ['：', '。'] : [': ', '. '],
    // only the newest ones are asked about: nobody remembers the others
    fresh = list.filter(n => n.auto && n.why[0] && n.why[0] !== 'tired').slice(0, 3);
  const set = (k: Parameters<typeof change>[0]) => {
    change(k);
    again(n => n + 1);
  };
  if (!child()) return null;
  return (
    <div className="card stack ca-set">
      <div className="row">
        <span className="x3ico">
          <Icon name="cloud" size={26} />
        </span>
        <div className="stack">
          <h3>{t('Calm breaks')}</h3>
          <span className="muted small">{t('Try it once together, so that {name} knows it.', { name })}</span>
        </div>
        <button className="btn sm" onClick={() => openCalm()}>
          {t('Open the calm corner')}
        </button>
      </div>
      <Toggle
        on={auto}
        onChange={on => set({ auto: on })}
        hint={t(
          'The calm corner opens when {name} jumps between pages or browser tabs, bangs on the screen or shakes the tablet, and when a helper hears crying, or sees an upset face or hands over the ears.',
          { name },
        )}
      >
        {t('Start by itself')}
      </Toggle>
      {auto && (
        <>
          <div className="row between">
            <div className="stack">
              <b>{t('How soon')}</b>
              <span className="muted small">{t('Earlier means more breaks, and more that were not needed.')}</span>
            </div>
            <div className="mini-seg" role="group" aria-label={t('How soon')}>
              {WHEN.map(([k, label]) => (
                <button
                  key={k}
                  className={(s.when ?? 'usual') === k ? 'on' : ''}
                  aria-pressed={(s.when ?? 'usual') === k}
                  onClick={() => set({ when: k })}
                >
                  {t(label)}
                </button>
              ))}
            </div>
          </div>
          <Toggle on={!!s.ask} onChange={ask => set({ ask })} hint={t('A small question comes first, and {name} can say no.', { name })}>
            {t('Ask first')}
          </Toggle>
        </>
      )}
      <details open={fresh.some(n => n.ok === undefined)}>
        <summary>
          <b>{t('Last calm breaks')}</b> <span className="muted">{list.length || t('None yet.')}</span>
        </summary>
        <ul className="ca-notes">
          {list.map(n => (
            <li key={n.t}>
              <Icon name={n.auto ? 'spark' : 'hand'} size={20} />
              <span>
                <b>
                  {new Date(n.t).toLocaleString(locale(), {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'short',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </b>
                <small>
                  {n.auto ? t('Started by itself') + (n.why[0] ? colon + t(SEEN[n.why[0]]) : '') : t('{name} opened it', { name })}
                  {stop}
                  {t(END[n.end])}
                  {n.breaths ? ' · ' + t(n.breaths === 1 ? '1 breath' : '{n} breaths', { n: n.breaths }) : ''}
                </small>
                {n.ok !== undefined ? (
                  <small>{t(n.ok ? 'You said: it was needed.' : 'You said: it was not needed.')}</small>
                ) : (
                  fresh.includes(n) && (
                    <span className="ca-needed">
                      {([true, false] as const).map(ok => (
                        <button
                          key={String(ok)}
                          className="btn sm ghost"
                          onClick={() => {
                            answer(n, ok);
                            again(x => x + 1);
                          }}
                        >
                          {t(ok ? 'It was needed' : 'Not needed')}
                        </button>
                      ))}
                    </span>
                  )
                )}
              </span>
            </li>
          ))}
        </ul>
        <p className="muted small">
          {t('It can miss a moment or be wrong. It learns from your answers, and when {name} says "I am okay" or closes it at once.', {
            name,
          })}
        </p>
        {s.learned && Object.values(s.learned).some(v => (v ?? 1) < 0.98) && (
          <button className="btn sm ghost" onClick={() => set({ learned: {} })}>
            {t('Forget what it learned')}
          </button>
        )}
      </details>
    </div>
  );
}
