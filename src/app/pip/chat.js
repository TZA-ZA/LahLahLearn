import { nfyAdd } from '../care/alerts.js';
import { CLOUD } from '../cloud/client.js';
import { $, esc, pick } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { P } from '../core/state.js';
import { tr } from '../i18n/translate.js';
import { askPip } from './ask.js';
import { aiCfg } from './config.js';
import { aiBal, aiModel, aiOutMsg, aiPreview } from './credits.js';
import { KS_REPLY, ksCheck, ksClean } from './kind-words.js';
import { pipScripted } from './local-answers.js';
import { memAnswer, memBind, memGet, memPanelHTML, memRemember } from './memory.js';
import { AI_THINK, aiLoader } from './voice-input.js';
import { nudge } from '../../features/watch/bridge';
import { pipSay } from '../voice/moods.js';

/* Typing-pause / delete-rate fatigue tracker: feeds the EXISTING nudge()/autoCalm() pipeline */
export function trackTyping(el) {
  let last = Date.now(),
    win = [];
  const onKey = e => {
    const now = Date.now(),
      gap = now - last;
    last = now;
    const del = e.key === 'Backspace' || e.key === 'Delete';
    win.push({ t: now, del });
    win = win.filter(w => now - w.t < 30000);
    const dels = win.filter(w => w.del).length;
    if (win.length >= 8 && dels / win.length > 0.45) nudge('focus');
    if (gap > 14000 && gap < 180000 && win.length > 3) nudge('tired');
  };
  el.addEventListener('keydown', onKey);
  return () => {
    try {
      el.removeEventListener('keydown', onKey);
    } catch (e) {}
  };
}

export const PIPCHAT = { msgs: [], rec: null, listening: false };

const tpChoices = t => {
  const o = [];
  String(t)
    .split('\n')
    .forEach(l => {
      const m = l.match(/^\s*([1-3])[.)]\s+(.{2,80})$/);
      if (m) o.push(m[2].trim());
    });
  return o.length >= 2 ? o : [];
};

const tpCostNote = m =>
  m.r !== 'pip'
    ? ''
    : m.cost
      ? `<small class="tp-cost">${tr('Used')} ${m.cost} ${tr(m.cost > 1 ? 'credits' : 'credit')} · ${esc(tr(m.cm || ''))}</small>`
      : m.off
        ? `<small class="tp-cost off">${tr('Simple answer. Pip’s thinking helper is offline, so no credits were used.')}</small>`
        : '';

export function tpBubbles(msgs) {
  const last = msgs.length - 1;
  return msgs
    .map(
      (m, i) =>
        `<div class="tpb ${m.r}${m.hl ? ' hl' : ''}" data-i="${i}">${
          m.r === 'pip'
            ? esc(
                String(m.t)
                  .split('\n')
                  .filter(l => !/^\s*[1-3][.)]\s+/.test(l) || tpChoices(m.t).length < 2)
                  .join('\n'),
              )
            : esc(m.t)
        }${
          m.r === 'pip' && tpChoices(m.t).length
            ? `<span class="tp-ch">${tpChoices(m.t)
                .map(
                  (c, j) =>
                    `<button class="tp-cb" data-choice="${j + 1}. ${esc(c)}" ${i === last ? '' : 'disabled'}><b>${j + 1}</b>${esc(c)}</button>`,
                )
                .join('')}</span>`
            : ''
        }${m.mem ? `<button class="tp-memc" data-memc>${ic('bookmark', 12)}<span>${m.mem.replaced ? 'Memory updated' : 'Saved to memory'}<small> · ${esc(m.mem.t)}</small></span></button>` : ''}${tpCostNote(m)}</div>`,
    )
    .join('');
}

export async function tpSend(box, mode, text) {
  if (!text || !text.trim() || PIPCHAT.busy) return;
  PIPCHAT.busy = true;
  {
    const ks = ksCheck(text);
    if (ks) {
      const keep = ks === 'hurt' || ks === 'harm' || ks === 'mean';
      PIPCHAT.msgs.push({ r: 'me', t: keep ? text : '(a word that is not for our chat)' });
      const rp = KS_REPLY[ks];
      PIPCHAT.msgs.push({ r: 'pip', t: rp });
      PIPCHAT.busy = false;
      try {
        if (ks !== 'mean')
          nfyAdd(
            'safety',
            ks === 'hurt'
              ? `${P.name} wrote something to Pip that may mean they are upset or unsafe. Please check in with them.`
              : ks === 'harm'
                ? `${P.name} wrote something angry to Pip about hurting someone. It may help to talk about big feelings together.`
                : `Pip stopped a word that is not for kids in ${P.name}'s chat.`,
          );
      } catch (e) {}
      const w = $('.tpchat', box);
      if (w) {
        w.innerHTML = tpBubbles(PIPCHAT.msgs);
        w.scrollTop = w.scrollHeight;
      }
      if (P && P.prefs && P.prefs.voice) pipSay(rp);
      return;
    }
  }
  /* the same question again: no credit is used, Pip points back to the answer above */
  {
    const nrm = t =>
        String(t)
          .toLowerCase()
          .replace(/[^\p{L}\p{N}\s]/gu, ' ')
          .replace(/\s+/g, ' ')
          .trim(),
      q = nrm(text),
      W = new Set(q.split(' '));
    let hit = -1;
    for (let i = PIPCHAT.msgs.length - 1; i >= 0; i--) {
      const m = PIPCHAT.msgs[i];
      if (m.r !== 'me' || m.rep || !PIPCHAT.msgs[i + 1] || PIPCHAT.msgs[i + 1].r !== 'pip') continue;
      const o = nrm(m.t);
      if (o === q) {
        hit = i;
        break;
      }
      const O = new Set(o.split(' '));
      const inter = [...W].filter(x => O.has(x)).length,
        uni = new Set([...W, ...O]).size;
      if (q.length > 12 && uni && inter / uni >= 0.85) {
        hit = i;
        break;
      }
    }
    if (hit >= 0 && q.length > 1) {
      PIPCHAT.msgs.forEach(m => (m.hl = false));
      PIPCHAT.msgs[hit + 1].hl = true;
      const rp = pick([
        tr('You asked me that just now! Look up at my answer.'),
        tr('Same question! My answer is just above. Can you ask it a new way?'),
        tr('I answered that one already. Look up, or ask me something new!'),
      ]);
      PIPCHAT.msgs.push({ r: 'me', t: text, rep: true }, { r: 'pip', t: rp + ' 👆', free: true });
      PIPCHAT.busy = false;
      const w = $('.tpchat', box);
      if (w) {
        w.innerHTML = tpBubbles(PIPCHAT.msgs);
        const tgt = w.querySelector(`[data-i="${hit + 1}"]`);
        w.scrollTop = w.scrollHeight;
        if (tgt) setTimeout(() => tgt.scrollIntoView({ behavior: 'smooth', block: 'center' }), 700);
      }
      setTimeout(() => {
        PIPCHAT.msgs.forEach(m => (m.hl = false));
      }, 3000);
      if (P && P.prefs && P.prefs.voice) pipSay(rp);
      return;
    }
  }
  PIPCHAT.msgs.push({ r: 'me', t: text });
  const mem = memRemember(text);
  const wrap = $('.tpchat', box);
  if (wrap) {
    wrap.innerHTML = tpBubbles(PIPCHAT.msgs) + aiLoader();
    wrap.scrollTop = wrap.scrollHeight;
  }
  let ti = 0;
  const shim = setInterval(() => {
    const s = $('#aiShim');
    if (!s) {
      clearInterval(shim);
      return;
    }
    ti = (ti + 1) % AI_THINK.length;
    s.classList.remove('sw');
    void s.offsetWidth;
    s.classList.add('sw');
    s.textContent = AI_THINK[ti];
  }, 1500);
  const hist = PIPCHAT.msgs.slice(0, -1).map(m => ({ role: m.r === 'me' ? 'user' : 'assistant', content: m.t }));
  let reply = memAnswer(text);
  const outOfCredits = !(aiCfg().url && aiCfg().key) && aiBal().left < aiModel().cost && ((CLOUD.on && CLOUD.user) || aiPreview());
  if (!reply && outOfCredits) {
    reply = pipScripted(text, mode, false);
    if (!PIPCHAT.outSaid) {
      PIPCHAT.outSaid = 1;
      reply = aiOutMsg() + ' ' + reply;
    }
  } else if (!reply) reply = (await Promise.all([askPip(text, hist, mode), new Promise(r => setTimeout(r, 900))]))[0];
  clearInterval(shim);
  reply = ksClean(reply);
  PIPCHAT.msgs.push({
    r: 'pip',
    t: reply,
    mem: mem ? { t: mem.it.t, replaced: mem.replaced } : null,
    cost: PIPCHAT.cost || 0,
    cm: PIPCHAT.cost ? aiModel().name : '',
    off: !!PIPCHAT.off,
  });
  PIPCHAT.cost = 0;
  PIPCHAT.off = false;
  PIPCHAT.busy = false;
  if ($('.tpchat', box)) {
    $('.tpchat', box).innerHTML = tpBubbles(PIPCHAT.msgs);
    $('.tpchat', box).scrollTop = $('.tpchat', box).scrollHeight;
  }
  try {
    tpBar(box);
  } catch (e) {}
  if (P && P.prefs && P.prefs.voice) pipSay(reply);
}

export function tpBar(box) {
  const b = aiBal(),
    m = aiModel(),
    n = memGet().items.length,
    cr = $('#tpCr', box),
    mb = $('#tpMemN', box);
  if (cr) {
    cr.textContent = b.left.toLocaleString() + ' credits';
    cr.classList.toggle('low', b.left < m.cost * 5);
  }
  if (mb) mb.textContent = n;
  const mm = $('#tpMm', box);
  if (mm && !mm.hidden) {
    mm.innerHTML = memPanelHTML();
    memBind(mm, () => tpBar(box));
  }
}
