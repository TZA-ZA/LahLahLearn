import { useState } from 'react';
import { toast } from '../kit/app';
import { friendly } from '../kit/cloud';
import { t } from '../kit/i18n';
import { useLoad } from '../kit/load';
import { Empty } from '../kit/ui';
import { niceDay, Sure } from './bits';
import type { Api, Klass } from './types';

/** Writing to families, and seeing how many have read it. Without a class the notice goes to the whole school. */
export function Notices({
  api,
  school,
  klass,
  by,
  families,
}: {
  api: Api;
  school: string;
  klass: Klass | null;
  by: string;
  families: number | null;
}) {
  const { data, err, again } = useLoad(() => api.notices(school, klass?.id ?? null), 'notices' + school + (klass?.id ?? ''));
  const [f, setF] = useState({ title: '', body: '' });
  const [wrong, setWrong] = useState('');
  const [busy, setBusy] = useState(false);
  const list = data?.filter(n => klass || !n.class_id);
  return (
    <div className="gu-two">
      <section className="gu-box" aria-label={t('Sent')}>
        {err && <p className="fx-err">{err}</p>}
        {list && !list.length && <Empty title={t('No notices yet')}>{t('The first one could be hello, and how to reach you.')}</Empty>}
        <ul className="sc-notices">
          {list?.map(n => (
            <li key={n.id}>
              <div className="gu-top">
                <h3>{n.title}</h3>
                <small>{niceDay(n.created_at)}</small>
              </div>
              <p>{n.body}</p>
              <div className="gu-top">
                <small>
                  {n.by_name}
                  {klass && !n.class_id && ' · ' + t('To the whole school')}
                  {(n.mine || !klass) &&
                    ' · ' +
                      (families
                        ? t('Read by {n} of {all} families', { n: Math.min(n.reads, families), all: families })
                        : t('Read by {n}', { n: n.reads }))}
                </small>
                {n.mine && (
                  <Sure
                    ask={t('Families will not see it any more.')}
                    onYes={async () => {
                      await api.dropNotice(n.id);
                      await again();
                    }}
                    danger
                  >
                    {t('Remove')}
                  </Sure>
                )}
              </div>
            </li>
          ))}
        </ul>
      </section>
      <form
        className="gu-box"
        onSubmit={async e => {
          e.preventDefault();
          setWrong('');
          setBusy(true);
          try {
            await api.post(school, klass?.id ?? null, { title: f.title.trim(), body: f.body.trim(), by_name: by });
            setF({ title: '', body: '' });
            toast(t('Sent'));
            await again();
          } catch (x) {
            setWrong(friendly(x));
          }
          setBusy(false);
        }}
      >
        <h2>{klass ? t('Write to the families of {name}', { name: klass.name }) : t('Write to every family')}</h2>
        <label className="fx-field">
          {t('Title')}
          <input value={f.title} maxLength={100} onChange={e => setF({ ...f, title: e.target.value })} />
        </label>
        <label className="fx-field">
          {t('Message')}
          <textarea rows={6} maxLength={2000} value={f.body} onChange={e => setF({ ...f, body: e.target.value })} />
          <small>
            {t('Say early what will be different: a trip, a loud day, a new face. It gives families time to prepare their child.')}
          </small>
        </label>
        {wrong && (
          <p className="fx-err" role="alert">
            {wrong}
          </p>
        )}
        <button className="btn pri" disabled={busy || !f.title.trim() || !f.body.trim()}>
          {t('Send')}
        </button>
      </form>
    </div>
  );
}
