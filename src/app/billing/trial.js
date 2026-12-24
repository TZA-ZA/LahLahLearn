import { demoNotice } from './launch.js';
import { nfyAdd } from '../care/alerts.js';
import { CLOUD, cloudLive } from '../cloud/client.js';
import { cloudSignOut } from '../cloud/sign-in.js';
import { $, lsDel, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { flush, save } from '../core/progress.js';
import { go, kidMode } from '../core/router.js';
import { R, cur } from '../core/routes.js';
import { G, P, session, setSession } from '../core/state.js';
import { applyA11y, reveal } from '../core/theme.js';
import { tr } from '../i18n/translate.js';
import { studyStop } from '../together/leaderboard.js';

export const calmT = 0;

export let calmOpen = false;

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

/* 7-day free trial for the Family plan */
const trialLeft = () => {
  const t = P && P.plan === 'family' && P.trial;
  return t && !t.keep ? Math.max(0, Math.ceil((t.end - Date.now()) / 864e5)) : -1;
};

function trialCheck() {
  if (!P || !session) return;
  const t = P.trial;
  if (P.plan === 'family' && t && !t.keep && Date.now() > t.end) {
    P.plan = 'free';
    P.trial = null;
    P.trialEnded = 1;
    save(true);
    setTimeout(() => toast(tr('Your free week has ended. You are on the Free plan. Progress is kept.')), 800);
  }
}

export function trialSync() {
  const o = $('#trialb');
  if (o) o.remove();
  trialCheck();
  const d = trialLeft();
  if (d < 0 || !session || !['dashboard', 'care', 'pricing', 'profile'].includes(cur)) return;
  const el = document.createElement('div');
  el.id = 'trialb';
  el.className = 'trialb';
  el.setAttribute('role', 'status');
  el.innerHTML = `<span class="chip sun">Free trial</span><b data-notr>${d} ${tr(d === 1 ? 'day left' : 'days left')}</b><span class="muted">Family is free for 7 days.</span><button class="btn sm pri" id="trk">Keep Family</button>${cur === 'pricing' ? '' : '<button class="btn sm ghost" data-go="pricing">See plans</button>'}`;
  const pg = $('#page');
  pg.insertBefore(el, pg.firstChild);
  $('#trk').onclick = () => {
    if (cloudLive() && !CLOUD.readonly) {
      demoNotice('family');
      return;
    }
    P.trial.keep = true;
    save(true);
    toast(tr('Family kept (demo, no payment taken).'));
    trialSync();
    if (cur === 'pricing') {
      R.pricing();
      reveal($('#page'));
      trialSync();
    }
  };
}

export function setCalmOpen(value) {
  return (calmOpen = value);
}
