import { demoNotice } from './launch.js';
import { CLOUD, cloudLive } from '../cloud/client.js';
import { $, toast } from '../core/dom.js';
import { save } from '../core/progress.js';
import { R, cur } from '../core/routes.js';
import { P, session } from '../core/state.js';
import { reveal } from '../core/theme.js';
import { tr } from '../i18n/translate.js';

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
