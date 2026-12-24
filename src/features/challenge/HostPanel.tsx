import { useEffect, useState } from 'react';
import { signedIn, toast } from '../kit/app';
import { cloud, friendly } from '../kit/cloud';
import { locale, t } from '../kit/i18n';
import { Dialog, Empty, Icon } from '../kit/ui';
import { type Topic, TOPICS } from '../questions';
import { type Board, board, host, mine, stop } from './api';
import { TOPIC } from './ChallengePage';
import type { Competition } from './week';

const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const inDays = (n: number) => iso(new Date(Date.now() + n * 864e5));
const nice = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short' });
export const linkTo = (code: string) => location.href.split('#')[0] + '#challenge-' + code;

export function HostPanel({ onClose, onBoard }: { onClose: () => void; onBoard: (b: Board) => void }) {
  const [list, setList] = useState<Competition[] | null>(null);
  const [f, setF] = useState({ title: '', topic: 'mix' as Topic, starts: inDays(0), ends: inDays(6), name: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const live = !!cloud();
  useEffect(() => {
    if (live)
      mine()
        .then(setList)
        .catch(e => setErr(friendly(e)));
  }, [live]);

  const make = async () => {
    setErr('');
    if (!f.title.trim()) return setErr(t('Give your competition a name.'));
    if (f.ends < f.starts) return setErr(t('The last day must be after the first day.'));
    setBusy(true);
    try {
      const c = await host({ ...f, title: f.title.trim(), name: f.name.trim() });
      setList([{ ...c, entries: 0 }, ...(list ?? [])]);
      setF({ ...f, title: '' });
    } catch (e) {
      setErr(friendly(e));
    }
    setBusy(false);
  };
  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(linkTo(code));
      toast(t('Link copied'));
    } catch {
      toast(linkTo(code));
    }
  };

  return (
    <Dialog label={t('Hold your own competition')} onClose={onClose} wide>
      <h2>{t('Hold your own competition')}</h2>
      {!live ? (
        <Empty title={t('You need an account for this')}>
          {signedIn()
            ? t('This device is working without the internet account. Log in with your email to set one up.')
            : t('Log in or make a free account, then come back here.')}
        </Empty>
      ) : (
        <div className="ch-host">
          <form
            className="fx-stack"
            onSubmit={e => {
              e.preventDefault();
              void make();
            }}
          >
            <label className="fx-field">
              {t('Name')}
              <input
                value={f.title}
                maxLength={60}
                placeholder={t('Reading week')}
                onChange={e => setF({ ...f, title: e.target.value })}
                data-autofocus
              />
            </label>
            <label className="fx-field">
              {t('Topic')}
              <select value={f.topic} onChange={e => setF({ ...f, topic: e.target.value as Topic })}>
                {TOPICS.map(x => (
                  <option key={x} value={x}>
                    {t(TOPIC[x].name)}
                  </option>
                ))}
              </select>
            </label>
            <div className="ch-dates">
              <label className="fx-field">
                {t('First day')}
                <input
                  type="date"
                  value={f.starts}
                  min={inDays(0)}
                  max={inDays(120)}
                  onChange={e => setF({ ...f, starts: e.target.value })}
                />
              </label>
              <label className="fx-field">
                {t('Last day')}
                <input type="date" value={f.ends} min={f.starts} max={inDays(180)} onChange={e => setF({ ...f, ends: e.target.value })} />
              </label>
            </div>
            <label className="fx-field">
              {t('Held by')}
              <input
                value={f.name}
                maxLength={60}
                placeholder={t('Class 1 Bright Stars')}
                onChange={e => setF({ ...f, name: e.target.value })}
              />
              <small>{t('Families see this name.')}</small>
            </label>
            {err && (
              <p className="fx-err" role="alert">
                {err}
              </p>
            )}
            <button className="btn pri" disabled={busy}>
              {t('Make the code')}
            </button>
          </form>
          <div className="fx-stack">
            <h3>{t('Your competitions')}</h3>
            {list && !list.length && <Empty title={t('None yet')}>{t('Make one, then share its code or link with families.')}</Empty>}
            {list?.map(c => (
              <article key={c.id} className="ch-own">
                <div>
                  <b>{c.title}</b>
                  <small>
                    {t(TOPIC[c.topic].name)}, {nice(c.starts_on)} – {nice(c.ends_on)}
                  </small>
                  <small>{c.entries === 1 ? t('1 child') : t('{n} children', { n: c.entries ?? 0 })}</small>
                </div>
                <strong aria-label={t('Competition code')}>{c.code}</strong>
                <div className="fx-row">
                  <button className="btn sm" onClick={() => void copy(c.code!)}>
                    {t('Copy link')}
                  </button>
                  <button
                    className="btn sm"
                    onClick={async () => {
                      const b = await board(c);
                      if (b) onBoard(b);
                      onClose();
                    }}
                  >
                    {t('See results')}
                  </button>
                  <button
                    className="btn sm ghost"
                    onClick={async () => {
                      try {
                        await stop(c.id);
                        setList(list.filter(x => x.id !== c.id));
                      } catch (e) {
                        setErr(friendly(e));
                      }
                    }}
                  >
                    <Icon name="x" size={14} /> {t('End it')}
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </Dialog>
  );
}
