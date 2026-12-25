/* Daily routines, small talks and "all about me". Every step has a picture made in the studio (tools/studio).
   Texts are [English, Bahasa Melayu, Chinese]. */
import type { T3 } from '../lesson/types';

export interface Step {
  /** a picture in assets/scenes */
  pic: string;
  text: T3;
  /** how long to keep going, in seconds */
  secs?: number;
}
export interface Routine {
  id: string;
  name: T3;
  pic: string;
  steps: Step[];
}
const st = (pic: string, en: string, ms: string, zh: string, secs?: number): Step => ({ pic, text: [en, ms, zh], secs });

const BRUSH = st('brush', 'Brush my teeth.', 'Gosok gigi.', '刷牙。'),
  THANKS = st('thanks', 'Say "Thank you".', 'Ucap "Terima kasih".', '说“谢谢”。');

export const ROUTINES: { name: T3; list: Routine[] }[] = [
  {
    name: ['Morning and evening', 'Pagi dan malam', '早上和晚上'],
    list: [
      {
        id: 'morning',
        name: ['Good morning', 'Selamat pagi', '早上好'],
        pic: 'wake',
        steps: [
          st('wake', 'Get out of bed.', 'Bangun dari katil.', '起床。'),
          st('toilet', 'Go to the toilet.', 'Pergi ke tandas.', '上厕所。'),
          BRUSH,
          st('face', 'Wash my face.', 'Basuh muka.', '洗脸。'),
          st('dressing', 'Get dressed.', 'Pakai baju.', '穿衣服。'),
          st('eat', 'Eat breakfast.', 'Makan sarapan.', '吃早餐。'),
        ],
      },
      {
        id: 'dress',
        name: ['Getting dressed', 'Berpakaian', '穿衣服'],
        pic: 'dressing',
        steps: [
          st('pants', 'Put on my underwear.', 'Pakai seluar dalam.', '穿上内裤。'),
          st('shirt', 'Put on my shirt.', 'Pakai baju.', '穿上上衣。'),
          st('trousers', 'Put on my trousers.', 'Pakai seluar.', '穿上裤子。'),
          st('socks', 'Put on my socks.', 'Pakai stokin.', '穿上袜子。'),
          st('shoes', 'Put on my shoes.', 'Pakai kasut.', '穿上鞋子。'),
          st('mirror', 'Look in the mirror.', 'Tengok cermin.', '照照镜子。'),
        ],
      },
      {
        id: 'eat',
        name: ['Mealtime', 'Waktu makan', '吃饭时间'],
        pic: 'eat',
        steps: [
          st('wash', 'Wash my hands.', 'Basuh tangan.', '洗手。'),
          st('sit', 'Sit at the table.', 'Duduk di meja.', '坐到桌子前。'),
          st('eat', 'Eat slowly with my spoon.', 'Makan perlahan-lahan dengan sudu.', '用勺子慢慢吃。'),
          st('drink', 'Drink some water.', 'Minum air.', '喝点水。'),
          THANKS,
          st('plate', 'Put my plate in the sink.', 'Letak pinggan di dalam singki.', '把盘子放进水槽。'),
        ],
      },
      {
        id: 'bed',
        name: ['Bedtime', 'Waktu tidur', '睡觉时间'],
        pic: 'sleep',
        steps: [
          st('bath', 'Have a bath.', 'Mandi.', '洗澡。'),
          st('pyjamas', 'Put on my pyjamas.', 'Pakai baju tidur.', '穿上睡衣。'),
          BRUSH,
          st('story', 'Read a story.', 'Baca cerita.', '看故事书。'),
          st('lampoff', 'Turn off the light.', 'Tutup lampu.', '关灯。'),
          st('sleep', 'Sleep well.', 'Tidur lena.', '睡个好觉。'),
        ],
      },
    ],
  },
  {
    name: ['Clean and tidy', 'Bersih dan kemas', '干净整齐'],
    list: [
      {
        id: 'teeth',
        name: ['Brushing teeth', 'Gosok gigi', '刷牙'],
        pic: 'brush',
        steps: [
          st('paste', 'Put a little toothpaste on the brush.', 'Letak sedikit ubat gigi pada berus.', '在牙刷上挤一点牙膏。'),
          st('front', 'Brush the front teeth.', 'Gosok gigi depan.', '刷前面的牙齿。', 45),
          st('back', 'Brush the back teeth.', 'Gosok gigi belakang.', '刷后面的牙齿。', 60),
          st('tongue', 'Brush my tongue.', 'Gosok lidah.', '刷舌头。', 15),
          st('spit', 'Spit the toothpaste out.', 'Ludah ubat gigi.', '把牙膏吐出来。'),
          st('wipe', 'Wipe my mouth.', 'Lap mulut.', '擦擦嘴。'),
        ],
      },
      {
        id: 'hands',
        name: ['Washing hands', 'Basuh tangan', '洗手'],
        pic: 'wash',
        steps: [
          st('tapon', 'Turn on the water. Wet my hands.', 'Buka air. Basahkan tangan.', '打开水，把手弄湿。'),
          st('soap', 'Add soap.', 'Ambil sabun.', '挤一点肥皂。'),
          st('wash', 'Rub my hands for 20 seconds.', 'Gosok tangan selama 20 saat.', '搓手20秒。', 20),
          st('rinsehands', 'Rinse the soap off.', 'Bilas sabun.', '把泡泡冲掉。'),
          st('tapoff', 'Turn off the water.', 'Tutup air.', '关上水。'),
          st('dry', 'Dry my hands.', 'Lap tangan sampai kering.', '把手擦干。'),
        ],
      },
      {
        id: 'tidy',
        name: ['Tidying up', 'Kemas bilik', '收拾房间'],
        pic: 'tidy',
        steps: [
          st('tidy', 'Put my toys in the box.', 'Masukkan mainan ke dalam kotak.', '把玩具放进箱子。'),
          st('shelf', 'Put my books on the shelf.', 'Letak buku di rak.', '把书放回书架。'),
          st('basket', 'Put my clothes in the basket.', 'Masukkan baju ke dalam bakul.', '把衣服放进篮子。'),
          st('bin', 'Put the rubbish in the bin.', 'Buang sampah ke dalam tong.', '把垃圾扔进垃圾桶。'),
          st('clean', 'Look! A clean room.', 'Tengok! Bilik sudah kemas.', '看！房间干净了。'),
        ],
      },
    ],
  },
  {
    name: ['Out and about', 'Di luar rumah', '出门在外'],
    list: [
      {
        id: 'bag',
        name: ['My school bag', 'Beg sekolah saya', '我的书包'],
        pic: 'pack',
        steps: [
          st('books', 'Put in my books.', 'Masukkan buku.', '放进课本。'),
          st('pencils', 'Put in my pencil case.', 'Masukkan kotak pensel.', '放进铅笔盒。'),
          st('lunch', 'Put in my snack.', 'Masukkan bekal.', '放进点心。'),
          st('drinkbottle', 'Put in my water bottle.', 'Masukkan botol air.', '放进水瓶。'),
          st('homework', 'Put in my homework.', 'Masukkan kerja rumah.', '放进作业。'),
          st('pack', 'Close the bag. I am ready!', 'Tutup beg. Saya sudah sedia!', '拉上书包。准备好了！'),
        ],
      },
      {
        id: 'road',
        name: ['Crossing the road', 'Melintas jalan', '过马路'],
        pic: 'road',
        // Malaysia drives on the left, so the first cars come from the right
        steps: [
          st('holdhand', "Hold a grown-up's hand.", 'Pegang tangan orang dewasa.', '牵着大人的手。'),
          st('kerb', 'Stop before the road.', 'Berhenti sebelum jalan.', '在马路边停下来。'),
          st('green', 'Wait for the green person.', 'Tunggu lampu hijau.', '等绿灯亮。'),
          st(
            'lookboth',
            'Look right, then left, then right again.',
            'Lihat kanan, kemudian kiri, kemudian kanan semula.',
            '先看右边，再看左边，再看右边。',
          ),
          st('road', 'Walk. Do not run.', 'Berjalan. Jangan berlari.', '走过去，不要跑。'),
        ],
      },
      {
        id: 'snack',
        name: ['Buying a snack', 'Beli snek', '买点心'],
        pic: 'choose',
        steps: [
          st('coins', 'Hold my money.', 'Pegang duit saya.', '拿好我的钱。'),
          st('choose', 'Choose a snack.', 'Pilih snek.', '选一样点心。'),
          st('line', 'Stand in line.', 'Beratur.', '排队。'),
          st('please', 'Say "Hello! This one, please."', 'Kata "Helo! Yang ini, ya."', '说“你好！我要这个。”'),
          st('pay', 'Give the money.', 'Beri duit.', '把钱给店员。'),
          THANKS,
        ],
      },
      {
        id: 'help',
        name: ['Asking for help', 'Minta bantuan', '请人帮忙'],
        pic: 'sayhelp',
        steps: [
          st('breathe', 'Stop and breathe.', 'Berhenti dan tarik nafas.', '停一停，深呼吸。'),
          st('helper', 'Find a grown-up I trust.', 'Cari orang dewasa yang saya percaya.', '找一个我信任的大人。'),
          st('sayhelp', 'Say "Excuse me, I need help."', 'Kata "Maaf, saya perlukan bantuan."', '说“请帮帮我。”'),
          st('tellwrong', 'Say what is wrong.', 'Beritahu apa yang berlaku.', '说说发生了什么事。'),
          THANKS,
        ],
      },
    ],
  },
];
export const routine = (id: string): Routine | undefined => ROUTINES.flatMap(g => g.list).find(r => r.id === id);

/** How a talk goes, step by step. It plays like a routine. */
export const START: Routine = {
  id: 'start',
  name: ['How to start', 'Cara mula berbual', '怎样开始聊天'],
  pic: 't-look',
  steps: [
    st(
      't-look',
      'Look towards the person. A quick look is fine.',
      'Pandang ke arah orang itu. Sekejap pun boleh.',
      '看向那个人。看一下就可以。',
    ),
    st('t-hi', 'Say hi, or wave.', 'Kata hai, atau lambai tangan.', '说声你好，或者挥挥手。'),
    st('t-name', 'Say your name.', 'Beritahu nama kamu.', '说出你的名字。'),
    st('t-ask', 'Ask one question. "Do you like cats?"', 'Tanya satu soalan. "Kamu suka kucing?"', '问一个问题：“你喜欢小猫吗？”'),
    st('t-listen', 'Listen. Let them finish.', 'Dengar. Biar mereka habis bercakap.', '听一听，让对方说完。'),
    st('t-fav', 'Say one thing you like.', 'Beritahu satu perkara yang kamu suka.', '说一样你喜欢的东西。'),
    st('t-bye', 'Say goodbye.', 'Ucap selamat tinggal.', '说声再见。'),
  ],
};

export type Mood = 'happy' | 'excited' | 'sad' | 'worried' | 'lonely' | 'angry' | 'frustrated' | 'tired';
export interface Reply {
  text: T3;
  /** something the child does, not something said */
  does?: boolean;
  ok?: boolean;
  why: T3;
  /** how Kai feels about it */
  mood: Mood;
}
export interface Turn {
  /** what Kai says, or what is happening */
  kai: T3;
  tells?: boolean;
  replies: [Reply, Reply, Reply];
}
export interface Talk {
  id: string;
  name: T3;
  pic: string;
  turns: Turn[];
}
type Say = [T3, T3, Mood?];
const yes = ([text, why]: Say, does = false): Reply => ({ text, why, ok: true, does, mood: 'excited' });
const no = ([text, why, mood = 'sad']: Say, does = false): Reply => ({ text, why, does, mood });

/** {me} is the child's name, {int} something the child loves. */
export const TALKS: Talk[] = [
  {
    id: 'hi',
    name: ['Saying hello', 'Beri salam', '打招呼'],
    pic: 't-hi',
    turns: [
      {
        kai: ['Hi! I am Kai.', 'Hai! Saya Kai.', '你好！我叫Kai。'],
        replies: [
          yes([
            ['Hi, Kai! I am {me}.', 'Hai, Kai! Saya {me}.', '你好，Kai！我叫{me}。'],
            ['A friendly hello!', 'Salam yang mesra!', '真友好的招呼！'],
          ]),
          yes(
            [
              ['I wave.', 'Saya lambai tangan.', '我挥挥手。'],
              ['A wave says hello too.', 'Lambaian juga bermaksud hai.', '挥手也是在打招呼。'],
            ],
            true,
          ),
          no([
            ['Go away.', 'Pergi sana.', '走开。'],
            [
              'That can hurt Kai. Try a kind hello.',
              'Itu boleh buat Kai sedih. Cuba salam yang baik.',
              '这会让Kai难过。试着友好地打招呼。',
            ],
          ]),
        ],
      },
      {
        kai: ['Do you like the playground?', 'Kamu suka taman permainan?', '你喜欢游乐场吗？'],
        replies: [
          yes([
            ['Yes! I like the slide. Do you?', 'Ya! Saya suka papan gelongsor. Kamu?', '喜欢！我喜欢滑梯。你呢？'],
            ['You answered and asked back. Super!', 'Kamu menjawab dan bertanya semula. Hebat!', '你回答了，还反问了他。真棒！'],
          ]),
          no([
            ['No.', 'Tidak.', '不。'],
            [
              'You can say more. "No, I like the swings."',
              'Kamu boleh tambah. "Tidak, saya suka buaian."',
              '可以多说一点：“不，我喜欢秋千。”',
            ],
            'worried',
          ]),
          no(
            [
              ['I walk away.', 'Saya pergi dari situ.', '我走开了。'],
              [
                'Answer first. Say bye if you need some space.',
                'Jawab dahulu. Kata bye kalau kamu perlukan ruang.',
                '先回答他。想自己待一会儿，就说声再见。',
              ],
              'lonely',
            ],
            true,
          ),
        ],
      },
    ],
  },
  {
    id: 'join',
    name: ['Joining a game', 'Sertai permainan', '加入游戏'],
    pic: 't-join',
    turns: [
      {
        tells: true,
        kai: [
          'Kai plays ball with a friend. You want to play too.',
          'Kai bermain bola dengan kawan. Kamu pun mahu main.',
          'Kai在和朋友玩球。你也想玩。',
        ],
        replies: [
          yes([
            ['Can I play too?', 'Boleh saya main juga?', '我也可以玩吗？'],
            ['Asking is the best way to join.', 'Bertanya ialah cara terbaik untuk sertai.', '问一问，是加入的最好办法。'],
          ]),
          no(
            [
              ['I grab the ball.', 'Saya rampas bola.', '我抢走球。'],
              [
                'Grabbing can upset friends. Ask first.',
                'Merampas boleh buat kawan marah. Tanya dahulu.',
                '抢东西会让朋友不高兴。先问一问。',
              ],
              'angry',
            ],
            true,
          ),
          no(
            [
              ['I stand and stare.', 'Saya berdiri dan tengok sahaja.', '我站着一直看。'],
              [
                'They may not know you want to play. Ask them.',
                'Mereka mungkin tidak tahu kamu mahu main. Tanya mereka.',
                '他们可能不知道你想玩。问问他们。',
              ],
              'worried',
            ],
            true,
          ),
        ],
      },
      {
        kai: ['Sure! You are on my team.', 'Boleh! Kamu dalam pasukan saya.', '当然可以！你和我一队。'],
        replies: [
          yes([
            ['Thank you! What are the rules?', 'Terima kasih! Apa peraturannya?', '谢谢！要怎么玩？'],
            ['Asking about the rules helps everyone.', 'Bertanya tentang peraturan membantu semua orang.', '问清楚规则，大家都玩得开心。'],
          ]),
          no([
            ['I will play my own way.', 'Saya main ikut cara saya.', '我要按我的方法玩。'],
            [
              'Games are more fun when everyone plays by the same rules.',
              'Permainan lebih seronok apabila semua ikut peraturan yang sama.',
              '大家都按一样的规则玩，才更好玩。',
            ],
            'frustrated',
          ]),
          no(
            [
              ['I say nothing.', 'Saya diam.', '我不说话。'],
              ['A thank you feels nice.', 'Ucapan terima kasih buat orang gembira.', '说声谢谢，别人会很开心。'],
              'lonely',
            ],
            true,
          ),
        ],
      },
    ],
  },
  {
    id: 'fav',
    name: ['What I love', 'Apa yang saya suka', '我喜欢的事'],
    pic: 't-fav',
    turns: [
      {
        kai: ['What do you like?', 'Kamu suka apa?', '你喜欢什么？'],
        replies: [
          yes([
            ['I like {int}. What about you?', 'Saya suka {int}. Kamu pula?', '我喜欢{int}。你呢？'],
            [
              'You shared and asked back. That is a real chat!',
              'Kamu berkongsi dan bertanya semula. Itulah berbual!',
              '你说了自己的，也问了他。这就是聊天！',
            ],
          ]),
          no([
            ['I will not tell you.', 'Saya tak mahu beritahu.', '我不告诉你。'],
            [
              'You can share a little. Try one thing you like.',
              'Kamu boleh kongsi sedikit. Cuba satu perkara yang kamu suka.',
              '可以说一点点。试着说一样你喜欢的。',
            ],
            'lonely',
          ]),
          no(
            [
              ['I talk for a very long time.', 'Saya bercakap sangat lama.', '我一直说，说很久。'],
              ['Share a little. Then let Kai talk too.', 'Kongsi sedikit. Kemudian beri Kai bercakap juga.', '说一点，然后让Kai也说说。'],
              'tired',
            ],
            true,
          ),
        ],
      },
      {
        kai: ['I like drawing. I draw every day.', 'Saya suka melukis. Saya melukis setiap hari.', '我喜欢画画。我每天都画。'],
        replies: [
          yes([
            ['Cool! What do you draw?', 'Wah! Kamu lukis apa?', '真棒！你画什么？'],
            ['Your question shows you were listening.', 'Soalan kamu tunjuk kamu mendengar.', '你的问题说明你在认真听。'],
          ]),
          no([
            ['I do not care.', 'Saya tak kisah.', '我不管。'],
            [
              'That can hurt. Try a kind question.',
              'Itu boleh melukakan hati. Cuba soalan yang baik.',
              '这会让人伤心。试着问一个友好的问题。',
            ],
          ]),
          no(
            [
              ['I talk about {int} again.', 'Saya cakap tentang {int} lagi.', '我又说起{int}。'],
              [
                "Ask about Kai's drawing first. Then share yours.",
                'Tanya tentang lukisan Kai dahulu. Kemudian cerita tentang kamu.',
                '先问问Kai的画，再说你的。',
              ],
              'worried',
            ],
            true,
          ),
        ],
      },
    ],
  },
  {
    id: 'again',
    name: ['I do not understand', 'Saya tidak faham', '我没听懂'],
    pic: 't-again',
    turns: [
      {
        kai: [
          'Let us go to the library after lunch, okay?',
          'Jom pergi perpustakaan selepas makan tengah hari, okey?',
          '吃完午饭我们去图书馆，好吗？',
        ],
        replies: [
          yes([
            ['Can you say that again, please?', 'Boleh ulang sekali lagi?', '请你再说一遍，好吗？'],
            ['Asking again is smart and polite.', 'Bertanya semula itu bijak dan sopan.', '再问一遍，又聪明又有礼貌。'],
          ]),
          no(
            [
              ['I nod, but I do not understand.', 'Saya angguk, tetapi saya tidak faham.', '我点点头，可是没听懂。'],
              [
                'It is okay to ask. Everyone needs that sometimes.',
                'Tidak apa bertanya. Semua orang kadang-kadang perlu.',
                '问一问没关系。每个人都有听不懂的时候。',
              ],
              'worried',
            ],
            true,
          ),
          no(
            [
              ['I get upset.', 'Saya jadi marah.', '我生气了。'],
              [
                'Take a breath. You can ask Kai to say it again.',
                'Tarik nafas. Kamu boleh minta Kai ulang.',
                '深呼吸。你可以请Kai再说一遍。',
              ],
              'worried',
            ],
            true,
          ),
        ],
      },
      {
        kai: [
          'Sure! After lunch, we go to the library.',
          'Boleh! Selepas makan tengah hari, kita pergi perpustakaan.',
          '好啊！吃完午饭，我们去图书馆。',
        ],
        replies: [
          yes([
            ['Oh, I see. Thank you!', 'Oh, saya faham. Terima kasih!', '哦，我明白了。谢谢！'],
            ['Now you understand. Well done.', 'Sekarang kamu faham. Syabas.', '现在你听懂了。做得好。'],
          ]),
          no([
            ['You did not say that!', 'Bukan itu yang kamu kata!', '你刚才不是这样说的！'],
            [
              'Kai said it again to help you. Say thank you.',
              'Kai ulang untuk bantu kamu. Ucap terima kasih.',
              'Kai再说一遍是想帮你。说声谢谢吧。',
            ],
            'frustrated',
          ]),
          no(
            [
              ['I walk away.', 'Saya pergi dari situ.', '我走开了。'],
              ['Say thank you first.', 'Ucap terima kasih dahulu.', '先说声谢谢。'],
              'lonely',
            ],
            true,
          ),
        ],
      },
    ],
  },
  {
    id: 'turn',
    name: ['Taking turns', 'Bergilir-gilir', '轮流玩'],
    pic: 't-turn',
    turns: [
      {
        kai: [
          'It is my turn on the swing. Please wait.',
          'Sekarang giliran saya main buaian. Tolong tunggu.',
          '现在轮到我荡秋千。请等一等。',
        ],
        replies: [
          yes([
            ['Okay, I will wait.', 'Okey, saya tunggu.', '好，我等。'],
            ['Waiting is hard. You did it!', 'Menunggu itu susah. Kamu berjaya!', '等待不容易。你做到了！'],
          ]),
          no([
            ['No, it is MY turn!', 'Tidak, giliran SAYA!', '不，轮到我了！'],
            ['Take a breath. Your turn will come.', 'Tarik nafas. Giliran kamu akan tiba.', '深呼吸。很快就轮到你了。'],
            'frustrated',
          ]),
          no(
            [
              ['I push Kai off.', 'Saya tolak Kai.', '我把Kai推下来。'],
              ['Pushing hurts. Wait for your turn.', 'Menolak itu menyakitkan. Tunggu giliran kamu.', '推人会受伤。等一等，会轮到你。'],
            ],
            true,
          ),
        ],
      },
      {
        kai: ['Thanks for waiting! Your turn.', 'Terima kasih kerana tunggu! Giliran kamu.', '谢谢你等我！轮到你了。'],
        replies: [
          yes([
            ['Thank you!', 'Terima kasih!', '谢谢！'],
            ['Kind words make friends.', 'Kata-kata baik buat kita berkawan.', '友好的话能交到朋友。'],
          ]),
          no([['Finally!', 'Akhirnya!', '终于！'], ['Try saying thank you.', 'Cuba ucap terima kasih.', '试着说声谢谢。'], 'worried']),
          no(
            [
              ['I say nothing.', 'Saya diam.', '我不说话。'],
              ['A thank you feels nice.', 'Ucapan terima kasih buat orang gembira.', '说声谢谢，别人会很开心。'],
              'lonely',
            ],
            true,
          ),
        ],
      },
    ],
  },
  {
    id: 'bye',
    name: ['Saying goodbye', 'Ucap selamat tinggal', '说再见'],
    pic: 't-bye',
    turns: [
      {
        kai: ['I have to go home now.', 'Saya perlu balik sekarang.', '我要回家了。'],
        replies: [
          yes([
            ['Bye! See you tomorrow.', 'Bye! Jumpa esok.', '再见！明天见。'],
            ['A kind goodbye.', 'Ucapan yang baik.', '很友好的告别。'],
          ]),
          yes(
            [
              ['I wave.', 'Saya lambai tangan.', '我挥挥手。'],
              ['A wave says goodbye too.', 'Lambaian juga bermaksud selamat tinggal.', '挥手也是在说再见。'],
            ],
            true,
          ),
          no([
            ['Do not go!', 'Jangan pergi!', '不要走！'],
            ['It is hard, but Kai needs to go home too.', 'Memang susah, tetapi Kai juga perlu balik.', '虽然舍不得，可是Kai也要回家。'],
          ]),
        ],
      },
      {
        kai: ['Bye! That was fun.', 'Bye! Seronok tadi.', '再见！今天玩得真开心。'],
        replies: [
          yes([
            ['Yes, it was fun! Bye!', 'Ya, seronok! Bye!', '是啊，真开心！再见！'],
            ['A lovely ending.', 'Penutup yang manis.', '很棒的结尾。'],
          ]),
          no(
            [
              ['I look at the floor.', 'Saya pandang lantai.', '我看着地上。'],
              ['A small wave is enough.', 'Lambaian kecil pun sudah cukup.', '轻轻挥挥手就够了。'],
              'lonely',
            ],
            true,
          ),
          no([
            ['No, it was not.', 'Tidak seronok pun.', '才不好玩。'],
            ['Try something kind.', 'Cuba kata sesuatu yang baik.', '试着说句友好的话。'],
          ]),
        ],
      },
    ],
  },
];
export const talk = (id: string): Talk | undefined => TALKS.find(x => x.id === id);

/** Pictures for "All about me": [id, picture in assets/things, name] */
export type Choice = readonly [id: string, pic: string, name: T3];
export type Part = 'interests' | 'likes' | 'dislikes' | 'helps';
export const ABOUT: { id: Part; name: T3; line: T3; max?: number; list: Choice[] }[] = [
  {
    id: 'interests',
    name: ['I love', 'Saya sayang', '我最爱'],
    line: ['Pick up to 5.', 'Pilih sehingga 5.', '最多选5个。'],
    max: 5,
    list: [
      ['animals', 'dog', ['Animals', 'Haiwan', '动物']],
      ['dinosaurs', 'dino', ['Dinosaurs', 'Dinosaur', '恐龙']],
      ['space', 'rocket', ['Space', 'Angkasa', '太空']],
      ['vehicles', 'car', ['Cars', 'Kereta', '汽车']],
      ['sea', 'whale', ['The sea', 'Laut', '大海']],
      ['music', 'note', ['Music', 'Muzik', '音乐']],
      ['trains', 'train', ['Trains', 'Kereta api', '火车']],
      ['robots', 'robot', ['Robots', 'Robot', '机器人']],
      ['art', 'palette', ['Drawing', 'Melukis', '画画']],
      ['building', 'blocks', ['Building', 'Membina', '搭积木']],
      ['football', 'football', ['Football', 'Bola sepak', '足球']],
      ['cooking', 'cook', ['Cooking', 'Memasak', '做饭']],
      ['nature', 'tree', ['Nature', 'Alam semula jadi', '大自然']],
      ['heroes', 'hero', ['Heroes', 'Wira', '超级英雄']],
      ['dancing', 'dancer', ['Dancing', 'Menari', '跳舞']],
      ['games', 'gamepad', ['Games', 'Permainan', '游戏']],
    ],
  },
  {
    id: 'likes',
    name: ['I like to', 'Saya suka', '我喜欢做'],
    line: ['Pick any.', 'Pilih mana-mana.', '随便选。'],
    list: [
      ['draw', 'pencil', ['Draw', 'Melukis', '画画']],
      ['build', 'blocks', ['Build', 'Membina', '搭东西']],
      ['run', 'runner', ['Run and jump', 'Berlari dan melompat', '跑和跳']],
      ['read', 'book', ['Look at books', 'Tengok buku', '看书']],
      ['listen', 'headphones', ['Hear music', 'Dengar muzik', '听音乐']],
      ['quiet', 'hush', ['Be quiet', 'Duduk senyap', '安静一会儿']],
      ['outside', 'sun', ['Play outside', 'Main di luar', '在外面玩']],
      ['pretend', 'hero', ['Pretend play', 'Main olok-olok', '假扮游戏']],
    ],
  },
  {
    id: 'dislikes',
    name: ['I do not like', 'Saya tidak suka', '我不喜欢'],
    line: ['Then we can be careful.', 'Supaya kami boleh berhati-hati.', '这样我们会多留意。'],
    list: [
      ['loud', 'horn', ['Loud sounds', 'Bunyi kuat', '很大的声音']],
      ['crowd', 'crowd', ['Big crowds', 'Orang ramai', '人很多']],
      ['bright', 'bulb', ['Bright lights', 'Cahaya terang', '很亮的灯']],
      ['touch', 'jumper', ['Itchy clothes', 'Baju yang gatal', '痒痒的衣服']],
      ['surprise', 'gift', ['Surprises', 'Kejutan', '突然的惊喜']],
      ['change', 'swap', ['Sudden changes', 'Perubahan mengejut', '突然的改变']],
    ],
  },
  {
    id: 'helps',
    name: ['This helps me', 'Ini membantu saya', '这样能帮到我'],
    line: ['When things feel too much.', 'Apabila semuanya terasa terlalu banyak.', '当我受不了的时候。'],
    list: [
      ['hug', 'heart', ['A hug', 'Pelukan', '抱一抱']],
      ['place', 'hush', ['A quiet place', 'Tempat yang senyap', '安静的地方']],
      ['music', 'headphones', ['Music', 'Muzik', '音乐']],
      ['drink', 'water', ['A drink of water', 'Minum air', '喝口水']],
      ['toy', 'teddy', ['My soft toy', 'Patung saya', '我的毛绒玩具']],
      ['time', 'clock', ['More time', 'Lebih masa', '多一点时间']],
    ],
  },
];
export const nameOfChoice = (part: Part, id: string): T3 | undefined => ABOUT.find(x => x.id === part)!.list.find(x => x[0] === id)?.[2];
