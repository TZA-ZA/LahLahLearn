/* On top of the Care Circle: the child is hurt, what happened, and what to do now. It stays until a parent has seen it. */
import { useEffect, useState } from 'react';
import { nfyBell } from '../../app/care/bell.js';
import { teardowns } from '../../app/core/routes.js';
import { firstName } from '../kit/app';
import { locale, t } from '../kit/i18n';
import { mountIn } from '../kit/mount';
import { Icon } from '../kit/ui';
import { letter, load, type Row, seen, unseen } from './inbox';
import { HelpNumbers } from './Numbers';
import './hurt.css';
import './strings';

const when = (r: Row): string => {
  const d = new Date(r.created_at),
    today = d.toDateString() === new Date().toDateString();
  return d.toLocaleString(
    locale(),
    today
      ? { hour: 'numeric', minute: '2-digit' }
      : { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' },
  );
};

export function HurtCard() {
  const [list, setList] = useState<Row[]>(unseen);
  useEffect(() => {
    let on = true;
    const look = () =>
      void load()
        .then(fresh => {
          if (!on) return;
          setList(unseen());
          nfyBell(fresh);
        })
        .catch(() => undefined);
    look();
    const id = setInterval(look, 30_000);
    return () => {
      on = false;
      clearInterval(id);
    };
  }, []);
  if (!list.length) return null;
  // the most serious one first: somebody hurt them, then urgent, then the newest
  const first = list.find(r => r.kind !== 'pain') ?? list.find(r => r.urgent) ?? list[0]!,
    x = letter(first);
  return (
    <section className="hu-card" role="alert" data-notr="">
      <header>
        <Icon name="heart" size={26} />
        <h2>{first.kind === 'pain' && !first.urgent ? x.subject : t('{name} needs you now', { name: firstName() })}</h2>
        <time dateTime={first.created_at}>{when(first)}</time>
      </header>
      <p className="hu-line">{x.line}</p>
      {x.more.map(m => (
        <p key={m}>{m}</p>
      ))}
      {x.steps.length > 0 && (
        <ol>
          {x.steps.map(s => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      {first.kind === 'person' && <HelpNumbers />}
      {list.length > 1 && (
        <ul className="hu-more">
          {list
            .filter(r => r !== first)
            .slice(0, 5)
            .map(r => (
              <li key={r.id}>
                <time dateTime={r.created_at}>{when(r)}</time> {letter(r).line} {r.kind === 'pain' && letter(r).more[0]}
              </li>
            ))}
        </ul>
      )}
      <footer>
        <button
          className="btn pri"
          onClick={() => {
            void seen(list);
            setList([]);
            nfyBell(false);
          }}
        >
          {t('I have seen this')}
        </button>
        <small>{x.foot}</small>
      </footer>
    </section>
  );
}

/** The Care Circle draws itself again and again, so the last card is taken down first. */
let close: () => void = () => undefined;
export function show(box: HTMLElement): void {
  close();
  close = mountIn(box, <HurtCard />, teardowns as (() => void)[]);
}
