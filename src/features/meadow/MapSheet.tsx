/* "Where do you want to go?" Every place with its picture. A tap, and the buddy walks there by itself. */
import { useSyncExternalStore } from 'react';
import { sayIfOn } from '../kit/app';
import { t } from '../kit/i18n';
import { Dialog, Icon } from '../kit/ui';
import { type Moves, type Spot, view } from './view';

export const picOf = (id: string): string => `assets/world/${id}.webp`;

export function MapSheet({ moves, onClose }: { moves: Moves; onClose: () => void }) {
  const v = useSyncExternalStore(view.on, view.get),
    spots = moves.spots(),
    today = v.stops[v.next]?.place;
  const row = (group: Spot['group']) =>
    spots
      .filter(s => s.group === group)
      .map(s => (
        <button
          key={s.id}
          onClick={() => {
            sayIfOn(s.name);
            moves.goTo(s.id);
            onClose();
          }}
        >
          <img src={picOf(s.id)} alt="" width={480} height={360} draggable={false} />
          <b>{s.name}</b>
          {s.id === today && (
            <i aria-label={t('Today’s game is here')}>
              <Icon name="star" size={20} />
            </i>
          )}
        </button>
      ));
  return (
    <Dialog label={t('Where do you want to go?')} onClose={onClose} wide className="mh-map">
      <h2>{t('Where do you want to go?')}</h2>
      <h3>{t('Play')}</h3>
      <div className="mh-grid">{row('play')}</div>
      <h3>{t('Learn')}</h3>
      <div className="mh-grid">{row('learn')}</div>
      <h3>{t('Rest')}</h3>
      <div className="mh-grid">{row('rest')}</div>
    </Dialog>
  );
}
