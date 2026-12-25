/* Shows the PIN page inside the app. src/app/care/portal.js keeps the accounts and decides what opens afterwards. */
import type { ReactElement } from 'react';
import { mountIn } from '../kit/mount';
import { teardowns } from '../../app/core/routes.js';
import { type Enter, EnterPin, SetPin, type SetUp } from './Gate';

let close: () => void = () => undefined;
function show(el: ReactElement): void {
  close(); // the portal can ask twice, for example after the saved PIN was loaded
  const page = document.getElementById('page');
  if (!page) return;
  page.innerHTML = '';
  close = mountIn(page, el, teardowns as (() => void)[]);
}
export const enter = (o: Enter): void => show(<EnterPin {...o} />);
export const setUp = (o: SetUp): void => show(<SetPin {...o} />);
export { lock, recovery, salt } from './pin';
