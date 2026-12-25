import { CLOUD, cloudAway, cloudLive, cloudStrip, cloudStripG } from './client.js';
import { lsDel, lsGet, lsSet } from '../core/dom.js';
import { G, P, UID, setMode, set_DB, set_UID } from '../core/state.js';
import { kidKey } from '../family/children.js';
import { LANG } from '../i18n/translate.js';
import { addTo, forget, received, send, wait, waitingKids, isWaiting } from '../../features/offline/keep';

/* ---- a child's profile ('p') and learning ('g') are kept on this device and in the account; see features/offline/keep.ts */
const strip = { p: cloudStrip, g: cloudStripG };

function localKid(id) {
  if (P && P.kid === id && !CLOUD.readonly) return { p: P, g: G };
  return cLocal(kidKey(id)) || {};
}

/* another device added something: put it into the running app and into the copy on this device */
function takeIn(id, part, before, both) {
  const all = localKid(id),
    now = all[part];
  if (!now) return;
  const mine = strip[part](now),
    next = addTo(part, before, mine, both);
  for (const k of Object.keys(mine)) if (!(k in next)) delete now[k];
  Object.assign(now, next);
  lsSet(kidKey(id), JSON.stringify(all));
  if (P && P.kid === id) lsSet(part === 'p' ? 'll1.profile' : 'll1.progress', JSON.stringify(now));
}

/* The account only says no for good when a rule or the shape of the data is broken. Anything else is tried again later. */
const refused = e => /^(42501|2[23]\w{3}|P0001)$/.test((e && e.code) || '');

async function sendPart(id, part, v) {
  const { data } = await CLOUD.sb.auth.getSession();
  if (!data.session) throw new Error('network: not logged in right now');
  const mine = strip[part](v);
  if (part === 'p') mine.kid = id;
  const both = await send(CLOUD.sb, UID, id, part, mine);
  if (both) takeIn(id, part, mine, both);
}

async function sendKid(id, v) {
  if (v.p) {
    await sendPart(id, 'p', v.p);
    CLOUD.known.add(id);
  }
  if (v.g) await sendPart(id, 'g', v.g);
}

/* ---- everything else: last value per path, retried when back online */
const CQ_KEY = 'lll.queue';

const cqGet = () => {
  try {
    return JSON.parse(lsGet(CQ_KEY) || '{}') || {};
  } catch (e) {
    return {};
  }
};

function cqPut(path, op, val) {
  const q = cqGet();
  q[path] = { op, val, t: Date.now() };
  lsSet(CQ_KEY, JSON.stringify(q));
}

let cqBusy = false;

async function cqFlush() {
  if (cqBusy || !cloudLive() || CLOUD.readonly || cloudAway()) return;
  const q = cqGet(),
    keys = Object.keys(q),
    kids = waitingKids();
  if (!keys.length && !kids.length) return;
  cqBusy = true;
  try {
    for (const id of kids) {
      const v = localKid(id);
      try {
        if (!v.p) forget(id);
        else await sendKid(id, { p: isWaiting(id, 'p') || !CLOUD.known.has(id) ? v.p : null, g: isWaiting(id, 'g') ? v.g : null });
      } catch (e) {
        if (!refused(e)) return;
        console.warn('The account refused a change:', e.message || e);
        forget(id);
      }
    }
    for (const k of keys) {
      const it = q[k];
      try {
        await cloudWrite(k, it.op, it.val);
        const q2 = cqGet();
        if (q2[k] && q2[k].t === it.t) {
          delete q2[k];
          lsSet(CQ_KEY, JSON.stringify(q2));
        }
      } catch (e) {
        if (!cloudNetErr(e)) {
          const q2 = cqGet();
          delete q2[k];
          lsSet(CQ_KEY, JSON.stringify(q2));
          console.warn('Dropped a change the server refused:', k, e);
        } else break;
      }
    }
  } finally {
    cqBusy = false;
    dispatchEvent(new Event('sync:change'));
  }
}

/* how many things on this device the account does not have yet */
export const cloudWaiting = () => waitingKids().length + Object.keys(cqGet()).length;
export const cloudSend = () => cqFlush();

const cloudNetErr = e => !e || (!e.code && /fetch|network|Failed|timeout|offline/i.test(String(e.message || e)));

export const cthrow = r => {
  if (r && r.error) throw r.error;
  return r;
};

/* ---- the DB adapter: same API the app already uses (doc(path).get/set/delete, collection('lb')) */
const cpath = path => {
  const m = path.match(/^data\/users\/[^/]+\/(.+)$/);
  if (m) return { kind: m[1] };
  const l = path.match(/^lb\/(.+)$/);
  return l ? { kind: 'lb', id: l[1] } : { kind: '?' };
};

const cLocal = k => {
  try {
    return JSON.parse(lsGet(k) || 'null');
  } catch (e) {
    return null;
  }
};

function fromAccount(id, part, theirs, at) {
  if (CLOUD.readonly) return theirs;
  const here = localKid(id)[part];
  return received(id, part, theirs, at, here ? strip[part](here) : null);
}

async function cloudRead(path) {
  const sb = CLOUD.sb,
    c = cpath(path),
    act = () => (CLOUD.view && CLOUD.view.child_id) || (CLOUD.fam && CLOUD.famRow && CLOUD.famRow.active_child_id) || null;
  if (c.kind === 'kids') {
    const r = cthrow(await sb.from('families').select('kids_meta,active_child_id').eq('id', UID).single());
    CLOUD.famRow = r.data;
    const k = r.data.kids_meta;
    return k && Array.isArray(k.list) && k.list.length ? k : null;
  }
  if (c.kind === 'profile' || c.kind === 'progress') {
    if (!CLOUD.famRow) CLOUD.famRow = cthrow(await sb.from('families').select('kids_meta,active_child_id').eq('id', UID).single()).data;
    let id = act();
    if (!id) {
      const r = cthrow(await sb.from('children').select('id').eq('family_id', UID).order('created_at').limit(1));
      id = r.data[0] && r.data[0].id;
    }
    if (!id) return null;
    if (c.kind === 'profile') {
      const r = cthrow(await sb.from('children').select('id,profile,updated_at').eq('id', id).maybeSingle());
      if (!r.data) return null;
      CLOUD.known.add(id);
      return Object.assign({}, fromAccount(id, 'p', r.data.profile, r.data.updated_at), { kid: id });
    }
    const r = cthrow(await sb.from('progress').select('data,updated_at').eq('child_id', id).maybeSingle());
    return r.data ? fromAccount(id, 'g', r.data.data, r.data.updated_at) : null;
  }
  if (c.kind.startsWith('kid_')) {
    const id = c.kind.slice(4),
      [a, b] = await Promise.all([
        sb.from('children').select('profile,updated_at').eq('id', id).maybeSingle(),
        sb.from('progress').select('data,updated_at').eq('child_id', id).maybeSingle(),
      ]);
    cthrow(a);
    cthrow(b);
    if (!a.data) return null;
    CLOUD.known.add(id);
    return {
      p: Object.assign({}, fromAccount(id, 'p', a.data.profile, a.data.updated_at), { kid: id }),
      g: b.data ? fromAccount(id, 'g', b.data.data, b.data.updated_at) : {},
    };
  }
  if (c.kind === 'lb') {
    const r = cthrow(await sb.from('leaderboard').select('*').eq('id', c.id).maybeSingle());
    return r.data;
  }
  return null;
}

async function cloudWrite(path, op, v) {
  const sb = CLOUD.sb,
    c = cpath(path);
  if (c.kind === 'profile') {
    if (op !== 'set' || !v || !v.kid) return;
    await sendKid(v.kid, { p: v });
    cthrow(await sb.from('families').update({ active_child_id: v.kid }).eq('id', UID));
    return;
  }
  if (c.kind === 'progress') {
    if (op !== 'set') return;
    const id = P && P.kid;
    if (!id) return;
    await sendKid(id, { p: CLOUD.known.has(id) ? null : P, g: v });
    const rp = v && v.rep;
    if (rp) {
      const em =
          String(rp.email || '')
            .split(/[,;\s]+/)
            .find(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)) || null,
        sig = JSON.stringify([em, !!rp.auto, rp.day == null ? 6 : rp.day, LANG]);
      if (sig !== CLOUD.repSig) {
        cthrow(
          await sb
            .from('families')
            .update({ report_email: em, report_auto: !!rp.auto && !!em, report_day: rp.day == null ? 6 : +rp.day })
            .eq('id', UID),
        );
        // the report is written in the language of the app; an older database does not know this yet
        await sb.from('families').update({ report_lang: LANG }).eq('id', UID);
        CLOUD.repSig = sig;
      }
    }
    return;
  }
  if (c.kind === 'kids') {
    if (op !== 'set') return;
    cthrow(
      await sb
        .from('families')
        .update({ kids_meta: v, active_child_id: v.active || null })
        .eq('id', UID),
    );
    return;
  }
  if (c.kind.startsWith('kid_')) {
    const id = c.kind.slice(4);
    if (op === 'delete') {
      cthrow(await sb.from('children').delete().eq('id', id));
      CLOUD.known.delete(id);
      forget(id);
      return;
    }
    await sendKid(id, v);
    return;
  }
  if (c.kind === 'lb') {
    if (op === 'delete') {
      cthrow(await sb.from('leaderboard').delete().eq('id', c.id));
      return;
    }
    const kid = c.id.includes('_') ? c.id.split('_').slice(1).join('_') : (P && P.kid) || null;
    cthrow(
      await sb.from('leaderboard').upsert(
        Object.assign(
          { id: c.id, family_id: UID, child_id: CLOUD.known.has(kid) ? kid : null },
          {
            name: String(v.name || '').slice(0, 40) || 'Friend',
            streak: v.streak | 0,
            best: v.best | 0,
            last: v.last || '',
            pts: v.pts | 0,
            mpts: v.mpts | 0,
            gmpts: v.gmpts | 0,
            mkey: v.mkey || '',
            ts: v.ts || Date.now(),
          },
        ),
        { onConflict: 'id' },
      ),
    );
    return;
  }
}

export function cloudDB() {
  return {
    doc: path => ({
      async get() {
        let d = null;
        try {
          d = await cloudRead(path);
        } catch (e) {
          if (!cloudNetErr(e)) throw e;
          const c = cpath(path);
          d =
            c.kind === 'profile'
              ? cLocal('ll1.profile')
              : c.kind === 'progress'
                ? cLocal('ll1.progress')
                : c.kind === 'kids'
                  ? cLocal('ll1.kids')
                  : c.kind.startsWith('kid_')
                    ? cLocal(kidKey(c.kind.slice(4)))
                    : null;
        }
        return { exists: d != null, data: () => d };
      },
      async set(v) {
        if (CLOUD.readonly) return;
        const k = cpath(path).kind,
          id = k === 'profile' ? v && v.kid : k === 'progress' ? P && P.kid : k.startsWith('kid_') ? k.slice(4) : null;
        /* noted before it is sent, so nothing is lost if the page is closed half-way; send() crosses it off */
        if (id && k !== 'progress') wait(id, 'p');
        if (id && k !== 'profile') wait(id, 'g');
        try {
          await cloudWrite(path, 'set', v);
        } catch (e) {
          if (id ? refused(e) : !cloudNetErr(e)) {
            console.warn('Save refused:', e.message || e);
            if (id) forget(id);
          } else if (!id) cqPut(path, 'set', v);
        }
      },
      async delete() {
        if (CLOUD.readonly) return;
        try {
          await cloudWrite(path, 'delete');
        } catch (e) {
          if (cloudNetErr(e)) cqPut(path, 'delete', null);
          else console.warn('Delete refused:', e.message || e);
        }
      },
    }),
    collection: () => ({
      limit: n => ({
        onSnapshot(cb) {
          let dead = false;
          const pull = async () => {
            try {
              // names and stars; only the entries of this family come with an id
              const r = await CLOUD.sb.rpc('fame_board');
              if (!dead && !r.error) cb({ docs: (r.data || []).slice(0, n).map(x => ({ id: x.id, data: () => x })) });
            } catch (e) {}
          };
          pull();
          const t = setInterval(pull, 60000);
          return () => {
            dead = true;
            clearInterval(t);
          };
        },
      }),
    }),
  };
}

export function cloudUseFamily() {
  if (!CLOUD.fam) return false;
  const owner = lsGet('lll.owner');
  if (owner && owner !== CLOUD.fam.family_id) cloudClearLocal(); /* another account used this device before */
  lsSet('lll.owner', CLOUD.fam.family_id);
  set_DB(cloudDB());
  set_UID(CLOUD.fam.family_id);
  setMode('cloud');
  CLOUD.readonly = false;
  CLOUD.view = null;
  CLOUD.famRow = null;
  CLOUD.care = null;
  CLOUD.careAt = 0;
  setTimeout(cqFlush, 1500);
  return true;
}

export function cloudClearLocal() {
  Object.keys(localStorage)
    .filter(k => /^ll1\.|^ll\.portal$|^lll\.(owner|queue|ctx|join)$/.test(k))
    .forEach(k => {
      if (k !== 'lll.join') lsDel(k);
    });
  forget();
}

export function init() {
  addEventListener('online', () => setTimeout(cqFlush, 300));
  addEventListener('net:change', () => cqFlush());
  setInterval(() => cqFlush(), 30000);
}
