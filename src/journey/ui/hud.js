import { ICON, itemPic } from '../art/icons.js';
import { $, esc } from '../core/helpers.js';
import { MODE } from '../core/play-styles.js';
import { S, needXP, save } from '../core/save.js';
import { levelUp } from '../rewards/levels.js';
import { ITEMS } from '../shop/items.js';
import { sfx } from '../sound/audio.js';
import { bump, floatText } from './messages.js';

/* ================= HUD ================= */
export function nextGoal() {
  const c = ITEMS.filter(x => !S.owned[x.id] && !x.special && x.cat !== 'buddy' && (x.gems ? x.gems > S.gems : x.price > S.coins)).sort(
    (a, b) => (a.gems ? a.gems * 40 : a.price) - (b.gems ? b.gems * 40 : b.price),
  )[0];
  return c || null;
}

export function hud() {
  $('#coins').textContent = S.coins;
  $('#gems').textContent = S.gems;
  $('#stars').textContent = S.starTotal;
  $('#lvn').textContent = S.lvl;
  $('#lvl').style.setProperty('--p', Math.round((S.xp / needXP(S.lvl)) * 100));
  $('#lvl').setAttribute('aria-label', 'Level ' + S.lvl);
  const sb = $('#bshop'),
    can = ITEMS.some(x => !S.owned[x.id] && x.cat !== 'buddy' && !x.special && (x.gems ? x.gems <= S.gems : x.price <= S.coins));
  sb.classList.toggle('has', can);
  const qd = (S.q.list || []).filter(q => q.got >= q.need).length,
    qb = $('#bquest');
  qb.querySelector('b').textContent = qd + '/' + (S.q.list || []).length;
  qb.classList.toggle(
    'has',
    (S.q.list || []).some(q => q.got >= q.need && !q.claimed),
  );
  $('#balbum').classList.toggle('has', Object.keys(S.stkNew).length > 0);
  // a dot on the menu only when a reward is waiting
  $('#bmenu').classList.toggle('has', qb.classList.contains('has'));
  $('#purse').innerHTML = `${ICON('coin', 26)}<b>${S.coins}</b>${ICON('gem', 26)}<b>${S.gems}</b>${ICON('star', 26)}<b>${S.starTotal}</b>`;
  const g = MODE().minimal ? null : nextGoal(),
    gl = $('#goal');
  if (g) {
    const have = g.gems ? S.gems : S.coins,
      need = g.gems || g.price;
    gl.hidden = false;
    gl.innerHTML = `<span class="gp">${itemPic(g, 32)}</span><div><small>Next: ${esc(g.name)}</small><i><em style="width:${Math.min(100, Math.round((have / need) * 100))}%"></em></i></div><b>${have}/${need}${ICON(g.gems ? 'gem' : 'coin', 18)}</b>`;
  } else gl.hidden = true;
}

export function addCoins(n, sx, sy) {
  if (!n) return;
  S.coins = Math.max(0, S.coins + n);
  save();
  hud();
  bump('#pcoin');
  if (sx != null) floatText('+' + n + ' 🪙', sx, sy);
}

export function addGems(n, sx, sy) {
  if (!n) return;
  S.gems = Math.max(0, S.gems + n);
  save();
  hud();
  bump('#pgem');
  sfx('gem');
  if (sx != null) floatText('+' + n + ' 💎', sx, sy, '#8fe3ff');
}

export function addXP(n) {
  S.xp += n;
  while (S.xp >= needXP(S.lvl)) {
    S.xp -= needXP(S.lvl);
    S.lvl++;
    levelUp(S.lvl);
  }
  save();
  hud();
}
