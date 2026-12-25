/* Sprout class: reading and writing sentences, sums to 20, money, time, measuring and feelings in stories. */
import { between, fill, mix, numbers, one, pick, quiz, some } from '../make';
import type { Make, Opt, T3, Unit } from '../types';
import { feelFilm } from './seed';
import { HUES, P, THINGS, thing } from './words';

const same = (x: string): T3 => [x, x, x];
/* ---- reading and building sentences (English) ---- */
const GAPS: [string, string, [string, string], string?][] = [
  ['I ___ a cat.', 'see', ['the', 'is'], 'cat'],
  ['The dog ___ brown.', 'is', ['to', 'my'], 'dog'],
  ['I go ___ school.', 'to', ['is', 'a'], 's:pack'],
  ['This is ___ bag.', 'my', ['go', 'are'], 'bag'],
  ['We ___ happy.', 'are', ['is', 'the'], 's:share'],
  ['The fish is ___ the water.', 'in', ['on', 'my'], 'fish'],
  ['I like ___ eat rice.', 'to', ['is', 'we'], 's:eat'],
  ['She ___ a red ball.', 'has', ['are', 'in'], 'ball'],
  ['Look ___ the rainbow!', 'at', ['is', 'my'], 'rainbow'],
  ['The hat is ___ the bed.', 'on', ['go', 'are'], 'hat'],
];
const art = (p?: string) => (!p ? undefined : p.startsWith('s:') ? { scene: p.slice(2) } : { pic: p });
const gap: Make = () => {
  const [s, a, b, p] = one(GAPS);
  return pick(
    ['Which word fits?', 'Perkataan mana yang sesuai?', '哪个词合适？'],
    [a, ...b].map(text => ({ text, say: s.replace('___', text) })),
    { show: { ...art(p), text: s }, hint: same(s.replace('___', a)) },
  );
};
const LINES: [string, string, [string, string]][] = [
  ['I brush my teeth.', 's:brush', ['s:eat', 's:sleep']],
  ['The dog is happy.', 'dog', ['cat', 'fish']],
  ['We cross the road with Mum.', 's:road', ['s:bike', 's:hot']],
  ['I see a red car.', 'car', ['bus', 'boat']],
  ['She waters the plant.', 's:plant', ['s:wash', 's:tidy']],
  ['The bird is blue.', 'bird', ['duck', 'hen']],
  ['He rides a bike.', 's:bike', ['s:road', 's:beach']],
  ['We put paper in the blue bin.', 's:recycle', ['s:tidy', 's:eat']],
  ['The turtle is green.', 'turtle', ['crab', 'whale']],
  ['It is time to sleep.', 's:sleep', ['s:wake', 's:eat']],
  ['They share a biscuit.', 's:share', ['s:hot', 's:no']],
  ['The moon is in the sky.', 'moon', ['sun', 'cloud']],
];
const readFind: Make = () => {
  const [s, a, b] = one(LINES);
  return pick(
    ['Read it. Which picture shows it?', 'Baca. Gambar mana yang betul?', '读一读，是哪张图？'],
    [a, ...b].map(x => ({ ...art(x) })),
    { show: { text: s }, hint: same(s) },
  );
};
const BUILD: [string, string?][] = [
  ['I like my teddy.', 'teddy'],
  ['The cat is on the bed.', 'cat'],
  ['We eat rice.', 's:eat'],
  ['The bus is yellow.', 'bus'],
  ['I can ride a bike.', 's:bike'],
  ['The bird can sing.', 'bird'],
  ['My shoes are red.', 'shoe'],
  ['She has a big cake.', 'cake'],
  ['We go to school.', 's:pack'],
  ['The sun is hot.', 'sun'],
];
const sentence: Make = () => {
  const [s, p] = one(BUILD);
  return {
    k: 'build',
    q: ['Put the words in order.', 'Susun perkataan mengikut urutan.', '把词语排成句子。'],
    show: art(p),
    parts: s.split(' '),
    join: ' ',
    hint: [
      'Start with the word that has a capital letter. End with the full stop.',
      'Mula dengan perkataan berhuruf besar. Akhiri dengan noktah.',
      '从有大写字母的词开始，以句号结尾。',
    ],
  };
};
const CAPS: [string, string, string][] = [
  ['My name is Ali.', 'my name is Ali.', 'My name is ali'],
  ['We live in Malaysia.', 'we live in malaysia.', 'We live in Malaysia'],
  ['The dog runs fast.', 'the dog runs fast.', 'The dog runs fast'],
  ['I like mangoes.', 'i like mangoes.', 'I like mangoes'],
  ['Today is Monday.', 'today is Monday.', 'Today is monday'],
  ['Mei has a red bag.', 'mei has a red bag.', 'Mei has a red bag'],
  ['Can you help me?', 'can you help me?', 'Can you help me'],
];
const capital: Make = () => {
  const c = one(CAPS);
  return pick(
    ['Which sentence is written the right way?', 'Ayat mana yang ditulis dengan betul?', '哪个句子写对了？'],
    c.map(text => ({ text, say: c[0] })),
    {
      hint: [
        'Look for a capital letter at the start and a full stop or question mark at the end.',
        'Cari huruf besar di awal dan noktah atau tanda soal di akhir.',
        '看看开头有没有大写字母，结尾有没有句号或问号。',
      ],
    },
  );
};
const capSort: Make = () => ({
  k: 'sort',
  q: ['Which words need a capital letter?', 'Perkataan mana perlu huruf besar?', '哪些词要大写？'],
  bins: [{ text: ['Capital letter', 'Huruf besar', '要大写'] }, { text: ['Small letter', 'Huruf kecil', '不用大写'] }],
  items: mix([
    ...some(['ali', 'malaysia', 'monday', 'mei', 'penang', 'raya'], 3).map(x => ({ o: { text: x }, in: 0 })),
    ...some(['cat', 'school', 'rice', 'happy', 'bag', 'run'], 3).map(x => ({ o: { text: x }, in: 1 })),
  ]),
  hint: [
    'Names of people, places and days start with a capital letter.',
    'Nama orang, tempat dan hari bermula dengan huruf besar.',
    '人名、地名和星期的开头要大写。',
  ],
});
const ASKS: [string, string, string][] = [
  ['What is your name?', 'My name is Lin.', 'I like your name.'],
  ['Where is my shoe?', 'My shoe is here.', 'I have a shoe.'],
  ['Can I play too?', 'I can play.', 'Let us play.'],
  ['When is lunch?', 'Lunch is at one.', 'Lunch was good.'],
  ['Who is that?', 'That is my teacher.', 'I see my teacher.'],
  ['Do you like durian?', 'I like durian.', 'Durian is a fruit.'],
];
const question: Make = () =>
  pick(
    ['Which one is a question?', 'Yang mana satu soalan?', '哪一个是问句？'],
    one(ASKS).map(text => ({ text, say: text })),
    { hint: ['A question ends with a question mark: ?', 'Soalan berakhir dengan tanda soal: ?', '问句的结尾是问号：？'] },
  );
const askMatch: Make = () => ({
  k: 'match',
  q: ['Match each question to its answer.', 'Padankan soalan dengan jawapannya.', '把问题和答案配对。'],
  pairs: some(
    [
      ['Who is this?', 'My teacher'],
      ['Where are you?', 'At school'],
      ['When do we eat?', 'After play time'],
      ['What is it?', 'A red ball'],
      ['How are you?', 'I am fine'],
    ],
    3,
  ).map(([a, b]) => [
    { text: a!, say: a! },
    { text: b!, say: b! },
  ]),
});

/* ---- sums to 20 ---- */
const sum20: Make = () => {
  const s = between(9, 20),
    a = between(Math.max(2, s - 10), Math.min(10, s - 1)),
    t = `${a} + ${s - a} = ?`;
  return pick(same(t), numbers(s, 5, 22), {
    show: { text: `${a} + ${s - a}` },
    hint: fill(['Start at {a}. Count on {b} more.', 'Mula dari {a}. Kira {b} lagi.', '从{a}开始，再数{b}个。'], {
      a: String(a),
      b: String(s - a),
    }),
  });
};
const minus20: Make = () => {
  const n = between(10, 20),
    b = between(1, 9),
    t = `${n} − ${b} = ?`;
  return pick(same(t), numbers(n - b, 0, 20), {
    show: { text: `${n} − ${b}` },
    hint: fill(['Start at {n}. Count back {b}.', 'Mula dari {n}. Kira ke belakang {b}.', '从{n}开始，往回数{b}个。'], {
      n: String(n),
      b: String(b),
    }),
  });
};
const missing: Make = () => {
  const s = between(8, 18),
    a = between(2, s - 2),
    t = `${a} + ? = ${s}`;
  return pick(['Which number is missing?', 'Nombor mana yang hilang?', '少了哪个数字？'], numbers(s - a, 1, 18), {
    show: { text: t },
    hint: fill(['Count up from {a} to {s}.', 'Kira dari {a} hingga {s}.', '从{a}数到{s}。'], { a: String(a), s: String(s) }),
  });
};
const count20: Make = () => ({
  k: 'count',
  q: ['How many are there? Tap each one.', 'Ada berapa? Tekan setiap satu.', '有几个？一个一个点。'],
  pic: one(['star', 'flower', 'ball', 'butterfly', 'cookie']),
  n: between(11, 16),
});

/* ---- number stories ---- */
const KIDS = ['Aisyah', 'Wei', 'Arun', 'Mei', 'Danial', 'Kavi'];
const STORY: [string, T3, 1 | -1][] = [
  [
    'ball',
    [
      '{k} has {a} balls. A friend gives {b} more. How many now?',
      '{k} ada {a} biji bola. Kawan beri {b} lagi. Sekarang ada berapa?',
      '{k}有{a}个球，朋友又给了{b}个，现在有几个？',
    ],
    1,
  ],
  [
    'cookie',
    [
      'There are {a} biscuits. {k} eats {b}. How many are left?',
      'Ada {a} keping biskut. {k} makan {b}. Tinggal berapa?',
      '有{a}块饼干，{k}吃了{b}块，还剩几块？',
    ],
    -1,
  ],
  [
    'bird',
    [
      '{a} birds sit in a tree. {b} fly away. How many are left?',
      '{a} ekor burung di atas pokok. {b} terbang pergi. Tinggal berapa?',
      '树上有{a}只鸟，飞走了{b}只，还剩几只？',
    ],
    -1,
  ],
  [
    'mango',
    [
      '{k} picks {a} mangoes, then {b} more. How many altogether?',
      '{k} petik {a} biji mangga, kemudian {b} lagi. Jumlahnya berapa?',
      '{k}摘了{a}个芒果，又摘了{b}个，一共几个？',
    ],
    1,
  ],
  [
    'bus',
    [
      '{a} children are on the bus. {b} get off. How many stay?',
      '{a} orang kanak-kanak dalam bas. {b} turun. Tinggal berapa?',
      '巴士上有{a}个小朋友，下去了{b}个，还剩几个？',
    ],
    -1,
  ],
];
const tale: Make = () => {
  const [p, q, way] = one(STORY),
    a = between(4, 9),
    b = between(1, way < 0 ? a - 1 : 5);
  return pick(fill(q, { k: one(KIDS), a: String(a), b: String(b) }), numbers(a + way * b, 0, 15), {
    show: { pic: p, n: a, out: way < 0 ? b : 0 },
    hint:
      way > 0
        ? ['“More” and “altogether” mean we add.', '“Lagi” dan “jumlah” bermaksud kita tambah.', '“又”和“一共”表示要加。']
        : ['“Left” and “away” mean we take away.', '“Tinggal” dan “pergi” bermaksud kita tolak.', '“还剩”和“走了”表示要减。'],
  });
};

/* ---- money ---- */
const rm = (sen: number): string => (sen % 100 ? (sen < 100 ? `${sen} sen` : `RM${(sen / 100).toFixed(2)}`) : `RM${sen / 100}`);
const SHOP: [string, number][] = [
  ['banana', 100],
  ['cookie', 50],
  ['pencil', 120],
  ['icecream', 250],
  ['milk', 300],
  ['bread', 350],
  ['ball', 500],
  ['book', 700],
  ['lolly', 30],
  ['orange', 150],
];
const pay: Make = () => {
  const [p, sen] = one(SHOP);
  return {
    k: 'pay',
    q: fill(['It costs {m}. Pay for it.', 'Harganya {m}. Bayar.', '价格是{m}，付钱吧。'], { m: rm(sen) }),
    show: { pic: p, text: rm(sen) },
    sen,
  };
};
const change: Make = () => {
  const have = one([500, 1000]),
    cost = between(1, have / 100 - 1) * 100;
  return pick(
    fill(
      ['You have {a}. You spend {b}. How much is left?', 'Kamu ada {a}. Kamu belanja {b}. Tinggal berapa?', '你有{a}，花了{b}，还剩多少？'],
      { a: rm(have), b: rm(cost) },
    ),
    [have - cost, have - cost + 100, Math.max(0, have - cost - 100) || have].map(x => ({ text: rm(x) })),
    { show: { money: have } },
  );
};
const enough: Make = () => {
  const s = some(SHOP, 3).sort((a, b) => a[1] - b[1]);
  return pick(
    fill(['You have {m}. What can you buy?', 'Kamu ada {m}. Apa yang boleh dibeli?', '你有{m}，可以买什么？'], { m: rm(s[0]![1]) }),
    s.map(([p, sen]) => P(p, { text: rm(sen) })),
    {
      hint: [
        'Find a price that is the same as your money, or less.',
        'Cari harga yang sama atau kurang daripada wang kamu.',
        '找一个和你的钱一样多或更少的价格。',
      ],
    },
  );
};

/* ---- time ---- */
const clockAt = (h: number, half: boolean): T3 =>
  half ? [`half past ${h}`, `pukul ${h} setengah`, `${h}点半`] : [`${h} o’clock`, `pukul ${h}`, `${h}点`];
const readClock: Make = () => {
  const h = between(1, 12),
    half = Math.random() < 0.4,
    o = some(
      [...Array(12).keys()].map(x => x + 1).filter(x => x !== h),
      2,
    );
  return pick(
    ['What time is it?', 'Pukul berapa sekarang?', '现在几点？'],
    [clockAt(h, half), clockAt(h, !half), clockAt(o[0]!, half)].map(text => ({ text })),
    {
      show: { clock: { h, half } },
      hint: [
        'The short hand shows the hour. When the long hand points down, it is half past.',
        'Jarum pendek menunjukkan jam. Jika jarum panjang ke bawah, itu setengah jam.',
        '短针指小时。长针指向下面，就是半点。',
      ],
    },
  );
};
const setClock: Make = () => {
  const h = between(1, 12),
    half = Math.random() < 0.3;
  return {
    k: 'clock',
    q: fill(['Make the clock show {t}.', 'Tetapkan jam kepada {t}.', '把时钟调到{t}。'], { t: clockAt(h, half) }),
    h,
    half,
  };
};
const WEEK: T3[] = [
  ['Monday', 'Isnin', '星期一'],
  ['Tuesday', 'Selasa', '星期二'],
  ['Wednesday', 'Rabu', '星期三'],
  ['Thursday', 'Khamis', '星期四'],
  ['Friday', 'Jumaat', '星期五'],
  ['Saturday', 'Sabtu', '星期六'],
  ['Sunday', 'Ahad', '星期日'],
];
const week: Make = () => {
  const i = between(0, 3);
  return {
    k: 'order',
    q: ['Put the days in order.', 'Susun hari mengikut urutan.', '把星期排好。'],
    items: WEEK.slice(i, i + 4).map(text => ({ text })),
  };
};
const nextDay: Make = () => {
  const i = between(0, 6);
  return pick(
    fill(['Today is {d}. What is tomorrow?', 'Hari ini {d}. Esok hari apa?', '今天是{d}，明天是星期几？'], { d: WEEK[i]! }),
    [WEEK[(i + 1) % 7]!, WEEK[(i + 6) % 7]!, WEEK[(i + 3) % 7]!].map(text => ({ text })),
  );
};

/* ---- measuring ---- */
const BIG: [string, string][] = [
  ['elephant', 'cat'],
  ['house', 'key'],
  ['whale', 'fish'],
  ['bus', 'shoe'],
  ['tree', 'flower'],
  ['bed', 'cup'],
  ['rock', 'leaf'],
  ['train', 'teddy'],
];
const heavy: Make = () => {
  const [a, b] = one(BIG),
    more = Math.random() < 0.5;
  return pick(
    more ? ['Which is heavier?', 'Yang mana lebih berat?', '哪个更重？'] : ['Which is lighter?', 'Yang mana lebih ringan?', '哪个更轻？'],
    (more ? [a, b] : [b, a]).map(x => P(x, { text: thing(x).name })),
  );
};
const sizes: Make = () => {
  const p = one(['tree', 'pencil', 'fish', 'teddy', 'flower', 'carrot']);
  return {
    k: 'order',
    q: ['Put them in order, small to big.', 'Susun daripada kecil kepada besar.', '从小到大排好。'],
    items: [0.4, 0.6, 0.8, 1].map(size => ({ pic: p, size })),
  };
};
const measureQ = quiz([
  [
    ['What do we use to see how heavy a bag of rice is?', 'Apa yang kita guna untuk tahu berat beras?', '用什么知道一袋米有多重？'],
    ['A scale', 'Penimbang', '秤'],
    ['A ruler', 'Pembaris', '尺子'],
    ['A clock', 'Jam', '时钟'],
    'rice',
  ],
  [
    ['What do we use to see how long a pencil is?', 'Apa yang kita guna untuk tahu panjang pensel?', '用什么知道铅笔有多长？'],
    ['A ruler', 'Pembaris', '尺子'],
    ['A cup', 'Cawan', '杯子'],
    ['A scale', 'Penimbang', '秤'],
    'pencil',
  ],
  [
    ['Which holds more water?', 'Yang mana boleh isi lebih banyak air?', '哪个能装更多水？'],
    ['A bucket', 'Baldi', '水桶'],
    ['A cup', 'Cawan', '杯子'],
    ['A spoon', 'Sudu', '勺子'],
    'water',
  ],
]);

/* ---- groups ---- */
const groups: Make = () => {
  const g = between(2, 4),
    n = between(2, 5),
    t: T3 = [`${g} groups of ${n}. How many?`, `${g} kumpulan ${n}. Ada berapa?`, `${g}组，每组${n}个，一共几个？`];
  return pick(t, numbers(g * n, 2, 24), {
    show: { pic: one(['ball', 'cookie', 'star', 'apple']), n: g * n, size: n },
    hint: fill(['Count by {n}: {l}.', 'Kira langkau {n}: {l}.', '{n}个{n}个地数：{l}。'], {
      n: String(n),
      l: Array.from({ length: g }, (_, i) => (i + 1) * n).join(', '),
    }),
  });
};
const skip: Make = () => {
  const by = one([2, 5, 10]),
    a = between(1, 5),
    l = [0, 1, 2].map(i => (a + i) * by);
  return pick(['What comes next?', 'Apa yang seterusnya?', '下一个是什么？'], numbers((a + 3) * by, 1, 99), {
    show: { text: `${l.join(', ')}, ?` },
    hint: fill(['Each number is {n} more.', 'Setiap nombor bertambah {n}.', '每次多{n}。'], { n: String(by) }),
  });
};
const shareOut: Make = () => {
  const g = between(2, 3),
    n = between(2, 4);
  return pick(
    [
      `Share ${g * n} biscuits between ${g} friends. How many each?`,
      `Bahagikan ${g * n} biskut kepada ${g} orang kawan. Seorang dapat berapa?`,
      `把${g * n}块饼干分给${g}个朋友，每人几块？`,
    ],
    numbers(n, 1, 8),
    { show: { pic: 'cookie', n: g * n } },
  );
};

/* ---- parts of a sentence, meanings, and yesterday (English) ---- */
const NOUN = ['cat', 'school', 'ball', 'teacher', 'mango', 'bus', 'house', 'boy'],
  VERB = ['run', 'eat', 'jump', 'sing', 'read', 'sleep', 'swim', 'draw'];
const partSort: Make = () => ({
  k: 'sort',
  q: ['Naming word or doing word?', 'Kata nama atau kata kerja?', '名词还是动词？'],
  bins: [{ text: ['Naming word', 'Kata nama', '名词'] }, { text: ['Doing word', 'Kata kerja', '动词'] }],
  items: mix([
    ...some(NOUN, 3).map(x => ({ o: { text: x, say: x }, in: 0 })),
    ...some(VERB, 3).map(x => ({ o: { text: x, say: x }, in: 1 })),
  ]),
  hint: [
    'A doing word is something you can do, like run.',
    'Kata kerja ialah sesuatu yang boleh dibuat, seperti run.',
    '动词是可以做的事，比如run。',
  ],
});
const WHOQ: [string, string, [string, string]][] = [
  ['The dog runs fast.', 'The dog', ['fast', 'runs']],
  ['My sister reads a book.', 'My sister', ['a book', 'reads']],
  ['The baby sleeps.', 'The baby', ['sleeps', 'the bed']],
  ['Two birds sing in the tree.', 'Two birds', ['sing', 'the tree']],
  ['Our teacher helps us.', 'Our teacher', ['helps', 'us']],
];
const whoIs: Make = () => {
  const [s, a, b] = one(WHOQ);
  return pick(
    ['Who is the sentence about?', 'Ayat ini tentang siapa?', '这个句子说的是谁？'],
    [a, ...b].map(x => ({ text: x, say: x })),
    { show: { text: s } },
  );
};
const SAME: [string, string][] = [
  ['big', 'large'],
  ['glad', 'happy'],
  ['fast', 'quick'],
  ['small', 'little'],
  ['shout', 'yell'],
  ['start', 'begin'],
  ['ill', 'sick'],
  ['road', 'street'],
];
const sameMatch: Make = () => ({
  k: 'match',
  q: ['Match the words that mean the same.', 'Padankan perkataan yang sama makna.', '把意思一样的词配对。'],
  pairs: some(SAME, 3).map(([a, b]) => [
    { text: a, say: a },
    { text: b, say: b },
  ]),
});
const CLUE: [string, T3, T3, T3, string?][] = [
  [
    'The puppy was exhausted after the long walk.',
    ['very tired', 'sangat letih', '非常累'],
    ['very hungry', 'sangat lapar', '非常饿'],
    ['very clean', 'sangat bersih', '非常干净'],
    'dog',
  ],
  [
    'The soup is boiling. Do not touch it.',
    ['very hot', 'sangat panas', '非常热'],
    ['very cold', 'sangat sejuk', '非常冷'],
    ['very sweet', 'sangat manis', '非常甜'],
    's:hot',
  ],
  [
    'The box is enormous. I cannot lift it.',
    ['very big', 'sangat besar', '非常大'],
    ['very small', 'sangat kecil', '非常小'],
    ['empty', 'kosong', '空的'],
    'box',
  ],
  [
    'She whispered so the baby would not wake up.',
    ['spoke very softly', 'bercakap sangat perlahan', '很小声地说'],
    ['shouted', 'menjerit', '大叫'],
    ['danced', 'menari', '跳舞'],
  ],
];
const clue: Make = () => {
  const [s, a, b, c, p] = one(CLUE),
    w = /exhausted|boiling|enormous|whispered/.exec(s)![0];
  return pick(
    [`What does “${w}” mean?`, `Apakah maksud “${w}”?`, `“${w}”是什么意思？`],
    [a, b, c].map(text => ({ text })),
    {
      show: { ...art(p), text: s },
      hint: [
        'Read the whole sentence. The other words help you.',
        'Baca seluruh ayat. Perkataan lain membantu kamu.',
        '读完整个句子，其他的词会帮你。',
      ],
    },
  );
};
const PAST: [string, string, string, string][] = [
  ['play', 'played', 'football', 'plaied'],
  ['go', 'went', 'to the park', 'goed'],
  ['eat', 'ate', 'rice', 'eated'],
  ['make', 'made', 'a card', 'maked'],
  ['see', 'saw', 'a monkey', 'seed'],
  ['jump', 'jumped', 'high', 'jumpt'],
  ['help', 'helped', 'my dad', 'helpt'],
  ['draw', 'drew', 'a cat', 'drawed'],
];
const past: Make = () => {
  const [now, then, rest, no] = one(PAST);
  return pick(
    ['It already happened. Which word fits?', 'Ini sudah berlaku. Perkataan mana sesuai?', '已经发生了，哪个词合适？'],
    [then, now, no].map(x => ({ text: x, say: x })),
    { show: { text: `Yesterday I ___ ${rest}.` }, hint: same(`Yesterday I ${then} ${rest}.`) },
  );
};
const pastMatch: Make = () => ({
  k: 'match',
  q: ['Match today and yesterday.', 'Padankan hari ini dan semalam.', '把今天和昨天配对。'],
  pairs: some(PAST, 3).map(([a, b]) => [
    { text: a, say: a },
    { text: b, say: b },
  ]),
});
const pastSort: Make = () => ({
  k: 'sort',
  q: ['Now, or already happened?', 'Sekarang, atau sudah berlaku?', '现在，还是已经发生？'],
  bins: [{ text: ['Now', 'Sekarang', '现在'] }, { text: ['Already happened', 'Sudah berlaku', '已经发生'] }],
  items: mix(
    some(PAST, 3).flatMap(([a, b]) => [
      { o: { text: a, say: a }, in: 0 },
      { o: { text: b, say: b }, in: 1 },
    ]),
  ),
});

/* ---- feelings in stories ---- */
const helpQ = quiz([
  [
    ['Mia is angry. What can she do first?', 'Mia marah. Apa yang dia boleh buat dahulu?', 'Mia很生气，她可以先做什么？'],
    ['Stop and breathe slowly', 'Berhenti dan bernafas perlahan', '停下来，慢慢呼吸'],
    ['Hit someone', 'Memukul orang', '打人'],
    ['Break a toy', 'Merosakkan mainan', '弄坏玩具'],
    'f:toy-3',
  ],
  [
    ['Zoe feels lonely. What can she say?', 'Zoe rasa sunyi. Apa yang dia boleh kata?', 'Zoe觉得孤单，她可以说什么？'],
    ['Can I play too?', 'Boleh saya main sama?', '我可以一起玩吗？'],
    ['Go away', 'Pergi dari sini', '走开'],
    ['Nothing at all', 'Tiada apa-apa', '什么都不说'],
    'f:alone-3',
  ],
  [
    ['Ben is tired of waiting. What helps?', 'Ben penat menunggu. Apa yang membantu?', 'Ben等得很烦，什么有帮助？'],
    ['Counting slowly', 'Mengira perlahan-lahan', '慢慢数数'],
    ['Pushing', 'Menolak', '推别人'],
    ['Shouting', 'Menjerit', '大叫'],
    'f:wait-3',
  ],
  [
    ['Lily is worried about tomorrow. What helps?', 'Lily risau tentang esok. Apa yang membantu?', 'Lily担心明天，什么有帮助？'],
    ['Telling a grown-up', 'Beritahu orang dewasa', '告诉大人'],
    ['Keeping it secret', 'Merahsiakannya', '当成秘密'],
    ['Not sleeping', 'Tidak tidur', '不睡觉'],
    'f:test-3',
  ],
  [
    ['Your friend is crying. What can you do?', 'Kawan kamu menangis. Apa yang kamu boleh buat?', '朋友在哭，你可以做什么？'],
    ['Ask, “Are you okay?”', 'Tanya, “Kamu okey?”', '问：“你还好吗？”'],
    ['Laugh', 'Ketawa', '笑他'],
    ['Walk away', 'Pergi dari situ', '走开'],
    'f:ice-3',
  ],
]);

const L = (show: Opt, en: string, ms: string, zh: string) => ({ show, text: [en, ms, zh] as T3 });
export const SPROUT: Unit[] = [
  {
    id: 'p-sight',
    name: ['Little words', 'Perkataan kecil', '小词语'],
    area: 'language',
    skill: 'read',
    pic: 'read',
    goal: [
      'Reads small English words such as is, my, to and in inside a sentence.',
      'Membaca perkataan Inggeris kecil seperti is, my, to dan in dalam ayat.',
      '能在句子里读出小词，如is、my、to、in。',
    ],
    look: [
      L(
        { text: 'the  is  my  to  in' },
        'These little words are in almost every sentence.',
        'Perkataan kecil ini ada dalam hampir setiap ayat.',
        '几乎每个句子里都有这些小词。',
      ),
      L(
        { pic: 'fish', text: 'The fish is in the water.' },
        'The fish is in the water.',
        'The fish is in the water.',
        'The fish is in the water.',
      ),
    ],
    play: [gap, readFind, gap],
    ask: [gap, gap, readFind, gap, gap],
    real: ['Find the word “the” on a page of a book.', 'Cari perkataan “the” pada satu muka surat buku.', '在书的一页里找出单词“the”。'],
  },
  {
    id: 'p-readpic',
    name: ['Read and find', 'Baca dan cari', '读一读，找一找'],
    area: 'language',
    skill: 'read',
    pic: 'stories',
    goal: [
      'Reads a short English sentence and shows what it means.',
      'Membaca ayat Inggeris pendek dan menunjukkan maksudnya.',
      '读懂简短的英文句子，并指出意思。',
    ],
    look: [
      L(
        { scene: 'plant', text: 'She waters the plant.' },
        'Read each word. Then make a picture in your head.',
        'Baca setiap perkataan. Kemudian bayangkan gambarnya.',
        '读每个词，然后在脑海里想出画面。',
      ),
    ],
    play: [readFind, readFind, sentence],
    ask: [readFind, readFind, gap, readFind, readFind],
    real: ['Read one short sentence to someone at home.', 'Baca satu ayat pendek kepada seseorang di rumah.', '给家里人读一个短句。'],
  },
  {
    id: 'p-order',
    name: ['Build a sentence', 'Bina ayat', '造句'],
    area: 'language',
    skill: 'read',
    pic: 'write',
    goal: [
      'Puts words in the right order to make an English sentence.',
      'Menyusun perkataan menjadi ayat Inggeris.',
      '把词语排成正确的英文句子。',
    ],
    look: [
      L(
        { pic: 'bird', text: 'The bird can sing.' },
        'First who, then what they do.',
        'Mula-mula siapa, kemudian apa yang dibuat.',
        '先说是谁，再说做什么。',
      ),
    ],
    play: [sentence, sentence, sentence],
    ask: [sentence, sentence, sentence, sentence, sentence],
    real: [
      'Say one sentence about what you ate today.',
      'Sebut satu ayat tentang apa yang kamu makan hari ini.',
      '用一句话说说你今天吃了什么。',
    ],
  },
  {
    id: 'p-capital',
    name: ['Capitals and full stops', 'Huruf besar dan noktah', '大写和句号'],
    area: 'language',
    skill: 'read',
    pic: 'write',
    goal: [
      'Starts a sentence and a name with a capital letter and ends with a full stop.',
      'Memulakan ayat dan nama dengan huruf besar dan mengakhirinya dengan noktah.',
      '句子和名字以大写开头，句子以句号结尾。',
    ],
    look: [
      L(
        { text: 'My name is Ali.' },
        'A sentence starts with a capital letter and ends with a full stop.',
        'Ayat bermula dengan huruf besar dan berakhir dengan noktah.',
        '句子以大写字母开头，以句号结尾。',
      ),
      L(
        { text: 'Malaysia  Monday  Mei' },
        'Names of people, places and days have a capital letter too.',
        'Nama orang, tempat dan hari juga ada huruf besar.',
        '人名、地名和星期也要大写。',
      ),
    ],
    play: [capital, capSort, capital],
    ask: [capital, capSort, capital, sentence, capital],
    real: ['Write your name with a capital letter.', 'Tulis nama kamu dengan huruf besar di awal.', '写你的名字，开头用大写。'],
  },
  {
    id: 'p-ask',
    name: ['Asking questions', 'Bertanya soalan', '提问'],
    area: 'social',
    skill: 'read',
    pic: 'chat',
    goal: [
      'Knows a question when reading one and picks a fitting answer.',
      'Mengenal soalan dan memilih jawapan yang sesuai.',
      '认得问句，并能选出合适的回答。',
    ],
    look: [
      L(
        { text: 'What is your name?' },
        'We ask when we want to know something. A question ends with this mark: ?',
        'Kita bertanya apabila mahu tahu sesuatu. Soalan berakhir dengan tanda ini: ?',
        '想知道一件事就提问。问句以这个符号结尾：？',
      ),
      L(
        { film: 'alone-4' },
        '“Can I play too?” is a good question.',
        '“Can I play too?” ialah soalan yang bagus.',
        '“Can I play too?”是一个很好的问题。',
      ),
    ],
    play: [question, askMatch, question],
    ask: [question, askMatch, question, question, askMatch],
    real: [
      'Ask someone, “What did you do today?” Then listen.',
      'Tanya seseorang, “Apa yang kamu buat hari ini?” Kemudian dengar.',
      '问一个人：“你今天做了什么？”然后听他说。',
    ],
  },
  {
    id: 'p-sum',
    name: ['Sums to 20', 'Kira hingga 20', '20以内的加减法'],
    area: 'think',
    skill: 'num',
    pic: 'practice',
    goal: [
      'Adds, takes away and finds a missing number up to 20.',
      'Menambah, menolak dan mencari nombor yang hilang hingga 20.',
      '20以内加减，并找出缺少的数字。',
    ],
    look: [
      L({ pic: 'star', n: 10 }, 'Here are ten stars.', 'Ini sepuluh bintang.', '这里有十颗星。'),
      L(
        { pic: 'star', n: 15 },
        'Five more make fifteen. 10 + 5 = 15.',
        'Tambah lima jadi lima belas. 10 + 5 = 15.',
        '再加五颗就是十五颗。10 + 5 = 15。',
      ),
    ],
    play: [count20, sum20, missing],
    ask: [sum20, minus20, sum20, missing, minus20],
    real: ['Count the steps up the stairs.', 'Kira anak tangga semasa naik.', '上楼梯时数一数台阶。'],
  },
  {
    id: 'p-story',
    name: ['Number stories', 'Cerita nombor', '数字故事'],
    area: 'think',
    skill: 'num',
    pic: 'stories',
    goal: [
      'Listens to a short story and knows whether to add or take away.',
      'Mendengar cerita pendek dan tahu sama ada perlu tambah atau tolak.',
      '听一个小故事，知道该加还是该减。',
    ],
    look: [
      L({ pic: 'mango', n: 5 }, 'More and altogether: we add.', 'Lagi dan jumlah: kita tambah.', '“又”和“一共”：我们加。'),
      L({ pic: 'bird', n: 5, out: 2 }, 'Left and away: we take away.', 'Tinggal dan pergi: kita tolak.', '“还剩”和“走了”：我们减。'),
    ],
    play: [tale, tale, tale],
    ask: [tale, tale, tale, tale, tale],
    real: ['Tell a number story about your food.', 'Cerita satu kisah nombor tentang makanan kamu.', '用你的食物讲一个数字故事。'],
  },
  {
    id: 'p-money',
    name: ['Money', 'Wang', '钱'],
    area: 'think',
    skill: 'num',
    pic: 'treasure',
    goal: [
      'Pays with coins and notes, and knows what can be bought.',
      'Membayar dengan syiling dan wang kertas serta tahu apa yang boleh dibeli.',
      '会用硬币和纸币付钱，知道能买什么。',
    ],
    look: [
      L(
        { money: 100 },
        'This is one ringgit. It is the same as 100 sen.',
        'Ini satu ringgit. Sama dengan 100 sen.',
        '这是一令吉，等于100仙。',
      ),
      L(
        { pic: 'banana', text: 'RM1' },
        'The price tells us how much to pay.',
        'Harga memberitahu kita berapa perlu dibayar.',
        '价格告诉我们要付多少钱。',
      ),
    ],
    play: [pay, enough, pay],
    ask: [pay, enough, change, pay, change],
    real: [
      'Pay for one thing at the shop with a grown-up. Wait for the change.',
      'Bayar satu barang di kedai bersama orang dewasa. Tunggu baki.',
      '和大人一起在商店付一样东西的钱，等找钱。',
    ],
  },
  {
    id: 'p-time',
    name: ['Telling the time', 'Membaca jam', '看时钟'],
    area: 'think',
    skill: 'num',
    pic: 'daily',
    goal: [
      'Reads and sets o’clock and half past, and knows the days of the week.',
      'Membaca dan menetapkan jam tepat dan setengah jam serta tahu nama hari.',
      '会看和调整点与半点，知道星期几。',
    ],
    look: [
      L(
        { clock: { h: 7 } },
        'The short hand points to 7. The long hand points up. It is 7 o’clock.',
        'Jarum pendek ke 7. Jarum panjang ke atas. Pukul 7.',
        '短针指着7，长针朝上，现在是7点。',
      ),
      L(
        { clock: { h: 7, half: true } },
        'The long hand points down. It is half past 7.',
        'Jarum panjang ke bawah. Pukul 7 setengah.',
        '长针朝下，现在是7点半。',
      ),
    ],
    play: [setClock, readClock, week],
    ask: [readClock, setClock, nextDay, readClock, setClock],
    real: [
      'Look at a clock when dinner starts. What time is it?',
      'Tengok jam apabila makan malam bermula. Pukul berapa?',
      '晚饭开始时看看时钟，几点了？',
    ],
  },
  {
    id: 'p-measure',
    name: ['Heavy, long and tall', 'Berat, panjang dan tinggi', '重、长和高'],
    area: 'think',
    skill: 'num',
    pic: 'games3d',
    goal: [
      'Compares size and weight, and puts things in order.',
      'Membandingkan saiz dan berat serta menyusunnya.',
      '比较大小和轻重，并排好顺序。',
    ],
    look: [
      L({ pic: 'elephant' }, 'An elephant is very heavy.', 'Gajah sangat berat.', '大象很重。'),
      L({ pic: 'leaf' }, 'A leaf is very light.', 'Daun sangat ringan.', '叶子很轻。'),
    ],
    play: [heavy, sizes, heavy],
    ask: [heavy, sizes, measureQ, heavy, measureQ],
    real: [
      'Hold a cup in one hand and a book in the other. Which is heavier?',
      'Pegang cawan di satu tangan dan buku di tangan lain. Yang mana lebih berat?',
      '一手拿杯子，一手拿书，哪个更重？',
    ],
  },
  {
    id: 'p-groups',
    name: ['Groups of', 'Kumpulan', '几个几'],
    area: 'think',
    skill: 'num',
    pic: 'num',
    goal: [
      'Counts in twos, fives and tens and shares things out fairly.',
      'Mengira langkau dua, lima dan sepuluh serta membahagi dengan adil.',
      '会两个、五个、十个地数，并平均分配。',
    ],
    look: [
      L(
        { pic: 'ball', n: 6, size: 2 },
        'Three groups of two. Two, four, six.',
        'Tiga kumpulan dua. Dua, empat, enam.',
        '三组，每组两个。二、四、六。',
      ),
    ],
    play: [groups, skip, shareOut],
    ask: [groups, skip, groups, shareOut, skip],
    real: ['Put your socks in pairs. Count them in twos.', 'Susun stokin berpasangan. Kira dua-dua.', '把袜子配成双，两只两只地数。'],
  },
  {
    id: 'p-feels',
    name: ['Feelings in stories', 'Perasaan dalam cerita', '故事里的感受'],
    area: 'social',
    skill: 'feel',
    pic: 'feelings',
    goal: [
      'Says how someone in a story feels and what could help.',
      'Menyatakan perasaan watak dalam cerita dan apa yang boleh membantu.',
      '说出故事里人物的感受，以及什么能帮忙。',
    ],
    look: [
      L({ film: 'ice-3' }, 'Look at the face and the body. Sam is sad.', 'Tengok muka dan badan. Sam sedih.', '看看脸和身体。Sam很难过。'),
      L({ film: 'ice-4' }, 'A hug helps Sam feel better.', 'Pelukan membuat Sam rasa lebih baik.', '抱一抱让Sam感觉好多了。'),
    ],
    play: [feelFilm, helpQ, feelFilm],
    ask: [feelFilm, helpQ, helpQ, feelFilm, helpQ],
    real: [
      'Tell someone how you feel right now, and why.',
      'Beritahu seseorang perasaan kamu sekarang dan sebabnya.',
      '告诉一个人你现在的感受和原因。',
    ],
  },
  {
    id: 'p-parts',
    name: ['Naming and doing words', 'Kata nama dan kata kerja', '名词和动词'],
    area: 'language',
    skill: 'read',
    pic: 'read',
    goal: [
      'Knows nouns from verbs in English and who a sentence is about.',
      'Membezakan kata nama dan kata kerja Inggeris serta tahu ayat tentang siapa.',
      '分辨英文的名词和动词，知道句子说的是谁。',
    ],
    look: [
      L(
        { pic: 'dog', text: 'dog' },
        'Dog is a naming word. It is a thing, a person or a place.',
        'Dog ialah kata nama. Ia benda, orang atau tempat.',
        'dog是名词，表示东西、人或地方。',
      ),
      L(
        { film: 'ball-5', text: 'kick' },
        'Kick is a doing word. It is something we do.',
        'Kick ialah kata kerja. Ia sesuatu yang kita buat.',
        'kick是动词，表示我们做的事。',
      ),
    ],
    play: [partSort, whoIs, partSort],
    ask: [whoIs, partSort, whoIs, partSort, whoIs],
    real: ['Do three doing words: jump, clap and sit.', 'Buat tiga kata kerja: lompat, tepuk dan duduk.', '做三个动词：跳、拍手和坐下。'],
  },
  {
    id: 'p-wordmean',
    name: ['Word meanings', 'Makna perkataan', '词语的意思'],
    area: 'language',
    skill: 'read',
    pic: 'read',
    goal: [
      'Finds words that mean the same and uses clues in a sentence.',
      'Mencari perkataan sama makna dan menggunakan petunjuk dalam ayat.',
      '找出同义词，并利用句子里的线索。',
    ],
    look: [
      L({ text: 'big = large' }, 'Some words mean the same.', 'Ada perkataan yang sama maknanya.', '有些词的意思一样。'),
      L(
        { pic: 'dog', text: 'The puppy was exhausted after the long walk.' },
        'A long walk makes you tired. So exhausted means very tired.',
        'Berjalan jauh membuat kamu letih. Jadi exhausted bermaksud sangat letih.',
        '走很远的路会累，所以exhausted是非常累的意思。',
      ),
    ],
    play: [sameMatch, clue, sameMatch],
    ask: [clue, sameMatch, clue, sameMatch, clue],
    real: [
      'Learn one new word today and use it two times.',
      'Belajar satu perkataan baharu hari ini dan guna dua kali.',
      '今天学一个新词，用两次。',
    ],
  },
  {
    id: 'p-tense',
    name: ['Yesterday words', 'Perkataan semalam', '昨天的词语'],
    area: 'language',
    skill: 'read',
    pic: 'stories',
    goal: [
      'Talks in English about things that already happened.',
      'Bercakap dalam bahasa Inggeris tentang perkara yang sudah berlaku.',
      '用英文说已经发生的事。',
    ],
    look: [
      L(
        { text: 'play → played' },
        'For yesterday, many words get -ed.',
        'Untuk semalam, banyak perkataan ditambah -ed.',
        '说昨天的事，很多词要加-ed。',
      ),
      L({ text: 'go → went' }, 'Some words change.', 'Sesetengah perkataan berubah.', '有些词会变。'),
    ],
    play: [pastMatch, past, pastSort],
    ask: [past, pastMatch, past, pastSort, past],
    real: [
      'Tell someone one thing you did yesterday.',
      'Beritahu seseorang satu perkara yang kamu buat semalam.',
      '告诉一个人你昨天做的一件事。',
    ],
  },
];
export { HUES, THINGS };
