/* Switches on "works without internet" when the app opens, and says so gently when the connection is lost. */
import { cloudAway } from '../../app/cloud/client.js';
import { cloudWaiting } from '../../app/cloud/storage.js';
import { child, icon, toast } from '../kit/app';
import { t } from '../kit/i18n';
import './pill.css';
import { canKeep, topUp } from './packs';
import './strings';

/** The browser offers to install the app; the offer is kept until somebody asks for it in Settings. */
export interface Offer extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}
export const install: { offer: Offer | null } = { offer: null };

const gone = (): boolean => !navigator.onLine || cloudAway();

let pill: HTMLElement | null = null,
  small = 0,
  wait = 0;

function show(words: string, more: string, done: boolean): void {
  if (!pill) {
    pill = document.createElement('button');
    pill.className = 'net-pill';
    pill.dataset.notr = '';
    pill.onclick = () => open(!pill?.classList.contains('open'));
    document.body.append(pill);
  }
  pill.classList.toggle('back', done);
  pill.innerHTML = `<i>${icon(done ? 'cloud' : 'nonet', 20)}</i><span role="status"><b></b><small></small></span>`;
  pill.querySelector('b')!.textContent = words;
  pill.querySelector('small')!.textContent = more;
  open(true);
}
/** The words step back after a few seconds and leave a small cloud. */
function open(on: boolean): void {
  if (!pill) return;
  pill.classList.toggle('open', on);
  pill.setAttribute('aria-label', pill.querySelector('b')?.textContent ?? '');
  clearTimeout(small);
  if (on) small = window.setTimeout(() => (pill?.classList.contains('back') ? hide() : open(false)), 6000);
}
function hide(): void {
  pill?.remove();
  pill = null;
}

function check(): void {
  clearTimeout(wait);
  if (gone()) {
    if (pill && !pill.classList.contains('back')) return;
    // a short gap is not worth a word
    wait = window.setTimeout(() => {
      if (!gone()) return;
      show(
        t('No internet'),
        child() ? t('You can keep learning. Everything is saved on this device.') : t('Some pages need a connection.'),
        false,
      );
    }, 1800);
  } else if (pill && !pill.classList.contains('back')) {
    show(t('Back online'), cloudWaiting() ? t('Saving what you learned.') : t('Everything is saved.'), true);
  }
}

function reloadOnce(): void {
  const last = Number(sessionStorage.getItem('ll.fresh') ?? 0);
  if (Date.now() - last < 60000) return;
  sessionStorage.setItem('ll.fresh', String(Date.now()));
  location.reload();
}

export function startOffline(): void {
  for (const e of ['online', 'offline', 'net:change']) addEventListener(e, check);
  if (!navigator.onLine) check();

  addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    install.offer = e as Offer;
    dispatchEvent(new Event('packs:change'));
  });

  // the site was updated while this page was open: a part of the old version is not there any more
  addEventListener('vite:preloadError', e => {
    if (!navigator.onLine) return;
    e.preventDefault();
    reloadOnce();
  });
  addEventListener('login:over', () => toast(t('Please log in again. Everything on this device is safe.')));

  if (!import.meta.env.PROD || !canKeep()) return;
  const begin = async () => {
    const reg = await navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' });
    // a new version was fetched last time: this page is already new, so its helper may be too
    reg.waiting?.postMessage('update');
    await navigator.serviceWorker.ready;
    // the first minute belongs to the child, not to downloads
    setTimeout(() => void topUp(), 25000);
  };
  const later = () => setTimeout(() => void begin().catch(e => console.warn('Offline lessons are off:', e)), 2500);
  if (document.readyState === 'complete') later();
  else addEventListener('load', later, { once: true });
}
