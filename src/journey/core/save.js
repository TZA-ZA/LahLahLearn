import { QS, clamp } from './helpers.js';
import { ITEM } from '../shop/items.js';
import { CH2, N_STOPS, STOPS } from '../world/stops-plan.js';
import { NZ } from '../world/zones.js';

export let S;

/* ================= saved progress ================= */
export const SAVE_KEY = 'lahlah.journey.v2';

const memStore = {};

function lsGet(k) {
  try {
    return window.localStorage.getItem(k);
  } catch (e) {
    return k in memStore ? memStore[k] : null;
  }
}

export function lsSet(k, v) {
  try {
    window.localStorage.setItem(k, v);
  } catch (e) {
    memStore[k] = v;
  }
}

export function freshState() {
  return {
    v: 2,
    coins: 30,
    gems: 0,
    xp: 0,
    lvl: 1,
    round: 1,
    done: {},
    starTotal: 0,
    bridges: 0,
    magic: 0,
    maxZone: 0,
    chap: 0,
    owned: { 'b-pip': 1, 'h-none': 1, 'p-none': 1, 't-none': 1, 'home-tent': 1, 'r-car-red': 1, 'r-boat-row': 1 },
    equip: { buddy: 'b-pip', hat: 'h-none', pet: 'p-none', trail: 't-none', home: 'home-tent', car: 'r-car-red', boat: 'r-boat-row' },
    gearOff: {},
    babies: [],
    chests: [],
    pearls: [],
    stickers: {},
    stkNew: {},
    daily: { d: '', coins: {}, gift: 0, hello: {} },
    q: { d: '', list: [], bonus: 0 },
    cal: { n: 0, last: '' },
    stats: { swim: 0, dives: 0, jumps: 0, three: 0, stops: 0, quests: 0, drive: 0, row: 0, breaks: 0 },
    journeys: 0,
    seenNew: {},
    settings: { music: 1, sfx: 1, voice: 1, gfx: 'auto', tod: 'auto', mode: 'adventure', picked: 0, adj: {} },
    welcomed: 0,
  };
}

function loadState() {
  const f = freshState();
  let s = null;
  try {
    if (QS.get('reset') !== '1') s = JSON.parse(lsGet(SAVE_KEY) || 'null');
  } catch (e) {
    s = null;
  }
  if (!s || typeof s !== 'object' || s.v !== 2) {
    /* carry coins and shop items over from the first version */
    try {
      const o = JSON.parse(lsGet('lahlah.journey.v1') || 'null');
      if (o && o.v === 1 && QS.get('reset') !== '1') {
        f.coins = Math.max(f.coins, o.coins | 0);
        Object.keys(o.owned || {}).forEach(k => {
          if (ITEM[k]) f.owned[k] = 1;
        });
        Object.keys(o.equip || {}).forEach(k => {
          const id = o.equip[k];
          if (ITEM[id] && f.owned[id]) f.equip[k] = id;
        });
      }
    } catch (e) {}
    return f;
  }
  for (const k in f) if (s[k] === undefined || s[k] === null) s[k] = f[k];
  ['settings', 'equip', 'owned', 'daily', 'stats', 'q', 'cal', 'stickers', 'gearOff'].forEach(k => {
    s[k] = Object.assign({}, f[k], s[k]);
  });
  ['babies', 'chests', 'pearls'].forEach(k => {
    if (!Array.isArray(s[k])) s[k] = [];
  });
  Object.keys(s.equip).forEach(k => {
    if (!ITEM[s.equip[k]] || !s.owned[s.equip[k]]) s.equip[k] = f.equip[k];
  });
  if (!s.equip.buddy) s.equip.buddy = 'b-pip';
  s.bridges = clamp(s.bridges | 0, 0, NZ - 1);
  s.magic = clamp(s.magic | 0, 0, NZ);
  /* a child who reached the castle before there was a second chapter can go straight on */
  if (s.journeys > 0 && s.bridges < 8) {
    s.bridges = 8;
    s.maxZone = Math.max(s.maxZone | 0, 8);
    s.newIsles = 1;
  }
  return s;
}

let saveT = 0;

export function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => lsSet(SAVE_KEY, JSON.stringify(S)), 300);
}

export const nextStop = () => {
  const from = S.chap ? CH2 : 0;
  for (let i = from; i < N_STOPS; i++) if (!(i in S.done)) return i;
  for (let i = 0; i < from; i++) if (!(i in S.done)) return i;
  return N_STOPS - 1;
};

/* chapter 2 opens once the castle has been reached; then the child can pick either one */
export const chapter2 = () => S.bridges > 7;

export function playChapter(n) {
  S.chap = n && chapter2() ? 1 : 0;
  save();
}

export const stopOpen = i => i in S.done || i === nextStop();

/* islands the journey has reached: coins, treasure and gifts only appear there. Any island can be visited just to look around. */
export const earnedMax = () => Math.max(S.bridges, STOPS[nextStop()].zone);

export const zoneEarned = k => k <= earnedMax();

export const zoneOpen = zoneEarned;

export const diff = () => clamp(S.round, 1, 3);

export const needXP = l => 30 + l * 20;

export const gearOn = id => !!S.owned[id] && !S.gearOff[id];

export function emit(type, detail) {
  const d = Object.assign({ type }, detail || {});
  try {
    window.dispatchEvent(new CustomEvent('lahlah-journey', { detail: d }));
  } catch (e) {}
  try {
    if (window.parent && window.parent !== window)
      window.parent.postMessage(Object.assign({ source: 'lahlah-journey' }, d), location.origin);
  } catch (e) {}
}

export function set_S(value) {
  return (S = value);
}

export function init() {
  S = loadState();
  if (QS.get('demo') === '1') {
    S.magic = NZ;
    S.bridges = NZ - 1;
    S.maxZone = NZ - 1;
    S.coins = Math.max(S.coins, 3000);
    S.gems = Math.max(S.gems, 60);
    S.starTotal = Math.max(S.starTotal, 150);
    S.welcomed = 1;
    S.settings.picked = 1;
  }
  if (QS.get('magic') != null) S.magic = clamp(+QS.get('magic') | 0, 0, NZ);
}
