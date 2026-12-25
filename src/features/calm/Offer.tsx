/* "Shall we rest a moment?" A small card with two answers. It goes away by itself. */
import { useEffect, useRef } from 'react';
import { buddy } from '../../app/core/buddy.js';
import { sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import './calm.css';
import './strings';

export function Offer({ kind, onDone }: { kind: 'rest' | 'tired' | 'focus'; onDone: (yes: boolean | null) => void }) {
  const doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });
  const words = {
    rest: t('Shall we rest a moment?'),
    tired: t('You look sleepy. Shall we rest?'),
    focus: t('No hurry. Shall we rest a moment?'),
  }[kind];
  useEffect(() => {
    sayIfOn(words);
    const id = setTimeout(() => doneRef.current(null), 25_000);
    return () => clearTimeout(id);
  }, [words]);
  return (
    <div className="ca-offer" role="alertdialog" aria-label={words}>
      <img src={`assets/pip/${buddy() as string}-calm.webp`} alt="" width={84} height={84} />
      <b>{words}</b>
      <div>
        <button className="ca-ok" onClick={() => onDone(true)}>
          {t('Yes, rest')}
        </button>
        <button className="ca-soft" onClick={() => onDone(false)}>
          {t('I am okay')}
        </button>
      </div>
    </div>
  );
}
