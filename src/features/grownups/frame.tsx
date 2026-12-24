/* Pages for grown-ups: messages, finding help, guides and school.
   Parents see them inside the Care Circle. Visitors, teachers and therapists get a page of their own. */
import { type ReactElement, type ReactNode, useEffect } from 'react';
import { careFrame } from '../../app/care/overview.js';
import { careUser } from '../../app/care/portal.js';
import { CLOUD, cloudHelps } from '../../app/cloud/client.js';
import { esc } from '../../app/core/dom.js';
import { teardowns } from '../../app/core/routes.js';
import { child, go, kidMode, lsSetPlain, signedIn } from '../kit/app';
import { t } from '../kit/i18n';
import { mountIn, mountPage } from '../kit/mount';
import './grownups.css';
import './strings';

export type Place = 'chat' | 'places' | 'guides' | 'school';

const NAV: { id: Place | 'helping'; name: string }[] = [
  { id: 'helping', name: 'Children' },
  { id: 'chat', name: 'Messages' },
  { id: 'school', name: 'School' },
  { id: 'guides', name: 'Guides' },
  { id: 'places', name: 'Find help' },
];

/** Working on a page keeps the parent area open, so nobody is locked out in the middle of a sentence. */
function useAwake(): void {
  useEffect(() => {
    let last = 0;
    const stay = () => {
      if (Date.now() - last < 20000) return;
      last = Date.now();
      careUser();
    };
    addEventListener('pointerdown', stay);
    addEventListener('keydown', stay);
    return () => {
      removeEventListener('pointerdown', stay);
      removeEventListener('keydown', stay);
    };
  }, []);
}

function Awake({ children }: { children: ReactNode }) {
  useAwake();
  return <div className="gu">{children}</div>;
}

export function openGrown(at: Place, title: string, sub: string, el: ReactElement): void {
  if (signedIn() && child() && !kidMode()) {
    const body = careFrame(at, { title: esc(title) as string, sub: esc(sub) as string }) as HTMLElement;
    mountIn(body, <Awake>{el}</Awake>, teardowns as (() => void)[]);
    return;
  }
  const helps = CLOUD.user && (cloudHelps() as unknown[]).length > 0;
  mountPage(
    <div className="wrap gu-plain">
      <nav className={'gu-nav' + (CLOUD.helperOnly ? ' twice' : '')} aria-label={t('For grown-ups')}>
        {NAV.filter(n => (n.id === 'helping' ? helps : n.id !== 'chat' || CLOUD.user)).map(n => (
          <button key={n.id} aria-current={n.id === at ? 'page' : undefined} onClick={() => go(n.id)}>
            {t(n.name)}
          </button>
        ))}
      </nav>
      <header className="fx-head">
        <div>
          <h1>{title}</h1>
          <p>{sub}</p>
        </div>
      </header>
      <Awake>{el}</Awake>
    </div>,
  );
}

/** Remember which page the person wants, then let them log in or make an account. */
export function begin(page: 'school' | 'chat'): void {
  lsSetPlain('lll.as', page);
  go('auth-register');
}
