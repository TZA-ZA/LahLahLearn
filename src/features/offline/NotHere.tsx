import type { Pack } from '../../sw/files';
import { t } from '../kit/i18n';
import { Icon } from '../kit/ui';
import { useHere } from './here';
import './strings';

/** A line for the child when there is no internet and this part was never packed. */
export function NotHere({ pack }: { pack: Pack }) {
  if (useHere(pack)) return null;
  return (
    <div className="fx-note" role="status">
      <b>
        <Icon name="nonet" size={18} /> {t('These clips are not on this device yet.')}
      </b>
      <span>{t('When there is internet, a grown-up can pack them in Settings, under Offline.')}</span>
    </div>
  );
}
