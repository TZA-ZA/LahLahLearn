/* Help for one page. Pip says each line, and the line that is being read lights up. */
import { useEffect, useRef, useState } from 'react';
import { child } from '../kit/app';
import { t } from '../kit/i18n';
import { mountIn } from '../kit/mount';
import { Dialog, Icon } from '../kit/ui';
import { type Line, lineOf, read, stopSay } from '../kit/voice';
import { HELP } from './lines';
import './help.css';
import './strings';

function HelpCard({ k, onClose }: { k: string; onClose: () => void }) {
  const { name, lines } = HELP[k]!;
  const [lit, setLit] = useState(-1);
  const stop = useRef<() => void>(() => undefined);
  const start = (asked: boolean) => {
    stop.current();
    let i = 0;
    const next = () => {
      const x = lines[i];
      if (!x) return setLit(-1);
      setLit(i++);
      stop.current = read([x[1]] as Line[], next, asked);
    };
    next();
  };
  useEffect(() => {
    // opened by a tap on "?", so it is read when the voice is on
    const id = child()?.prefs?.voice ? window.setTimeout(() => start(false), 350) : 0;
    return () => {
      window.clearTimeout(id);
      stop.current();
      stopSay();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Dialog label={lineOf(name)} onClose={onClose} className="he">
      <header>
        <img src="assets/pip/pip-talk.webp" alt="" width={84} height={84} />
        <h2>{lineOf(name)}</h2>
      </header>
      <ul>
        {lines.map(([icon, x], i) => (
          <li key={i} className={lit === i ? 'on' : ''}>
            <Icon name={icon} size={24} />
            <span>{lineOf(x)}</span>
          </li>
        ))}
      </ul>
      <footer>
        <button className="fx-round" onClick={() => start(true)} aria-label={t('Hear it')}>
          <Icon name="vol" size={24} />
        </button>
        <button className="btn pri lg" data-autofocus onClick={onClose}>
          {t('OK')}
        </button>
      </footer>
    </Dialog>
  );
}

let close: () => void = () => undefined;
export function showHelp(k: string): void {
  close();
  if (!HELP[k]) return;
  close = mountIn(document.body, <HelpCard k={k} onClose={() => close()} />);
}
export const hideHelp = (): void => close();
