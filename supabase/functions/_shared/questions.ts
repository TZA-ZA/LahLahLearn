/**
 * One question maker for the whole app.
 *
 * The app shows these questions and the server marks them with this same file, so a score always comes from real
 * answers. The same seed gives every child in the world the same questions, whatever language they use: a question
 * is an English sentence that the app translates, and pictures.
 */

export const TOPICS = ['mix', 'numbers', 'words', 'patterns', 'nature', 'feelings', 'world'] as const;
export type Topic = (typeof TOPICS)[number];
export type Level = 1 | 2 | 3;

export interface Option {
  pic?: string;
  /** English text, translated by the app */
  text?: string;
  n?: number;
}

export interface Question {
  kind: string;
  /** English text with {parts} */
  ask: string;
  vars?: Record<string, string | number>;
  /** pictures above the answers; an empty string is the gap to fill */
  show?: string[];
  /** a sum or a row of numbers above the answers; -1 is the gap */
  line?: (number | string)[];
  options: Option[];
  answer: number;
  /** English text that explains the answer, shown after a wrong try */
  why?: string;
}

export const SET_SIZE = 10;

// ---------------------------------------------------------------- chance that repeats

export function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type R = () => number;
const int = (r: R, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const pick = <T>(r: R, a: readonly T[]): T => a[Math.floor(r() * a.length)]!;
function mixed<T>(r: R, a: readonly T[]): T[] {
  const o = a.slice();
  for (let i = o.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [o[i], o[j]] = [o[j]!, o[i]!];
  }
  return o;
}
const some = <T>(r: R, a: readonly T[], n: number): T[] => mixed(r, a).slice(0, n);

// ---------------------------------------------------------------- pictures and their names

type Tag = 'animal' | 'food' | 'fruit' | 'go' | 'wear' | 'home' | 'sky' | 'plant' | 'music' | 'toy' | 'person';
interface Thing {
  w: string;
  k: Tag;
  /** lives in the sea or water, can fly, lives on a farm, is hot, is cold, comes at night */
  is?: string;
}

export const THINGS: Record<string, Thing> = {
  '🐶': { w: 'dog', k: 'animal', is: 'legs4' },
  '🐱': { w: 'cat', k: 'animal', is: 'legs4' },
  '🐰': { w: 'rabbit', k: 'animal', is: 'legs4' },
  '🐻': { w: 'bear', k: 'animal', is: 'legs4' },
  '🦁': { w: 'lion', k: 'animal', is: 'legs4' },
  '🐘': { w: 'elephant', k: 'animal', is: 'legs4 big' },
  '🦒': { w: 'giraffe', k: 'animal', is: 'legs4 big' },
  '🦓': { w: 'zebra', k: 'animal', is: 'legs4' },
  '🐸': { w: 'frog', k: 'animal', is: 'water' },
  '🐢': { w: 'turtle', k: 'animal', is: 'water' },
  '🐟': { w: 'fish', k: 'animal', is: 'water' },
  '🐳': { w: 'whale', k: 'animal', is: 'water big' },
  '🐧': { w: 'penguin', k: 'animal', is: 'cold' },
  '🐦': { w: 'bird', k: 'animal', is: 'fly' },
  '🦋': { w: 'butterfly', k: 'animal', is: 'fly small' },
  '🐝': { w: 'bee', k: 'animal', is: 'fly small' },
  '🐞': { w: 'ladybird', k: 'animal', is: 'fly small' },
  '🦉': { w: 'owl', k: 'animal', is: 'fly night' },
  '🐜': { w: 'ant', k: 'animal', is: 'small' },
  '🐄': { w: 'cow', k: 'animal', is: 'farm legs4' },
  '🐔': { w: 'hen', k: 'animal', is: 'farm' },
  '🐑': { w: 'sheep', k: 'animal', is: 'farm legs4' },
  '🐷': { w: 'pig', k: 'animal', is: 'farm legs4' },
  '🐴': { w: 'horse', k: 'animal', is: 'farm legs4' },
  '🦆': { w: 'duck', k: 'animal', is: 'farm fly' },
  '🍎': { w: 'apple', k: 'fruit', is: 'tree' },
  '🍌': { w: 'banana', k: 'fruit', is: 'tree' },
  '🍊': { w: 'orange', k: 'fruit', is: 'tree' },
  '🍇': { w: 'grapes', k: 'fruit' },
  '🍓': { w: 'strawberry', k: 'fruit' },
  '🥕': { w: 'carrot', k: 'food', is: 'veg' },
  '🥦': { w: 'broccoli', k: 'food', is: 'veg' },
  '🥔': { w: 'potato', k: 'food', is: 'veg' },
  '🥚': { w: 'egg', k: 'food' },
  '🍚': { w: 'rice', k: 'food', is: 'hot' },
  '🍦': { w: 'ice cream', k: 'food', is: 'cold' },
  '🍪': { w: 'biscuit', k: 'food' },
  '🥛': { w: 'milk', k: 'food', is: 'cold' },
  '🚗': { w: 'car', k: 'go', is: 'road' },
  '🚌': { w: 'bus', k: 'go', is: 'road' },
  '🚲': { w: 'bicycle', k: 'go', is: 'road' },
  '🚂': { w: 'train', k: 'go' },
  '⛵': { w: 'boat', k: 'go', is: 'water' },
  '✈️': { w: 'aeroplane', k: 'go', is: 'fly' },
  '🚀': { w: 'rocket', k: 'go', is: 'fly' },
  '👕': { w: 'shirt', k: 'wear' },
  '👖': { w: 'trousers', k: 'wear' },
  '🧦': { w: 'socks', k: 'wear' },
  '👟': { w: 'shoes', k: 'wear' },
  '👓': { w: 'glasses', k: 'wear' },
  '🛏️': { w: 'bed', k: 'home' },
  '🪑': { w: 'chair', k: 'home' },
  '🚪': { w: 'door', k: 'home' },
  '🛁': { w: 'bath', k: 'home' },
  '🌙': { w: 'moon', k: 'sky', is: 'night' },
  '☀️': { w: 'sun', k: 'sky', is: 'hot' },
  '🌈': { w: 'rainbow', k: 'sky' },
  '☁️': { w: 'cloud', k: 'sky' },
  '⭐': { w: 'star', k: 'sky', is: 'night' },
  '🌳': { w: 'tree', k: 'plant' },
  '🌻': { w: 'sunflower', k: 'plant' },
  '🍄': { w: 'mushroom', k: 'plant' },
  '🥁': { w: 'drum', k: 'music' },
  '🎸': { w: 'guitar', k: 'music' },
  '🎺': { w: 'trumpet', k: 'music' },
  '⚽': { w: 'ball', k: 'toy' },
  '🧸': { w: 'teddy', k: 'toy' },
  '🪁': { w: 'kite', k: 'toy' },
  '🧩': { w: 'puzzle', k: 'toy' },
  '📖': { w: 'book', k: 'toy' },
};
const PICS = Object.keys(THINGS);
const of = (k: Tag) => PICS.filter(p => THINGS[p]!.k === k);
const has = (p: string, x: string) => (THINGS[p]!.is ?? '').split(' ').includes(x);

/** Pictures that must not stand next to each other as answers, because both would be right ("find the bird" with an owl beside it). */
const BIRDS = ['🐦', '🦉', '🦆', '🐔', '🐧'];
const clash = (a: string, b: string) => BIRDS.includes(a) && BIRDS.includes(b);

// ---------------------------------------------------------------- questions about numbers

const COUNTABLE = ['🍎', '🐟', '🌸', '⭐', '🎈', '🐞', '🚗', '🍓', '🦋', '🍪', '🐥', '⚽'] as const;

/** Three or four different numbers with the right one among them. */
function numbers(r: R, right: number, n: number, near: number): { options: Option[]; answer: number } {
  const set = new Set([right]);
  for (let i = 0; set.size < n && i < 200; i++) {
    const v = right + int(r, -near, near);
    if (v >= 0) set.add(v);
  }
  for (let v = 1; set.size < n; v++) set.add(right + v);
  const list = [...set].sort((a, b) => a - b);
  return { options: list.map(v => ({ n: v })), answer: list.indexOf(right) };
}

function count(r: R, l: Level): Question {
  const n = l === 1 ? int(r, 1, 5) : l === 2 ? int(r, 3, 10) : int(r, 8, 15);
  const p = pick(r, COUNTABLE);
  return {
    kind: 'count',
    ask: 'How many can you count?',
    show: Array<string>(n).fill(p),
    ...numbers(r, n, l === 1 ? 3 : 4, l === 1 ? 2 : 3),
  };
}

function more(r: R, l: Level): Question {
  const top = l === 1 ? 5 : l === 2 ? 20 : 100;
  const set = new Set<number>();
  while (set.size < 3) set.add(int(r, 1, top));
  const list = mixed(r, [...set]);
  const big = l === 1 || r() < 0.5;
  const right = big ? Math.max(...list) : Math.min(...list);
  return {
    kind: 'more',
    ask: big ? 'Which number is the biggest?' : 'Which number is the smallest?',
    options: list.map(n => ({ n })),
    answer: list.indexOf(right),
  };
}

function next(r: R, l: Level): Question {
  const step = l === 1 ? 1 : l === 2 ? pick(r, [1, 1, 2]) : pick(r, [2, 5, 10]);
  const from = l === 1 ? int(r, 1, 5) : l === 2 ? int(r, 2, 12) : step * int(r, 1, 6);
  const row = [0, 1, 2, 3].map(i => from + step * i);
  const right = row[3]!;
  return {
    kind: 'next',
    ask: 'What number comes next?',
    line: [row[0]!, row[1]!, row[2]!, -1],
    ...numbers(r, right, l === 1 ? 3 : 4, step + 1),
  };
}

function sum(r: R, l: Level): Question {
  const p = pick(r, COUNTABLE);
  if (l === 3 && r() < 0.4) {
    const a = int(r, 6, 15),
      b = int(r, 1, 5);
    return { kind: 'minus', ask: 'How many are left?', line: [a, '−', b, '=', -1], ...numbers(r, a - b, 4, 3) };
  }
  const a = l === 3 ? int(r, 4, 10) : int(r, 1, l === 1 ? 2 : 5),
    b = l === 3 ? int(r, 3, 9) : int(r, 1, l === 1 ? 2 : 4);
  const q = numbers(r, a + b, l === 1 ? 3 : 4, 3);
  return l === 3
    ? { kind: 'sum', ask: 'How many altogether?', line: [a, '+', b, '=', -1], ...q }
    : { kind: 'sum', ask: 'How many altogether?', show: [...Array<string>(a).fill(p), '+', ...Array<string>(b).fill(p)], ...q };
}

// ---------------------------------------------------------------- words, sorting and patterns

function find(r: R, l: Level): Question {
  const right = pick(r, PICS);
  const others = some(
    r,
    PICS.filter(p => p !== right && !clash(p, right) && (l === 1 ? THINGS[p]!.k !== THINGS[right]!.k : true)),
    l === 1 ? 2 : 3,
  );
  const list = mixed(r, [right, ...others]);
  return {
    kind: 'find',
    ask: 'Find the {thing}',
    vars: { thing: THINGS[right]!.w },
    options: list.map(pic => ({ pic })),
    answer: list.indexOf(right),
  };
}

function read(r: R, l: Level): Question {
  const right = pick(r, PICS);
  const others = some(
    r,
    PICS.filter(p => p !== right && !clash(p, right)),
    l === 1 ? 1 : 2,
  );
  const list = mixed(r, [right, ...others]);
  return {
    kind: 'read',
    ask: 'What is this?',
    show: [right],
    options: list.map(p => ({ text: THINGS[p]!.w })),
    answer: list.indexOf(right),
  };
}

/** picture, what goes with it, why, and answers that would also be right */
const PAIRS: readonly [string, string, string, string?][] = [
  ['🌧️', '☂️', 'An umbrella keeps us dry in the rain.'],
  ['🦷', '🪥', 'We brush our teeth with a toothbrush.', '🥛'],
  ['🐝', '🌻', 'Bees visit flowers to find food.'],
  ['🧦', '👟', 'Socks go inside shoes.'],
  ['🐔', '🥚', 'Hens lay eggs.'],
  ['🐄', '🥛', 'Milk comes from cows.'],
  ['🌙', '🛏️', 'At night we go to bed.'],
  ['✏️', '📝', 'We write on paper with a pencil.', '👐'],
  ['🌱', '🚿', 'Plants need water to grow.', '🌻👐'],
  ['🎵', '🎧', 'We hear music with headphones.'],
  ['🧼', '👐', 'We wash our hands with soap.', '🚿🪥'],
  ['🎂', '🎁', 'Birthdays can have cake and presents.'],
];
function goes(r: R, l: Level): Question {
  const i = int(r, 0, PAIRS.length - 1),
    [a, b, why, also = ''] = PAIRS[i]!;
  const others = some(
    r,
    PAIRS.filter((x, j) => j !== i && !also.includes(x[1])).map(x => x[1]),
    l === 1 ? 1 : l === 2 ? 2 : 3,
  );
  const list = mixed(r, [b, ...others]);
  return { kind: 'goes', ask: 'What goes with this?', show: [a], options: list.map(pic => ({ pic })), answer: list.indexOf(b), why };
}

const GROUPS: readonly Tag[] = ['animal', 'fruit', 'go', 'wear', 'home', 'sky', 'music'];
const SORT_WHY: Partial<Record<Tag, string>> = {
  animal: 'The others are animals.',
  fruit: 'The others are fruit.',
  go: 'The others take us places.',
  wear: 'The others are things we wear.',
  home: 'The others are in the house.',
  sky: 'The others are in the sky.',
  music: 'The others make music.',
};
function odd(r: R, l: Level): Question {
  const g = pick(r, GROUPS);
  const same = some(r, of(g), l === 1 ? 2 : 3);
  const from = GROUPS.filter(x => x !== g && !(g === 'home' && ['wear', 'music'].includes(x)) && !(g === 'wear' && x === 'home'));
  // an aeroplane is in the sky too, so it cannot be the odd one there
  const other = pick(
    r,
    of(pick(r, from)).filter(p => !(g === 'sky' && has(p, 'fly'))),
  );
  const list = mixed(r, [other, ...same]);
  return {
    kind: 'odd',
    ask: 'Which one does not belong?',
    options: list.map(pic => ({ pic })),
    answer: list.indexOf(other),
    why: SORT_WHY[g]!,
  };
}

const BEADS = ['🔴', '🔵', '🟡', '🟢', '🟣', '🟠'] as const;
const SHAPES: Record<Level, readonly string[]> = { 1: ['AB'], 2: ['AB', 'AAB', 'ABC'], 3: ['ABB', 'ABC', 'AABB', 'ABCB'] };
function pattern(r: R, l: Level): Question {
  const rule = pick(r, SHAPES[l]);
  const pool = some(r, r() < 0.6 ? BEADS : COUNTABLE, 4);
  const len = l === 1 ? 5 : l === 2 ? 6 : 7;
  const row = Array.from({ length: len + 1 }, (_, i) => pool['ABCD'.indexOf(rule[i % rule.length]!)]!);
  const right = row.pop()!;
  const list = mixed(r, [
    right,
    ...some(
      r,
      pool.filter(p => p !== right),
      l === 1 ? 1 : 2,
    ),
  ]);
  return { kind: 'pattern', ask: 'What comes next?', show: [...row, ''], options: list.map(pic => ({ pic })), answer: list.indexOf(right) };
}

// ---------------------------------------------------------------- nature and the world around us

const BIG = ['🐘', '🦒', '🐳', '🦁', '🐄', '🐴', '🐻', '🦓'];
const WHO: readonly [string, string, string, readonly string[]][] = [
  ['Who lives in the water?', 'water', 'It swims in the water.', ['🐱', '🦁', '🐘', '🦒', '🦋', '🐝', '🐔', '🐑', '🐰', '🦉']],
  ['Who can fly?', 'fly', 'It has wings and can fly.', ['🐶', '🐱', '🐘', '🐟', '🐢', '🐳', '🐸', '🐷', '🐧', '🦁']],
  ['Who lives on a farm?', 'farm', 'Farmers look after this animal.', ['🦁', '🐘', '🦒', '🦓', '🐳', '🐧', '🐻', '🐟']],
  ['Who has four legs?', 'legs4', 'Count the legs: one, two, three, four.', ['🐟', '🐳', '🐦', '🦉', '🐧', '🦋', '🐝', '🐔']],
  ['Who is very small?', 'small', 'It is small enough to sit on a leaf.', BIG],
];
function who(r: R, l: Level): Question {
  const [ask, tag, why, not] = pick(r, WHO);
  const right = pick(
    r,
    of('animal').filter(p => has(p, tag)),
  );
  const list = mixed(r, [right, ...some(r, not, l === 1 ? 2 : 3)]);
  return { kind: 'who', ask, options: list.map(pic => ({ pic })), answer: list.indexOf(right), why };
}

interface Told {
  ask: string;
  show?: string;
  right: Option;
  wrong: Option[];
  why: string;
  min?: Level;
}
function told(kind: string, list: readonly Told[]) {
  return (r: R, l: Level): Question => {
    const q = pick(
      r,
      list.filter(x => (x.min ?? 1) <= l),
    );
    const o = mixed(r, [q.right, ...some(r, q.wrong, l === 1 ? Math.min(2, q.wrong.length) : q.wrong.length)]);
    return { kind, ask: q.ask, ...(q.show ? { show: [q.show] } : {}), options: o, answer: o.indexOf(q.right), why: q.why };
  };
}

export const NATURE: readonly Told[] = [
  {
    ask: 'What does a plant need to grow?',
    show: '🌱',
    right: { pic: '💧', text: 'water' },
    wrong: [
      { pic: '🧦', text: 'socks' },
      { pic: '🍪', text: 'biscuit' },
    ],
    why: 'Plants need water, light and air.',
  },
  {
    ask: 'What helps a plant make its food?',
    show: '🌻',
    right: { pic: '☀️', text: 'sun' },
    wrong: [
      { pic: '🌙', text: 'moon' },
      { pic: '🎵', text: 'music' },
    ],
    why: 'Leaves use sunlight to make food.',
    min: 2,
  },
  {
    ask: 'What does a caterpillar turn into?',
    show: '🍃',
    right: { pic: '🦋', text: 'butterfly' },
    wrong: [
      { pic: '🐟', text: 'fish' },
      { pic: '🐸', text: 'frog' },
    ],
    why: 'It rests in a chrysalis and comes out as a butterfly.',
  },
  {
    ask: 'What makes honey?',
    show: '🌼',
    right: { pic: '🐝', text: 'bee' },
    wrong: [
      { pic: '🐜', text: 'ant' },
      { pic: '🐸', text: 'frog' },
    ],
    why: 'Bees make honey from the juice of flowers.',
  },
  {
    ask: 'Which animal comes out at night?',
    show: '🌙',
    right: { pic: '🦉', text: 'owl' },
    wrong: [
      { pic: '🐔', text: 'hen' },
      { pic: '🦋', text: 'butterfly' },
    ],
    why: 'Owls sleep in the day and hunt at night.',
  },
  {
    ask: 'Where does a bird keep its eggs?',
    show: '🐦',
    right: { pic: '🪺', text: 'nest' },
    wrong: [
      { pic: '🛏️', text: 'bed' },
      { pic: '👟', text: 'shoes' },
    ],
    why: 'Birds build nests to keep eggs warm.',
  },
  {
    ask: 'What falls from a dark cloud?',
    show: '☁️',
    right: { pic: '🌧️', text: 'rain' },
    wrong: [
      { pic: '🍎', text: 'apple' },
      { pic: '⭐', text: 'star' },
    ],
    why: 'Clouds are made of tiny drops of water.',
  },
  {
    ask: 'Where does an apple grow?',
    show: '🍎',
    right: { pic: '🌳', text: 'tree' },
    wrong: [
      { pic: '🌊', text: 'sea' },
      { pic: '☁️', text: 'cloud' },
    ],
    why: 'Apples grow on apple trees.',
  },
];

export const WORLD: readonly Told[] = [
  {
    ask: 'Which one goes on water?',
    right: { pic: '⛵', text: 'boat' },
    wrong: [
      { pic: '🚌', text: 'bus' },
      { pic: '🚲', text: 'bicycle' },
    ],
    why: 'Boats float on water.',
  },
  {
    ask: 'Which one flies in the sky?',
    right: { pic: '✈️', text: 'aeroplane' },
    wrong: [
      { pic: '🚂', text: 'train' },
      { pic: '🚗', text: 'car' },
    ],
    why: 'Wings help an aeroplane fly.',
  },
  {
    ask: 'Which light means stop?',
    show: '🚦',
    right: { pic: '🔴', text: 'red' },
    wrong: [
      { pic: '🟢', text: 'green' },
      { pic: '🟡', text: 'yellow' },
    ],
    why: 'Red means stop. Green means go when it is safe.',
  },
  {
    ask: 'Who helps when there is a fire?',
    show: '🔥',
    right: { pic: '🚒', text: 'fire engine' },
    wrong: [
      { pic: '🚜', text: 'tractor' },
      { pic: '🚌', text: 'bus' },
    ],
    why: 'Firefighters come in a fire engine.',
  },
  {
    ask: 'Where do we put an empty bottle?',
    show: '🥫',
    right: { pic: '♻️', text: 'recycling' },
    wrong: [
      { pic: '🌊', text: 'sea' },
      { pic: '🌳', text: 'tree' },
    ],
    why: 'Recycling turns old things into new things.',
  },
  {
    ask: 'Which one has wheels?',
    right: { pic: '🚲', text: 'bicycle' },
    wrong: [
      { pic: '🛏️', text: 'bed' },
      { pic: '🌳', text: 'tree' },
    ],
    why: 'A bicycle rolls on two wheels.',
  },
  {
    ask: 'What tells us the time?',
    right: { pic: '⏰', text: 'clock' },
    wrong: [
      { pic: '🪑', text: 'chair' },
      { pic: '🎈', text: 'balloon' },
    ],
    why: 'The hands of a clock show the time.',
  },
  {
    ask: 'Where do children learn together?',
    right: { pic: '🏫', text: 'school' },
    wrong: [
      { pic: '🌋', text: 'volcano' },
      { pic: '🛁', text: 'bath' },
    ],
    why: 'At school, children learn with teachers and friends.',
  },
  {
    ask: 'Who looks after people who are ill?',
    right: { pic: '🧑‍⚕️', text: 'doctor' },
    wrong: [
      { pic: '🧑‍🍳', text: 'cook' },
      { pic: '👨‍🌾', text: 'farmer' },
    ],
    why: 'Doctors and nurses help us get better.',
  },
  {
    ask: 'What is our planet called?',
    show: '🌍',
    right: { text: 'Earth' },
    wrong: [{ text: 'Moon' }, { text: 'Sun' }],
    why: 'We all live on planet Earth.',
    min: 2,
  },
  {
    ask: 'What do we wear when it is cold?',
    show: '⛄',
    right: { pic: '🧦', text: 'warm socks' },
    wrong: [
      { pic: '👓', text: 'glasses' },
      { pic: '🎈', text: 'balloon' },
    ],
    why: 'Warm clothes keep our bodies warm.',
  },
  {
    ask: 'Which place has many books to share?',
    show: '📚',
    right: { text: 'library' },
    wrong: [{ text: 'swimming pool' }, { text: 'bus stop' }],
    why: 'At a library you can borrow books.',
    min: 2,
  },
  {
    ask: 'What saves water?',
    show: '🚰',
    right: { text: 'Turn off the tap' },
    wrong: [{ text: 'Leave it running' }, { text: 'Fill the bath twice' }],
    why: 'Turning off the tap keeps clean water for later.',
    min: 2,
  },
];

export const FEELINGS: readonly Told[] = [
  { ask: 'Who feels happy?', right: { pic: '😄' }, wrong: [{ pic: '😢' }, { pic: '😤' }], why: 'A smile and bright eyes can mean happy.' },
  { ask: 'Who feels sad?', right: { pic: '😢' }, wrong: [{ pic: '😄' }, { pic: '😴' }], why: 'Tears can mean sad.' },
  {
    ask: 'Who feels scared?',
    right: { pic: '😨' },
    wrong: [{ pic: '😊' }, { pic: '😴' }],
    why: 'Wide eyes and an open mouth can mean scared.',
  },
  { ask: 'Who feels sleepy?', right: { pic: '😴' }, wrong: [{ pic: '🤩' }, { pic: '😮' }], why: 'Closed eyes can mean sleepy.' },
  {
    ask: 'Who feels angry?',
    right: { pic: '😠' },
    wrong: [{ pic: '😌' }, { pic: '😄' }],
    why: 'Low eyebrows and a tight mouth can mean angry.',
  },
  { ask: 'Who feels surprised?', right: { pic: '😮' }, wrong: [{ pic: '😴' }, { pic: '😠' }], why: 'A round mouth can mean surprised.' },
  {
    ask: 'Who feels calm?',
    right: { pic: '😌' },
    wrong: [{ pic: '😨' }, { pic: '😤' }],
    why: 'Soft eyes and a small smile can mean calm.',
  },
  {
    ask: 'Who feels excited?',
    right: { pic: '🤩' },
    wrong: [{ pic: '😴' }, { pic: '😢' }],
    why: 'Shining eyes and a big smile can mean excited.',
  },
  {
    ask: 'You feel worried. Who can you tell?',
    show: '😟',
    right: { pic: '👨‍👩‍👧', text: 'A grown-up you trust' },
    wrong: [
      { pic: '🤫', text: 'Nobody' },
      { pic: '🙉', text: 'Do not listen' },
    ],
    why: 'Telling a grown-up you trust can make a worry smaller.',
  },
  {
    ask: 'Your friend is crying. What is kind?',
    show: '😢',
    right: { pic: '🫂', text: 'Ask if they are okay' },
    wrong: [
      { pic: '😁', text: 'Laugh' },
      { pic: '🏃', text: 'Run away' },
    ],
    why: 'Asking shows that you care.',
  },
  {
    ask: 'You feel angry. What can help?',
    show: '😤',
    right: { pic: '🧘', text: 'Slow breaths' },
    wrong: [
      { pic: '💥', text: 'Hit something' },
      { pic: '📢', text: 'Shout' },
    ],
    why: 'Slow breaths help the body feel calm.',
  },
  {
    ask: 'It is too loud. What can you do?',
    show: '🔊',
    right: { pic: '🎧', text: 'Wear ear covers' },
    wrong: [
      { pic: '📢', text: 'Shout' },
      { pic: '🥁', text: 'Play a drum' },
    ],
    why: 'Ear covers or a quiet place can help.',
  },
  {
    ask: 'Someone wants a turn. What is kind?',
    show: '🛝',
    right: { pic: '🤝', text: 'Take turns' },
    wrong: [
      { pic: '✋', text: 'Push them' },
      { pic: '🙉', text: 'Do not listen' },
    ],
    why: 'When we take turns, everyone gets to play.',
  },
  {
    ask: 'You made a mistake. What can you say?',
    show: '🎨',
    right: { pic: '🙂', text: 'I can try again' },
    wrong: [
      { pic: '😟', text: 'I am no good' },
      { pic: '🗑️', text: 'I give up' },
    ],
    why: 'Everyone makes mistakes. Trying again is how we learn.',
    min: 2,
  },
  {
    ask: 'A new child is alone at playtime. What is kind?',
    show: '🧒',
    right: { pic: '👋', text: 'Ask them to play' },
    wrong: [
      { pic: '👀', text: 'Stare' },
      { pic: '🤫', text: 'Whisper about them' },
    ],
    why: 'A friendly hello helps someone feel welcome.',
    min: 2,
  },
];

const MAKERS: Record<Exclude<Topic, 'mix'>, ((r: R, l: Level) => Question)[]> = {
  numbers: [count, more, next, sum, count, sum],
  words: [find, read, goes, find, odd],
  patterns: [pattern, odd, next, pattern],
  nature: [who, told('nature', NATURE), who, told('nature', NATURE)],
  feelings: [told('feelings', FEELINGS)],
  world: [told('world', WORLD), goes, told('world', WORLD)],
};
const ORDER = ['numbers', 'words', 'patterns', 'nature', 'feelings', 'world'] as const;

/** A set of questions. The same seed, topic and level always give the same set, on every device and on the server. */
export function makeSet(seed: number, topic: Topic, level: Level, size = SET_SIZE): Question[] {
  const r = rng(seed * 7 + level * 101 + TOPICS.indexOf(topic) * 10007);
  const out: Question[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < size && i < size * 60; i++) {
    const at = topic === 'mix' ? ORDER[out.length % ORDER.length]! : topic;
    const makers = MAKERS[at];
    const q = makers[topic === 'mix' ? int(r, 0, makers.length - 1) : out.length % makers.length]!(r, level);
    const key =
      q.ask +
      JSON.stringify(q.vars ?? '') +
      (q.show ?? []).join('') +
      (q.line ?? []).join() +
      q.options
        .map(o => o.pic ?? o.text ?? o.n)
        .sort()
        .join();
    // the small lists can run out for long sets: after enough tries a repeat is allowed
    if (seen.has(key) || (i < size * 30 && seen.has(q.ask + (q.show ?? []).join('')) && ['feelings', 'nature', 'world'].includes(q.kind)))
      continue;
    seen.add(key);
    seen.add(q.ask + (q.show ?? []).join(''));
    out.push(q);
  }
  return out;
}

/** How many first tries were right. */
export function mark(set: Question[], answers: readonly unknown[]): number {
  return set.reduce((n, q, i) => n + (answers[i] === q.answer ? 1 : 0), 0);
}

// ---------------------------------------------------------------- safe nicknames

export const NICK_A = [
  'Happy',
  'Kind',
  'Brave',
  'Calm',
  'Sunny',
  'Clever',
  'Gentle',
  'Curious',
  'Jolly',
  'Bright',
  'Merry',
  'Cosy',
  'Lucky',
  'Swift',
  'Quiet',
  'Cheerful',
] as const;
export const NICK_B = [
  'Tiger',
  'Panda',
  'Owl',
  'Turtle',
  'Rabbit',
  'Dolphin',
  'Otter',
  'Hornbill',
  'Penguin',
  'Koala',
  'Fox',
  'Bear',
  'Whale',
  'Kitten',
  'Pony',
  'Robin',
] as const;
export const nickname = (r: R = Math.random): string => pick(r, NICK_A) + ' ' + pick(r, NICK_B);
export function isNickname(s: unknown): s is string {
  if (typeof s !== 'string') return false;
  const [a, b, c] = s.split(' ');
  return !c && (NICK_A as readonly string[]).includes(a ?? '') && (NICK_B as readonly string[]).includes(b ?? '');
}
