/* Pip's thinking helper on our server, for questions his own books cannot answer. It is part of the Family plan.
   The child's name, family names, school and diagnosis are never sent: only age, level, how to speak and what they like. */
import { CFG, CLOUD } from '../../app/cloud/client.js';
import * as state from '../../app/core/state.js';
import { curGet, curNext } from '../../app/learn/course-state.js';
import { aiBal, aiModel, aiSpendLocal } from '../../app/pip/credits.js';
import { ksClean } from '../../app/pip/kind-words.js';
import { child, language, progress, save } from '../kit/app';
import type { Who } from '../hurt/words';
import { worry } from './kind';
import { notes } from './memory';
import type { Choice } from './types';

export type Task = 'homework' | 'story' | null;
export interface Said {
  text: string;
  choices?: Choice[];
  /** the helper understood that the child is hurt, and by whom */
  hurt?: Who | 'pain';
}
export const helperReady = (): boolean =>
  !!CLOUD.on &&
  !!CLOUD.user &&
  !!state.UID &&
  CFG.pipAI !== false &&
  navigator.onLine &&
  Number(aiBal().left) >= Number(aiModel()?.cost ?? 1);

/** how to talk to this child: what the parents said helps */
export function manner(): string[] {
  const c = child();
  if (!c) return [];
  const ways = (c.ways as string[] | undefined) ?? [],
    how: string[] = [];
  if (ways.includes('plain')) how.push('literal');
  if (ways.includes('short')) how.push('short');
  if (c.prefs.dys) how.push('keywords');
  if (ways.includes('plain') || ['cards', 'point', 'sign'].includes(String(c.comm))) how.push('few_words');
  if (['calm', 'quiet', 'soft'].some(x => ways.includes(x))) how.push('gentle');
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

/** The answer from the helper, or null when it cannot help now. */
export async function askHelper(message: string, history: { r: 'me' | 'pip'; t: string }[], task: Task): Promise<Said | null> {
  if (!helperReady()) return null;
  const model = aiModel() as { id: string; cost: number };
  try {
    const { data } = await CLOUD.sb!.functions.invoke('pip-chat', {
      body: {
        family_id: state.UID,
        message,
        history: history.slice(-12).map(m => ({ role: m.r === 'me' ? 'user' : 'assistant', content: m.t })),
        mode: task === 'homework' ? 'hw' : task === 'story' ? 'story' : 'teach',
        model: model.id,
        memory: notes(),
        child: {
          age: ageOf(),
          level: levelOf(),
          lang: language(),
          manner: manner(),
          likes: likesOf(),
          lesson: (curNext() as { n?: string } | null)?.n ?? '',
        },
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
    return tidy(String(data.reply));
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
