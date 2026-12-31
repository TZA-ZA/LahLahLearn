import { OB } from '../account/onboarding.js';
import { KIDS, feat, planNow } from '../billing/prices.js';
import { trialSync } from '../billing/trial.js';
import { overlayClose } from './overlay.js';
import { CU, careUser, set_CU } from '../care/portal.js';
import { CLOUD, cloudHelps, cloudWorkHome } from '../cloud/client.js';
import { $, devRestore, toast, todayStr } from './dom.js';
import { ic } from './icons.js';
import { setSync } from './progress.js';
import { R, cur, setTeardowns, set_cur, teardowns } from './routes.js';
import { G, P, session } from './state.js';
import { LANG } from '../i18n/translate.js';
import { reveal } from './theme.js';
import { lbStart } from '../family/stars.js';
import { grGoSync } from '../grow/grow.js';
import { lvSimple } from '../learn/learn-page.js';
import { pixWatch } from '../learn/pixels.js';
import { arcSVG } from '../learn/topic-icons.js';
import { guideSync, mpEnhance } from '../motion/primitives.js';
import { aiCfg, curArg, fromIsl, setCurArg, setFromIsl } from '../pip/config.js';
import { helperChip, stopHelpers } from '../../features/watch/bridge';
import { musSync } from '../sound/music.js';
import { studyUI } from '../pip/focus.js';
import { cityKeep, CT_ON, set_CT_ON } from '../world/city-bridge.js';
import { JR_ON, jrKeep, set_JR_ON } from '../world/journey-bridge.js';

const PUBLIC = [
  'welcome',
  'auth',
  'home',
  'team',
  'pricing',
  'community',
  'join',
  'privacy',
  'terms',
  'refunds',
  'cookies',
  'contact',
  'school',
  'guides',
  'places',
];

/* Pages for grown-ups. In a child's view the PIN is asked first, and locking the parent area leaves them. */
export const GROWN = ['pricing', 'home', 'profile', 'school', 'guides', 'chat', 'places'];

/* What a teacher or therapist can open who has no child of their own in the app */
const HELPERS = [
  'helping',
  'care',
  'home',
  'join',
  'billing',
  'privacy',
  'terms',
  'refunds',
  'cookies',
  'contact',
  'school',
  'guides',
  'chat',
  'places',
  'challenge',
];

export const FULL = ['welcome', 'onboard', 'pick', 'who'];

const DOCK = [
  ['dashboard', 'Home', 'home'],
  ['learn', 'Learn', 'book'],
  ['myworld', 'My World', 'globe'],
  ['together', 'Leaderboard', 'trophy'],
  ['care', 'Care Circle', 'chart'],
];

const parseHash = () => {
  const h = (location.hash || '').slice(1),
    i = h.indexOf('-');
  return i < 0 ? { base: h, arg: '' } : { base: h.slice(0, i), arg: h.slice(i + 1) };
};

export const go = r => {
  if ('#' + r === location.hash) route();
  else location.hash = r;
};

function clockSVG(sec, s = 26) {
  const m = (sec / 60) % 60,
    a = (m * 6 * Math.PI) / 180,
    x = 13 + 11 * Math.sin(a),
    y = 13 - 11 * Math.cos(a),
    big = m > 30 ? 1 : 0,
    hr = (sec / 3600) * 30;
  const wedge =
    m > 0.05 ? `<path d="M13 13 L13 2 A11 11 0 ${big} 1 ${x.toFixed(2)} ${y.toFixed(2)}Z" fill="var(--sun)" opacity=".9"/>` : '';
  return `<svg width="${s}" height="${s}" viewBox="0 0 26 26" aria-hidden="true"><circle cx="13" cy="13" r="11.5" fill="var(--surf)" stroke="var(--brand2)" stroke-width="1.6"/>${wedge}<g stroke="var(--brand2)" stroke-width="1.2" stroke-linecap="round"><path d="M13 2.8v1.6M23.2 13h-1.6M13 23.2v-1.6M2.8 13h1.6"/></g><g stroke="var(--ink)" stroke-linecap="round"><line x1="13" y1="13" x2="13" y2="7.5" stroke-width="2" transform="rotate(${m * 6} 13 13)"/><line x1="13" y1="13" x2="13" y2="9.5" stroke-width="2.4" transform="rotate(${hr} 13 13)"/></g><line x1="13" y1="14.5" x2="13" y2="4.6" stroke="var(--coral)" stroke-width=".9" stroke-linecap="round" transform="rotate(${(sec % 60) * 6} 13 13)"/><circle cx="13" cy="13" r="1.6" fill="var(--ink)"/></svg>`;
}

const timeTxt = sec => {
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600),
    m = Math.floor(sec / 60) % 60,
    r = String(sec % 60).padStart(2, '0');
  if (LANG === 'zh') return (h ? h + '小时' : '') + m + '分' + r + '秒';
  return (h ? h + 'h ' : '') + m + 'm ' + r + 's';
};

export function updateClock() {
  const c = $('#clockchip');
  if (!c) return;
  const show = session && G && !['welcome', 'auth', 'onboard', 'pick'].includes(cur);
  c.hidden = !show;
  if (!show) return;
  const sec = G.mins[todayStr()] || 0,
    t = timeTxt(sec),
    lab = 'Learning today: ' + t;
  c.setAttribute('aria-label', lab);
  c.title = lab;
  c.innerHTML = clockSVG(sec) + '<span class="tn">' + t + '</span>';
  const da = $('#darc');
  if (da && P) da.innerHTML = arcSVG(sec, Math.max(5, P.att));
  const dc = $('#dclk'),
    dt = $('#dtt');
  if (dc) dc.innerHTML = clockSVG(sec, 112);
  if (dt) dt.textContent = t;
}

export let careNext = '';

export let kidPrev = null;

export const kidMode = () => {
  try {
    return !!(session && P && !(CU && Date.now() < CU.until));
  } catch (e) {
    return !!(session && P);
  }
};

export function chrome() {
  try {
    careUser();
  } catch (e) {}
  const kid = kidMode();
  kidPrev = kid;
  document.body.classList.toggle('kid', kid);
  document.body.classList.toggle('guest', !session);
  $('#dock').classList.toggle(
    'on',
    !!(session && !(CLOUD.helperOnly || CLOUD.readonly) && !['welcome', 'auth', 'onboard', 'pick', 'who', 'helping'].includes(cur)),
  );
  /* the 3D World and its games take the whole screen; src/app/world3d/explore.js says when */
  if (cur !== 'explore') document.documentElement.classList.remove('game');
  const dockCur =
    cur === 'profile'
      ? ''
      : cur === 'myworld' || cur === 'journey' || cur === 'city' || cur === 'explore' || cur === 'play'
        ? 'myworld'
        : cur === 'world' || cur === 'signs'
          ? 'learn'
          : cur;
  $('#dock').innerHTML = DOCK.filter(d => d[0] !== 'learn' && !(kid && d[0] === 'care'))
    .map(
      ([k, l, i]) =>
        `<button class="dk ${dockCur === k || (k === 'dashboard' && dockCur === 'learn') ? 'on' : ''}" data-go="${k}" aria-label="${l}">${ic(i, 22)}<span>${l}</span></button>`,
    )
    .join('');
  let links = (session ? [['dashboard', 'My page']].concat(KIDS && KIDS.list.length > 1 ? [['who', 'Switch child']] : []) : [])
    .concat(session && !kid ? [['care', 'Care Circle']] : [])
    .concat(
      kid
        ? [['community', 'Friends']]
        : [
            ['pricing', 'Plans'],
            ['community', 'Community'],
            ['home', 'About'],
            ['team', 'Our team'],
          ],
    );
  if (CLOUD.on && CLOUD.user) {
    if (CLOUD.helperOnly || CLOUD.readonly)
      links = (cloudHelps().length ? [['helping', 'Children']] : []).concat(CLOUD.readonly ? [['care', 'Care Circle']] : []).concat([
        ['chat', 'Messages'],
        ['school', 'School'],
        ['guides', 'Guides'],
        ['places', 'Find help'],
      ]);
    else if (!kid && cloudHelps().length) links.push(['helping', 'Children you support']);
  }
  const TLI = { dashboard: 'home', learn: 'book', who: 'users', community: 'users' };
  document.body.classList.toggle('pics', !!(session && kid && typeof lvSimple === 'function' && lvSimple()));
  $('#topnav').innerHTML = links
    .map(
      ([k, l]) =>
        `<button class="tl ${(k === 'learn' ? dockCur === 'learn' : k === 'dashboard' ? cur === k || dockCur === 'learn' : cur === k) ? 'on' : ''}" data-go="${k}" aria-label="${l}">${TLI[k] ? `<span class="tli">${ic(TLI[k], 20)}</span>` : ''}<span class="tlw">${l}</span></button>`,
    )
    .join('');
  document.body.classList.toggle('inworld', cur === 'explore');
  document.body.classList.toggle('scene', !['explore', 'onboard', 'pick', 'who', 'learn', 'talk', 'signs', 'play', 'world'].includes(cur));
  $('#meb').innerHTML = session && P ? (kid ? ic('lock', 18) : ic('gear', 18)) : ic('user', 18);
  studyUI();
  $('#meb').className = 'ibtn' + (cur === 'profile' ? ' on' : '');
  $('#meb').setAttribute('aria-label', session ? (kid ? 'For parents' : 'Settings') : 'Log in');
  $('#meb').title = session ? (kid ? 'For parents' : 'Settings') : 'Log in';
  {
    let pl = $('#plock');
    if (session && !kid) {
      if (!pl) {
        pl = document.createElement('button');
        pl.id = 'plock';
        pl.className = 'ibtn';
        pl.setAttribute('aria-label', 'Lock the parent area');
        pl.title = 'Lock the parent area';
        pl.innerHTML = ic('unlock', 18);
        pl.onclick = () => {
          set_CU(null);
          chrome();
          try {
            guideSync();
          } catch (e) {}
          if (cur === 'care' || GROWN.includes(cur)) go('dashboard');
          toast('Parent area locked');
        };
        $('#meb').after(pl);
      }
    } else if (pl) pl.remove();
  }
  $('#foot').style.display = FULL.includes(cur) || (cur === 'explore' && parseHash().arg) ? 'none' : '';
  setSync();
  updateClock();
  musSync();
  if (!session) stopHelpers();
  helperChip();
}

function resolve() {
  if (CLOUD.on && CLOUD.user && (CLOUD.helperOnly || CLOUD.readonly)) {
    let { base, arg } = parseHash();
    if (!HELPERS.includes(base) || (base === 'care' && !CLOUD.readonly)) base = cloudWorkHome();
    return { base, arg };
  }
  let { base, arg } = parseHash();
  if (!R[base]) base = session ? 'dashboard' : 'welcome';
  if (session && P) {
    let need = {
      myworld: 'world',
      journey: 'world',
      city: 'world',
      explore: 'world',
      study: 'ai',
      talk: 'signs',
      signs: 'signs',
      play: 'games',
    }[base];
    if (base === 'learn' && /^make-(draw|write)/.test(arg || '')) need = 'draw';
    if (need && !feat(need) && !(need === 'ai' && aiCfg().url && aiCfg().key && planNow() !== 'free')) {
      arg = need;
      base = 'locked';
    }
  }
  if (!session && !PUBLIC.includes(base) && base !== 'onboard' && base !== 'pick') base = 'auth';
  if ((base === 'onboard' || base === 'pick') && !session && !OB.live) base = 'auth';
  if (session && (base === 'welcome' || base === 'auth') && !OB.live) base = 'dashboard';
  return { base, arg };
}

export const PAGE_TITLE = {
  community: 'Community - LahLahLearn',
  welcome: 'LahLahLearn - Fun, calm learning app for kids',
  home: 'About LahLahLearn - Calm learning made for your child',
  team: 'Our team - the people behind LahLahLearn',
  pricing: 'Plans and prices - LahLahLearn',
  auth: 'Log in or register - LahLahLearn',
  privacy: 'Privacy Policy - LahLahLearn',
  terms: 'Terms of Service - LahLahLearn',
  refunds: 'Refund Policy - LahLahLearn',
  cookies: 'Cookies and storage - LahLahLearn',
  contact: 'Contact - LahLahLearn',
  dashboard: 'My page - LahLahLearn',
  learn: 'Learn - LahLahLearn',
  explore: 'Play - LahLahLearn',
  care: 'Care Circle - LahLahLearn',
  profile: 'Settings - LahLahLearn',
  together: 'Together - LahLahLearn',
  journey: 'My journey - LahLahLearn',
  city: '3D City - LahLahLearn',
};

export function render(base, arg) {
  teardowns.forEach(f => {
    try {
      f();
    } catch (e) {}
  });
  setTeardowns([]);
  const pg = $('#page');
  pg.className = 'page' + (FULL.includes(base) ? ' full' : '');
  pg.dataset.r = base;
  pg.innerHTML = '';
  if (session && P && kidMode() && GROWN.includes(base)) {
    careNext = base + (arg ? '-' + arg : '');
    base = 'care';
    arg = '';
    pg.dataset.r = 'care';
  } else if (base !== 'care') careNext = ''; // whoever walks away from the PIN has changed their mind
  try {
    document.title = PAGE_TITLE[base] || 'LahLahLearn';
  } catch (e) {}
  set_cur(base);
  setCurArg(arg);
  if (
    (base === 'explore' && arg === 'island') ||
    ['dashboard', 'together', 'care', 'profile', 'study', 'home', 'pricing', 'helpers'].includes(base) ||
    (base === 'learn' && !arg)
  )
    setFromIsl(false);
  chrome();
  try {
    R[base](arg);
  } catch (e) {
    pg.innerHTML =
      '<div class="wrap" style="padding-top:40px"><div class="card"><h3>Something went wrong</h3><p class="muted">Please go back to the start page.</p></div></div>';
    console.error(e);
  }
  reveal(pg);
  window.scrollTo(0, 0);
  try {
    grGoSync();
  } catch (e) {}
  lbStart();
  guideSync();
  trialSync();
  mpEnhance();
}

function islBackSync() {
  const pg = $('#page');
  if (!pg) return;
  const want =
    fromIsl && session && ((cur === 'learn' && !!curArg && curArg !== 'quest') || (cur === 'world' && !!curArg) || cur === 'play');
  let el = $('#islback');
  if (!want) {
    if (el) el.remove();
    return;
  }
  if (el && pg.firstElementChild === el) return;
  if (!el) {
    el = document.createElement('div');
    el.id = 'islback';
    el.className = 'wrap';
    el.style.cssText = 'padding:0 0 12px';
    el.innerHTML =
      '<button class="btn sm ghost" data-go="explore-island"><span style="display:inline-flex;transform:rotate(180deg)">' +
      ic('arrow', 15) +
      '</span> Back to My World</button>';
  }
  pg.insertBefore(el, pg.firstChild);
}

export function route() {
  const { base, arg } = resolve();
  const wanted = base + (arg ? '-' + arg : '');
  if (location.hash !== '#' + wanted) {
    try {
      history.replaceState(null, '', '#' + wanted);
    } catch (e) {}
  }
  if (base !== 'journey') {
    if (JR_ON) jrKeep();
    set_JR_ON(false);
  }
  if (base !== 'city') {
    if (CT_ON) cityKeep();
    set_CT_ON(false);
  }
  if (base !== 'journey' && base !== 'city') document.body.classList.remove('jr-full');
  devRestore();
  document.documentElement.classList.toggle('nz', base === 'explore' || base === 'journey' || base === 'city');
  render(base, arg);
}

export function setCareNext(value) {
  return (careNext = value);
}

export function init() {
  try {
    new MutationObserver(islBackSync).observe($('#page'), { childList: true });
  } catch (e) {}
  addEventListener('hashchange', route);
  setTimeout(() => {
    try {
      pixWatch();
    } catch (e) {}
  }, 0);
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) {
      e.preventDefault();
      overlayClose();
      go(g.dataset.go);
    }
  });
}
