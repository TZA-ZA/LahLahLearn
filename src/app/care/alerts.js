import { nfyBell } from './bell.js';
import { CLOUD, cloudLive } from '../cloud/client.js';
import { cthrow } from '../cloud/storage.js';
import { lsGet, lsSet, toast } from '../core/dom.js';
import { save } from '../core/progress.js';
import { G, P, UID } from '../core/state.js';
import { tr } from '../i18n/translate.js';
import { everyRow, forBell, letter, load as loadHurt, unseen } from '../../features/hurt/inbox';

export const PC_ALL = [
  ['overview', 'Overview'],
  ['strengths', 'Strengths'],
  ['report', 'Report'],
  ['visits', 'Check-ups'],
  ['team', 'Care team'],
  ['safety', 'Safety'],
  ['settings', 'Settings'],
];

/* each kind of grown-up sees the parts that fit their role: parents get everything, teachers focus on school goals and notes, therapists on goals and check-ups */
export const PC_ROLE = {
  parent: ['overview', 'strengths', 'report', 'visits', 'team', 'safety', 'settings'],
  teacher: ['overview', 'strengths', 'report', 'team', 'settings'],
  therapist: ['overview', 'strengths', 'visits', 'team', 'settings'],
};

export const PC_NOTE = {
  teacher: 'You are here as a teacher. See school goals and leave notes for home.',
  therapist: 'You are here as a therapist. Track goals and offer check-up times.',
};

export let PC_TABS = PC_ALL;

/* ---- notifications: what the child did, kept with the child's progress so every grown-up sees them ---- */
export const NFK = {
  danger: ['shield', 'Danger alert'],
  hurt: ['heart', 'Hurt'],
  safety: ['shield', 'Safety'],
  upset: ['heart', 'Not calm'],
  in: ['user', 'Logged in'],
  out: ['out', 'Logged out'],
  time: ['clock', 'Learning time'],
  lesson: ['book', 'Lesson'],
  game: ['game', 'Game'],
  test: ['trophy', 'Class test'],
  calm: ['heart', 'Calm break'],
  limit: ['moon', 'Daily limit'],
  story: ['book', 'Story'],
  streak: ['flame', 'Streak'],
};

export const nfyList = () => (G && Array.isArray(G.nfy) ? G.nfy : []);

export const nfyUnread = () => {
  const r = +((G && G.nfyR) || 0);
  return nfyList().filter(n => n.t > r).length + unseen().length;
};

/* for the bell: the alerts of the family, and those that only parents may read (features/hurt) */
export const nfyAll = () => {
  const fresh = new Set(unseen().map(r => 'h:' + r.id));
  return [...forBell(), ...nfyList()].sort((a, b) => fresh.has(b.id) - fresh.has(a.id) || b.t - a.t);
};

export function nfyAdd(k, m) {
  if (!G || (typeof CLOUD !== 'undefined' && CLOUD.readonly)) return;
  G.nfy = Array.isArray(G.nfy) ? G.nfy : [];
  const n = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), t: Date.now(), k, m };
  G.nfy.unshift(n);
  if (G.nfy.length > 60) G.nfy.length = 60;
  save(['danger', 'hurt', 'safety', 'upset'].includes(k));
  nfyBell(true);
  nfyPush(n, P && P.name);
}

/* ---- Alerts on grown-ups' devices. Parents choose which kinds they get; the list in the portal keeps everything. ---- */
export const NFG = [
  ['danger', 'Danger and falls', 'shield', 'Safety watch thinks your child may have fallen or be in danger.', ['danger']],
  ['hurt', 'Hurt or in pain', 'heart', 'Your child told Pip or showed with a picture that something or somebody hurts them.', ['hurt']],
  ['safety', 'Unsafe words with Pip', 'shield', 'Your child typed words that are not safe or may be upset.', ['safety']],
  ['upset', 'Not calm', 'heart', 'Your child seemed upset and a calm break started, or crying did not stop.', ['upset', 'calm']],
  [
    'learning',
    'Lessons and tests',
    'book',
    'Lessons, games, stories, class tests and streaks.',
    ['lesson', 'game', 'test', 'story', 'streak'],
  ],
  ['time', 'Time and daily limit', 'clock', 'Learning time and when the daily limit is reached.', ['time', 'limit']],
  ['login', 'Log in and log out', 'user', 'When your child starts or stops learning.', ['in', 'out']],
];

const nfyGroup = k => (NFG.find(g => g[4].includes(k)) || [])[0];

/* which kinds of alerts this device wants: each grown-up chooses on their own phone or computer */
export const nfyOffGet = () => {
  try {
    return JSON.parse(lsGet('ll.nfyOff') || 'null') || (P && P.prefs && P.prefs.nfyOff) || {};
  } catch (e) {
    return {};
  }
};

const nfyWants = k => {
  const g = nfyGroup(k),
    off = nfyOffGet();
  return !g || !off[g];
};

export const pushOn = () => lsGet('ll.push') === '1' && 'Notification' in window && Notification.permission === 'granted';

let PUSHED = null;

const pushedSet = () => PUSHED || (PUSHED = new Set((lsGet('ll.pushIds') || '').split(',').filter(Boolean)));

export async function nfyPush(n, who) {
  if (!n || !pushOn() || !nfyWants(n.k)) return;
  const S = pushedSet();
  if (S.has(n.id)) return;
  S.add(n.id);
  lsSet('ll.pushIds', [...S].slice(-120).join(','));
  const big = n.k === 'danger' || n.k === 'safety' || n.k === 'hurt',
    title = (big ? '⚠ ' : '') + (NFK[n.k] ? tr(NFK[n.k][1]) : 'LahLahLearn') + (who ? ' · ' + who : '');
  const opt = {
    body: tr(n.m),
    tag: n.id,
    icon: 'icon-192.png',
    badge: 'favicon-48.png',
    requireInteraction: big,
    renotify: big,
    vibrate: big ? [300, 120, 300, 120, 300] : [120],
    data: { url: '#care' },
  };
  try {
    const r = navigator.serviceWorker && (await navigator.serviceWorker.getRegistration());
    if (r) {
      await r.showNotification(title, opt);
      return;
    }
  } catch (e) {}
  try {
    new Notification(title, opt);
  } catch (e) {}
}

export async function pushEnable() {
  if (!('Notification' in window)) {
    toast('This browser cannot show alerts. Try Chrome, Edge or Safari on a phone or computer.');
    return false;
  }
  let p = Notification.permission;
  if (p === 'default') p = await Notification.requestPermission();
  if (p !== 'granted') {
    toast('Alerts are blocked. Allow notifications for this site in your browser settings.');
    return false;
  }
  try {
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) await navigator.serviceWorker.register('sw.js');
  } catch (e) {}
  lsSet('ll.push', '1');
  lsSet('ll.pushT', String(Date.now()));
  return true;
}

export function set_PC_TABS(value) {
  return (PC_TABS = value);
}

export function init() {
  /* ===== Care Circle v3: the app's own colours, a split nav, a notification bell, a progress graph and a skills ring ===== */
  /* a grown-up's phone or computer checks the family's children every 30 seconds while LahLahLearn is open (even in the background) */
  setInterval(async () => {
    if (!pushOn() || typeof cloudLive !== 'function' || !cloudLive() || !UID) return;
    try {
      const sb = CLOUD.sb,
        since = +(lsGet('ll.pushT') || Date.now());
      const kids = cthrow(await sb.from('children').select('id,profile').eq('family_id', UID)).data || [];
      if (!kids.length) return;
      const rows =
        cthrow(
          await sb
            .from('progress')
            .select('child_id,nfy:data->nfy')
            .in(
              'child_id',
              kids.map(k => k.id),
            ),
        ).data || [];
      let top = since;
      /* what only parents may read */
      await loadHurt();
      everyRow().forEach(r => {
        const t = Date.parse(r.created_at),
          nm = ((kids.find(k => k.id === r.child_id) || {}).profile || {}).name || '';
        if (t <= since) return;
        top = Math.max(top, t);
        nfyPush({ id: 'h:' + r.id, t, k: 'hurt', m: letter(r, nm).line }, nm);
      });
      rows.forEach(r => {
        const nm = ((kids.find(k => k.id === r.child_id) || {}).profile || {}).name || '';
        (Array.isArray(r.nfy) ? r.nfy : [])
          .filter(n => n && n.t > since)
          .sort((a, b) => a.t - b.t)
          .forEach(n => {
            top = Math.max(top, n.t);
            nfyPush(n, nm);
          });
      });
      lsSet('ll.pushT', String(top));
    } catch (e) {}
  }, 30000);
}
