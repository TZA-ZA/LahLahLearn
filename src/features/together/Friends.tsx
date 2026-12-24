import { useCallback, useEffect, useState } from 'react';
import type { Card } from '../../shared/visitors';
import { child, firstName, goGrownUp, kidMode, save, toast } from '../kit/app';
import { cloud, friendly, rpc } from '../kit/cloud';
import { t } from '../kit/i18n';
import { Dialog, Empty, Icon, Toggle } from '../kit/ui';
import { Portrait } from '../wardrobe/Portrait';
import { joinRoom, type Mode } from './room';

export interface Friend extends Card {
  family: boolean;
  room: { id: string; mode: Mode; topic: string } | null;
}
export const onlineOff = () => child()?.prefs.friends === false;

export function useFriends(): { list: Friend[] | null; err: string; again: () => void } {
  const [list, setList] = useState<Friend[] | null>(null);
  const [err, setErr] = useState('');
  const again = useCallback(async () => {
    const c = child();
    if (!c || !cloud() || onlineOff()) return;
    try {
      setList(await rpc<Friend[]>('friends_list', { p_child: c.kid }));
      setErr('');
    } catch (e) {
      setErr(friendly(e));
    }
  }, []);
  useEffect(() => {
    const first = setTimeout(() => void again(), 0);
    const every = setInterval(() => !document.hidden && void again(), 9000);
    return () => {
      clearTimeout(first);
      clearInterval(every);
    };
  }, [again]);
  return { list, err, again: () => void again() };
}

const PLAYS: Record<Mode, string> = { learn: 'Is learning now', world: 'Is in the 3D World', journey: 'Is on the 3D Journey' };

export function FriendList({ list, onJoined }: { list: Friend[]; onJoined: (m: Mode) => void }) {
  const [busy, setBusy] = useState('');
  return (
    <ul className="tg-friends">
      {list.map(f => (
        <li key={f.id} className={f.room ? 'on' : ''}>
          <Portrait kind={f.buddy} wear={f.wear} size={92} />
          <div>
            <b>{f.name}</b>
            <small>{f.room ? t(PLAYS[f.room.mode]) : f.family ? t('In your family') : t('Not playing now')}</small>
          </div>
          {f.room && (
            <button
              className="btn pri"
              disabled={busy === f.id}
              onClick={async () => {
                setBusy(f.id);
                try {
                  const r = await joinRoom(f.room!.id);
                  if (r) onJoined(r.info.mode);
                  else toast(t('That room has just closed.'));
                } catch (e) {
                  toast(friendly(e));
                }
                setBusy('');
              }}
            >
              {t('Join')}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** For parents: friends are added with a code that works once, so no child can be found or messaged by a stranger. */
export function FriendSettings({ list, onClose, onChange }: { list: Friend[]; onClose: () => void; onChange: () => void }) {
  const [code, setCode] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const [err, setErr] = useState('');
  const [ask, setAsk] = useState('');
  const [on, setOn] = useState(!onlineOff());
  const kid = child()!.kid;
  const run = async (f: () => Promise<void>) => {
    setErr('');
    try {
      await f();
    } catch (e) {
      setErr(friendly(e));
    }
  };
  return (
    <Dialog label={t('Friends of {name}', { name: firstName() })} onClose={onClose} wide>
      <h2>{t('Friends of {name}', { name: firstName() })}</h2>
      <p className="fx-small">
        {t(
          'Friends see a first name, a buddy and its clothes. They can send six pictures and nothing else: no words, no photos, no voice.',
        )}
      </p>
      <Toggle
        on={on}
        onChange={v => {
          child()!.prefs.friends = v;
          save(true);
          setOn(v);
          onChange();
        }}
        hint={t('Switch it off to stop all playing with friends online.')}
      >
        {t('Play with friends online')}
      </Toggle>
      {on && (
        <div className="tg-codes">
          <section>
            <h3>{t('Give a code')}</h3>
            <p className="fx-small">{t('Send it to a parent you know. It works once and for two days.')}</p>
            {code ? (
              <strong className="tg-code">{code.slice(0, 4) + ' ' + code.slice(4)}</strong>
            ) : (
              <button
                className="btn"
                onClick={() => void run(async () => setCode((await rpc<{ code: string }>('friend_code_new', { p_child: kid })).code))}
              >
                {t('Make a code')}
              </button>
            )}
          </section>
          <form
            onSubmit={e => {
              e.preventDefault();
              void run(async () => {
                const r = await rpc<{ ok: boolean; friend?: Card }>('friend_code_use', { p_child: kid, p_code: typed });
                if (!r.ok) return setErr(t('That code is not right, or it has run out.'));
                setTyped('');
                toast(t('{name} is a friend now', { name: r.friend!.name }));
                onChange();
              });
            }}
          >
            <h3>{t('Got a code?')}</h3>
            <p className="fx-small">{t('Type the code another parent gave you.')}</p>
            <div className="fx-row">
              <input
                className="fx-input ch-code"
                value={typed}
                maxLength={9}
                autoComplete="off"
                spellCheck={false}
                aria-label={t('Friend code')}
                placeholder="ABCD 2345"
                onChange={e => setTyped(e.target.value.toUpperCase())}
              />
              <button className="btn" disabled={typed.replace(/\s/g, '').length !== 8}>
                {t('Add')}
              </button>
            </div>
          </form>
        </div>
      )}
      {err && (
        <p className="fx-err" role="alert">
          {err}
        </p>
      )}
      {on && list.some(f => !f.family) && (
        <ul className="tg-rows">
          {list
            .filter(f => !f.family)
            .map(f => (
              <li key={f.id}>
                <Portrait kind={f.buddy} wear={f.wear} size={48} />
                <b>{f.name}</b>
                {ask === f.id ? (
                  <span className="fx-row">
                    <button
                      className="btn sm"
                      onClick={() =>
                        void run(async () => {
                          await rpc('friend_remove', { p_child: kid, p_friend: f.id });
                          setAsk('');
                          onChange();
                        })
                      }
                    >
                      {t('Yes, remove')}
                    </button>
                    <button className="btn sm ghost" onClick={() => setAsk('')}>
                      {t('Keep')}
                    </button>
                  </span>
                ) : (
                  <button className="btn sm ghost" onClick={() => setAsk(f.id)}>
                    {t('Remove')}
                  </button>
                )}
              </li>
            ))}
        </ul>
      )}
    </Dialog>
  );
}

export function AddFriend({ onOpen }: { onOpen: () => void }) {
  return (
    <button className="btn" onClick={() => (kidMode() ? goGrownUp('friends-add') : onOpen())}>
      <Icon name="lock" size={16} /> {t('Add a friend')}
    </button>
  );
}

export function NoFriends({ children }: { children?: React.ReactNode }) {
  return (
    <Empty title={t('No friends here yet')} action={children}>
      {t('A grown-up can add friends with a code. Until then you can play with a computer friend, or with someone next to you.')}
    </Empty>
  );
}
