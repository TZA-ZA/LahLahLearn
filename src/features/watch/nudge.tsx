/* "Let us rest a moment": a friendly offer when a child looks tired, upset or far away. At most one every ten minutes. */
import { useEffect } from 'react';
import { calmOpen } from '../../app/billing/trial.js';
import { autoCalm, openCalm } from '../../app/calm/session.js';
import { $, progress, save, sayIfOn, signedIn, today, todayStr } from '../kit/app';
import { t } from '../kit/i18n';
import { mountIn } from '../kit/mount';
import './strings';
import './watch.css';

export type Why = 'focus' | 'upset' | 'tired' | 'breath';
const WAIT = 10 * 60_000;
const next = { face: 0, breath: 0 };

const TEXT: Record<Why, { title: string; text: string }> = {
  focus: { title: 'Let us pause together.', text: 'Pip is happy to wait. No hurry.' },
  upset: { title: 'Feeling upset? Let us breathe together.', text: 'Breathe in slowly. Breathe out softly.' },
  tired: { title: 'You look sleepy. Let us rest.', text: 'Breathe in slowly. Breathe out softly.' },
  breath: { title: 'Let us rest a moment.', text: 'Breathe in slowly. Breathe out softly.' },
};

function Offer({ why, onClose }: { why: Why; onClose: (rest: boolean) => void }) {
  useEffect(() => {
    const id = setTimeout(() => onClose(false), 30_000);
    return () => clearTimeout(id);
  }, [onClose]);
  return (
    <div className="nudge" role="status">
      <div className="wa-offer">
        <b>{t(TEXT[why].title)}</b>
        <span>{t(TEXT[why].text)}</span>
      </div>
      <div className="wa-row">
        <button className="btn sun sm" onClick={() => onClose(true)}>
          {t('Calm break')}
        </button>
        <button className="btn ghost sm" onClick={() => onClose(false)}>
          {t('Not now')}
        </button>
      </div>
    </div>
  );
}

let open = false;
export function nudge(why: Why): void {
  const from = why === 'breath' ? 'breath' : 'face',
    g = progress();
  if (Date.now() < next[from] || calmOpen || open || !signedIn() || !g) return;
  next[from] = Date.now() + WAIT;
  const day = todayStr();
  if (why === 'breath') {
    const b = ((g.breath as Record<string, number[]>)[day] ??= [0, 0, 0]);
    b[0]!++;
  } else {
    const name = why === 'upset' ? 'upsetN' : 'focusN',
      n = ((g[name] as Record<string, number> | undefined) ?? (g[name] = {})) as Record<string, number>;
    n[day] = (n[day] ?? 0) + 1;
  }
  save();
  if (autoCalm(why)) return;
  open = true;
  const close = mountIn(
    document.body,
    <Offer
      why={why}
      onClose={rest => {
        if (!open) return;
        open = false;
        close();
        if (!rest) return;
        (g.breaks as number)++;
        (today() as { breaks: number }).breaks++;
        save();
        openCalm();
        $('#overlay')?.focus?.();
      }}
    />,
  );
  sayIfOn(t(TEXT[why].title));
}
