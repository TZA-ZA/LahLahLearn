/* The six things below the talk with Pip. Most of them are words the child could also type; two look at the child's lessons. */
import { curNext } from '../../app/learn/course-state.js';
import { topM } from '../../app/learn/topic-icons.js';
import { todayStr } from '../kit/app';
import { t } from '../kit/i18n';
import { appLang, childSays, pipSays } from './session';
import type { Choice } from './types';
import type { Task } from './helper';
import './strings';

export interface Chip {
  id: Exclude<Task, null>;
  name: string;
  icon: string;
}
export const CHIPS: Chip[] = [
  { id: 'quiz', name: 'Quiz me', icon: 'star' },
  { id: 'explain', name: 'Explain my lesson', icon: 'book' },
  { id: 'adv', name: 'Challenge me', icon: 'trophy' },
  { id: 'homework', name: 'Homework help', icon: 'pen' },
  { id: 'story', name: 'Story adventure', icon: 'spark' },
  { id: 'plan', name: 'Plan my day', icon: 'clock' },
];
let turn = 0;

/** What the next lesson is about, in the words of the lesson itself. */
async function explain(): Promise<void> {
  childSays(t('Can you explain my lesson?'));
  const id = (curNext() as { id: string } | null)?.id,
    { find } = await import('../lesson/classes'),
    u = id ? find(id)?.u : undefined,
    l = appLang();
  if (!u) return pipSays(t('You have finished every lesson of your class! Shall we try the class test?'), { choices: test() });
  pipSays(
    `${t('Your next lesson is "{x}".', { x: u.name[l] })}\n${u.look
      .slice(0, 2)
      .map(x => x.text[l])
      .join(l === 2 ? '' : ' ')}`,
    {
      kind: 'fact',
      choices: [
        { text: t('Start the lesson'), go: 'learn-cu-' + id },
        { text: t('Quiz me'), say: t('Quiz me') },
      ],
    },
  );
}
const test = (): Choice[] => [
  { text: t('Class test'), go: 'learn-exam' },
  { text: t('Not now'), say: t('Tell me a riddle') },
];

const FUN: [string, string][] = [
  ['Read a story', 'learn-make-story'],
  ['Draw a picture', 'learn-make-draw'],
  ['Dance', 'learn-make-dance'],
  ['Learn a hand sign', 'signs'],
];
/** Three small steps: something new, something to practise, something for fun. */
function plan(): void {
  childSays(t('Help me plan my learning today.'));
  const next = curNext() as { id: string; n: string } | null,
    weak = (['num', 'read', 'pat', 'feel'] as const).map(k => ({ k, m: Number(topM(k)) })).sort((a, b) => a.m - b.m)[0]!.k,
    name = { num: 'Practise numbers', read: 'Practise words', pat: 'Practise patterns', feel: 'Practise feelings' }[weak],
    fun = FUN[Number(todayStr().slice(-2)) % FUN.length]!;
  pipSays(t('Here are three small steps for today. Which one shall we start with?'), {
    kind: 'talk',
    choices: [
      next ? { text: t(next.n), go: 'learn-cu-' + next.id } : { text: t('Class test'), go: 'learn-exam' },
      { text: t(name), go: 'learn-' + weak },
      { text: t(fun[0]), go: fun[1] },
    ],
  });
}

export function run(id: Chip['id'], say: (words: string) => void): void | Promise<void> {
  if (id === 'quiz') return say(t('Quiz me'));
  if (id === 'story') return say(t('Tell me a story'));
  if (id === 'adv') return say(turn++ % 2 ? t('Give me some sums') : t('Tell me a riddle'));
  if (id === 'explain') return explain();
  if (id === 'plan') return plan();
  childSays(t('Can you help with my homework?'));
  pipSays(t('Read me your question, or type it. We will find the answer together.'), { kind: 'talk' });
}
