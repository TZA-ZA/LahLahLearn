import { emailGate } from '../account/sign-in.js';
import { careLock } from '../care/portal.js';
import { tmPick } from '../care/team-roles.js';
import { cloudInvoke, cloudRefreshCare } from './care.js';
import { CLOUD, cloudApplyPlan, cloudContext, cloudLive } from './client.js';
import { kindError } from './errors.js';
import { cloudAfterLogin } from './sign-in.js';
import { $, $$, esc, lsSet, toast } from '../core/dom.js';
import { save } from '../core/progress.js';
import { go } from '../core/router.js';
import { R } from '../core/routes.js';
import { UID } from '../core/state.js';
import { tr } from '../i18n/translate.js';

function pageJoin(arg) {
  if (!CLOUD.on) {
    go('welcome');
    return;
  }
  if (/^[0-9a-f-]{36}$/i.test(arg || '')) lsSet('lll.join', arg);
  if (CLOUD.user) {
    cloudAfterLogin({}).catch(() => toast(tr('Could not open the invite. Please try again.')));
    return;
  }
  toast(tr('Sign in with the email address the invite was sent to.'));
  go('auth-register');
}

async function pageBilling(arg) {
  $('#page').innerHTML =
    `<div class="wrap" style="padding:60px 0;text-align:center"><p class="muted">${tr('Updating your plan…')}</p></div>`;
  if (!cloudLive()) {
    go('pricing');
    return;
  }
  for (let i = 0; i < 8; i++) {
    try {
      await cloudContext();
    } catch (e) {}
    if (CLOUD.fam && CLOUD.fam.has_subscription) break;
    await new Promise(r => setTimeout(r, 1500));
  }
  cloudApplyPlan();
  save(true);
  toast(
    CLOUD.fam && CLOUD.fam.has_subscription
      ? tr('Thank you! Your Family plan is active.')
      : tr('Payment received. Your plan will update in a moment.'),
  );
  go('pricing');
}

export function bindTeamCloud(user) {
  $('#tmlock').onclick = careLock;
  $$('[data-rm]').forEach(
    b =>
      (b.onclick = async () => {
        const r = await CLOUD.sb.rpc('remove_member', { p_family: UID, p_user: b.dataset.rm });
        if (r.error) {
          toast(tr('Could not remove. Please try again.'));
          return;
        }
        toast(tr('Removed from the Care Circle.'));
        cloudRefreshCare();
      }),
  );
  $$('[data-rminv]').forEach(
    b =>
      (b.onclick = async () => {
        await CLOUD.sb.from('invites').delete().eq('id', b.dataset.rminv);
        cloudRefreshCare();
      }),
  );
  $$('[data-cpinv]').forEach(
    b =>
      (b.onclick = () => {
        const l = location.origin + location.pathname + '#join-' + b.dataset.cpinv;
        try {
          navigator.clipboard.writeText(l).then(
            () => toast(tr('Invite link copied.')),
            () => toast(l),
          );
        } catch (e) {
          toast(l);
        }
      }),
  );
  if (!$('#tmadd')) return;
  let role = 'parent';
  $$('#tmr .cg-a').forEach(
    b =>
      (b.onclick = () => {
        role = b.dataset.r;
        tmPick(b);
      }),
  );
  $('#tmadd').onclick = async () => {
    const m = $('#tmm');
    m.hidden = false;
    m.className = 'gr-tip';
    const n = $('#tmn').value.trim(),
      em = $('#tme').value.trim();
    if (!n) {
      m.textContent = tr('Add a name.');
      return;
    }
    if (!em) {
      m.textContent = tr('Add their email address so we can send the invite.');
      return;
    }
    if (!(await emailGate($('#tme'), null))) {
      m.textContent = tr('Please check the email address.');
      return;
    }
    $('#tmadd').disabled = true;
    try {
      const d = await cloudInvoke('invite', { family_id: UID, email: em, name: n, role });
      m.className = 'gr-tip ok';
      m.innerHTML = d.emailed
        ? tr('Invite sent to') + ' <b>' + esc(em) + '</b>.'
        : tr('Invite created. Email is not set up yet, so copy this link and send it to them:') +
          '<br><code data-notr style="word-break:break-all">' +
          esc(d.link) +
          '</code>';
      setTimeout(cloudRefreshCare, d.emailed ? 2500 : 20000);
    } catch (e) {
      m.textContent = kindError(e);
    } finally {
      $('#tmadd').disabled = false;
    }
  };
}

export function init() {
  R.join = pageJoin;
  R.billing = pageBilling;
}
