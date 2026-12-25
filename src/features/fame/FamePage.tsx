/* Stars of the month. Children see a first name and stars, and only when their grown-up said yes. */
import { useEffect, useReducer, useState } from 'react';
import { buddySVG } from '../../app/core/buddy.js';
import { leftTxt } from '../../app/core/progress.js';
import { lbRows, setLbRefresh } from '../../app/family/stars.js';
import { tr } from '../../app/i18n/translate.js';
import { lbRemember } from '../../app/world/journey-bridge.js';
import { child, go, goGrownUp } from '../kit/app';
import { locale, t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Head, Icon, Tabs } from '../kit/ui';
import './fame.css';
import './strings';

interface Row {
  id: string;
  name: string;
  me?: boolean;
  rank: number;
  val: number;
}
const GIFTS: [string, number][] = [
  ['Unicorn ride and {n} gems', 50],
  ['Horse ride and {n} gems', 30],
  ['Pony ride and {n} gems', 15],
];
/** never more than a first name */
const first = (name: string): string => name.trim().split(/\s+/)[0]!.slice(0, 14);

function FamePage() {
  const [kind, setKind] = useState<'month' | 'games'>('month'),
    [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    setLbRefresh(again);
    return () => void setLbRefresh(null);
  }, []);
  const rows = (lbRows(kind) as Row[]).filter(r => r.val > 0 || r.me),
    me = rows.find(r => r.me),
    top = rows.slice(0, 10),
    list = me && !top.includes(me) ? [...top, me] : top,
    on = !!child()?.prefs?.lb;
  useEffect(() => {
    if (kind === 'month') lbRemember(me);
  });
  return (
    <div className="wrap fm">
      <Head
        title={t('Hall of Fame')}
        back="room-play"
        right={
          <button className="btn" onClick={() => go('community-kids')}>
            <Icon name="heart" size={20} /> {t('Show and tell')}
          </button>
        }
      />
      <Tabs
        label={t('Which stars')}
        value={kind}
        onChange={setKind}
        options={[
          { id: 'month', label: t('All stars') },
          { id: 'games', label: t('From games') },
        ]}
      />
      {list.length ? (
        <ol className="fm-list">
          {list.map(r => (
            <li key={r.id} className={(r.me ? 'me ' : '') + (r.rank <= 3 && r.val > 0 ? 'fm-' + r.rank : '')}>
              <b className="fm-n" aria-label={t('Place {n}', { n: r.rank })}>
                {r.val > 0 ? r.rank : ''}
              </b>
              {r.me && (
                <span
                  className="fm-bud"
                  dangerouslySetInnerHTML={{ __html: buddySVG(child()?.buddy, 52, r.rank <= 3 && r.val > 0 ? 'cheer' : 'hello') }}
                />
              )}
              <span className="fm-who">
                {first(r.name)}
                {r.me && <small>{t('You')}</small>}
              </span>
              <span className="fm-stars">
                {r.val.toLocaleString(locale())} <Icon name="star" size={18} />
              </span>
            </li>
          ))}
        </ol>
      ) : (
        <p className="fm-none">{t('Nobody is on the list yet this month.')}</p>
      )}
      {!on && (
        <section className="fm-join">
          <p>
            <b>{t('Would you like to be on the list? Ask a grown-up.')}</b> {t('Others see the first name and the stars. Nothing else.')}
          </p>
          <button className="btn sm" onClick={() => goGrownUp('profile-account')}>
            <Icon name="lock" size={16} /> {t('For grown-ups: switch it on')}
          </button>
        </section>
      )}
      <section className="fm-gifts">
        <h2>
          {t('A gift for the first three')} <small>{tr(leftTxt())}</small>
        </h2>
        <ol>
          {GIFTS.map(([g, n], i) => (
            <li key={g} className={'fm-' + (i + 1)}>
              <b className="fm-n">{i + 1}</b>
              {t(g, { n })}
            </li>
          ))}
        </ol>
        <p>{t('It waits in the 3D Journey on the first day of the next month.')}</p>
      </section>
    </div>
  );
}
export function open(): void {
  mountPage(<FamePage />);
}
