import { $, $$, toast } from '../core/dom.js';
import { tr } from '../i18n/translate.js';

/* ---------- Cookie consent: Accept all / Essential only ---------- */
const CONSENT_KEY = 'lll.consent';

const consentGet = () => {
  try {
    return localStorage.getItem(CONSENT_KEY);
  } catch (e) {
    return null;
  }
};

function cookieBanner(force) {
  if (!force && consentGet()) return;
  const old = $('#ckb');
  if (old) old.remove();
  const oldBg = $('#ckbg');
  if (oldBg) oldBg.remove();
  const bg = document.createElement('div');
  bg.id = 'ckbg';
  bg.className = 'ckbg';
  bg.setAttribute('aria-hidden', 'true');
  const close = () => {
    b.classList.remove('on');
    bg.classList.remove('on');
    setTimeout(() => {
      b.remove();
      bg.remove();
    }, 350);
  };
  const c = consentGet();
  let stats = c === 'all',
    open = !!force;
  const b = document.createElement('div');
  b.id = 'ckb';
  b.className = 'ckb';
  b.setAttribute('role', 'dialog');
  b.setAttribute('aria-modal', 'true');
  b.setAttribute('aria-label', tr('Cookie choices'));
  const cookie =
    '<svg width="34" height="34" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 4a20 20 0 1 0 20 20 6 6 0 0 1-7-6 6 6 0 0 1-6-7 6 6 0 0 1-7-7z" fill="#e8a55a"/><path d="M24 4a20 20 0 1 0 20 20 6 6 0 0 1-7-6 6 6 0 0 1-6-7 6 6 0 0 1-7-7z" fill="none" stroke="#c4813a" stroke-width="2"/><circle cx="16" cy="20" r="3" fill="#7a4520"/><circle cx="27" cy="31" r="3.4" fill="#7a4520"/><circle cx="15" cy="32" r="2.2" fill="#7a4520"/><circle cx="34" cy="38" r="1.8" fill="#7a4520"/><circle cx="22" cy="12" r="1.6" fill="#7a4520"/></svg>';
  const draw = () => {
    b.innerHTML = `<div class="ckb-h"><span class="ckb-ic">${cookie}</span><div><b>${tr('Your privacy, your choice')}</b><small>${c ? tr('Current choice') + ': ' + (c === 'all' ? tr('All cookies') : tr('Essential only')) : tr('No adverts. No tracking.')}</small></div></div>
   <p class="ckb-p">${tr('We use essential storage to keep you signed in and save progress. With your OK, we also count which lessons are used, without names, to make them better.')} <a href="#privacy" class="ckb-l">${tr('Read our privacy policy')}</a></p>
   ${
     open
       ? `<div class="ckb-opts">
     <div class="ckb-o"><div><b>${tr('Essential')}</b><span>${tr('Sign-in, progress and settings. Always on.')}</span></div><button class="ckb-sw" role="switch" aria-checked="true" disabled aria-label="${tr('Essential')}"></button></div>
     <div class="ckb-o"><div><b>${tr('Lesson statistics')}</b><span>${tr('Anonymous counts that help us improve lessons.')}</span></div><button class="ckb-sw" id="ckStat" role="switch" aria-checked="${stats}" aria-label="${tr('Lesson statistics')}"></button></div></div>`
       : ''
   }
   <div class="ckb-b">${open ? `<button class="btn ghost" data-ck="essential">${tr('Reject all')}</button><button class="btn pri" data-ck="save">${tr('Save choices')}</button>` : `<button class="btn ghost" data-ck="essential">${tr('Reject')}</button><button class="btn pri" data-ck="all">${tr('Accept all')}</button>`}</div>
   ${open ? '' : `<button class="ckb-more" id="ckMore">${tr('Customise')}</button>`}`;
    const st = $('#ckStat', b);
    if (st)
      st.onclick = () => {
        stats = !stats;
        st.setAttribute('aria-checked', stats);
      };
    const mo = $('#ckMore', b);
    if (mo)
      mo.onclick = () => {
        open = true;
        draw();
        const s2 = $('#ckStat', b);
        s2 && s2.focus();
      };
    $$('[data-ck]', b).forEach(
      x =>
        (x.onclick = () => {
          const v = x.dataset.ck === 'save' ? (stats ? 'all' : 'essential') : x.dataset.ck;
          try {
            localStorage.setItem(CONSENT_KEY, v);
            localStorage.setItem(CONSENT_KEY + '.at', new Date().toISOString());
          } catch (e) {}
          close();
          toast(v === 'all' ? tr('Thank you. Your choice is saved.') : tr('Saved. Only essential storage will be used.'));
        }),
    );
    $('.ckb-l', b).onclick = () => close(); /* read the policy first; the choice comes back when leaving it */
  };
  draw();
  document.body.appendChild(bg);
  document.body.appendChild(b);
  requestAnimationFrame(() => {
    b.classList.add('on');
    bg.classList.add('on');
  });
  setTimeout(() => {
    const f = $('[data-ck]', b);
    f && f.focus({ preventScroll: true });
  }, 120);
}

export function init() {
  window.LLL_CONSENT = () => consentGet() === 'all';
  document.addEventListener('click', e => {
    const t = e.target.closest && e.target.closest('[data-cookies]');
    if (t) {
      e.preventDefault();
      cookieBanner(true);
    }
  });
  setTimeout(() => {
    if (!/^#(privacy|terms)/.test(location.hash)) cookieBanner();
  }, 1200);
  addEventListener('hashchange', () => {
    if (!consentGet() && !$('#ckb') && !/^#(privacy|terms)/.test(location.hash)) setTimeout(() => cookieBanner(), 400);
  });
}
