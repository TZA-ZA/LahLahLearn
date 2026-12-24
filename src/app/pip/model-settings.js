import { demoNotice } from '../billing/launch.js';
import { CUR, curNum, curSym } from '../billing/prices.js';
import { careDraw } from '../care/overview.js';
import { CLOUD, cloudLive } from '../cloud/client.js';
import { $, $$, esc, lsGet, lsSet, toast } from '../core/dom.js';
import { ic } from '../core/icons.js';
import { save } from '../core/progress.js';
import { teardowns } from '../core/routes.js';
import { P, UID } from '../core/state.js';
import { calmMotion } from '../core/theme.js';
import { askPip } from './ask.js';
import { AI_OWN } from './config.js';
import { AI_MODELS, AI_PACK_P, aiAllow, aiBal, aiModel, planName } from './credits.js';
import { memBind, memPanelHTML } from './memory.js';

/* ---- Care Circle settings: choose Pip's model, see credits, manage memory ---- */
export const tpModelIn = () =>
  `<span class="ai-gl" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i <= AI_MODELS.indexOf(aiModel()) + 1 ? 'on' : ''}" style="height:${i * 3 + 2}px"></i>`).join('')}</span>${aiModel().name}<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`;

/* switch Pip's model straight from the chat */
export function tpModelBind(box) {
  const b = $('#tpModel', box),
    mp = $('#tpMp', box);
  if (!b || !mp) return;
  const draw = () => {
    const m = aiModel();
    mp.innerHTML = AI_MODELS.map(
      x =>
        `<button role="radio" aria-checked="${x.id === m.id}" data-tpm="${x.id}"><b>${x.name}</b><small>${esc(x.d)}</small><span class="tn">${x.cost} credit${x.cost > 1 ? 's' : ''}</span></button>`,
    ).join('');
    $$('[data-tpm]', mp).forEach((o, i, all) => {
      o.onclick = () => {
        P.aiModel = o.dataset.tpm;
        save(true);
        b.innerHTML = tpModelIn();
        b.title = aiModel().d;
        shut();
        toast(`Pip will use ${aiModel().name}.`);
        b.focus();
      };
      o.onkeydown = e => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (e.key === 'Escape') {
          e.preventDefault();
          shut();
          b.focus();
          return;
        }
        if (!d) return;
        e.preventDefault();
        all[(i + d + all.length) % all.length].focus();
      };
    });
  };
  const out = e => {
    if (!e.target.closest('.tp-mw')) shut();
  };
  const shut = () => {
    mp.hidden = true;
    b.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', out, true);
  };
  b.onclick = () => {
    if (!mp.hidden) {
      shut();
      return;
    }
    draw();
    mp.hidden = false;
    b.setAttribute('aria-expanded', 'true');
    document.addEventListener('click', out, true);
    const on = mp.querySelector('[aria-checked="true"]');
    if (on) on.focus({ preventScroll: true });
    try {
      mp.scrollIntoView({ block: 'nearest', behavior: calmMotion() ? 'auto' : 'smooth' });
    } catch (e) {}
  };
  teardowns.push(shut);
}

export function aiSetHTML() {
  const b = aiBal(),
    m = aiModel(),
    pct = Math.min(100, (b.left / Math.max(1, b.allow + b.bonus)) * 100);
  return `<section class="gr-sec ai-set"><div class="gr-sh"><div><h3>Pip AI</h3><p class="muted small">Each answer from Pip's thinking helper uses credits. ${planName()} includes ${aiAllow().toLocaleString()} credits a month.${aiAllow() < 1000 ? ' Family, or Essentials with Pip AI, gives 1,000. You can also use your own AI account below.' : ''}</p></div></div>
   <div class="ai-meter"><div class="ai-mt"><b class="tn">${b.left.toLocaleString()}</b><span>credits left this month${b.bonus ? ` (includes ${b.bonus.toLocaleString()} bought)` : ''}</span></div><div class="ai-bar"><i style="width:${pct}%"></i></div></div>
   <div class="ai-models" role="radiogroup" aria-label="Pip's thinking helper">${AI_MODELS.map(x => `<button role="radio" aria-checked="${x.id === m.id}" data-am="${x.id}"><span class="ai-gl" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i <= AI_MODELS.indexOf(x) + 1 ? 'on' : ''}" style="height:${i * 4 + 2}px"></i>`).join('')}</span><span class="ai-mn"><b>${x.name}</b><small>${x.d}</small></span><span class="ai-c tn">${x.cost} credit${x.cost > 1 ? 's' : ''}</span></button>`).join('')}</div>
   <div class="row" style="gap:10px;align-items:center"><button class="btn sm" data-go="pricing-credits">${ic('plus', 15)} Add credits</button><span class="muted small">Packs from ${curSym()}${curNum(AI_PACK_P[CUR][0])}. Bought credits never expire.</span></div></section>
   ${aiOwnHTML()}
   <section class="gr-sec"><div class="gr-sh"><div><h3>What Pip remembers</h3><p class="muted small">Small things ${esc(P.name)} told Pip. Edit or forget any of them.</p></div></div><div class="mm" id="mmSet">${memPanelHTML()}</div></section>`;
}

export function aiOwnHTML() {
  let c = {};
  try {
    c = JSON.parse(lsGet('ll.ai') || '{}') || {};
  } catch (e) {}
  const pv = c.provider || (c.url ? 'custom' : 'openai'),
    on = !!(c.url && c.key);
  return `<section class="gr-sec ai-own"><div class="gr-sh"><div><h3>Use your own AI account</h3><p class="muted small">Make Pip smarter with an AI service you already pay for. Pip then answers with it and no LahLahLearn credits are used. Pip's kid-safe rules and word filter still apply.</p></div>${on ? '<span class="chip ok">On</span>' : ''}</div>
   <div class="ai-of"><label><span>AI service</span><select class="in" id="aoPv">${AI_OWN.map(x => `<option value="${x[0]}" ${x[0] === pv ? 'selected' : ''}>${x[1]}</option>`).join('')}</select></label>
    <label id="aoUrlL" ${pv === 'custom' ? '' : 'hidden'}><span>Address (chat completions URL)</span><input class="in" id="aoUrl" type="url" placeholder="https://…/v1/chat/completions" value="${esc(pv === 'custom' ? c.url || '' : '')}"></label>
    <label><span>API key</span><input class="in" id="aoKey" type="password" autocomplete="off" spellcheck="false" placeholder="${on ? 'Saved. Type a new key to replace it' : 'Paste your key'}"></label>
    <label><span>Model</span><input class="in" id="aoMd" placeholder="${esc((AI_OWN.find(x => x[0] === pv) || [])[3] || 'model name')}" value="${esc(c.model || '')}"></label></div>
   <p class="muted small">The key stays on this device only and goes straight to that service. Do not use a key you share with others.</p>
   <div class="row" style="gap:10px;flex-wrap:wrap"><button class="btn pri sm" id="aoSave">Save</button><button class="btn sm" id="aoTest" ${on ? '' : 'disabled'}>Test it</button>${on ? '<button class="btn ghost sm" id="aoOff">Remove</button>' : ''}<span class="small" id="aoMsg" role="status"></span></div></section>`;
}

export function aiOwnBind(sec, redo) {
  redo = redo || careDraw;
  const pv = $('#aoPv', sec);
  if (!pv) return;
  const msg = t => {
    $('#aoMsg', sec).textContent = t;
  };
  pv.onchange = () => {
    $('#aoUrlL', sec).hidden = pv.value !== 'custom';
    $('#aoMd', sec).placeholder = (AI_OWN.find(x => x[0] === pv.value) || [])[3] || 'model name';
  };
  $('#aoSave', sec).onclick = () => {
    let c = {};
    try {
      c = JSON.parse(lsGet('ll.ai') || '{}') || {};
    } catch (e) {}
    const P0 = AI_OWN.find(x => x[0] === pv.value),
      url = pv.value === 'custom' ? $('#aoUrl', sec).value.trim() : P0[2],
      key = $('#aoKey', sec).value.trim() || c.key || '';
    if (!/^https:\/\//.test(url)) {
      msg('Please type an address that starts with https://');
      return;
    }
    if (!key) {
      msg('Please paste your API key.');
      return;
    }
    lsSet(
      'll.ai',
      JSON.stringify({
        provider: pv.value,
        url,
        key,
        model: $('#aoMd', sec).value.trim() || P0[3] || '',
        header: 'Authorization',
        prefix: 'Bearer ',
      }),
    );
    toast('Pip will use your AI account on this device.');
    redo();
  };
  const off = $('#aoOff', sec);
  if (off)
    off.onclick = () => {
      lsSet('ll.ai', '{}');
      toast('Removed. Pip is back to normal.');
      redo();
    };
  const ts = $('#aoTest', sec);
  if (ts)
    ts.onclick = async () => {
      ts.disabled = true;
      msg('Asking Pip…');
      const r = await askPip('Say hello in five words.', [], 'chat');
      ts.disabled = false;
      msg(r && !/^(Hmm|Sorry)/.test(r) ? 'It works: ' + r : 'It did not answer. Check the key and the model name.');
    };
}

export function aiSetBind(sec) {
  aiOwnBind(sec);
  $$('[data-am]', sec).forEach(
    b =>
      (b.onclick = () => {
        P.aiModel = b.dataset.am;
        save(true);
        $$('[data-am]', sec).forEach(x => x.setAttribute('aria-checked', x === b));
        toast(`Pip will use ${aiModel().name}.`);
      }),
  );
  $$('[data-am]', sec).forEach(
    (b, i, all) =>
      (b.onkeydown = e => {
        const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (!d) return;
        e.preventDefault();
        const n = all[(i + d + all.length) % all.length];
        n.focus();
        n.click();
      }),
  );
  const mm = $('#mmSet', sec);
  if (mm) memBind(mm);
}

export async function aiBuy(pack) {
  demoNotice();
  return;
  if (!(typeof cloudLive === 'function' && cloudLive()) || !UID) {
    toast('Sign in with a parent account to buy credits.');
    return;
  }
  try {
    const { data, error } = await CLOUD.sb.functions.invoke('billing', {
      body: { action: 'credits', family_id: UID, pack, currency: CUR, return_url: location.href.split('#')[0] },
    });
    if (error || !data || !data.url) throw error || new Error('no url');
    location.href = data.url;
  } catch (e) {
    console.warn(e);
    toast('Credit packs are not ready yet. Please try again later.');
  }
}
