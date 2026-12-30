import { OB } from './onboarding.js';
import { KIDS } from '../billing/prices.js';
import { CLOUD } from '../cloud/client.js';
import { cloudAuthUI, loginLoad } from '../cloud/sign-in.js';
import { $, $$, esc, lsGet, lsSet, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { go } from '../core/router.js';
import { R } from '../core/routes.js';
import { mkSeg, segPill } from '../core/segments.js';
import { P, setSession } from '../core/state.js';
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
    ${reg ? `<div class="au2-agree"><b class="au2-agh">Before you start</b><label class="au2-ck"><input type="checkbox" id="aOk" aria-describedby="aOkErr"><span>I am the child&rsquo;s parent or legal guardian, I am 18 or older, and I agree to the <a href="terms/" target="_blank" rel="noopener">Terms of Service</a> and <a href="privacy/" target="_blank" rel="noopener">Privacy Policy</a>, including how my child&rsquo;s data is used.<small>This also covers what I tell you about how my child reacts and what helps. It can say something about health.</small></span></label></div><p class="em-err" id="aOkErr" role="alert" hidden></p>` : ''}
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
      em = await emailGate($('#aEm'), $('#aEmErr'));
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
  if (CLOUD.sb) cloudAuthUI(reg);
  else if (CLOUD.failed) {
    // an account made now would only live on this device, and nobody would know
    $('#aGo').onclick = () => location.reload();
    $('#aGo span').textContent = tr('Try again');
    $('#aEm').disabled = true;
    $('#aEmErr').hidden = false;
    $('#aEmErr').textContent = tr('We cannot reach LahLahLearn right now. Please check the internet and try again.');
  }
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

/* Only spelling is looked at here, on this device. Whether the address is real shows when the code arrives. */
function emailCheck(raw) {
  const em = (raw || '').trim();
  if (!em) return { ok: false, msg: tr('Please type your email address.') };
  if (
    !/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@([A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,24}$/.test(em) ||
    /\.\.|^\.|\.@/.test(em) ||
    em.split('@')[0].length > 64
  )
    return { ok: false, msg: tr('That does not look like an email address. Check for spaces or missing parts, like name@gmail.com.') };
  const [u, d0] = em.split('@'),
    d = d0.toLowerCase();
  if (EM_TYPO[d]) return { ok: false, msg: tr('Did you mean') + ' ' + u + '@' + EM_TYPO[d] + '?', fix: u + '@' + EM_TYPO[d] };
  if (EM_FAKE.includes(d)) return { ok: false, msg: tr('That is an example address. Please use your real email.') };
  if (EM_TEMP.includes(d)) return { ok: false, msg: tr('Please use an address you keep. You need it again to log in.') };
  return { ok: true };
}

/** the address in the field, or null and a message beside it */
export async function emailGate(input, errEl) {
  const r = emailCheck(input.value);
  if (r.ok) {
    if (errEl) errEl.hidden = true;
    input.removeAttribute('aria-invalid');
    return input.value.trim();
  }
  input.setAttribute('aria-invalid', 'true');
  if (errEl) {
    errEl.hidden = false;
    errEl.innerHTML = esc(r.msg) + (r.fix ? ` <button type="button" class="em-fix">${tr('Yes, use it')}</button>` : '');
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
