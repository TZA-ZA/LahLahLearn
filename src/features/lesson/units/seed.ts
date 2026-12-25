/* Seed class: colours, counting, letters, first words, daily life, feelings and safety. */
import { between, fill, mix, near, numbers, one, pick, quiz, some } from '../make';
import type { Make, Opt, T3, Task, Unit } from '../types';
import { type Hue, HUES, kinds, nameOf, P, type Thing, thing, THINGS } from './words';

/* ---- colours and shapes ---- */
const hueList: Hue[] = ['red', 'yellow', 'green', 'blue', 'orange', 'pink', 'purple'];
const withHue = (h: Hue): Thing[] => THINGS.filter(x => x.hue === h);
const colour: Make = () => {
  const [h, a, b] = some(hueList, 3) as [Hue, Hue, Hue];
  return pick(
    fill(['Tap something {c}.', 'Tekan benda yang berwarna {c}.', '点一点{c}的东西。'], { c: HUES[h].name }),
    [h, a, b].map(x => P(one(withHue(x)).id)),
    {
      hint: fill(['Look for {c}, like this colour.', 'Cari {c}, seperti warna ini.', '找{c}，就像这个颜色。'], { c: HUES[h].name }),
      show: { col: HUES[h].css },
    },
  );
};
const colourSort: Make = () => {
  const [a, b] = some(['red', 'yellow', 'green', 'blue'] as Hue[], 2) as [Hue, Hue];
  const items = mix([...some(withHue(a), 3).map(x => ({ o: P(x.id), in: 0 })), ...some(withHue(b), 3).map(x => ({ o: P(x.id), in: 1 }))]);
  return {
    k: 'sort',
    q: ['Put each thing with its colour.', 'Letakkan setiap benda dengan warnanya.', '把东西放到一样颜色的篮子里。'],
    bins: [a, b].map(h => ({ col: HUES[h].css, text: HUES[h].name })),
    items,
  };
};
const SHAPES: [NonNullable<Opt['shape']>, T3, T3][] = [
  ['circle', ['circle', 'bulatan', '圆形'], ['A circle is round.', 'Bulatan itu bundar.', '圆形是圆圆的。']],
  [
    'square',
    ['square', 'segi empat sama', '正方形'],
    ['A square has four sides that are the same.', 'Segi empat sama ada empat sisi yang sama.', '正方形有四条一样长的边。'],
  ],
  ['triangle', ['triangle', 'segi tiga', '三角形'], ['A triangle has three sides.', 'Segi tiga ada tiga sisi.', '三角形有三条边。']],
  [
    'rectangle',
    ['rectangle', 'segi empat tepat', '长方形'],
    [
      'A rectangle has two long sides and two short sides.',
      'Segi empat tepat ada dua sisi panjang dan dua sisi pendek.',
      '长方形有两条长边和两条短边。',
    ],
  ],
  ['star', ['star', 'bintang', '星形'], ['A star has five points.', 'Bintang ada lima bucu.', '星形有五个尖角。']],
  [
    'heart',
    ['heart', 'hati', '心形'],
    ['A heart is round on top and has one point.', 'Hati bulat di atas dan ada satu bucu.', '心形上面圆圆的，下面有一个尖。'],
  ],
];
const shape: Make = () => {
  const s = some(SHAPES, 3);
  return pick(
    fill(['Which one is a {s}?', 'Yang mana satu {s}?', '哪一个是{s}？'], { s: s[0]![1] }),
    s.map((x, i) => ({ shape: x[0], col: ['#e8483f', '#3f86d8', '#4fae62'][i], say: x[1] })),
    { hint: s[0]![2] },
  );
};
const findShape: Make = () => {
  const [a, b, c] = some(SHAPES, 3) as [(typeof SHAPES)[0], (typeof SHAPES)[0], (typeof SHAPES)[0]];
  const cols = ['#e8483f', '#3f86d8', '#4fae62', '#ffb22e', '#8a5fd0', '#f48fb8'];
  return {
    k: 'find',
    q: fill(['Find every {s}.', 'Cari semua {s}.', '找出所有的{s}。'], { s: a[1] }),
    hint: a[2],
    items: mix([a, a, a, b, b, c]).map((x, i) => ({ o: { shape: x[0], col: cols[i], say: x[1] }, ok: x === a })),
  };
};

/* ---- counting, adding and taking away ---- */
const COUNT = ['apple', 'banana', 'orange', 'star', 'duck', 'fish', 'cookie', 'ball', 'flower', 'butterfly', 'mango', 'egg'];
export const howMany: T3 = ['How many are there? Tap each one.', 'Ada berapa? Tekan setiap satu.', '有几个？一个一个点。'];
const count =
  (lo: number, hi: number): Make =>
  () => ({ k: 'count', q: howMany, pic: one(COUNT), n: between(lo, hi) });
const give =
  (lo: number, hi: number): Make =>
  () => {
    const n = between(lo, hi),
      pic = one(COUNT);
    return {
      k: 'give',
      q: fill(['Give Pip {n}.', 'Beri Pip {n}.', '给Pip{n}个。'], { n: String(n) }),
      pic,
      n,
      of: Math.min(10, n + between(2, 3)),
    };
  };
const seeNumber: Make = () => {
  const n = between(2, 10);
  return pick(['How many can you see?', 'Berapa yang kamu nampak?', '你看到几个？'], numbers(n, 1, 10), { show: { pic: one(COUNT), n } });
};
const add =
  (max: number): Make =>
  () => {
    const s = between(3, max),
      a = between(1, s - 1);
    return {
      k: 'add',
      q: ['Put them together. How many now?', 'Gabungkan. Sekarang ada berapa?', '放在一起，现在有几个？'],
      pic: one(COUNT),
      a,
      b: s - a,
    };
  };
const take =
  (max: number): Make =>
  () => {
    const n = between(3, max),
      out = between(1, Math.min(4, n - 1));
    return {
      k: 'take',
      q: fill(['Take {n} away. How many are left?', 'Ambil {n}. Tinggal berapa?', '拿走{n}个，还剩几个？'], { n: String(out) }),
      pic: one(COUNT),
      n,
      out,
    };
  };
const sum: Make = () => {
  const s = between(3, 10),
    a = between(1, s - 1);
  return pick([`${a} + ${s - a} = ?`, `${a} + ${s - a} = ?`, `${a} + ${s - a} = ?`], numbers(s, 1, 12), {
    hint: fill(['Start at {a}. Count on {b} more.', 'Mula dari {a}. Kira {b} lagi.', '从{a}开始，再数{b}个。'], {
      a: String(a),
      b: String(s - a),
    }),
  });
};
const minus: Make = () => {
  const n = between(3, 10),
    b = between(1, n - 1);
  return pick([`${n} − ${b} = ?`, `${n} − ${b} = ?`, `${n} − ${b} = ?`], numbers(n - b, 0, 10), {
    show: { pic: one(COUNT), n, out: b },
    hint: ['Count the ones that are not crossed out.', 'Kira yang tidak dipangkah.', '数一数没有划掉的。'],
  });
};

/* ---- letters and words (English) ---- */
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const START: Record<string, string[]> = {
  A: ['apple'],
  B: ['ball', 'banana', 'bus', 'book', 'bird', 'bee', 'bed', 'bag', 'boat'],
  C: ['cat', 'car', 'cup', 'cow', 'cake', 'carrot', 'crab'],
  D: ['dog', 'duck', 'drop', 'durian'],
  E: ['egg', 'elephant'],
  F: ['fish', 'frog', 'flower'],
  H: ['hat', 'hen', 'house', 'heart'],
  K: ['key', 'kite'],
  L: ['lion', 'leaf', 'lamp', 'lolly'],
  M: ['moon', 'milk', 'monkey', 'mango'],
  O: ['orange', 'octopus'],
  P: ['pig', 'pencil'],
  R: ['rabbit', 'rocket', 'rock', 'rainbow'],
  S: ['sun', 'star', 'sock', 'soap'],
  T: ['tree', 'train', 'turtle', 'teddy'],
  U: ['umbrella'],
  W: ['whale', 'water'],
};
const SOUND: Record<string, string> = {
  A: 'a',
  B: 'buh',
  C: 'kuh',
  D: 'duh',
  E: 'eh',
  F: 'fff',
  H: 'huh',
  K: 'kuh',
  L: 'lll',
  M: 'mmm',
  O: 'o',
  P: 'puh',
  R: 'rrr',
  S: 'sss',
  T: 'tuh',
  U: 'uh',
  W: 'wuh',
};
const letter: Make = () => {
  const s = some(AZ, 3);
  return pick(
    fill(['Find the letter {l}.', 'Cari huruf {l}.', '找出字母{l}。'], { l: s[0]! }),
    s.map(x => ({ text: x, say: x })),
  );
};
const small: Make = () => {
  const s = some(
    AZ.filter(x => !'ILOQ'.includes(x)),
    3,
  );
  return {
    k: 'match',
    q: ['Match the big letter to its small letter.', 'Padankan huruf besar dengan huruf kecil.', '把大写字母和小写字母配对。'],
    pairs: s.map(x => [
      { text: x, say: x },
      { text: x.toLowerCase(), say: x },
    ]),
  };
};
const abcRow: Make = () => {
  const i = between(0, 22);
  return {
    k: 'order',
    q: ['Put the letters in order.', 'Susun huruf mengikut urutan.', '把字母按顺序排好。'],
    items: AZ.slice(i, i + 4).map(x => ({ text: x, say: x })),
    hint: ['Sing the alphabet song slowly.', 'Nyanyikan lagu abjad perlahan-lahan.', '慢慢唱字母歌。'],
  };
};
const startsWith: Make = () => {
  const ls = some(Object.keys(START), 3);
  return pick(
    fill(['Which one starts with {l}?', 'Yang mana bermula dengan {l}?', '哪一个以{l}开头？'], { l: ls[0]! }),
    ls.map(l => ({ ...P(one(START[l]!)) })).map((o, i) => ({ ...o, say: nameOf(o.pic!)[0], text: i === -1 ? '' : undefined })),
    {
      show: { text: ls[0]! + ls[0]!.toLowerCase() },
      hint: [
        `${ls[0]} says ${SOUND[ls[0]!]}. Tap a picture to hear its name.`,
        `${ls[0]} berbunyi ${SOUND[ls[0]!]}. Tekan gambar untuk dengar namanya.`,
        `${ls[0]}的发音是${SOUND[ls[0]!]}。点图片听一听名字。`,
      ],
    },
  );
};
const firstLetter: Make = () => {
  const l = one(Object.keys(START)),
    id = one(START[l]!),
    others = some(
      Object.keys(START).filter(x => x !== l && SOUND[x] !== SOUND[l]),
      2,
    );
  return pick(
    [`${nameOf(id)[0]}: which letter comes first?`, `${nameOf(id)[0]}: huruf apa yang pertama?`, `${nameOf(id)[0]}：第一个字母是什么？`],
    [l, ...others].map(x => ({ text: x, say: x })),
    { show: { pic: id } },
  );
};
const CVC = ['cat', 'dog', 'sun', 'bus', 'cup', 'hat', 'bed', 'pig', 'hen', 'egg', 'box', 'key', 'cow', 'bee', 'bag', 'car'];
const spell: Make = () => {
  const x = one(CVC);
  return {
    k: 'build',
    q: ['Build the word.', 'Bina perkataan.', '拼出单词。'],
    show: { pic: x },
    parts: x.split(''),
    extra: some(
      'abcdefghiklmnoprstu'.split('').filter(c => !x.includes(c)),
      2,
    ),
    join: '',
  };
};
const readWord: Make = () => {
  const s = some(CVC, 3);
  return pick(
    ['Read the word. Which picture is it?', 'Baca perkataan. Gambar yang mana?', '读一读单词。是哪张图？'],
    s.map(x => P(x, { say: x })),
    { show: { text: s[0]! } },
  );
};
const wordFor: Make = () => {
  const s = some(CVC, 3);
  return pick(
    ['Which word is this?', 'Perkataan yang mana?', '这是哪个单词？'],
    s.map(x => ({ text: x, say: x })),
    { show: { pic: s[0] } },
  );
};

const trace =
  (ch: string): Make =>
  () => ({ k: 'trace', q: [`Move the ball along the ${ch}.`, `Gerakkan bola mengikut huruf ${ch}.`, `沿着${ch}移动小球。`], ch });

/* ---- my day ---- */
const DAY: Record<string, T3> = {
  wake: ['Wake up', 'Bangun tidur', '起床'],
  brush: ['Brush my teeth', 'Memberus gigi', '刷牙'],
  wash: ['Wash my hands', 'Membasuh tangan', '洗手'],
  dressing: ['Get dressed', 'Memakai baju', '穿衣服'],
  eat: ['Eat', 'Makan', '吃饭'],
  pack: ['Go to school', 'Pergi ke sekolah', '去上学'],
  tidy: ['Tidy up', 'Mengemas', '收拾玩具'],
  sleep: ['Go to sleep', 'Tidur', '睡觉'],
};
const D = (id: string): Opt => ({ scene: id, text: DAY[id], say: DAY[id] });
const morning: Make = () => ({
  k: 'order',
  q: ['Put the morning in order.', 'Susun waktu pagi mengikut urutan.', '把早上的事情排好。'],
  items: ['wake', 'brush', 'eat', 'pack'].map(D),
  hint: ['What do you do first when you wake up?', 'Apa yang kamu buat dahulu selepas bangun?', '起床后先做什么？'],
});
const evening: Make = () => ({
  k: 'order',
  q: ['Put the evening in order.', 'Susun waktu malam mengikut urutan.', '把晚上的事情排好。'],
  items: ['eat', 'tidy', 'brush', 'sleep'].map(D),
  hint: ['Sleep comes last.', 'Tidur yang terakhir.', '睡觉是最后一件事。'],
});
const NEEDS: [T3, string, string[]][] = [
  [['Your hands are dirty. What do you do?', 'Tangan kamu kotor. Apa yang kamu buat?', '你的手脏了，怎么办？'], 'wash', ['sleep', 'eat']],
  [
    ['You finished playing. What do you do?', 'Kamu sudah habis bermain. Apa yang kamu buat?', '玩完玩具了，要做什么？'],
    'tidy',
    ['wake', 'eat'],
  ],
  [
    ['It is dark and you are tired. What do you do?', 'Hari sudah gelap dan kamu letih. Apa yang kamu buat?', '天黑了，你累了，要做什么？'],
    'sleep',
    ['pack', 'dressing'],
  ],
  [['You are hungry. What do you do?', 'Kamu lapar. Apa yang kamu buat?', '你肚子饿了，要做什么？'], 'eat', ['brush', 'sleep']],
  [
    [
      'You just finished eating sweets. What helps your teeth?',
      'Kamu baru makan gula-gula. Apa yang baik untuk gigi?',
      '你刚吃完糖，什么对牙齿好？',
    ],
    'brush',
    ['pack', 'tidy'],
  ],
  [
    [
      'You are still in pyjamas and school starts soon. What do you do?',
      'Kamu masih memakai baju tidur dan sekolah akan bermula. Apa yang kamu buat?',
      '你还穿着睡衣，快要上学了，要做什么？',
    ],
    'dressing',
    ['sleep', 'tidy'],
  ],
];
const need: Make = () => {
  const [q, a, b] = one(NEEDS);
  return pick(q, [a, ...b].map(D));
};
const USE: [string, string][] = [
  ['toothbrush', 'brush'],
  ['soap', 'wash'],
  ['bed', 'sleep'],
  ['rice', 'eat'],
  ['bag', 'pack'],
  ['shirt', 'dressing'],
];
const useIt: Make = () => ({
  k: 'match',
  q: ['What do we use? Match them.', 'Apa yang kita guna? Padankan.', '我们用什么？配对看看。'],
  pairs: some(USE, 3).map(([a, b]) => [P(a), D(b)]),
});

/* ---- feelings ---- */
const FEEL: Record<string, T3> = {
  happy: ['happy', 'gembira', '开心'],
  sad: ['sad', 'sedih', '难过'],
  angry: ['angry', 'marah', '生气'],
  scared: ['scared', 'takut', '害怕'],
  tired: ['tired', 'letih', '累'],
  excited: ['excited', 'teruja', '兴奋'],
};
const WHO = ['tiger', 'panda', 'deer', 'bear'];
export const face = (f: string, who = one(WHO)): Opt => ({ face: `${who}-${f}`, say: FEEL[f] });
const CLEAR: [string, string, string][] = [
  ['happy', 'sad', 'angry'],
  ['sad', 'happy', 'angry'],
  ['angry', 'happy', 'sad'],
  ['scared', 'happy', 'angry'],
  ['tired', 'excited', 'angry'],
  ['excited', 'sad', 'tired'],
];
const findFace: Make = () => {
  const s = one(CLEAR),
    who = one(WHO);
  return pick(
    fill(['Who feels {f}?', 'Siapa rasa {f}?', '谁觉得{f}？'], { f: FEEL[s[0]]! }),
    s.map(f => face(f, who)),
    { hint: ['Look at the eyes and the mouth.', 'Tengok mata dan mulut.', '看看眼睛和嘴巴。'] },
  );
};
const nameFace: Make = () => {
  const s = one(CLEAR);
  return pick(
    ['How does this face feel?', 'Apa perasaan muka ini?', '这张脸是什么感受？'],
    s.map(f => ({ text: FEEL[f] })),
    { show: face(s[0]) },
  );
};
const FILMS: [string, string, string, string, T3][] = [
  [
    'ice-2',
    'sad',
    'happy',
    'tired',
    ['The ice cream fell. How does Sam feel?', 'Aiskrim jatuh. Apa perasaan Sam?', '冰淇淋掉了，Sam有什么感受？'],
  ],
  [
    'puppy-3',
    'happy',
    'sad',
    'scared',
    ['Leo has a new puppy. How does he feel?', 'Leo ada anak anjing baharu. Apa perasaannya?', 'Leo有了一只小狗，他有什么感受？'],
  ],
  [
    'toy-3',
    'angry',
    'happy',
    'tired',
    [
      'A boy took her teddy. How does Mia feel?',
      'Seorang budak mengambil patungnya. Apa perasaan Mia?',
      '有人拿走了泰迪熊，Mia有什么感受？',
    ],
  ],
  [
    'loud-3',
    'scared',
    'happy',
    'tired',
    ['There was a loud bang. How does Ava feel?', 'Ada bunyi yang kuat. Apa perasaan Ava?', '砰的一声巨响，Ava有什么感受？'],
  ],
  [
    'party-3',
    'excited',
    'sad',
    'angry',
    ['It is a surprise party! How does Noah feel?', 'Ada majlis kejutan! Apa perasaan Noah?', '是惊喜派对！Noah有什么感受？'],
  ],
  [
    'moon-2',
    'tired',
    'angry',
    'scared',
    ['The Moon yawns. How does it feel?', 'Bulan menguap. Apa perasaannya?', '月亮打哈欠了，它有什么感受？'],
  ],
];
export const feelFilm: Make = () => {
  const [film, a, b, c, q] = one(FILMS);
  return pick(
    q,
    [a, b, c].map(f => ({ ...face(f, 'bear'), text: FEEL[f] })),
    { show: { film } },
  );
};

/* ---- staying safe ---- */
const safe = quiz([
  [
    ['You want to cross the road. What do you do?', 'Kamu mahu melintas jalan. Apa yang kamu buat?', '你要过马路，怎么做？'],
    ['Hold a grown-up’s hand and look both ways', 'Pegang tangan orang dewasa dan tengok kiri kanan', '牵着大人的手，看看两边'],
    ['Run across fast', 'Lari melintas dengan cepat', '快快跑过去'],
    ['Close my eyes', 'Pejamkan mata', '闭上眼睛'],
    's:road',
  ],
  [
    ['The pot is hot. What do you do?', 'Periuk itu panas. Apa yang kamu buat?', '锅子很烫，怎么做？'],
    ['Step back and tell a grown-up', 'Undur dan beritahu orang dewasa', '往后退，告诉大人'],
    ['Touch it', 'Sentuh periuk itu', '摸一摸'],
    ['Blow on it from close', 'Tiup dari dekat', '靠近吹一吹'],
    's:hot',
  ],
  [
    [
      'Someone you do not know says, “Come with me.” What do you do?',
      'Orang yang kamu tidak kenal berkata, “Ikut saya.” Apa yang kamu buat?',
      '不认识的人说：“跟我来。”你怎么做？',
    ],
    [
      'Say no, move away and tell a grown-up I trust',
      'Kata tidak, pergi dari situ dan beritahu orang dewasa yang dipercayai',
      '说不，走开，告诉信任的大人',
    ],
    ['Go with them', 'Ikut orang itu', '跟他走'],
    ['Keep it secret', 'Rahsiakan', '当成秘密'],
    's:no',
  ],
  [
    [
      'You cannot find Mum in the shop. What do you do?',
      'Kamu tidak nampak Ibu di kedai. Apa yang kamu buat?',
      '在商店里找不到妈妈，怎么做？',
    ],
    ['Stay there and ask a worker for help', 'Tunggu di situ dan minta tolong pekerja', '留在原地，请店员帮忙'],
    ['Walk outside', 'Keluar dari kedai', '走到外面去'],
    ['Hide', 'Bersembunyi', '躲起来'],
    's:tellhelp',
  ],
  [
    ['You are going to ride a bike. What do you wear?', 'Kamu mahu menunggang basikal. Apa yang kamu pakai?', '你要骑自行车，要戴什么？'],
    ['A helmet', 'Topi keledar', '头盔'],
    ['Slippers', 'Selipar', '拖鞋'],
    ['Nothing', 'Tiada apa-apa', '什么都不用'],
    's:bike',
  ],
  [
    ['You feel sick at school. What do you do?', 'Kamu rasa sakit di sekolah. Apa yang kamu buat?', '在学校觉得不舒服，怎么做？'],
    ['Tell the teacher', 'Beritahu cikgu', '告诉老师'],
    ['Say nothing', 'Diam sahaja', '什么都不说'],
    ['Go home alone', 'Pulang seorang diri', '自己回家'],
    's:tellhelp',
  ],
  [
    ['You find pills on the table. What do you do?', 'Kamu jumpa ubat di atas meja. Apa yang kamu buat?', '你看到桌上有药，怎么做？'],
    ['Do not touch. Tell a grown-up', 'Jangan sentuh. Beritahu orang dewasa', '不要碰，告诉大人'],
    ['Taste one', 'Rasa sebiji', '尝一颗'],
    ['Give one to a friend', 'Beri kepada kawan', '给朋友一颗'],
  ],
]);
const safeSort: Make = () => ({
  k: 'sort',
  q: ['Safe or not safe?', 'Selamat atau tidak selamat?', '安全还是不安全？'],
  bins: [
    { face: 'bear-happy', text: ['Safe', 'Selamat', '安全'] },
    { face: 'bear-worried', text: ['Not safe', 'Tidak selamat', '不安全'] },
  ],
  items: mix([
    { o: { text: ['Holding hands on the road', 'Berpegangan tangan di jalan', '在马路上牵着手'] }, in: 0 },
    { o: { text: ['Wearing a seat belt', 'Memakai tali pinggang keledar', '系上安全带'] }, in: 0 },
    { o: { text: ['Telling a grown-up I am hurt', 'Beritahu orang dewasa saya sakit', '告诉大人我受伤了'] }, in: 0 },
    { o: { text: ['Touching a hot stove', 'Menyentuh dapur panas', '摸热炉子'] }, in: 1 },
    { o: { text: ['Running on the road', 'Berlari di jalan', '在马路上跑'] }, in: 1 },
    { o: { text: ['Going with a stranger', 'Mengikut orang asing', '跟陌生人走'] }, in: 1 },
  ] as { o: Opt; in: number }[]).slice(0, 5),
});
const crossing: Make = () => ({
  k: 'order',
  q: ['How do we cross the road? Put it in order.', 'Bagaimana kita melintas jalan? Susun.', '怎样过马路？排好顺序。'],
  items: [
    ['Stop', 'Berhenti', '停'],
    ['Look both ways', 'Tengok kiri dan kanan', '看两边'],
    ['Listen', 'Dengar', '听一听'],
    ['Walk, holding hands', 'Berjalan sambil berpegangan tangan', '牵着手走过去'],
  ].map(x => ({ text: x as unknown as T3 })),
  show: { scene: 'road' },
});

/* ---- new words and meanings ---- */
const whereIs: Make = () => {
  const s = some(THINGS, 3);
  return pick(
    fill(['Where is the {x}?', 'Di mana {x}?', '{x}在哪里？'], { x: s[0]!.name }),
    s.map(x => P(x.id)),
  );
};
const whatIs: Make = () => {
  const s = some(THINGS, 3);
  return pick(
    ['What is this called?', 'Apakah nama benda ini?', '这个叫什么？'],
    s.map(x => ({ text: x.name })),
    { show: { pic: s[0]!.id } },
  );
};
const GROUPS: [T3, Thing[]][] = [
  [['Animals', 'Haiwan', '动物'], kinds('animal', 'sea')],
  [['Things to eat', 'Makanan', '吃的'], kinds('fruit', 'food', 'sweet').filter(x => x.id !== 'water')],
  [['Things to wear', 'Pakaian', '穿的'], kinds('wear')],
  [['Things that go', 'Kenderaan', '交通工具'], kinds('go')],
];
const groupSort: Make = () => {
  const [a, b] = some(GROUPS, 2) as [(typeof GROUPS)[0], (typeof GROUPS)[0]];
  return {
    k: 'sort',
    q: ['Which ones belong together?', 'Yang mana sekumpulan?', '哪些是一起的？'],
    bins: [{ text: a[0] }, { text: b[0] }],
    items: mix([...some(a[1], 3).map(x => ({ o: P(x.id), in: 0 })), ...some(b[1], 3).map(x => ({ o: P(x.id), in: 1 }))]),
  };
};
const OPP: [Opt, Opt][] = [
  [
    { pic: 'elephant', text: ['big', 'besar', '大'] },
    { pic: 'bee', text: ['small', 'kecil', '小'], size: 0.5 },
  ],
  [
    { pic: 'sun', text: ['hot', 'panas', '热'] },
    { pic: 'icecream', text: ['cold', 'sejuk', '冷'] },
  ],
  [
    { pic: 'sun', text: ['day', 'siang', '白天'] },
    { pic: 'moon', text: ['night', 'malam', '晚上'] },
  ],
  [
    { pic: 'rocket', text: ['fast', 'laju', '快'] },
    { pic: 'turtle', text: ['slow', 'perlahan', '慢'] },
  ],
  [
    { face: 'tiger-happy', text: ['happy', 'gembira', '开心'] },
    { face: 'tiger-sad', text: ['sad', 'sedih', '难过'] },
  ],
  [
    { pic: 'rock', text: ['hard', 'keras', '硬'] },
    { pic: 'teddy', text: ['soft', 'lembut', '软'] },
  ],
  [
    { pic: 'drop', text: ['wet', 'basah', '湿'] },
    { pic: 'shirt', text: ['dry', 'kering', '干'] },
  ],
];
const opposites: Make = () => ({
  k: 'match',
  q: ['Match the opposites.', 'Padankan lawannya.', '把相反的配对。'],
  pairs: some(
    OPP.filter((_, i) => i !== 1),
    3,
  ),
});
const opposite: Make = () => {
  const s = some(OPP, 3),
    [a, b] = mix([s[0]![0], s[0]![1]]) as [Opt, Opt];
  return pick(
    fill(['What is the opposite of {x}?', 'Apakah lawan bagi {x}?', '{x}的相反是什么？'], { x: a.text! }),
    [b, s[1]![0], s[2]![1]].map(o => ({ text: o.text })),
    { show: a },
  );
};
const MEAN = quiz([
  [
    ['What does “huge” mean?', 'Apakah maksud “huge”?', '“huge”是什么意思？'],
    ['very big', 'sangat besar', '非常大'],
    ['very small', 'sangat kecil', '非常小'],
    ['very cold', 'sangat sejuk', '非常冷'],
    'elephant',
  ],
  [
    ['What does “tiny” mean?', 'Apakah maksud “tiny”?', '“tiny”是什么意思？'],
    ['very small', 'sangat kecil', '非常小'],
    ['very loud', 'sangat kuat', '非常响'],
    ['very big', 'sangat besar', '非常大'],
    'bee',
  ],
  [
    ['What does “quick” mean?', 'Apakah maksud “quick”?', '“quick”是什么意思？'],
    ['fast', 'laju', '快'],
    ['slow', 'perlahan', '慢'],
    ['sleepy', 'mengantuk', '困'],
    'rocket',
  ],
  [
    ['What does “glad” mean?', 'Apakah maksud “glad”?', '“glad”是什么意思？'],
    ['happy', 'gembira', '开心'],
    ['angry', 'marah', '生气'],
    ['hungry', 'lapar', '饿'],
  ],
  [
    ['What does “tidy” mean?', 'Apakah maksud “tidy”?', '“tidy”是什么意思？'],
    ['neat, with things in their place', 'kemas, barang di tempatnya', '整齐，东西放好'],
    ['noisy', 'bising', '吵'],
    ['wet', 'basah', '湿'],
    's:tidy',
  ],
]);

export const SEED: Unit[] = [
  {
    id: 's-colshape',
    name: ['Colours and shapes', 'Warna dan bentuk', '颜色和形状'],
    area: 'think',
    skill: 'pat',
    pic: 'col',
    goal: [
      'Names seven colours and six shapes and finds them around the house.',
      'Menamakan tujuh warna dan enam bentuk serta mencarinya di rumah.',
      '能说出七种颜色和六种形状，并在家里找到它们。',
    ],
    look: [
      { show: P('apple'), text: ['This apple is red.', 'Epal ini berwarna merah.', '这个苹果是红色的。'] },
      { show: P('banana'), text: ['This banana is yellow.', 'Pisang ini berwarna kuning.', '这根香蕉是黄色的。'] },
      {
        show: { shape: 'circle', col: '#3f86d8' },
        text: ['A circle is round, like a ball.', 'Bulatan itu bundar, macam bola.', '圆形是圆圆的，像球一样。'],
      },
      {
        show: { shape: 'triangle', col: '#4fae62' },
        text: ['A triangle has three sides.', 'Segi tiga ada tiga sisi.', '三角形有三条边。'],
      },
    ],
    play: [colour, findShape, colourSort],
    ask: [colour, shape, colour, findShape, shape],
    real: ['Find three red things at home.', 'Cari tiga benda merah di rumah.', '在家里找三样红色的东西。'],
  },
  {
    id: 's-count',
    name: ['Numbers 1 to 10', 'Nombor 1 hingga 10', '数字1到10'],
    area: 'think',
    skill: 'num',
    pic: 'num',
    goal: [
      'Counts up to ten things, one by one, and gives the number that is asked for.',
      'Mengira hingga sepuluh benda satu demi satu dan memberi bilangan yang diminta.',
      '能一个一个地数到十，并给出要求的数量。',
    ],
    look: [
      { show: { pic: 'apple', n: 1 }, text: ['One apple.', 'Satu epal.', '一个苹果。'] },
      { show: { pic: 'apple', n: 2 }, text: ['Two apples. One, two.', 'Dua epal. Satu, dua.', '两个苹果。一，二。'] },
      {
        show: { pic: 'duck', n: 5 },
        text: [
          'Touch each one as you count. One, two, three, four, five.',
          'Sentuh setiap satu semasa mengira. Satu, dua, tiga, empat, lima.',
          '一边数一边碰。一、二、三、四、五。',
        ],
      },
    ],
    play: [count(2, 4), count(4, 6), give(2, 4)],
    ask: [count(3, 8), give(3, 6), seeNumber, count(6, 10), seeNumber],
    real: [
      'Count the spoons on the table at your next meal.',
      'Kira sudu di atas meja semasa makan nanti.',
      '下次吃饭时，数一数桌上的勺子。',
    ],
  },
  {
    id: 's-abc',
    name: ['The alphabet', 'Abjad', '字母表'],
    area: 'language',
    skill: 'read',
    pic: 'abc',
    goal: ['Knows the letters by name, big and small.', 'Mengenal nama huruf besar dan huruf kecil.', '认识大写和小写字母的名称。'],
    look: [
      { show: { text: 'A a' }, text: ['This is A. Big A and small a.', 'Ini A. A besar dan a kecil.', '这是A。大写A和小写a。'] },
      { show: { text: 'B b' }, text: ['This is B. Big B and small b.', 'Ini B. B besar dan b kecil.', '这是B。大写B和小写b。'] },
      {
        show: { text: 'A B C D' },
        text: [
          'Letters always come in the same order: A, B, C, D.',
          'Huruf sentiasa ikut urutan yang sama: A, B, C, D.',
          '字母的顺序总是一样的：A、B、C、D。',
        ],
      },
    ],
    play: [letter, small, abcRow],
    ask: [letter, letter, small, abcRow, letter],
    real: [
      'Find the first letter of your name on a box or a sign.',
      'Cari huruf pertama nama kamu pada kotak atau papan tanda.',
      '在盒子或招牌上找一找你名字的第一个字母。',
    ],
  },
  {
    id: 's-sounds',
    name: ['Letter sounds', 'Bunyi huruf', '字母的声音'],
    area: 'language',
    skill: 'read',
    pic: 'abc',
    goal: [
      'Hears the first sound in an English word and finds its letter.',
      'Mendengar bunyi pertama dalam perkataan Inggeris dan mencari hurufnya.',
      '听出英文单词的第一个音，并找到对应的字母。',
    ],
    look: [
      { show: P('ball'), text: ['B says buh. Buh, ball.', 'B berbunyi buh. Buh, ball.', 'B的发音是buh。buh，ball。'] },
      { show: P('sun'), text: ['S says sss. Sss, sun.', 'S berbunyi sss. Sss, sun.', 'S的发音是sss。sss，sun。'] },
      { show: P('moon'), text: ['M says mmm. Mmm, moon.', 'M berbunyi mmm. Mmm, moon.', 'M的发音是mmm。mmm，moon。'] },
    ],
    play: [startsWith, firstLetter, startsWith],
    ask: [startsWith, firstLetter, startsWith, firstLetter, startsWith],
    real: [
      'Say your name slowly. Which sound comes first?',
      'Sebut nama kamu perlahan-lahan. Bunyi apa yang pertama?',
      '慢慢说你的名字。第一个音是什么？',
    ],
  },
  {
    id: 's-write',
    name: ['Write A to E', 'Tulis A hingga E', '写A到E'],
    area: 'language',
    skill: 'read',
    pic: 'write',
    goal: [
      'Traces the letters A to E with a finger, from the right starting point.',
      'Menyurih huruf A hingga E dengan jari dari titik mula yang betul.',
      '用手指从正确的起点描写A到E。',
    ],
    look: [
      {
        show: { text: 'A B C' },
        text: ['We write letters with lines and curves.', 'Kita menulis huruf dengan garisan dan lengkung.', '我们用直线和弯线写字母。'],
      },
      {
        show: { scene: 'pack' },
        text: [
          'Writing helps us put our name on our things.',
          'Menulis membantu kita meletakkan nama pada barang kita.',
          '学会写字，就可以在自己的东西上写名字。',
        ],
      },
    ],
    play: [trace('A'), trace('B')],
    ask: [trace('C'), trace('D'), trace('E')],
    real: [
      'Write one letter in the air with a big arm.',
      'Tulis satu huruf di udara dengan lengan yang besar.',
      '用大手臂在空中写一个字母。',
    ],
  },
  {
    id: 's-words',
    name: ['First words', 'Perkataan pertama', '第一批单词'],
    area: 'language',
    skill: 'read',
    pic: 'read',
    goal: [
      'Reads and builds short English words such as cat and sun.',
      'Membaca dan membina perkataan Inggeris yang pendek seperti cat dan sun.',
      '能读和拼出简短的英文单词，如cat和sun。',
    ],
    look: [
      {
        show: P('cat', { text: 'c a t' }),
        text: [
          'Three letters make a word: c, a, t. Cat.',
          'Tiga huruf jadi satu perkataan: c, a, t. Cat.',
          '三个字母组成一个单词：c、a、t。Cat。',
        ],
      },
      {
        show: P('sun', { text: 's u n' }),
        text: [
          'Say each sound, then all together: s, u, n. Sun.',
          'Sebut setiap bunyi, kemudian semuanya: s, u, n. Sun.',
          '先读每个音，再连起来：s、u、n。Sun。',
        ],
      },
    ],
    play: [spell, readWord, spell],
    ask: [readWord, spell, wordFor, spell, readWord],
    real: ['Read one word on a packet in the kitchen.', 'Baca satu perkataan pada bungkusan di dapur.', '读一读厨房包装上的一个单词。'],
  },
  {
    id: 's-daily',
    name: ['My day', 'Hari saya', '我的一天'],
    area: 'body',
    skill: 'life',
    pic: 'daily',
    goal: [
      'Knows the steps of the morning and the evening and what each one needs.',
      'Mengetahui langkah waktu pagi dan malam serta keperluannya.',
      '知道早上和晚上的步骤，以及每一步需要什么。',
    ],
    look: [
      { show: { scene: 'wake' }, text: ['In the morning I wake up.', 'Pada waktu pagi saya bangun.', '早上我起床。'] },
      { show: { scene: 'brush' }, text: ['I brush my teeth.', 'Saya memberus gigi.', '我刷牙。'] },
      {
        show: { scene: 'wash' },
        text: ['I wash my hands with soap before I eat.', 'Saya membasuh tangan dengan sabun sebelum makan.', '吃饭前，我用肥皂洗手。'],
      },
      { show: { scene: 'sleep' }, text: ['At night I go to sleep.', 'Pada waktu malam saya tidur.', '晚上我睡觉。'] },
    ],
    play: [morning, useIt, need],
    ask: [need, useIt, evening, need, need],
    real: [
      'Do one step all by yourself today, like putting on your socks.',
      'Buat satu langkah sendiri hari ini, seperti memakai stokin.',
      '今天自己做一件事，比如穿袜子。',
    ],
  },
  {
    id: 's-feel',
    name: ['Feeling words', 'Perkataan perasaan', '感受的词语'],
    area: 'social',
    skill: 'feel',
    pic: 'feelings',
    goal: [
      'Names happy, sad, angry, scared, tired and excited from a face.',
      'Menamakan gembira, sedih, marah, takut, letih dan teruja daripada muka.',
      '看脸说出开心、难过、生气、害怕、累和兴奋。',
    ],
    look: [
      { show: { face: 'tiger-happy' }, text: ['Happy. The mouth goes up.', 'Gembira. Mulut melengkung ke atas.', '开心。嘴角往上。'] },
      {
        show: { face: 'panda-sad' },
        text: [
          'Sad. The mouth goes down and there may be tears.',
          'Sedih. Mulut melengkung ke bawah dan mungkin ada air mata.',
          '难过。嘴角往下，可能有眼泪。',
        ],
      },
      { show: { face: 'bear-angry' }, text: ['Angry. The eyebrows come together.', 'Marah. Kening berkerut.', '生气。眉毛皱在一起。'] },
    ],
    play: [findFace, feelFilm, nameFace],
    ask: [findFace, feelFilm, nameFace, feelFilm, findFace],
    real: [
      'Look in the mirror. Make a happy face, then a sad face.',
      'Tengok cermin. Buat muka gembira, kemudian muka sedih.',
      '照照镜子，做一个开心的脸，再做一个难过的脸。',
    ],
  },
  {
    id: 's-safe',
    name: ['Staying safe', 'Kekal selamat', '注意安全'],
    area: 'body',
    skill: 'life',
    pic: 's:road',
    goal: [
      'Knows what to do near roads and hot things, with strangers, and when lost.',
      'Tahu apa yang perlu dibuat di jalan, dekat benda panas, dengan orang asing dan apabila sesat.',
      '知道在马路边、热的东西旁、遇到陌生人和走丢时该怎么做。',
    ],
    look: [
      {
        show: { scene: 'road' },
        text: [
          'On the road, I hold a grown-up’s hand and look both ways.',
          'Di jalan, saya pegang tangan orang dewasa dan tengok kiri kanan.',
          '过马路时，我牵着大人的手，看看两边。',
        ],
      },
      {
        show: { scene: 'hot' },
        text: ['Hot things can burn. I step back.', 'Benda panas boleh melecur. Saya undur.', '热的东西会烫伤，我往后退。'],
      },
      {
        show: { scene: 'no' },
        text: ['I can say no in a loud voice.', 'Saya boleh kata tidak dengan suara yang kuat.', '我可以大声说不。'],
      },
      {
        show: { scene: 'tellhelp' },
        text: [
          'If I am lost, I ask a worker or an officer for help.',
          'Jika saya sesat, saya minta tolong pekerja atau pegawai.',
          '如果走丢了，我请工作人员或警官帮忙。',
        ],
      },
    ],
    play: [crossing, safe, safeSort],
    ask: [safe, safe, safeSort, safe, safe],
    real: [
      'Learn a parent’s phone number. Say it out loud once a day.',
      'Hafal nombor telefon ibu atau bapa. Sebut sekali sehari.',
      '记住爸爸或妈妈的电话号码，每天大声说一次。',
    ],
  },
  {
    id: 's-vocab',
    name: ['New words', 'Perkataan baharu', '新词语'],
    area: 'language',
    skill: 'read',
    pic: 'look',
    goal: [
      'Knows the names of many things and which ones belong together.',
      'Mengetahui nama banyak benda dan yang mana sekumpulan.',
      '知道很多东西的名称，以及哪些属于同一类。',
    ],
    look: [
      { show: P('umbrella'), text: ['An umbrella keeps us dry.', 'Payung melindungi kita daripada hujan.', '雨伞让我们不被淋湿。'] },
      { show: P('key'), text: ['A key opens a door.', 'Kunci membuka pintu.', '钥匙可以开门。'] },
      { show: P('octopus'), text: ['An octopus has eight arms.', 'Sotong kurita ada lapan lengan.', '章鱼有八只手臂。'] },
    ],
    play: [whereIs, groupSort, whatIs],
    ask: [whereIs, whatIs, groupSort, whereIs, whatIs],
    real: [
      'Point to five things in your room and say their names.',
      'Tunjuk lima benda di dalam bilik kamu dan sebut namanya.',
      '指出房间里的五样东西，说出名称。',
    ],
  },
  {
    id: 's-add',
    name: ['Adding to 10', 'Tambah hingga 10', '10以内的加法'],
    area: 'think',
    skill: 'num',
    pic: 'practice',
    goal: [
      'Puts two groups together and says how many, up to ten.',
      'Menggabungkan dua kumpulan dan menyebut jumlahnya hingga sepuluh.',
      '把两组放在一起，说出总数（10以内）。',
    ],
    look: [
      { show: { pic: 'apple', n: 2 }, text: ['Here are two apples.', 'Ini dua epal.', '这里有两个苹果。'] },
      {
        show: { pic: 'apple', n: 3 },
        text: [
          'One more comes. Now there are three. Two and one make three.',
          'Tambah satu lagi. Sekarang ada tiga. Dua tambah satu jadi tiga.',
          '再来一个，现在有三个。二加一等于三。',
        ],
      },
      { show: { text: '2 + 1 = 3' }, text: ['We write it like this.', 'Kita menulisnya begini.', '我们这样写。'] },
    ],
    play: [add(5), add(6), add(8)],
    ask: [add(8), sum, add(10), sum, sum],
    real: [
      'Put two spoons and one more spoon together. How many?',
      'Letakkan dua sudu dan satu sudu lagi. Ada berapa?',
      '两个勺子再加一个勺子，一共几个？',
    ],
  },
  {
    id: 's-take',
    name: ['Taking away', 'Tolak', '减法'],
    area: 'think',
    skill: 'num',
    pic: 'practice',
    goal: [
      'Takes some away and says how many are left, up to ten.',
      'Mengambil sebahagian dan menyebut baki hingga sepuluh.',
      '拿走一些，说出还剩几个（10以内）。',
    ],
    look: [
      { show: { pic: 'cookie', n: 5 }, text: ['Here are five biscuits.', 'Ini lima biskut.', '这里有五块饼干。'] },
      {
        show: { pic: 'cookie', n: 5, out: 2 },
        text: ['We eat two. Three are left.', 'Kita makan dua. Tinggal tiga.', '吃掉两块，还剩三块。'],
      },
      { show: { text: '5 − 2 = 3' }, text: ['We write it like this.', 'Kita menulisnya begini.', '我们这样写。'] },
    ],
    play: [take(5), take(6), take(8)],
    ask: [take(8), minus, take(10), minus, minus],
    real: [
      'Put five things on the table. Take two away. How many are left?',
      'Letakkan lima benda di atas meja. Ambil dua. Tinggal berapa?',
      '在桌上放五样东西，拿走两样，还剩几样？',
    ],
  },
  {
    id: 's-mean',
    name: ['Big and small, hot and cold', 'Besar dan kecil, panas dan sejuk', '大和小，冷和热'],
    area: 'language',
    skill: 'read',
    pic: 'read',
    goal: ['Understands opposites and simple meanings.', 'Memahami perkataan berlawanan dan makna mudah.', '理解反义词和简单的词义。'],
    look: [
      { show: P('elephant'), text: ['An elephant is big.', 'Gajah itu besar.', '大象很大。'] },
      {
        show: P('bee', { size: 0.45 }),
        text: [
          'A bee is small. Big and small are opposites.',
          'Lebah itu kecil. Besar dan kecil berlawanan.',
          '蜜蜂很小。大和小是相反的。',
        ],
      },
      { show: P('rocket'), text: ['A rocket is fast. A turtle is slow.', 'Roket laju. Penyu perlahan.', '火箭很快，海龟很慢。'] },
    ],
    play: [opposites, opposite, opposites],
    ask: [opposite, MEAN, opposites, MEAN, opposite],
    real: ['Find something big and something small.', 'Cari satu benda besar dan satu benda kecil.', '找一样大的东西和一样小的东西。'],
  },
];
export { count, near, thing, type Task };
