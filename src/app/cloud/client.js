import { lsGet, lsSet } from '../core/dom.js';
import { P, mode } from '../core/state.js';

export let CFG, CLOUD;

export const cloudLive = () => CLOUD.on && !!CLOUD.sb && !!CLOUD.user && mode === 'cloud';

/* the Supabase client is fetched only when the app is connected to a project */
const cloudLib = () => import('@supabase/supabase-js');

export function cloudInit() {
  if (!CLOUD.on) return Promise.resolve(false);
  if (CLOUD.ready) return CLOUD.ready;
  return (CLOUD.ready = (async () => {
    try {
      const lib = await cloudLib();
      CLOUD.sb = lib.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storageKey: 'lll.auth' },
      });
      const { data } = await CLOUD.sb.auth.getSession();
      CLOUD.user = data && data.session ? data.session.user : null;
      document.body.classList.add('cloud');
      return true;
    } catch (e) {
      console.warn('Cloud is off:', e);
      CLOUD.on = false;
      return false;
    }
  })());
}

/* a co-parent may also own an empty family of their own: use the one with children first */
export function famPick(ms) {
  const ps = (ms || []).filter(m => m.role === 'parent');
  return ps.find(m => m.children && m.children.length) || ps[0] || null;
}

export async function cloudContext() {
  const { data, error } = await CLOUD.sb.rpc('my_context');
  if (error) throw error;
  CLOUD.ctx = data;
  lsSet('lll.ctx', JSON.stringify(data));
  CLOUD.fam = famPick(data.memberships);
  return data;
}

export const cloudHelps = () => ((CLOUD.ctx && CLOUD.ctx.memberships) || []).filter(m => m.role !== 'parent');

/* School staff, teachers and therapists use the app without a child of their own.
   'lll.as' is the page they chose before logging in: 'school' or 'chat'. */
export const cloudWorks = () =>
  !!(CLOUD.ctx && ((CLOUD.ctx.schools || []).length || CLOUD.ctx.therapist)) || ['school', 'chat'].includes(lsGet('lll.as'));

/* where such an account starts */
export const cloudWorkHome = () => {
  const as = lsGet('lll.as');
  if (['school', 'chat'].includes(as)) return as;
  return cloudHelps().length ? 'helping' : CLOUD.ctx && CLOUD.ctx.therapist ? 'chat' : 'school';
};

export function cloudApplyPlan() {
  const f = CLOUD.fam;
  if (!f || !P || CLOUD.readonly) return;
  const live = ['active', 'trialing', 'past_due'].includes(f.plan_status) && f.has_subscription;
  P.plan = f.plan === 'free' ? 'free' : f.plan === 'learn' ? 'learn' : 'family';
  if (P.plan === 'learn') P.addons = Object.assign({}, f.features || {});
  const end = f.trial_ends_at ? Date.parse(f.trial_ends_at) : 0;
  P.trial = !live && end > Date.now() ? { start: Date.parse(f.trial_started_at) || Date.now(), end, keep: false } : null;
  if (live) delete P.trialEnded;
}

export const cloudStrip = p => {
  const o = JSON.parse(JSON.stringify(p || {}));
  ['plan', 'trial', 'trialEnded', 'billCycle'].forEach(k => delete o[k]);
  return o;
};

export const cloudStripG = g => {
  const o = JSON.parse(JSON.stringify(g || {}));
  delete o.appts;
  delete o.notes;
  return o;
};

export function init() {
  /* ===================== Cloud (Supabase) =====================
   Switched off until assets/config.js has supabaseUrl + supabaseAnonKey. When on:
   - parents sign in with an emailed code (or Google if enabled); one account per family
   - everything the app already saves through DB.doc(...) goes to Postgres instead, with this device kept as an offline copy
   - teachers and therapists invited to a Care Circle open it on their own device (read-only progress, shared notes, check-ups)
   - the plan (free / 7-day trial / Family) comes from the server and Stripe */
  CFG = window.LLL_CONFIG || {};
  CLOUD = {
    on: !!(CFG.supabaseUrl && CFG.supabaseAnonKey),
    sb: null,
    user: null,
    ctx: null,
    fam: null,
    ready: null,
    readonly: false,
    view: null,
    care: null,
    careAt: 0,
    careTok: 0,
    known: new Set(),
    pending: null,
    helperOnly: false,
  };
}
