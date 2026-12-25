/* The small things Pip remembers. A child or a grown-up can take any of them away, or switch remembering off. */
import { useEffect, useState } from 'react';
import { t } from '../kit/i18n';
import { Icon, Toggle } from '../kit/ui';
import { forget, type Kept, line, memory, putBack, switchMemory } from './memory';
import { appLang } from './session';
import './strings';

const GROUPS = [
  ['About me', 'About'],
  ['Likes', 'Likes and dislikes'],
  ['Learning', 'Learning'],
] as const;

export function MemoryList() {
  const [, again] = useState(0),
    [gone, setGone] = useState<Kept | null>(null),
    m = memory(),
    l = appLang();
  useEffect(() => {
    if (!gone) return;
    const id = window.setTimeout(() => setGone(null), 6000);
    return () => window.clearTimeout(id);
  }, [gone]);
  return (
    <div className="pi-mem">
      <Toggle
        on={m.on}
        onChange={on => {
          switchMemory(on);
          again(n => n + 1);
        }}
        hint={t('Pip never keeps addresses, schools or phone numbers.')}
      >
        {t('Pip may remember small things')}
      </Toggle>
      {!m.items.length && <p className="muted">{t('Nothing yet. Tell Pip something like "my favourite colour is blue".')}</p>}
      {GROUPS.filter(([g]) => m.items.some(x => x.g === g)).map(([g, name]) => (
        <section key={g} className={m.on ? undefined : 'off'}>
          <h3>{t(name)}</h3>
          <ul>
            {m.items
              .filter(x => x.g === g)
              .map(x => (
                <li key={x.id}>
                  <span>{line(x, l)}</span>
                  <button
                    onClick={() => {
                      setGone(forget(x.id));
                      again(n => n + 1);
                    }}
                    aria-label={t('Forget: {x}', { x: line(x, l) })}
                  >
                    <Icon name="trash" size={17} />
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
      <div aria-live="polite">
        {gone && (
          <p className="pi-undo">
            {t('Forgotten.')}{' '}
            <button
              className="btn sm ghost"
              onClick={() => {
                putBack(gone);
                setGone(null);
              }}
            >
              {t('Bring it back')}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}
