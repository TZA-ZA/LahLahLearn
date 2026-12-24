/* What can appear in Clips. Everything here teaches one small thing and is made by us. */
import { type Level, makeSet, type Question, rng } from '../questions';
import { hasSign, type SignLang, signIds } from '../signs/library';

export type Clip =
  | { k: 'sign'; id: string; lang: SignLang; sign: string }
  | { k: 'letter'; id: string; ch: string }
  | { k: 'count'; id: string; pic: string; n: number }
  | { k: 'word'; id: string; pic: string; words: [en: string, ms: string, zh: string] }
  | { k: 'story'; id: string; title: string; frames: { pics: string[]; text: string }[] }
  | { k: 'move'; id: string; pic: string; how: 'hop' | 'sway' | 'stretch' | 'shake' | 'spin' | 'flap'; text: string }
  | { k: 'breathe'; id: string }
  | { k: 'face'; id: string; pic: string; text: string; tip: string }
  | { k: 'ask'; id: string; q: Question }
  | { k: 'partner'; id: string; youtube: string; title: string; channel: string };

export const LETTERS: Record<string, [word: string, pic: string]> = {
  A: ['apple', '🍎'],
  B: ['bee', '🐝'],
  C: ['cat', '🐱'],
  D: ['dog', '🐶'],
  E: ['egg', '🥚'],
  F: ['fish', '🐟'],
  G: ['guitar', '🎸'],
  H: ['horse', '🐴'],
  I: ['ice cream', '🍦'],
  K: ['kite', '🪁'],
  L: ['lion', '🦁'],
  M: ['moon', '🌙'],
  O: ['owl', '🦉'],
  P: ['pig', '🐷'],
  R: ['rabbit', '🐰'],
  S: ['sun', '☀️'],
  T: ['tree', '🌳'],
  W: ['whale', '🐳'],
  Z: ['zebra', '🦓'],
};

const WORDS: [string, string, string, string][] = [
  ['🌧️', 'rain', 'hujan', '雨'],
  ['🌙', 'moon', 'bulan', '月亮'],
  ['🐱', 'cat', 'kucing', '猫'],
  ['🍚', 'rice', 'nasi', '米饭'],
  ['🏠', 'house', 'rumah', '房子'],
  ['📖', 'book', 'buku', '书'],
  ['🌸', 'flower', 'bunga', '花'],
  ['💧', 'water', 'air', '水'],
  ['👟', 'shoes', 'kasut', '鞋子'],
  ['🐘', 'elephant', 'gajah', '大象'],
  ['🌈', 'rainbow', 'pelangi', '彩虹'],
  ['🥚', 'egg', 'telur', '鸡蛋'],
  ['👂', 'ear', 'telinga', '耳朵'],
  ['👃', 'nose', 'hidung', '鼻子'],
];

const STORIES: { id: string; title: string; frames: { pics: string[]; text: string }[] }[] = [
  {
    id: 'rain',
    title: 'Where rain comes from',
    frames: [
      { pics: ['☀️', '🌊'], text: 'The sun warms the sea.' },
      { pics: ['💨', '☁️'], text: 'Tiny drops float up and make a cloud.' },
      { pics: ['🌧️'], text: 'The drops grow heavy and fall as rain.' },
      { pics: ['🌈'], text: 'Sun and rain together can make a rainbow.' },
    ],
  },
  {
    id: 'plant',
    title: 'How a flower grows',
    frames: [
      { pics: ['🌱'], text: 'A small seed opens in the soil.' },
      { pics: ['💧', '🌱'], text: 'It drinks water with its roots.' },
      { pics: ['☀️', '🍃'], text: 'Its leaves catch sunlight to make food.' },
      { pics: ['🌻'], text: 'Many days later, a flower opens.' },
    ],
  },
  {
    id: 'chick',
    title: 'From egg to hen',
    frames: [
      { pics: ['🥚'], text: 'A mother hen keeps her egg warm for three weeks.' },
      { pics: ['🐣'], text: 'The chick breaks the shell with its beak.' },
      { pics: ['🐥'], text: 'It eats, sleeps and grows feathers.' },
      { pics: ['🐔'], text: 'One day it is a hen too.' },
    ],
  },
  {
    id: 'day',
    title: 'Why we have day and night',
    frames: [
      { pics: ['🌍'], text: 'Our Earth is always turning.' },
      { pics: ['🌍', '☀️'], text: 'The side that faces the sun has day.' },
      { pics: ['🌙', '⭐'], text: 'The side that looks away has night.' },
      { pics: ['🌅'], text: 'One whole turn takes 24 hours.' },
    ],
  },
  {
    id: 'bees',
    title: 'Bees help fruit grow',
    frames: [
      { pics: ['🐝', '🌼'], text: 'A bee visits a flower for its sweet juice.' },
      { pics: ['🐝', '✨'], text: 'Yellow dust sticks to its legs.' },
      { pics: ['🌸', '🐝'], text: 'The dust falls on the next flower.' },
      { pics: ['🍎', '🍓'], text: 'Now that flower can turn into fruit.' },
    ],
  },
  {
    id: 'hands',
    title: 'How soap works',
    frames: [
      { pics: ['👐', '💧'], text: 'Wet your hands.' },
      { pics: ['🧼', '🫧'], text: 'Rub with soap while you sing one slow song.' },
      { pics: ['🫧', '👐'], text: 'The bubbles lift dirt and germs away.' },
      { pics: ['💦', '✨'], text: 'Rinse and dry. All clean.' },
    ],
  },
  {
    id: 'sleep',
    title: 'What sleep does',
    frames: [
      { pics: ['🌙', '🛏️'], text: 'At night your body rests.' },
      { pics: ['😴', '💭'], text: 'Your brain keeps what you learned today.' },
      { pics: ['💪'], text: 'Your body grows and mends itself.' },
      { pics: ['☀️', '😊'], text: 'In the morning you are ready again.' },
    ],
  },
  {
    id: 'recycle',
    title: 'A second life for a tin',
    frames: [
      { pics: ['🥫'], text: 'This tin is empty.' },
      { pics: ['♻️'], text: 'We put it in the recycling.' },
      { pics: ['🔥'], text: 'It is melted in a very hot oven.' },
      { pics: ['🚲', '🥫'], text: 'The metal becomes something new.' },
    ],
  },
];

const MOVES: Omit<Extract<Clip, { k: 'move' }>, 'k'>[] = [
  { id: 'frog', pic: '🐸', how: 'hop', text: 'Hop like a frog' },
  { id: 'tree', pic: '🌳', how: 'sway', text: 'Sway like a tree in the wind' },
  { id: 'cat', pic: '🐱', how: 'stretch', text: 'Stretch like a cat' },
  { id: 'dog', pic: '🐶', how: 'shake', text: 'Shake like a wet dog' },
  { id: 'star', pic: '⭐', how: 'spin', text: 'Turn around slowly like a star' },
  { id: 'bird', pic: '🐦', how: 'flap', text: 'Flap your arms like a bird' },
  { id: 'giraffe', pic: '🦒', how: 'stretch', text: 'Reach up high like a giraffe' },
];

const FACES: Omit<Extract<Clip, { k: 'face' }>, 'k'>[] = [
  { id: 'happy', pic: '😄', text: 'This face looks happy. Can you make it?', tip: 'What made you smile today?' },
  { id: 'surprised', pic: '😮', text: 'This face looks surprised. Can you make it?', tip: 'Open your eyes and your mouth wide.' },
  { id: 'calm', pic: '😌', text: 'This face looks calm. Can you make it?', tip: 'Let your shoulders drop.' },
  { id: 'sad', pic: '😢', text: 'This face looks sad. Can you make it?', tip: 'A hug or a quiet moment can help.' },
  { id: 'proud', pic: '🤩', text: 'This face looks excited. Can you make it?', tip: 'What do you look forward to?' },
];

const COUNTS = ['🍎', '🐟', '🦋', '🎈', '🚗', '🌸', '🐞', '🍪'];

const SIGNS = [...signIds('words'), ...signIds('feel')];
const take = <T,>(r: () => number, a: readonly T[]): T => a[Math.floor(r() * a.length)]!;
export const SET = 6;

/** Six clips for this day and this round: always a mix, never the same six two days running. */
export function clipSet(day: string, round: number, level: Level, lang: SignLang): Clip[] {
  let seed = round * 977 + level * 31;
  for (const c of day) seed = (seed * 33 + c.charCodeAt(0)) >>> 0;
  const r = rng(seed);
  const sign = take(r, SIGNS);
  const ch = take(r, Object.keys(LETTERS));
  const w = take(r, WORDS);
  const s = take(r, STORIES);
  const qs = makeSet(seed % 2147483646, 'mix', level, 3);
  const listen: Clip[] = [
    level === 3 ? { k: 'word', id: 'word-' + w[1], pic: w[0], words: [w[1], w[2], w[3]] } : { k: 'letter', id: 'letter-' + ch, ch },
    r() < 0.5
      ? { k: 'count', id: 'count', pic: take(r, COUNTS), n: level === 1 ? 3 + Math.floor(r() * 3) : 5 + Math.floor(r() * 6) }
      : { k: 'word', id: 'word-' + w[1], pic: w[0], words: [w[1], w[2], w[3]] },
  ];
  const move: Clip = r() < 0.3 ? { k: 'breathe', id: 'breathe' } : { k: 'move', ...take(r, MOVES) };
  const face: Clip = { k: 'face', ...take(r, FACES) };
  const ask: Clip = { k: 'ask', id: 'ask-' + (seed % 1e6), q: qs.find(q => q.options.length <= 4 && q.kind !== 'pattern') ?? qs[0]! };
  return [
    { k: 'sign', id: `sign-${lang}-${sign}`, lang, sign },
    listen[0]!,
    { k: 'story', ...s },
    r() < 0.72 ? move : face,
    listen[1]!.id === listen[0]!.id ? face : listen[1]!,
    ask,
  ];
}

/** Bring a saved clip back from its name. */
export function clipById(id: string): Clip | null {
  const [k, a, b] = id.split('-');
  if (k === 'sign' && /^(ms|en|zh|ta)$/.test(a ?? '') && b && hasSign(b)) return { k: 'sign', id, lang: a as SignLang, sign: b };
  if (k === 'letter' && a && LETTERS[a]) return { k: 'letter', id, ch: a };
  if (k === 'word') {
    const w = WORDS.find(x => x[1] === a);
    if (w) return { k: 'word', id, pic: w[0], words: [w[1], w[2], w[3]] };
  }
  if (k === 'breathe') return { k: 'breathe', id };
  const s = STORIES.find(x => x.id === id);
  if (s) return { k: 'story', ...s };
  const m = MOVES.find(x => x.id === id);
  if (m) return { k: 'move', ...m };
  const f = FACES.find(x => x.id === id);
  return f ? { k: 'face', ...f } : null;
}
