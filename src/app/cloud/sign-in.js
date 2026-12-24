import { OB } from '../account/onboarding.js';
import { consentOk, emailGate } from '../account/sign-in.js';
import { KIDS, set_KIDS } from '../billing/prices.js';
import { setPinFetched, setPinLoading, set_CU } from '../care/portal.js';
import { CFG, CLOUD, cloudApplyPlan, cloudContext, cloudHelps, cloudWorkHome, cloudWorks } from './client.js';
import { cloudClearLocal, cloudUseFamily } from './storage.js';
import { $, $$, esc, lsDel, lsGet, lsSet, set_DEV_DONE, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { flush, loadAll, save } from '../core/progress.js';
import { go, setCareNext } from '../core/router.js';
import { R } from '../core/routes.js';
import { P, setMode, setSession, set_DB, set_G, set_P, set_UID } from '../core/state.js';
import { applyA11y } from '../core/theme.js';
import { LOGO_SRC } from '../home/landing.js';
import { tr } from '../i18n/translate.js';
import { mpScramble } from '../motion/primitives.js';

/* ---- sign in */
export async function cloudAfterLogin(o = {}) {
  const { data: u } = await CLOUD.sb.auth.getUser();
  CLOUD.user = u && u.user;
  if (!CLOUD.user) {
    go('auth-login');
    return;
  }
  await cloudContext();
  const tok = lsGet('lll.join');
  let joined = false;
  if (tok) {
    lsDel('lll.join');
    const r = await CLOUD.sb.rpc('accept_invite', { p_token: tok, p_display_name: null });
    const d = r.data || {};
    joined = !!d.ok || d.reason === 'already_used';
    if (d.ok) toast(tr('You joined the Care Circle.'));
    else if (d.reason === 'wrong_email')
      toast(tr('This invite was sent to') + ' ' + d.invited_email + '. ' + tr('Please sign in with that email.'));
    else if (d.reason === 'expired') toast(tr('This invite has expired. Ask the parent to send a new one.'));
    else if (d.reason !== 'already_used') toast(tr('This invite link is not valid.'));
    await cloudContext();
  }
  const as = lsGet('lll.as');
  if (!CLOUD.fam) {
    if ((cloudHelps().length && (!o.reg || joined)) || cloudWorks()) {
      CLOUD.helperOnly = true;
      setMode('local');
      setSession(true);
      lsSet('ll1.session', '1');
      go(cloudWorkHome());
      return;
    }
    const r = await CLOUD.sb.rpc('ensure_family', { p_name: null, p_display_name: null });
    if (r.error) throw r.error;
    await cloudContext();
  }
  CLOUD.helperOnly = false;
  cloudUseFamily();
  await loadAll();
  cloudApplyPlan();
  if (P) {
    setSession(true);
    lsSet('ll1.session', '1');
    save(true);
    applyA11y();
    if (as) {
      // they came to log in from the school or messages page: take them back there, after the parent PIN
      lsDel('lll.as');
      setCareNext(as);
      go('care');
      return;
    }
    go(KIDS && KIDS.list.length > 1 ? 'who' : 'dashboard');
    return;
  }
  if (cloudWorks()) {
    // a teacher, school office or therapist account that has an empty family from an earlier visit
    CLOUD.helperOnly = true;
    setMode('local');
    setSession(true);
    lsSet('ll1.session', '1');
    go(cloudWorkHome());
    return;
  }
  setSession(false);
  OB.start(null);
}

export async function cloudSignOut() {
  try {
    await flush();
  } catch (e) {}
  const user = CLOUD.user;
  CLOUD.user = null;
  try {
    /* this device only: a tablet at school that is logged out must not log out the phone at home */
    await Promise.race([CLOUD.sb.auth.signOut({ scope: 'local' }), new Promise(r => setTimeout(r, 4000))]);
  } catch (e) {
    console.warn('Logged out on this device only', user && user.id, e);
  }
  lsDel('lll.auth');
  cloudClearLocal();
  set_DEV_DONE('');
  setPinFetched('');
  setPinLoading(null);
  CLOUD.user = null;
  CLOUD.ctx = null;
  CLOUD.fam = null;
  CLOUD.readonly = false;
  CLOUD.view = null;
  CLOUD.care = null;
  CLOUD.helperOnly = false;
  lsDel('lll.as');
  set_P(null);
  set_G(null);
  set_KIDS(null);
  setSession(false);
  setMode('local');
  set_DB(null);
  set_UID(null);
  set_CU(null);
}

let cProv = null;

function cloudProviders() {
  return (
    cProv ||
    (cProv = fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/auth/v1/settings', { headers: { apikey: CFG.supabaseAnonKey } })
      .then(r => (r.ok ? r.json() : {}))
      .then(s => (s && s.external) || {})
      .catch(() => ({})))
  );
}

/* a short loading screen after logging in, so the app opens on a finished page */
export function loginLoad(msg) {
  /* same look as the splash shown on refresh: logo, tagline, three dots */
  const el = document.createElement('div');
  el.id = 'lglSplash';
  el.className = 'lgl';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.setAttribute('aria-label', msg || tr('Loading'));
  el.innerHTML = `<div class="sp-in">${LOGO_SRC ? `<img class="sp-logo" src="${LOGO_SRC}" alt="LahLahLearn" width="360" height="171">` : ''}<div class="sp-m">${tr('Empowering a brighter future for every child')}</div><div class="sp-d" aria-hidden="true"><i></i><i></i><i></i></div></div>`;
  document.body.appendChild(el);
  try {
    const m = $('.sp-m', el);
    if (m && typeof mpScramble === 'function') mpScramble(m, 900);
  } catch (e) {}
  const t0 = performance.now();
  return {
    close() {
      const wait = Math.max(0, 600 - (performance.now() - t0));
      setTimeout(() => {
        el.classList.add('out');
        setTimeout(() => el.remove(), 450);
      }, wait);
    },
  };
}

const EYE_ON =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.600-7 10-7 10 7 10 7-3.600 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';

const EYE_OFF =
  '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.700 5.100A10.700 10.700 0 0112 5c6.400 0 10 7 10 7a17.600 17.600 0 01-2.700 3.600M6.600 6.600A17.400 17.400 0 002 12s3.600 7 10 7a9.700 9.700 0 005.400-1.600"/><path d="M9.900 9.900a3 3 0 004.200 4.200M2 2l20 20"/></svg>';

export function cloudAuthUI(reg) {
  const card = $('.au2-card');
  if (!card) return;
  if (CFG.google === false) $$('[data-am="google"]', card).forEach(b => b.remove());
  if (CFG.apple === false) $$('[data-am="apple"]', card).forEach(b => b.remove());
  const tidy = () => {
    if (!$$('[data-am]', card).length) {
      const s = $('.au2-soc', card),
        o = $('.au2-or', card);
      if (s) s.remove();
      if (o) o.remove();
    }
  };
  tidy();
  const apl = $('[data-am="apple"] span', card);
  if (apl) apl.textContent = tr('Continue with Apple (iCloud)');
  // Google and Apple always show. Until a provider is switched on in Supabase Auth, the button explains instead of failing.
  $$('[data-am]', card).forEach(
    b =>
      (b.onclick = async () => {
        if (reg && !consentOk()) return;
        const pv = b.dataset.am,
          on = (await cloudProviders())[pv];
        if (!on) {
          let n = $('#aSocNote', card);
          if (!n) {
            n = document.createElement('p');
            n.id = 'aSocNote';
            n.className = 'em-err';
            n.setAttribute('role', 'status');
            $('.au2-soc', card).after(n);
          }
          n.hidden = false;
          n.textContent =
            (pv === 'google' ? 'Google' : 'Apple') +
            ' ' +
            tr('sign-in is almost ready. For now, please use your email below. It only takes a moment.');
          return;
        }
        b.disabled = true;
        const { error } = await CLOUD.sb.auth.signInWithOAuth({
          provider: pv,
          options: { redirectTo: location.origin + location.pathname },
        });
        if (error) {
          b.disabled = false;
          toast(tr('Could not open sign-in. Please try again.'));
        }
      }),
  );
  // ---- Email + password. Passwords are stored by Supabase Auth (bcrypt-hashed), never in the app.
  const emErr = $('#aEmErr');
  emErr.insertAdjacentHTML(
    'afterend',
    `<label class="au2-f"><span>${reg ? tr('Choose a password') : tr('Password')}</span><span class="au2-pw"><input class="au2-in" id="aPw" type="password" autocomplete="${reg ? 'new-password' : 'current-password'}" placeholder="${reg ? tr('At least 8 characters') : ''}" aria-describedby="aPwErr"><button type="button" class="au2-eye" id="aEye" aria-label="${tr('Show password')}" aria-pressed="false">${EYE_ON}</button></span></label>
    ${
      reg
        ? `<label class="au2-f"><span>${tr('Type the password again')}</span><input class="au2-in" id="aPw2" type="password" autocomplete="new-password" aria-describedby="aPwErr aPwChk"></label>
    <ul class="au2-chk" id="aPwChk" aria-live="polite"><li data-r="len">${tr('At least 8 characters')}</li><li data-r="mix">${tr('Letters and numbers')}</li><li data-r="same">${tr('Both passwords match')}</li></ul>`
        : ''
    }
    <p class="em-err" id="aPwErr" role="alert" hidden></p>${reg ? '' : `<p class="au2-forgot"><a href="#" id="aForgot">${tr('Forgot password?')}</a></p>`}`,
  );
  const pw = $('#aPw'),
    pw2 = $('#aPw2'),
    pwErr = $('#aPwErr');
  const say = (el, t) => {
    el.hidden = !t;
    el.textContent = t || '';
  };
  $('#aEye').onclick = () => {
    const show = pw.type === 'password';
    [pw, pw2].forEach(x => {
      if (x) x.type = show ? 'text' : 'password';
    });
    $('#aEye').innerHTML = show ? EYE_OFF : EYE_ON;
    $('#aEye').setAttribute('aria-pressed', show);
    $('#aEye').setAttribute('aria-label', show ? tr('Hide password') : tr('Show password'));
  };
  [pw, pw2].forEach(x => x && x.addEventListener('input', () => say(pwErr, '')));
  {
    const ck = $('#aPwChk');
    if (ck) {
      const upd = () => {
        const v = pw.value,
          r = { len: v.length >= 8, mix: /[a-z]/i.test(v) && /\d/.test(v), same: !!v && pw2.value === v };
        $$('li', ck).forEach(li => {
          const ok = r[li.dataset.r];
          li.classList.toggle('ok', ok);
          li.setAttribute('aria-label', li.textContent + (ok ? ': done' : ': not yet'));
        });
      };
      [pw, pw2].forEach(x => x.addEventListener('input', upd));
      upd();
    }
  }
  const redirect = location.origin + location.pathname;
  const done = async em => {
    lsSet('ll.email', em);
    const L = loginLoad(reg ? tr('Setting up your account') : tr('Welcome back!'));
    try {
      await cloudAfterLogin({ reg });
    } catch (e) {
      console.error(e);
      toast(tr('Signed in, but we could not load your account. Please refresh the page.'));
    } finally {
      L.close();
    }
  };
  const send = async () => {
    say(pwErr, '');
    if (reg && !consentOk()) return;
    const em = await emailGate($('#aEm'), emErr, $('#aGo'));
    if (!em) return;
    const p = pw.value;
    if (reg) {
      if (p.length < 8) return say(pwErr, tr('Please use at least 8 characters for your password.'));
      if (pw2 && pw2.value !== p) return say(pwErr, tr('The two passwords are not the same.'));
    } else if (!p) return say(pwErr, tr('Please type your password.'));
    const btn = $('#aGo');
    btn.disabled = true;
    try {
      if (reg) {
        const { data, error } = await CLOUD.sb.auth.signUp({ email: em, password: p, options: { emailRedirectTo: redirect } });
        if (error) {
          if (/already|registered|exists/i.test(error.message))
            return say(emErr, tr('There is already an account with this email. Choose Log in instead.'));
          if (/weak|password/i.test(error.message))
            return say(pwErr, tr('Please choose a stronger password: at least 8 characters with letters and numbers.'));
          if (/rate|seconds/i.test(error.message)) return say(emErr, tr('Please wait a minute and try again.'));
          return say(emErr, tr('We could not create the account. Please check your connection and try again.'));
        }
        if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length)
          return say(emErr, tr('There is already an account with this email. Choose Log in instead.'));
        if (data.session) return done(em);
        return codeStep(em, 'signup');
      }
      const { error } = await CLOUD.sb.auth.signInWithPassword({ email: em, password: p });
      if (error) {
        if (/not confirmed/i.test(error.message)) {
          await CLOUD.sb.auth.resend({ type: 'signup', email: em, options: { emailRedirectTo: redirect } });
          return codeStep(em, 'signup');
        }
        if (/invalid|credentials/i.test(error.message))
          return say(
            pwErr,
            tr('The email or password is not right. If you made your account with an email code, choose Forgot password to set one.'),
          );
        if (/rate|seconds/i.test(error.message)) return say(pwErr, tr('Too many tries. Please wait a minute.'));
        return say(pwErr, tr('We could not log you in. Please check your connection and try again.'));
      }
      return done(em);
    } finally {
      btn.disabled = false;
    }
  };
  const forgot = async e => {
    e.preventDefault();
    const em = await emailGate($('#aEm'), emErr, $('#aGo'));
    if (!em) return;
    const { error } = await CLOUD.sb.auth.signInWithOtp({ email: em, options: { shouldCreateUser: false, emailRedirectTo: redirect } });
    if (error)
      return say(
        emErr,
        /signups not allowed|not found|otp_disabled/i.test(error.message + (error.code || ''))
          ? tr('There is no account with this email yet. Choose Register to create one.')
          : tr('Please wait a minute before asking for another code.'),
      );
    codeStep(em, 'reset');
  };
  if ($('#aForgot')) $('#aForgot').onclick = forgot;
  // kind: 'signup' confirms a new account, 'reset' signs in with a code and then sets a new password
  const codeStep = (em, kind) => {
    card.innerHTML = `<div class="au2-hd"><h1>${tr('Check your email')}</h1><p>${tr('We sent a verification code to')} <b>${esc(em)}</b>. ${kind === 'signup' ? tr('Type it here to confirm your email.') : tr('Type it here, then choose a new password.')}</p></div>
     <label class="au2-f"><span>${tr('Code')}</span><input class="au2-in" id="aCode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="12345678" aria-describedby="aCodeErr"></label><p class="em-err" id="aCodeErr" role="alert" hidden></p>
     <button class="au2-go" id="aVerify" type="button"><span>${tr('Continue')}</span>${ic('arrow', 18)}</button>
     <p class="au2-sw"><a href="#" id="aResend">${tr('Send a new code')}</a> · <a href="#" id="aBack">${tr('Use a different email')}</a></p>`;
    const inp = $('#aCode'),
      err = $('#aCodeErr');
    setTimeout(() => inp.focus(), 50);
    let busy = false;
    const verify = async () => {
      if (busy) return;
      const code = inp.value.replace(/\D/g, '');
      if (code.length < 6) return say(err, tr('Please type the full code from the email.'));
      busy = true;
      $('#aVerify').disabled = true;
      let r = await CLOUD.sb.auth.verifyOtp({ email: em, token: code, type: 'email' });
      if (r.error && kind === 'signup') r = await CLOUD.sb.auth.verifyOtp({ email: em, token: code, type: 'signup' });
      busy = false;
      if (r.error) {
        $('#aVerify').disabled = false;
        return say(
          err,
          /expired|invalid/i.test(r.error.message)
            ? tr('That code is not right or has expired. Try again or send a new code.')
            : tr('We could not check the code. Please try again.'),
        );
      }
      if (kind === 'reset') return newPassword(em);
      done(em);
    };
    $('#aVerify').onclick = verify;
    inp.addEventListener('keydown', e => {
      if (e.key === 'Enter') verify();
    });
    inp.addEventListener('input', () => {
      err.hidden = true;
      if (/^\d{8}$/.test(inp.value.trim())) verify();
    });
    $('#aResend').onclick = async e => {
      e.preventDefault();
      const { error } =
        kind === 'signup'
          ? await CLOUD.sb.auth.resend({ type: 'signup', email: em, options: { emailRedirectTo: redirect } })
          : await CLOUD.sb.auth.signInWithOtp({ email: em, options: { shouldCreateUser: false, emailRedirectTo: redirect } });
      say(err, error ? tr('Please wait a minute before asking for another code.') : tr('A new code is on its way.'));
    };
    $('#aBack').onclick = e => {
      e.preventDefault();
      R.auth(reg ? 'register' : 'login');
    };
  };
  const newPassword = em => {
    card.innerHTML = `<div class="au2-hd"><h1>${tr('Choose a new password')}</h1><p>${tr('You will use it with')} <b>${esc(em)}</b> ${tr('next time you log in.')}</p></div>
     <label class="au2-f"><span>${tr('New password')}</span><input class="au2-in" id="aNp" type="password" autocomplete="new-password" placeholder="${tr('At least 8 characters')}"></label>
     <label class="au2-f"><span>${tr('Type it again')}</span><input class="au2-in" id="aNp2" type="password" autocomplete="new-password"></label><p class="em-err" id="aNpErr" role="alert" hidden></p>
     <button class="au2-go" id="aNpGo" type="button"><span>${tr('Save password')}</span>${ic('arrow', 18)}</button>`;
    const e1 = $('#aNpErr');
    setTimeout(() => $('#aNp').focus(), 50);
    $('#aNpGo').onclick = async () => {
      const a = $('#aNp').value,
        b = $('#aNp2').value;
      if (a.length < 8) return say(e1, tr('Please use at least 8 characters for your password.'));
      if (a !== b) return say(e1, tr('The two passwords are not the same.'));
      $('#aNpGo').disabled = true;
      const { error } = await CLOUD.sb.auth.updateUser({ password: a });
      $('#aNpGo').disabled = false;
      if (error)
        return say(
          e1,
          /same|different/i.test(error.message)
            ? tr('Please choose a password you have not used before.')
            : /weak/i.test(error.message)
              ? tr('Please choose a stronger password.')
              : tr('We could not save the password. Please try again.'),
        );
      toast(tr('Password saved.'));
      done(em);
    };
  };
  $('#aGo').onclick = send;
  const em = $('#aEm');
  [em, pw, pw2].forEach(
    x =>
      x &&
      x.addEventListener(
        'keydown',
        e => {
          if (e.key === 'Enter') {
            e.stopImmediatePropagation();
            e.preventDefault();
            send();
          }
        },
        true,
      ),
  );
  if (lsGet('ll.email') && !em.value) em.value = lsGet('ll.email');
  const lab = $('#aGo span');
  if (lab) lab.textContent = reg ? tr('Create account') : tr('Log in');
  const note = $('.au2-note', card);
  if (note) {
    if (reg) note.textContent = tr('We email you a code once to confirm your address.');
    else note.textContent = tr('Sign in with your email and password.');
  }
}
