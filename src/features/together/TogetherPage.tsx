import { useState } from 'react';
import { child, go, signedIn, toast } from '../kit/app';
import { cloud, friendly } from '../kit/cloud';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Back, Empty, Icon, Tabs } from '../kit/ui';
import type { Level, Topic } from '../questions';
import { AddFriend, FriendList, FriendSettings, NoFriends, onlineOff, useFriends } from './Friends';
import { LearnTogether } from './LearnTogether';
import { type Mode, openRoom, practiceRoom, useRoom } from './room';
import { SideBySide } from './SideBySide';
import './strings';
import './together.css';

type With = 'friends' | 'here' | 'computer';
const TOPIC_NAMES: { id: Topic; name: string }[] = [
  { id: 'mix', name: 'A bit of everything' },
  { id: 'numbers', name: 'Numbers' },
  { id: 'words', name: 'Words and things' },
  { id: 'patterns', name: 'Patterns' },
  { id: 'nature', name: 'Nature' },
  { id: 'feelings', name: 'Feelings and kindness' },
  { id: 'world', name: 'The world around us' },
];
const level = (): Level => (({ '3-4': 1, '5-6': 2, '7-8': 3 })[child()?.age ?? ''] as Level | undefined) ?? 2;
const ROUTE: Record<Mode, string> = { learn: 'friends-room', world: 'explore-island', journey: 'journey' };

function Together({ add }: { add: boolean }) {
  const room = useRoom();
  const f = useFriends();
  // without an account there are no friends online, so the page opens with what works
  const [who, setWho] = useState<With>(cloud() || add ? 'friends' : 'here');
  const [topic, setTopic] = useState<Topic>('mix');
  const [side, setSide] = useState(false);
  const [settings, setSettings] = useState(add);
  const [busy, setBusy] = useState(false);

  if (room?.info.mode === 'learn')
    return (
      <div className="wrap tg fx-stack">
        <LearnTogether key={room.info.id + room.info.seed} room={room} />
      </div>
    );
  if (side)
    return (
      <div className="wrap tg fx-stack">
        <SideBySide topic={topic} level={level()} onDone={() => setSide(false)} />
      </div>
    );

  const start = async (mode: Mode) => {
    if (who === 'here') return setSide(true);
    setBusy(true);
    try {
      if (who === 'computer') await practiceRoom(mode, topic, level());
      else await openRoom(mode, topic, level());
      if (mode !== 'learn') go(ROUTE[mode]);
    } catch (e) {
      toast(friendly(e));
    }
    setBusy(false);
  };
  const live = !!cloud() && !onlineOff();
  const ready = who !== 'friends' || (live && !!f.list?.length);

  return (
    <div className="wrap tg fx-stack">
      <Back to="dashboard">{t('Home')}</Back>
      <header className="tg-top">
        <h1>{t('Play together')}</h1>
        <Tabs
          label={t('Who do you play with?')}
          value={who}
          options={[
            { id: 'friends', label: t('Friends online') },
            { id: 'here', label: t('Next to me') },
            { id: 'computer', label: t('Computer friend') },
          ]}
          onChange={setWho}
        />
      </header>

      {who === 'friends' &&
        (!cloud() ? (
          <Empty title={t('Friends online needs an account')}>
            {signedIn()
              ? t('This device is working without the internet account. Try a computer friend, or someone next to you.')
              : t('Ask a grown-up to log in. Until then, try a computer friend.')}
          </Empty>
        ) : onlineOff() ? (
          <Empty title={t('Playing online is switched off')} action={<AddFriend onOpen={() => setSettings(true)} />}>
            {t('A grown-up can switch it on again.')}
          </Empty>
        ) : f.err && !f.list ? (
          <Empty
            title={f.err}
            action={
              <button className="btn" onClick={f.again}>
                {t('Try again')}
              </button>
            }
          />
        ) : !f.list ? (
          <p className="fx-small" role="status">
            {t('Looking for your friends')}
          </p>
        ) : f.list.length ? (
          <>
            <FriendList list={f.list} onJoined={m => m !== 'learn' && go(ROUTE[m])} />
            <AddFriend onOpen={() => setSettings(true)} />
          </>
        ) : (
          <NoFriends>
            <AddFriend onOpen={() => setSettings(true)} />
          </NoFriends>
        ))}

      {ready && (
        <section className="tg-start">
          <h2>{who === 'friends' ? t('Open a room. Your friends will see it and can join.') : t('What shall we do?')}</h2>
          <div className="tg-learnrow">
            <button className="tg-go learn" disabled={busy} onClick={() => void start('learn')}>
              <img src="assets/img/fox-teach.webp" alt="" width={150} height={150} />
              <span>
                <b>{t('Learn together')}</b>
                <small>{t('Answer the same questions and fill one star jar.')}</small>
              </span>
              <Icon name="arrow" size={22} />
            </button>
            <label className="fx-field tg-topic">
              {t('Topic')}
              <select value={topic} onChange={e => setTopic(e.target.value as Topic)}>
                {TOPIC_NAMES.map(x => (
                  <option key={x.id} value={x.id}>
                    {t(x.name)}
                  </option>
                ))}
              </select>
            </label>
          </div>
          {who !== 'here' && (
            <div className="tg-worlds">
              <button className="tg-go world" disabled={busy} onClick={() => void start('world')}>
                <img src="assets/img/world3d.webp" alt="" />
                <span>
                  <b>{t('3D World')}</b>
                  <small>{t('Walk around the island side by side.')}</small>
                </span>
              </button>
              <button className="tg-go journey" disabled={busy} onClick={() => void start('journey')}>
                <img src="assets/img/journey.webp" alt="" />
                <span>
                  <b>{t('3D Journey')}</b>
                  <small>{t('Travel from island to island with a friend.')}</small>
                </span>
              </button>
            </div>
          )}
        </section>
      )}
      {settings && cloud() && <FriendSettings list={f.list ?? []} onClose={() => setSettings(false)} onChange={f.again} />}
    </div>
  );
}

export function open(arg: string): void {
  mountPage(<Together add={arg === 'add'} />);
}
