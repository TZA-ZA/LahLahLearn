import { CFG, CLOUD } from '../cloud/client.js';
import { save } from '../core/progress.js';
import { G, UID } from '../core/state.js';
import { PIPCHAT } from './chat.js';
import { aiCfg } from './config.js';
import { aiBal, aiModel, aiOutMsg, aiPreview, aiSpendLocal } from './credits.js';
import { pipScripted } from './local-answers.js';
import { memForPrompt } from './memory.js';
import { PIP_FEYN_SYS, PIP_SYS, PIP_TASKS, pipCtx } from './prompt.js';
import { PIP_SMART } from './topics.js';

export async function askPip(userText, history, mode) {
  const own = aiCfg();
  if (aiPreview() && !(own.url && own.key)) {
    /* previewing a plan: use its credits. If the real plan has no AI credits on the server, Pip still answers with its built-in helper */
    const cost = aiModel().cost;
    if (aiBal().left < cost) return aiOutMsg();
    let rep = '';
    try {
      if (CLOUD.on && CLOUD.user && UID && CFG.pipAI !== false) {
        const { data } = await CLOUD.sb.functions.invoke('pip-chat', {
          body: {
            family_id: UID,
            message: userText,
            history: (history || []).slice(-16),
            mode,
            model: aiModel().id,
            memory: memForPrompt(),
            context: pipCtx(history),
          },
        });
        if (data && data.reply) rep = String(data.reply);
      }
    } catch (e) {}
    aiSpendLocal(cost);
    return rep || pipScripted(userText, mode, false);
  }
  PIPCHAT.cost = 0;
  PIPCHAT.off = false;
  if (!(own.url && own.key) && CLOUD.on && CLOUD.user && CFG.pipAI !== false && UID) {
    try {
      const m = aiModel(),
        cost = m.cost;
      const { data, error } = await CLOUD.sb.functions.invoke('pip-chat', {
        body: {
          family_id: UID,
          message: userText,
          history: (history || []).slice(-16),
          mode,
          model: m.id,
          memory: memForPrompt(),
          context: pipCtx(history),
        },
      });
      if (data && typeof data.left === 'number' && G) {
        aiBal();
        G.ai.srv = data.left;
        G.ai.srvAt = Date.now();
        save();
      }
      if (data && data.credits_out) return aiOutMsg();
      /* each answer from the thinking helper costs the model's credits: Quick 1, Smart 3, Deep 8 */
      if (data && data.reply) {
        PIPCHAT.cost = typeof data.cost === 'number' ? data.cost : cost;
        if (typeof data.left !== 'number') aiSpendLocal(cost);
        return String(data.reply);
      }
      if (error || (data && data.offline)) PIPCHAT.off = true;
    } catch (e) {
      PIPCHAT.off = true;
    }
  }
  const c = aiCfg(),
    mem = memForPrompt(),
    tk = PIP_TASKS[mode],
    sys =
      (mode === 'feyn'
        ? PIP_FEYN_SYS
        : PIP_SYS + PIP_SMART + (tk ? ' ' + tk[3] + ' For this task you may use up to 4 short sentences or a short list.' : '')) +
      ' ABOUT THE CHILD: ' +
      pipCtx(history) +
      (mem.length ? ' Things the child told you before (use them kindly when they help): ' + mem.join('; ') + '.' : '');
  if (!c.url || !c.key) return pipScripted(userText, mode, false);
  try {
    const msgs = [{ role: 'system', content: sys }, ...(history || []).slice(-8), { role: 'user', content: userText }];
    const headers = { 'Content-Type': 'application/json' };
    headers[c.header || 'Authorization'] = (c.prefix || '') + c.key;
    const r = await fetch(c.url, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model: c.model || 'default',
        messages: msgs,
        max_tokens: mode === 'story' ? 600 : tk ? 420 : 300,
        temperature: mode === 'story' ? 0.8 : 0.6,
      }),
    });
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json();
    const txt =
      (j && j.choices && j.choices[0] && ((j.choices[0].message && j.choices[0].message.content) || j.choices[0].text)) ||
      (j && j.message && j.message.content) ||
      (j && j.output_text) ||
      (j && j.reply) ||
      (j && j.text);
    if (!txt || !String(txt).trim()) throw new Error('no text');
    return String(txt).trim(); /* the family's own AI account: no LahLahLearn credits used */
  } catch (e) {
    return pipScripted(userText, mode, true);
  }
}

export function srSupported() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}
