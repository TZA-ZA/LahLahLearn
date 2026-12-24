import { CLOUD, cloudApplyPlan, cloudContext, cloudInit, cloudLive } from '../cloud/client.js';
import { $, esc, lsDel, lsGet, lsSet, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { closeModal, modal } from '../core/modal.js';
import { save } from '../core/progress.js';
import { chrome, go } from '../core/router.js';
import { R, cur } from '../core/routes.js';
import { P, UID } from '../core/state.js';
import { reveal } from '../core/theme.js';
import { tr } from '../i18n/translate.js';
import { PLAN_N } from '../pip/credits.js';
import { sfxPop } from '../sound/effects.js';

/* ---- Demo phase: no payments yet. Every buy button opens this friendly note instead. ---- */
const SOCIAL = [['Instagram', 'https://www.instagram.com/lahlahlearn', 'ig']];

const IG_SVG =
  '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.3" cy="6.7" r="1.2" fill="currentColor"/></svg>';

/* save an email so we can write when LahLahLearn launches (kept in our database, used for nothing else) */
async function launchSignup(email, src) {
  email = String(email || '')
    .trim()
    .toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error(tr('Please check the email address.'));
  const list = JSON.parse(lsGet('ll.launch') || '[]');
  if (!list.includes(email)) {
    list.push(email);
    lsSet('ll.launch', JSON.stringify(list.slice(-5)));
  }
  if (CLOUD.on) {
    await cloudInit();
    if (CLOUD.sb) {
      const r = await CLOUD.sb.rpc('launch_signup', { p_email: email, p_name: (P && P.parent) || null, p_source: src || 'app' });
      if (r.error) throw new Error(r.error.message);
    }
  }
  return true;
}

/* ---- Demo phase: every plan is free for now. Buying credits opens this note, with a way to hear about the launch. ---- */
export function demoNotice(plan) {
  const done = lsGet('ll.launch');
  modal(`<div class="dn2"><div class="dn2-art" aria-hidden="true"><span class="dn2-sprout">🌱</span><i></i><i></i><i></i></div>
   <span class="dn2-tag">Demo phase</span><h2>We are still growing!</h2>
   <p>Everything is free for now.</p>
   <form class="dn2-form" id="dnForm" novalidate><label for="dnMail">Get an email on launch day</label><div class="dn2-row"><span class="dn2-at" aria-hidden="true">${ic('mail', 18)}</span><input class="in" id="dnMail" type="email" autocomplete="email" inputmode="email" placeholder="you@gmail.com" value="${esc(done ? JSON.parse(done).slice(-1)[0] || '' : '')}" required></div><button class="btn pri dn2-go" type="submit">${ic('bell', 16)} Notify me</button><small id="dnMsg" role="status" aria-live="polite">${done ? tr('You are on the list. We will email you when we launch.') : tr('Just one email when we launch. Nothing else.')}</small></form>
   <div class="dn2-soc">${SOCIAL.map(([n, u]) => `<a class="dn2-ig" href="${esc(u)}" target="_blank" rel="noopener" aria-label="Follow @lahlahlearn on ${esc(n)}">${IG_SVG}<span>${esc(n)}</span></a>`).join('')}<button class="dn2-fb" id="dnFb" type="button">${ic('heart', 16)} <span>Feedback</span></button></div><small class="dn2-handle">@lahlahlearn</small></div>`);
  const f = $('#dnForm');
  f.onsubmit = async e => {
    e.preventDefault();
    const m = $('#dnMsg'),
      b = $('button[type=submit]', f);
    b.disabled = true;
    m.textContent = tr('Saving…');
    try {
      await launchSignup($('#dnMail').value, 'notice:' + (plan || 'credits'));
      m.textContent = tr('You are on the list. We will email you when we launch.');
      m.className = 'ok';
      try {
        sfxPop && sfxPop();
      } catch (_) {}
    } catch (x) {
      m.textContent = x.message;
      m.className = 'bad';
    } finally {
      b.disabled = false;
    }
  };
  $('#dnFb').onclick = () => {
    closeModal();
    go('community-feedback');
  };
}

/* switch plan for free (demo phase). Cloud families are switched on the server too, so every device agrees. */
export async function planSwitch(id, o = {}) {
  if (!P) return;
  const kn = o.kn || 1,
    feats = {};
  (o.features || []).forEach(k => (feats[k] = true));
  lsDel('ll.planTest');
  if (cloudLive() && !CLOUD.readonly && CLOUD.fam) {
    try {
      const r = await CLOUD.sb.rpc('demo_set_plan', { p_family: UID, p_plan: id, p_children: kn, p_features: feats });
      if (r.error) throw r.error;
      await cloudContext();
      cloudApplyPlan();
    } catch (e) {
      toast(e.message || tr('Could not change the plan. Please try again.'));
      return;
    }
  } else {
    P.plan = id;
    if (id === 'learn') P.addons = Object.assign({}, feats);
  }
  P.trial = null;
  delete P.trialEnded;
  save(true);
  chrome();
  if (cur === 'pricing') {
    R.pricing();
    reveal($('#page'));
  }
  toast(
    id === 'free' ? tr('You are on Free.') : tr('You are on') + ' ' + tr(PLAN_N[id]) + '. ' + tr('Free while we grow, no payment needed.'),
  );
}

export async function cloudCheckout() {
  demoNotice('family');
}

export async function cloudPortal() {
  demoNotice();
}
