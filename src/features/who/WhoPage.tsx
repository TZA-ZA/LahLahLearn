/* Several children in one family: who is learning today? */
import { buddySVG } from '../../app/core/buddy.js';
import { ageLabel, kidBud, kidSwitch, kidsSync } from '../../app/family/children.js';
import * as price from '../../app/billing/prices.js';
import { child, go, goGrownUp } from '../kit/app';
import { t } from '../kit/i18n';
import { mountPage } from '../kit/mount';
import { Icon } from '../kit/ui';
import './who.css';

interface Kid {
  id: string;
  name: string;
  buddy?: string;
  pts?: number;
}

function Who({ list }: { list: Kid[] }) {
  const now = (child() as { kid?: string } | null)?.kid;
  return (
    <div className="wrap wh">
      <h1>{t('Who is learning today?')}</h1>
      <ul style={{ ['--n' as string]: list.length }}>
        {list.map(k => (
          <li key={k.id}>
            <button className={k.id === now ? 'on' : undefined} onClick={() => void kidSwitch(k.id)}>
              <span aria-hidden="true" dangerouslySetInnerHTML={{ __html: buddySVG(kidBud(k.buddy), 150, 'hello') }} />
              <b>{k.name}</b>
              <small>
                {t(ageLabel(k) as string)}
                <span>
                  <Icon name="star" size={16} /> {k.pts ?? 0}
                </span>
              </small>
            </button>
          </li>
        ))}
      </ul>
      <button className="btn ghost" onClick={() => goGrownUp('profile-kids')}>
        <Icon name="lock" size={17} /> {t('Add or change children')}
      </button>
    </div>
  );
}

export function open(): void {
  kidsSync();
  const list = ((price.KIDS as { list: Kid[] } | null)?.list ?? []).slice();
  if (!list.length || !child()) return go('dashboard');
  mountPage(<Who list={list} />);
}
