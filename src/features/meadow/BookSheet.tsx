/* The explorer's book: sixteen small things to find in the meadow. */
import { useEffect, useState } from 'react';
import { hear } from '../kit/app';
import { t } from '../kit/i18n';
import { Dialog, Icon } from '../kit/ui';
import { book, FINDS, portraits } from './finds';

export function BookSheet({ onClose }: { onClose: () => void }) {
  const [pics, setPics] = useState<Record<string, string>>({});
  useEffect(() => {
    let here = true;
    void import('three').then(
      T =>
        here &&
        setPics(
          portraits(
            T,
            FINDS.map(f => f.id),
          ),
        ),
    );
    return () => {
      here = false;
    };
  }, []);
  return (
    <Dialog label={t('Explorer’s book')} onClose={onClose} wide className="mw-pages">
      <h2>{t('Explorer’s book')}</h2>
      <p>{t('Five small things hide in the meadow every day. Look for the sparkles.')}</p>
      <ul>
        {FINDS.map(f => {
          const has = !!book()[f.id];
          return (
            <li key={f.id} className={has ? 'has' : ''}>
              <span className="mw-thing">{pics[f.id] && <img src={pics[f.id]} alt="" width={110} height={110} />}</span>
              <b>{has ? t(f.name) : '?'}</b>
              {has ? <p>{t(f.text)}</p> : <p className="fx-small">{t('Not found yet')}</p>}
              {has && (
                <button className="mw-hear" aria-label={t('Hear about the {name}', { name: t(f.name) })} onClick={() => hear(t(f.text))}>
                  <Icon name="vol" size={16} />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Dialog>
  );
}
