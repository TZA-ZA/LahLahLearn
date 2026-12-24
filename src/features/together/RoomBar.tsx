import { useEffect, useState } from 'react';
import { go } from '../kit/app';
import { t } from '../kit/i18n';
import { mountIn } from '../kit/mount';
import { Pic } from '../kit/Pic';
import { Icon } from '../kit/ui';
import { Portrait } from '../wardrobe/Portrait';
import { leaveRoom, REACTIONS, useRoom } from './room';
import './strings';
import './together.css';

const SAYS = ['Hello', 'Well done', 'I like it', 'Wow', 'Hooray', 'Hmm'];

export function Reactions({ onPick }: { onPick: (e: number) => void }) {
  return (
    <div className="tg-reacts" role="group" aria-label={t('Show your friends')}>
      {REACTIONS.map((e, i) => (
        <button key={e} aria-label={t(SAYS[i]!)} onClick={() => onPick(i)}>
          <Pic e={e} size={34} />
        </button>
      ))}
    </div>
  );
}

/** The last reaction of each child, for a moment. */
export function useBubbles(): Record<string, number> {
  const r = useRoom();
  const [b, setB] = useState<Record<string, number>>({});
  useEffect(() => {
    if (!r) return;
    const timers = new Set<number>();
    const off = r.on(e => {
      if (e.k !== 'msg' || e.m.t !== 'react') return;
      const { from } = e,
        n = e.m.e;
      setB(x => ({ ...x, [from]: n }));
      timers.add(
        window.setTimeout(() => setB(x => (x[from] === n ? Object.fromEntries(Object.entries(x).filter(([k]) => k !== from)) : x)), 2400),
      );
    });
    return () => {
      off();
      timers.forEach(clearTimeout);
    };
  }, [r]);
  return b;
}

/** A small bar on every page while the child is in a room: who is here, reactions, and the way out. */
function RoomBar() {
  const r = useRoom();
  const [open, setOpen] = useState(false);
  const [route, setRoute] = useState(() => location.hash);
  const bubbles = useBubbles();
  useEffect(() => {
    const f = () => setRoute(location.hash);
    addEventListener('hashchange', f);
    return () => removeEventListener('hashchange', f);
  }, []);
  if (!r || route.startsWith('#friends')) return null;
  const friends = r.others();
  const back = r.info.mode === 'learn';
  return (
    <aside className={'tg-bar' + (route === '#journey' ? ' side' : '')} aria-label={t('Playing together')}>
      <span className="tg-faces">
        {friends.map(c => (
          <span key={c.id} className="tg-face" title={c.name}>
            <Portrait kind={c.buddy} wear={c.wear} size={40} label={c.name} />
            {bubbles[c.id] !== undefined && <Pic e={REACTIONS[bubbles[c.id]!]!} size={26} className="tg-pop" />}
          </span>
        ))}
        {!friends.length && <small>{r.status === 'off' ? t('No connection') : t('Waiting for a friend')}</small>}
      </span>
      {back && (
        <button className="tg-ib" aria-label={t('Back to the questions')} onClick={() => go('friends-room')}>
          <Icon name="arrow" size={20} />
        </button>
      )}
      <button className="tg-ib" aria-expanded={open} aria-label={t('Show your friends')} onClick={() => setOpen(!open)}>
        <Pic e="🙂" size={26} />
      </button>
      <button
        className="tg-ib"
        aria-label={t('Leave the room')}
        onClick={() => {
          leaveRoom();
          if (/^#(explore|journey)/.test(location.hash)) go('friends');
        }}
      >
        <Icon name="x" size={18} />
      </button>
      {open && (
        <Reactions
          onPick={e => {
            r.react(e);
            setOpen(false);
          }}
        />
      )}
    </aside>
  );
}

let shown: (() => void) | null = null;
export function showBar(): void {
  shown?.();
  shown = mountIn(document.body, <RoomBar />);
}
