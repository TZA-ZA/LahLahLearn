/* The page of a lesson group as families know it: a way back, the chalkboard and numbered cards. The styles are the app's
   own ones (src/styles/app/classroom.css and notebook-lists.css). */
import { type CSSProperties, type ReactNode } from 'react';
import { pip } from '../../app/core/buddy.js';
import { go } from './app';
import { t } from './i18n';
import './board.css';
import { Icon, useBusy } from './ui';

export const INK = { sun: '#c98a12', coral: '#d4654a', green: '#3f9a62', sky: '#3a7fc0' };

export function BackRow({ to, children }: { to: string; children?: ReactNode }) {
  return (
    <div className="kq-top gr-top">
      <button type="button" className="btn lg kq-back" onClick={() => go(to)}>
        <Icon name="arrow" size={22} className="flip" /> {t('Back')}
      </button>
      {children}
    </div>
  );
}

/** Only on the pages to play on. */
function Busy() {
  useBusy();
  return null;
}

export function Board(props: {
  title: string;
  /** the small line over the title */
  over: string;
  sub?: string;
  back: string;
  ink: string;
  done?: number;
  total?: number;
  /** where the yellow button goes */
  start?: string;
  /** a page to play on: on phones the title moves beside the way back, so the film is in sight */
  slim?: boolean;
  children: ReactNode;
}) {
  const { title, over, sub, back, ink, done = 0, total = 0, start, slim, children } = props;
  return (
    <div className={'wrap gr gr2 skl' + (slim ? ' slim' : '')} style={{ '--lc': ink, maxWidth: 1100 } as CSSProperties}>
      {slim && <Busy />}
      <BackRow to={back}>{slim && <b className="sk-slim">{title}</b>}</BackRow>
      <div className="sk-board">
        <div className="sk-chalk">
          <span className="sk-eb">{over}</span>
          <h2>{title}</h2>
          {sub && <p className="gr-chalkp">{sub}</p>}
          {!!total && (
            <div className="sk-prog">
              <span className="sk-bar">
                <i style={{ width: Math.round((done / total) * 100) + '%' }} />
              </span>
              <small>
                {done}/{total}
              </small>
            </div>
          )}
          {start && (
            <button type="button" className="sk-go" onClick={() => go(start)}>
              {done >= total ? t('Again') : t('Start')} <Icon name="arrow" size={18} />
            </button>
          )}
        </div>
        <div className="sk-teacher" aria-hidden="true" dangerouslySetInnerHTML={{ __html: pip(150) }} />
      </div>
      {children}
    </div>
  );
}

export interface Ticket {
  id: string;
  name: string;
  sub: string;
  done: boolean;
  to: string;
}
/** the first one that is not done yet */
export const nextOf = (list: Ticket[]): Ticket | undefined => list.find(x => !x.done) ?? list[0];

export function Tickets({ list }: { list: Ticket[] }) {
  const now = list.find(x => !x.done);
  return (
    <div className="gr-list">
      {list.map((x, i) => (
        <button
          type="button"
          key={x.id}
          className={'sk-nb' + (x.done ? ' done' : x === now ? ' now' : '')}
          onClick={() => go(x.to)}
          aria-label={`${x.name}. ${x.sub}${x.done ? '. ' + t('Done') : ''}`}
        >
          <span className="sk-pg" aria-hidden="true">
            {i + 1}
          </span>
          <span className="gr-nbt">
            <b>{x.name}</b>
            <small>{x.sub}</small>
          </span>
          <span className="sk-st" aria-hidden="true">
            <Icon name={x.done ? 'check' : 'arrow'} size={18} />
          </span>
        </button>
      ))}
    </div>
  );
}
