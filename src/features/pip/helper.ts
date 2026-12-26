/* Pip's thinking helper on our server, for questions his own books cannot answer. It is part of the Family plan.
   The child's name, family names, school and diagnosis are never sent: only age, level, how to speak and what they like. */
import { childLine, fit, flag, prepared, RULES, turns } from '../../../supabase/functions/pip-chat/prompt';
import { CFG, CLOUD } from '../../app/cloud/client.js';
import * as state from '../../app/core/state.js';
import { way } from '../../app/family/ways.js';
import { curGet, curNext } from '../../app/learn/course-state.js';
import { aiCfg } from '../../app/pip/config.js';
import { aiBal, aiModel, aiSpendLocal } from '../../app/pip/credits.js';
import { ksClean } from '../../app/pip/kind-words.js';
import { child, language, progress, save } from '../kit/app';
import type { Who } from '../hurt/words';
import { worry } from './kind';
import { notes } from './memory';
import type { Choice } from './types';

export type Task = 'quiz' | 'explain' | 'adv' | 'homework' | 'story' | 'plan' | null;
export interface Said {
  text: string;
  choices?: Choice[];
  /** the helper understood that the child is hurt, and by whom */
  hurt?: Who | 'pain';
  /** the credits it used */
  cost?: number;
}
/** the family's own AI account, kept on this device only */
interface Own {
  url: string;
  key: string;
  model: string;
  header: string;
  prefix: string;
}
const own = (): Own | null => {
  const c = aiCfg() as Own;
  return c.url && c.key ? c : null;
};
export const helperReady = (): boolean =>
  navigator.onLine &&
  (!!own() || (!!CLOUD.on && !!CLOUD.user && !!state.UID && CFG.pipAI !== false && Number(aiBal().left) >= Number(aiModel()?.cost ?? 1)));

/** how to talk to this child: what the parents said helps */
export function manner(): string[] {
  const c = child();
  if (!c) return [];
  const how: string[] = [];
  if (way('plain')) how.push('literal');
  if (way('short')) how.push('short');
  if (c.prefs.dys) how.push('keywords');
  if (way('plain') || ['cards', 'point', 'sign'].includes(String(c.comm))) how.push('few_words');
  if (['calm', 'quiet', 'soft'].some(way)) how.push('gentle');
  return how;
}
export function ageOf(): number {
  const c = child() as Record<string, unknown> | null,
    n = Number(c?.ageN) || parseInt(String(c?.age ?? ''), 10);
  return n >= 2 && n <= 18 ? n : 6;
}
/** the class the child is in: 0, 1 or 2 */
export function levelOf(): number {
  const lv = Number((curGet() as { lv?: number }).lv ?? 0);
  return lv >= 0 && lv <= 2 ? lv : 0;
}
export const likesOf = (): string[] => ((child() as Record<string, unknown> | null)?.interests as string[] | undefined)?.slice(0, 5) ?? [];

type Old = { r: 'me' | 'pip'; t: string }[];
const modeOf = (task: Task): string => (task === 'homework' ? 'hw' : task === 'story' ? 'story' : 'teach');
const pastOf = (h: Old) => h.slice(-12).map(m => ({ role: m.r === 'me' ? 'user' : 'assistant', content: m.t }));
const about = () => ({
  age: ageOf(),
  level: levelOf(),
  lang: language(),
  manner: manner(),
  likes: likesOf(),
  lesson: (curNext() as { n?: string } | null)?.n ?? '',
});

/** Asks the service the family pays for itself, with the same rules and the same last check as our server. */
export async function askOwn(c: Own, message: string, history: Old, task: Task): Promise<Said | null> {
  const calm = prepared(message);
  if (calm) return { text: calm };
  const r = await fetch(c.url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', [c.header || 'Authorization']: (c.prefix ?? 'Bearer ') + c.key },
    body: JSON.stringify({
      model: c.model || 'default',
      messages: [
        { role: 'system', content: RULES + '\n\n' + childLine(about(), notes(), modeOf(task)) },
        ...turns(pastOf(history), message),
      ],
      max_tokens: 500,
    }),
    signal: AbortSignal.timeout(40_000),
  });
  if (!r.ok) throw new Error('http ' + r.status);
  const j = (await r.json()) as { choices?: { message?: { content?: string } }[] },
    { hurt, text } = flag(String(j.choices?.[0]?.message?.content ?? '')),
    words = fit(text);
  if (hurt) return { text: '', hurt: hurt === 'who' ? 'unknown' : (hurt as Who | 'pain') };
  return words ? tidy(words) : null;
}

/** The answer from the helper, or null when it cannot help now. */
export async function askHelper(message: string, history: Old, task: Task): Promise<Said | null> {
  if (!helperReady()) return null;
  const mine = own();
  if (mine)
    return askOwn(mine, message, history, task).catch(e => {
      console.warn('The AI account of the family did not answer:', e);
      return null;
    });
  const model = aiModel() as { id: string; cost: number };
  try {
    const { data } = await CLOUD.sb!.functions.invoke('pip-chat', {
      body: {
        family_id: state.UID,
        message,
        history: pastOf(history),
        mode: modeOf(task),
        model: model.id,
        memory: notes(),
        child: about(),
      },
    });
    const G = progress() as { ai?: { srv?: number; srvAt?: number } } | null;
    if (data && typeof data.left === 'number' && G) {
      aiBal();
      G.ai = { ...G.ai, srv: data.left, srvAt: Date.now() };
      save();
    }
    if (data?.hurt) return { text: '', hurt: data.hurt === 'who' ? 'unknown' : (data.hurt as Who | 'pain') };
    if (!data?.reply) return null;
    if (typeof data.left !== 'number') aiSpendLocal(model.cost);
    const said = tidy(String(data.reply));
    return said && { ...said, cost: Number(data.cost ?? model.cost) };
  } catch {
    return null;
  }
}
/** Take the choices out of the text, and never show a word that is not for children. */
export function tidy(raw: string): Said | null {
  const text = (ksClean(raw) as string)
      .replace(/^#+\s*/gm, '')
      .replace(/\u2014|\u2013/g, ', ')
      .trim(),
    choices: Choice[] = [],
    rest: string[] = [];
  if (worry(text) === 'bad') return null;
  for (const l of text.split('\n')) {
    const m = /^\s*(?:[1-4][.)]|[-•])\s+(.{1,80})$/.exec(l);
    if (m) choices.push({ text: m[1]!.replace(/\*/g, '').trim() });
    else if (l.trim()) rest.push(l.trim());
  }
  if (choices.length < 2 || choices.length > 4) return { text };
  return { text: rest.join('\n'), choices };
}
