import { CAL_IC, ICON, QUEST_IC } from '../art/icons.js';
import { $, $$, esc, hashStr, todayStr } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { S, emit, save, zoneOpen } from '../core/save.js';
import { QUESTS } from './data.js';
import { giveItem, randomItem, revealCoins, revealItem } from '../rewards/items.js';
import { giveSticker } from '../rewards/levels.js';
import { sfx } from '../sound/audio.js';
import { W } from '../three/core.js';
import { addCoins, addGems, hud } from '../ui/hud.js';
import { bump, toast } from '../ui/messages.js';
import { closePanel, openPanel } from '../ui/panels.js';

/* ================= daily quests & gift calendar ================= */
function questText(q) {
  return QUESTS[q.k].t.replace('{n}', q.need);
}

export function questInit() {
  const d = todayStr();
  if (S.q.d === d && S.q.list && S.q.list.length) return;
  const keys = Object.keys(QUESTS).filter(k => k !== 'baby' || W.babies.some(b => b.st === 'hide' && zoneOpen(b.zi)));
  let x = hashStr(d + S.lvl),
    out = [];
  while (out.length < 3) {
    x = (Math.imul(x, 1103515245) + 12345) >>> 0;
    const k = keys[(x >>> 8) % keys.length];
    if (!out.includes(k)) out.push(k);
  }
  const tier = Math.min(2, (S.lvl / 5) | 0);
  S.q = { d, list: out.map(k => ({ k, need: QUESTS[k].n[tier], got: 0, claimed: 0 })), bonus: 0 };
  save();
}

export function questAdd(k, n) {
  if (!S.q || !S.q.list || !n) return;
  if (S.q.d !== todayStr()) questInit();
  const q = S.q.list.find(q => q.k === k);
  if (!q || q.got >= q.need) return;
  q.got = Math.min(q.need, q.got + n);
  if (q.got >= q.need) {
    sfx('star', 4);
    if (MODE().pops > 1) toast('Quest done! ' + questText(q) + '. Open Quests to claim it.');
    bump('#bquest');
    emit('quest-complete', { quest: k });
  }
  hud();
  save();
}

export function openQuests() {
  const list = S.q.list || [],
    all = list.every(q => q.claimed);
  openPanel(`<div class="ph"><h2>${ICON('scroll', 38)} Today's quests</h2><button class="x" aria-label="Close">${ICON('x', 22)}</button></div>
  <p class="mut w2only" style="margin:0 0 10px">New quests every day. Finish all 3 for a bonus chest!</p>
  ${list
    .map((q, i) => {
      const done = q.got >= q.need,
        pct = Math.round(Math.min(1, q.got / q.need) * 100);
      return `<div class="qrow${done ? ' done' : ''}"><span class="qi">${ICON(QUEST_IC[q.k] || 'star', 40)}</span><div class="qt"><b>${esc(questText(q))}</b><i><em style="width:${pct}%"></em></i><small>${Math.floor(q.got)} / ${q.need}<span class="w2only"> · reward 15 ${ICON('coin', 16)} + 1 ${ICON('gem', 16)}</span></small></div>${q.claimed ? `<span class="ok">${ICON('check', 34)}</span>` : done ? `<button class="btn sun sm" data-cl="${i}">Claim</button>` : ''}</div>`;
    })
    .join('')}
  <div class="qrow bonus${all && !S.q.bonus ? ' done' : ''}"><span class="qi">${ICON('gift', 40)}</span><div class="qt"><b>Bonus chest</b><small>${S.q.bonus ? 'Opened! Come back tomorrow.' : all ? 'Ready to open!' : 'Claim all 3 quests'}</small></div>${all && !S.q.bonus ? '<button class="btn go sm" id="qBonus">Open</button>' : ''}</div>
  <div class="cal">${Array.from({ length: 7 }, (_, k) => {
    const d = (S.cal.n - 1) % 7;
    return `<span class="${k <= d && S.cal.n ? 'on' : ''}">${ICON(CAL_IC[k], 26)}<small>Day ${k + 1}</small></span>`;
  }).join(
    '',
  )}</div><p class="mut w2only" style="font-size:.85rem;margin:6px 0 0">Gift calendar: one gift each day you play. Missing a day never resets it.</p>`);
  $$('#panel [data-cl]').forEach(
    b =>
      (b.onclick = () => {
        const q = S.q.list[+b.dataset.cl];
        if (q.claimed) return;
        q.claimed = 1;
        S.stats.quests++;
        if (S.stats.quests >= 5) giveSticker('x-quest');
        addCoins(15);
        addGems(1);
        sfx('chest');
        save();
        openQuests();
      }),
  );
  const bb = $('#qBonus');
  if (bb)
    bb.onclick = () => {
      S.q.bonus = 1;
      save();
      closePanel();
      const it = randomItem(300);
      if (it) {
        giveItem(it.id);
        revealItem(it.id, 'Bonus chest!');
      } else revealCoins(60, 'Bonus chest!');
      addGems(2);
    };
}
