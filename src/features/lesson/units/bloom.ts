/* Bloom class: reading to understand, real-life choices, thinking puzzles and caring for the world. */
import { between, fill, mix, numbers, one, pick, quiz, some } from '../make';
import type { Make, Opt, T3, Unit } from '../types';
import { kinds, P, THINGS } from './words';

const L = (show: Opt, en: string, ms: string, zh: string) => ({ show, text: [en, ms, zh] as T3 });
const W = (en: string, ms: string, zh: string): Opt => ({ text: [en, ms, zh] });
const sortOf =
  (q: T3, a: Opt, b: Opt, as: Opt[], bs: Opt[], n = 3, hint?: T3): Make =>
  () => ({
    k: 'sort',
    q,
    bins: [a, b],
    items: mix([...some(as, n).map(o => ({ o, in: 0 })), ...some(bs, n).map(o => ({ o, in: 1 }))]),
    hint,
  });

/* ---- read and think ---- */
const TALES: [T3, T3, T3, T3, T3, string?][] = [
  [
    [
      'Mei brought two sandwiches. Arun forgot his lunch. Mei gave one to Arun.',
      'Mei bawa dua sandwic. Arun terlupa bekalnya. Mei beri satu kepada Arun.',
      'Mei带了两个三明治。Arun忘了带午餐。Mei给了Arun一个。',
    ],
    ['How is Mei being?', 'Bagaimana sikap Mei?', 'Mei是怎样的人？'],
    ['Kind', 'Baik hati', '善良'],
    ['Angry', 'Marah', '生气'],
    ['Sleepy', 'Mengantuk', '困'],
    'bread',
  ],
  [
    [
      'It was raining. Danial forgot his umbrella. He waited under the roof until the rain stopped.',
      'Hari hujan. Danial terlupa payung. Dia menunggu di bawah bumbung sehingga hujan berhenti.',
      '下雨了，Danial忘了带雨伞。他在屋檐下等到雨停。',
    ],
    ['Why did Danial wait?', 'Mengapa Danial menunggu?', 'Danial为什么等？'],
    ['He did not want to get wet', 'Dia tidak mahu basah', '他不想淋湿'],
    ['He was hungry', 'Dia lapar', '他饿了'],
    ['He lost his shoe', 'Kasutnya hilang', '他丢了鞋子'],
    'umbrella',
  ],
  [
    [
      'Aisyah planted a seed. Every morning she gave it water. After two weeks, a small green leaf came up.',
      'Aisyah menanam biji benih. Setiap pagi dia menyiramnya. Selepas dua minggu, sehelai daun hijau kecil tumbuh.',
      'Aisyah种了一颗种子，每天早上浇水。两个星期后，长出了一片小绿叶。',
    ],
    ['What helped the seed grow?', 'Apa yang membantu biji benih tumbuh?', '什么让种子长大？'],
    ['Water every day', 'Air setiap hari', '每天浇水'],
    ['A loud song', 'Lagu yang kuat', '响亮的歌'],
    ['A new shoe', 'Kasut baharu', '新鞋子'],
    's:plant',
  ],
  [
    [
      'Kavi heard thunder. He put on his headphones and hugged his teddy. Soon he felt better.',
      'Kavi terdengar guruh. Dia memakai fon kepala dan memeluk patung beruangnya. Tidak lama kemudian dia rasa lebih baik.',
      'Kavi听到打雷，戴上耳罩，抱着泰迪熊，不久就好多了。',
    ],
    ['How did Kavi feel first?', 'Apa perasaan Kavi mula-mula?', 'Kavi一开始有什么感受？'],
    ['Scared', 'Takut', '害怕'],
    ['Bored', 'Bosan', '无聊'],
    ['Proud', 'Bangga', '自豪'],
    'teddy',
  ],
  [
    [
      'The library is quiet. Lin found a book about whales. She read it for one hour.',
      'Perpustakaan itu senyap. Lin jumpa buku tentang ikan paus. Dia membacanya selama satu jam.',
      '图书馆很安静，Lin找到一本关于鲸鱼的书，读了一个小时。',
    ],
    ['Where was Lin?', 'Di mana Lin?', 'Lin在哪里？'],
    ['In the library', 'Di perpustakaan', '在图书馆'],
    ['At the beach', 'Di pantai', '在海边'],
    ['On a boat', 'Di atas bot', '在船上'],
    'whale',
  ],
  [
    [
      'Wei saw a bottle on the beach. He picked it up and put it in the orange bin.',
      'Wei nampak sebiji botol di pantai. Dia mengutipnya dan memasukkannya ke dalam tong oren.',
      'Wei在沙滩上看到一个瓶子，捡起来放进橙色垃圾桶。',
    ],
    ['Why is this good for turtles?', 'Mengapa ini baik untuk penyu?', '这为什么对海龟好？'],
    ['Turtles may eat plastic and get sick', 'Penyu mungkin termakan plastik dan sakit', '海龟可能会吃塑料而生病'],
    ['Turtles like bottles', 'Penyu suka botol', '海龟喜欢瓶子'],
    ['Turtles need a bin', 'Penyu perlukan tong', '海龟需要垃圾桶'],
    's:beach',
  ],
];
const read: Make = () => {
  const [s, q, a, b, c, p] = one(TALES);
  return pick(
    q,
    [a, b, c].map(text => ({ text })),
    {
      show: { ...(p?.startsWith('s:') ? { scene: p.slice(2) } : { pic: p }), text: s },
      hint: [
        'Read the story once more. Look for the answer in the words.',
        'Baca cerita sekali lagi. Cari jawapan dalam ayat.',
        '再读一遍故事，在句子里找答案。',
      ],
    },
  );
};

/* ---- real-life choices ---- */
const lifeQ = quiz([
  [
    [
      'You are thirsty after sport. What is the best drink?',
      'Kamu dahaga selepas bersukan. Minuman apa yang terbaik?',
      '运动后口渴，喝什么最好？',
    ],
    ['Water', 'Air kosong', '水'],
    ['A fizzy drink', 'Minuman bergas', '汽水'],
    ['Nothing', 'Tiada apa-apa', '什么都不喝'],
    'water',
  ],
  [
    [
      'The bus comes at 8. It is 7:55. What do you do?',
      'Bas datang pukul 8. Sekarang 7:55. Apa yang kamu buat?',
      '巴士8点到，现在7点55分，怎么做？',
    ],
    ['Wait at the stop', 'Tunggu di perhentian', '在车站等'],
    ['Start a long film', 'Mula menonton filem panjang', '开始看长电影'],
    ['Go back to bed', 'Tidur semula', '回去睡觉'],
    'bus',
  ],
  [
    [
      'You get too much change at the shop. What do you do?',
      'Kamu dapat baki lebih di kedai. Apa yang kamu buat?',
      '店员多找了钱，怎么做？',
    ],
    ['Give the extra money back', 'Pulangkan wang lebih', '把多的钱还回去'],
    ['Run away', 'Lari', '跑掉'],
    ['Hide it', 'Sembunyikan', '藏起来'],
    's:tellhelp',
  ],
  [
    [
      'It is noisy in the food court and you feel upset. What helps?',
      'Medan selera bising dan kamu rasa tidak selesa. Apa yang membantu?',
      '美食中心很吵，你不舒服，什么有帮助？',
    ],
    ['Headphones or a quieter table', 'Fon kepala atau meja yang lebih senyap', '耳罩或安静一点的桌子'],
    ['Screaming', 'Menjerit', '尖叫'],
    ['Running to the car park', 'Lari ke tempat letak kereta', '跑到停车场'],
    'f:parade-5',
  ],
  [
    ['You spilled milk on the floor. What do you do?', 'Kamu tertumpah susu di lantai. Apa yang kamu buat?', '你把牛奶洒在地上，怎么做？'],
    ['Say sorry and wipe it up', 'Minta maaf dan lap', '说对不起，擦干净'],
    ['Step in it', 'Pijak susu itu', '踩上去'],
    ['Blame my brother', 'Salahkan adik', '怪弟弟'],
    'milk',
  ],
  [
    [
      'Someone on a game asks for your address. What do you do?',
      'Seseorang dalam permainan minta alamat kamu. Apa yang kamu buat?',
      '游戏里有人问你的地址，怎么做？',
    ],
    ['Do not tell. Show a grown-up', 'Jangan beritahu. Tunjuk kepada orang dewasa', '不要说，给大人看'],
    ['Tell them', 'Beritahu mereka', '告诉他'],
    ['Send a photo of the house', 'Hantar gambar rumah', '发房子的照片'],
    'phone',
  ],
  [
    ['Your tummy hurts. What do you say?', 'Perut kamu sakit. Apa yang kamu kata?', '你肚子痛，要说什么？'],
    ['My tummy hurts, please help me', 'Perut saya sakit, tolong saya', '我肚子痛，请帮帮我'],
    ['Nothing', 'Tiada apa-apa', '什么都不说'],
    ['I am a rocket', 'Saya roket', '我是火箭'],
  ],
]);
const needWant = sortOf(
  ['Do we need it, or do we want it?', 'Kita perlu atau kita mahu?', '是需要，还是想要？'],
  W('We need it', 'Kita perlu', '需要'),
  W('We want it', 'Kita mahu', '想要'),
  ['water', 'rice', 'house', 'bed', 'shirt', 'soap'].map(x => P(x)),
  ['lolly', 'kite', 'icecream', 'ball', 'teddy', 'rocket'].map(x => P(x)),
  3,
  [
    'We need food, water, a home and clothes to be well.',
    'Kita perlu makanan, air, rumah dan pakaian untuk hidup baik.',
    '我们需要食物、水、家和衣服才能好好生活。',
  ],
);
const shopping: Make = () => ({
  k: 'order',
  q: ['How do we buy something? Put it in order.', 'Bagaimana kita membeli barang? Susun.', '怎样买东西？排好顺序。'],
  items: [
    W('Choose', 'Pilih', '选东西'),
    W('Queue', 'Beratur', '排队'),
    W('Pay', 'Bayar', '付钱'),
    W('Take the change', 'Ambil baki', '拿找的钱'),
  ],
  show: { film: 'wait-1' },
});

/* ---- thinking puzzles ---- */
const SEQ = ['apple', 'star', 'ball', 'sun', 'leaf', 'fish', 'car', 'flower', 'heart', 'drop'];
const pattern: Make = () => {
  const [a, b, c] = some(SEQ, 3) as [string, string, string];
  const [list, next] = one<[string[], string]>([
    [[a, b, a, b, a], b],
    [[a, a, b, a, a], b],
    [[a, b, c, a, b], c],
    [[a, b, b, a, b], b],
  ]);
  const rest = [a, b, c].filter(x => x !== next);
  return {
    k: 'pick',
    q: ['What comes next?', 'Apa yang seterusnya?', '下一个是什么？'],
    show: { text: list.join(' '), pic: 'row' },
    opts: [next, ...rest].map(x => P(x)),
    hint: ['Say the pattern out loud from the start.', 'Sebut corak itu dari mula.', '从头大声说出规律。'],
  };
};
const odd: Make = () => {
  const g = some([kinds('fruit'), kinds('sea'), kinds('wear'), kinds('go'), kinds('animal'), kinds('sweet')], 2) as [
    typeof THINGS,
    typeof THINGS,
  ];
  return pick(
    ['Which one does not belong?', 'Yang mana tidak sekumpulan?', '哪一个不属于这一类？'],
    [one(g[1]), ...some(g[0], 3)].map(x => P(x.id)),
    { hint: ['Three of them are the same kind.', 'Tiga daripadanya sama jenis.', '其中三个是同一类。'] },
  );
};
const steps: Make = () => {
  const by = between(2, 5),
    a = between(1, 9),
    l = [0, 1, 2, 3].map(i => a + i * by);
  return pick(['What comes next?', 'Apa yang seterusnya?', '下一个是什么？'], numbers(a + 4 * by, 1, 60), {
    show: { text: `${l.join(', ')}, ?` },
    hint: fill(['Each number is {n} more.', 'Setiap nombor bertambah {n}.', '每次多{n}。'], { n: String(by) }),
  });
};
const logicQ = quiz([
  [
    [
      'All birds have wings. A duck is a bird. Does a duck have wings?',
      'Semua burung ada sayap. Itik ialah burung. Adakah itik ada sayap?',
      '所有的鸟都有翅膀。鸭子是鸟。鸭子有翅膀吗？',
    ],
    ['Yes', 'Ya', '有'],
    ['No', 'Tidak', '没有'],
    ['Only at night', 'Hanya pada waktu malam', '只有晚上有'],
    'duck',
  ],
  [
    [
      'Mei is taller than Lin. Lin is taller than Arun. Who is the tallest?',
      'Mei lebih tinggi daripada Lin. Lin lebih tinggi daripada Arun. Siapa paling tinggi?',
      'Mei比Lin高，Lin比Arun高，谁最高？',
    ],
    ['Mei', 'Mei', 'Mei'],
    ['Lin', 'Lin', 'Lin'],
    ['Arun', 'Arun', 'Arun'],
  ],
  [
    [
      'The floor is wet and the window is open. What may have happened?',
      'Lantai basah dan tingkap terbuka. Apa yang mungkin berlaku?',
      '地板湿了，窗户开着，可能发生了什么？',
    ],
    ['Rain came in', 'Hujan masuk', '雨飘进来了'],
    ['The sun came in', 'Matahari masuk', '太阳照进来了'],
    ['A cake fell', 'Kek jatuh', '蛋糕掉了'],
    'drop',
  ],
  [
    [
      'You have a red sock and a blue sock on. Do they match?',
      'Kamu memakai stokin merah dan stokin biru. Adakah sepasang?',
      '你穿了一只红袜子和一只蓝袜子，是一双吗？',
    ],
    ['No', 'Tidak', '不是'],
    ['Yes', 'Ya', '是'],
    ['Only on Monday', 'Hanya hari Isnin', '只有星期一是'],
    'sock',
  ],
]);

/* ---- a short essay ---- */
const ESSAYS: T3[][] = [
  [
    ['On Saturday we went to the beach.', 'Pada hari Sabtu kami pergi ke pantai.', '星期六我们去了海边。'],
    ['I built a sandcastle with my sister.', 'Saya membina istana pasir bersama kakak.', '我和姐姐堆了一个沙堡。'],
    ['We went home tired and happy.', 'Kami pulang dengan letih dan gembira.', '我们又累又开心地回家了。'],
  ],
  [
    ['My cat is called Oren.', 'Kucing saya bernama Oren.', '我的猫叫Oren。'],
    ['He sleeps on my bag every day.', 'Dia tidur di atas beg saya setiap hari.', '它每天睡在我的书包上。'],
    ['I love him very much.', 'Saya sangat sayang akan dia.', '我非常爱它。'],
  ],
  [
    ['Today I cooked with my grandmother.', 'Hari ini saya memasak bersama nenek.', '今天我和奶奶一起做饭。'],
    ['We washed the rice and cut the carrots.', 'Kami membasuh beras dan memotong lobak merah.', '我们洗米，切胡萝卜。'],
    ['Everyone said it was delicious.', 'Semua orang kata ia sedap.', '大家都说很好吃。'],
  ],
];
const essayOrder: Make = () => ({
  k: 'order',
  q: ['Beginning, middle, end. Put the story in order.', 'Awal, tengah, akhir. Susun cerita.', '开头、中间、结尾，把故事排好。'],
  items: one(ESSAYS).map(text => ({ text })),
});
const essayQ = quiz([
  [
    ['Which sentence is a good beginning?', 'Ayat mana sesuai untuk permulaan?', '哪个句子适合做开头？'],
    ['My best day was my birthday.', 'Hari terbaik saya ialah hari jadi saya.', '我最开心的一天是我的生日。'],
    ['Then we ate the cake.', 'Kemudian kami makan kek.', '然后我们吃了蛋糕。'],
    ['The end.', 'Tamat.', '完。'],
    'cake',
  ],
  [
    ['Which sentence is a good ending?', 'Ayat mana sesuai untuk penutup?', '哪个句子适合做结尾？'],
    ['I hope we can go again soon.', 'Saya harap kami boleh pergi lagi.', '我希望很快能再去。'],
    ['First we packed our bags.', 'Mula-mula kami mengemas beg.', '首先我们收拾行李。'],
    ['My name is on the bag.', 'Nama saya ada pada beg.', '书包上有我的名字。'],
    'boat',
  ],
  [
    ['Which one tells us more?', 'Yang mana memberitahu kita lebih banyak?', '哪一句告诉我们更多？'],
    ['The small brown dog barked at the bus.', 'Anjing kecil berwarna coklat menyalak pada bas.', '棕色的小狗对着巴士叫。'],
    ['The dog barked.', 'Anjing menyalak.', '狗叫了。'],
    ['Dog.', 'Anjing.', '狗。'],
    'dog',
  ],
  [
    ['What goes in the middle?', 'Apa yang ada di bahagian tengah?', '中间写什么？'],
    ['What happened', 'Apa yang berlaku', '发生了什么'],
    ['Only your name', 'Nama kamu sahaja', '只有你的名字'],
    ['Nothing', 'Tiada apa-apa', '什么都不写'],
  ],
]);

/* ---- caring for the world ---- */
const cycle: Make = () => ({
  k: 'order',
  q: ['The journey of water. Put it in order.', 'Perjalanan air. Susun mengikut urutan.', '水的旅行，排好顺序。'],
  items: [
    { film: 'drop-1', text: ['River', 'Sungai', '河'] as T3 },
    { film: 'drop-2', text: ['Goes up as mist', 'Naik sebagai wap', '变成水汽上升'] as T3 },
    { film: 'drop-3', text: ['Cloud', 'Awan', '云'] as T3 },
    { film: 'drop-4', text: ['Rain', 'Hujan', '雨'] as T3 },
  ],
});
const waterSort = sortOf(
  ['Does it save water or waste water?', 'Jimat air atau bazir air?', '是节约用水，还是浪费水？'],
  W('Saves water', 'Jimat air', '节约'),
  W('Wastes water', 'Bazir air', '浪费'),
  [
    W('Turning off the tap', 'Menutup pili', '关上水龙头'),
    W('Watering plants with rainwater', 'Menyiram pokok dengan air hujan', '用雨水浇花'),
    W('Telling someone about a leak', 'Beritahu tentang paip bocor', '告诉别人漏水了'),
    W('A short shower', 'Mandi sekejap', '快快洗澡'),
  ],
  [
    W('Leaving the tap running', 'Membiarkan pili terbuka', '让水一直流'),
    W('Playing with the hose all day', 'Bermain hos sepanjang hari', '整天玩水管'),
    W('Filling the bath to the top', 'Mengisi tab mandi sampai penuh', '把浴缸装满'),
    W('Pouring clean water away', 'Membuang air bersih', '倒掉干净的水'),
  ],
);
const waterQ = quiz([
  [
    ['Why do people need clean water?', 'Mengapa kita perlu air bersih?', '人为什么需要干净的水？'],
    ['To drink and stay healthy', 'Untuk minum dan kekal sihat', '喝了才健康'],
    ['Only to wash cars', 'Hanya untuk cuci kereta', '只用来洗车'],
    ['To make it dirty', 'Untuk mengotorkannya', '把它弄脏'],
    'water',
  ],
  [
    ['Where does rain come from?', 'Dari mana datangnya hujan?', '雨从哪里来？'],
    ['From clouds', 'Dari awan', '从云里来'],
    ['From the moon', 'Dari bulan', '从月亮来'],
    ['From trees', 'Dari pokok', '从树上来'],
    'cloud',
  ],
  [
    ['What do you do while you brush your teeth?', 'Apa yang kamu buat semasa memberus gigi?', '刷牙时要怎么做？'],
    ['Turn off the tap', 'Tutup pili', '关上水龙头'],
    ['Let the water run', 'Biarkan air mengalir', '让水一直流'],
    ['Open two taps', 'Buka dua pili', '打开两个水龙头'],
    'f:drop-7',
  ],
]);
const foodSort = sortOf(
  ['Every day, or only sometimes?', 'Setiap hari atau sekali-sekala?', '每天吃，还是偶尔吃？'],
  W('Every day', 'Setiap hari', '每天'),
  W('Sometimes', 'Sekali-sekala', '偶尔'),
  ['apple', 'banana', 'carrot', 'rice', 'egg', 'water', 'orange', 'mango', 'milk'].map(x => P(x)),
  ['lolly', 'icecream', 'cake', 'cookie'].map(x => P(x)),
  3,
  [
    'Fruit, vegetables, rice, eggs and water help us grow. Sweets are for sometimes.',
    'Buah, sayur, nasi, telur dan air membantu kita membesar. Gula-gula sekali-sekala sahaja.',
    '水果、蔬菜、米饭、鸡蛋和水帮我们长大。甜食偶尔吃。',
  ],
);
const foodQ = quiz([
  [
    ['What do we do before we eat?', 'Apa yang kita buat sebelum makan?', '吃饭前要做什么？'],
    ['Wash our hands', 'Basuh tangan', '洗手'],
    ['Go to sleep', 'Tidur', '睡觉'],
    ['Put on shoes', 'Pakai kasut', '穿鞋'],
    's:wash',
  ],
  [
    ['Half your plate should be…', 'Separuh pinggan kamu patut diisi dengan…', '盘子的一半应该是……'],
    ['Fruit and vegetables', 'Buah dan sayur', '水果和蔬菜'],
    ['Sweets', 'Gula-gula', '糖果'],
    ['Salt', 'Garam', '盐'],
    'carrot',
    [
      'Malaysia’s healthy plate is quarter, quarter, half: a quarter rice, a quarter fish or egg, half fruit and vegetables.',
      'Pinggan Sihat Malaysia ialah suku suku separuh: suku nasi, suku ikan atau telur, separuh buah dan sayur.',
      '马来西亚健康餐盘是四分之一、四分之一、一半：四分之一米饭，四分之一鱼或蛋，一半蔬果。',
    ],
  ],
  [
    [
      'A new food looks strange. What can you do?',
      'Makanan baharu nampak pelik. Apa yang kamu boleh buat?',
      '新的食物看起来很奇怪，你可以怎么做？',
    ],
    ['Smell it, then try a tiny bite', 'Hidu, kemudian cuba sedikit', '闻一闻，再尝一小口'],
    ['Throw it', 'Baling', '扔掉'],
    ['Shout at it', 'Menjerit', '对它大叫'],
    'durian',
  ],
  [
    [
      'There is food you cannot finish. What is best?',
      'Ada makanan yang kamu tidak habis. Apa yang terbaik?',
      '有吃不完的食物，怎么做最好？',
    ],
    ['Keep it for later or share it', 'Simpan atau kongsi', '留着以后吃或分享'],
    ['Throw it on the floor', 'Buang ke lantai', '扔在地上'],
    ['Hide it in my bag', 'Sorok dalam beg', '藏在书包里'],
    's:share',
  ],
]);
const BINS: Opt[] = [
  { pic: 'binblue', text: ['Paper', 'Kertas', '纸'] },
  { pic: 'binorange', text: ['Plastic and cans', 'Plastik dan tin', '塑料和罐子'] },
  { pic: 'binbrown', text: ['Glass', 'Kaca', '玻璃'] },
];
const RUBBISH: [string, T3, number][] = [
  ['paper', ['paper', 'kertas', '纸'], 0],
  ['box', ['box', 'kotak', '纸箱'], 0],
  ['bottle', ['plastic bottle', 'botol plastik', '塑料瓶'], 1],
  ['can', ['drink can', 'tin minuman', '饮料罐'], 1],
  ['jar', ['glass jar', 'balang kaca', '玻璃罐'], 2],
];
const recycle: Make = () => ({
  k: 'sort',
  q: ['Which bin does it go in?', 'Masuk tong yang mana?', '应该放进哪个桶？'],
  bins: BINS,
  items: mix(RUBBISH).map(([pic, say, i]) => ({ o: { pic, say }, in: i })),
  hint: [
    'In Malaysia blue is for paper, orange for plastic and cans, brown for glass.',
    'Di Malaysia, biru untuk kertas, oren untuk plastik dan tin, coklat untuk kaca.',
    '在马来西亚，蓝色放纸，橙色放塑料和罐子，棕色放玻璃。',
  ],
});
const planetQ = quiz([
  [
    ['Why do we plant trees?', 'Mengapa kita menanam pokok?', '我们为什么种树？'],
    ['They clean the air and give shade', 'Pokok membersihkan udara dan memberi teduhan', '树让空气干净，还能遮阴'],
    ['They make noise', 'Pokok membuat bising', '树会发出噪音'],
    ['They make rubbish', 'Pokok membuat sampah', '树会产生垃圾'],
    's:plant',
  ],
  [
    ['You leave a room. What do you do?', 'Kamu keluar dari bilik. Apa yang kamu buat?', '你离开房间，要做什么？'],
    ['Turn off the light and fan', 'Tutup lampu dan kipas', '关灯和风扇'],
    ['Turn on the television', 'Buka televisyen', '打开电视'],
    ['Open the fridge', 'Buka peti sejuk', '打开冰箱'],
    'lamp',
  ],
  [
    ['What can you bring to the shop?', 'Apa yang boleh dibawa ke kedai?', '去商店可以带什么？'],
    ['A bag I can use again', 'Beg yang boleh diguna semula', '可以再用的袋子'],
    ['A new plastic bag each time', 'Beg plastik baharu setiap kali', '每次用新塑料袋'],
    ['A pillow', 'Bantal', '枕头'],
    'bag',
  ],
]);
const seaSort = sortOf(
  ['Sea or land?', 'Laut atau darat?', '住在海里还是陆地上？'],
  W('Sea', 'Laut', '海里'),
  W('Land', 'Darat', '陆地'),
  kinds('sea').map(x => P(x.id)),
  ['cow', 'lion', 'monkey', 'elephant', 'cat', 'hen'].map(x => P(x)),
);
const oceanQ = quiz([
  [
    ['What hurts sea animals?', 'Apa yang membahayakan haiwan laut?', '什么会伤害海里的动物？'],
    ['Plastic in the sea', 'Plastik di laut', '海里的塑料'],
    ['Clean water', 'Air bersih', '干净的水'],
    ['Sand', 'Pasir', '沙子'],
    's:beach',
  ],
  [
    ['You find rubbish on the beach. What do you do?', 'Kamu jumpa sampah di pantai. Apa yang kamu buat?', '在沙滩上看到垃圾，怎么做？'],
    ['Pick it up with a glove and bin it', 'Kutip dengan sarung tangan dan buang ke tong', '戴手套捡起来丢进垃圾桶'],
    ['Throw it in the sea', 'Buang ke laut', '扔进海里'],
    ['Bury it', 'Tanam dalam pasir', '埋起来'],
    'bottle',
  ],
  [
    [
      'A turtle comes to the beach to lay eggs. What do we do?',
      'Penyu naik ke pantai untuk bertelur. Apa yang kita buat?',
      '海龟上岸产卵，我们怎么做？',
    ],
    ['Stay back and be quiet', 'Berdiri jauh dan senyap', '离远一点，保持安静'],
    ['Ride on it', 'Naik di atasnya', '骑上去'],
    ['Take the eggs', 'Ambil telurnya', '拿走蛋'],
    'turtle',
  ],
]);
const HOMES: [string, T3][] = [
  ['bird', ['nest', 'sarang', '鸟巢']],
  ['bee', ['hive', 'sarang lebah', '蜂巢']],
  ['fish', ['sea', 'laut', '大海']],
  ['frog', ['pond', 'kolam', '池塘']],
  ['monkey', ['rainforest', 'hutan hujan', '雨林']],
];
const homes: Make = () => ({
  k: 'match',
  q: ['Match each animal to its home.', 'Padankan haiwan dengan rumahnya.', '把动物和它的家配对。'],
  pairs: some(HOMES, 3).map(([a, text]) => [P(a), { text }]),
});
const alive = sortOf(
  ['Is it alive?', 'Adakah ia hidup?', '它是有生命的吗？'],
  W('Alive', 'Hidup', '有生命'),
  W('Not alive', 'Tidak hidup', '没有生命'),
  ['tree', 'flower', 'dog', 'butterfly', 'hen', 'fish'].map(x => P(x)),
  ['rock', 'car', 'chair', 'ball', 'cup', 'key'].map(x => P(x)),
  3,
  ['Living things grow and need food or water.', 'Benda hidup membesar dan perlu makanan atau air.', '有生命的东西会长大，需要食物或水。'],
);
const landQ = quiz([
  [
    ['What happens when a forest is cut down?', 'Apa yang berlaku apabila hutan ditebang?', '森林被砍掉会怎样？'],
    ['Animals lose their homes', 'Haiwan hilang rumah', '动物失去家园'],
    ['Nothing', 'Tiada apa-apa', '什么都不会发生'],
    ['Animals get new houses', 'Haiwan dapat rumah baharu', '动物得到新房子'],
    'monkey',
  ],
  [
    ['What does a plant need?', 'Apa yang pokok perlukan?', '植物需要什么？'],
    ['Water, light and air', 'Air, cahaya dan udara', '水、阳光和空气'],
    ['Milk and cake', 'Susu dan kek', '牛奶和蛋糕'],
    ['Shoes', 'Kasut', '鞋子'],
    's:plant',
  ],
  [
    ['You see a monkey at the park. What do you do?', 'Kamu nampak monyet di taman. Apa yang kamu buat?', '在公园看到猴子，怎么做？'],
    ['Look from far away and do not feed it', 'Tengok dari jauh dan jangan beri makan', '远远地看，不要喂'],
    ['Pull its tail', 'Tarik ekornya', '拉它的尾巴'],
    ['Give it sweets', 'Beri gula-gula', '给它糖'],
    'monkey',
  ],
]);
const kindSort = sortOf(
  ['Kind or not kind?', 'Baik atau tidak baik?', '友善还是不友善？'],
  { face: 'panda-happy', text: ['Kind', 'Baik', '友善'] },
  { face: 'panda-sad', text: ['Not kind', 'Tidak baik', '不友善'] },
  [
    W('Sharing a snack', 'Berkongsi makanan', '分享零食'),
    W('Saying sorry', 'Meminta maaf', '说对不起'),
    W('Helping someone who fell', 'Membantu orang yang jatuh', '帮助摔倒的人'),
    W('Waiting for a turn', 'Menunggu giliran', '等着轮到自己'),
  ],
  [
    W('Laughing at someone', 'Mentertawakan orang', '嘲笑别人'),
    W('Taking a toy', 'Merampas mainan', '抢玩具'),
    W('Pushing in', 'Memotong barisan', '插队'),
    W('Calling names', 'Memanggil nama buruk', '骂人'),
  ],
);
const kindQ = quiz([
  [
    [
      'A new child is alone at play time. What can you do?',
      'Seorang murid baharu bersendirian waktu rehat. Apa yang kamu boleh buat?',
      '新来的小朋友课间一个人，你可以做什么？',
    ],
    ['Ask them to play', 'Ajak dia bermain', '请他一起玩'],
    ['Laugh', 'Ketawa', '笑他'],
    ['Look away', 'Pandang ke lain', '看别的地方'],
    'f:alone-2',
  ],
  [
    [
      'Your friend uses pictures to talk. What do you do?',
      'Kawan kamu bercakap menggunakan gambar. Apa yang kamu buat?',
      '你的朋友用图片说话，你怎么做？',
    ],
    ['Look at the pictures and wait', 'Tengok gambar dan tunggu', '看图片，耐心等'],
    ['Take the pictures away', 'Ambil gambar itu', '拿走图片'],
    ['Speak for them', 'Bercakap bagi pihaknya', '替他说'],
    's:share',
  ],
  [
    [
      'Two children want the same swing. What is fair?',
      'Dua orang kanak-kanak mahu buaian yang sama. Apa yang adil?',
      '两个小朋友想玩同一个秋千，怎样才公平？',
    ],
    ['Take turns', 'Bergilir-gilir', '轮流玩'],
    ['The bigger one goes', 'Yang besar dahulu', '大的先玩'],
    ['Nobody plays', 'Tiada siapa bermain', '谁都不玩'],
    'f:friend-5',
  ],
  [
    [
      'Your friend covers his ears. What may help?',
      'Kawan kamu menutup telinga. Apa yang mungkin membantu?',
      '朋友捂住耳朵，什么可能有帮助？',
    ],
    ['A quieter place', 'Tempat yang lebih senyap', '安静一点的地方'],
    ['Louder music', 'Muzik lebih kuat', '更大声的音乐'],
    ['Pulling his hands', 'Menarik tangannya', '拉开他的手'],
    'f:parade-2',
  ],
]);

export const BLOOM: Unit[] = [
  {
    id: 'b-readw',
    name: ['Read and think', 'Baca dan fikir', '边读边想'],
    area: 'language',
    skill: 'know',
    pic: 'stories',
    goal: [
      'Reads or listens to three sentences and answers why, where and how.',
      'Membaca atau mendengar tiga ayat dan menjawab mengapa, di mana dan bagaimana.',
      '读或听三句话，回答为什么、在哪里和怎么样。',
    ],
    look: [
      L(
        { scene: 'plant' },
        'When you read, ask: who, where and why?',
        'Semasa membaca, tanya: siapa, di mana dan mengapa?',
        '读的时候问一问：谁、在哪里、为什么？',
      ),
    ],
    play: [read, read, read],
    ask: [read, read, read, read, read],
    real: [
      'After a story, tell someone what happened in one sentence.',
      'Selepas cerita, beritahu seseorang apa yang berlaku dalam satu ayat.',
      '听完故事，用一句话告诉别人发生了什么。',
    ],
  },
  {
    id: 'b-life',
    name: ['Real-life choices', 'Pilihan harian', '生活中的选择'],
    area: 'body',
    skill: 'life',
    pic: 's:tellhelp',
    goal: [
      'Chooses what to do in a shop, on the way, online and when something goes wrong.',
      'Memilih apa yang perlu dibuat di kedai, dalam perjalanan, dalam talian dan apabila ada masalah.',
      '在商店、路上、网上和出问题时，知道怎么做。',
    ],
    look: [
      L(
        { pic: 'water' },
        'Some things we need, like water and food.',
        'Ada benda yang kita perlu, seperti air dan makanan.',
        '有些东西是我们需要的，比如水和食物。',
      ),
      L(
        { pic: 'lolly' },
        'Some things we want, like sweets and toys.',
        'Ada benda yang kita mahu, seperti gula-gula dan mainan.',
        '有些东西是我们想要的，比如糖果和玩具。',
      ),
    ],
    play: [needWant, lifeQ, shopping],
    ask: [lifeQ, lifeQ, needWant, lifeQ, lifeQ],
    real: [
      'Make a shopping list with one thing you need and one thing you want.',
      'Buat senarai belanja dengan satu benda yang perlu dan satu yang mahu.',
      '写一张购物单：一样需要的，一样想要的。',
    ],
  },
  {
    id: 'b-logic',
    name: ['Think it through', 'Fikir betul-betul', '动脑筋'],
    area: 'think',
    skill: 'pat',
    pic: 'pat',
    goal: [
      'Continues patterns, finds the odd one out and explains why.',
      'Menyambung corak, mencari yang berbeza dan memberi sebab.',
      '接着规律往下排，找出不一样的，并说出原因。',
    ],
    look: [
      L(
        { pic: 'row', text: 'apple star apple star' },
        'Apple, star, apple, star. The same two come again and again.',
        'Epal, bintang, epal, bintang. Dua benda yang sama berulang.',
        '苹果、星星、苹果、星星，两样东西一直重复。',
      ),
    ],
    play: [pattern, odd, pattern],
    ask: [pattern, odd, steps, logicQ, odd],
    real: ['Make a pattern with spoons and forks.', 'Buat corak dengan sudu dan garpu.', '用勺子和叉子排一个规律。'],
  },
  {
    id: 'b-essay',
    name: ['Write a short essay', 'Tulis karangan pendek', '写短文'],
    area: 'language',
    skill: 'read',
    pic: 'write',
    goal: [
      'Puts a beginning, a middle and an end in order and tells a short story.',
      'Menyusun permulaan, isi dan penutup serta menceritakan kisah pendek.',
      '把开头、中间和结尾排好，讲一个小故事。',
    ],
    look: [
      L({ film: 'kite-1' }, 'Beginning: who and where.', 'Permulaan: siapa dan di mana.', '开头：谁，在哪里。'),
      L({ film: 'kite-3' }, 'Middle: what happened.', 'Isi: apa yang berlaku.', '中间：发生了什么。'),
      L({ film: 'kite-7' }, 'End: how it finished.', 'Penutup: bagaimana ia berakhir.', '结尾：最后怎么样。'),
    ],
    play: [essayOrder, essayQ, essayOrder],
    ask: [essayQ, essayOrder, essayQ, essayQ, essayOrder],
    real: [
      'Tell someone about your day: first, then, at the end.',
      'Ceritakan hari kamu: mula-mula, kemudian, akhirnya.',
      '说说你的一天：首先、然后、最后。',
    ],
  },
  {
    id: 'b-water',
    name: ['Clean water', 'Air bersih', '干净的水'],
    area: 'think',
    skill: 'know',
    pic: 'f:drop-1',
    goal: [
      'Explains where rain comes from and how to save water.',
      'Menerangkan dari mana datangnya hujan dan cara menjimatkan air.',
      '说出雨从哪里来，以及怎样节约用水。',
    ],
    look: [
      L(
        { film: 'drop-2' },
        'The sun warms the river. Water goes up as mist.',
        'Matahari memanaskan sungai. Air naik sebagai wap.',
        '太阳把河水晒暖，水变成水汽升上去。',
      ),
      L({ film: 'drop-3' }, 'The mist makes a cloud.', 'Wap menjadi awan.', '水汽变成云。'),
      L({ film: 'drop-4' }, 'The cloud gets heavy and it rains.', 'Awan menjadi berat dan hujan turun.', '云变重了，就下雨。'),
    ],
    play: [cycle, waterSort, waterQ],
    ask: [waterQ, waterSort, waterQ, cycle, waterQ],
    real: ['Turn off the tap while you brush your teeth tonight.', 'Tutup pili semasa memberus gigi malam ini.', '今晚刷牙时关上水龙头。'],
  },
  {
    id: 'b-food',
    name: ['Healthy food', 'Makanan sihat', '健康的食物'],
    area: 'body',
    skill: 'know',
    pic: 's:eat',
    goal: [
      'Knows everyday food from sometimes food and the quarter, quarter, half plate.',
      'Membezakan makanan harian dan sekali-sekala serta tahu pinggan suku suku separuh.',
      '分辨每天吃和偶尔吃的食物，知道“四分之一、四分之一、一半”的餐盘。',
    ],
    look: [
      L(
        { scene: 'eat' },
        'Food gives us energy to play and think.',
        'Makanan memberi tenaga untuk bermain dan berfikir.',
        '食物给我们力气玩耍和思考。',
      ),
      L({ pic: 'carrot' }, 'Half the plate is fruit and vegetables.', 'Separuh pinggan ialah buah dan sayur.', '盘子的一半是水果和蔬菜。'),
    ],
    play: [foodSort, foodQ, foodSort],
    ask: [foodQ, foodSort, foodQ, foodQ, foodSort],
    real: [
      'Help put one vegetable or fruit on your plate today.',
      'Bantu letakkan satu sayur atau buah di pinggan kamu hari ini.',
      '今天帮忙在盘子里放一样蔬菜或水果。',
    ],
  },
  {
    id: 'b-planet',
    name: ['Caring for our planet', 'Menjaga planet kita', '爱护地球'],
    area: 'values',
    skill: 'know',
    pic: 's:recycle',
    goal: [
      'Sorts rubbish into Malaysia’s blue, orange and brown bins and saves energy.',
      'Mengasingkan sampah ke tong biru, oren dan coklat serta menjimatkan tenaga.',
      '把垃圾分到马来西亚的蓝、橙、棕色桶，并节约能源。',
    ],
    look: [
      L({ pic: 'binblue' }, 'Blue is for paper.', 'Biru untuk kertas.', '蓝色放纸。'),
      L({ pic: 'binorange' }, 'Orange is for plastic and cans.', 'Oren untuk plastik dan tin.', '橙色放塑料和罐子。'),
      L({ pic: 'binbrown' }, 'Brown is for glass.', 'Coklat untuk kaca.', '棕色放玻璃。'),
    ],
    play: [recycle, planetQ, recycle],
    ask: [recycle, planetQ, recycle, planetQ, planetQ],
    real: [
      'Put one thing in the right recycling bin with a grown-up.',
      'Masukkan satu benda ke tong kitar semula yang betul bersama orang dewasa.',
      '和大人一起把一样东西放进正确的回收桶。',
    ],
  },
  {
    id: 'b-ocean',
    name: ['Life below water', 'Hidupan laut', '海里的生命'],
    area: 'values',
    skill: 'know',
    pic: 's:beach',
    goal: [
      'Names sea animals and says how to keep a beach clean.',
      'Menamakan haiwan laut dan cara menjaga pantai.',
      '说出海里的动物，以及怎样保持沙滩干净。',
    ],
    look: [
      L(
        { pic: 'whale' },
        'A whale is the biggest animal in the sea.',
        'Ikan paus ialah haiwan terbesar di laut.',
        '鲸鱼是海里最大的动物。',
      ),
      L(
        { pic: 'turtle' },
        'Turtles come to Malaysian beaches to lay their eggs.',
        'Penyu naik ke pantai Malaysia untuk bertelur.',
        '海龟会到马来西亚的沙滩产卵。',
      ),
    ],
    play: [seaSort, oceanQ, seaSort],
    ask: [oceanQ, seaSort, oceanQ, oceanQ, seaSort],
    real: [
      'Pick up one piece of rubbish outside with a grown-up. Wash your hands after.',
      'Kutip satu sampah di luar bersama orang dewasa. Basuh tangan selepas itu.',
      '和大人一起在外面捡一件垃圾，然后洗手。',
    ],
  },
  {
    id: 'b-land',
    name: ['Life on land', 'Hidupan darat', '陆地上的生命'],
    area: 'values',
    skill: 'know',
    pic: 's:plant',
    goal: [
      'Knows what living things need and where animals live.',
      'Mengetahui keperluan benda hidup dan tempat tinggal haiwan.',
      '知道生物需要什么，以及动物住在哪里。',
    ],
    look: [
      L(
        { pic: 'tree' },
        'A tree is alive. It grows and drinks water.',
        'Pokok itu hidup. Ia membesar dan minum air.',
        '树是有生命的，它会长大，会喝水。',
      ),
      L({ pic: 'rock' }, 'A rock is not alive.', 'Batu tidak hidup.', '石头没有生命。'),
    ],
    play: [alive, homes, landQ],
    ask: [landQ, alive, homes, landQ, alive],
    real: ['Water a plant, or look at one closely.', 'Siram satu pokok, atau tengok dengan teliti.', '给一棵植物浇水，或仔细看看它。'],
  },
  {
    id: 'b-together',
    name: ['Kind and fair for all', 'Baik dan adil untuk semua', '友善和公平'],
    area: 'social',
    skill: 'know',
    pic: 's:share',
    goal: [
      'Includes others, takes turns and says sorry.',
      'Mengajak orang lain, bergilir-gilir dan meminta maaf.',
      '邀请别人、轮流、说对不起。',
    ],
    look: [
      L({ film: 'ball-4' }, 'Sharing makes a game more fun.', 'Berkongsi menjadikan permainan lebih seronok.', '分享让游戏更好玩。'),
      L(
        { film: 'alone-4' },
        'Everyone can join in, in their own way.',
        'Semua orang boleh menyertai dengan cara sendiri.',
        '每个人都可以用自己的方式参加。',
      ),
    ],
    play: [kindSort, kindQ, kindSort],
    ask: [kindQ, kindQ, kindSort, kindQ, kindSort],
    real: ['Do one kind thing today without being asked.', 'Buat satu perkara baik hari ini tanpa disuruh.', '今天主动做一件友善的事。'],
  },
];
/** pattern puzzles from easy to harder, for the practice room */
export const PUZZLES: Make[][] = [[pattern], [pattern, odd], [odd, steps, logicQ]];
