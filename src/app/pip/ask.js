import { CFG, CLOUD } from '../cloud/client.js';
import { save } from '../core/progress.js';
import { G, UID } from '../core/state.js';
import { PIPCHAT } from './chat.js';
import { aiBal, aiModel, aiOutMsg, aiPreview, aiSpendLocal } from './credits.js';
import { pipScripted } from './local-answers.js';
import { memForPrompt } from './memory.js';
import { pipCtx } from './prompt.js';

export async function askPip(userText, history, mode) {
  if (aiPreview()) {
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
  if (CLOUD.on && CLOUD.user && CFG.pipAI !== false && UID) {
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
  return pipScripted(userText, mode, PIPCHAT.off);
}

export function srSupported() {
  return !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}
