import { CLOUD, cloudLive, cloudStrip, cloudStripG } from './client.js';
import { lsDel, lsGet, lsSet } from '../core/dom.js';
import { DB, P, UID, mode, setMode, set_DB, set_UID } from '../core/state.js';
import { kidKey } from '../family/children.js';

/* ---- offline queue: last value per path, retried when back online */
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
  if (cqBusy || !cloudLive()) return;
  const q = cqGet(),
    keys = Object.keys(q);
  if (!keys.length) return;
  cqBusy = true;
  try {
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
  }
}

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

async function cloudChildUpsert(p) {
  if (!p || !p.kid) return;
  const r = await CLOUD.sb.from('children').upsert({ id: p.kid, family_id: UID, profile: cloudStrip(p) }, { onConflict: 'id' });
  cthrow(r);
  CLOUD.known.add(p.kid);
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
      const r = cthrow(await sb.from('children').select('id,profile').eq('id', id).maybeSingle());
      if (!r.data) return null;
      CLOUD.known.add(id);
      return Object.assign({}, r.data.profile, { kid: id });
    }
    const r = cthrow(await sb.from('progress').select('data').eq('child_id', id).maybeSingle());
    return r.data ? r.data.data : null;
  }
  if (c.kind.startsWith('kid_')) {
    const id = c.kind.slice(4),
      [a, b] = await Promise.all([
        sb.from('children').select('profile').eq('id', id).maybeSingle(),
        sb.from('progress').select('data').eq('child_id', id).maybeSingle(),
      ]);
    cthrow(a);
    cthrow(b);
    if (!a.data) return null;
    CLOUD.known.add(id);
    return { p: Object.assign({}, a.data.profile, { kid: id }), g: b.data ? b.data.data : {} };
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
    if (op !== 'set') return;
    await cloudChildUpsert(v);
    cthrow(await sb.from('families').update({ active_child_id: v.kid }).eq('id', UID));
    return;
  }
  if (c.kind === 'progress') {
    if (op !== 'set') return;
    const id = P && P.kid;
    if (!id) return;
    if (!CLOUD.known.has(id)) await cloudChildUpsert(P);
    cthrow(await sb.from('progress').upsert({ child_id: id, family_id: UID, data: cloudStripG(v) }, { onConflict: 'child_id' }));
    const rp = v && v.rep;
    if (rp) {
      const em =
          String(rp.email || '')
            .split(/[,;\s]+/)
            .find(x => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)) || null,
        sig = JSON.stringify([em, !!rp.auto, rp.day == null ? 6 : rp.day]);
      if (sig !== CLOUD.repSig) {
        cthrow(
          await sb
            .from('families')
            .update({ report_email: em, report_auto: !!rp.auto && !!em, report_day: rp.day == null ? 6 : +rp.day })
            .eq('id', UID),
        );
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
      return;
    }
    await cloudChildUpsert(Object.assign({}, v.p, { kid: id }));
    cthrow(await sb.from('progress').upsert({ child_id: id, family_id: UID, data: cloudStripG(v.g) }, { onConflict: 'child_id' }));
    return;
  }
  if (c.kind === 'lb') {
    if (op === 'delete') {
      cthrow(await sb.from('leaderboard').delete().eq('id', c.id));
      return;
    }
    const kid = c.id.includes('_') ? c.id.split('_').slice(1).join('_') : (P && P.kid) || null;
    cthrow(
      await sb
        .from('leaderboard')
        .upsert(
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
        try {
          await cloudWrite(path, 'set', v);
        } catch (e) {
          if (cloudNetErr(e)) cqPut(path, 'set', v);
          else console.warn('Save refused:', e.message || e);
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
              const r = await CLOUD.sb.from('leaderboard').select('*').order('pts', { ascending: false }).limit(n);
              if (!dead && !r.error) cb({ docs: (r.data || []).map(x => ({ id: x.id, data: () => x })) });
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
}

export function init() {
  addEventListener('online', () => cqFlush());
  setInterval(() => cqFlush(), 30000);
}
