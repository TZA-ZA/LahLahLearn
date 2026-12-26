import { lsGet, lsSet } from '../core/dom.js';
import { P, mode } from '../core/state.js';

export let CFG, CLOUD;

export const cloudLive = () => CLOUD.on && !!CLOUD.sb && !!CLOUD.user && mode === 'cloud';

/* the Supabase client is fetched only when the app is connected to a project */
const cloudLib = () => import('@supabase/supabase-js');

/* A phone can say it is online while nothing gets through. Reading and saving give up after a while, and the copy on this
   device is used instead of a page that never opens. From then on nothing is asked until a small knock on the door is answered. */
let starting = true,
  away = false,
  knock = 0,
  back = [];
export const cloudAway = () => away;
export const cloudStarted = () => (starting = false);
const waitFor = ms => new Promise(r => setTimeout(r, ms, null));

const reachable = async () =>
  !CFG.supabaseUrl ||
  fetch(CFG.supabaseUrl.replace(/\/$/, '') + '/auth/v1/health', {
    headers: { apikey: CFG.supabaseAnonKey },
    cache: 'no-store',
    signal: 'timeout' in AbortSignal ? AbortSignal.timeout(4000) : undefined,
  }).then(
    () => true,
    () => false,
  );

function goAway() {
  if (away) return;
  away = true;
  if (CLOUD.sb) CLOUD.sb.auth.stopAutoRefresh();
  clearInterval(knock);
  knock = setInterval(comeBack, 8000);
  dispatchEvent(new Event('net:change'));
}

async function comeBack() {
  if (!away || !navigator.onLine || !(await reachable())) return;
  away = false;
  clearInterval(knock);
  back.splice(0).forEach(go => go());
  if (CLOUD.sb) CLOUD.sb.auth.startAutoRefresh();
  dispatchEvent(new Event('net:change'));
}

async function patient(input, init = {}) {
  const url = String(input && input.url ? input.url : input),
    ours = /\/(rest|auth)\/v1\//.test(url);
  if (away) {
    if (!/grant_type=refresh_token/.test(url)) throw new TypeError('Failed to fetch: no internet');
    /* renewing the login waits for the internet, so it is done the moment there is one */
    await new Promise(go => back.push(go));
  }
  const limit = ours && 'timeout' in AbortSignal ? AbortSignal.timeout(starting && lsGet('ll1.profile') ? 7000 : 25000) : null;
  const signal = init.signal && limit && AbortSignal.any ? AbortSignal.any([init.signal, limit]) : init.signal || limit,
    ask = () => fetch(input, signal ? { ...init, signal } : init);
  try {
    return await ask().catch(async e => {
      /* one lost request is common on a phone: reading is tried a second time */
      if ((init.method && init.method !== 'GET') || (signal && signal.aborted)) throw e;
      await waitFor(500);
      return ask();
    });
  } catch (e) {
    if (ours && !(init.signal && init.signal.aborted)) goAway();
    throw e;
  }
}

/* Without internet an old login cannot be renewed. The person is still the one who logged in on this device. */
const loginHere = () => {
  try {
    const s = JSON.parse(localStorage.getItem('lll.auth') || 'null');
    return s && s.refresh_token && s.user ? s : null;
  } catch (e) {
    return null;
  }
};
export function cloudInit() {
  if (!CLOUD.on) return Promise.resolve(false);
  if (CLOUD.ready) return CLOUD.ready;
  if (!navigator.onLine) goAway();
  return (CLOUD.ready = (async () => {
    try {
      const lib = await cloudLib();
      CLOUD.sb = lib.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce', storageKey: 'lll.auth' },
        global: { fetch: patient },
        db: { retry: false },
      });
      const auth = CLOUD.sb.auth,
        ask = auth.getSession.bind(auth),
        here = loginHere();
      /* every call asks for the login first; without internet the renewing would keep it waiting for half a minute */
      auth.getSession = () => (cloudAway() && loginHere() ? Promise.resolve({ data: { session: loginHere() }, error: null }) : ask());
      if (here && here.expires_at * 1000 < Date.now() + 60000 && !(await reachable())) goAway();
      const got = await Promise.race([auth.getSession(), waitFor(here ? 6000 : 20000)]);
      if (!got) goAway();
      const login = got && got.data && got.data.session;
      CLOUD.user = login ? login.user : here && cloudAway() ? here.user : null;
      auth.onAuthStateChange(ev => {
        if (ev === 'SIGNED_OUT' && CLOUD.user) dispatchEvent(new Event('login:over'));
      });
      document.body.classList.add('cloud');
      return true;
    } catch (e) {
      console.warn('Cloud is off:', e);
      CLOUD.on = false;
      CLOUD.failed = true;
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
  addEventListener('online', comeBack);
  addEventListener('offline', goAway);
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
