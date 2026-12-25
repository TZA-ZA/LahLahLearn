import { dateLang } from '../i18n/translate.js';
import { feat } from '../billing/prices.js';
import { alertSetBind, alertSetHTML, safetyHTML } from './alert-settings.js';
import { PC_ALL, PC_NOTE, PC_ROLE, PC_TABS, set_PC_TABS } from './alerts.js';
import { nfyBell, nfyClose, nfyToggle } from './bell.js';
import { careMenu } from './menu.js';
import { ROLES, careGate, careLock, careTab, careUser, setCareTab } from './portal.js';
import { bindSettings, settingsHTML } from './settings.js';
import { bindReport, reportHTML, strengthsHTML } from './strengths.js';
import { bindTeam, teamHTML } from './team.js';
import { bindVisits, visitsHTML } from './visits.js';
import { cloudCare, cloudCareLoad, cloudNotesSave } from '../cloud/care.js';
import { CLOUD, cloudLive } from '../cloud/client.js';
import { pip } from '../core/buddy.js';
import { $, $$, esc } from '../core/dom.js';
import { greetWord } from '../core/greeting.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { go } from '../core/router.js';
import { R, cur, teardowns } from '../core/routes.js';
import { G, P } from '../core/state.js';
import { reveal } from '../core/theme.js';
import { ageLabel } from '../family/children.js';
import { curName } from '../learn/course-state.js';

/* ---- The Care Circle: its frame with the menu, and what each section shows ---- */
const PC_ICON = {
  overview: 'home',
  strengths: 'star',
  report: 'chart',
  visits: 'clock',
  team: 'users',
  safety: 'shield',
  settings: 'gear',
};

/* the Care Circle's own look goes when the page goes */
const careUnpro = () => document.body.classList.remove('carepro');

/* the pages around the Care Circle that have their own address */
export const PC_LINKS = [
  ['chat', 'Messages', 'chat'],
  ['places', 'Find help', 'pin'],
  ['guides', 'Guides', 'book'],
  ['school', 'School', 'school'],
];

/* the sections this grown-up may open, by role and by plan */
const careTabs = user =>
  PC_ALL.filter(
    t =>
      (PC_ROLE[user.role] || PC_ROLE.parent).includes(t[0]) &&
      (m => !m || feat(m))({ report: 'reports', visits: 'checkups', team: 'care' }[t[0]]),
  );

/** The sidebar, the top line and an empty body. The newer grown-up pages (src/features/grownups) use it too. */
export function careFrame(active, { title, sub, acts = '' }) {
  const user = careUser();
  nfyClose();
  set_PC_TABS(careTabs(user));
  const role = (ROLES.find(r => r[0] === user.role) || ROLES[0])[1],
    here = active in PC_ICON;
  const parent = user.role === 'parent' || !user.role;
  const pick = k => {
    if (PC_LINKS.some(l => l[0] === k)) return go(k);
    /* parents change settings in one place only */
    if (parent && k === 'settings') return go('profile');
    if (parent && k === 'safety') return go('profile-safety');
    setCareTab(k);
    if (cur !== 'care') return go('care');
    careDraw();
    scrollTo({ top: 0 });
  };
  const link = ([k, l], icn, to) =>
    `<a href="#${to}" data-k="${k}" class="${k === active ? 'on' : ''}" ${k === active ? 'aria-current="page"' : ''}>${ic(icn, 18)}<span>${l}</span>${k === 'chat' ? '<i class="pc-new tn" data-unread hidden></i>' : ''}</a>`;
  $('#page').innerHTML = `<div class="pc pc2" data-tab="${active}">
   <aside class="pc-side" aria-label="Care Circle"><div class="pc-brand"><span class="pc-av" aria-hidden="true">${pip(34)}</span><span><b>Care Circle</b><small>${esc(role)}</small></span></div>
    <nav class="pc-nav" aria-label="Care Circle sections">${PC_TABS.map(t => link(t, PC_ICON[t[0]], 'care')).join('')}<hr>${PC_LINKS.map(t => link(t, t[2], t[0])).join('')}</nav>
    <div class="pc-kid"><span class="pc-pa" aria-hidden="true">${esc((P.name || '?')[0].toUpperCase())}</span><span><b>${esc(P.name)}</b><small>${esc(curName())} · ${esc(ageLabel ? ageLabel(P) : '')}</small></span></div>
    <button class="pc-lockb" id="pcLock2">${ic('lock', 16)} Lock Care Circle</button></aside>
   <div class="pc-main"><header class="pc-top"><div class="pc-id"><div><h1>${title}</h1><span class="pc-sub">${sub}</span></div></div>
    <div class="pc-acts">${acts}
     <div class="pc-bw"><button class="pc-bell" id="pcBell" aria-haspopup="dialog" aria-expanded="false" aria-label="Notifications">${ic('bell', 20)}<i class="pc-dot tn" hidden></i></button></div><button class="btn sm pc-lock" id="pcLock" aria-label="Lock Care Circle">${ic('lock', 15)}<span>Lock</span></button></div></header>
    <div id="pcNav"></div><div class="pc-body" id="pcBody"></div></div></div>`;
  $('#pcNav').replaceWith(careMenu([...PC_TABS.map(t => [...t, PC_ICON[t[0]]]), ...PC_LINKS], active, pick));
  const lock = () => {
    careLock();
    if (!here) go(CLOUD.readonly ? 'helping' : 'dashboard');
  };
  $('#pcLock').onclick = lock;
  $('#pcLock2').onclick = lock;
  $('#pcBell').onclick = () => nfyToggle();
  $$('.pc-nav a').forEach(
    a =>
      (a.onclick = e => {
        e.preventDefault();
        // pressing the open page again goes back to its first screen
        if (a.dataset.k !== active || !here) pick(a.dataset.k);
      }),
  );
  nfyBell(false);
  document.body.classList.add('carepro');
  if (!teardowns.includes(careUnpro)) teardowns.push(careUnpro);
  if (!teardowns.includes(nfyClose)) teardowns.push(nfyClose);
  dispatchEvent(new Event('care:frame'));
  return $('#pcBody');
}

export function careDraw() {
  const user = careUser();
  if (!user) {
    R.care();
    return;
  }
  const pg = $('#page'),
    d = new Date(),
    shown = careTabs(user).find(t => t[0] === careTab);
  if (!shown) setCareTab('overview');
  careFrame(careTab, {
    title: careTab === 'overview' ? `${esc(greetWord())}, ${esc(user.name)}` : shown[1],
    sub: `${d.toLocaleDateString(dateLang(), { weekday: 'long', day: 'numeric', month: 'long' })} · ${esc(P.name)}`,
  });
  const box = $('#pcBody');
  if (careTab === 'overview') {
    if (PC_NOTE[user.role]) box.innerHTML = `<p class="pc-rnote">${PC_NOTE[user.role]}</p>`;
    const part = document.createElement('div');
    box.append(part);
    import('../../features/care/Overview').then(m => part.isConnected && m.show(part)).catch(e => console.warn(e));
  } else {
    box.innerHTML = `<div class="stack pc-sec" style="gap:16px"></div>`;
    const sec = $('.pc-sec', box);
    if (careTab === 'strengths') sec.innerHTML = strengthsHTML(user.role);
    if (careTab === 'report') {
      sec.innerHTML = reportHTML();
      bindReport();
    }
    if (careTab === 'visits') {
      sec.innerHTML = visitsHTML(user);
      bindVisits(user);
    }
    if (careTab === 'team') {
      sec.innerHTML =
        `<section class="gr-sec"><div class="gr-sh"><div><h2 class="h3"><label for="pcNotes">Shared notes</label></h2><p class="muted small">Everyone in the care team sees these.</p></div></div><textarea id="pcNotes" class="in" style="min-height:110px" placeholder="For example: responds well to picture cards before lessons."></textarea></section>` +
        teamHTML(user);
      bindTeam(user);
      const n = $('#pcNotes');
      n.value = G.notes || '';
      n.oninput = () => {
        G.notes = n.value;
        if (cloudCare()) cloudNotesSave(n.value);
        else save();
      };
    }
    if (careTab === 'safety') {
      sec.innerHTML = safetyHTML();
      alertSetBind(sec, careDraw);
    }
    if (careTab === 'settings') {
      sec.innerHTML = settingsHTML() + alertSetHTML(false);
      bindSettings();
      alertSetBind(sec, careDraw);
    }
    $$('[data-k]', box).forEach(b => {
      b.onclick = () => {
        setCareTab(b.dataset.k);
        careDraw();
        scrollTo({ top: 0 });
      };
    });
  }
  try {
    reveal(pg);
  } catch (e) {}
}

function pageCareNext() {
  if (!careGate()) return;
  if (cloudLive() && P && Date.now() - (CLOUD.careAt || 0) > 20000) {
    const tok = ++CLOUD.careTok;
    cloudCareLoad()
      .then(() => {
        if (cur === 'care' && tok === CLOUD.careTok) careDraw();
      })
      .catch(e => console.warn(e));
  }
  careDraw();
}

export const open = pageCareNext;
