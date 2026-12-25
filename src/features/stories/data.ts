/* Seventeen animated stories: picture books, stories about friends and school, and stories about feelings. Texts are [English, Bahasa Melayu, Chinese].
   {A} is the main character and {B} the second one; families can change both names in Settings. */
import { child, language } from '../kit/app';

export type T3 = readonly [string, string, string];
export interface Page {
  film: string;
  text: T3;
}
export type Shelf = 'book' | 'life' | 'feel';
export type Feeling = 'happy' | 'sad' | 'angry' | 'scared' | 'excited' | 'worried' | 'lonely' | 'frustrated' | 'proud' | 'tired';
/** A question after a story. The first answer is the right one. */
export interface Ask {
  q: T3;
  opts: [T3, T3, T3];
  /** the page that shows the answer */
  see: number;
}
export interface Story {
  id: string;
  kind: Shelf;
  name: T3;
  pages: Page[];
  ask: Ask;
  /** stories about feelings ask for the feeling first */
  feel?: Feeling;
  /** whose face shows the feelings */
  who?: 'tiger' | 'panda' | 'deer' | 'bear';
  /** the main character's name, and whether the words fit a boy or a girl */
  a?: { called: string; is: 'm' | 'f'; strict?: boolean };
  b?: T3;
}

const pages = (id: string, ...t: T3[]): Page[] => t.map((text, i) => ({ film: `${id}-${i + 1}`, text }));
const CAN: T3 = ['What can {A} do?', 'Apa yang {A} boleh buat?', '{A}可以怎么做？'];

export const STORIES: Story[] = [
  {
    id: 'kite',
    kind: 'book',
    name: ['Pip and the Lost Kite', 'Pip dan Layang-layang yang Hilang', 'Pip和丢失的风筝'],
    pages: pages(
      'kite',
      [
        'Pip has a red kite. The kite is big and bright.',
        'Pip ada layang-layang merah. Layang-layang itu besar dan cerah.',
        'Pip有一只红色的风筝，又大又漂亮。',
      ],
      [
        'Whoosh! The wind blows. The kite flies up, up, up.',
        'Wuuus! Angin bertiup. Layang-layang terbang tinggi, tinggi, tinggi.',
        '呼！风吹来了。风筝越飞越高，越飞越高。',
      ],
      [
        'Oh no! The kite is stuck in a tall tree.',
        'Alamak! Layang-layang tersangkut di pokok yang tinggi.',
        '哎呀！风筝卡在高高的树上了。',
      ],
      [
        'Fox comes to help. Fox stands on a rock. It is too high.',
        'Musang datang membantu. Musang berdiri di atas batu. Terlalu tinggi.',
        '狐狸来帮忙。它站在石头上，可是太高了。',
      ],
      [
        'Cloud floats by. Cloud gives a soft puff of air.',
        'Awan lalu perlahan-lahan. Awan meniup dengan lembut.',
        '云朵飘过来，轻轻地吹了一口气。',
      ],
      [
        'The kite wiggles free. It floats down to Pip.',
        'Layang-layang terlepas. Ia turun perlahan-lahan kepada Pip.',
        '风筝晃了晃，掉出来了，慢慢飘回Pip身边。',
      ],
      [
        'Pip says thank you to Fox and Cloud. Friends help friends.',
        'Pip berterima kasih kepada Musang dan Awan. Kawan membantu kawan.',
        'Pip谢谢狐狸和云朵。朋友会互相帮助。',
      ],
      ['The end. What colour was the kite?', 'Tamat. Apakah warna layang-layang itu?', '讲完了。风筝是什么颜色的？'],
    ),
    ask: {
      q: ['What colour was the kite?', 'Apakah warna layang-layang itu?', '风筝是什么颜色的？'],
      opts: [
        ['Red', 'Merah', '红色'],
        ['Blue', 'Biru', '蓝色'],
        ['Green', 'Hijau', '绿色'],
      ],
      see: 0,
    },
  },
  {
    id: 'breath',
    kind: 'book',
    name: ['Fox Takes a Big Breath', 'Musang Tarik Nafas Panjang', '狐狸深呼吸'],
    pages: pages(
      'breath',
      [
        'Fox wanted to build the tallest tower of blocks.',
        'Musang mahu membina menara blok yang paling tinggi.',
        '狐狸想用积木搭一座最高的塔。',
      ],
      [
        'One block, two blocks, three blocks. The tower grew and grew.',
        'Satu blok, dua blok, tiga blok. Menara itu semakin tinggi.',
        '一块，两块，三块。塔越来越高。',
      ],
      [
        'Crash! The tower fell down. Fox felt hot and cross.',
        'Gedebuk! Menara itu runtuh. Musang rasa panas hati.',
        '哗啦！塔倒了。狐狸觉得又热又生气。',
      ],
      [
        'Pip said, let us smell a flower, then blow out a candle.',
        'Pip berkata, mari kita hidu bunga, kemudian tiup lilin.',
        'Pip说：我们先闻一闻花，再吹一吹蜡烛。',
      ],
      [
        'Fox breathed in slowly, and breathed out slowly. Fox felt calm again.',
        'Musang menarik nafas perlahan-lahan, dan menghembus perlahan-lahan. Musang rasa tenang semula.',
        '狐狸慢慢吸气，再慢慢呼气，心情平静下来了。',
      ],
      [
        'Fox tried again, one careful block at a time.',
        'Musang cuba lagi, satu demi satu blok dengan berhati-hati.',
        '狐狸又试了一次，一块一块小心地放。',
      ],
      [
        'This time the tower stood tall. Fox gave a happy smile.',
        'Kali ini menara itu berdiri tegak. Musang tersenyum gembira.',
        '这一次，塔高高地立住了。狐狸开心地笑了。',
      ],
      [
        'The end. When you feel cross, you can take a big breath too.',
        'Tamat. Apabila kamu rasa marah, kamu juga boleh tarik nafas panjang.',
        '讲完了。生气的时候，你也可以深呼吸。',
      ],
    ),
    ask: {
      q: ['What helped Fox feel calm?', 'Apa yang membantu Musang rasa tenang?', '什么让狐狸平静下来？'],
      opts: [
        ['A slow, big breath', 'Nafas panjang yang perlahan', '慢慢地深呼吸'],
        ['Kicking the blocks', 'Menyepak blok', '踢积木'],
        ['Shouting', 'Menjerit', '大喊大叫'],
      ],
      see: 4,
    },
  },
  {
    id: 'drop',
    kind: 'book',
    name: ['The Little Water Drop', 'Titisan Air Kecil', '小水滴'],
    pages: pages(
      'drop',
      [
        'Dot is a little drop of water who lives in a river.',
        'Dot ialah titisan air kecil yang tinggal di sungai.',
        '小点是一滴小水滴，住在河里。',
      ],
      [
        'The warm sun shines, and Dot floats up into the sky as tiny mist.',
        'Matahari bersinar hangat, dan Dot terapung ke langit sebagai wap halus.',
        '暖暖的太阳照着，小点变成细细的水汽，飘到天上。',
      ],
      [
        'Dot joins a cloud with many other drops. The cloud grows heavy and grey.',
        'Dot menyertai awan bersama banyak titisan lain. Awan menjadi berat dan kelabu.',
        '小点和许多水滴聚成一朵云。云变得又重又灰。',
      ],
      [
        'Pitter patter! Dot falls down as rain onto a thirsty farm.',
        'Tik, tik, tik! Dot turun sebagai hujan ke ladang yang dahaga.',
        '滴答滴答！小点变成雨，落在口渴的农田里。',
      ],
      [
        'The plants drink the water and grow tall and green.',
        'Tumbuhan minum air dan membesar tinggi dan hijau.',
        '植物喝了水，长得又高又绿。',
      ],
      [
        'Some water travels through pipes to a tap, so children can drink and wash.',
        'Sebahagian air mengalir melalui paip ke pili, supaya kanak-kanak boleh minum dan membasuh.',
        '有些水沿着水管流到水龙头，让小朋友可以喝水和洗手。',
      ],
      [
        'Clean water is precious. We turn off the tap while we brush our teeth.',
        'Air bersih sangat berharga. Kita tutup pili semasa memberus gigi.',
        '干净的水很珍贵。刷牙的时候，我们关上水龙头。',
      ],
      [
        'The end. How can you help keep water clean?',
        'Tamat. Bagaimana kamu boleh membantu menjaga air supaya bersih?',
        '讲完了。你可以怎样保护干净的水？',
      ],
    ),
    ask: {
      q: ['How do we save water when we brush our teeth?', 'Bagaimana kita jimat air semasa memberus gigi?', '刷牙的时候怎样节约用水？'],
      opts: [
        ['Turn off the tap', 'Tutup pili', '关上水龙头'],
        ['Let the water run', 'Biarkan air mengalir', '让水一直流'],
        ['Open two taps', 'Buka dua pili', '打开两个水龙头'],
      ],
      see: 6,
    },
  },
  {
    id: 'rain',
    kind: 'life',
    name: ['Pip and the Rainy Day', 'Pip dan Hari Hujan', 'Pip和下雨天'],
    pages: pages(
      'rain',
      ['Pip looks out of the window. It is raining.', 'Pip melihat ke luar tingkap. Hari hujan.', 'Pip看着窗外，下雨了。'],
      [
        'Pip wanted to play outside. Pip felt a little sad.',
        'Pip mahu bermain di luar. Pip rasa sedikit sedih.',
        'Pip想到外面玩，心里有点难过。',
      ],
      [
        'Pip took a deep breath. "What can I do inside?"',
        'Pip menarik nafas panjang. "Apa yang boleh saya buat di dalam rumah?"',
        'Pip深深吸了一口气。“在家里可以做什么呢？”',
      ],
      ['Pip drew a big yellow sun on paper.', 'Pip melukis matahari kuning yang besar di atas kertas.', 'Pip在纸上画了一个大大的黄太阳。'],
      ['Pip built a tower with blocks.', 'Pip membina menara dengan blok.', 'Pip用积木搭了一座塔。'],
      [
        'Soon the rain stopped. Pip was happy, inside and outside.',
        'Tidak lama kemudian hujan berhenti. Pip gembira, di dalam dan di luar.',
        '不久雨停了。在家里，在外面，Pip都很开心。',
      ],
    ),
    ask: {
      q: ['How did Pip feel better?', 'Bagaimana Pip rasa lebih baik?', 'Pip怎样让自己好起来？'],
      opts: [
        ['Took a deep breath and made a plan', 'Menarik nafas panjang dan membuat rancangan', '深呼吸，再想个办法'],
        ['Cried all day', 'Menangis sepanjang hari', '哭了一整天'],
        ['Hid under the bed', 'Bersembunyi di bawah katil', '躲在床底下'],
      ],
      see: 2,
    },
  },
  {
    id: 'friend',
    kind: 'life',
    name: ['{A} Makes a Friend', '{A} Berkawan', '{A}交朋友'],
    a: { called: 'Kai', is: 'm' },
    b: ['Lily', 'Lily', 'Lily'],
    pages: pages(
      'friend',
      [
        '{A} went to the park. {He} saw a girl on the slide.',
        '{A} pergi ke taman. Dia nampak seorang kanak-kanak perempuan di gelongsor.',
        '{A}去公园，看到一个女孩在玩滑梯。',
      ],
      ['{A} wanted to say hello. But {he} felt shy.', '{A} mahu menyapa. Tetapi dia rasa malu.', '{A}想打招呼，可是有点害羞。'],
      [
        '{A} took a deep breath. "Hi! My name is {A}."',
        '{A} menarik nafas panjang. "Hai! Nama saya {A}."',
        '{A}深深吸了一口气。“你好！我叫{A}。”',
      ],
      ['"Hi, {A}! I am {B}. Do you like the slide?"', '"Hai, {A}! Saya {B}. Kamu suka gelongsor?"', '“你好，{A}！我是{B}。你喜欢滑梯吗？”'],
      [
        'They took turns on the slide. {A} waited. {B} waited.',
        'Mereka bergilir-gilir main gelongsor. {A} menunggu. {B} menunggu.',
        '他们轮流玩滑梯。{A}等一等，{B}也等一等。',
      ],
      ['Now {A} had a new friend.', 'Sekarang {A} ada kawan baharu.', '现在{A}有了一个新朋友。'],
    ),
    ask: {
      q: ['How did {A} start talking?', 'Bagaimana {A} mula bercakap?', '{A}是怎样开始说话的？'],
      opts: [
        ['{He} said, "Hi! My name is {A}."', 'Dia berkata, "Hai! Nama saya {A}."', '说：“你好！我叫{A}。”'],
        ['{He} ran away', 'Dia lari', '跑走了'],
        ['{He} pushed in', 'Dia memotong barisan', '插队'],
      ],
      see: 2,
    },
  },
  {
    id: 'parade',
    kind: 'life',
    name: ['The Loud Parade', 'Perarakan yang Bising', '吵闹的游行'],
    a: { called: 'Noah', is: 'm' },
    b: ['Mum', 'Ibu', '妈妈'],
    pages: pages(
      'parade',
      [
        'A big parade came down the street. It was very loud.',
        'Satu perarakan besar lalu di jalan. Bunyinya sangat bising.',
        '一支大大的游行队伍走过街道，声音很响。',
      ],
      ['{A} put {his} hands over {his} ears.', '{A} menutup telinga dengan tangan.', '{A}用手捂住耳朵。'],
      [
        '"It is too loud," said {A}. "Can we go somewhere quiet?"',
        '"Terlalu bising," kata {A}. "Boleh kita pergi ke tempat yang senyap?"',
        '“太吵了。”{A}说，“我们可以去安静一点的地方吗？”',
      ],
      [
        'They sat under a quiet tree. {A} took slow breaths.',
        'Mereka duduk di bawah pokok yang tenang. {A} bernafas perlahan-lahan.',
        '他们坐在安静的大树下。{A}慢慢地呼吸。',
      ],
      ['{B} gave {A} {his} soft headphones.', '{B} memberi {A} fon kepala yang lembut.', '{B}把柔软的耳罩给了{A}。'],
      [
        '{A} felt calm. {He} watched the parade from far away.',
        '{A} rasa tenang. Dia menonton perarakan dari jauh.',
        '{A}平静下来，在远远的地方看游行。',
      ],
    ),
    ask: {
      q: ['What helped {A} feel better?', 'Apa yang membantu {A} rasa lebih baik?', '什么帮助{A}感觉好一点？'],
      opts: [
        ['A quiet place and slow breaths', 'Tempat yang senyap dan nafas perlahan', '安静的地方和慢慢呼吸'],
        ['Louder music', 'Muzik yang lebih kuat', '更大声的音乐'],
        ['Running into the crowd', 'Lari ke dalam orang ramai', '跑进人群里'],
      ],
      see: 3,
    },
  },
  {
    id: 'school',
    kind: 'life',
    name: ["{A}'s First Day at School", 'Hari Pertama {A} di Sekolah', '{A}上学的第一天'],
    a: { called: 'Mia', is: 'f', strict: true },
    pages: pages(
      'school',
      ['{A} put on {his} new school bag.', '{A} memakai beg sekolah baharu.', '{A}背上新书包。'],
      [
        'The school looked very big. {A} felt worried.',
        'Sekolah itu nampak sangat besar. {A} rasa risau.',
        '学校看起来很大。{A}有点担心。',
      ],
      [
        'The teacher smiled. "Welcome, {A}! Here is your seat."',
        'Cikgu tersenyum. "Selamat datang, {A}! Ini tempat duduk kamu."',
        '老师微笑着说：“欢迎你，{A}！这是你的座位。”',
      ],
      [
        '{A} found {his} picture schedule on the wall. {He} knew what to do.',
        '{A} jumpa jadual bergambar di dinding. Dia tahu apa yang perlu dibuat.',
        '{A}在墙上找到图片时间表，知道接下来要做什么。',
      ],
      [
        'At playtime, a boy asked, "Do you want to play?"',
        'Waktu rehat, seorang budak lelaki bertanya, "Kamu mahu main?"',
        '课间，一个男孩问：“你想一起玩吗？”',
      ],
      [
        '{A} went home happy. "Tomorrow will be easy," {he} said.',
        '{A} pulang dengan gembira. "Esok mesti mudah," katanya.',
        '{A}开心地回家了。“明天会很容易。”{A}说。',
      ],
    ),
    ask: {
      q: ['How did the teacher help?', 'Bagaimana cikgu membantu?', '老师是怎样帮忙的？'],
      opts: [
        ['By smiling and showing {A} the seat', 'Dengan senyuman dan menunjukkan tempat duduk', '微笑着告诉{A}座位在哪里'],
        ['By shouting', 'Dengan menjerit', '大声喊叫'],
        ['By leaving {A} alone', 'Dengan membiarkan {A} seorang diri', '让{A}自己一个人'],
      ],
      see: 2,
    },
  },
  {
    id: 'moon',
    kind: 'life',
    name: ['The Sleepy Moon', 'Bulan yang Mengantuk', '困困的月亮'],
    pages: pages(
      'moon',
      ['The Moon was very sleepy tonight.', 'Bulan sangat mengantuk malam ini.', '今晚，月亮很困很困。'],
      ['"I need to rest," yawned the Moon.', '"Saya perlu berehat," Bulan menguap.', '“我要休息了。”月亮打了个哈欠。'],
      ['The stars said, "We will keep watch."', 'Bintang-bintang berkata, "Kami akan berjaga."', '星星们说：“我们来守夜。”'],
      ['The Moon snuggled into a soft cloud.', 'Bulan berbaring di atas awan yang lembut.', '月亮躺进软软的云朵里。'],
      ['Slow breaths. In. Out. In. Out.', 'Nafas perlahan. Tarik. Hembus. Tarik. Hembus.', '慢慢呼吸。吸气。呼气。吸气。呼气。'],
      ['Sleep well, Moon. Sleep well, everyone.', 'Tidur lena, Bulan. Tidur lena, semua.', '月亮，好好睡。大家，好好睡。'],
    ),
    ask: {
      q: ['What did the Moon need?', 'Apa yang Bulan perlukan?', '月亮需要什么？'],
      opts: [
        ['Rest and sleep', 'Rehat dan tidur', '休息和睡觉'],
        ['A loud party', 'Majlis yang bising', '吵闹的派对'],
        ['A bigger sun', 'Matahari yang lebih besar', '更大的太阳'],
      ],
      see: 1,
    },
  },
  {
    id: 'ball',
    kind: 'life',
    name: ['Sharing the Big Red Ball', 'Berkongsi Bola Merah Besar', '分享红色大皮球'],
    a: { called: 'Ben', is: 'm' },
    pages: pages(
      'ball',
      ['{A} had a big red ball.', '{A} ada sebiji bola merah yang besar.', '{A}有一个红色大皮球。'],
      [
        'Two children looked at the ball. They wanted to play too.',
        'Dua orang kanak-kanak melihat bola itu. Mereka juga mahu bermain.',
        '两个小朋友看着皮球，他们也想玩。',
      ],
      [
        '{A} wanted to keep it. But it is more fun with friends.',
        '{A} mahu menyimpannya. Tetapi lebih seronok bersama kawan.',
        '{A}想自己留着，可是和朋友一起玩更开心。',
      ],
      ['"You can have a turn," said {A}.', '"Sekarang giliran kamu," kata {A}.', '“轮到你玩了。”{A}说。'],
      ['They kicked the ball. One turn each.', 'Mereka menyepak bola. Seorang satu giliran.', '他们一起踢球，一人一次。'],
      ['Sharing made the game more fun.', 'Berkongsi menjadikan permainan lebih seronok.', '分享让游戏更好玩。'],
    ),
    ask: {
      q: ['What did {A} do?', 'Apa yang {A} buat?', '{A}做了什么？'],
      opts: [
        ['{He} shared the ball', 'Dia berkongsi bola', '分享了皮球'],
        ['{He} hid the ball', 'Dia menyembunyikan bola', '把皮球藏起来'],
        ['{He} shouted', 'Dia menjerit', '大喊大叫'],
      ],
      see: 3,
    },
  },
  {
    id: 'ice',
    kind: 'feel',
    feel: 'sad',
    who: 'panda',
    name: ['The Dropped Ice Cream', 'Aiskrim yang Jatuh', '掉在地上的冰淇淋'],
    a: { called: 'Sam', is: 'm' },
    b: ['Mum', 'Ibu', '妈妈'],
    pages: pages(
      'ice',
      ['{A} has a big ice cream. Yum!', '{A} ada aiskrim besar. Sedapnya!', '{A}有一个大大的冰淇淋。真好吃！'],
      ['Oh no! The ice cream falls on the ground.', 'Alamak! Aiskrim itu jatuh ke tanah.', '哎呀！冰淇淋掉在地上了。'],
      ['{A} feels sad. A tear rolls down.', '{A} rasa sedih. Air mata mengalir.', '{A}很难过，眼泪流了下来。'],
      [
        '{A} asks for a hug. {B} gives a big hug.',
        '{A} minta dipeluk. {B} memberi pelukan yang erat.',
        '{A}想要抱抱。{B}给了一个大大的拥抱。',
      ],
    ),
    ask: {
      q: CAN,
      opts: [
        ['Ask for a hug', 'Minta dipeluk', '请别人抱一抱'],
        ['Throw the cone', 'Baling kon aiskrim', '把甜筒扔掉'],
        ['Hide and say nothing', 'Bersembunyi dan diam sahaja', '躲起来，什么都不说'],
      ],
      see: 3,
    },
  },
  {
    id: 'puppy',
    kind: 'feel',
    feel: 'happy',
    who: 'tiger',
    name: ['A New Puppy', 'Anak Anjing Baharu', '新来的小狗'],
    a: { called: 'Leo', is: 'm' },
    pages: pages(
      'puppy',
      ['{A} gets a big box with holes in it.', '{A} dapat sebuah kotak besar yang berlubang.', '{A}收到一个有小洞的大盒子。'],
      ['{He} opens it. It is a puppy!', 'Dia membukanya. Ada seekor anak anjing!', '打开一看，是一只小狗！'],
      ['{A} smiles and giggles. {His} chest feels warm.', '{A} senyum dan ketawa. Dadanya rasa hangat.', '{A}笑得咯咯响，心里暖暖的。'],
      [
        '{A} says thank you and shares the puppy with a friend.',
        '{A} mengucapkan terima kasih dan bermain bersama kawan.',
        '{A}说谢谢，还和朋友一起跟小狗玩。',
      ],
    ),
    ask: {
      q: CAN,
      opts: [
        ['Say thank you and smile', 'Ucap terima kasih dan senyum', '说谢谢，笑一笑'],
        ['Shout at the puppy', 'Menjerit pada anak anjing', '对小狗大叫'],
        ['Walk away', 'Pergi dari situ', '走开'],
      ],
      see: 3,
    },
  },
  {
    id: 'toy',
    kind: 'feel',
    feel: 'angry',
    who: 'deer',
    name: ['Someone Took My Toy', 'Mainan Saya Diambil', '有人拿走了我的玩具'],
    a: { called: 'Mia', is: 'f' },
    b: ['the teacher', 'cikgu', '老师'],
    pages: pages(
      'toy',
      ['{A} is playing with {his} teddy.', '{A} sedang bermain dengan patung beruang.', '{A}正在玩泰迪熊。'],
      ['A boy grabs the teddy and runs away.', 'Seorang budak lelaki merampas patung itu dan lari.', '一个男孩抢走泰迪熊，跑掉了。'],
      [
        '{A} feels angry. {His} face is hot and {his} fists are tight.',
        '{A} rasa marah. Mukanya panas dan tangannya digenggam kuat.',
        '{A}很生气，脸热热的，拳头握得紧紧的。',
      ],
      [
        '{A} stops. {He} breathes in and out. Then {he} tells {B}.',
        '{A} berhenti. Dia tarik dan hembus nafas. Kemudian dia beritahu {B}.',
        '{A}停下来，吸气，呼气，然后告诉{B}。',
      ],
    ),
    ask: {
      q: CAN,
      opts: [
        ['Stop, breathe, tell a grown-up', 'Berhenti, tarik nafas, beritahu orang dewasa', '停下来，深呼吸，告诉大人'],
        ['Hit the boy', 'Memukul budak itu', '打那个男孩'],
        ['Break the teddy', 'Merosakkan patung itu', '把泰迪熊弄坏'],
      ],
      see: 3,
    },
  },
  {
    id: 'loud',
    kind: 'feel',
    feel: 'scared',
    who: 'panda',
    name: ['A Very Loud Noise', 'Bunyi yang Sangat Kuat', '很响很响的声音'],
    a: { called: 'Ava', is: 'f' },
    b: ['Dad', 'Ayah', '爸爸'],
    pages: pages(
      'loud',
      ['{A} is shopping with {B}.', '{A} membeli-belah bersama {B}.', '{A}和{B}在商店买东西。'],
      ['BANG! A loud sound rings out.', 'DUM! Bunyi yang kuat kedengaran.', '砰！传来一声巨响。'],
      ['{A} feels scared. {He} covers {his} ears.', '{A} rasa takut. Dia menutup telinga.', '{A}很害怕，捂住了耳朵。'],
      [
        'They go to a quiet spot. {B} gives {A} a hug.',
        'Mereka pergi ke tempat yang senyap. {B} memeluk {A}.',
        '他们去了安静的地方，{B}抱了抱{A}。',
      ],
    ),
    ask: {
      q: CAN,
      opts: [
        ['Cover {his} ears and find a quiet spot', 'Tutup telinga dan cari tempat yang senyap', '捂住耳朵，找个安静的地方'],
        ['Run away alone', 'Lari seorang diri', '自己跑掉'],
        ['Scream and kick', 'Menjerit dan menendang', '尖叫和踢东西'],
      ],
      see: 3,
    },
  },
  {
    id: 'party',
    kind: 'feel',
    feel: 'excited',
    who: 'panda',
    name: ['The Surprise Party', 'Majlis Kejutan', '惊喜派对'],
    a: { called: 'Noah', is: 'm' },
    pages: pages(
      'party',
      ['{A} opens the door. It is dark.', '{A} membuka pintu. Gelap.', '{A}打开门，里面黑黑的。'],
      ['Surprise! Balloons and friends!', 'Kejutan! Ada belon dan kawan-kawan!', '惊喜！有气球，还有朋友！'],
      [
        '{A} feels excited. {He} wants to jump and clap.',
        '{A} rasa teruja. Dia mahu melompat dan bertepuk tangan.',
        '{A}很兴奋，想跳起来拍手。',
      ],
      [
        '{He} takes a slow breath, then blows out the candles.',
        'Dia menarik nafas perlahan-lahan, kemudian meniup lilin.',
        '{A}慢慢吸一口气，吹灭了蜡烛。',
      ],
    ),
    ask: {
      q: CAN,
      opts: [
        ['Take a slow breath and say thank you', 'Tarik nafas perlahan dan ucap terima kasih', '慢慢吸一口气，说谢谢'],
        ['Cry and hide', 'Menangis dan bersembunyi', '哭着躲起来'],
        ['Push the cake', 'Menolak kek', '把蛋糕推倒'],
      ],
      see: 3,
    },
  },
  {
    id: 'alone',
    kind: 'feel',
    feel: 'lonely',
    who: 'deer',
    name: ['No One to Play With', 'Tiada Kawan Bermain', '没有人一起玩'],
    a: { called: 'Zoe', is: 'f' },
    pages: pages(
      'alone',
      ['{A} sees friends playing a game.', '{A} nampak kawan-kawan sedang bermain.', '{A}看到朋友们在玩游戏。'],
      ['{He} wants to play, but {he} stands alone.', 'Dia mahu bermain, tetapi dia berdiri seorang diri.', '{A}想一起玩，却一个人站着。'],
      ['{A} feels lonely. {His} tummy feels heavy.', '{A} rasa sunyi. Perutnya rasa berat.', '{A}觉得孤单，肚子沉沉的。'],
      ['{He} walks over and asks, "Can I play too?"', 'Dia pergi dan bertanya, "Boleh saya main sama?"', '{A}走过去问：“我可以一起玩吗？”'],
    ),
    ask: {
      q: CAN,
      opts: [
        ['Ask, "Can I play too?"', 'Tanya, "Boleh saya main sama?"', '问：“我可以一起玩吗？”'],
        ['Say nothing and go home', 'Diam sahaja dan pulang', '什么都不说，回家去'],
        ['Take their ball', 'Mengambil bola mereka', '拿走他们的球'],
      ],
      see: 3,
    },
  },
  {
    id: 'wait',
    kind: 'feel',
    feel: 'frustrated',
    who: 'bear',
    name: ['Waiting in a Long Line', 'Menunggu dalam Barisan Panjang', '排长长的队'],
    a: { called: 'Ben', is: 'm' },
    pages: pages(
      'wait',
      ['{A} waits in a very long line.', '{A} menunggu dalam barisan yang sangat panjang.', '{A}在排很长很长的队。'],
      ['It takes a long, long time.', 'Lama, lama sekali.', '要等很久很久。'],
      ['{A} feels frustrated. {He} wants to go first.', '{A} rasa kecewa. Dia mahu jadi yang pertama.', '{A}很烦躁，想第一个轮到。'],
      [
        '{A} counts to ten slowly. Soon it is {his} turn.',
        '{A} mengira sampai sepuluh perlahan-lahan. Tidak lama kemudian, gilirannya tiba.',
        '{A}慢慢数到十。很快就轮到了。',
      ],
    ),
    ask: {
      q: CAN,
      opts: [
        ['Count slowly and wait for a turn', 'Kira perlahan-lahan dan tunggu giliran', '慢慢数数，等着轮到自己'],
        ['Push to the front', 'Menolak ke depan', '挤到最前面'],
        ['Shout at everyone', 'Menjerit pada semua orang', '对大家大喊'],
      ],
      see: 3,
    },
  },
  {
    id: 'test',
    kind: 'feel',
    feel: 'worried',
    who: 'deer',
    name: ['The Big Day at School', 'Hari Besar di Sekolah', '学校的大日子'],
    a: { called: 'Lily', is: 'f' },
    b: ['Mum', 'Ibu', '妈妈'],
    pages: pages(
      'test',
      ['{A} has a big test tomorrow.', '{A} ada ujian besar esok.', '{A}明天有一个重要的考试。'],
      [
        'At night {he} cannot sleep. {He} keeps thinking.',
        'Pada waktu malam dia tidak boleh tidur. Dia asyik berfikir.',
        '晚上，{A}睡不着，一直在想。',
      ],
      ['{A} feels worried. {His} tummy flutters.', '{A} rasa risau. Perutnya rasa berdebar.', '{A}很担心，肚子里好像有蝴蝶在飞。'],
      [
        '{He} tells {B}. {B} helps {A} make a plan.',
        'Dia beritahu {B}. {B} membantu {A} membuat rancangan.',
        '{A}告诉了{B}。{B}和{A}一起做了计划。',
      ],
    ),
    ask: {
      q: CAN,
      opts: [
        ['Tell a grown-up how {he} feels', 'Beritahu orang dewasa perasaannya', '告诉大人自己的感受'],
        ['Keep it secret', 'Merahsiakannya', '当成秘密'],
        ['Stay awake all night', 'Berjaga sepanjang malam', '整晚不睡觉'],
      ],
      see: 3,
    },
  },
];

interface Names {
  hero?: boolean;
  /** the word the family chose for the child */
  says?: 'he' | 'she';
  main?: string;
  second?: string;
  mum?: string;
  dad?: string;
  friend?: string;
}
/** The name a family gave to a grown-up, for the story where that person helps. */
const HELPER: Record<string, 'mum' | 'dad' | 'friend'> = { parade: 'mum', friend: 'friend', ice: 'mum', loud: 'dad', test: 'mum' };
const HE = { m: ['he', 'his'], f: ['she', 'her'] } as const;

/** Fills in the names a family has chosen. When the child is the hero, the words follow the child. */
export function teller(s: Story): (x: T3) => string {
  const c = child(),
    n = (c?.names as Names | undefined) ?? {},
    l = { en: 0, ms: 1, zh: 2 }[language()],
    kid = (c?.firstName || c?.name || '').trim().split(/\s+/)[0] ?? '',
    is = n.says === 'she' ? 'f' : n.says === 'he' ? 'm' : null;
  let a = s.a?.called ?? '',
    sex = s.a?.is ?? 'm';
  if (s.a) {
    if (n.hero && kid && is && (!s.a.strict || is === s.a.is)) {
      a = kid;
      sex = is;
    } else if (!n.hero && n.main) a = n.main;
  }
  const b = n.second || (HELPER[s.id] ? n[HELPER[s.id]!] : '') || s.b?.[l] || '';
  const [he, his] = HE[sex];
  const cap = he[0]!.toUpperCase() + he.slice(1);
  return x => x[l]!.replaceAll('{A}', a).replaceAll('{B}', b).replaceAll('{he}', he).replaceAll('{He}', cap).replaceAll('{his}', his);
}
/** The names of the feelings, in the same order everywhere. */
export const FEELINGS: Record<Feeling, T3> = {
  happy: ['Happy', 'Gembira', '开心'],
  sad: ['Sad', 'Sedih', '难过'],
  angry: ['Angry', 'Marah', '生气'],
  scared: ['Scared', 'Takut', '害怕'],
  excited: ['Excited', 'Teruja', '兴奋'],
  worried: ['Worried', 'Risau', '担心'],
  lonely: ['Lonely', 'Sunyi', '孤单'],
  frustrated: ['Frustrated', 'Kecewa', '烦躁'],
  proud: ['Proud', 'Bangga', '自豪'],
  tired: ['Tired', 'Letih', '累'],
};
export const storyOf = (id: string): Story | undefined => STORIES.find(s => s.id === id);
