import { OB } from './onboarding.js';
import { KIDS } from '../billing/prices.js';
import { CLOUD } from '../cloud/client.js';
import { cloudAuthUI, loginLoad } from '../cloud/sign-in.js';
import { $, $$, esc, lsGet, lsSet, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { go } from '../core/router.js';
import { R } from '../core/routes.js';
import { mkSeg, segPill } from '../core/segments.js';
import { P, session, setSession } from '../core/state.js';
import { applyA11y } from '../core/theme.js';
import { mtImg } from '../home/about.js';
import { LOGO_SRC } from '../home/landing.js';
import { tr } from '../i18n/translate.js';
import { sndBind, sndBtn } from '../sound/music.js';

/* sign-up needs the grown-up's clear consent (their own age, and the child's data) before any account is made */
export function consentOk() {
  const c = $('#aOk');
  if (!c || c.checked) return true;
  const e = $('#aOkErr');
  if (e) {
    e.hidden = false;
    e.textContent = tr('Please tick the box to confirm you are the parent or guardian and agree to the terms.');
  }
  c.focus();
  return false;
}

function pageAuth(arg) {
  const reg = arg === 'register',
    has = !!P;
  const gG =
    '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
  const gA =
    '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
  const rb =
    '<svg class="au2-rb" viewBox="0 0 600 360" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="none" stroke-linecap="round" stroke-width="22" opacity=".7"><path d="M40 340a260 260 0 0 1 520 0" stroke="#ff9f8f"/><path d="M66 340a234 234 0 0 1 468 0" stroke="#ffd36b"/><path d="M92 340a208 208 0 0 1 416 0" stroke="#9fe3b2"/><path d="M118 340a182 182 0 0 1 364 0" stroke="#9ccdf2"/><path d="M144 340a156 156 0 0 1 312 0" stroke="#c9b6f2"/></g></svg>';
  $('#page').innerHTML = `<div class="au2">${reg ? sndBtn() : ''}
   <section class="au2-l" aria-hidden="false"><div class="au2-top"><span class="au2-badge">${ic('heart', 15)} Built for calm learning</span>
     <h2 class="au2-h"><span>Learn calmly.</span><span>Grow every day.</span></h2></div>
     ${rb}<div class="au2-hill"></div>${LOGO_SRC ? `<img class="au2-logo" src="${LOGO_SRC}" alt="LahLahLearn" draggable="false">` : ''}<div class="au2-fox">${mtImg('hello')}</div></section>
   <section class="au2-r"><div class="au2-card">
    ${mkSeg(
      'aseg',
      [
        ['login', 'Log in'],
        ['register', 'Register'],
      ],
      reg ? 'register' : 'login',
    )}
    <div class="au2-hd"><h1>${reg ? 'Create your account' : 'Welcome back!'}</h1><p>${reg ? 'Free to start. About three minutes in 4 short steps.' : has ? 'Continue where ' + esc(P.name) + ' left off.' : 'Log in to continue.'}</p></div>
    ${
      reg
        ? `<ol class="au2-steps" aria-label="How set-up works"><li class="on" aria-current="step"><i>1</i><span>Account</span></li><li><i>2</i><span>Your child</span></li><li><i>3</i><span>How they learn</span></li><li><i>4</i><span>Colours and sound</span></li></ol>
    <div class="au2-now"><b>Step 1 of 4: your parent account</b><span>This account is for you, the grown-up. Your child never needs an email or password.</span></div>`
        : ''
    }
    <label class="au2-f"><span>${reg ? 'Your email' : 'Email'}${reg ? '<small>We send a 6-digit code to check it. You also log in with it.</small>' : ''}</span><input class="au2-in" id="aEm" type="email" inputmode="email" autocomplete="email" placeholder="name@example.com" aria-label="Email address" aria-describedby="aEmErr"></label><p class="em-err" id="aEmErr" role="alert" hidden></p>
    ${reg ? `<div class="au2-agree"><b class="au2-agh">Before you start</b><label class="au2-ck"><input type="checkbox" id="aOk" aria-describedby="aOkErr"><span>I am the child&rsquo;s parent or legal guardian, I am 18 or older, and I agree to the <a href="terms/" target="_blank" rel="noopener">Terms of Service</a> and <a href="privacy/" target="_blank" rel="noopener">Privacy Policy</a>, including how my child&rsquo;s data is used.</span></label></div><p class="em-err" id="aOkErr" role="alert" hidden></p>` : ''}
    <button class="au2-go" id="aGo" type="button"><span>${reg ? 'Create account' : has ? 'Continue as ' + esc(P.name) : 'Log in'}</span>${ic('arrow', 18)}</button>
    <p class="au2-note">${reg ? 'Next: your child&rsquo;s name and age. You can add up to 2 more children later.' : 'Sign in with your email and password.'}</p>
    <p class="au2-sw">${reg ? 'Already have an account? ' : 'New here? '}<a href="#auth-${reg ? 'login' : 'register'}" id="aSw">${reg ? 'Log in' : 'Create account'}</a></p>
   </div></section></div>`;
  if (reg) sndBind();
  const sg = $('#aseg');
  segPill(sg);
  $$('button', sg).forEach(b => (b.onclick = () => go('auth-' + b.dataset.k)));
  $('#aSw').onclick = e => {
    e.preventDefault();
    go('auth-' + (reg ? 'login' : 'register'));
  };
  const proceed = async m => {
    if (reg && !consentOk()) return;
    let em = ($('#aEm').value || '').trim();
    if (m === 'email') {
      em = await emailGate($('#aEm'), $('#aEmErr'), $('#aGo'));
      if (!em) return;
      if (!reg && has) {
        const stored = (lsGet('ll.email') || '').trim().toLowerCase();
        if (stored && em.toLowerCase() !== stored) {
          $('#aEm').setAttribute('aria-invalid', 'true');
          $('#aEmErr').hidden = false;
          $('#aEmErr').textContent =
            'This email does not match the account on this device. Please use the email you registered with, or create a new account.';
          $('#aEm').focus();
          return;
        }
      }
    }
    if (em) lsSet('ll.email', em);
    if (m) lsSet('ll.am', m);
    if (reg || !has) {
      OB.start(null);
      return;
    }
    const L = loginLoad(tr('Welcome back!'));
    setSession(true);
    lsSet('ll1.session', '1');
    applyA11y();
    go(KIDS && KIDS.list.length > 1 ? 'who' : 'dashboard');
    L.close();
  };
  $('#aGo').onclick = () => proceed('email');
  $$('[data-am]').forEach(b => (b.onclick = () => proceed(b.dataset.am)));
  $('#aEm').addEventListener('keydown', e => {
    if (e.key === 'Enter') proceed('email');
  });
  {
    const ck = $('#aOk');
    if (ck)
      ck.onchange = () => {
        const e = $('#aOkErr');
        if (e) e.hidden = true;
      };
  }
  $('#aEm').addEventListener('input', () => {
    $('#aEmErr').hidden = true;
    $('#aEm').removeAttribute('aria-invalid');
  });
  if (CLOUD.on && CLOUD.sb) cloudAuthUI(reg);
}

/* email check: strict format, common typos, throwaway domains, and a live DNS lookup that the domain can receive mail */
const EM_TYPO = {
  'gmial.com': 'gmail.com',
  'gmai.com': 'gmail.com',
  'gmal.com': 'gmail.com',
  'gamil.com': 'gmail.com',
  'gnail.com': 'gmail.com',
  'gmail.co': 'gmail.com',
  'gmail.con': 'gmail.com',
  'gmail.cm': 'gmail.com',
  'gmaill.com': 'gmail.com',
  'hotmial.com': 'hotmail.com',
  'hotmai.com': 'hotmail.com',
  'hotmail.co': 'hotmail.com',
  'hotmail.con': 'hotmail.com',
  'yahooo.com': 'yahoo.com',
  'yaho.com': 'yahoo.com',
  'yahoo.co': 'yahoo.com',
  'yahoo.con': 'yahoo.com',
  'outlok.com': 'outlook.com',
  'outlook.co': 'outlook.com',
  'outlook.con': 'outlook.com',
  'iclod.com': 'icloud.com',
  'icloud.co': 'icloud.com',
  'icloud.con': 'icloud.com',
  'live.co': 'live.com',
};

const EM_TEMP = [
  'mailinator.com',
  '10minutemail.com',
  'guerrillamail.com',
  'guerrillamail.net',
  'tempmail.com',
  'temp-mail.org',
  'tempmail.net',
  'yopmail.com',
  'trashmail.com',
  'getnada.com',
  'sharklasers.com',
  'throwawaymail.com',
  'fakeinbox.com',
  'dispostable.com',
  'maildrop.cc',
  'mintemail.com',
  'emailondeck.com',
  'moakt.com',
  'tempail.com',
  'mohmal.com',
];

const EM_FAKE = [
  'example.com',
  'example.org',
  'example.net',
  'test.com',
  'email.com',
  'domain.com',
  'abc.com',
  'xyz.com',
  'mail.com.my.test',
];

const EM_CACHE = {};

async function emailCheck(raw) {
  const em = (raw || '').trim();
  if (!em) return { ok: false, msg: 'Please type your email address.' };
  if (
    !/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@([A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/.test(em) ||
    /\.\.|^\.|\.@/.test(em) ||
    em.split('@')[0].length > 64
  )
    return { ok: false, msg: 'That does not look like an email address. Check for spaces or missing parts, like name@gmail.com.' };
  const [u, d0] = em.split('@'),
    d = d0.toLowerCase();
  if (EM_TYPO[d]) return { ok: false, msg: 'Did you mean ' + u + '@' + EM_TYPO[d] + '?', fix: u + '@' + EM_TYPO[d] };
  if (EM_FAKE.includes(d)) return { ok: false, msg: 'That is an example address. Please use your real email.' };
  if (EM_TEMP.includes(d)) return { ok: false, msg: 'Please use a permanent email, not a temporary one.' };
  if (EM_CACHE[d]) return EM_CACHE[d];
  const q = async t => {
    const ac = new AbortController(),
      tm = setTimeout(() => ac.abort(), 4500);
    try {
      const r = await fetch('https://dns.google/resolve?name=' + encodeURIComponent(d) + '&type=' + t, {
        signal: ac.signal,
        headers: { accept: 'application/dns-json' },
      });
      return await r.json();
    } finally {
      clearTimeout(tm);
    }
  };
  try {
    const mx = await q('MX');
    if (mx.Status === 3)
      return (EM_CACHE[d] = { ok: false, msg: 'The part after @ (' + d + ') does not exist. Please check the spelling.' });
    const hasMx = (mx.Answer || []).some(a => a.type === 15 && !/^0 \.$/.test(a.data));
    if (!hasMx) {
      const a = await q('A');
      if (!(a.Answer || []).length) return (EM_CACHE[d] = { ok: false, msg: d + ' cannot receive email. Please check the address.' });
    }
    return (EM_CACHE[d] = { ok: true, checked: true });
  } catch (e) {
    return { ok: true, checked: false };
  }
}

export async function emailGate(input, errEl, btn) {
  const prev = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<span>Checking email…</span>';
  }
  const r = await emailCheck(input.value);
  if (btn) {
    btn.disabled = false;
    btn.innerHTML = prev;
  }
  if (r.ok) {
    if (errEl) errEl.hidden = true;
    input.removeAttribute('aria-invalid');
    return input.value.trim();
  }
  input.setAttribute('aria-invalid', 'true');
  if (errEl) {
    errEl.hidden = false;
    errEl.innerHTML = esc(r.msg) + (r.fix ? ' <button type="button" class="em-fix">Use ' + esc(r.fix) + '</button>' : '');
    const f = errEl.querySelector('.em-fix');
    if (f)
      f.onclick = () => {
        input.value = r.fix;
        errEl.hidden = true;
        input.removeAttribute('aria-invalid');
        input.focus();
      };
  } else toast(r.msg);
  input.focus();
  return null;
}

export function init() {
  R.auth = pageAuth;
}
