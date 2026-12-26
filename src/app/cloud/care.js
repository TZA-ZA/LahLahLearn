import { set_KIDS } from '../billing/prices.js';
import { careDraw } from '../care/overview.js';
import { CU, portalGet, setCareTab, set_CU } from '../care/portal.js';
import { CLOUD, cloudApplyPlan, cloudHelps, cloudLive } from './client.js';
import { cloudAfterLogin, cloudSignOut } from './sign-in.js';
import { cloudDB, cloudUseFamily, cthrow } from './storage.js';
import { $, $$, esc, lsDel, lsGet, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { flush, loadAll, normG } from '../core/progress.js';
import { go } from '../core/router.js';
import { R, cur } from '../core/routes.js';
import { G, P, UID, setMode, setSession, set_DB, set_G, set_P, set_UID } from '../core/state.js';
import { kidMeta } from '../family/children.js';
import { noGuess } from '../family/ways.js';
import { tr } from '../i18n/translate.js';

/* ---- Care Circle data */
export async function cloudCareLoad() {
  if (!cloudLive() || !P || !UID) return;
  const sb = CLOUD.sb,
    fid = UID,
    cid = P.kid,
    parent = !CLOUD.readonly;
  const [fam, mem, inv, ap, nt] = await Promise.all([
    sb.from('families').select('owner_id').eq('id', fid).single(),
    sb.from('family_members').select('user_id,role,display_name,email,availability').eq('family_id', fid).order('created_at'),
    parent
      ? sb.from('invites').select('id,email,name,role,token,expires_at').eq('family_id', fid).is('accepted_at', null).order('created_at')
      : Promise.resolve({ data: [] }),
    sb.from('appointments').select('*').eq('family_id', fid).eq('child_id', cid).eq('status', 'booked').order('starts_at'),
    sb.from('shared_notes').select('body').eq('child_id', cid).maybeSingle(),
  ]);
  [mem, ap].forEach(cthrow);
  CLOUD.care = {
    owner: fam.data && fam.data.owner_id,
    members: mem.data || [],
    invites: (inv.data || []).filter(i => Date.parse(i.expires_at) > Date.now()),
    appts: (ap.data || []).map(a => ({
      id: a.id,
      when: Date.parse(a.starts_at),
      who: a.therapist_name,
      accId: a.therapist_user_id || '',
      mode: a.mode === 'person' ? 'in' : 'online',
      note: a.note,
      by: a.booked_by_name,
    })),
    notes: nt.data ? nt.data.body : '',
  };
  G.appts = CLOUD.care.appts;
  G.notes = CLOUD.care.notes;
  CLOUD.careAt = Date.now();
}

export const cloudCare = () => cloudLive();

export function careAcc() {
  if (!cloudCare()) return portalGet();
  const C = CLOUD.care || { owner: null, members: [], invites: [] },
    ow = C.owner,
    me = CLOUD.user.id;
  return {
    acc: C.members.map(m => ({
      id: m.user_id,
      name: m.display_name || (m.email || '').split('@')[0] || tr('Member'),
      role: m.role,
      email: m.email || '',
      slots: m.availability || [],
      owner: m.user_id === ow,
      me: m.user_id === me,
    })),
    invites: C.invites,
  };
}

export async function cloudRefreshCare() {
  CLOUD.careAt = 0;
  try {
    await cloudCareLoad();
  } catch (e) {}
  if (cur === 'care') careDraw();
}

let cNoteT = 0;

export function cloudNotesSave(body) {
  clearTimeout(cNoteT);
  cNoteT = setTimeout(async () => {
    try {
      cthrow(
        await CLOUD.sb
          .from('shared_notes')
          .upsert(
            { child_id: P.kid, family_id: UID, body: String(body).slice(0, 8000), updated_by: CLOUD.user.id },
            { onConflict: 'child_id' },
          ),
      );
      if (CLOUD.care) CLOUD.care.notes = body;
    } catch (e) {
      toast(tr('Notes could not be saved. Check your connection.'));
    }
  }, 800);
}

export async function cloudInvoke(name, body) {
  const { data, error } = await CLOUD.sb.functions.invoke(name, { body });
  if (error) {
    let msg = '';
    try {
      msg = (await error.context.json()).error;
    } catch (e) {}
    throw new Error(msg || tr('Something went wrong. Please try again.'));
  }
  return data;
}

/* ---- teachers and therapists: children they support */
async function helperOpen(fid, cid) {
  const m = cloudHelps().find(x => x.family_id === fid);
  if (!m) return;
  if (CLOUD.fam && !CLOUD.readonly) {
    try {
      await flush();
    } catch (e) {}
  }
  const sb = CLOUD.sb,
    [c, pr] = await Promise.all([
      sb.from('children').select('id,profile').eq('id', cid).single(),
      sb.from('progress').select('data').eq('child_id', cid).maybeSingle(),
    ]);
  if (c.error || !c.data) {
    toast(tr('Could not open this child. Please try again.'));
    return;
  }
  CLOUD.readonly = true;
  CLOUD.view = { family_id: fid, child_id: cid, role: m.role };
  set_P(noGuess({ ...c.data.profile, kid: cid }));
  P.prefs = P.prefs || {};
  set_G(normG(pr.data ? pr.data.data : {}));
  set_KIDS({ active: cid, list: [kidMeta(P, G)] });
  set_UID(fid);
  set_DB(cloudDB());
  setMode('cloud');
  setSession(true);
  const me = CLOUD.user;
  set_CU({
    id: me.id,
    name: (lsGet('ll.email') || me.email || '').split('@')[0],
    role: m.role,
    email: me.email,
    until: Date.now() + 12 * 3600e3,
  });
  setCareTab(m.role === 'therapist' ? 'strengths' : 'overview');
  CLOUD.care = null;
  CLOUD.careAt = 0;
  try {
    await cloudCareLoad();
  } catch (e) {}
  const self = CLOUD.care && CLOUD.care.members.find(x => x.user_id === me.id);
  if (self && self.display_name) CU.name = self.display_name;
  go('care');
}

async function helperExit() {
  CLOUD.readonly = false;
  CLOUD.view = null;
  CLOUD.care = null;
  set_CU(null);
  if (CLOUD.fam) {
    cloudUseFamily();
    await loadAll();
    cloudApplyPlan();
    setSession(!!P);
    go('helping');
    return;
  }
  set_P(null);
  set_G(null);
  set_KIDS(null);
  setMode('local');
  set_DB(null);
  set_UID(null);
  setSession(true);
  go('helping');
}

function pageHelping() {
  if (!CLOUD.on || !CLOUD.user) {
    go('auth-login');
    return;
  }
  if (CLOUD.readonly) {
    helperExit();
    return;
  }
  const list = cloudHelps().flatMap(m =>
    (m.children || []).map(c => ({ fid: m.family_id, cid: c.id, name: c.name, role: m.role, family: m.family_name })),
  );
  const roleTxt = { teacher: tr('Teacher'), therapist: tr('Therapist') };
  $('#page').innerHTML = `<div class="wrap stack" style="gap:22px;max-width:760px;padding-top:12px">
    <div class="stack" style="gap:6px"><h1 style="margin:0">${tr('Children you support')}</h1><p class="muted" style="margin:0">${tr('Open a child to see their progress, shared notes and check-ups.')}</p></div>
    ${
      list.length
        ? `<div class="stack" style="gap:10px">${list.map(x => `<button class="card flat row" style="justify-content:space-between;text-align:left;padding:18px 20px" data-hk="${esc(x.fid)}|${esc(x.cid)}"><span class="stack" style="gap:2px"><b>${esc(x.name || tr('Child'))}</b><span class="muted small">${roleTxt[x.role] || esc(x.role)}</span></span>${ic('arrow', 18)}</button>`).join('')}</div>`
        : `<div class="card flat stack" style="gap:8px;padding:22px"><b>${tr('No children yet')}</b><p class="muted" style="margin:0">${tr('When a parent invites you to their Care Circle, open the link in the email and the child will appear here.')}</p></div>`
    }
    <div class="row" style="gap:10px">${CLOUD.fam ? `<button class="btn" data-go="dashboard">${tr('Back to my family')}</button>` : `<button class="btn" id="hlOwn">${tr('Add a child of my own')}</button>`}<button class="btn ghost" id="hlOut">${ic('out', 16)} ${tr('Log out')}</button></div></div>`;
  $$('[data-hk]').forEach(
    b =>
      (b.onclick = () => {
        const [f, c] = b.dataset.hk.split('|');
        helperOpen(f, c);
      }),
  );
  const own = $('#hlOwn');
  if (own)
    own.onclick = async () => {
      own.disabled = true;
      lsDel('lll.as');
      const r = await CLOUD.sb.rpc('ensure_family', { p_name: null, p_display_name: null });
      if (r.error) {
        own.disabled = false;
        toast(tr('Something went wrong. Please try again.'));
        return;
      }
      cloudAfterLogin({}).catch(() => toast(tr('Something went wrong. Please try again.')));
    };
  $('#hlOut').onclick = async () => {
    await cloudSignOut();
    go('welcome');
  };
}

export function init() {
  R.helping = pageHelping;
}
