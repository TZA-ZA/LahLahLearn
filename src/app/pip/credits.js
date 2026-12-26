import { feat, planNow } from '../billing/prices.js';
import { lsGet } from '../core/dom.js';
import { save } from '../core/progress.js';
import { G, P } from '../core/state.js';

/* ===== Pip AI: credits per model, a thinking loader, voice input with a live waveform, and a memory the family can see and edit ===== */
export const AI_MODELS = [
  { id: 'quick', name: 'Pip Quick', cost: 1, d: 'Fast, simple answers. Best for most questions.' },
  { id: 'smart', name: 'Pip Smart', cost: 3, d: 'Thinks a little longer. Better explanations.' },
  { id: 'deep', name: 'Pip Deep', cost: 8, d: 'Thinks the longest. For tricky questions only.' },
];

const AI_ALLOW = { free: 0, learn: 0, family: 1000 };

export const PLAN_N = { free: 'Free', learn: 'Essentials', family: 'Family', school: 'School' };

export const planName = p => PLAN_N[p || planNow()] || 'Free';

export const AI_PACKS = [
  { id: 's', n: 500 },
  { id: 'm', n: 2000 },
  { id: 'l', n: 6000 },
];

export const AI_PACK_P = {
  MYR: [49, 179, 499],
  SGD: [14.5, 54, 154],
  USD: [12.0, 45, 125],
  EUR: [12.0, 45, 125],
  GBP: [10.0, 36, 102],
  AUD: [19.5, 72, 192],
  NZD: [19.5, 78, 218],
  CAD: [17.0, 63, 173],
  IDR: [167000, 620000, 1725000],
  THB: [379, 1419, 3829],
  PHP: [679, 2489, 6899],
  VND: [285000, 1060000, 2930000],
  INR: [969, 3569, 9969],
  HKD: [93, 346, 960],
  JPY: [1749, 6309, 17639],
  KRW: [16000, 57000, 160000],
  CNY: [83, 298, 832],
  AED: [44, 167, 461],
};

export const aiModel = () => AI_MODELS.find(m => m.id === ((P && P.aiModel) || 'quick')) || AI_MODELS[0];

export const aiAllow = () => (feat('ai') ? (planNow() === 'school' ? 300 : AI_ALLOW.family) : 0);

const aiMonth = () => new Date().toISOString().slice(0, 7);

export const aiPreview = () => false;

export function aiBal() {
  /* local view of the balance; the server's number wins whenever it sends one */
  if (!G) return { left: 0, allow: aiAllow(), bonus: 0 };
  /* plan preview: credits follow the plan being previewed, counted on this device only */
  if (aiPreview()) {
    const q = (G.aiPrev =
      G.aiPrev && G.aiPrev.m === aiMonth() && G.aiPrev.p === lsGet('ll.planTest')
        ? G.aiPrev
        : { m: aiMonth(), p: lsGet('ll.planTest'), used: 0 });
    return { left: Math.max(0, aiAllow() - q.used), allow: aiAllow(), bonus: 0, preview: true };
  }
  const a = (G.ai = G.ai && typeof G.ai === 'object' ? G.ai : { m: aiMonth(), used: 0, bonus: 0 });
  if (a.m !== aiMonth()) {
    a.m = aiMonth();
    a.used = 0;
  }
  if (typeof a.srv === 'number' && a.srvAt && Date.now() - a.srvAt < 864e5) return { left: a.srv, allow: aiAllow(), bonus: a.bonus || 0 };
  return { left: Math.max(0, aiAllow() - a.used) + (a.bonus || 0), allow: aiAllow(), bonus: a.bonus || 0 };
}

export function aiSpendLocal(cost) {
  if (aiPreview()) {
    aiBal();
    G.aiPrev.used += cost;
    save();
    return;
  }
  const a = (aiBal(), G.ai);
  const m = Math.max(0, aiAllow() - a.used),
    tm = Math.min(m, cost);
  a.used += tm;
  a.bonus = Math.max(0, (a.bonus || 0) - (cost - tm));
  if (typeof a.srv === 'number') a.srv = Math.max(0, a.srv - cost);
  save();
}

export const aiOutMsg = () =>
  `Pip's thinking helper has used all its credits for this month, so Pip will give simple answers for now. A grown-up can add more in Plans.`;
