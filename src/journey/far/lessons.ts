/* The learning games of the second chapter: money, adding, taking away, words in order, animal calls, rhymes, measuring,
   the clock, left and right, the planets and hand signs. Each makes one question at a time for the quiz card, with the
   reason, a hint and what to say about a wrong answer. Texts are English and go through the app's dictionary. */
import { esc, pick, ri, shuffle } from '../core/helpers.js';
import { LNG } from '../core/language.js';
import { MODE } from '../core/play-styles.js';

interface Option {
  h: string;
  ok?: boolean;
  /** what the option says, for reading aloud and for the explanation */
  t?: string;
  /** place in the order, or -1 when it does not belong */
  o?: number;
  v?: string;
}
export interface Question {
  p: string;
  say: string;
  stage?: string;
  cols?: number;
  seq?: boolean;
  opts: Option[];
  x: { why: string; hint: string; wrong: string };
}
type Level = 1 | 2 | 3;
interface Stop {
  zone: number;
}
type Lang = 'en' | 'ms' | 'zh';
const lang = (): Lang => LNG() as Lang;
const any = <V>(list: readonly V[]): V => pick(list as V[]) as V;
const mix = <V>(list: readonly V[]): V[] => shuffle(list as V[]) as V[];

const num = (v: number | string): string => `<span class="num${String(v).length > 3 ? ' long' : ''}">${v}</span>`;
const pic = (e: string, l: string): string => `<span class="lab"><span class="le">${e}</span><small>${esc(l)}</small></span>`;
const row = (e: string, n: number, gone = 0): string =>
  `<div class="grp">${Array.from({ length: n }, (_, i) => `<span${i >= n - gone ? ' class="gone"' : ''}>${e}</span>`).join('')}</div>`;

/** The right number and others close to it. */
function near(n: number, k: number, step = 1): number[] {
  const s = new Set([n]);
  for (let g = 0; s.size < k && g < 60; g++) {
    const v = n + any([-3, -2, -1, 1, 2, 3]) * step;
    if (v > 0) s.add(v);
  }
  return mix([...s]);
}

/* ---------- money (Malaysian ringgit and sen, as simple drawings) ---------- */
const NOTE: Record<number, string> = { 1: '#4f8fd6', 5: '#46a86a', 10: '#d6564a', 20: '#e58f35' };
const note = (v: number): string =>
  `<svg class="mny" viewBox="0 0 92 50" width="92" height="50" aria-hidden="true"><rect x="1" y="1" width="90" height="48" rx="8" fill="${NOTE[v]}"/><rect x="6" y="6" width="80" height="38" rx="5" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/><circle cx="15" cy="25" r="6" fill="#fff" fill-opacity=".3"/><text x="${v > 9 ? 54 : 50}" y="33" text-anchor="middle" font-size="22" font-weight="700" fill="#fff" font-family="Fredoka,sans-serif">RM${v}</text></svg>`;
const coin = (v: number): string => {
  const gold = v >= 20,
    r = v === 50 ? 27 : v === 20 ? 24 : 21;
  return `<svg class="mny" viewBox="0 0 60 60" width="60" height="60" aria-hidden="true"><circle cx="30" cy="30" r="${r}" fill="${gold ? '#eac14d' : '#c9d0d6'}"/><circle cx="30" cy="30" r="${r - 4}" fill="none" stroke="${gold ? '#a87c1c' : '#8b969e'}" stroke-width="1.6"/><text x="30" y="37" text-anchor="middle" font-size="20" font-weight="700" fill="${gold ? '#6d4c08' : '#46525a'}" font-family="Fredoka,sans-serif">${v}</text></svg>`;
};
function money(l: Level): Question {
  if (l === 3 || (l === 2 && Math.random() < 0.3)) {
    const set: number[] = [];
    let sum = 0;
    for (let g = 0; g < 30 && set.length < ri(2, 4); g++) {
      const c = any([10, 20, 50]);
      if (sum + c <= 100) {
        set.push(c);
        sum += c;
      }
    }
    set.sort((a, b) => b - a);
    return {
      p: 'How many sen is this?',
      say: 'How many sen is this? Start with the biggest coin.',
      stage: `<div class="grp mnys">${set.map(coin).join('')}</div>`,
      opts: near(sum, 3, 10).map(v => ({ h: num(v), ok: v === sum })),
      x: {
        why: `${set.join(' + ')} = ${sum}`,
        hint: 'Start with the biggest coin, then count on in tens.',
        wrong: 'Count the coins again, one by one.',
      },
    };
  }
  const set: number[] = [];
  if (l === 2) set.push(10);
  if (Math.random() < (l === 1 ? 0.55 : 0.7)) set.push(5);
  for (let i = ri(set.length ? 1 : 2, l === 1 ? 4 : 3); i > 0; i--) set.push(1);
  const sum = set.reduce((a, b) => a + b, 0);
  return {
    p: 'How much money is this?',
    say: 'How much money is this? Start with the biggest note.',
    stage: `<div class="grp mnys">${set.map(note).join('')}</div>`,
    opts: near(sum, 3).map(v => ({ h: num('RM' + v), ok: v === sum, t: 'RM' + v })),
    x: {
      why: `${set.join(' + ')} = ${sum}`,
      hint: 'Start with the biggest note, then count on.',
      wrong: 'Count the notes again, one by one.',
    },
  };
}

/* ---------- adding and taking away ---------- */
const FRUIT = ['🍌', '🥭', '🍍', '🥥', '🍉', '🍊'];
function add(l: Level): Question {
  const top = [5, 8, 10][l - 1]!,
    a = ri(1, top),
    b = ri(1, l === 1 ? 4 : top),
    n = a + b,
    e = any(FRUIT);
  return {
    p: `${a} + ${b} = ?`,
    say: `${a} plus ${b}. How many altogether?`,
    stage: `${row(e, a)}<b class="op">+</b>${row(e, b)}`,
    opts: near(n, l === 1 ? 3 : 4).map(v => ({ h: num(v), ok: v === n })),
    cols: l === 1 ? 3 : 4,
    x: { why: `${a} + ${b} = ${n}`, hint: 'Say the first number, then count on.', wrong: 'Count all the fruit again.' },
  };
}
function takeaway(l: Level): Question {
  const a = ri(l === 1 ? 3 : 5, [6, 9, 12][l - 1]!),
    b = ri(1, Math.min(a - 1, l === 1 ? 3 : 6)),
    n = a - b;
  return {
    p: `${a} − ${b} = ?`,
    say: `${a} take away ${b}. How many are left?`,
    stage: row(any(['🍪', '🥚', '🐪', '⭐', '🥥']), a, b),
    opts: near(n, l === 1 ? 3 : 4).map(v => ({ h: num(v), ok: v === n })),
    cols: l === 1 ? 3 : 4,
    x: {
      why: `${a} − ${b} = ${n}`,
      hint: 'Count only the ones that are still bright.',
      wrong: 'The pale ones are gone. Count the others.',
    },
  };
}

/* ---------- words in order ---------- */
const SENTENCES: Record<Lang, readonly (readonly [string, string])[]> = {
  en: [
    ['🪁', 'I fly my kite'],
    ['🐱', 'The cat is asleep'],
    ['🌧️', 'It rains a lot'],
    ['🍌', 'We eat a banana'],
    ['🐃', 'The buffalo likes mud'],
    ['👵', 'Grandma tells a story'],
    ['🚲', 'I ride my bike'],
    ['🐟', 'The fish can swim'],
  ],
  ms: [
    ['🪁', 'Saya main wau'],
    ['🐱', 'Kucing itu tidur'],
    ['🌧️', 'Hujan turun lebat'],
    ['🍌', 'Kami makan pisang'],
    ['🐃', 'Kerbau suka lumpur'],
    ['👵', 'Nenek bercerita malam ini'],
    ['🚲', 'Saya naik basikal'],
    ['🐟', 'Ikan pandai berenang'],
  ],
  zh: [
    ['🪁', '我 放 风筝'],
    ['🐱', '小猫 在 睡觉'],
    ['🌧️', '外面 下 大雨'],
    ['🍌', '我们 吃 香蕉'],
    ['🐃', '水牛 喜欢 泥巴'],
    ['👵', '奶奶 给我 讲 故事'],
    ['🚲', '我 会 骑 自行车'],
    ['🐟', '小鱼 会 游泳'],
  ],
};
function sentence(): Question {
  const [e, text] = fresh('sentence', SENTENCES[lang()], s => s[1]),
    words = text.split(' ');
  let opts = mix(words.map((v, o) => ({ v, o })));
  if (opts.every((w, i) => w.o === i)) opts = opts.reverse();
  return {
    p: `<span class="bigemo">${e}</span> Put the words in order`,
    say: 'Tap the words in order to make a sentence.',
    seq: true,
    cols: Math.min(3, words.length),
    stage: `<div class="slots words" data-notr>${words.map(() => '<i></i>').join('')}</div>`,
    opts: opts.map(w => ({ h: `<span class="wrd">${esc(w.v)}</span>`, o: w.o, v: w.v, t: w.v })),
    x: {
      why: text,
      hint: 'Which word starts with a big letter? Say the sentence out loud.',
      wrong: 'Not that word yet. Say the sentence out loud.',
    },
  };
}

/* ---------- animals: their calls and what makes them special ---------- */
type Animal = readonly [string, string];
const A = {
  cow: ['🐮', 'cow'],
  duck: ['🦆', 'duck'],
  sheep: ['🐑', 'sheep'],
  lion: ['🦁', 'lion'],
  snake: ['🐍', 'snake'],
  owl: ['🦉', 'owl'],
  frog: ['🐸', 'frog'],
  bee: ['🐝', 'bee'],
  horse: ['🐴', 'horse'],
  cat: ['🐱', 'cat'],
  dog: ['🐶', 'dog'],
  elephant: ['🐘', 'elephant'],
  giraffe: ['🦒', 'giraffe'],
  zebra: ['🦓', 'zebra'],
  turtle: ['🐢', 'turtle'],
  monkey: ['🐵', 'monkey'],
  bat: ['🦇', 'bat'],
  crocodile: ['🐊', 'crocodile'],
} as const satisfies Record<string, Animal>;
type Name = keyof typeof A;
type Clue = readonly [question: string, who: Name, because: string];
const CALLS: readonly Clue[] = [
  ['Who says moo?', 'cow', 'The cow says moo.'],
  ['Who says quack?', 'duck', 'The duck says quack.'],
  ['Who says baa?', 'sheep', 'The sheep says baa.'],
  ['Who roars?', 'lion', 'The lion roars. You can hear it from far away.'],
  ['Who hisses?', 'snake', 'The snake hisses when it wants to be left alone.'],
  ['Who says hoo, hoo at night?', 'owl', 'The owl is awake at night and calls hoo, hoo.'],
  ['Who croaks by the pond?', 'frog', 'The frog croaks to call other frogs.'],
  ['Who buzzes from flower to flower?', 'bee', 'The bee beats its wings so fast that they buzz.'],
  ['Who neighs?', 'horse', 'The horse neighs to say hello to other horses.'],
  ['Who says meow?', 'cat', 'The cat says meow, mostly to people.'],
  ['Who says woof?', 'dog', 'The dog says woof.'],
];
const RIDDLES: readonly Clue[] = [
  ['Who has a long trunk?', 'elephant', 'The elephant drinks and picks things up with its trunk.'],
  ['Who has a very long neck?', 'giraffe', 'The giraffe eats leaves from the top of tall trees.'],
  ['Who has black and white stripes?', 'zebra', 'Every zebra has its own pattern of stripes.'],
  ['Who carries a shell on its back?', 'turtle', 'The shell keeps the turtle safe.'],
  ['Who swings from tree to tree?', 'monkey', 'The monkey has strong arms and hands that hold on tight.'],
  ['Who sleeps upside down?', 'bat', 'The bat hangs by its feet when it sleeps.'],
  ['Who has a big mouth full of teeth and lives in the river?', 'crocodile', 'The crocodile lies still in the water like a log.'],
  ['Who has no legs at all?', 'snake', 'The snake slides along on its belly.'],
];
/** Not one of the last few again. */
const seen = new Map<string, string[]>();
function fresh<V>(kind: string, list: readonly V[], name: (v: V) => string): V {
  const old = seen.get(kind) ?? [],
    v = any(list.filter(q => !old.includes(name(q))));
  seen.set(kind, [...old, name(v)].slice(-Math.max(1, Math.floor(list.length * 0.6))));
  return v;
}
function calls(l: Level): Question {
  const call = Math.random() < (l === 1 ? 0.6 : 0.4),
    [q, who, why] = call ? fresh('call', CALLS, c => c[0]) : fresh('riddle', RIDDLES, c => c[0]),
    n = l === 1 ? 3 : 4,
    others = mix((Object.keys(A) as Name[]).filter(k => k !== who)).slice(0, n - 1);
  return {
    p: q,
    say: q,
    cols: n === 4 ? 2 : 3,
    opts: mix([who, ...others]).map(k => ({ h: pic(A[k][0], A[k][1]), ok: k === who, t: A[k][1] })),
    x: {
      why,
      hint: call ? 'Make the sound out loud. Who sounds like that?' : 'Look at the body of each animal.',
      wrong: 'Not this one. Look again.',
    },
  };
}

/* ---------- rhymes, in the child's own language ---------- */
type Word = readonly [string, string];
const RHYMES: Record<Lang, readonly (readonly Word[])[]> = {
  en: [
    [
      ['🐱', 'cat'],
      ['🎩', 'hat'],
      ['🦇', 'bat'],
    ],
    [
      ['🐶', 'dog'],
      ['🐸', 'frog'],
      ['🪵', 'log'],
    ],
    [
      ['🐝', 'bee'],
      ['🌳', 'tree'],
      ['🔑', 'key'],
    ],
    [
      ['🌙', 'moon'],
      ['🥄', 'spoon'],
      ['🎈', 'balloon'],
    ],
    [
      ['🚗', 'car'],
      ['⭐', 'star'],
      ['🫙', 'jar'],
    ],
    [
      ['🐭', 'mouse'],
      ['🏠', 'house'],
    ],
    [
      ['🎂', 'cake'],
      ['🐍', 'snake'],
      ['🏞️', 'lake'],
    ],
    [
      ['👑', 'king'],
      ['💍', 'ring'],
    ],
  ],
  ms: [
    [
      ['📖', 'buku'],
      ['🔨', 'paku'],
      ['🧒', 'aku'],
    ],
    [
      ['🐟', 'ikan'],
      ['🍽️', 'makan'],
    ],
    [
      ['🪨', 'batu'],
      ['1️⃣', 'satu'],
      ['👞', 'sepatu'],
    ],
    [
      ['🎩', 'topi'],
      ['☕', 'kopi'],
      ['🐮', 'sapi'],
    ],
    [
      ['🌙', 'bulan'],
      ['🛣️', 'jalan'],
    ],
    [
      ['🍞', 'roti'],
      ['❤️', 'hati'],
    ],
    [
      ['👁️', 'mata'],
      ['💎', 'permata'],
    ],
    [
      ['🌸', 'bunga'],
      ['🐱', 'manja'],
    ],
  ],
  zh: [
    [
      ['🌸', '花'],
      ['🍉', '瓜'],
      ['🐸', '蛙'],
    ],
    [
      ['🐟', '鱼'],
      ['🌧️', '雨'],
    ],
    [
      ['⛰️', '山'],
      ['☂️', '伞'],
    ],
    [
      ['🐶', '狗'],
      ['✋', '手'],
      ['🍷', '酒'],
    ],
    [
      ['⭐', '星'],
      ['👁️', '睛'],
    ],
    [
      ['🐱', '猫'],
      ['🍞', '包'],
    ],
    [
      ['🐔', '鸡'],
      ['👕', '衣'],
    ],
    [
      ['🌙', '月'],
      ['❄️', '雪'],
    ],
  ],
};
function rhyme(l: Level): Question {
  // a pair that only nearly rhymes is left out
  const sets = RHYMES[lang()].filter(s => !s.some(w => w[1] === 'manja')),
    set = fresh('rhyme', sets, r => r[0]![1]),
    [a, b] = mix(set) as [Word, Word],
    others = mix(sets.filter(s => s !== set))
      .slice(0, l === 1 ? 1 : 2)
      .map(s => any(s));
  return {
    p: `<span>Which one rhymes with</span> <span class="bigemo">${a[0]}</span> <b data-notr>${esc(a[1])}</b>`,
    say: `Which one rhymes with ${a[1]}?`,
    cols: others.length + 1,
    opts: mix([b, ...others]).map(w => ({ h: pic(w[0], w[1]), ok: w === b, t: w[1] })),
    x: { why: `${a[1]} · ${b[1]}`, hint: 'Say both words slowly. Listen to the end.', wrong: 'The end sounds different. Listen again.' },
  };
}

/* ---------- long and short, tall and small, heavy and light ---------- */
const snake = (w: number, c: string): string =>
  `<svg viewBox="0 0 240 44" width="${Math.round(w * 1.9)}" height="${Math.round(((w * 1.9) / 240) * 44 + 12)}" preserveAspectRatio="none" aria-hidden="true"><path d="M8 28 Q30 6 52 24 T96 24 T140 24 T184 24 Q204 12 218 20" fill="none" stroke="${c}" stroke-width="13" stroke-linecap="round"/><circle cx="222" cy="20" r="12" fill="${c}"/><circle cx="226" cy="16" r="3" fill="#1d2430"/><path d="M233 21l7 -3m-7 3l7 4" stroke="#e2453c" stroke-width="2"/></svg>`;
const tree = (h: number): string =>
  `<svg viewBox="0 0 60 ${h}" width="60" height="${h}" aria-hidden="true"><rect x="25" y="${h - 34}" width="10" height="34" rx="3" fill="#8a5a3a"/><ellipse cx="30" cy="${(h - 26) / 2 + 2}" rx="25" ry="${(h - 26) / 2}" fill="#4fa958"/></svg>`;
const HEAVY: readonly (readonly [Word, Word])[] = [
  [
    ['🐘', 'elephant'],
    ['🐭', 'mouse'],
  ],
  [
    ['🚌', 'bus'],
    ['🎈', 'balloon'],
  ],
  [
    ['🪨', 'rock'],
    ['🪶', 'feather'],
  ],
  [
    ['🍉', 'watermelon'],
    ['🍓', 'strawberry'],
  ],
  [
    ['🐳', 'whale'],
    ['🐠', 'fish'],
  ],
];
function measure(l: Level): Question {
  const kind = fresh('measure', l === 1 ? ['snake', 'tree', 'heavy'] : ['snake', 'tree', 'heavy', 'blocks'], k => k);
  if (kind === 'blocks') {
    const n = ri(3, l === 3 ? 9 : 7);
    return {
      p: 'How many blocks long is the snake?',
      say: 'How many blocks long is the snake?',
      stage: `<div class="rule"><div style="width:${n * 34}px">${snake(100, '#5bb06c').replace(/width="\d+" height="\d+"/, 'width="100%" height="34"')}</div><div class="blk">${'<i></i>'.repeat(n)}</div></div>`,
      opts: near(n, 3).map(v => ({ h: num(v), ok: v === n })),
      x: {
        why: `The snake is as long as ${n} blocks.`,
        hint: 'Count the blocks under the snake.',
        wrong: 'Touch each block and count again.',
      },
    };
  }
  if (kind === 'heavy') {
    const [big, small] = fresh('heavy', HEAVY, h => h[0][1]),
      up = Math.random() < 0.6;
    return {
      p: up ? 'Which one is heavier?' : 'Which one is lighter?',
      say: up ? 'Which one is heavier?' : 'Which one is lighter?',
      cols: 2,
      opts: mix([big, small]).map(w => ({ h: pic(w[0], w[1]), ok: (w === big) === up, t: w[1] })),
      x: {
        why: up ? 'It is much harder to lift.' : 'You could lift it with one hand.',
        hint: 'Which one could you pick up?',
        wrong: up ? 'That one is lighter.' : 'That one is heavier.',
      },
    };
  }
  const long = Math.random() < 0.6,
    n = l === 1 ? 2 : 3,
    sizes = mix([38, 62, 86].slice(l === 1 ? 1 : 0)).slice(0, n),
    goal = long ? Math.max(...sizes) : Math.min(...sizes),
    cols = mix(['#5bb06c', '#e0862f', '#7b63c9']),
    sn = kind === 'snake';
  const say = sn
    ? long
      ? 'Which snake is the longest?'
      : 'Which snake is the shortest?'
    : long
      ? 'Which tree is the tallest?'
      : 'Which tree is the shortest?';
  return {
    p: say,
    say,
    cols: sn ? 1 : n,
    opts: sizes.map((s, i) => ({ h: sn ? snake(s, cols[i]!) : tree(s * 1.35 + 14), ok: s === goal })),
    x: {
      why: sn ? 'Compare where they end.' : 'Compare the tops of the trees.',
      hint: 'Look from one end to the other.',
      wrong: 'Look again at how far it goes.',
    },
  };
}

/* ---------- the clock ---------- */
const clockFace = (h: number, m: number): string => {
  const ha = ((h % 12) + m / 60) * 30,
    ma = m * 6;
  return `<svg class="clk" viewBox="0 0 200 200" width="190" height="190" role="img" aria-label="Clock"><circle cx="100" cy="100" r="94" fill="#fffdf6" stroke="#e8673c" stroke-width="9"/>${Array.from(
    { length: 12 },
    (_, i) => {
      const a = ((i + 1) * Math.PI) / 6;
      return `<text x="${(100 + Math.sin(a) * 72).toFixed(1)}" y="${(100 - Math.cos(a) * 72 + 8).toFixed(1)}" text-anchor="middle" font-size="23" font-weight="600" fill="#2b2b33" font-family="Fredoka,sans-serif">${i + 1}</text>`;
    },
  ).join(
    '',
  )}<line x1="100" y1="100" x2="100" y2="58" stroke="#e8673c" stroke-width="10" stroke-linecap="round" transform="rotate(${ha} 100 100)"/><line x1="100" y1="100" x2="100" y2="34" stroke="#2f6fb0" stroke-width="6" stroke-linecap="round" transform="rotate(${ma} 100 100)"/><circle cx="100" cy="100" r="8" fill="#2b2b33"/></svg>`;
};
function clock(l: Level): Question {
  const mins = l === 1 ? [0] : l === 2 ? [0, 30] : [0, 15, 30, 45],
    h = ri(1, 12),
    m = any(mins),
    show = (a: number, b: number) => `${a}:${String(b).padStart(2, '0')}`,
    right = show(h, m),
    set = new Set([right]);
  // the mix-up to look out for: reading the long hand as the hour
  if (l > 1) set.add(show(m === 0 ? 12 : m / 5, h === 12 ? 0 : h * 5 > 55 ? 0 : h * 5));
  for (let g = 0; set.size < (l === 1 ? 3 : 4) && g < 60; g++) set.add(show(((h + ri(0, 3) + 10) % 12) + 1, any(mins)));
  return {
    p: 'What time is it?',
    say: 'What time is it? Look at the short hand first.',
    stage: clockFace(h, m),
    cols: l === 1 ? 3 : 4,
    opts: mix([...set]).map(v => ({ h: num(v), ok: v === right, t: v })),
    x: { why: right, hint: 'The short hand shows the hour. The long hand shows the minutes.', wrong: 'Look at the short hand again.' },
  };
}

/* ---------- left and right ---------- */
const ARROWS = { left: 180, right: 0, up: -90, down: 90 } as const,
  WAY = { left: 'Left', right: 'Right', up: 'Up', down: 'Down' } as const,
  SIDE = { left: 'On the left', right: 'On the right' } as const;
const arrow = (d: keyof typeof ARROWS, c: string): string =>
  `<svg viewBox="0 0 80 80" width="72" height="72" aria-hidden="true"><g transform="rotate(${ARROWS[d]} 40 40)"><path d="M10 32h32V16l30 24-30 24V48H10z" fill="${c}" stroke-linejoin="round" stroke="${c}" stroke-width="5"/></g></svg>`;
function left(l: Level): Question {
  const kind = fresh('side', ['arrow', 'side', 'pick'], k => k);
  if (kind === 'arrow') {
    const d = any(l === 1 ? (['left', 'right'] as const) : (['left', 'right', 'left', 'right', 'up', 'down'] as const)),
      all = (l === 1 ? ['left', 'right'] : ['left', 'right', 'up', 'down']) as (keyof typeof ARROWS)[],
      say = {
        left: 'Which arrow points left?',
        right: 'Which arrow points right?',
        up: 'Which arrow points up?',
        down: 'Which arrow points down?',
      }[d];
    return {
      p: say,
      say,
      cols: l === 1 ? 2 : 4,
      opts: mix(all).map((k, i) => ({ h: arrow(k, ['#2f8f9d', '#e0862f', '#7b63c9', '#d2483f'][i]!), ok: k === d, t: WAY[k] })),
      x: {
        why: 'The tip of the arrow shows the way.',
        hint: 'Hold up your hands. Your left hand makes an L with the thumb out.',
        wrong: 'That arrow points another way.',
      },
    };
  }
  const d = any(['left', 'right'] as const);
  if (kind === 'side')
    return {
      p: 'On which side of the tree is the camel?',
      say: 'On which side of the tree is the camel?',
      stage: `<div class="grp side"><span>${d === 'left' ? '🐪' : ''}</span><span>🌴</span><span>${d === 'right' ? '🐪' : ''}</span></div>`,
      cols: 2,
      opts: (['left', 'right'] as const).map(k => ({
        h: `<span class="lab"><span class="le">${arrow(k, k === 'left' ? '#2f8f9d' : '#e0862f')}</span><small>${SIDE[k]}</small></span>`,
        ok: k === d,
        t: SIDE[k],
      })),
      x: {
        why: d === 'left' ? 'The camel is on the left.' : 'The camel is on the right.',
        hint: 'Your left hand makes an L with the thumb out.',
        wrong: 'Look at the tree, then at the camel.',
      },
    };
  const two = mix(['🐪', '🦊', '🐢', '🦎', '🌵', '⛺', '🐎', '🏺']).slice(0, l === 1 ? 2 : 3),
    say = d === 'left' ? 'Tap the one on the left.' : 'Tap the one on the right.';
  return {
    p: say,
    say,
    cols: two.length,
    opts: two.map((e, i) => ({ h: `<span class="bigemo">${e}</span>`, ok: i === (d === 'left' ? 0 : two.length - 1) })),
    x: {
      why: d === 'left' ? 'That one is on the left.' : 'That one is on the right.',
      hint: 'Your left hand makes an L with the thumb out.',
      wrong: 'That is the other side.',
    },
  };
}

/* ---------- the planets ---------- */
const BODY: Record<string, (id: string) => string> = {
  Sun: () =>
    '<circle cx="50" cy="50" r="34" fill="#ffc62e"/><g stroke="#ffc62e" stroke-width="7" stroke-linecap="round"><path d="M50 4v8M50 88v8M4 50h8M88 50h8M17 17l6 6M77 77l6 6M83 17l-6 6M23 77l-6 6"/></g>',
  Mercury: () =>
    '<circle cx="50" cy="50" r="24" fill="#a9a29a"/><circle cx="42" cy="44" r="5" fill="#8c857d"/><circle cx="58" cy="56" r="7" fill="#8c857d"/><circle cx="56" cy="38" r="3" fill="#8c857d"/>',
  Venus: () =>
    '<circle cx="50" cy="50" r="30" fill="#eeb95c"/><path d="M22 42q28 12 56 0M23 58q27 12 54 0" fill="none" stroke="#f8dca0" stroke-width="6"/>',
  Earth: () =>
    '<circle cx="50" cy="50" r="32" fill="#3d9be0"/><path d="M34 30q12-8 18 2t-8 14-14 2 4-18zM58 50q14-6 18 4t-10 18-12-6 4-16z" fill="#5fbf66"/><path d="M24 62q12-4 20 0" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>',
  Moon: () =>
    '<circle cx="50" cy="50" r="27" fill="#d9d9e3"/><circle cx="42" cy="42" r="6" fill="#bdbdcc"/><circle cx="60" cy="54" r="8" fill="#bdbdcc"/><circle cx="46" cy="64" r="4" fill="#bdbdcc"/>',
  Mars: () =>
    '<circle cx="50" cy="50" r="28" fill="#dc6240"/><path d="M28 44q18 8 40-2M32 62q18 6 34-2" fill="none" stroke="#b84a2d" stroke-width="5"/><ellipse cx="50" cy="24.5" rx="9" ry="3" fill="#fff"/>',
  Jupiter: id =>
    `<clipPath id="${id}"><circle cx="50" cy="50" r="40"/></clipPath><g clip-path="url(#${id})"><rect width="100" height="100" fill="#ecc89a"/><rect y="20" width="100" height="9" fill="#c98f5c"/><rect y="38" width="100" height="12" fill="#d9a56e"/><rect y="62" width="100" height="9" fill="#c98f5c"/><rect y="78" width="100" height="7" fill="#d9a56e"/><ellipse cx="66" cy="57" rx="10" ry="6" fill="#c4573a"/></g>`,
  Saturn: () =>
    '<ellipse cx="50" cy="50" rx="48" ry="13" fill="none" stroke="#c9a468" stroke-width="7" transform="rotate(-16 50 50)"/><circle cx="50" cy="50" r="27" fill="#f0d08e"/><path d="M4 63Q50 82 96 37" fill="none" stroke="#c9a468" stroke-width="7" transform="translate(0 -3)" opacity="0"/><path d="M24 57q26 14 52-9" fill="none" stroke="#c9a468" stroke-width="6"/>',
  Neptune: () =>
    '<circle cx="50" cy="50" r="30" fill="#3f63d6"/><path d="M24 42q26 9 52 0M25 60q25 8 50-1" fill="none" stroke="#7f9cf0" stroke-width="5"/>',
};
let ids = 0;
const bodyName = (k: string): string => (k === 'Sun' ? 'The Sun' : k);
const body = (k: string): string =>
  `<span class="lab"><svg viewBox="0 0 100 100" width="84" height="84" aria-hidden="true">${BODY[k]!('pl' + ids++)}</svg><small>${bodyName(k)}</small></span>`;
const SPACE: readonly (readonly [string, string, string])[] = [
  ['Which planet do we live on?', 'Earth', 'Our planet has blue seas and green land.'],
  ['Which planet has big rings?', 'Saturn', 'Its rings are made of ice and stones.'],
  ['Which planet is red?', 'Mars', 'Its ground is full of rust, so it looks red.'],
  ['Which planet is the biggest?', 'Jupiter', 'More than a thousand Earths would fit inside.'],
  ['Which planet is closest to the Sun?', 'Mercury', 'It is also the smallest planet.'],
  ['What do all the planets go round?', 'Sun', 'The Sun is a star. It gives us light and warmth.'],
  ['What goes round the Earth?', 'Moon', 'It takes about a month to go round once.'],
  ['Which planet is dark blue and the furthest away?', 'Neptune', 'It is so far away that the Sun looks like a bright star.'],
  ['Which planet is the hottest?', 'Venus', 'Thick clouds keep the heat in.'],
];
function planets(l: Level): Question {
  const [q, a, why] = fresh('space', SPACE.slice(0, [5, 7, 9][l - 1]), x => x[1]),
    n = l === 1 ? 3 : 4,
    others = mix(Object.keys(BODY).filter(k => k !== a && !(a === 'Neptune' && k === 'Earth'))).slice(0, n - 1);
  return {
    p: q,
    say: q,
    cols: n === 4 ? 2 : 3,
    opts: mix([a, ...others]).map(k => ({ h: body(k), ok: k === a, t: bodyName(k) })),
    x: { why, hint: 'Look at the colours and the shape.', wrong: 'Not that one. Look at the pictures again.' },
  };
}

/* ---------- hand signs, from the sign pages of the app and in the child's own language ---------- */
let signsHere = true;
if (typeof Image !== 'undefined') {
  // without internet and without the sign pack there are no pictures, so another question takes its place
  const im = new Image();
  im.onerror = () => {
    signsHere = false;
  };
  im.src = '../signs/en/N-5.webp';
}
const SIGNS: readonly Word[] = [
  ['👋', 'hello'],
  ['🙏', 'thanks'],
  ['🆘', 'help'],
  ['💧', 'water'],
  ['🍽️', 'eat'],
  ['😴', 'sleep'],
  ['✋', 'stop'],
  ['🎲', 'play'],
  ['😊', 'happy'],
  ['😢', 'sad'],
];
const hand = (file: string): string =>
  `<div class="hsgn"><img src="../signs/${lang()}/${file}.webp" alt="" width="300" height="300"></div>`;
function signs(l: Level): Question {
  if (!signsHere) return left(l);
  const kind = any(l === 1 ? ['number', 'word'] : ['number', 'word', 'letter']);
  const x = {
    why: 'Now make the sign with your own hand.',
    hint: 'Copy the hand with your own fingers.',
    wrong: 'Look at the fingers again.',
  };
  if (kind === 'number') {
    const n = ri(1, l === 1 ? 5 : 10);
    return {
      p: 'Which number is this sign?',
      say: 'Which number is this sign?',
      stage: hand('N-' + n),
      opts: near(n, 3)
        .filter(v => v <= 13)
        .map(v => ({ h: num(v), ok: v === n })),
      x,
    };
  }
  if (kind === 'letter') {
    const abc = 'ABCDEFILOUVWY'.split('').filter(c => !(MODE().read && 'BD'.includes(c))),
      c = any(abc);
    return {
      p: 'Which letter is this sign?',
      say: 'Which letter is this sign?',
      stage: hand('L-' + c.toLowerCase()),
      opts: mix([c, ...mix(abc.filter(q => q !== c)).slice(0, 2)]).map(v => ({ h: num(v), ok: v === c })),
      x,
    };
  }
  const w = any(SIGNS);
  return {
    p: 'What does this sign say?',
    say: 'What does this sign say?',
    stage: hand(w[1]),
    opts: mix([w, ...mix(SIGNS.filter(s => s !== w)).slice(0, 2)]).map(s => ({ h: pic(s[0], s[1]), ok: s === w, t: s[1] })),
    x,
  };
}

export const FAR_LESSONS: Record<string, (l: Level, st: Stop) => Question> = {
  money,
  add,
  takeaway,
  sentence,
  calls,
  rhyme,
  measure,
  clock,
  left,
  planets,
  signs,
};
