/* Skills for real life that a child does step by step at home: with the own hands of the figure, in the right order, and
   with the reason behind every step. Places are in the numbers of the plan (see plan.ts). */
import type { Tri } from '../play/lessons';
import type { Rgb } from '../town/geo';
import type { MadeName } from './made';
import type { ThingName } from './names';
import { DEEP, TABLE, TOP } from './plan';

export interface Lay {
  t: ThingName | MadeName;
  x: number;
  y: number;
  z: number;
  turn?: number;
  size?: number;
  tint?: Rgb;
}
export interface Ask {
  q: Tri;
  /** the first one is right */
  a: readonly [Tri, Tri, Tri?];
  why: Tri;
}
export interface Step {
  /** where the feet stand and which way the child looks */
  at: readonly [x: number, z: number, turn: number];
  /** what the hand reaches for; 'mouth' = the own mouth */
  reach: readonly [x: number, y: number, z: number] | 'mouth' | null;
  low?: boolean;
  do: Tri;
  /** asked before the hands start */
  ask?: Ask;
  /** the hands go on for so many seconds */
  hold?: number;
  /** both hands work, in circles as wide as this */
  both?: boolean;
  rub?: number;
  /** names of things that lie around: `take` goes into the hand, `put` is laid down again */
  take?: string;
  put?: { id: string; at: Lay };
  /** what changes in the home */
  set?: Partial<Record<'tap' | 'stove' | 'bed' | 'lamp' | 'washer' | 'smoke' | 'sink', 0 | 1>>;
  /** what flies about while the hands work */
  fx?: 'foam' | 'water' | 'steam' | 'sizzle' | 'crumbs';
  /** things that appear, change or vanish after this step */
  show?: Readonly<Record<string, Lay | null>>;
  /** said afterwards: why one does it */
  why?: Tri;
  /** somebody else comes along */
  with?: 'grandma';
}
export type SkillId = 'hands' | 'teeth' | 'bed' | 'table' | 'cook' | 'wash' | 'sort' | 'bag' | 'door' | 'fire' | 'cut' | 'save';
export interface Skill {
  id: SkillId;
  icon: string;
  name: Tri;
  /** things that lie ready at the beginning */
  things: Readonly<Record<string, Lay>>;
  steps: readonly Step[];
}
const N = Math.PI,
  E = Math.PI / 2,
  W = -Math.PI / 2,
  /** in front of the basin, the kitchen sink, the stove, the towel */
  BASIN = [2.15, -4.2, N] as const,
  TAP = [2.15, 0.88, -4.7] as const,
  STOVE = [-0.92, -3.86, N] as const,
  HOB = 0.915,
  PLACE = [TABLE.x + 1.26, TABLE.z, W] as const,
  seat = (x: number, z: number): readonly [number, number, number] => [TABLE.x + 0.55 + x, TABLE.y, TABLE.z + z];

export const SKILLS: readonly Skill[] = [
  {
    id: 'hands',
    icon: 'hands',
    name: ['Wash your hands', 'Basuh tangan', '洗手'],
    things: { soap: { t: 'cleaner', x: 2.38, y: 0.79, z: -4.72, size: 0.62, tint: [1.2, 0.75, 0.85] } },
    steps: [
      {
        at: BASIN,
        reach: TAP,
        do: ['Turn on the tap', 'Buka paip', '打开水龙头'],
        set: { tap: 1 },
        hold: 1.4,
        both: true,
        rub: 0.02,
        fx: 'water',
        why: ['First make your hands wet.', 'Basahkan tangan dahulu.', '先把手弄湿。'],
      },
      {
        at: BASIN,
        reach: [2.38, 0.94, -4.7],
        do: ['Take some soap', 'Ambil sabun', '挤洗手液'],
        set: { tap: 0 },
        why: [
          'Water alone does not wash germs away. Soap does.',
          'Air sahaja tidak membuang kuman. Sabun boleh.',
          '光用水洗不掉细菌，肥皂才可以。',
        ],
      },
      {
        at: BASIN,
        reach: [2.15, 0.98, -4.52],
        do: ['Rub your hands', 'Gosok tangan', '搓手'],
        hold: 5,
        both: true,
        rub: 0.035,
        fx: 'foam',
        ask: {
          q: ['Which parts of the hands do you rub?', 'Bahagian tangan mana yang digosok?', '手的哪些地方要搓？'],
          a: [
            ['Front, back, between the fingers and the thumbs', 'Depan, belakang, celah jari dan ibu jari', '手心、手背、指缝和大拇指'],
            ['Only the fingertips', 'Hujung jari sahaja', '只搓指尖'],
            ['Only the palms', 'Tapak tangan sahaja', '只搓手心'],
          ],
          why: [
            'Germs hide between the fingers and on the back of the hand too.',
            'Kuman juga bersembunyi di celah jari dan belakang tangan.',
            '细菌也会藏在指缝和手背上。',
          ],
        },
        why: [
          'In real life rub for 20 seconds. That is as long as singing Happy Birthday twice.',
          'Dalam kehidupan sebenar, gosok selama 20 saat. Itu selama menyanyi lagu Selamat Hari Jadi dua kali.',
          '现实中要搓20秒，相当于唱两遍生日歌。',
        ],
      },
      {
        at: BASIN,
        reach: [2.15, 0.9, -4.6],
        do: ['Rinse the soap off', 'Bilas sabun', '冲掉泡沫'],
        set: { tap: 1 },
        hold: 2.4,
        both: true,
        rub: 0.03,
        fx: 'water',
      },
      {
        at: BASIN,
        reach: TAP,
        do: ['Turn the tap off', 'Tutup paip', '关上水龙头'],
        set: { tap: 0 },
        why: [
          'A tap that runs for one minute wastes a whole bucket of water.',
          'Paip yang terbuka seminit membazir sebaldi air.',
          '水龙头开一分钟，就浪费一桶水。',
        ],
      },
      {
        at: [1.52, -4.3, W],
        reach: [1.13, 0.95, -4.3],
        do: ['Dry your hands with the towel', 'Lap tangan dengan tuala', '用毛巾擦干'],
        hold: 2,
        both: true,
        rub: 0.03,
        why: ['Wet hands pick up new germs quickly.', 'Tangan basah cepat terkena kuman baharu.', '湿湿的手很快又会沾上细菌。'],
      },
    ],
  },
  {
    id: 'teeth',
    icon: 'smile',
    name: ['Brush your teeth', 'Gosok gigi', '刷牙'],
    things: { brush: { t: 'brush', x: 1.92, y: 0.8, z: -4.62, turn: 0.4 }, paste: { t: 'paste', x: 2.36, y: 0.8, z: -4.64, turn: -0.5 } },
    steps: [
      { at: BASIN, reach: [1.92, 0.83, -4.6], do: ['Take your toothbrush', 'Ambil berus gigi', '拿起牙刷'], take: 'brush' },
      {
        at: BASIN,
        reach: [2.3, 0.86, -4.6],
        do: ['Put toothpaste on it', 'Letak ubat gigi', '挤牙膏'],
        ask: {
          q: ['How much toothpaste do you need?', 'Berapa banyak ubat gigi yang perlu?', '要用多少牙膏？'],
          a: [
            ['As much as a pea', 'Sebesar kacang pis', '豌豆那么大'],
            ['The whole brush full', 'Penuh satu berus', '挤满整个牙刷'],
            ['None at all', 'Tidak perlu langsung', '完全不用'],
          ],
          why: [
            'A bit as large as a pea is enough, and one must not swallow it.',
            'Sebesar kacang pis sudah cukup, dan jangan telan.',
            '豌豆大小就够了，而且不能吞下去。',
          ],
        },
      },
      {
        at: BASIN,
        reach: 'mouth',
        do: ['Brush the outside in small circles', 'Gosok bahagian luar dalam bulatan kecil', '画小圈刷牙齿外面'],
        hold: 4,
        rub: 0.018,
        fx: 'foam',
        why: [
          'Small circles clean the edge where tooth and gum meet.',
          'Bulatan kecil membersihkan tepi gigi dan gusi.',
          '画小圈能刷干净牙齿和牙龈的交界。',
        ],
      },
      {
        at: BASIN,
        reach: 'mouth',
        do: ['Brush the inside and where you chew', 'Gosok bahagian dalam dan tempat mengunyah', '刷里面和咬东西的地方'],
        hold: 4,
        rub: 0.022,
        fx: 'foam',
        why: [
          'Two minutes in the morning and two minutes before bed.',
          'Dua minit pada waktu pagi dan dua minit sebelum tidur.',
          '早上刷两分钟，睡前再刷两分钟。',
        ],
      },
      {
        at: BASIN,
        reach: [2.15, 0.92, -4.55],
        do: ['Spit out and rinse the brush', 'Ludah dan bilas berus', '吐掉泡沫，冲洗牙刷'],
        set: { tap: 1 },
        hold: 2,
        rub: 0.02,
        fx: 'water',
      },
      { at: BASIN, reach: TAP, do: ['Turn the tap off', 'Tutup paip', '关上水龙头'], set: { tap: 0 } },
      {
        at: BASIN,
        reach: [1.92, 0.83, -4.6],
        do: ['Put the brush back', 'Letak semula berus', '把牙刷放回去'],
        put: { id: 'brush', at: { t: 'brush', x: 1.92, y: 0.8, z: -4.62, turn: 0.4 } },
        why: ['A brush is for one person only.', 'Satu berus untuk seorang sahaja.', '一把牙刷只能一个人用。'],
      },
    ],
  },
  {
    id: 'bed',
    icon: 'moon',
    name: ['Make your bed', 'Kemas katil', '整理床铺'],
    things: { bear: { t: 'teddy', x: 3.55, y: 0, z: 3.4, turn: 0.6 } },
    steps: [
      {
        at: [4.02, 2.2, E],
        reach: [4.5, 0.56, 2.05],
        do: ['Pull the blanket smooth', 'Tarik selimut supaya rata', '把被子拉平'],
        hold: 1.6,
        both: true,
        rub: 0.05,
        set: { bed: 1 },
        why: [
          'Start with the largest thing. The room looks tidy at once.',
          'Mula dengan benda paling besar. Bilik terus nampak kemas.',
          '先整理最大的东西，房间马上就整齐了。',
        ],
      },
      {
        at: [4.02, 1.42, E],
        reach: [4.55, 0.62, 1.12],
        do: ['Shake the pillow', 'Goncang bantal', '拍松枕头'],
        hold: 1.4,
        both: true,
        rub: 0.04,
        why: ['Air gets in, and dust gets out.', 'Udara masuk dan habuk keluar.', '空气进去，灰尘出来。'],
      },
      {
        at: [3.55, 3.75, N],
        reach: [3.55, 0.16, 3.4],
        low: true,
        do: ['Pick up the teddy', 'Kutip anak patung beruang', '捡起小熊'],
        take: 'bear',
        why: ['Things on the floor make people trip.', 'Barang di lantai boleh membuat orang tersandung.', '地上的东西会让人绊倒。'],
      },
      {
        at: [4.02, 1.55, E],
        reach: [4.62, 0.66, 1.3],
        do: ['Sit it on the bed', 'Dudukkan di atas katil', '把它放到床上'],
        put: { id: 'bear', at: { t: 'teddy', x: 4.72, y: 0.545, z: 1.36, turn: -0.7 } },
      },
    ],
  },
  {
    id: 'table',
    icon: 'bowl',
    name: ['Set the table', 'Sediakan meja makan', '摆餐具'],
    things: {
      plate: { t: 'plate', x: -1.5, y: TOP, z: -4.52 },
      fork: { t: 'fork', x: -1.99, y: TOP + 0.012, z: -4.42, turn: 0.2 },
      spoon: { t: 'spoon', x: -2.12, y: TOP + 0.004, z: -4.44, turn: -0.2 },
      cup: { t: 'mug', x: -1.86, y: TOP, z: -4.72, turn: 0.8 },
    },
    steps: [
      {
        at: [-1.5, -3.98, N],
        reach: [-1.5, 0.94, -4.46],
        do: ['Take a plate with both hands', 'Ambil pinggan dengan dua tangan', '双手拿盘子'],
        both: true,
        take: 'plate',
        why: ['Two hands, so it does not fall and break.', 'Dua tangan supaya tidak jatuh dan pecah.', '用两只手，盘子才不会掉下来摔破。'],
      },
      {
        at: PLACE,
        reach: seat(0.1, 0),
        do: ['Put it in front of the chair', 'Letak di hadapan kerusi', '放在座位前面'],
        put: { id: 'plate', at: { t: 'plate', x: TABLE.x + 0.6, y: TABLE.y, z: TABLE.z } },
      },
      { at: [-1.98, -3.98, N], reach: [-1.98, 0.94, -4.42], do: ['Fetch the fork', 'Ambil garpu', '去拿叉子'], take: 'fork' },
      {
        at: PLACE,
        reach: seat(0.12, 0.2),
        do: ['Lay the fork beside the plate', 'Letak garpu di sebelah pinggan', '把叉子放在盘子旁边'],
        ask: {
          q: ['Where does the fork go?', 'Di mana garpu diletakkan?', '叉子放在哪一边？'],
          a: [
            ['Left of the plate', 'Di kiri pinggan', '盘子左边'],
            ['On the floor', 'Di atas lantai', '地板上'],
            ['Right of the plate', 'Di kanan pinggan', '盘子右边'],
          ],
          why: ['The fork goes left and the spoon goes right.', 'Garpu di kiri dan sudu di kanan.', '叉子在左边，勺子在右边。'],
        },
        put: { id: 'fork', at: { t: 'fork', x: TABLE.x + 0.6, y: TABLE.y + 0.012, z: TABLE.z + 0.19, turn: W } },
      },
      { at: [-2.05, -3.98, N], reach: [-2.1, 0.92, -4.42], do: ['Fetch the spoon', 'Ambil sudu', '去拿勺子'], take: 'spoon' },
      {
        at: PLACE,
        reach: seat(0.12, -0.2),
        do: ['Lay the spoon on the right', 'Letak sudu di kanan', '把勺子放在右边'],
        put: { id: 'spoon', at: { t: 'spoon', x: TABLE.x + 0.6, y: TABLE.y + 0.004, z: TABLE.z - 0.19, turn: W } },
      },
      { at: [-1.86, -4.0, N], reach: [-1.86, 0.96, -4.58], do: ['Fetch a cup', 'Ambil cawan', '去拿杯子'], take: 'cup' },
      {
        at: PLACE,
        reach: seat(0.08, -0.24),
        do: ['Put it above the spoon', 'Letak di atas sudu', '放在勺子上方'],
        put: { id: 'cup', at: { t: 'mug', x: TABLE.x + 0.44, y: TABLE.y, z: TABLE.z - 0.27, turn: 0.4 } },
        why: [
          'Now everybody can eat. Wait until all are sitting.',
          'Sekarang semua boleh makan. Tunggu sehingga semua duduk.',
          '可以吃饭了。等大家都坐好再开始。',
        ],
      },
    ],
  },
  {
    id: 'cook',
    icon: 'bread',
    name: ['Fry an egg safely', 'Goreng telur dengan selamat', '安全地煎鸡蛋'],
    things: {
      pan: { t: 'pan', x: -0.35, y: TOP, z: -4.62, turn: 1.2, size: 0.56 },
      egg: { t: 'egg', x: -0.2, y: TOP, z: -4.44 },
      plate: { t: 'plate', x: -1.5, y: TOP, z: -4.52 },
    },
    steps: [
      {
        at: [-0.28, -3.42, E],
        reach: null,
        with: 'grandma',
        do: ['Ask Grandma to help', 'Minta Nenek tolong', '请外婆帮忙'],
        ask: {
          q: ['You want to cook. What comes first?', 'Kamu mahu memasak. Apa yang pertama?', '你想煮东西，第一步是什么？'],
          a: [
            ['Ask a grown-up to stay with me', 'Minta orang dewasa temani saya', '请大人陪着我'],
            ['Turn the stove on quickly', 'Cepat hidupkan dapur', '赶快开炉子'],
            ['Climb on a chair', 'Panjat kerusi', '爬到椅子上'],
          ],
          why: [
            'A stove can burn you. Never cook without a grown-up.',
            'Dapur boleh melecurkan kamu. Jangan memasak tanpa orang dewasa.',
            '炉子会烫伤人。没有大人在，绝对不能煮东西。',
          ],
        },
      },
      { at: [-0.4, -3.9, N], reach: [-0.35, 0.95, -4.4], do: ['Take the pan', 'Ambil kuali', '拿平底锅'], take: 'pan' },
      {
        at: STOVE,
        reach: [-0.92, 0.98, -4.42],
        do: ['Put it on the stove', 'Letak di atas dapur', '放到炉子上'],
        ask: {
          q: ['Which way does the handle point?', 'Pemegang kuali menghala ke mana?', '锅柄要朝哪边？'],
          a: [
            ['To the side, over the counter', 'Ke tepi, di atas kaunter', '朝旁边，在台面上方'],
            ['To the front, over the edge', 'Ke depan, melepasi tepi dapur', '朝前面，伸出炉边'],
            ['It does not matter', 'Tidak kisah', '都可以'],
          ],
          why: [
            'A handle over the edge gets bumped, and hot food falls on somebody.',
            'Pemegang yang terkeluar boleh terlanggar dan makanan panas tumpah pada orang.',
            '锅柄伸出来会被撞到，热的东西会洒到人身上。',
          ],
        },
        put: { id: 'pan', at: { t: 'pan', x: -0.84, y: HOB, z: -4.5, turn: E, size: 0.56 } },
      },
      {
        at: STOVE,
        reach: [-0.92, 0.84, -4.27],
        do: ['Turn the stove on low', 'Hidupkan dapur, api kecil', '开小火'],
        set: { stove: 1 },
        why: [
          'Low heat is enough. Now nobody touches the stove.',
          'Api kecil sudah cukup. Sekarang jangan sentuh dapur.',
          '小火就够了。现在谁都不能碰炉子。',
        ],
      },
      { at: [-0.32, -3.92, N], reach: [-0.2, 0.93, -4.44], do: ['Take the egg', 'Ambil telur', '拿鸡蛋'], take: 'egg' },
      {
        at: STOVE,
        reach: [-0.92, 1.12, -4.42],
        do: ['Crack it into the pan', 'Pecahkan ke dalam kuali', '把蛋打进锅里'],
        put: { id: 'egg', at: { t: 'fried', x: -0.95, y: HOB + 0.012, z: -4.5 } },
        fx: 'sizzle',
        why: [
          'Raw egg can make you ill. Wash your hands afterwards.',
          'Telur mentah boleh buat kamu sakit. Basuh tangan selepas itu.',
          '生鸡蛋可能让人生病，之后要洗手。',
        ],
      },
      {
        at: STOVE,
        reach: null,
        hold: 4,
        fx: 'sizzle',
        do: ['Wait until it is done', 'Tunggu sehingga masak', '等鸡蛋煎熟'],
        why: [
          'Stay beside the stove. Never walk away while it is on.',
          'Kekal di sebelah dapur. Jangan tinggalkan dapur yang hidup.',
          '守在炉边。炉子开着时不能走开。',
        ],
      },
      {
        at: STOVE,
        reach: [-0.92, 0.84, -4.27],
        do: ['Turn the stove off', 'Tutup dapur', '关掉炉子'],
        set: { stove: 0 },
        why: [
          'Off first, then eat. The plate stays hot for a long time.',
          'Tutup dahulu, kemudian makan. Dapur kekal panas lama.',
          '先关火再吃。炉面还会烫很久。',
        ],
      },
      { at: STOVE, reach: [-0.92, 1.05, -4.45], do: ['Lift the egg out', 'Angkat telur', '把蛋盛出来'], take: 'egg' },
      {
        at: [-1.5, -3.98, N],
        reach: [-1.5, 0.98, -4.46],
        do: ['Put it on the plate', 'Letak di atas pinggan', '放到盘子上'],
        put: { id: 'egg', at: { t: 'fried', x: -1.5, y: TOP + 0.018, z: -4.52 } },
      },
    ],
  },
  {
    id: 'wash',
    icon: 'shirt',
    name: ['Wash the clothes', 'Basuh baju', '洗衣服'],
    things: { pile: { t: 'pile', x: 3.35, y: 0.06, z: -2.3 } },
    steps: [
      {
        at: [3.35, -2.98, 0],
        reach: [3.35, 0.2, -2.52],
        low: true,
        do: ['Take the white clothes', 'Ambil baju putih', '拿出白色的衣服'],
        take: 'pile',
        ask: {
          q: ['Which clothes do you wash together?', 'Baju mana yang dibasuh bersama?', '哪些衣服可以一起洗？'],
          a: [
            ['White with white, dark with dark', 'Putih dengan putih, gelap dengan gelap', '白的和白的，深色和深色'],
            ['Everything at once', 'Semua sekali gus', '全部一起洗'],
            ['Clothes and shoes', 'Baju dan kasut', '衣服和鞋子'],
          ],
          why: [
            'Dark colours can run and turn white clothes grey or pink.',
            'Warna gelap boleh luntur dan mengotorkan baju putih.',
            '深色会褪色，把白衣服染色。',
          ],
        },
      },
      {
        at: [2.5, -3.1, 0],
        reach: [2.5, 0.46, -2.66],
        low: true,
        do: ['Put them into the machine', 'Masukkan ke dalam mesin', '放进洗衣机'],
        put: { id: 'pile', at: { t: 'pile', x: 2.5, y: 0.36, z: -2.36, size: 0.62 } },
        why: [
          'First look into the pockets: no coins, no tissues.',
          'Periksa poket dahulu: tiada syiling, tiada tisu.',
          '先检查口袋：不能有硬币和纸巾。',
        ],
      },
      {
        at: [2.62, -3.1, 0],
        reach: [2.7, 0.98, -2.42],
        do: ['Pour in the washing liquid', 'Tuang sabun cecair', '倒洗衣液'],
        hold: 1.2,
        ask: {
          q: ['How much washing liquid?', 'Berapa banyak sabun?', '要倒多少洗衣液？'],
          a: [
            ['One small cap', 'Satu penutup kecil', '一小瓶盖'],
            ['Half the bottle', 'Setengah botol', '半瓶'],
            ['Taste it first', 'Rasa dahulu', '先尝一尝'],
          ],
          why: [
            'One cap is enough. It is poison to drink, so only a grown-up opens it at home.',
            'Satu penutup sudah cukup. Ia beracun jika diminum, jadi hanya orang dewasa membukanya di rumah.',
            '一瓶盖就够了。喝了会中毒，所以在家里只有大人才能打开。',
          ],
        },
      },
      {
        at: [2.5, -3.1, 0],
        reach: [2.62, 0.8, -2.64],
        do: ['Press start', 'Tekan mula', '按开始'],
        set: { washer: 1 },
        show: { pile: null },
        why: [
          'Afterwards hang everything up. The sun dries it for free.',
          'Selepas itu jemur semuanya. Matahari mengeringkannya secara percuma.',
          '洗好后晾起来，太阳免费帮你晒干。',
        ],
      },
    ],
  },
  {
    id: 'sort',
    icon: 'recycle',
    name: ['Sort the rubbish', 'Asingkan sampah', '垃圾分类'],
    things: {
      paper: { t: 'box', x: -2.2, y: 0, z: -0.1, size: 0.62, turn: 0.4 },
      jar: { t: 'jar', x: TABLE.x + 0.62, y: TABLE.y, z: TABLE.z + 0.14 },
      bottle: { t: 'bottle', x: TABLE.x + 0.66, y: TABLE.y, z: TABLE.z - 0.14, turn: 1 },
    },
    steps: [
      {
        at: [-1.75, -0.1, W],
        reach: [-2.12, 0.2, -0.1],
        low: true,
        do: ['Pick up the cardboard box', 'Kutip kotak kadbod', '捡起纸箱'],
        take: 'paper',
      },
      {
        at: [0.08, -2.42, E],
        reach: [0.52, 0.62, -2.42],
        do: ['Throw it into the right bin', 'Buang ke tong yang betul', '丢进正确的垃圾桶'],
        ask: {
          q: ['Cardboard: which bin?', 'Kadbod: tong mana?', '纸箱放进哪个桶？'],
          a: [
            ['Blue: paper', 'Biru: kertas', '蓝色：纸'],
            ['Brown: glass', 'Coklat: kaca', '棕色：玻璃'],
            ['Orange: plastic and metal', 'Jingga: plastik dan logam', '橙色：塑料和金属'],
          ],
          why: [
            'Blue is for paper and cardboard. Fold the box flat first.',
            'Biru untuk kertas dan kadbod. Leperkan kotak dahulu.',
            '蓝色桶放纸和纸板。先把箱子压平。',
          ],
        },
        put: { id: 'paper', at: { t: 'box', x: 0.66, y: -3, z: -2.42 } },
      },
      {
        at: PLACE,
        reach: [TABLE.x + 0.74, TABLE.y + 0.08, TABLE.z + 0.12],
        do: ['Take the glass jar', 'Ambil balang kaca', '拿玻璃瓶'],
        take: 'jar',
        why: ['Rinse it, and carry it carefully.', 'Bilas dan bawa dengan berhati-hati.', '冲干净，小心地拿。'],
      },
      {
        at: [0.08, -2.12, E],
        reach: [0.52, 0.62, -2.1],
        do: ['Throw it into the right bin', 'Buang ke tong yang betul', '丢进正确的垃圾桶'],
        ask: {
          q: ['A glass jar: which bin?', 'Balang kaca: tong mana?', '玻璃瓶放进哪个桶？'],
          a: [
            ['Brown: glass', 'Coklat: kaca', '棕色：玻璃'],
            ['Blue: paper', 'Biru: kertas', '蓝色：纸'],
            ['Orange: plastic and metal', 'Jingga: plastik dan logam', '橙色：塑料和金属'],
          ],
          why: [
            'Brown is for glass. If glass is broken, call a grown-up.',
            'Coklat untuk kaca. Jika kaca pecah, panggil orang dewasa.',
            '棕色桶放玻璃。玻璃碎了要叫大人。',
          ],
        },
        put: { id: 'jar', at: { t: 'jar', x: 0.66, y: -3, z: -2.06 } },
      },
      {
        at: PLACE,
        reach: [TABLE.x + 0.76, TABLE.y + 0.12, TABLE.z - 0.12],
        do: ['Take the plastic bottle', 'Ambil botol plastik', '拿塑料瓶'],
        take: 'bottle',
      },
      {
        at: [0.08, -1.92, E],
        reach: [0.52, 0.62, -1.88],
        do: ['Throw it into the right bin', 'Buang ke tong yang betul', '丢进正确的垃圾桶'],
        ask: {
          q: ['A plastic bottle: which bin?', 'Botol plastik: tong mana?', '塑料瓶放进哪个桶？'],
          a: [
            ['Orange: plastic and metal', 'Jingga: plastik dan logam', '橙色：塑料和金属'],
            ['Brown: glass', 'Coklat: kaca', '棕色：玻璃'],
            ['Blue: paper', 'Biru: kertas', '蓝色：纸'],
          ],
          why: [
            'Orange is for plastic and cans. New things are made from them.',
            'Jingga untuk plastik dan tin. Barang baharu dibuat daripadanya.',
            '橙色桶放塑料和罐子，可以做成新的东西。',
          ],
        },
        put: { id: 'bottle', at: { t: 'bottle', x: 0.66, y: -3, z: -1.86 } },
      },
    ],
  },
  {
    id: 'bag',
    icon: 'school',
    name: ['Pack your school bag', 'Kemas beg sekolah', '收拾书包'],
    things: {
      bag: { t: 'bag', x: 4.02, y: 0.735, z: -1.42, turn: -1.2 },
      books: { t: 'books', x: 2.6, y: 0.99, z: -1.5, size: 0.9 },
      drink: { t: 'bottle', x: 4.6, y: 0.735, z: -1.32, size: 0.85, tint: [0.5, 0.9, 1.2] },
    },
    steps: [
      {
        at: [2.6, -0.86, N],
        reach: [2.6, 1.08, -1.3],
        do: ['Take the books for tomorrow', 'Ambil buku untuk esok', '拿明天要用的书'],
        take: 'books',
        ask: {
          q: ['How do you know what you need tomorrow?', 'Bagaimana kamu tahu apa yang diperlukan esok?', '怎么知道明天要带什么？'],
          a: [
            ['I look at the timetable', 'Saya lihat jadual waktu', '看课程表'],
            ['I take all my books', 'Saya bawa semua buku', '把所有书都带上'],
            ['I guess', 'Saya teka', '猜一猜'],
          ],
          why: [
            'The timetable tells you. A bag that is too heavy hurts your back.',
            'Jadual waktu memberitahu kamu. Beg yang terlalu berat menyakitkan belakang.',
            '课程表会告诉你。书包太重会伤背。',
          ],
        },
      },
      {
        at: [3.52, -1.32, E],
        reach: [3.98, 0.98, -1.42],
        do: ['Put them into the bag', 'Masukkan ke dalam beg', '放进书包'],
        put: { id: 'books', at: { t: 'books', x: 4.05, y: -3, z: -1.42 } },
        why: ['Heavy books go close to your back.', 'Buku berat diletak dekat dengan belakang.', '重的书放在靠背的一边。'],
      },
      {
        at: [3.6, -1.1, E],
        reach: [4.1, 0.86, -1.24],
        do: ['Add the water bottle', 'Masukkan botol air', '放水瓶'],
        ask: {
          q: ['What else goes in?', 'Apa lagi yang dimasukkan?', '还要放什么？'],
          a: [
            ['Water bottle and pencil case', 'Botol air dan kotak pensel', '水瓶和铅笔盒'],
            ['The football', 'Bola sepak', '足球'],
            ['The television remote', 'Alat kawalan televisyen', '电视遥控器'],
          ],
          why: [
            'You need something to drink and something to write with.',
            'Kamu perlu minuman dan alat menulis.',
            '你需要喝水，也需要写字的笔。',
          ],
        },
        show: { drink: { t: 'bottle', x: 4.24, y: 0.76, z: -1.32, size: 0.85, tint: [0.5, 0.9, 1.2] } },
      },
      {
        at: [3.52, -1.32, E],
        reach: [3.96, 1.0, -1.42],
        do: ['Take the bag', 'Ambil beg', '拿起书包'],
        take: 'bag',
        show: { drink: null },
      },
      {
        at: [0.32, 4.0, E],
        reach: [0.62, 0.3, 4.0],
        low: true,
        do: ['Put it beside the door', 'Letak di sebelah pintu', '放在门边'],
        put: { id: 'bag', at: { t: 'bag', x: 0.68, y: 0, z: 3.95, turn: W } },
        why: ['Packed in the evening, the morning is calm.', 'Dikemas pada waktu malam, pagi jadi tenang.', '晚上收拾好，早上就不慌张。'],
      },
    ],
  },
  {
    id: 'door',
    icon: 'home',
    name: ['Somebody knocks', 'Ada orang mengetuk', '有人敲门'],
    things: {},
    steps: [
      {
        at: [0, 4.3, 0],
        reach: null,
        do: ['Go to the door', 'Pergi ke pintu', '走到门边'],
        ask: {
          q: ['Somebody knocks. What do you do?', 'Ada orang mengetuk. Apa kamu buat?', '有人敲门，你怎么做？'],
          a: [
            ['Keep it shut and ask: who is it?', 'Biarkan tertutup dan tanya: siapa?', '不开门，先问：是谁？'],
            ['Open at once', 'Buka terus', '马上开门'],
            ['Hide and cry', 'Sembunyi dan menangis', '躲起来哭'],
          ],
          why: [
            'Through a shut door you can ask safely.',
            'Kamu boleh bertanya dengan selamat melalui pintu yang tertutup.',
            '隔着关好的门问，才安全。',
          ],
        },
      },
      {
        at: [0, 4.3, 0],
        reach: null,
        do: ['Answer the voice', 'Jawab suara itu', '回答门外的人'],
        ask: {
          q: [
            'A man you do not know says: “I have a present for you, open the door.”',
            'Seorang lelaki yang kamu tidak kenal berkata: “Saya ada hadiah, buka pintu.”',
            '一个不认识的人说：“我有礼物给你，开门吧。”',
          ],
          a: [
            ['“Please wait.” Then I call a grown-up', '“Tolong tunggu.” Kemudian saya panggil orang dewasa', '“请等一下。”然后叫大人'],
            ['I let him in', 'Saya benarkan dia masuk', '让他进来'],
            ['“I am alone at home”', '“Saya seorang diri di rumah”', '“我一个人在家”'],
          ],
          why: [
            'Never say that you are alone, and never open for a stranger, even with a present.',
            'Jangan beritahu kamu seorang diri, dan jangan buka pintu untuk orang tidak dikenali walaupun ada hadiah.',
            '不要说自己一个人在家，也不要给陌生人开门，就算他有礼物。',
          ],
        },
      },
      {
        at: [-0.28, -3.3, E],
        reach: null,
        with: 'grandma',
        do: ['Fetch Grandma', 'Panggil Nenek', '去叫外婆'],
        why: [
          'Well done. A grown-up decides who comes in.',
          'Bagus. Orang dewasa yang menentukan siapa boleh masuk.',
          '做得好。让大人决定谁可以进来。',
        ],
      },
      {
        at: [-0.28, -3.3, E],
        reach: null,
        do: ['What if no grown-up is there?', 'Bagaimana jika tiada orang dewasa?', '如果没有大人在家呢？'],
        ask: {
          q: ['No grown-up is at home. What now?', 'Tiada orang dewasa di rumah. Apa sekarang?', '家里没有大人，怎么办？'],
          a: [
            ['Keep it shut and phone the family', 'Biarkan tertutup dan telefon keluarga', '不开门，打电话给家人'],
            ['Open just a little', 'Buka sedikit sahaja', '只开一点点'],
            ['Go outside to talk', 'Keluar untuk bercakap', '出去说话'],
          ],
          why: ['If somebody will not go away, call 999.', 'Jika orang itu tidak mahu pergi, telefon 999.', '如果那个人不肯走，就打999。'],
        },
      },
    ],
  },
  {
    id: 'fire',
    icon: 'fire',
    name: ['Fire! What now?', 'Kebakaran! Apa sekarang?', '着火了怎么办'],
    things: {},
    steps: [
      {
        at: [0.1, 0.6, N],
        reach: null,
        set: { smoke: 1 },
        do: ['Smoke! Warn everybody', 'Asap! Beri amaran', '有烟！提醒大家'],
        ask: {
          q: ['You see smoke in the kitchen. What do you do?', 'Kamu nampak asap di dapur. Apa kamu buat?', '你看到厨房冒烟，怎么做？'],
          a: [
            ['Shout “Fire!” and go out', 'Jerit “Api!” dan keluar', '大喊“着火了！”，马上出去'],
            ['Hide under the bed', 'Sembunyi di bawah katil', '躲到床底下'],
            ['Fetch my toys first', 'Ambil mainan dahulu', '先去拿玩具'],
          ],
          why: [
            'Everybody has to hear it. Toys can be bought again, you cannot.',
            'Semua orang mesti dengar. Mainan boleh dibeli semula, kamu tidak.',
            '要让每个人都听到。玩具可以再买，你只有一个。',
          ],
        },
      },
      {
        at: [0, 3.9, 0],
        reach: null,
        low: true,
        do: ['Stay low and go to the door', 'Tunduk dan pergi ke pintu', '弯下腰，走向大门'],
        hold: 0.8,
        why: [
          'Smoke rises. Near the floor the air is better.',
          'Asap naik ke atas. Udara dekat lantai lebih baik.',
          '烟往上升，靠近地面的空气比较好。',
        ],
      },
      {
        at: [0, DEEP / 2 + 7.4, N],
        reach: null,
        do: ['Go out to the garden gate', 'Keluar ke pintu pagar', '走到院子门口'],
        why: [
          'Wait where all can see you, far from the house.',
          'Tunggu di tempat semua boleh nampak, jauh dari rumah.',
          '在大家看得到、离房子远的地方等。',
        ],
      },
      {
        at: [0, DEEP / 2 + 7.4, N],
        reach: 'mouth',
        hold: 1.4,
        do: ['Phone for help', 'Telefon minta bantuan', '打电话求救'],
        ask: {
          q: ['Which number do you call in Malaysia?', 'Nombor apa yang dihubungi di Malaysia?', '在马来西亚要打什么号码？'],
          a: [
            ['999', '999', '999'],
            ['123', '123', '123'],
            ['My own number', 'Nombor saya sendiri', '自己的号码'],
          ],
          why: [
            '999 is for fire, police and ambulance. Only call it when it is real.',
            '999 untuk bomba, polis dan ambulans. Hubungi hanya apabila benar.',
            '999可以叫消防、警察和救护车。只有真的出事才能打。',
          ],
        },
      },
      {
        at: [0, DEEP / 2 + 7.4, N],
        reach: 'mouth',
        hold: 1.4,
        do: ['Tell them what they need', 'Beritahu apa yang mereka perlu', '告诉他们重要的事'],
        ask: {
          q: ['What do you say on the phone?', 'Apa yang kamu cakap di telefon?', '电话里要说什么？'],
          a: [
            ['My name, the address, what happened', 'Nama saya, alamat, apa yang berlaku', '我的名字、地址、发生了什么'],
            ['Nothing, I hang up', 'Tiada apa-apa, saya letak telefon', '什么都不说，挂掉'],
            ['A joke', 'Satu jenaka', '讲个笑话'],
          ],
          why: [
            'Without the address the fire engine cannot find you. Learn yours by heart.',
            'Tanpa alamat, bomba tidak dapat mencari kamu. Hafal alamat rumah kamu.',
            '没有地址，消防车找不到你。把家里的地址背下来。',
          ],
        },
      },
      {
        at: [0, DEEP / 2 + 7.4, N],
        reach: null,
        set: { smoke: 0 },
        do: ['Wait for the firefighters', 'Tunggu ahli bomba', '等消防员来'],
        ask: {
          q: ['Your bag is still inside. Do you fetch it?', 'Beg kamu masih di dalam. Kamu ambil?', '书包还在里面，要去拿吗？'],
          a: [
            ['No, never go back in', 'Tidak, jangan masuk semula', '不，绝对不回去'],
            ['Yes, very quickly', 'Ya, cepat-cepat', '去，很快地拿'],
            ['Only through the window', 'Hanya melalui tingkap', '从窗户爬进去'],
          ],
          why: [
            'Whoever is outside stays outside until the firefighters say it is safe.',
            'Sesiapa yang sudah keluar kekal di luar sehingga bomba kata selamat.',
            '出来了就留在外面，等消防员说安全才行。',
          ],
        },
      },
    ],
  },
  {
    id: 'cut',
    icon: 'heart',
    name: ['A small cut', 'Luka kecil', '小伤口'],
    things: { plaster: { t: 'plaster', x: 2.62, y: 1.27, z: -1.42 } },
    steps: [
      {
        at: BASIN,
        reach: TAP,
        set: { tap: 1 },
        hold: 2.4,
        both: true,
        rub: 0.02,
        fx: 'water',
        do: ['Hold it under clean water', 'Bilas dengan air bersih', '用清水冲洗'],
        ask: {
          q: ['You cut your finger a little. What first?', 'Jari kamu terluka sedikit. Apa dahulu?', '手指割破了一点，先做什么？'],
          a: [
            ['Wash it with clean water', 'Basuh dengan air bersih', '用清水冲洗'],
            ['Put it in my mouth', 'Masukkan ke dalam mulut', '放进嘴里'],
            ['Hide it', 'Sorokkan', '藏起来'],
          ],
          why: [
            'Water washes the dirt out. A mouth is full of germs.',
            'Air membuang kotoran. Mulut penuh dengan kuman.',
            '水能冲走脏东西，嘴里有很多细菌。',
          ],
        },
      },
      { at: BASIN, reach: TAP, set: { tap: 0 }, do: ['Turn the tap off', 'Tutup paip', '关上水龙头'] },
      {
        at: [1.52, -4.3, W],
        reach: [1.13, 0.95, -4.3],
        hold: 2.4,
        both: true,
        do: ['Press a clean cloth on it', 'Tekan dengan kain bersih', '用干净的布按住'],
        why: [
          'Press for a few minutes and hold the hand up. Then the bleeding stops.',
          'Tekan beberapa minit dan angkat tangan. Pendarahan akan berhenti.',
          '按几分钟，把手举高，血就会止住。',
        ],
      },
      {
        at: [2.6, -0.86, N],
        reach: [2.6, 1.3, -1.36],
        do: ['Take a plaster from the first aid shelf', 'Ambil plaster dari rak pertolongan cemas', '从急救架上拿创可贴'],
        take: 'plaster',
      },
      {
        at: [2.6, -0.86, N],
        reach: null,
        hold: 1.4,
        both: true,
        do: ['Stick it on', 'Tampalkan', '贴上'],
        put: { id: 'plaster', at: { t: 'plaster', x: 2.6, y: -3, z: -1.4 } },
        why: [
          'The soft part goes on the cut. Do not touch it with your fingers.',
          'Bahagian lembut diletak pada luka. Jangan sentuh dengan jari.',
          '软的部分贴住伤口，不要用手指碰它。',
        ],
      },
      {
        at: [-0.28, -3.3, E],
        reach: null,
        with: 'grandma',
        do: ['Tell Grandma', 'Beritahu Nenek', '告诉外婆'],
        ask: {
          q: ['When do you need a doctor?', 'Bila kamu perlu berjumpa doktor?', '什么时候要看医生？'],
          a: [
            ['When it is deep or does not stop bleeding', 'Apabila luka dalam atau darah tidak berhenti', '伤口很深，或者血止不住'],
            ['Never', 'Tidak pernah', '从来不用'],
            ['Only on Mondays', 'Hari Isnin sahaja', '只有星期一'],
          ],
          why: [
            'A deep cut needs a doctor at once. Always tell a grown-up.',
            'Luka dalam perlu doktor segera. Sentiasa beritahu orang dewasa.',
            '伤口深要马上看医生。一定要告诉大人。',
          ],
        },
      },
    ],
  },
  {
    id: 'save',
    icon: 'bulb',
    name: ['Save water and power', 'Jimat air dan elektrik', '节约水电'],
    things: { can: { t: 'can2', x: -2.75, y: 0, z: 4.62, turn: 0.6 } },
    steps: [
      {
        at: BASIN,
        reach: TAP,
        set: { tap: 0, lamp: 1 },
        do: ['Shut the dripping tap', 'Tutup paip yang menitis', '关紧滴水的水龙头'],
        why: [
          'One drop a second makes a bucket full in a day.',
          'Setitik sesaat menjadi sebaldi dalam sehari.',
          '一秒一滴，一天就是一桶水。',
        ],
      },
      {
        at: [0.5, 2.62, E],
        reach: [0.86, 1.05, 2.62],
        do: ['Press the light switch', 'Tekan suis lampu', '按电灯开关'],
        set: { lamp: 0 },
        ask: {
          q: ['It is bright outside. Do you need the lamp?', 'Di luar cerah. Perlukah lampu?', '外面很亮，需要开灯吗？'],
          a: [
            ['No, I switch it off', 'Tidak, saya tutup', '不需要，关掉'],
            ['Yes, all lamps', 'Ya, semua lampu', '需要，全部打开'],
            ['Only when nobody is in the room', 'Hanya apabila tiada orang di bilik', '没有人在房间时才开'],
          ],
          why: [
            'Daylight costs nothing. The last one out switches the lamp off.',
            'Cahaya siang percuma. Orang terakhir keluar tutup lampu.',
            '白天的光不用钱。最后离开的人要关灯。',
          ],
        },
      },
      {
        at: [-2.75, 4.12, 0],
        reach: [-2.72, 0.2, 4.55],
        low: true,
        do: ['Take the watering can', 'Ambil bekas siram', '拿浇水壶'],
        take: 'can',
        why: ['It is filled with water from washing the rice.', 'Ia diisi dengan air basuhan beras.', '里面装的是洗米水。'],
      },
      {
        at: [-2.2, 3.98, 0],
        reach: [-2.2, 0.72, 4.34],
        do: ['Water the plant', 'Siram pokok', '给植物浇水'],
        hold: 2.2,
        rub: 0.02,
        fx: 'water',
        why: [
          'Water that was used for rice or fruit is still good for plants.',
          'Air yang diguna untuk beras atau buah masih baik untuk pokok.',
          '洗过米和水果的水，还可以浇花。',
        ],
      },
      {
        at: [-2.75, 4.12, 0],
        reach: [-2.72, 0.2, 4.5],
        low: true,
        do: ['Put the can back', 'Letak semula bekas siram', '把水壶放回去'],
        put: { id: 'can', at: { t: 'can2', x: -2.75, y: 0, z: 4.62, turn: 0.6 } },
      },
    ],
  },
];
export const skill = (id: string): Skill | undefined => SKILLS.find(s => s.id === id);

/** One go at a skill: which step is next, and which questions were wrong before they were right. */
export class Run {
  i = 0;
  readonly wrong = new Set<number>();
  constructor(readonly skill: Skill) {}
  get step(): Step | null {
    return this.skill.steps[this.i] ?? null;
  }
  get asked(): number {
    return this.skill.steps.filter(s => s.ask).length;
  }
  get right(): number {
    return this.asked - this.wrong.size;
  }
  miss(): void {
    this.wrong.add(this.i);
  }
  next(): void {
    this.i++;
  }
  get stars(): number {
    return this.wrong.size === 0 ? 3 : this.wrong.size === 1 ? 2 : 1;
  }
}
