/* "Are you okay?" and "Help": the two screens a child sees when Safety watch is worried. Big pictures, few words, a voice. */
import { useEffect, useRef, useState } from 'react';
import { phoneShow, sfCountry } from '../../app/care/alert-settings.js';
import { pip } from '../../app/core/buddy.js';
import { chime, say } from '../kit/app';
import { t } from '../kit/i18n';
import { Icon } from '../kit/ui';
import type { Danger } from './body';
import { settings } from './safety';

const SECONDS = 20;

export function AskOkay({ kind, onDone }: { kind: Danger; onDone: (how: 'ok' | 'help' | 'silent') => void }) {
  const [left, setLeft] = useState(SECONDS);
  const okRef = useRef<HTMLButtonElement>(null),
    doneRef = useRef(onDone);
  useEffect(() => {
    doneRef.current = onDone;
  });
  const title = kind === 'away' ? t('Are you still there?') : t('Are you okay?');
  useEffect(() => {
    okRef.current?.focus();
    say(
      kind === 'away'
        ? t('Are you still there? Come back, or tap the green button.')
        : t('Are you okay? Tap the green button if you are okay.'),
    );
    chime(3, true);
    let n = SECONDS;
    const id = setInterval(() => {
      n--;
      setLeft(n);
      if (n % 4 === 0) chime(3, true);
      if (n > 0) return;
      clearInterval(id);
      doneRef.current('silent');
    }, 1000);
    return () => clearInterval(id);
  }, [kind]);
  return (
    <div className="sw-ov" role="alertdialog" aria-modal="true" aria-labelledby="waAsk">
      <div className="sw-card">
        <span className="sw-pip" aria-hidden="true" dangerouslySetInnerHTML={{ __html: pip(140) as string }} />
        <h2 id="waAsk">{title}</h2>
        <div className="sw-ring" aria-hidden="true">
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" />
            <circle
              cx="60"
              cy="60"
              r="52"
              pathLength={SECONDS}
              strokeDasharray={SECONDS}
              strokeDashoffset={SECONDS - left}
              transform="rotate(-90 60 60)"
            />
          </svg>
          <b>{left}</b>
        </div>
        <div className="sw-btns">
          <button ref={okRef} className="sw-ok" onClick={() => onDone('ok')}>
            <Icon name="check" size={54} />
            <span>{t('I’m okay')}</span>
          </button>
          <button className="sw-help" onClick={() => onDone('help')}>
            <Icon name="shield" size={50} />
            <span>{t('Help')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function HelpNow({ practice, told, onClose }: { practice: boolean; told: boolean; onClose: () => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const people = (settings().contacts ?? []).filter(c => c.p),
    sos = String(sfCountry()?.[4] ?? '112');
  useEffect(() => {
    boxRef.current?.querySelector<HTMLElement>('a, button')?.focus();
    let n = 0;
    const id = setInterval(() => {
      chime(5, true);
      if (++n > 8) clearInterval(id);
    }, 1500);
    return () => clearInterval(id);
  }, []);
  return (
    <div className="sw-ov sw-em" role="alertdialog" aria-modal="true" aria-labelledby="waHelp">
      <div className="sw-card" ref={boxRef}>
        <h2 id="waHelp">{t('Help is on the way')}</h2>
        <p>
          {practice
            ? t('This is only a practice. Nobody has been told.')
            : told
              ? t('Your grown-ups have been told. Tap a picture to call.')
              : t('Tap a picture to call.')}
        </p>
        <div className="sw-calls">
          {people.map(c => (
            <a key={c.p} className="sw-call" href={`tel:${c.p!.replace(/[^\d+]/g, '')}`}>
              <Icon name="user" size={30} />
              <b>{c.n || t('Call')}</b>
              <small>{phoneShow(c.p!) as string}</small>
            </a>
          ))}
          <a className="sw-call sos" href={`tel:${sos}`} onClick={e => practice && e.preventDefault()}>
            <Icon name="shield" size={30} />
            <b>{sos}</b>
            <small>{t('Emergency')}</small>
          </a>
        </div>
        <button className="btn lg" onClick={onClose}>
          <Icon name="check" size={20} /> {t('I’m okay now')}
        </button>
      </div>
    </div>
  );
}
