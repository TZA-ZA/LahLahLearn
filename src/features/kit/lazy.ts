import { teardowns } from '../../app/core/routes.js';
import { icon } from './app';
import { t } from './i18n';

type Open = (arg: string) => void;

/** A page whose code is fetched the first time it is opened. */
export function lazyPage(load: () => Promise<{ open: Open }>): Open {
  let ready: { open: Open } | null = null;
  return arg => {
    if (ready) return ready.open(arg);
    const page = document.getElementById('page');
    if (!page) return;
    let here = true;
    (teardowns as (() => void)[]).push(() => (here = false));
    const wait = () => {
      page.innerHTML = `<div class="wrap fx-wait" role="status" data-notr><i></i><i></i><i></i><span class="fx-sr">${t('Loading')}</span></div>`;
      load()
        .then(m => {
          ready = m;
          if (here) m.open(arg);
        })
        .catch(e => {
          console.warn(e);
          if (!here) return;
          page.innerHTML = `<div class="wrap" data-notr><div class="fx-note" role="alert"><b>${t('This page could not load.')}</b><span>${t('Check your internet connection, then try again.')}</span><button class="btn pri sm" id="fxAgain">${icon('arrow', 16)} ${t('Try again')}</button></div></div>`;
          document.getElementById('fxAgain')?.addEventListener('click', wait);
        });
    };
    wait();
  };
}
