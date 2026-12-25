/* The words on the talking board. Every word keeps its place, so hands learn where it is.
   Pictures: "things/…", "scenes/…", "faces/…" from the studio, or an emoji with a picture in assets/pics. */
import type { T3 } from '../lesson/types';

export type Word = readonly [id: string, pic: string, text: T3];
export interface Page {
  id: string;
  name: T3;
  pic: string;
  /** the colour of the page: words that belong together share one */
  hue: string;
  /** whole sentences are said by themselves, not added to a row */
  whole?: boolean;
  words: Word[];
}
const w = (id: string, pic: string, en: string, ms: string, zh: string): Word => [id, pic, [en, ms, zh]];

export const PAGES: Page[] = [
  {
    id: 'need',
    name: ['I need', 'Saya perlu', '我需要'],
    pic: 'scenes/t-name',
    hue: '#bfe3c6',
    words: [
      w('want', 'scenes/choose', 'I want', 'Saya mahu', '我要'),
      w('more', '➕', 'more', 'lagi', '再要一点'),
      w('help', 'scenes/sayhelp', 'help', 'tolong', '帮帮我'),
      w('stop', 'scenes/no', 'stop', 'berhenti', '停'),
      w('yes', '👍', 'yes', 'ya', '是'),
      w('no', '👎', 'no', 'tidak', '不'),
      w('toilet', 'scenes/toilet', 'toilet', 'tandas', '厕所'),
      w('drink', 'scenes/drink', 'drink', 'minum', '喝'),
      w('eat', 'scenes/eat', 'eat', 'makan', '吃'),
      w('break', 'scenes/breathe', 'a break', 'rehat', '休息一下'),
      w('quiet', 'things/hush', 'quiet', 'senyap', '安静'),
      w('done', '✅', 'all done', 'sudah siap', '做完了'),
    ],
  },
  {
    id: 'feel',
    name: ['I feel', 'Saya rasa', '我觉得'],
    pic: 'faces/tiger-happy',
    hue: '#bcdcf5',
    words: [
      w('happy', 'faces/tiger-happy', 'happy', 'gembira', '开心'),
      w('sad', 'faces/tiger-sad', 'sad', 'sedih', '难过'),
      w('angry', 'faces/tiger-angry', 'angry', 'marah', '生气'),
      w('scared', 'faces/tiger-scared', 'scared', 'takut', '害怕'),
      w('worried', 'faces/tiger-worried', 'worried', 'risau', '担心'),
      w('tired', 'faces/tiger-tired', 'tired', 'penat', '累了'),
      w('hurt', 'faces/tiger-hurt', 'it hurts', 'sakit', '好痛'),
      w('sick', 'faces/tiger-sick', 'sick', 'tidak sihat', '不舒服'),
      w('hungry', 'faces/tiger-hungry', 'hungry', 'lapar', '饿了'),
      w('hot', 'faces/tiger-hot', 'hot', 'panas', '热'),
      w('cold', 'faces/tiger-cold', 'cold', 'sejuk', '冷'),
      w('loud', 'things/horn', 'too loud', 'terlalu bising', '太吵了'),
    ],
  },
  {
    id: 'food',
    name: ['Food', 'Makanan', '食物'],
    pic: 'things/apple',
    hue: '#fbd9b0',
    words: [
      w('rice', 'things/rice', 'rice', 'nasi', '米饭'),
      w('bread', 'things/bread', 'bread', 'roti', '面包'),
      w('egg', 'things/egg', 'egg', 'telur', '鸡蛋'),
      w('apple', 'things/apple', 'apple', 'epal', '苹果'),
      w('banana', 'things/banana', 'banana', 'pisang', '香蕉'),
      w('mango', 'things/mango', 'mango', 'mangga', '芒果'),
      w('carrot', 'things/carrot', 'carrot', 'lobak merah', '胡萝卜'),
      w('biscuit', 'things/cookie', 'biscuit', 'biskut', '饼干'),
      w('icecream', 'things/icecream', 'ice cream', 'aiskrim', '冰淇淋'),
      w('cake', 'things/cake', 'cake', 'kek', '蛋糕'),
      w('milk', 'things/milk', 'milk', 'susu', '牛奶'),
      w('water', 'things/water', 'water', 'air', '水'),
    ],
  },
  {
    id: 'do',
    name: ['Do', 'Buat', '做'],
    pic: 'things/runner',
    hue: '#cdeaa9',
    words: [
      w('play', 'scenes/t-join', 'play', 'main', '玩'),
      w('go', 'scenes/pack', 'go', 'pergi', '去'),
      w('run', 'things/runner', 'run', 'lari', '跑'),
      w('draw', 'things/palette', 'draw', 'lukis', '画画'),
      w('read', 'scenes/story', 'read', 'baca', '看书'),
      w('listen', 'things/headphones', 'listen', 'dengar', '听'),
      w('watch', 'things/phone', 'watch', 'tonton', '看视频'),
      w('dance', 'things/dancer', 'dance', 'menari', '跳舞'),
      w('hug', 'things/heart', 'hug', 'peluk', '抱抱'),
      w('wash', 'scenes/wash', 'wash', 'basuh', '洗'),
      w('wait', 'things/clock', 'wait', 'tunggu', '等'),
      w('sleep', 'scenes/sleep', 'sleep', 'tidur', '睡觉'),
    ],
  },
  {
    id: 'who',
    name: ['People', 'Orang', '人'],
    pic: 'things/crowd',
    hue: '#fff0a6',
    words: [
      w('me', '🙋', 'me', 'saya', '我'),
      w('you', '🫵', 'you', 'awak', '你'),
      w('mum', '👩', 'mum', 'mak', '妈妈'),
      w('dad', '👨', 'dad', 'ayah', '爸爸'),
      w('gran', '👵', 'grandma', 'nenek', '奶奶'),
      w('grandpa', '👴', 'grandpa', 'datuk', '爷爷'),
      w('sister', '👧', 'sister', 'adik perempuan', '姐妹'),
      w('brother', '👦', 'brother', 'adik lelaki', '兄弟'),
      w('baby', '👶', 'baby', 'bayi', '宝宝'),
      w('friend', 'scenes/share', 'friend', 'kawan', '朋友'),
      w('teacher', '👩‍🏫', 'teacher', 'cikgu', '老师'),
      w('doctor', '🧑‍⚕️', 'doctor', 'doktor', '医生'),
    ],
  },
  {
    id: 'where',
    name: ['Places and things', 'Tempat dan benda', '地方和东西'],
    pic: 'things/house',
    hue: '#dccdf5',
    words: [
      w('home', 'things/house', 'home', 'rumah', '家'),
      w('school', '🏫', 'school', 'sekolah', '学校'),
      w('playground', 'scenes/t-turn', 'playground', 'taman permainan', '游乐场'),
      w('shop', 'scenes/line', 'shop', 'kedai', '商店'),
      w('car', 'things/car', 'car', 'kereta', '汽车'),
      w('bus', 'things/bus', 'bus', 'bas', '巴士'),
      w('bed', 'things/bed', 'bed', 'katil', '床'),
      w('light', 'things/lamp', 'light', 'lampu', '灯'),
      w('toy', 'things/teddy', 'toy', 'mainan', '玩具'),
      w('ball', 'things/football', 'ball', 'bola', '球'),
      w('book', 'things/book', 'book', 'buku', '书'),
      w('pencil', 'things/pencil', 'pencil', 'pensel', '铅笔'),
    ],
  },
  {
    id: 'chat',
    name: ['Say to a friend', 'Kata kepada kawan', '跟朋友说'],
    pic: 'scenes/t-hi',
    hue: '#f9cfdd',
    whole: true,
    words: [
      w('hello', 'scenes/t-hi', 'Hello!', 'Helo!', '你好！'),
      w('sit', 'scenes/sit', 'Can I sit with you?', 'Boleh saya duduk sini?', '我可以和你坐吗？'),
      w('with', 'scenes/t-join', 'Do you want to play with me?', 'Jom main sama-sama!', '你想和我玩吗？'),
      w('animal', 'things/rabbit', 'What animal do you like?', 'Awak suka haiwan apa?', '你喜欢什么动物？'),
      w('game', 'things/gamepad', 'What game do you like?', 'Awak suka permainan apa?', '你喜欢什么游戏？'),
      w('meal', 'things/icecream', 'What food do you like?', 'Awak suka makan apa?', '你喜欢吃什么？'),
      w('today', 'things/sun', 'What did you do today?', 'Awak buat apa hari ini?', '你今天做了什么？'),
      w('turn', 'scenes/t-turn', 'Is it my turn?', 'Giliran saya ke?', '轮到我了吗？'),
      w('nice', 'things/shirt', 'I like your shirt!', 'Saya suka baju awak!', '我喜欢你的衣服！'),
      w('thanks', 'scenes/thanks', 'Thank you!', 'Terima kasih!', '谢谢！'),
      w('sorry', 'faces/panda-worried', 'I am sorry.', 'Saya minta maaf.', '对不起。'),
      w('bye', 'scenes/t-bye', 'Bye! See you soon.', 'Bye! Jumpa lagi.', '再见！'),
    ],
  },
];
const all = new Map(PAGES.flatMap(p => p.words.map(x => [x[0], { x, hue: p.hue }] as const)));
export const wordOf = (id: string): { x: Word; hue: string } => all.get(id)!;
