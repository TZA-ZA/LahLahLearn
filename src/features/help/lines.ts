/* What the "?" at the top tells a child about a page: one to three short sentences, each with a picture sign. */
import type { Line } from '../kit/voice';

type T3 = readonly [string, string, string];
export interface Help {
  name: T3;
  lines: [icon: string, text: T3][];
}
const h = (name: T3, ...lines: [string, T3][]): Help => ({ name, lines });

export const HELP: Record<string, Help> = {
  home: h(
    ['Your page', 'Halaman kamu', '你的主页'],
    ['book', ['The big picture is your lesson for today.', 'Gambar besar ialah pelajaran kamu hari ini.', '大图画就是你今天的课。']],
    [
      'play',
      ['Then you choose what to play or make.', 'Kemudian, kamu pilih permainan atau aktiviti.', '然后你来选，玩一玩，或者做点东西。'],
    ],
    ['heart', ['Do you need a rest? Press the heart.', 'Kamu perlu berehat? Tekan hati.', '想休息吗？按爱心。']],
  ),
  class: h(
    ['My class', 'Kelas saya', '我的班级'],
    [
      'play',
      [
        'Press the picture with the green arrow. It is your next lesson.',
        'Tekan gambar yang ada anak panah hijau. Itu pelajaran kamu yang seterusnya.',
        '按有绿色箭头的图画，那是你的下一课。',
      ],
    ],
    ['unlock', ['The other lessons open one by one.', 'Pelajaran lain dibuka satu demi satu.', '其他的课会一课一课打开。']],
    ['refresh', ['You can do a lesson again.', 'Kamu boleh ulang pelajaran.', '上过的课可以再上。']],
  ),
  stories: h(
    ['Stories', 'Cerita', '故事'],
    ['hand', ['Choose a picture.', 'Pilih satu gambar.', '选一张图画。']],
    ['vol', ['Pip reads and the pictures move.', 'Pip membaca dan gambar bergerak.', 'Pip读故事，图画会动。']],
    ['arrow', ['Press the green arrow for the next page.', 'Tekan anak panah hijau untuk halaman seterusnya.', '按绿色箭头翻到下一页。']],
  ),
  moves: h(
    ['Move', 'Bergerak', '动一动'],
    [
      'hand',
      [
        'Choose a picture. A friend shows you how.',
        'Pilih satu gambar. Seorang kawan akan tunjukkan caranya.',
        '选一张图画，小伙伴会做给你看。',
      ],
    ],
    ['leaf', ['Do the same. Slow is fine.', 'Buat perkara yang sama. Perlahan pun boleh.', '跟着做，慢慢来也可以。']],
    ['pause', ['You can stop at any time.', 'Kamu boleh berhenti bila-bila masa.', '随时都可以停。']],
  ),
  draw: h(
    ['Draw', 'Lukis', '画画'],
    [
      'pen',
      ['Take white paper, or a picture to colour.', 'Ambil kertas putih, atau gambar untuk diwarnakan.', '用白纸画，或者给图画涂颜色。'],
    ],
    ['check', ['Press the green tick when you are done.', 'Tekan tanda hijau apabila kamu siap.', '画好了就按绿色的勾。']],
  ),
  write: h(
    ['Write letters', 'Tulis huruf', '写字母'],
    ['abc', ['Choose a letter.', 'Pilih satu huruf.', '选一个字母。']],
    ['hand', ['Move the ball along the line.', 'Gerakkan bola mengikut garisan.', '让小球沿着线走。']],
    ['pen', ['Then write the letter alone.', 'Kemudian, tulis huruf itu sendiri.', '然后自己写一次。']],
  ),
  life: h(
    ['Daily life', 'Kehidupan harian', '日常生活'],
    ['hand', ['Choose what you want to do.', 'Pilih apa yang kamu mahu buat.', '选你想做的事。']],
    ['check', ['Do one step. Then press the green tick.', 'Buat satu langkah. Kemudian, tekan tanda hijau.', '做完一步，就按绿色的勾。']],
  ),
  talk: h(
    ['Let us talk', 'Mari berbual', '我们来聊天'],
    ['hand', ['Choose a talk.', 'Pilih satu perbualan.', '选一段对话。']],
    [
      'chat',
      [
        'Kai says something. Choose what you would say.',
        'Kai berkata sesuatu. Pilih apa yang kamu mahu kata.',
        'Kai说一句话，选你想说的话。',
      ],
    ],
  ),
  games: h(
    ['3D games', 'Permainan 3D', '3D游戏'],
    ['game', ['Choose a game.', 'Pilih satu permainan.', '选一个游戏。']],
    ['leaf', ['There is no clock. Take your time.', 'Tiada had masa. Ambil masa kamu.', '不限时间，慢慢玩。']],
    ['bulb', ['A wrong answer is fine. Pip helps you.', 'Jawapan salah pun tidak apa. Pip akan bantu.', '答错也没关系，Pip会帮你。']],
  ),
  signs: h(
    ['Hand signs', 'Bahasa isyarat', '手语'],
    ['hand', ['Choose a sign language at the top.', 'Pilih bahasa isyarat di bahagian atas.', '在上面选一种手语。']],
    [
      'play',
      ['Tap a picture. You see the sign slowly.', 'Tekan satu gambar. Kamu nampak isyarat dengan perlahan.', '点一张图画，慢慢看手势。'],
    ],
    ['refresh', ['Copy it with your own hands.', 'Tiru dengan tangan kamu sendiri.', '用自己的手跟着做。']],
  ),
  world: h(
    ['Our world', 'Dunia kita', '我们的世界'],
    ['hand', ['Choose a picture.', 'Pilih satu gambar.', '选一张图画。']],
    ['vol', ['Pip reads four cards to you.', 'Pip membaca empat kad untuk kamu.', 'Pip给你读四张卡片。']],
    ['star', ['Then there are a few questions.', 'Kemudian, ada beberapa soalan.', '然后有几个小问题。']],
  ),
  fame: h(
    ['Hall of Fame', 'Dewan Kemasyhuran', '荣誉榜'],
    ['star', ['You get stars for lessons and games.', 'Kamu dapat bintang untuk pelajaran dan permainan.', '上课和玩游戏都能得到星星。']],
    ['calendar', ['A new list starts every month.', 'Senarai baharu bermula setiap bulan.', '每个月都会重新开始。']],
  ),
  dress: h(
    ['Dress up', 'Berpakaian', '换装'],
    [
      'shirt',
      [
        'Tap something to put it on. Tap it again to take it off.',
        'Tekan sesuatu untuk memakainya. Tekan sekali lagi untuk menanggalkannya.',
        '点一下就穿上，再点一下就脱下。',
      ],
    ],
    ['star', ['Some things cost stars.', 'Ada barang yang memerlukan bintang.', '有些东西要用星星换。']],
  ),
  clips: h(
    ['Clips', 'Klip', '短片'],
    ['play', ['Press Start. There are six short clips.', 'Tekan Mula. Ada enam klip pendek.', '按开始，有六个短片。']],
    ['pause', ['Then it is time to do something else.', 'Selepas itu, tiba masa untuk buat perkara lain.', '看完以后，就去做别的事吧。']],
  ),
  friends: h(
    ['Play together', 'Main bersama', '一起玩'],
    [
      'users',
      [
        'Play with a friend, with somebody next to you, or with the computer.',
        'Main dengan kawan, dengan orang di sebelah kamu, atau dengan komputer.',
        '和朋友玩，和身边的人玩，或者和电脑玩。',
      ],
    ],
    ['lock', ['A grown-up adds your friends.', 'Orang dewasa yang menambah kawan kamu.', '由大人帮你加朋友。']],
  ),
  challenge: h(
    ['World challenge', 'Cabaran dunia', '世界挑战'],
    [
      'globe',
      [
        'Children in other countries get the same ten questions.',
        'Kanak-kanak di negara lain dapat sepuluh soalan yang sama.',
        '其他国家的小朋友也做同样的十道题。',
      ],
    ],
    ['leaf', ['There is no clock.', 'Tiada had masa.', '不限时间。']],
    ['trophy', ['Everybody who finishes gets a ribbon.', 'Semua yang selesai mendapat reben.', '做完的小朋友都有一条缎带。']],
  ),
};

const PAGE: Record<string, string> = {
  dashboard: 'home',
  signs: 'signs',
  together: 'fame',
  wardrobe: 'dress',
  clips: 'clips',
  friends: 'friends',
  challenge: 'challenge',
};
const LEARN: [RegExp, string][] = [
  [/^$/, 'class'],
  [/^make-story/, 'stories'],
  [/^make-(act|dance|move)/, 'moves'],
  [/^make-draw/, 'draw'],
  [/^make-write/, 'write'],
  [/^grow-life/, 'life'],
  [/^grow-talk/, 'talk'],
];
/** Which help belongs to an address, or '' when the page explains itself. */
export function helpFor(route: string, arg: string): string {
  if (route === 'learn') return LEARN.find(([r]) => r.test(arg))?.[1] ?? '';
  if (route === 'explore') return !arg || arg.startsWith('sec-') ? 'games' : '';
  if (route === 'world') return arg ? '' : 'world';
  return PAGE[route] ?? '';
}
export const spokenHelp = (key: string): Line[] => HELP[key]?.lines.map(x => x[1]) ?? [];
