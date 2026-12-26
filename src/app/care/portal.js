import { CLOUD, cloudLive } from '../cloud/client.js';
import { $, lsGet, lsSet, toast } from '../core/dom.js';
import { save } from '../core/progress.js';
import { careNext, chrome, go, setCareNext } from '../core/router.js';
import { R, cur } from '../core/routes.js';
import { G, UID } from '../core/state.js';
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

/** a short id */
export const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(x => (x % 36).toString(36)).join('');

export let CU = null;

export let careTab = 'overview';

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
    waitHere();
    return false;
  }
  waitHere();
  void import('../../features/care/door')
    .then(door => {
      if (cur !== 'care' || careUser()) return;
      if (has) door.enter({ accounts: pt.acc, mail: mailBack(), onOpen: unlocked, onChange: keepAcc });
      else
        door.setUp({
          cloud: cloudLive() && !CLOUD.readonly,
          name: (CLOUD.user && CLOUD.user.user_metadata && CLOUD.user.user_metadata.name) || '',
          onDone: a => firstAcc(a),
          onOpen: () => unlocked(portalGet().acc[0]),
          onSkip:
            careNext === 'dashboard'
              ? () => {
                  setCareNext('');
                  go('dashboard');
                }
              : undefined,
        });
    })
    .catch(e => {
      console.warn(e);
      if (cur === 'care')
        $('#page').innerHTML =
          `<div class="wrap"><div class="fx-note" role="alert"><b>${tr('This page could not load.')}</b><span>${tr('Check your internet connection, then try again.')}</span></div></div>`;
    });
  return false;
}

const waitHere = () => {
  $('#page').innerHTML =
    `<div class="wrap fx-wait" role="status" data-notr><i></i><i></i><i></i><span class="fx-sr">${tr('Loading')}</span></div>`;
};

/* A new PIN or a stronger hash of the same one. */
function keepAcc(a) {
  const p = portalGet(),
    i = p.acc.findIndex(x => x.id === a.id);
  if (i < 0) return;
  p.acc[i] = { ...p.acc[i], salt: a.salt, h: a.h };
  portalSet(p);
  if (!i) cloudPinSave(p.acc[0]);
}

function firstAcc(a) {
  const p = portalGet();
  p.acc.push({ id: rnd(8), email: (cloudLive() && CLOUD.user && CLOUD.user.email) || '', slots: [], ...a });
  portalSet(p);
  cloudPinSave(p.acc[0]);
  // where the weekly report goes
  const to = p.acc[p.acc.length - 1].email;
  if (to && G) {
    G.rep = { ...G.rep, email: to };
    save();
  }
  if (cloudLive() && !CLOUD.readonly)
    CLOUD.sb
      .from('family_members')
      .update({ display_name: a.name })
      .eq('family_id', UID)
      .eq('user_id', CLOUD.user.id)
      .then(() => {
        CLOUD.careAt = 0;
      });
}

/* Somebody who is signed in with an email can prove it again with a code. */
function mailBack() {
  if (!cloudLive() || CLOUD.readonly || !CLOUD.user || !CLOUD.user.email) return undefined;
  const email = CLOUD.user.email,
    [name, host] = email.split('@');
  return {
    to: name.slice(0, 1) + '***@' + host,
    send: async () => !(await CLOUD.sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } })).error,
    check: async token => !(await CLOUD.sb.auth.verifyOtp({ email, token, type: 'email' })).error,
  };
}

function unlocked(a) {
  CU = { id: a.id, name: a.name, role: a.role, email: a.email, until: Date.now() + 15 * 60000 };
  cuCloud();
  careTab = a.role === 'therapist' ? 'strengths' : 'overview';
  chrome();
  guideSync();
  const next = careNext;
  setCareNext('');
  if (next === 'dashboard') CU = null;
  // the same address again: the PIN page is taken down and the Care Circle drawn
  go(next || 'care');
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
