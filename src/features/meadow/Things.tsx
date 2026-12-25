/* Treasures from the lesson path: hats for the buddy, a small friend, and things to put down in the world. */
import { useState } from 'react';
import { RW, rwGet, rwHas, RWI } from '../../app/rewards/treasures.js';
import { chime, save } from '../kit/app';
import { t } from '../kit/i18n';
import { Dialog, Icon } from '../kit/ui';
import type { Moves } from './view';

interface Thing {
  id: string;
  n: string;
  t: 'hat' | 'pal' | 'decor';
}
const GROUPS = [
  { id: 'hat', head: 'To wear' },
  { id: 'pal', head: 'A small friend' },
  { id: 'decor', head: 'To put here' },
] as const;

export function Things({ moves, onClose }: { moves: Moves; onClose: () => void }) {
  const [, again] = useState(0),
    r = rwGet() as { hat: string; pal: string; put: Record<string, unknown> },
    all = (RW as Thing[]).filter(x => rwHas(x.id));
  const tap = (x: Thing) => {
    if (x.t === 'hat') {
      r.hat = r.hat === x.id ? '' : x.id;
      save();
      moves.wear();
    } else if (x.t === 'pal') {
      r.pal = r.pal === x.id ? '' : x.id;
      save();
      moves.pal();
    } else if (r.put[x.id]) moves.takeAway(x.id);
    else {
      moves.put(x.id);
      onClose();
    }
    chime(2);
    again(n => n + 1);
  };
  const on = (x: Thing): boolean => (x.t === 'hat' ? r.hat === x.id : x.t === 'pal' ? r.pal === x.id : !!r.put[x.id]);
  return (
    <Dialog label={t('My things')} onClose={onClose} className="mh-menu">
      <h2>{t('My things')}</h2>
      {GROUPS.map(g => {
        const list = all.filter(x => x.t === g.id);
        return (
          list.length > 0 && (
            <section key={g.id}>
              <h3>{t(g.head)}</h3>
              <div className="mh-tiles">
                {list.map(x => (
                  <button key={x.id} className="mh-tile" aria-pressed={on(x)} onClick={() => tap(x)}>
                    <span className="mh-svg" dangerouslySetInnerHTML={{ __html: (RWI as Record<string, string>)[x.id]! }} />
                    <b>{t(x.n)}</b>
                    {on(x) && (
                      <i>
                        <Icon name="check" size={16} />
                      </i>
                    )}
                  </button>
                ))}
              </div>
            </section>
          )
        );
      })}
      <p className="fx-small">{t('Finish lessons to open more treasure chests.')}</p>
    </Dialog>
  );
}
