import { emailGate } from '../account/sign-in.js';
import { CLOUD, cloudLive } from '../cloud/client.js';
import { $, $$, esc, lsGet, lsSet, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { careNext, chrome, go, setCareNext } from '../core/router.js';
import { R, cur, teardowns } from '../core/routes.js';
import { G, P, UID } from '../core/state.js';
import { tr } from '../i18n/translate.js';
import { guideSync } from '../motion/primitives.js';

/* ===== Parent portal: PIN-protected Care Circle, roles, strengths, weekly report, therapist visits ===== */
const PORTAL_KEY = 'll.portal';

export const ROLES = [
  ['parent', 'Parent or carer', 'user'],
  ['teacher', 'Teacher', 'book'],
  ['therapist', 'Therapist', 'care'],
];

export const portalGet = () => {
  try {
    return JSON.parse(lsGet(PORTAL_KEY) || 'null') || { acc: [] };
  } catch (e) {
    return { acc: [] };
  }
};

export const portalSet = p => lsSet(PORTAL_KEY, JSON.stringify(p));

export async function pinHash(pin, salt) {
  try {
    if (crypto && crypto.subtle) {
      const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin));
      return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
    }
  } catch (e) {}
  let h = 2166136261;
  const s = salt + ':' + pin;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'f' + (h >>> 0).toString(16);
}

export const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => x.toString(36)[0]).join('');

export const recCode = () => {
  const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: 8 }, () => a[Math.floor(Math.random() * a.length)]).join('');
};

export let CU = null;

export let careTab = 'overview';

const CTRY = { n: 0, until: 0 };

export const careUser = () => {
  if (CLOUD.readonly && CU) return CU;
  if (CU && Date.now() < CU.until) {
    CU.until = Date.now() + 15 * 60000;
    return CU;
  }
  CU = null;
  return null;
};

function cuCloud() {
  if (cloudLive() && !CLOUD.readonly && CU && CLOUD.user) {
    CU.id = CLOUD.user.id;
    CU.role = 'parent';
    CU.email = CLOUD.user.email || CU.email;
  }
}

export function careLock() {
  if (CLOUD.readonly) {
    go('helping');
    return;
  }
  CU = null;
  if (cur === 'care') R.care();
  try {
    guideSync();
  } catch (e) {}
}

/* Cloud: the parent's PIN (salted hash only) is kept in care_pins so the same PIN works on any device. */
function cloudPinSave(a) {
  if (!cloudLive() || CLOUD.readonly || !CLOUD.user || !a) return;
  const row = { user_id: CLOUD.user.id, family_id: UID, name: a.name || '', salt: a.salt, h: a.h, rs: a.rs || null, rh: a.rh || null };
  const go1 = n =>
    CLOUD.sb
      .from('care_pins')
      .upsert(row, { onConflict: 'user_id,family_id' })
      .then(r => {
        if (r.error) {
          console.warn('pin save', r.error.message);
          if (n < 2) setTimeout(() => go1(n + 1), 1500 * (n + 1));
          else toast(tr('Your PIN is saved on this device, but could not be saved to your account yet.'));
        } else pinFetched = CLOUD.user.id + ':' + UID;
      });
  go1(0);
}

/* pinFetched = "<user>:<family>" once the saved PIN has been looked up; reset on sign-out. */
export let pinFetched = '';

export let pinLoading = null;

export function careGate() {
  if (careUser()) return true;
  const pt = portalGet(),
    has = pt.acc.length > 0;
  const key = CLOUD.user ? CLOUD.user.id + ':' + UID : '';
  if (cloudLive() && !CLOUD.readonly && CLOUD.user && pinFetched !== key) {
    if (!pinLoading)
      pinLoading = CLOUD.sb
        .from('care_pins')
        .select('name,salt,h,rs,rh')
        .eq('user_id', CLOUD.user.id)
        .eq('family_id', UID)
        .maybeSingle()
        .then(r => {
          pinFetched = key;
          pinLoading = null;
          const d = r.data;
          if (r.error) console.warn('pin load', r.error.message);
          else if (d) {
            const p = portalGet(),
              me = p.acc[0];
            if (!me || me.h !== d.h || me.salt !== d.salt) {
              p.acc = [
                {
                  id: CLOUD.user.id,
                  name: d.name || 'Parent',
                  role: 'parent',
                  email: CLOUD.user.email || '',
                  salt: d.salt,
                  h: d.h,
                  rs: d.rs,
                  rh: d.rh,
                  slots: [],
                },
              ].concat(p.acc.filter(a => a.role !== 'parent'));
              portalSet(p);
            }
          } else if (portalGet().acc.length) cloudPinSave(portalGet().acc[0]);
        })
        .catch(() => {
          pinFetched = key;
          pinLoading = null;
        })
        .then(() => {
          if ($('#page').dataset.r === 'care' && !careUser()) R.care();
        });
    $('#page').innerHTML =
      `<div class="gr-sec" style="max-width:420px;margin:40px auto;width:100%;text-align:center"><div class="cg-lock" aria-hidden="true">${ic('lock', 34)}</div><h3>Opening the Care Circle</h3><p class="muted" aria-live="polite">Checking your parent portal...</p></div>`;
    return false;
  }
  const body = has
    ? `<div class="gr-sec" style="max-width:460px;margin:0 auto;width:100%;text-align:center"><div class="cg-lock" aria-hidden="true">${ic('lock', 34)}</div><h3>Who is looking?</h3><p class="muted">The Care Circle is for parents, teachers and therapists. Enter your PIN.</p>
     <div class="cg-who" id="cgw">${pt.acc.map((a, i) => `<button class="cg-a ${i === 0 ? 'on' : ''}" data-i="${i}"><span aria-hidden="true">${ic(ROLES.find(r => r[0] === a.role)[2], 20)}</span><b>${esc(a.name)}</b><small>${ROLES.find(r => r[0] === a.role)[1]}</small></button>`).join('')}</div>
     <div class="cg-dots" id="cgd" aria-live="polite"><i></i><i></i><i></i><i></i></div><div class="cg-pad" id="cgp">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => (k === '' ? '<i></i>' : `<button class="cg-k" data-k="${k}" aria-label="${k === '⌫' ? 'Delete' : k}">${k}</button>`)).join('')}</div>
     <p class="gr-tip" id="cgm" hidden></p><button class="btn ghost sm" id="cgf">I forgot my PIN</button></div>`
    : `<div class="gr-sec" style="max-width:520px;margin:0 auto;width:100%"><div class="cg-lock" aria-hidden="true" style="text-align:center">${ic('lock', 34)}</div><h3 style="text-align:center">Create your parent portal</h3><p class="muted" style="text-align:center">Only people with a PIN can open the Care Circle. Your child cannot.</p>
     <label class="stack" style="gap:4px"><b class="small">Your name</b><input class="in" id="cgn" autocomplete="off"></label>
     <div class="cg-who" id="cgr">${ROLES.map((r, i) => `<button class="cg-a ${i === 0 ? 'on' : ''}" data-r="${r[0]}"><span aria-hidden="true">${ic(r[2], 20)}</span><b>${r[1]}</b></button>`).join('')}</div>
     <label class="stack" style="gap:4px"><b class="small">Email (for weekly reports)</b><input class="in" id="cge" type="email" autocomplete="off" placeholder="name@example.com"></label>
     <div class="row" style="gap:10px"><label class="stack" style="gap:4px;flex:1"><b class="small">4-digit PIN</b><input class="in" id="cgp1" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password"></label><label class="stack" style="gap:4px;flex:1"><b class="small">Repeat PIN</b><input class="in" id="cgp2" type="password" inputmode="numeric" maxlength="4" autocomplete="new-password"></label></div>
     <p class="gr-tip" id="cgm" hidden></p><button class="btn pri lg" id="cgc">Create account ${ic('arrow', 18)}</button>${careNext === 'dashboard' ? '<button class="btn ghost" id="cgskip">Skip for now</button>' : ''}</div>`;
  $('#page').innerHTML =
    `<div class="wrap stack" style="gap:18px;max-width:720px"><div class="row"><button class="btn sm ghost" data-go="dashboard"><span style="display:inline-flex;transform:rotate(180deg)">${ic('arrow', 15)}</span> Back to ${esc(P.name)}'s page</button></div>${body}</div>`;
  const msg = (t, ok) => {
    const m = $('#cgm');
    m.hidden = false;
    m.className = 'gr-tip' + (ok ? ' ok' : '');
    m.textContent = t;
  };
  if (!has && cloudLive() && !CLOUD.readonly) {
    const r = $('#cgr'),
      e = $('#cge');
    if (r) r.hidden = true;
    if (e) {
      e.value = (CLOUD.user && CLOUD.user.email) || '';
      e.closest('label').hidden = true;
    }
    const t = $('.gr-sec h3');
    if (t) t.textContent = tr('Set a PIN for this device');
    const q = $('.gr-sec p.muted');
    if (q) q.textContent = tr('You are signed in. A PIN keeps the Care Circle closed when your child uses this device.');
  }
  if (!has) {
    let role = 'parent';
    const sk = $('#cgskip');
    if (sk)
      sk.onclick = () => {
        setCareNext('');
        go('dashboard');
      };
    $$('#cgr .cg-a').forEach(
      b =>
        (b.onclick = () => {
          role = b.dataset.r;
          $$('#cgr .cg-a').forEach(x => x.classList.toggle('on', x === b));
        }),
    );
    $('#cgc').onclick = async () => {
      const n = $('#cgn').value.trim(),
        e = $('#cge').value.trim(),
        p1 = $('#cgp1').value,
        p2 = $('#cgp2').value;
      if (!n) return msg('Please add your name.');
      if (e && !(await emailGate($('#cge'), null, $('#cgc')))) return msg('Please check the email address, or leave it empty.');
      if (!/^\d{4}$/.test(p1)) return msg('The PIN needs 4 numbers.');
      if (p1 !== p2) return msg('The PINs do not match.');
      const salt = rnd(8),
        h = await pinHash(p1, salt),
        code = recCode(),
        rs = rnd(8),
        rh = await pinHash(code, rs);
      const pt2 = portalGet();
      pt2.acc.push({ id: rnd(6), name: n, role, email: e, salt, h, rs, rh, slots: [] });
      portalSet(pt2);
      cloudPinSave(pt2.acc[0]);
      const acc = pt2.acc[0];
      CU = { id: acc.id, name: acc.name, role: acc.role, email: e, until: Date.now() + 15 * 60000 };
      cuCloud();
      if (cloudLive() && !CLOUD.readonly)
        CLOUD.sb
          .from('family_members')
          .update({ display_name: n })
          .eq('family_id', UID)
          .eq('user_id', CLOUD.user.id)
          .then(() => {
            CLOUD.careAt = 0;
          });
      if (e) {
        G.rep = G.rep || {};
        G.rep.email = e;
        save();
      }
      $('#page').innerHTML =
        `<div class="wrap" style="max-width:520px"><div class="gr-sec" style="text-align:center"><div class="cg-lock">✅</div><h3>Your portal is ready</h3><p>Write down this recovery code. You will need it if you forget your PIN. It is shown only once.</p><div class="cg-code" data-notr>${code}</div><button class="btn pri lg" id="cgok">I saved it ${ic('arrow', 18)}</button></div></div>`;
      $('#cgok').onclick = () => {
        careTab = role === 'therapist' ? 'strengths' : 'overview';
        if (careNext === 'dashboard') {
          setCareNext('');
          CU = null;
          go('dashboard');
          return;
        }
        if (careNext) {
          const n = careNext;
          setCareNext('');
          go(n);
          return;
        }
        R.care();
      };
    };
    return false;
  }
  let sel = 0,
    pin = '';
  const dots = () => {
    $$('#cgd i').forEach((d, i) => d.classList.toggle('on', i < pin.length));
  };
  const unlocked = a => {
    CU = { id: a.id, name: a.name, role: a.role, email: a.email, until: Date.now() + 15 * 60000 };
    cuCloud();
    careTab = a.role === 'therapist' ? 'strengths' : 'overview';
    try {
      chrome();
    } catch (e) {}
    try {
      guideSync();
    } catch (e) {}
    if (careNext && careNext !== 'dashboard') {
      const n = careNext;
      setCareNext('');
      go(n);
      return;
    }
    R.care();
  };
  const tryPin = async () => {
    const now = Date.now();
    if (now < CTRY.until) {
      pin = '';
      dots();
      return msg('Too many tries. Please wait ' + Math.ceil((CTRY.until - now) / 1000) + ' seconds.');
    }
    const a = pt.acc[sel],
      h = await pinHash(pin, a.salt);
    if (h === a.h) {
      CTRY.n = 0;
      unlocked(a);
    } else {
      CTRY.n++;
      pin = '';
      dots();
      if (CTRY.n >= 5) {
        CTRY.until = Date.now() + 60000;
        CTRY.n = 0;
        msg('Too many tries. Locked for 1 minute.');
      } else msg('That PIN is not right. Try again.');
    }
  };
  const press = k => {
    if (k === '⌫') pin = pin.slice(0, -1);
    else if (pin.length < 4) pin += k;
    dots();
    if (pin.length === 4) tryPin();
  };
  $$('#cgw .cg-a').forEach(
    b =>
      (b.onclick = () => {
        sel = +b.dataset.i;
        pin = '';
        dots();
        $$('#cgw .cg-a').forEach(x => x.classList.toggle('on', x === b));
      }),
  );
  $$('.cg-k').forEach(b => (b.onclick = () => press(b.dataset.k)));
  const kd = e => {
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') press('⌫');
  };
  addEventListener('keydown', kd);
  teardowns.push(() => removeEventListener('keydown', kd));
  $('#cgf').onclick = () => {
    $('#cgp').parentElement.insertAdjacentHTML(
      'beforeend',
      `<div class="stack" style="gap:8px;margin-top:10px"><input class="in" id="rcc" maxlength="8" placeholder="Recovery code" autocomplete="off"><input class="in" id="rcp" type="password" inputmode="numeric" maxlength="4" placeholder="New 4-digit PIN"><button class="btn pri" id="rcg">Set new PIN</button></div>`,
    );
    $('#cgf').remove();
    $('#rcg').onclick = async () => {
      const a = pt.acc[sel],
        c = $('#rcc').value.trim().toUpperCase(),
        np = $('#rcp').value;
      if (!/^\d{4}$/.test(np)) return msg('The new PIN needs 4 numbers.');
      if ((await pinHash(c, a.rs)) !== a.rh) return msg('That recovery code is not right.');
      const pt2 = portalGet(),
        b = pt2.acc.find(x => x.id === a.id);
      b.salt = rnd(8);
      b.h = await pinHash(np, b.salt);
      portalSet(pt2);
      if (pt2.acc[0] === b) cloudPinSave(b);
      unlocked(b);
    };
  };
  return false;
}

export function set_CU(value) {
  return (CU = value);
}
export function setCareTab(value) {
  return (careTab = value);
}
export function setPinFetched(value) {
  return (pinFetched = value);
}
export function setPinLoading(value) {
  return (pinLoading = value);
}
