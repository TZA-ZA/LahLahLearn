/* Settings, "Calm breaks": when they begin by themselves, and what the last ones were like. */
import { useState } from 'react';
import { child, firstName } from '../kit/app';
import { locale, t } from '../kit/i18n';
import { Icon, Tabs, Toggle } from '../kit/ui';
import { openCalm } from './bridge';
import { notes, SEEN } from './open';
import type { When } from './signs';
import './strings';
import { change, settings } from './watcher';

const END = { better: 'Felt better', left: 'Closed it', told: 'Used the cards to tell somebody' } as const;

export function CalmSettings() {
  const [, again] = useState(0),
    s = settings(),
    name = firstName(),
    auto = s.auto !== false,
    list = notes().slice(0, 6);
  const set = (k: Parameters<typeof change>[0]) => {
    change(k);
    again(n => n + 1);
  };
  if (!child()) return null;
  return (
    <>
      <Toggle
        on={auto}
        onChange={on => set({ auto: on })}
        hint={t(
          'The calm corner opens when {name} jumps between pages or browser tabs, bangs on the screen or shakes the tablet, and when a helper sees an upset face or hands over the ears.',
          { name },
        )}
      >
        {t('Start by itself')}
      </Toggle>
      {auto && (
        <>
          <div className="se-row">
            <div>
              <b>{t('How soon')}</b>
              <small>{t('Earlier means more breaks, and more that were not needed.')}</small>
            </div>
            <Tabs<When>
              label={t('How soon')}
              value={s.when ?? 'usual'}
              onChange={when => set({ when })}
              options={[
                { id: 'early', label: t('Early') },
                { id: 'usual', label: t('Normal') },
                { id: 'late', label: t('Late') },
              ]}
            />
          </div>
          <Toggle on={!!s.ask} onChange={ask => set({ ask })} hint={t('A small question comes first, and {name} can say no.', { name })}>
            {t('Ask first')}
          </Toggle>
        </>
      )}
      <div className="se-row">
        <div>
          <b>{t('See the calm corner')}</b>
          <small>{t('Try it once together, so that {name} knows it.', { name })}</small>
        </div>
        <button className="btn pri" onClick={() => openCalm()}>
          {t('Open it')}
        </button>
      </div>
      <h2 className="h3 ca-last">{t('Last calm breaks')}</h2>
      {list.length ? (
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
                  {n.auto ? t('Started by itself') + (n.why[0] ? ': ' + t(SEEN[n.why[0]]) : '') : t('{name} opened it', { name })}.{' '}
                  {t(END[n.end])}
                  {n.breaths ? ' · ' + t(n.breaths === 1 ? '1 breath' : '{n} breaths', { n: n.breaths }) : ''}
                </small>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="fx-small">{t('None yet.')}</p>
      )}
      <p className="fx-small">
        {t('It can miss a moment or be wrong. When {name} says "I am okay", that sign counts less next time.', { name })}
      </p>
      {s.learned && Object.values(s.learned).some(v => (v ?? 1) < 0.98) && (
        <button className="btn sm ghost" onClick={() => set({ learned: {} })}>
          {t('Forget what it learned')}
        </button>
      )}
    </>
  );
}
