import { CONFIRM, setSetTab, set_CONFIRM, settingsPanel } from './settings.js';
import { KIDS, KID_MAX } from '../billing/prices.js';
import { confirmLogout } from './log-out.js';
import { alertSetBind, alertSetHTML } from '../care/alert-settings.js';
import { cloudInvoke } from '../cloud/care.js';
import { CLOUD } from '../cloud/client.js';
import { cloudSignOut } from '../cloud/sign-in.js';
import { buddySVG, sp } from '../core/buddy.js';
import { $, $$, esc, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { withPage } from '../core/overlay.js';
import { newG, save, wipe } from '../core/progress.js';
import { go } from '../core/router.js';
import { R } from '../core/routes.js';
import { G, P, set_G } from '../core/state.js';
import { applyA11y } from '../core/theme.js';
import { ageLabel, kidAdd, kidBud, kidSwitch, kidsSync } from '../family/children.js';
import { tr } from '../i18n/translate.js';
import { planName } from '../pip/credits.js';
import { aiOwnBind, aiOwnHTML } from '../pip/model-settings.js';

function pageWho() {
  if (!KIDS || !P) {
    go('dashboard');
    return;
  }
  kidsSync();
  const L = KIDS.list;
  const cards = L.map(
    (k, i) =>
      `<button class="pkcard who-c ${k.id === P.kid ? 'on' : ''}" data-kid="${k.id}" style="--d:${i}" aria-label="Learn as ${esc(k.name)}"><span class="pkart">${buddySVG(kidBud(k.buddy), 150, 'hello')}</span><b>${esc(k.name)}</b><span class="muted">${ageLabel(k)} · ${k.pts || 0} stars</span><span class="pkok" aria-hidden="true">${ic('check', 18)}</span></button>`,
  ).join('');
  const add =
    L.length < KID_MAX
      ? `<button class="pkcard who-add" id="whoAdd"><span class="pkart"><span class="who-plus">${ic('plus', 46)}</span></span><b>Add a child</b><span class="muted">${KID_MAX - L.length} more can join this account</span></button>`
      : '';
  $('#page').innerHTML =
    `<div class="ob"><div class="wrap obbody" style="max-width:1100px"><div class="obq stack" style="gap:26px;align-items:center;text-align:center">
   <span class="chip">${ic('users', 15)} Family account</span><h2>${sp('Who is learning today?')}</h2>
   <p class="muted" style="margin-top:-10px">Tap your buddy to start. Each child keeps their own level, stars and buddy.</p>
   <div class="pkgrid who-g" style="--n:${L.length + (L.length < KID_MAX ? 1 : 0)}">${cards}${add}</div>
   <button class="btn ghost" id="whoMng">${ic('gear', 16)} Manage children</button></div></div></div>`;
  $$('[data-kid]').forEach(b => (b.onclick = () => kidSwitch(b.dataset.kid)));
  const a = $('#whoAdd');
  if (a) a.onclick = kidAdd;
  $('#whoMng').onclick = () => {
    setSetTab('kids');
    set_CONFIRM('');
    go('profile');
  };
}

export function setAccount(box) {
  box.innerHTML =
    alertSetHTML(true) +
    aiOwnHTML() +
    `<div class="row"><button class="btn lgred" id="out">${ic('out', 18)} Log out</button>${CLOUD.on && CLOUD.user ? `<button class="btn ghost" id="outAll">${CONFIRM === 'o' ? 'Press again to confirm' : 'Log out everywhere'}</button>` : ''}<button class="btn ghost" id="copy">Copy of your data</button><button class="btn ghost" id="rst">${CONFIRM === 'r' ? 'Press again to confirm' : 'Reset progress'}</button><button class="btn ghost" id="del" style="color:var(--warn)">Delete account</button></div>`;
  $('#out').onclick = confirmLogout;
  aiOwnBind(box, () => R.profile());
  alertSetBind(box, () => R.profile());
  // for a lost phone, or a password that somebody else has seen
  if ($('#outAll'))
    $('#outAll').onclick = async e => {
      if (CONFIRM !== 'o') {
        set_CONFIRM('o');
        R.profile();
        return;
      }
      set_CONFIRM('');
      e.currentTarget.disabled = true;
      try {
        await cloudSignOut(true);
        applyA11y();
        go('auth-login');
      } catch (err) {
        console.warn(err);
        toast(tr('That did not work. Please try again in a moment.'));
        R.profile();
      }
    };
  $('#copy').onclick = async e => {
    const b = e.currentTarget;
    b.disabled = true;
    try {
      await (await import('../../features/settings/copy')).saveCopy();
      toast(tr('Saved. The file opens in any browser.'));
    } catch (err) {
      console.warn(err);
      toast(tr('That did not work. Please try again in a moment.'));
    }
    b.disabled = false;
  };
  $('#rst').onclick = () => {
    if (CONFIRM !== 'r') {
      set_CONFIRM('r');
      R.profile();
      return;
    }
    set_CONFIRM('');
    set_G(newG({ read: G.mastery.read, num: G.mastery.num, att: G.mastery.att, talk: G.mastery.talk }));
    save();
    toast('Progress reset.');
    R.profile();
  };
  $('#del').onclick = () =>
    confirmDelete(async () => {
      if (CLOUD.on && CLOUD.user) {
        await cloudSignOut();
        applyA11y();
        toast(tr('Your account was deleted.'));
        go('welcome');
        return;
      }
      await wipe();
      applyA11y();
      go('welcome');
    });
}

/* Deleting the account: a plain summary with other options, then a code emailed to the parent (cloud) or the word DELETE (this device only). */
function confirmDelete(done) {
  const cloud = !!(CLOUD.on && CLOUD.user);
  const ov = $('#overlay'),
    prev = document.activeElement,
    shut = () => {
      ov.innerHTML = '';
      document.removeEventListener('keydown', esc, true);
      if (prev && prev.focus)
        try {
          prev.focus();
        } catch (e) {}
    };
  const esc = e => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      shut();
    }
  };
  const nm = esc2((P && P.name) || 'your child'),
    stars = (G && G.pts) || 0,
    days = (G && G.days && G.days.length) || 0,
    les = (G && G.lessons) || 0,
    kids = (KIDS && KIDS.list && KIDS.list.length) || 1;
  function esc2(s) {
    return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  }
  const keep = () => {
    shut();
    toast(tr('Okay. Nothing was deleted.'));
  };
  const step1 = () => {
    ov.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="dlT" aria-describedby="dlD"><div class="card dl-card">
     <h3 id="dlT">Delete your account?</h3>
     <p id="dlD" class="muted">Deleting the account removes ${kids > 1 ? 'your children&rsquo;s' : nm + '&rsquo;s'} learning records for good:</p>
     <div class="dl-stats"><div><b>${stars}</b><span>stars earned</span></div><div><b>${days}</b><span>days of learning</span></div><div><b>${les}</b><span>lessons done</span></div></div>
     <p class="dl-q">Other things you can do instead</p>
     <div class="dl-alt">
       <button class="dl-o" id="dlBreak"><span aria-hidden="true">${ic('out', 20)}</span><b>Take a break</b><small>Log out. Everything is kept for when you come back.</small></button>
       <button class="dl-o" id="dlFree"><span aria-hidden="true">${ic('star', 20)}</span><b>Switch to Free</b><small>Stop paying but keep progress and the Care Circle.</small></button>
       <button class="dl-o" id="dlTalk"><span aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/></svg></span><b>Tell us what is wrong</b><small>We read every message and will try to fix it.</small></button>
     </div>
     <div class="row dl-btns"><button class="btn pri" id="dlNo">Keep my account</button><button class="btn ghost" id="dlNext" style="color:var(--warn)">Continue to delete</button></div></div></div>`;
    $('#dlNo').onclick = keep;
    $('#dlBreak').onclick = () => {
      shut();
      confirmLogout();
    };
    $('#dlFree').onclick = () => {
      shut();
      go('pricing');
    };
    $('#dlTalk').onclick = () => {
      location.href =
        'mailto:' +
        ((window.LLL_CONFIG || {}).contactEmail || 'lahlahlearn@gmail.com') +
        '?subject=' +
        encodeURIComponent('Before I delete my LahLahLearn account');
    };
    $('#dlNext').onclick = cloud ? stepMail : () => stepType();
    $('#dlNo').focus();
  };
  const WHAT =
    'This permanently removes the parent account, every child profile, all progress, the Care Circle and your parent PIN. It cannot be undone.';
  /* this device only: type the word */
  const stepType = old => {
    ov.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="dlT2" aria-describedby="dlD2"><div class="card dl-card">
     <h3 id="dlT2">Delete the account for good?</h3>
     <p id="dlD2" class="muted">${WHAT}</p>
     <label class="stack" style="gap:6px;width:100%;text-align:left"><b class="small">Type DELETE to confirm</b><input class="in" id="dlIn" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
     <div class="row dl-btns"><button class="btn pri" id="dlBack">Keep my account</button><button class="btn ghost" id="dlYes" disabled style="color:var(--warn)">Delete forever</button></div></div></div>`;
    const inp = $('#dlIn'),
      yes = $('#dlYes');
    inp.oninput = () => {
      yes.disabled = inp.value.trim().toUpperCase() !== 'DELETE';
    };
    $('#dlBack').onclick = keep;
    yes.onclick = async () => {
      if (yes.disabled) return;
      if (old === true) {
        yes.disabled = true;
        try {
          await cloudInvoke('delete-account', { confirm: 'DELETE' });
        } catch (e) {
          yes.disabled = false;
          toast(e.message);
          return;
        }
      }
      shut();
      done();
    };
    inp.focus();
  };
  /* cloud account: a 6-digit code goes to the parent's own email first */
  const stepMail = () => {
    const em = esc2((CLOUD.user && CLOUD.user.email) || 'your email address');
    ov.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="dlT2" aria-describedby="dlD2"><div class="card dl-card">
     <h3 id="dlT2">Check it is really you</h3>
     <p id="dlD2" class="muted">${WHAT}</p>
     <p>To keep the account safe, we will email a 6-digit code to <b>${em}</b>. You type it here to finish.</p>
     <p class="em-err" id="dlErr" role="alert" hidden></p>
     <div class="row dl-btns"><button class="btn pri" id="dlBack">Keep my account</button><button class="btn ghost" id="dlSend" style="color:var(--warn)">Email me the code</button></div></div></div>`;
    $('#dlBack').onclick = keep;
    const b = $('#dlSend'),
      er = $('#dlErr');
    b.onclick = async () => {
      b.disabled = true;
      b.textContent = tr('Sending…');
      er.hidden = true;
      try {
        const r = await cloudInvoke('delete-account', { action: 'request' });
        stepCode((r && r.sent_to) || em, (r && r.minutes) || 15);
      } catch (e) {
        /* a server that has not been updated to email codes yet answers like this: use the typed confirmation with it */
        if (/confirm the deletion/i.test(e.message || '')) {
          stepType(true);
          return;
        }
        b.disabled = false;
        b.textContent = tr('Email me the code');
        er.hidden = false;
        er.textContent = e.message;
      }
    };
    b.focus();
  };
  const stepCode = (to, mins) => {
    ov.innerHTML = `<div class="modal" role="alertdialog" aria-modal="true" aria-labelledby="dlT3" aria-describedby="dlD3"><div class="card dl-card">
     <h3 id="dlT3">Type the code from your email</h3>
     <p id="dlD3" class="muted">We sent a 6-digit code to <b>${esc2(to)}</b>. It works for ${mins} minutes. Check the spam folder if you cannot see it.</p>
     <label class="stack" style="gap:6px;width:100%;text-align:left"><b class="small">6-digit code</b><input class="in dl-code" id="dlCode" inputmode="numeric" pattern="[0-9]*" maxlength="6" autocomplete="one-time-code" spellcheck="false" aria-describedby="dlErr"></label>
     <p class="em-err" id="dlErr" role="alert" hidden></p>
     <div class="row dl-btns"><button class="btn pri" id="dlBack">Keep my account</button><button class="btn ghost" id="dlYes" disabled style="color:var(--warn)">Delete forever</button></div>
     <button class="dl-go" id="dlAgain">Send a new code</button></div></div>`;
    const inp = $('#dlCode'),
      yes = $('#dlYes'),
      er = $('#dlErr'),
      say = t => {
        er.hidden = !t;
        er.textContent = t || '';
      };
    inp.oninput = () => {
      inp.value = inp.value.replace(/\D/g, '').slice(0, 6);
      yes.disabled = inp.value.length !== 6;
      say('');
    };
    $('#dlBack').onclick = keep;
    $('#dlAgain').onclick = async () => {
      const a = $('#dlAgain');
      a.disabled = true;
      try {
        await cloudInvoke('delete-account', { action: 'request' });
        say('');
        toast(tr('We sent a new code.'));
      } catch (e) {
        say(e.message);
      }
      a.disabled = false;
    };
    yes.onclick = async () => {
      if (yes.disabled) return;
      yes.disabled = true;
      yes.textContent = tr('Deleting…');
      try {
        await cloudInvoke('delete-account', { confirm: 'DELETE', code: inp.value });
        shut();
        done();
      } catch (e) {
        yes.textContent = tr('Delete forever');
        say(e.message);
        inp.focus();
        inp.select();
      }
    };
    inp.focus();
  };
  document.addEventListener('keydown', esc, true);
  withPage(shut);
  step1();
}

function pageProfile() {
  $('#page').innerHTML = `<div class="wrap stack" style="gap:20px;max-width:820px">
   <div class="row" style="flex-wrap:nowrap;gap:16px"><span class="av" style="width:60px;height:60px;font-size:1.5rem">${esc(P.name[0].toUpperCase())}</span><div class="stack" style="gap:2px"><h2>Settings</h2><span class="muted">${esc(P.name)} · ${planName()} plan · ${G.pts} stars</span></div></div>
   <div id="setpanel" class="stack" style="gap:14px"></div></div>`;
  settingsPanel($('#setpanel'), R.profile);
}

export function init() {
  R.who = pageWho;
  R.profile = pageProfile;
}
