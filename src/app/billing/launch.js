import { CLOUD, cloudApplyPlan, cloudContext, cloudInit, cloudLive } from '../cloud/client.js';
import { kindError } from '../cloud/errors.js';
import { lsDel, lsGet, lsSet, toast } from '../core/dom.js';
import { save } from '../core/progress.js';
import { chrome } from '../core/router.js';
import { P, UID } from '../core/state.js';
import { tr } from '../i18n/translate.js';
import { PLAN_N } from '../pip/credits.js';

/* save an email so we can write when LahLahLearn launches (kept in our database, used for nothing else) */
export async function launchSignup(email, src) {
  email = String(email || '')
    .trim()
    .toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Please check the email address.');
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

/* Changes the plan. Nothing costs anything while we are building. Cloud families are changed on the server too, so every device agrees. */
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
      toast(kindError(e));
      return;
    }
  } else {
    P.plan = id;
    if (id === 'learn') P.addons = Object.assign({}, feats);
  }
  save(true);
  chrome();
  toast(id === 'free' ? tr('You are on Free.') : tr('You are on') + ' ' + tr(PLAN_N[id]) + '. ' + tr('Everything is free for now.'));
}
