import { lsGet } from '../core/dom.js';
import { P } from '../core/state.js';

/* ---- Family account: up to 3 child profiles under one parent ---- */
export const KID_MAX = 3;

export let KIDS = null;

export let billCycle = 'month';

/* ---- Prices in the family's own currency (worked out from the device time zone, changeable on the Plans page).
   The same price points are set on the Stripe prices, so families are charged exactly what they see. ---- */
export const CUR_P = {
  MYR: [[60, 105, 135], 20, 'RM'],
  SGD: [[18, 30, 39], 6, 'S$'],
  USD: [[15, 24, 30], 5, 'US$'],
  EUR: [[15, 24, 30], 5, '€'],
  GBP: [[12, 21, 27], 4, '£'],
  AUD: [[21, 36, 45], 8, 'A$'],
  NZD: [[24, 39, 51], 9, 'NZ$'],
  CAD: [[21, 33, 42], 7, 'C$'],
  IDR: [[205000, 355000, 445000], 70000, 'Rp'],
  THB: [[479, 839, 1049], 159, '฿'],
  PHP: [[839, 1439, 1859], 259, '₱'],
  VND: [[355000, 625000, 805000], 118000, '₫'],
  INR: [[1199, 2099, 2699], 399, '₹'],
  HKD: [[117, 207, 255], 38, 'HK$'],
  JPY: [[2099, 3599, 4499], 699, '¥'],
  KRW: [[20000, 33000, 44000], 7000, '₩'],
  CNY: [[105, 177, 237], 34, 'CN¥'],
  AED: [[57, 96, 126], 18, 'AED '],
};

export const CUR_N = {
  MYR: 'Malaysian ringgit',
  SGD: 'Singapore dollar',
  USD: 'US dollar',
  EUR: 'Euro',
  GBP: 'British pound',
  AUD: 'Australian dollar',
  NZD: 'New Zealand dollar',
  CAD: 'Canadian dollar',
  IDR: 'Indonesian rupiah',
  THB: 'Thai baht',
  PHP: 'Philippine peso',
  VND: 'Vietnamese dong',
  INR: 'Indian rupee',
  HKD: 'Hong Kong dollar',
  JPY: 'Japanese yen',
  KRW: 'Korean won',
  CNY: 'Chinese yuan',
  AED: 'UAE dirham',
};

function curDetect() {
  try {
    const s = lsGet('ll.cur');
    if (s && CUR_P[s]) return s;
  } catch (e) {}
  let tz = '';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch (e) {}
  const T = {
    'Asia/Kuala_Lumpur': 'MYR',
    'Asia/Kuching': 'MYR',
    'Asia/Singapore': 'SGD',
    'Asia/Jakarta': 'IDR',
    'Asia/Makassar': 'IDR',
    'Asia/Jayapura': 'IDR',
    'Asia/Pontianak': 'IDR',
    'Asia/Bangkok': 'THB',
    'Asia/Manila': 'PHP',
    'Asia/Ho_Chi_Minh': 'VND',
    'Asia/Saigon': 'VND',
    'Asia/Kolkata': 'INR',
    'Asia/Calcutta': 'INR',
    'Asia/Hong_Kong': 'HKD',
    'Asia/Tokyo': 'JPY',
    'Asia/Seoul': 'KRW',
    'Asia/Shanghai': 'CNY',
    'Asia/Chongqing': 'CNY',
    'Asia/Urumqi': 'CNY',
    'Asia/Dubai': 'AED',
    'Pacific/Auckland': 'NZD',
    'Europe/London': 'GBP',
    'America/Toronto': 'CAD',
    'America/Vancouver': 'CAD',
    'America/Edmonton': 'CAD',
    'America/Winnipeg': 'CAD',
    'America/Halifax': 'CAD',
    'America/Regina': 'CAD',
    'America/St_Johns': 'CAD',
    'Pacific/Honolulu': 'USD',
  };
  if (T[tz]) return T[tz];
  if (/^Australia\//.test(tz)) return 'AUD';
  if (
    /^Europe\/(Amsterdam|Athens|Berlin|Bratislava|Brussels|Dublin|Helsinki|Lisbon|Ljubljana|Luxembourg|Madrid|Malta|Monaco|Paris|Riga|Rome|Tallinn|Vienna|Vilnius|Zagreb|Nicosia|San_Marino|Vatican|Andorra)$/.test(
      tz,
    )
  )
    return 'EUR';
  if (/^America\//.test(tz)) return 'USD';
  const reg = ((navigator.language || '').split('-')[1] || '').toUpperCase();
  const R2 = {
    MY: 'MYR',
    SG: 'SGD',
    US: 'USD',
    GB: 'GBP',
    AU: 'AUD',
    NZ: 'NZD',
    CA: 'CAD',
    ID: 'IDR',
    TH: 'THB',
    PH: 'PHP',
    VN: 'VND',
    IN: 'INR',
    HK: 'HKD',
    JP: 'JPY',
    KR: 'KRW',
    CN: 'CNY',
    AE: 'AED',
    DE: 'EUR',
    FR: 'EUR',
    ES: 'EUR',
    IT: 'EUR',
    NL: 'EUR',
    IE: 'EUR',
    PT: 'EUR',
    AT: 'EUR',
    BE: 'EUR',
    FI: 'EUR',
  };
  return R2[reg] || 'USD';
}

/* Essentials = build your own plan: a lower base price, and parents switch extras on or off.
   Prices are in MYR for 1 child a month and scale to other currencies by the Family price. The same numbers are in scripts/stripe-setup.mjs. */
export const ESS_BASE = 25;

export const ESS_X = [
  ['world', 'My World', 'globe', '3D World and 3D Journey: walk, drive, row and explore islands.', 8],
  ['care', 'Care Circle', 'users', 'Share progress with teachers and therapists.', 8],
  ['reports', 'Weekly reports', 'chart', 'A progress report by email every week.', 5],
  ['checkups', 'Check-ups', 'heart', 'Book check-ups with a therapist.', 5],
  ['ai', 'Pip AI', 'spark', 'Chat and study with Pip. 1,000 AI credits a month.', 15],
];

const ESS_KIDS = [1, 1.75, 2.25];

export let ESS = null;

export const essOn = () =>
  ESS || (ESS = Object.fromEntries(ESS_X.map(x => [x[0], !!(P && P.plan === 'learn' && P.addons && P.addons[x[0]])])));

function essNice(v) {
  if (['JPY', 'KRW', 'VND', 'IDR'].includes(CUR) || v >= 1000) return v >= 10000 ? Math.round(v / 500) * 500 : Math.round(v / 10) * 10;
  return Math.round(v);
}

const essCur = myr => essNice((myr * CUR_P[CUR][0][0]) / 60);

export const essPart = (myr, n) => essCur(myr * ESS_KIDS[n - 1]);

export function essAmt(n, on) {
  on = on || essOn();
  return essPart(ESS_BASE, n) + ESS_X.filter(x => on[x[0]]).reduce((a, x) => a + essPart(x[4], n), 0);
}

/* Is a feature part of this family's plan? Free has only the daily lessons. Essentials switches the extras on or off. */
export const PLAN_BASIC = [
  ['buddy', 'Pip, your buddy', 'spark', 'Talk and play with Pip.'],
  ['calm', 'Calm breaks', 'heart', 'A quiet corner to breathe and rest. Free for everybody.'],
  ['signs', 'Picture cards and hand signs', 'hand', 'Say things with pictures and signs.'],
  ['games', 'Memory games', 'game', 'Flip the cards and find the pairs.'],
  ['draw', 'Drawing and tracing', 'pen', 'Draw pictures and trace letters.'],
];

/* What a new family starts with. Everything is free while we are building, so everything is switched on.
   When payments begin, set this to 'free' (and the default of families.plan in the database). */
export const START_PLAN = 'family';

export const planNow = () => (P && P.plan) || 'free';

export const feat = k => {
  if (k === 'calm' || k === 'signs') return true; /* a child who needs a rest, or a way to say something, gets it on every plan */
  const p = planNow();
  if (p === 'free') return false;
  if (p === 'learn' && ESS_X.some(x => x[0] === k)) return !!(P && P.addons && P.addons[k]);
  return true;
};

export const CUR_SN = {
  MYR: 14,
  SGD: 4,
  USD: 4,
  EUR: 4,
  GBP: 3,
  AUD: 6,
  NZD: 6,
  CAD: 5,
  IDR: 49000,
  THB: 109,
  PHP: 179,
  VND: 83000,
  INR: 279,
  HKD: 27,
  JPY: 489,
  KRW: 4900,
  CNY: 24,
  AED: 13,
};

export let CUR = 'MYR';

export let schN = 15;

export let schAI = true;

export const FAM = {};

const FAMW = {};

export const SCH_MIN = 15;

export const SCH_MAX = 500;

export function setCur(c) {
  CUR = CUR_P[c] ? c : 'USD';
  const p = CUR_P[CUR][0];
  [1, 2, 3].forEach(n => {
    FAM[n] = p[n - 1];
    FAMW[n] = p[n - 1] * 2;
  });
}

export const curSym = () => CUR_P[CUR][2];

export const curNum = v => {
  const z = ['JPY', 'KRW', 'VND', 'IDR'].includes(CUR);
  const n = z ? Math.round(v) : Math.round(v * 100) / 100,
    d = Number.isInteger(n) ? 0 : 2;
  return n.toLocaleString('en', { minimumFractionDigits: d, maximumFractionDigits: d });
};

export const rmTxt = v => curSym() + curNum(v);

export function set_KIDS(value) {
  return (KIDS = value);
}
export function setBillCycle(value) {
  return (billCycle = value);
}
export function setSchN(value) {
  return (schN = value);
}
export function setSchAI(value) {
  return (schAI = value);
}

export function init() {
  /* the old "preview a plan" mode is gone now that every plan is free to switch on */
  try {
    localStorage.removeItem('ll.planTest');
  } catch (e) {}
  setCur(curDetect());
}
