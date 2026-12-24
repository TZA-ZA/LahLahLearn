/* The 3D Journey runs in its own frame. This passes friends in, and this child's place out. */
import { cleanPlace } from '../../shared/visitors';
import { REACTIONS, room, type Room, watchRoom } from './room';

export function relay(frame: HTMLIFrameElement): () => void {
  const tell = (m: Record<string, unknown>) => frame.contentWindow?.postMessage({ source: 'lahlah-app', ...m }, location.origin);
  let r: Room | null = null,
    off: (() => void) | null = null;
  const sync = () => {
    const now = room();
    if (now !== r) {
      off?.();
      r = now;
      off =
        r?.on(e => {
          if (e.k !== 'msg') return;
          if (e.m.t === 'pos') tell({ type: 'friend-place', id: e.from, place: { ...e.m } });
          if (e.m.t === 'react') tell({ type: 'friend-react', id: e.from, emoji: REACTIONS[e.m.e] });
        }) ?? null;
    }
    tell({ type: 'friends', list: r?.others() ?? [] });
  };
  const hear = (e: MessageEvent) => {
    if (e.source !== frame.contentWindow || e.origin !== location.origin) return;
    const d = e.data as { source?: string; type?: string; place?: Record<string, unknown> } | null;
    if (d?.source !== 'lahlah-journey') return;
    if (d.type === 'friends-ready') sync();
    if (d.type === 'my-place' && d.place && r) r.send({ t: 'pos', ...cleanPlace(d.place) });
  };
  addEventListener('message', hear);
  const stop = watchRoom(sync);
  sync();
  return () => {
    removeEventListener('message', hear);
    stop();
    off?.();
  };
}
