/* The 17 Global Goals of the United Nations, in words a child can use. The colours and pictures are our own. */
import type { T3 } from '../lesson/types';
import type { Art } from './topics';

export interface Goal {
  n: number;
  name: T3;
  line: T3;
  /** something a child can do */
  can: T3;
  art: Art;
  /** the one picture that stands for it in the questions */
  pic: string;
}
const g = (n: number, pic: string, art: Art, name: T3, line: T3, can: T3): Goal => ({ n, name, line, can, art, pic });

export const GOALS: Goal[] = [
  g(
    1,
    'house',
    ['peach', 'house 50 48 46', 'bread 20 78 24', 'shirt 82 76 26'],
    ['No poverty', 'Tiada kemiskinan', '没有贫穷'],
    ['Every family has a home, food and clothes.', 'Setiap keluarga ada rumah, makanan dan pakaian.', '每个家庭都有房子、食物和衣服。'],
    ['I share.', 'Saya berkongsi.', '我会分享。'],
  ),
  g(
    2,
    'rice',
    ['lemon', 'rice 50 50 46', 'carrot 18 74 24', 'apple 84 74 24'],
    ['Food for all', 'Makanan untuk semua', '人人有饭吃'],
    ['Everybody has enough good food.', 'Semua orang ada cukup makanan yang baik.', '每个人都有足够的好食物。'],
    ['I take only what I can eat.', 'Saya ambil sebanyak yang saya boleh makan.', '吃多少，我就拿多少。'],
  ),
  g(
    3,
    '🧑‍⚕️',
    ['mint', '🧑‍⚕️ 40 52 48', 'soap 80 74 26', 'heart 76 28 22 pulse'],
    ['Good health', 'Kesihatan yang baik', '身体健康'],
    ['Everybody can see a doctor and stay well.', 'Semua orang boleh berjumpa doktor dan kekal sihat.', '每个人都能看医生，身体健健康康。'],
    ['I wash my hands.', 'Saya membasuh tangan.', '我会洗手。'],
  ),
  g(
    4,
    '🏫',
    ['blue', '🏫 50 46 50', 'book 20 78 24', 'pencil 82 78 20'],
    ['Good schools', 'Sekolah yang baik', '好学校'],
    ['Every child can go to school and learn.', 'Setiap kanak-kanak boleh pergi ke sekolah dan belajar.', '每个孩子都能上学。'],
    ['I help a friend to learn.', 'Saya membantu kawan belajar.', '我帮助朋友学习。'],
  ),
  g(
    5,
    '👧',
    ['rose', '👧 30 48 36', '👦 70 48 36', 'football 50 82 20'],
    ['Girls and boys', 'Perempuan dan lelaki', '女孩和男孩'],
    ['Girls and boys get the same chances.', 'Perempuan dan lelaki mendapat peluang yang sama.', '女孩和男孩有一样的机会。'],
    ['I play with everybody.', 'Saya bermain dengan semua orang.', '我和每个人一起玩。'],
  ),
  g(
    6,
    'water',
    ['blue', 'water 34 50 42', '🚰 76 36 28', '🚽 78 76 26'],
    ['Clean water', 'Air bersih', '干净的水'],
    ['Everybody has clean water and a toilet.', 'Semua orang ada air bersih dan tandas.', '每个人都有干净的水和厕所。'],
    ['I turn off the tap.', 'Saya menutup paip.', '我会关水龙头。'],
  ),
  g(
    7,
    'bulb',
    ['meadow', 'sun 24 30 30 pulse', '🌬️ 78 32 26 drift', 'bulb 50 72 32'],
    ['Clean energy', 'Tenaga bersih', '干净的能量'],
    [
      'Everybody gets power from the sun and the wind.',
      'Semua orang mendapat tenaga daripada matahari dan angin.',
      '大家都用太阳和风的能量。',
    ],
    ['I switch off the light.', 'Saya menutup lampu.', '我会随手关灯。'],
  ),
  g(
    8,
    'cook',
    ['street', 'cook 28 60 40', 'bus 74 70 38'],
    ['Good work', 'Kerja yang baik', '好工作'],
    ['Grown-ups have fair and safe work.', 'Orang dewasa ada kerja yang adil dan selamat.', '大人们有公平又安全的工作。'],
    ['I say thank you to people who work.', 'Saya berterima kasih kepada orang yang bekerja.', '我谢谢工作的人。'],
  ),
  g(
    9,
    '🌉',
    ['lilac', '🌉 50 42 54', '💻 22 80 28', 'blocks 80 78 28'],
    ['New ideas', 'Idea baharu', '新点子'],
    [
      'Strong bridges, good roads and the internet for everybody.',
      'Jambatan yang kukuh, jalan yang baik dan internet untuk semua.',
      '牢固的桥、好的道路和互联网，人人都能用。',
    ],
    ['I build something new.', 'Saya membina sesuatu yang baharu.', '我来做新的东西。'],
  ),
  g(
    10,
    'crowd',
    ['mint', 'crowd 50 58 60', 'heart 82 22 20 pulse'],
    ['Fair for all', 'Adil untuk semua', '对人人公平'],
    ['Nobody is left out.', 'Tiada sesiapa yang diketepikan.', '没有人被丢下。'],
    ['I ask others to join in.', 'Saya mengajak orang lain menyertai.', '我请别人一起来。'],
  ),
  g(
    11,
    '🏘️',
    ['meadow', '🏘️ 34 56 48', 'tree 78 50 36 sway'],
    ['Good towns', 'Bandar yang baik', '好城市'],
    [
      'Safe and clean towns with trees and buses.',
      'Bandar yang selamat dan bersih, dengan pokok dan bas.',
      '安全干净的城市，有树，也有巴士。',
    ],
    ['I keep my street clean.', 'Saya menjaga kebersihan jalan.', '我让街道保持干净。'],
  ),
  g(
    12,
    'jar',
    ['lemon', 'jar 28 52 38', 'pencil 64 44 28', '♻️ 80 76 26'],
    ['Use things well', 'Guna dengan bijak', '好好用东西'],
    ['We buy less, and we use things again.', 'Kita beli lebih sedikit, dan kita guna semula.', '我们少买一点，东西再用一次。'],
    ['I use things again.', 'Saya guna semula barang.', '我把东西再用一次。'],
  ),
  g(
    13,
    '🌍',
    ['space', '🌍 50 50 56 float'],
    ['Protect the climate', 'Lindungi iklim', '保护气候'],
    ['Earth must not get too warm.', 'Bumi tidak boleh menjadi terlalu panas.', '地球不能变得太热。'],
    ['I plant a tree.', 'Saya menanam pokok.', '我来种树。'],
  ),
  g(
    14,
    'turtle',
    ['sea', 'turtle 32 42 38 float', 'fish 72 60 26 drift'],
    ['Life in the sea', 'Hidupan di laut', '海里的生命'],
    ['The sea stays clean for fish and turtles.', 'Laut kekal bersih untuk ikan dan penyu.', '大海干干净净，鱼和海龟才能好好生活。'],
    ['I take my rubbish home.', 'Saya bawa balik sampah saya.', '我把垃圾带回家。'],
  ),
  g(
    15,
    'tree',
    ['forest', '🦧 28 64 34', '🦋 62 32 20 float', '🐿️ 76 72 26'],
    ['Life on land', 'Hidupan di darat', '陆地上的生命'],
    ['We look after forests and animals.', 'Kita menjaga hutan dan haiwan.', '我们照顾森林和动物。'],
    ['I am gentle with animals.', 'Saya berlembut dengan haiwan.', '我对动物很温柔。'],
  ),
  g(
    16,
    '🕊️',
    ['sky', '🕊️ 50 42 44 float'],
    ['Peace', 'Keamanan', '和平'],
    ['People live in peace, and the rules are fair.', 'Orang hidup dengan aman, dan peraturannya adil.', '人们和平地生活，规则很公平。'],
    ['I say sorry.', 'Saya minta maaf.', '我会说对不起。'],
  ),
  g(
    17,
    '🤝',
    ['peach', '🤝 50 48 54', '🌍 82 78 24'],
    ['Together', 'Bersama-sama', '一起努力'],
    ['Countries work together.', 'Negara-negara bekerjasama.', '各个国家一起努力。'],
    ['I work in a team.', 'Saya bekerja dalam pasukan.', '我和大家一起做。'],
  ),
];
