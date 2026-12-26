/* The window "Where does it hurt?" for pages that are not made with React: the talking board. */
import { teardowns } from '../../app/core/routes.js';
import { t } from '../kit/i18n';
import { mountIn } from '../kit/mount';
import { Dialog } from '../kit/ui';
import { WhereHurts } from './WhereHurts';

export function askWhere(): void {
  const close = mountIn(
    document.body,
    <Dialog label={t('Where does it hurt?')} onClose={() => close()}>
      <WhereHurts />
    </Dialog>,
    teardowns as (() => void)[],
  );
}
