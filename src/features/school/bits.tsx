/* Small parts used on several school screens */
import { useState } from 'react';
import { toast } from '../kit/app';
import { friendly } from '../kit/cloud';
import { locale, t } from '../kit/i18n';
import { Icon } from '../kit/ui';
import { dayKey } from './example';
import type { Mark } from './types';

export const MARKS: { id: Mark; name: string }[] = [
  { id: 'here', name: 'Here' },
  { id: 'late', name: 'Late' },
  { id: 'away', name: 'Away' },
  { id: 'sick', name: 'Sick' },
];
const DRAWN: Record<Mark, string> = {
  here: 'M4 10.5l4 4 8-9',
  late: 'M10 5.5V10l3 2.5M10 2.5a7.5 7.5 0 110 15 7.500 7.500 0 010-15',
  away: 'M5 10h10',
  sick: 'M10 4.500v11M4.500 10h11',
};
export const Sign = ({ mark }: { mark: Mark }) => (
  <svg className="sc-sign" viewBox="0 0 20 20" width="16" height="16" aria-hidden="true">
    <path d={DRAWN[mark]} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
export const markName = (m: Mark): string => t(MARKS.find(x => x.id === m)!.name);

export const dateOf = (key: string): Date => new Date(key.slice(0, 10) + 'T12:00:00');
/** "Today", "Yesterday" or "Mon 21 Dec" */
export function niceDay(key: string, long = false): string {
  const k = key.length > 10 ? dayKey(new Date(key)) : key;
  if (k === dayKey()) return t('Today');
  if (k === dayKey(new Date(Date.now() - 864e5))) return t('Yesterday');
  return dateOf(k).toLocaleDateString(locale(), { weekday: long ? 'long' : 'short', day: 'numeric', month: 'short' });
}

export function Code({ value, label, onNew }: { value: string | null; label: string; onNew?: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="fx-row">
      <strong className="gu-code" aria-label={label}>
        {value ? value.replace(/(.{4})(?=.{2,4}$)/, '$1 ') : '····'}
      </strong>
      <button
        className="btn sm"
        disabled={!value}
        onClick={() =>
          navigator.clipboard?.writeText(value!).then(
            () => toast(t('Copied')),
            () => toast(value!),
          )
        }
      >
        <Icon name="copy" size={15} /> {t('Copy')}
      </button>
      {onNew && (
        <button
          className="btn sm ghost"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onNew();
              toast(t('New code made. The old one no longer works.'));
            } catch (e) {
              toast(friendly(e));
            }
            setBusy(false);
          }}
        >
          <Icon name="refresh" size={15} /> {t('New code')}
        </button>
      )}
    </div>
  );
}

/** A button that asks once more before it does something that cannot be taken back. */
export function Sure({
  children,
  ask,
  onYes,
  danger,
}: {
  children: string;
  ask: string;
  onYes: () => Promise<void> | void;
  danger?: boolean;
}) {
  const [sure, setSure] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!sure)
    return (
      <button type="button" className="btn sm ghost" onClick={() => setSure(true)}>
        {children}
      </button>
    );
  return (
    <span className="sc-sure" role="group" aria-label={ask}>
      <span>{ask}</span>
      <button
        type="button"
        className={'btn sm' + (danger ? ' sc-red' : ' pri')}
        disabled={busy}
        autoFocus
        onClick={async () => {
          setBusy(true);
          try {
            await onYes();
          } catch (e) {
            toast(friendly(e));
          }
          setBusy(false);
          setSure(false);
        }}
      >
        {children}
      </button>
      <button type="button" className="btn sm ghost" onClick={() => setSure(false)}>
        {t('Cancel')}
      </button>
    </span>
  );
}
