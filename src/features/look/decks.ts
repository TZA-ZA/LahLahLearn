/* Look and learn: letters, numbers, colours, shapes, animals and feelings. One picture, one name, one sentence.
   Texts are [English, Bahasa Melayu, Chinese]. */
import { numberWord } from '../lesson/numbers';
import type { T3 } from '../lesson/types';
import { nameOf } from '../lesson/units/words';

export interface Card {
  id: string;
  /** shown large */
  name: T3;
  line: T3;
  /** what is read out loud, when it is not the name and the line */
  say?: T3;
  /** "things/…", "faces/…" or an emoji with a picture; one for each language when they differ */
  pic?: string | T3;
  /** a drawn shape */
  svg?: string;
  colour?: string;
  /** examples of a colour: picture and name */
  ex?: [string, T3][];
  /** things to count */
  count?: [n: number, pic: string];
  /** the hand sign */
  sign?: string;
}
export type DeckId = 'abc' | 'num' | 'col' | 'shp' | 'ani' | 'fee';
export interface Deck {
  name: T3;
  /** the practice that goes with it */
  go: string;
  cards: Card[];
}

type Word = readonly [word: string, pic: string];
/** letter: English word, its Chinese meaning, and a Malay word with the same first letter */
const ABC: [string, Word, string, Word][] = [
  ['A', ['apple', 'things/apple'], '苹果', ['ayam', 'things/hen']],
  ['B', ['ball', 'things/ball'], '球', ['bola', 'things/ball']],
  ['C', ['cat', 'things/cat'], '猫', ['cawan', 'things/cup']],
  ['D', ['dog', 'things/dog'], '狗', ['durian', 'things/durian']],
  ['E', ['elephant', 'things/elephant'], '大象', ['epal', 'things/apple']],
  ['F', ['fish', 'things/fish'], '鱼', ['flamingo', '🦩']],
  ['G', ['gift', 'things/gift'], '礼物', ['gajah', 'things/elephant']],
  ['H', ['house', 'things/house'], '房子', ['hati', 'things/heart']],
  ['I', ['ice cream', 'things/icecream'], '冰淇淋', ['ikan', 'things/fish']],
  ['J', ['jar', 'things/jar'], '罐子', ['jam', 'things/clock']],
  ['K', ['kite', 'things/kite'], '风筝', ['kucing', 'things/cat']],
  ['L', ['lion', 'things/lion'], '狮子', ['lembu', 'things/cow']],
  ['M', ['moon', 'things/moon'], '月亮', ['mangga', 'things/mango']],
  ['N', ['nest', '🪺'], '鸟窝', ['nasi', 'things/rice']],
  ['O', ['orange', 'things/orange'], '橙子', ['oren', 'things/orange']],
  ['P', ['pencil', 'things/pencil'], '铅笔', ['pisang', 'things/banana']],
  ['Q', ['queen', '👑'], '女王', ['queen', '👑']],
  ['R', ['rainbow', 'things/rainbow'], '彩虹', ['rumah', 'things/house']],
  ['S', ['sun', 'things/sun'], '太阳', ['singa', 'things/lion']],
  ['T', ['tree', 'things/tree'], '树', ['telur', 'things/egg']],
  ['U', ['umbrella', 'things/umbrella'], '雨伞', ['ular', '🐍']],
  ['V', ['van', '🚐'], '面包车', ['van', '🚐']],
  ['W', ['whale', 'things/whale'], '鲸鱼', ['wau', 'things/kite']],
  ['X', ['box', 'things/box'], '箱子', ['x-ray', '🩻']],
  ['Y', ['yo-yo', '🪀'], '悠悠球', ['yo-yo', '🪀']],
  ['Z', ['zebra', '🦓'], '斑马', ['zebra', '🦓']],
];
const abc: Card[] = ABC.map(([L, [en, pic], zh, [ms, msPic]]) => {
  const end = L === 'X',
    small = L.toLowerCase();
  return {
    id: L,
    name: [L + small, L + small, L + small],
    line: [
      end ? 'X is at the end of box.' : `${L} is for ${en}.`,
      `${L} untuk ${ms}.`,
      end ? `box 的最后一个字母是 X。box 是${zh}。` : `${L} 是 ${en} 的第一个字母。${en} 是${zh}。`,
    ],
    say: [end ? 'X. Box.' : `${L} for ${en}.`, `${L}. ${ms}.`, `${L}. ${zh}`],
    pic: pic === msPic ? pic : [pic, msPic, pic],
    sign: 'L-' + small,
  };
});

const THINGS = ['apple', 'star', 'fish', 'flower', 'cookie', 'duck', 'ball', 'butterfly', 'car', 'egg'];
const num: Card[] = Array.from({ length: 20 }, (_, i) => {
  const n = i + 1,
    s = String(n);
  return {
    id: s,
    name: [s, s, s],
    line: [numberWord(n)[0], numberWord(n)[1], numberWord(n)[2]],
    say: numberWord(n),
    count: [n, THINGS[i % THINGS.length]!],
  };
});

const things = (...ids: string[]): [string, T3][] => ids.map(id => ['things/' + id, nameOf(id)]);
const colour = (id: string, name: T3, css: string, ex: [string, T3][]): Card => ({
  id,
  name,
  line: [
    `Can you find something ${name[0].toLowerCase()} near you?`,
    `Boleh kamu cari benda ${name[1].toLowerCase()} berdekatan?`,
    `你能在身边找到${name[2]}的东西吗？`,
  ],
  colour: css,
  ex,
});
const col: Card[] = [
  colour('red', ['Red', 'Merah', '红色'], '#e8483f', things('apple', 'car', 'crab', 'heart')),
  colour('blue', ['Blue', 'Biru', '蓝色'], '#3f86d8', things('whale', 'bird', 'book', 'sock')),
  colour('yellow', ['Yellow', 'Kuning', '黄色'], '#ffcf3f', things('banana', 'sun', 'duck', 'bus')),
  colour('green', ['Green', 'Hijau', '绿色'], '#4fae62', things('frog', 'tree', 'leaf', 'turtle')),
  colour('orange', ['Orange', 'Oren', '橙色'], '#f0872b', things('orange', 'carrot', 'fish', 'butterfly')),
  colour('purple', ['Purple', 'Ungu', '紫色'], '#8a5fd0', things('umbrella', 'octopus', 'gift', 'note')),
  colour('pink', ['Pink', 'Merah jambu', '粉红色'], '#f48fb8', things('flower', 'lolly', 'bag', 'soap')),
  colour('brown', ['Brown', 'Coklat', '棕色'], '#8a5a3a', things('teddy', 'monkey', 'box', 'cookie')),
  colour('black', ['Black', 'Hitam', '黑色'], '#26302b', [
    ['🐈‍⬛', ['black cat', 'kucing hitam', '黑猫']],
    ['🕷️', ['spider', 'labah-labah', '蜘蛛']],
    ['🎩', ['top hat', 'topi tinggi', '礼帽']],
    ['🕶️', ['sunglasses', 'cermin mata hitam', '墨镜']],
  ]),
  colour('white', ['White', 'Putih', '白色'], '#ffffff', things('cloud', 'rabbit', 'egg', 'hen')),
];

const shape = (id: string, name: T3, colour_: string, svg: string, line: T3): Card => ({ id, name, line, svg, colour: colour_ });
const shp: Card[] = [
  shape('circle', ['Circle', 'Bulatan', '圆形'], '#e8483f', 'M50 8a42 42 0 1 1 0 84a42 42 0 1 1 0-84z', [
    'It is round. It has no corners.',
    'Bentuknya bulat. Tiada bucu.',
    '圆圆的，没有角。',
  ]),
  shape('square', ['Square', 'Segi empat sama', '正方形'], '#4fae62', 'M12 12h76v76H12z', [
    'It has 4 sides that are the same.',
    'Ada 4 sisi yang sama panjang.',
    '有4条一样长的边。',
  ]),
  shape('triangle', ['Triangle', 'Segi tiga', '三角形'], '#ffb22e', 'M50 10l44 78H6z', [
    'It has 3 sides and 3 corners.',
    'Ada 3 sisi dan 3 bucu.',
    '有3条边和3个角。',
  ]),
  shape('rectangle', ['Rectangle', 'Segi empat tepat', '长方形'], '#3f86d8', 'M4 26h92v48H4z', [
    'It has 2 long sides and 2 short sides.',
    'Ada 2 sisi panjang dan 2 sisi pendek.',
    '有2条长边和2条短边。',
  ]),
  shape('star', ['Star', 'Bintang', '星形'], '#f2b84a', 'M50 6l13 28 31 4-23 21 6 31-27-15-27 15 6-31L6 38l31-4z', [
    'It has 5 points.',
    'Ada 5 bucu tajam.',
    '有5个尖角。',
  ]),
  shape(
    'heart',
    ['Heart', 'Hati', '心形'],
    '#f06a94',
    'M50 88C20 66 8 50 8 33 8 19 18 10 30 10c9 0 16 5 20 13 4-8 11-13 20-13 12 0 22 9 22 23 0 17-12 33-42 55z',
    ['We draw it to say "I love you".', 'Kita lukis untuk kata "saya sayang awak".', '画一颗心，表示“我爱你”。'],
  ),
  shape('diamond', ['Diamond', 'Berlian', '菱形'], '#8a5fd0', 'M50 5L88 50 50 95 12 50z', [
    'It stands on one corner.',
    'Ia berdiri di atas satu bucu.',
    '它用一个角站着。',
  ]),
  shape('oval', ['Oval', 'Bujur', '椭圆形'], '#36a9b8', 'M50 20c26 0 44 13 44 30s-18 30-44 30S6 67 6 50s18-30 44-30z', [
    'It looks like an egg.',
    'Rupanya macam telur.',
    '看起来像一个鸡蛋。',
  ]),
];

const animal = (id: string, line: T3): Card => {
  const n = nameOf(id),
    up = (x: string): string => x.charAt(0).toUpperCase() + x.slice(1);
  return { id, name: [up(n[0]), up(n[1]), n[2]], line, pic: 'things/' + id };
};
const ani: Card[] = [
  animal('cow', ['The cow says moo. Cows give us milk.', 'Lembu berbunyi "moo". Lembu beri kita susu.', '牛叫“哞哞”。牛给我们牛奶。']),
  animal('dog', [
    'The dog says woof. Dogs are good friends.',
    'Anjing berbunyi "wuf". Anjing kawan yang setia.',
    '狗叫“汪汪”。狗是好朋友。',
  ]),
  animal('cat', [
    'The cat says meow. Cats purr when they are happy.',
    'Kucing berbunyi "miau". Kucing mendengkur apabila gembira.',
    '猫叫“喵喵”。猫开心时会打呼噜。',
  ]),
  animal('duck', ['The duck says quack. Ducks love to swim.', 'Itik berbunyi "kuek". Itik suka berenang.', '鸭子叫“嘎嘎”。鸭子喜欢游泳。']),
  animal('hen', ['The hen says cluck. Hens lay eggs.', 'Ayam berbunyi "kok kok". Ayam bertelur.', '母鸡叫“咯咯”。母鸡会下蛋。']),
  animal('lion', [
    'The lion says roar. Lions live with their family.',
    'Singa mengaum. Singa hidup bersama keluarga.',
    '狮子大声吼。狮子和家人一起生活。',
  ]),
  animal('frog', [
    'The frog says ribbit. Frogs jump and swim.',
    'Katak berbunyi "kuak". Katak melompat dan berenang.',
    '青蛙叫“呱呱”。青蛙会跳也会游泳。',
  ]),
  animal('bee', ['The bee says buzz. Bees make honey.', 'Lebah berbunyi "buzz". Lebah membuat madu.', '蜜蜂“嗡嗡”叫。蜜蜂会酿蜜。']),
  animal('elephant', [
    'The elephant says toot. Elephants have a long trunk.',
    'Gajah meniup belalainya. Belalai gajah panjang.',
    '大象“叭叭”叫。大象有长长的鼻子。',
  ]),
  animal('monkey', [
    'The monkey says ooh ooh. Monkeys climb trees.',
    'Monyet berbunyi "uu uu". Monyet memanjat pokok.',
    '猴子“吱吱”叫。猴子会爬树。',
  ]),
  animal('bird', [
    'The bird says tweet. Birds build nests.',
    'Burung berbunyi "cip cip". Burung membuat sarang.',
    '小鸟“叽叽”叫。小鸟会搭窝。',
  ]),
  animal('whale', [
    'The whale sings a song. Whales live in the sea.',
    'Ikan paus menyanyi. Ikan paus hidup di laut.',
    '鲸鱼会唱歌。鲸鱼住在大海里。',
  ]),
];

const feeling = (id: string, en: string, ms: string, zh: string, line: T3): Card => ({
  id,
  name: [`I feel ${en}`, `Saya rasa ${ms}`, `我觉得${zh}`],
  line,
  pic: 'faces/tiger-' + id,
});
const fee: Card[] = [
  feeling('happy', 'happy', 'gembira', '开心', [
    'I can smile and share it.',
    'Saya boleh senyum dan berkongsi.',
    '我可以笑一笑，和大家分享。',
  ]),
  feeling('sad', 'sad', 'sedih', '难过', ['I can ask for a hug.', 'Saya boleh minta pelukan.', '我可以请人抱抱我。']),
  feeling('angry', 'angry', 'marah', '生气', [
    'I can stop and breathe slowly.',
    'Saya boleh berhenti dan bernafas perlahan-lahan.',
    '我可以停下来，慢慢呼吸。',
  ]),
  feeling('scared', 'scared', 'takut', '害怕', ['I can tell a grown-up.', 'Saya boleh beritahu orang dewasa.', '我可以告诉大人。']),
  feeling('tired', 'tired', 'penat', '累了', ['I can rest for a little while.', 'Saya boleh berehat sekejap.', '我可以休息一会儿。']),
  feeling('excited', 'excited', 'teruja', '兴奋', [
    'I can jump and wiggle.',
    'Saya boleh melompat dan bergoyang.',
    '我可以跳一跳、扭一扭。',
  ]),
  feeling('worried', 'worried', 'risau', '担心', [
    'I can say what is on my mind.',
    'Saya boleh cerita apa yang saya fikirkan.',
    '我可以说出心里的事。',
  ]),
  feeling('lonely', 'lonely', 'sunyi', '孤单', ['I can ask someone to play.', 'Saya boleh ajak seseorang bermain.', '我可以请人一起玩。']),
  feeling('proud', 'proud', 'bangga', '自豪', [
    'I can show what I made.',
    'Saya boleh tunjuk apa yang saya buat.',
    '我可以展示我做的东西。',
  ]),
  feeling('calm', 'calm', 'tenang', '平静', [
    'I can enjoy this quiet moment.',
    'Saya boleh nikmati saat yang tenang ini.',
    '我可以享受这安静的一刻。',
  ]),
];

export const DECKS: Record<DeckId, Deck> = {
  abc: { name: ['Letters', 'Huruf', '字母'], go: 'learn-read', cards: abc },
  num: { name: ['Numbers', 'Nombor', '数字'], go: 'learn-num', cards: num },
  col: { name: ['Colours', 'Warna', '颜色'], go: 'learn-pat', cards: col },
  shp: { name: ['Shapes', 'Bentuk', '形状'], go: 'learn-pat', cards: shp },
  ani: { name: ['Animals', 'Haiwan', '动物'], go: 'learn-read', cards: ani },
  fee: { name: ['Feelings', 'Perasaan', '感受'], go: 'learn-feel', cards: fee },
};
