/* For grown-ups: how Pip finds his answers, what that uses, and what he remembers. */
import { useState } from 'react';
import { feat } from '../../app/billing/prices.js';
import { AI_MODELS, aiBal, aiModel } from '../../app/pip/credits.js';
import { child, go, save } from '../kit/app';
import { cloud } from '../kit/cloud';
import { locale, t } from '../kit/i18n';
import { MemoryList } from './MemoryList';
import './pip.css';
import './strings';

const LEVELS: Record<string, [string, string]> = {
  quick: ['Quick', 'Short and simple. Right for most questions.'],
  smart: ['Careful', 'Takes a little longer and explains more.'],
  deep: ['Thorough', 'Thinks the longest. For hard homework.'],
};

export function PipSettings() {
  const [, again] = useState(0),
    has = !!feat('ai') && !!cloud(),
    b = aiBal() as { left: number; allow: number; bonus: number },
    on = (aiModel() as { id: string }).id,
    n = (x: number) => x.toLocaleString(locale());
  return (
    <div className="pi-set">
      <section>
        <h2 className="h3">{t('Where his answers come from')}</h2>
        <p>
          {t(
            'Pip works out sums, spelling and animals by himself and looks the rest up in his own books, which we wrote for children. That is free, works without internet, and nothing your child writes leaves this device.',
          )}
        </p>
        <p>
          {has
            ? t(
                'When his books have no answer, Pip asks an AI helper on our server. It gets the question, the age and what your child likes, never a name, a school or a diagnosis.',
              )
            : t('With the Family plan Pip can also ask an AI helper on our server when his books have no answer.')}
        </p>
      </section>
      {has && (
        <section>
          <h2 className="h3">{t('The AI helper')}</h2>
          <p>
            <b className="pi-num">{n(b.left)}</b> {t('credits left this month')}
          </p>
          <div className="pi-meter" role="img" aria-label={t('{a} of {b} credits left', { a: n(b.left), b: n(b.allow + b.bonus) })}>
            <i style={{ width: `${Math.min(100, (b.left / Math.max(1, b.allow + b.bonus)) * 100)}%` }} />
          </div>
          <div className="pi-levels" role="radiogroup" aria-label={t('How long the helper thinks')}>
            {(AI_MODELS as { id: string; cost: number }[]).map(m => (
              <button
                key={m.id}
                role="radio"
                aria-checked={m.id === on}
                onClick={() => {
                  (child() as Record<string, unknown>).aiModel = m.id;
                  save(true);
                  again(x => x + 1);
                }}
              >
                <b>{t(LEVELS[m.id]![0])}</b>
                <span>{t(LEVELS[m.id]![1])}</span>
                <small>{m.cost === 1 ? t('1 credit for each answer') : t('{n} credits for each answer', { n: m.cost })}</small>
              </button>
            ))}
          </div>
          <button className="btn sm ghost" onClick={() => go('pricing-credits')}>
            {t('Add credits')}
          </button>
        </section>
      )}
      <section>
        <h2 className="h3">{t('What Pip remembers')}</h2>
        <MemoryList />
      </section>
      <section>
        <h2 className="h3">{t('Speaking to Pip')}</h2>
        <p>
          {t(
            'When your child uses the microphone, the browser turns speech into words. Some browsers send the sound to their maker for that. We never record or keep it.',
          )}
        </p>
      </section>
    </div>
  );
}
