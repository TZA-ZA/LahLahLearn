import { CFG, CLOUD } from '../cloud/client.js';
import { lsGet, lsSet } from '../core/dom.js';

export let fromIsl = false;

export let curArg = '';

export const STUDY = { total: 0, left: 0, run: false, pause: false, done: false, coolUntil: 0, iv: 0 };

export let studyRefresh = null;

/* ================= My Talking Pip: AI brain, voice, fatigue ================= */
export let pipTalk = 0;

const studyTab = 'focus';

/* the family can plug in their own AI account (any service that speaks the OpenAI chat format). Kept on this device only. */
export const AI_OWN = [
  ['openai', 'OpenAI', 'https://api.openai.com/v1/chat/completions', 'gpt-4o-mini'],
  ['gemini', 'Google Gemini', 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', 'gemini-2.0-flash'],
  ['openrouter', 'OpenRouter', 'https://openrouter.ai/api/v1/chat/completions', 'openai/gpt-4o-mini'],
  ['custom', 'Other (OpenAI compatible)', '', ''],
];

export function aiCfg() {
  let c = {};
  try {
    c = JSON.parse(lsGet('ll.ai') || '{}') || {};
  } catch (e) {}
  return {
    url: c.url || '',
    key: c.key || '',
    model: c.model || '',
    header: c.header || 'Authorization',
    prefix: c.prefix !== undefined ? c.prefix : 'Bearer ',
  };
}

export function aiSave(o) {
  lsSet('ll.ai', JSON.stringify(o));
}

export function aiReady() {
  if (CLOUD.on && CLOUD.user && CFG.pipAI !== false) return true;
  const c = aiCfg();
  return !!(c.url && c.key);
}

export function setFromIsl(value) {
  return (fromIsl = value);
}
export function setCurArg(value) {
  return (curArg = value);
}
export function setStudyRefresh(value) {
  return (studyRefresh = value);
}
export function setPipTalk(value) {
  return (pipTalk = value);
}
