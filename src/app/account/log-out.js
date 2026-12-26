import { nfyAdd } from '../care/alerts.js';
import { CLOUD } from '../cloud/client.js';
import { cloudSignOut } from '../cloud/sign-in.js';
import { $, lsDel } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { withPage } from '../core/overlay.js';
import { flush } from '../core/progress.js';
import { go, kidMode } from '../core/router.js';
import { G, P, setSession } from '../core/state.js';
import { applyA11y } from '../core/theme.js';
import { studyStop } from '../pip/focus.js';

/* asks once more before a family is logged out on this device */
export function confirmLogout() {
  const ov = $('#overlay'),
    shut = () => {
      ov.innerHTML = '';
      document.removeEventListener('keydown', esc, true);
      if (prev && prev.focus)
        try {
          prev.focus();
        } catch (e) {}
    },
    prev = document.activeElement;
  const esc = e => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      shut();
    }
  };
  ov.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="lgT" aria-describedby="lgD"><div class="card stack" style="gap:16px;text-align:center;max-width:420px;align-items:center"><span class="lgico" aria-hidden="true">${ic('out', 28)}</span><h3 id="lgT">Log out?</h3><p id="lgD" class="muted">Your progress is saved. You will go back to the log in page.</p><div class="row" style="justify-content:center;gap:12px"><button class="btn" id="lgNo">Stay here</button><button class="btn lgred" id="lgYes">Yes, log out</button></div></div></div>`;
  document.addEventListener('keydown', esc, true);
  withPage(shut);
  $('#lgNo').onclick = shut;
  $('#lgYes').onclick = async () => {
    shut();
    try {
      if (G && P && kidMode()) nfyAdd('out', P.name + ' logged out.');
    } catch (e) {}
    if (CLOUD.on && CLOUD.user) {
      await cloudSignOut();
      applyA11y();
      go('auth-login');
      return;
    }
    await flush();
    studyStop();
    setSession(false);
    lsDel('ll1.session');
    applyA11y();
    go('auth-login');
  };
  $('#lgNo').focus();
}
