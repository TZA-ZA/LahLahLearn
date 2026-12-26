import { calmOpen } from './calm/state.js';
import { openCalm } from '../features/calm/bridge';
import { openVoice } from '../features/kit/recorded';
import { CLOUD, cloudApplyPlan, cloudStarted } from './cloud/client.js';
import { cloudAfterLogin } from './cloud/sign-in.js';
import { pip } from './core/buddy.js';
import { $, $$, lsSet, todayStr } from './core/dom.js';
import { greetPending, greetShow, setGreetPending } from './core/greeting.js';
import { ic } from './core/icons.js';
import { initStore, loadAll, minsToday } from './core/progress.js';
import { GROWN, chrome, go, kidMode, kidPrev, route } from './core/router.js';
import { R, cur } from './core/routes.js';
import { G, P, session, setSession } from './core/state.js';
import { applyA11y, themeSync } from './core/theme.js';
import { tr, trStart, wordsReady } from './i18n/translate.js';
import { mpScramble } from './motion/primitives.js';
import { stopSay } from './voice/playback.js';
import { lbPrizeCheck } from './world/journey-bridge.js';

export function init() {
  (async () => {
    const words = wordsReady();
    await initStore();
    await loadAll();
    await words;
    cloudStarted();
    if (CLOUD.on) {
      if (!CLOUD.user) setSession(false);
      else if (CLOUD.helperOnly) {
        setSession(true);
        lsSet('ll1.session', '1');
      } else if (CLOUD.fam) {
        cloudApplyPlan();
        if (P) {
          setSession(true);
          lsSet('ll1.session', '1');
        }
      }
    }
    /* the list of Pip's recorded lines, once the first page is there */
    setTimeout(openVoice, 1200);
    applyA11y();
    themeSync();
    trStart();
    if (!location.hash || location.hash === '#') {
      try {
        history.replaceState(null, '', '#' + (session ? 'dashboard' : 'welcome'));
      } catch (e) {}
    }
    route();
    if (CLOUD.on && CLOUD.user && !CLOUD.helperOnly && (!CLOUD.fam || !P) && !/^#(join|auth|billing)/.test(location.hash))
      cloudAfterLogin({}).catch(e => console.warn(e));
    const _d = R.dashboard;
    R.dashboard = a => {
      _d(a);
      if (greetPending && session && P) {
        setGreetPending(false);
        try {
          lbPrizeCheck();
        } catch (e) {}
        if (P.prefs && P.prefs.greet) greetShow();
      }
    };
    const limitCheck = () => {
      const ov = $('#limitov');
      if (
        !session ||
        !G ||
        !P ||
        !P.limit ||
        !kidMode() ||
        ['welcome', 'auth', 'onboard', 'pick', 'who', 'care'].includes(cur) ||
        calmOpen
      ) {
        if (ov) ov.remove();
        return;
      }
      const lim = P.limit + (P.bonus && P.bonus.d === todayStr() ? P.bonus.m : 0);
      if (minsToday() < lim) {
        if (ov) ov.remove();
        return;
      }
      if (ov) return;
      const d = document.createElement('div');
      d.id = 'limitov';
      d.className = 'modal';
      d.setAttribute('role', 'dialog');
      d.setAttribute('aria-modal', 'true');
      d.setAttribute('aria-label', 'Learning time is finished for today');
      d.innerHTML = `<div class="card stack" style="gap:14px"><div class="wob" aria-hidden="true">${pip(96)}</div><h3>${tr('Great learning today!')}</h3><p class="muted">${tr('Pip needs a rest too. See you tomorrow!')}</p><button class="btn lg" id="lmc">${ic('heart', 18)} ${tr('Calm break')}</button><button class="btn ghost" id="lmg">${tr('A grown-up can add time')}</button></div>`;
      document.body.appendChild(d);
      $('#lmc', d).onclick = () => {
        d.remove();
        openCalm();
      };
      $('#lmg', d).onclick = () => {
        d.remove();
        go('care');
      };
      try {
        stopSay();
      } catch (e) {}
    };
    setInterval(() => {
      try {
        limitCheck();
        const k = kidMode();
        if (kidPrev !== null && k !== kidPrev) {
          chrome();
          if (k && cur === 'care') R.care();
          else if (k && GROWN.includes(cur)) go('dashboard');
        }
      } catch (e) {}
    }, 4000);
    try {
      $$('.ft-y').forEach(e => (e.textContent = new Date().getFullYear()));
    } catch (e) {}
    const sm0 = $('.sp-m');
    if (sm0) mpScramble(sm0, 900);
    const sp0 = $('#splash');
    if (sp0) {
      const wait = Math.max(0, 450 - (performance.now() || 0));
      setTimeout(() => {
        sp0.classList.add('out');
        setTimeout(() => sp0.remove(), 500);
      }, wait);
    }
    if (cur === 'dashboard') R.dashboard();
  })();
}
