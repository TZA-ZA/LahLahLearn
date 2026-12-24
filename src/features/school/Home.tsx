/* What a parent sees of the class: homework, notices, attendance, and the page about what helps their child. */
import { useState } from 'react';
import { child, go, toast } from '../kit/app';
import { friendly } from '../kit/cloud';
import { locale, t } from '../kit/i18n';
import { useLoad } from '../kit/load';
import { Empty, Icon, Toggle } from '../kit/ui';
import { dateOf, markName, niceDay, Sign, Sure } from './bits';
import { ago, dayKey } from './example';
import { isEmpty, PlanDialog, Tags } from './Plan';
import type { Api, MyClass } from './types';

/** Four rows from Monday to Friday, ending with this week */
function month(): string[] {
  const monday = Date.now() - ((new Date().getDay() + 6) % 7) * 864e5;
  return [3, 2, 1, 0].flatMap(w => [0, 1, 2, 3, 4].map(d => dayKey(new Date(monday + (d - w * 7) * 864e5))));
}

export function Home({ api, mine, onChanged }: { api: Api; mine: MyClass; onChanged: () => Promise<void> }) {
  const { klass, child: kid } = mine;
  const hw = useLoad(() => api.homework(klass.id), 'mhw' + klass.id);
  const notices = useLoad(() => api.notices(klass.school_id, klass.id), 'mnot' + klass.id);
  const reg = useLoad(() => api.register([klass.id], ago(30)), 'mreg' + klass.id + kid.id);
  const plan = useLoad(() => api.plans([kid.id]), 'mplan' + kid.id);
  const [edit, setEdit] = useState(false);
  const [open, setOpen] = useState('');
  const [share, setShare] = useState(mine.share);
  const [days] = useState(month);
  const marks = reg.data?.[klass.id]?.[kid.id] ?? {};
  const mine_ = plan.data?.[kid.id];
  const playing = !api.example && child()?.kid === kid.id;
  return (
    <div className="gu-two">
      <div className="fx-stack">
        <section className="gu-box">
          <h2>{t('Homework')}</h2>
          {hw.err && <p className="fx-err">{hw.err}</p>}
          {hw.data && !hw.data.length && <p className="fx-small">{t('Nothing to do right now.')}</p>}
          <ul className="sc-notices">
            {hw.data?.map(h => {
              const done = h.done.includes(kid.id);
              return (
                <li key={h.id} className={done ? 'done' : ''}>
                  <div className="gu-top">
                    <h3>{t(h.title)}</h3>
                    {done ? (
                      <small className="sc-ok">
                        <Icon name="check" size={15} /> {t('Done')}
                      </small>
                    ) : (
                      h.due_on && <small>{t('Due: {day}', { day: niceDay(h.due_on) })}</small>
                    )}
                  </div>
                  {h.note && <p>{h.note}</p>}
                  {!done && (
                    <div className="fx-row">
                      {playing && (
                        <button className="btn sm pri" onClick={() => go(h.route)}>
                          {t('Start')}
                        </button>
                      )}
                      <button
                        className="btn sm"
                        onClick={async () => {
                          try {
                            await api.finish(h.id, kid.id);
                            await hw.again();
                          } catch (e) {
                            toast(friendly(e));
                          }
                        }}
                      >
                        {t('We did it')}
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
        <section className="gu-box">
          <h2>{t('Notices')}</h2>
          {notices.data && !notices.data.length && <p className="fx-small">{t('Nothing from the school yet.')}</p>}
          <ul className="sc-notices">
            {notices.data?.map(n => (
              <li key={n.id} className={n.read ? '' : 'new'}>
                <button
                  className="sc-open"
                  aria-expanded={open === n.id}
                  onClick={() => {
                    setOpen(open === n.id ? '' : n.id);
                    if (!n.read)
                      void api
                        .seen(n.id)
                        .then(notices.again)
                        .catch(() => undefined);
                  }}
                >
                  <span>
                    <b>{n.title}</b>
                    <small>
                      {n.by_name}, {niceDay(n.created_at)}
                    </small>
                  </span>
                  {!n.read && <em>{t('New')}</em>}
                  <Icon name="chev" size={17} />
                </button>
                {open === n.id && <p>{n.body}</p>}
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="fx-stack">
        <section className="gu-box">
          <h2>{t('What helps {name}', { name: kid.name })}</h2>
          {plan.data && isEmpty(mine_) ? (
            <p className="fx-small">
              {t(
                'One page for the teacher: what your child loves, what is hard, and what works at home. It takes five minutes and helps from the first day.',
              )}
            </p>
          ) : (
            mine_ && (
              <>
                {mine_.first && <p className="sc-first">{mine_.first}</p>}
                <Tags plan={mine_} names />
              </>
            )
          )}
          <button className={'btn' + (isEmpty(mine_) ? ' pri' : '')} disabled={!plan.data} onClick={() => setEdit(true)}>
            {isEmpty(mine_) ? t('Write it') : t('Read, change or print')}
          </button>
        </section>
        <section className="gu-box">
          <h2>{t('Attendance')}</h2>
          <ol className="sc-month">
            {days.slice(0, 5).map(d => (
              <li key={'h' + d} className="head" aria-hidden="true">
                {dateOf(d).toLocaleDateString(locale(), { weekday: 'narrow' })}
              </li>
            ))}
            {days.map(d => (
              <li
                key={d}
                className={marks[d] ? 'm-' + marks[d] : d > dayKey() ? 'later' : ''}
                title={niceDay(d) + (marks[d] ? ': ' + markName(marks[d]!) : '')}
              >
                <span className="fx-sr">
                  {niceDay(d)}: {marks[d] ? markName(marks[d]!) : t('not marked')}
                </span>
                {marks[d] && <Sign mark={marks[d]!} />}
                <small aria-hidden="true">{Number(d.slice(8))}</small>
              </li>
            ))}
          </ol>
          <p className="fx-small">
            {marks[dayKey()]
              ? t('Today: {mark}', { mark: markName(marks[dayKey()]!) })
              : t('The last four weeks. Today is not marked yet.')}
          </p>
        </section>
        <section className="gu-box">
          <Toggle
            on={share}
            hint={t('Minutes, lessons, skills and the page above. Switch it off and the teacher sees only the name.')}
            onChange={async v => {
              setShare(v);
              try {
                await api.share(klass.id, kid.id, v);
              } catch (e) {
                setShare(!v);
                toast(friendly(e));
              }
            }}
          >
            {t('The teacher can see {name}’s progress', { name: kid.name })}
          </Toggle>
          <Sure
            ask={t('{name} leaves {class}.', { name: kid.name, class: klass.name })}
            onYes={async () => {
              await api.dropPupil(klass.id, kid.id);
              await onChanged();
            }}
            danger
          >
            {t('Leave this class')}
          </Sure>
        </section>
      </div>
      {edit && <PlanDialog api={api} child={kid} plan={mine_} onClose={() => setEdit(false)} onSaved={() => void plan.again()} />}
      {!hw.data && !hw.err && !notices.data && <Empty title={t('Loading')} />}
    </div>
  );
}
