import { settingsPanel } from '../account/settings.js';
import { feat } from '../billing/prices.js';
import { alertSetBind, alertSetHTML, safetyHTML } from './alert-settings.js';
import { PC_ALL, PC_NOTE, PC_ROLE, PC_TABS, set_PC_TABS } from './alerts.js';
import { nfyBell, nfyClose, nfyToggle } from './bell.js';
import { PGH, PGW, PG_P, pgData, pgPath, pgVal, pgY, splitNav } from './charts.js';
import { ROLES, careGate, careLock, careTab, careUser, setCareTab } from './portal.js';
import { bindSettings, settingsHTML } from './settings.js';
import { bindReport, reportHTML, strengthsHTML } from './strengths.js';
import { bindTeam, teamHTML } from './team.js';
import { bindVisits, visitsHTML } from './visits.js';
import { cloudCare, cloudCareLoad, cloudNotesSave } from '../cloud/care.js';
import { CLOUD, cloudLive } from '../cloud/client.js';
import { pip } from '../core/buddy.js';
import { $, $$, dstr, esc } from '../core/dom.js';
import { greetWord } from '../core/greeting.js';
import { ic } from '../core/icons.js';
import { minsToday, save } from '../core/progress.js';
import { go } from '../core/router.js';
import { R, cur, teardowns } from '../core/routes.js';
import { G, P, SKN } from '../core/state.js';
import { reveal } from '../core/theme.js';
import { ageLabel } from '../family/children.js';
import { careUnpro } from '../home/widgets.js';
import { dateLang, trAs } from '../i18n/translate.js';
import { curName } from '../learn/course-state.js';
import { aiOwnBind, aiOwnHTML, aiSetBind, aiSetHTML } from '../pip/model-settings.js';

/* ---- Care Circle overview, laid out like a finance dashboard: sidebar, four summary cards, progress chart, practice donut, skills table, smart tips ---- */
const PC_ICON = {
  overview: 'home',
  strengths: 'star',
  report: 'chart',
  visits: 'clock',
  team: 'users',
  safety: 'shield',
  settings: 'gear',
};

const PCP = { per: 30 };

const SK_C = ['--brand', '--c-sun', '--c-coral', '--c-sky', '--c-violet', '--c-clay', '--c-teal', '--c-rose'];

const pcSum = a => a.reduce((t, x) => t + x.v, 0);

const pcR = v => (v >= 10 ? Math.round(v) : Math.round(v * 10) / 10);

function pcDelta(now, bef) {
  if (!now && !bef) return { t: 'No change', c: 'flat' };
  const d = bef ? ((now - bef) / bef) * 100 : 100;
  return { t: (d >= 0 ? '+' : '') + d.toFixed(0) + '%', c: d >= 0 ? 'up' : 'dn' };
}

const pcArrow = c =>
  c === 'flat'
    ? ''
    : `<svg class="pc-arw ${c}" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true"><path d="M6 10V2M2.500 5.500 6 2l3.500 3.500" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

function pcMiniArea(vals, h, id) {
  const mx = Math.max(1, ...vals),
    p = pgPath(vals.map(v => v / mx));
  return `<svg class="pc-mini" viewBox="0 0 ${PGW} ${PGH}" preserveAspectRatio="none" aria-hidden="true" style="height:${h * 1.6}px"><defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--brand)" stop-opacity=".32"/><stop offset="1" stop-color="var(--brand)" stop-opacity="0"/></linearGradient></defs><path d="${p}L${PGW} ${PGH}L0 ${PGH}Z" fill="url(#${id})"/><path d="${p}" fill="none" stroke="var(--brand)" stroke-width="2.200" vector-effect="non-scaling-stroke" stroke-linecap="round"/></svg>`;
}

const pcTicks = (arr, n = 3) =>
  `<div class="pc-tk" style="grid-template-columns:repeat(${n},1fr)">${Array.from({ length: n }, (_, i) => {
    const x = arr[Math.round((i / (n - 1)) * (arr.length - 1))];
    return `<span>${x ? x.sh : ''}</span>`;
  }).join('')}</div>`;

const pcBadge = k => `<span class="pc-ib" aria-hidden="true">${ic(k, 18)}</span>`;

function pcSkills() {
  return Object.keys(SKN).map((k, i) => {
    const s = k === 'talk' ? [G.speaks || 0, G.speaks || 0] : G.st[k] || [0, 0];
    return { k, i, n: SKN[k], m: Math.round(G.mastery[k]), tot: s[0], ok: s[1] };
  });
}

function pcCards(per) {
  const M = pgData('min', per),
    S = pgData('star', per),
    mn = pcR(pcSum(M.cur)),
    mb = pcR(pcSum(M.prev)),
    dm = pcDelta(mn, mb);
  const st = pcSum(S.cur),
    sb = pcSum(S.prev),
    ds = pcDelta(st, sb);
  const goal = Math.max(5, P.att || 5),
    mt = minsToday(),
    w7 = [...Array(7)].map((_, i) => {
      const d = new Date(Date.now() - (6 - i) * 864e5);
      return { sh: d.toLocaleDateString('en-GB', { weekday: 'narrow' }), v: pgVal(dstr(d), 'min') };
    }),
    met = w7.filter(x => x.v >= goal).length,
    w7m = Math.max(goal, ...w7.map(x => x.v));
  const sk = pcSkills()
      .filter(s => s.tot > 0)
      .sort((a, b) => b.tot - a.tot),
    tot = sk.reduce((t, s) => t + s.tot, 0),
    avg = Math.round(pcSkills().reduce((t, s) => t + s.m, 0) / Object.keys(SKN).length);
  const card = (t, icn, val, suf, mid, foot) =>
    `<article class="pc-card pc-sc"><div class="pc-sch"><h3>${t}</h3>${pcBadge(icn)}</div><p class="pc-big tn">${val}${suf ? `<small>${suf}</small>` : ''}</p>${mid}${foot || ''}</article>`;
  const dl = (d, lab) => `<p class="pc-dl"><span class="pc-chg ${d.c}">${pcArrow(d.c)}${d.t}</span><span>${lab}</span></p>`;
  return (
    card(
      'Learning time',
      'clock',
      mn,
      'min',
      dl(dm, per === 12 ? 'vs the 12 months before' : `vs the ${per} days before`),
      pcMiniArea(
        M.cur.map(x => x.v),
        40,
        'pcg1',
      ) + pcTicks(M.cur),
    ) +
    card(
      'Daily goal',
      'check',
      mt,
      `of ${goal} min today`,
      `<div class="pc-pb" role="progressbar" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${Math.min(mt, goal)}" aria-label="Today's goal"><i style="width:${Math.min(100, (mt / goal) * 100)}%"></i></div><p class="pc-dl"><b class="tn">${met} of 7</b><span>days met this week</span></p>`,
      `<div class="pc-bars" aria-hidden="true">${w7.map((x, i) => `<i class="${i === 6 ? 'on' : ''}" style="height:${Math.max(6, (x.v / w7m) * 100)}%"></i>`).join('')}</div><div class="pc-tk" style="grid-template-columns:repeat(7,1fr)">${w7.map(x => `<span>${x.sh}</span>`).join('')}</div>`,
    ) +
    card(
      'Skill mix',
      'chart',
      avg,
      '% average',
      `<div class="pc-stk" aria-hidden="true">${
        tot
          ? sk
              .slice(0, 5)
              .map(s => `<i style="flex-grow:${s.tot};--k:var(${SK_C[s.i]})"></i>`)
              .join('')
          : '<i style="flex-grow:1;--k:var(--line)"></i>'
      }</div>`,
      `<ul class="pc-lgs">${(tot ? sk.slice(0, 3) : pcSkills().slice(0, 3)).map(s => `<li><i style="background:var(${SK_C[s.i]})"></i><span>${s.n}</span><b class="tn">${s.tot}</b></li>`).join('')}</ul>`,
    ) +
    card(
      'Stars earned',
      'star',
      st,
      'stars',
      dl(ds, 'vs the period before'),
      pcMiniArea(
        S.cur.map(x => x.v),
        26,
        'pcg2',
      ),
    )
  );
}

function pcPerf(per) {
  const D = pgData('min', per),
    L = pgData('les', per),
    S = pgData('star', per);
  const now = D.cur.map(x => x.v),
    bef = D.prev.map(x => x.v),
    hi = Math.max(1, ...now, ...bef) * 1.1,
    nice = Math.ceil(hi / 5) * 5;
  const c = pcPath2(now, nice),
    p = pcPath2(bef, nice);
  const act = a => a.filter(x => x.v > 0).length;
  const met = [
    ['Minutes', pcR(pcSum(D.cur)), pcR(pcSum(D.prev))],
    ['Lessons', pcSum(L.cur), pcSum(L.prev)],
    ['Stars', pcSum(S.cur), pcSum(S.prev)],
    ['Active days', act(D.cur), act(D.prev)],
  ];
  const dt = pcDelta(pcSum(D.cur), pcSum(D.prev));
  return `<section class="pc-card pc-perf" aria-labelledby="pfT"><div class="pc-ph"><h2 id="pfT">Progress</h2><span class="pc-tag ${dt.c}">${dt.t}</span><button class="pc-sb" data-k="report">Full report ${ic('arrow', 14)}</button></div>
   <div class="pc-chart" id="pcCh" tabindex="0" role="img" aria-label="Minutes learned per ${per === 12 ? 'month' : 'day'}, this period compared with the period before.">
    <div class="pc-ya" aria-hidden="true"><span>${nice}</span><span>${Math.round(nice / 2)}</span><span>0</span></div>
    <div class="pc-plot"><svg viewBox="0 0 ${PGW} ${PGH}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="pcPf" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="var(--brand)" stop-opacity=".28"/><stop offset="1" stop-color="var(--brand)" stop-opacity="0"/></linearGradient></defs>
     <path d="${p}" class="pc-bm" vector-effect="non-scaling-stroke"/><path d="${c}L${PGW} ${PGH}L0 ${PGH}Z" fill="url(#pcPf)"/><path d="${c}" class="pc-ln" vector-effect="non-scaling-stroke"/></svg>
     <i class="pc-cx" hidden></i><i class="pc-cd" hidden></i><div class="pc-tt" hidden></div></div></div>
   <div class="pc-pft">${pcTicks(D.cur, 4)}<div class="pc-lg"><span><i class="a"></i>This period</span><span><i class="b"></i>Period before</span></div></div>
   <div class="pc-mets">${met
     .map(([l, v, b]) => {
       const d = pcDelta(v, b);
       return `<div><span>${l}</span><b class="tn">${v}</b><small class="pc-chg ${d.c}">${pcArrow(d.c)}${d.t}</small></div>`;
     })
     .join('')}</div></section>`;
}

function pcPath2(vals, max) {
  return pgPath(vals.map(v => v / max));
}

function pcPerfBind(per) {
  const ch = $('#pcCh');
  if (!ch) return;
  const D = pgData('min', per),
    plot = $('.pc-plot', ch),
    cx = $('.pc-cx', ch),
    cd = $('.pc-cd', ch),
    tt = $('.pc-tt', ch);
  const max = Math.ceil((Math.max(1, ...D.cur.map(x => x.v), ...D.prev.map(x => x.v)) * 1.1) / 5) * 5;
  let at = null;
  const show = i => {
    at = i;
    if (i === null) {
      cx.hidden = cd.hidden = tt.hidden = true;
      return;
    }
    const x = (i / Math.max(1, D.cur.length - 1)) * 100,
      v = D.cur[i].v,
      b = D.prev[i] ? D.prev[i].v : 0;
    cx.hidden = cd.hidden = tt.hidden = false;
    cx.style.left = cd.style.left = x + '%';
    cd.style.top = (pgY(v / max) / PGH) * 100 + '%';
    tt.innerHTML = `<b>${D.cur[i].lab}</b><span><i class="a"></i>${pcR(v)} min</span><span><i class="b"></i>${pcR(b)} min before</span>`;
    tt.style.left = Math.min(78, Math.max(2, x - 11)) + '%';
  };
  const idx = e => {
    const r = plot.getBoundingClientRect();
    return Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (D.cur.length - 1));
  };
  plot.onpointermove = e => show(idx(e));
  plot.onpointerdown = e => show(idx(e));
  plot.onpointerleave = () => show(null);
  ch.onkeydown = e => {
    const m = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (e.key === 'Escape') return show(null);
    if (!m) return;
    e.preventDefault();
    show(Math.max(0, Math.min(D.cur.length - 1, (at === null ? D.cur.length - 1 : at) + m)));
  };
  ch.onblur = () => show(null);
}

function pcDonut() {
  const sk = pcSkills(),
    tot = sk.reduce((t, s) => t + s.tot, 0),
    list = tot ? sk.filter(s => s.tot > 0).sort((a, b) => b.tot - a.tot) : [];
  const C = 110,
    R = 82,
    gap = 6;
  let a = 0;
  const arc = (f, t) => {
    const p = d => {
      const r = (d * Math.PI) / 180;
      return [C + R * Math.sin(r), C - R * Math.cos(r)];
    };
    const [x1, y1] = p(f),
      [x2, y2] = p(t);
    return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${R} ${R} 0 ${t - f > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  };
  const segs = list.map(s => {
    const sw = (s.tot / tot) * 360,
      o = { s, f: a + (list.length > 1 ? gap / 2 : 0), t: a + sw - (list.length > 1 ? gap / 2 : 0) };
    a += sw;
    return o;
  });
  return `<section class="pc-card pc-don" aria-labelledby="dnT"><div class="pc-ph"><h2 id="dnT">Practice mix</h2><span class="pc-tag">${list.length} of ${Object.keys(SKN).length} skills</span></div>
   <div class="pc-dw"><svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="${R}" fill="none" stroke="var(--surf2)" stroke-width="22"/>${segs.map(g => (g.t - g.f > 359 ? `<circle cx="110" cy="110" r="${R}" fill="none" style="stroke:var(${SK_C[g.s.i]})" stroke-width="22" data-i="${g.s.i}"/>` : `<path d="${arc(g.f, Math.max(g.f + 0.5, g.t))}" fill="none" style="stroke:var(${SK_C[g.s.i]})" stroke-width="22" stroke-linecap="round" data-i="${g.s.i}"/>`)).join('')}</svg>
    <div class="pc-dc"><b class="tn">${tot}</b><span>answers</span></div></div>
   ${
     list.length
       ? `<ul class="pc-dlg">${list
           .slice(0, 5)
           .map(
             s =>
               `<li data-i="${s.i}"><i style="background:var(${SK_C[s.i]})"></i><span>${s.n}</span><b class="tn">${s.tot}</b><em class="tn">${Math.round((s.tot / tot) * 100)}%</em></li>`,
           )
           .join('')}</ul>`
       : `<p class="muted small">Answers show here as ${esc(P.name)} practises.</p>`
   }</section>`;
}

function pcDonutBind() {
  $$('.pc-dlg li').forEach(li => {
    const on = v => $$('.pc-dw [data-i]').forEach(p => p.classList.toggle('dim', v && p.dataset.i !== li.dataset.i));
    li.onpointerenter = () => on(1);
    li.onpointerleave = () => on(0);
  });
}

function pcTable() {
  const sk = pcSkills().sort((a, b) => b.m - a.m),
    lv = s =>
      s.tot < 5
        ? ['Getting started', 'flat', 'New']
        : s.m >= 65
          ? ['Strength', 'up', 'Strength']
          : s.m >= 40
            ? ['Growing', 'mid', 'Growing']
            : ['Needs support', 'dn', 'Support'];
  return `<section class="pc-card pc-tab" aria-labelledby="tbT"><div class="pc-ph"><h2 id="tbT">Skills</h2><button class="pc-sb" data-k="strengths">Strengths ${ic('arrow', 14)}</button></div>
   <div class="pc-tbl" role="table" aria-label="Skills"><div class="pc-tr pc-th" role="row"><span role="columnheader" data-notr>${trAs('No', 'Number in the list')}</span><span role="columnheader">Skill</span><span role="columnheader">Score</span><span role="columnheader">Answers</span><span role="columnheader">Accuracy</span><span role="columnheader">Status</span></div>
   ${sk
     .map((s, i) => {
       const L = lv(s),
         acc = s.tot ? Math.round((s.ok / s.tot) * 100) : 0;
       return `<div class="pc-tr" role="row"><span role="cell" class="tn pc-no">${i + 1}</span><span role="cell" class="pc-sk"><span class="pc-skb" style="--k:var(${SK_C[s.i]})" aria-hidden="true">${esc(s.n[0])}</span><span><b>${s.n}</b><small>${L[0]}</small></span></span>
     <span role="cell" class="tn" data-l="Score"><b>${s.m}%</b><i class="pc-mb"><u style="width:${s.m}%"></u></i></span><span role="cell" class="tn" data-l="Answers">${s.tot}</span><span role="cell" class="tn pc-chg ${s.tot ? (acc >= 70 ? 'up' : acc >= 50 ? 'flat' : 'dn') : 'flat'}" data-l="Accuracy">${s.tot ? acc + '%' : '–'}</span><span role="cell" data-l="Status"><span class="pc-st ${L[1]}">${L[2]}</span></span></div>`;
     })
     .join('')}</div></section>`;
}

function pcTips() {
  const sk = pcSkills()
      .filter(s => s.tot >= 3)
      .sort((a, b) => a.m - b.m),
    w = sk[0],
    goal = Math.max(5, P.att || 5);
  const met = [...Array(7)].filter((_, i) => pgVal(dstr(new Date(Date.now() - i * 864e5)), 'min') >= goal).length;
  const nx = (G.appts || []).filter(a => a.when > Date.now()).length;
  const T = [
    w
      ? [
          'spark',
          `Practise ${w.n.toLowerCase()}`,
          `${esc(P.name)} scores ${w.m}% here. A few short games each day help the most.`,
          'Strengths',
          'strengths',
        ]
      : [
          'spark',
          'Try a little of everything',
          `After a few more lessons, Pip will show which skills to focus on.`,
          'Strengths',
          'strengths',
        ],
    met < 4
      ? [
          'clock',
          'Short and often works best',
          `The daily goal was met on ${met} of the last 7 days. A smaller goal can make it easier to keep going.`,
          'Change goal',
          'settings',
        ]
      : ['flame', 'Great routine', `The daily goal was met on ${met} of the last 7 days. Keep the same time each day.`, 'Report', 'report'],
    nx
      ? ['users', 'Check-up booked', 'Add notes in the care team before the visit so everyone is ready.', 'Care team', 'team']
      : ['users', 'Book a check-up', 'Share progress with a therapist or teacher and get ideas for home.', 'Book', 'visits'],
  ];
  return `<section class="pc-card pc-tips" aria-labelledby="tpT"><div class="pc-ph"><h2 id="tpT">Smart tips</h2><span class="pc-tag up">${T.length} new</span></div>
   <ul>${T.map(t => `<li>${pcBadge(t[0])}<div><b>${t[1]}</b><p>${t[2]}</p><button class="pc-sb" data-k="${t[4]}">${t[3]} ${ic('arrow', 14)}</button></div></li>`).join('')}</ul></section>`;
}

function pcOverview() {
  return `<div class="pc-ov"><div class="pc-row4">${pcCards(PCP.per)}</div><div class="pc-row3">${pcPerf(PCP.per)}${pcDonut()}</div><div class="pc-row3">${pcTable()}${pcTips()}</div></div>`;
}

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
  const pick = k => {
    if (PC_LINKS.some(l => l[0] === k)) return go(k);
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
    <div id="pcNav"></div><main class="pc-body" id="pcBody"></main></div></div>`;
  const all = PC_TABS.concat(PC_LINKS.map(l => l.slice(0, 2)));
  $('#pcNav').replaceWith(splitNav(all, active, pick));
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
    sub: `${d.toLocaleDateString(dateLang(), { weekday: 'long', day: 'numeric', month: 'long' })} · <span>${esc(P.name)}'s learning</span>`,
    acts:
      careTab === 'overview'
        ? `<div class="pg-per pc-per" role="group" aria-label="Period"><i class="pg-pill" aria-hidden="true" style="transform:translateX(${PG_P.findIndex(p => p[0] === PCP.per) * 100}%)"></i>${PG_P.map(([v, l]) => `<button data-p="${v}" aria-pressed="${PCP.per === v}">${l}</button>`).join('')}</div>`
        : '',
  });
  const box = $('#pcBody');
  // the child is hurt: that comes before everything else, on every tab, until a parent has seen it
  if (user.role === 'parent' && !CLOUD.readonly) {
    const top = document.createElement('div');
    top.className = 'hu-top';
    box.before(top);
    import('../../features/hurt/HurtCard').then(m => top.isConnected && m.show(top)).catch(e => console.warn(e));
  }
  const paint = () => {
    box.innerHTML = (PC_NOTE[user.role] ? `<p class="pc-rnote">${PC_NOTE[user.role]}</p>` : '') + pcOverview();
    pcPerfBind(PCP.per);
    pcDonutBind();
    $$('[data-k]', box).forEach(b => {
      b.onclick = () => {
        setCareTab(b.dataset.k);
        careDraw();
        scrollTo({ top: 0 });
      };
    });
  };
  if (careTab === 'overview') {
    paint();
    $$('.pc-per [data-p]').forEach(
      (b, i) =>
        (b.onclick = () => {
          PCP.per = +b.dataset.p;
          $$('.pc-per [data-p]').forEach(x => x.setAttribute('aria-pressed', x === b));
          $('.pc-per .pg-pill').style.transform = `translateX(${i * 100}%)`;
          paint();
        }),
    );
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
        `<section class="gr-sec"><div class="gr-sh"><div><h3><label for="pcNotes">Shared notes</label></h3><p class="muted small">Everyone in the care team sees these.</p></div></div><textarea id="pcNotes" class="in" style="min-height:110px" placeholder="For example: responds well to picture cards before lessons."></textarea></section>` +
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
    if (careTab === 'settings' && (user.role === 'parent' || !user.role)) {
      settingsPanel(sec, careDraw);
    } else if (careTab === 'settings') {
      const pa = user.role === 'parent' || !user.role;
      sec.innerHTML = settingsHTML(user) + alertSetHTML(false) + (pa ? aiSetHTML() : aiOwnHTML());
      bindSettings(user);
      alertSetBind(sec, careDraw);
      if (pa) aiSetBind(sec);
      else aiOwnBind(sec);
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

export function init() {
  R.care = pageCareNext;
}
