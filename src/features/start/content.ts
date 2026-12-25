/* What the start page and "About" say, in [English, Bahasa Melayu, Chinese]. Only things that are true of the app today. */
import type { T3, Task } from '../lesson/types';

/** A few questions out of real lessons, for somebody who has no account yet. */
export const TRY: Task[] = [
  {
    k: 'count',
    pic: 'duck',
    n: 4,
    q: ['How many ducks are there? Tap each one.', 'Ada berapa itik? Tekan setiap satu.', '有几只鸭子？一只一只点。'],
  },
  {
    k: 'pick',
    q: [
      'Kai cannot find his friends. How does he feel?',
      'Kai tidak jumpa kawannya. Bagaimanakah perasaan Kai?',
      'Kai找不到朋友，他的心情怎样？',
    ],
    show: { face: 'panda-sad' },
    opts: [{ text: ['sad', 'sedih', '难过'] }, { text: ['happy', 'gembira', '开心'] }, { text: ['proud', 'bangga', '自豪'] }],
  },
  {
    k: 'pick',
    q: ['What do you need when it rains?', 'Apakah yang kamu perlukan apabila hujan?', '下雨的时候需要什么？'],
    opts: [
      { pic: 'umbrella', text: ['an umbrella', 'payung', '雨伞'] },
      { pic: 'kite', text: ['a kite', 'layang-layang', '风筝'] },
      { pic: 'cake', text: ['a cake', 'kek', '蛋糕'] },
    ],
  },
];

export interface Inside {
  id: 'lesson' | 'story' | 'world' | 'talk' | 'daily' | 'pip' | 'calm';
  icon: string;
  name: T3;
  text: T3;
}
/** Real screens: public/assets/start/<language>/<id>.webp, made by tools/start-shots.mjs */
export const INSIDE: Inside[] = [
  {
    id: 'lesson',
    icon: 'book',
    name: ['Lessons', 'Pelajaran', '课程'],
    text: [
      '38 lessons in three classes: numbers, letters, words, feelings and daily life. Nothing is timed. After two wrong tries the right answer lights up.',
      '38 pelajaran dalam tiga kelas: nombor, huruf, perkataan, perasaan dan kehidupan harian. Tiada had masa. Selepas dua cubaan yang salah, jawapan yang betul akan menyala.',
      '三个班级，38堂课：数字、字母、词语、心情和日常生活。不限时间。错了两次，正确答案就会亮起来。',
    ],
  },
  {
    id: 'talk',
    icon: 'chat',
    name: ['Talk with pictures', 'Bercakap dengan gambar', '用图片说话'],
    text: [
      'A child who does not speak taps pictures and the app says the sentence: I want, more, drink. The board holds 84 words.',
      'Kanak-kanak yang tidak bertutur menekan gambar dan aplikasi menyebut ayatnya: saya mahu, lagi, minum. Papan ini ada 84 perkataan.',
      '不说话的孩子点图片，应用就会念出句子：我要、还要、喝水。板上有84个词。',
    ],
  },
  {
    id: 'story',
    icon: 'sun',
    name: ['Stories', 'Cerita', '故事'],
    text: [
      '17 stories whose pictures move. Several are about school, noise, waiting and other moments that can be hard.',
      '17 cerita dengan gambar yang bergerak. Beberapa daripadanya tentang sekolah, bunyi bising, menunggu dan saat lain yang boleh terasa sukar.',
      '17个会动的故事，有几个讲上学、吵闹、等待等不容易的时刻。',
    ],
  },
  {
    id: 'daily',
    icon: 'home',
    name: ['Daily life', 'Kehidupan harian', '日常生活'],
    text: [
      'Brushing teeth, getting dressed, crossing the road: one picture for each step. You can print a routine and hang it on the wall.',
      'Menggosok gigi, memakai baju, melintas jalan: satu gambar untuk setiap langkah. Anda boleh mencetak rutin dan menggantungnya di dinding.',
      '刷牙、穿衣、过马路：一步一张图。您可以打印出来贴在墙上。',
    ],
  },
  {
    id: 'world',
    icon: 'game',
    name: ['3D World', 'Dunia 3D', '3D世界'],
    text: [
      'An island to walk around in. Each day has three small tasks. It opens after one finished lesson.',
      'Sebuah pulau untuk dijelajahi. Setiap hari ada tiga tugas kecil. Ia dibuka selepas satu pelajaran selesai.',
      '可以走来走去的小岛，每天有三个小任务。上完一堂课才会打开。',
    ],
  },
  {
    id: 'pip',
    icon: 'spark',
    name: ['Ask Pip', 'Tanya Pip', '问Pip'],
    text: [
      'Children ask why the sky is blue or how many legs a spider has. Pip answers from books we wrote for children, also without internet.',
      'Kanak-kanak bertanya mengapa langit biru atau berapa kaki labah-labah. Pip menjawab daripada buku yang kami tulis untuk kanak-kanak, walaupun tanpa internet.',
      '孩子会问天空为什么是蓝的、蜘蛛有几条腿。Pip用我们给孩子写的书来回答，没有网络也可以。',
    ],
  },
  {
    id: 'calm',
    icon: 'heart',
    name: ['Calm corner', 'Sudut tenang', '安静角'],
    text: [
      'One tap, and Pip breathes with your child in a tent at night. It can also open by itself when a child hops between pages or bangs on the screen. That is an estimate, it can be wrong, and you can switch it off.',
      'Satu tekan sahaja, dan Pip bernafas bersama anak anda di dalam khemah pada waktu malam. Ia juga boleh terbuka sendiri apabila anak kerap bertukar halaman atau memukul skrin. Itu hanya anggaran, ia boleh tersilap, dan anda boleh menutupnya.',
      '点一下，Pip就会在夜晚的帐篷里陪孩子慢慢呼吸。孩子不停换页面或拍打屏幕时，它也可以自己打开。这只是估计，有时会错，您可以关掉。',
    ],
  },
];

export type Where = 'home' | 'class' | 'care';
export const ADULTS: { id: Where; name: T3; shot: string; title: T3; text: T3; more: T3; go: string; button: T3 }[] = [
  {
    id: 'home',
    name: ['At home', 'Di rumah', '在家'],
    shot: 'care',
    title: ['See what helped today', 'Lihat apa yang membantu hari ini', '看看今天什么有帮助'],
    text: [
      'The Care Circle shows what your child practised, which lesson needs help and one thing to try at home.',
      'Bulatan Penjagaan menunjukkan apa yang anak anda latih, pelajaran yang perlukan bantuan dan satu perkara untuk dicuba di rumah.',
      '关爱圈会告诉您孩子练习了什么、哪一课需要帮助，还有一件在家可以试的事。',
    ],
    more: [
      'You decide how long a day lasts, which sounds play and when a break comes.',
      'Anda menentukan tempoh belajar sehari, bunyi yang dimainkan dan masa rehat.',
      '每天学多久、播放什么声音、什么时候休息，都由您决定。',
    ],
    go: 'guides',
    button: ['Read the guides', 'Baca panduan', '阅读指南'],
  },
  {
    id: 'class',
    name: ['In class', 'Di kelas', '在课堂'],
    shot: 'school',
    title: ['One page for each child', 'Satu halaman untuk setiap anak', '每个孩子一页'],
    text: [
      'Teachers write down what helps a child, take the register and give homework from the lessons. Parents see the same page.',
      'Guru mencatat apa yang membantu seorang anak, mengambil kehadiran dan memberi kerja rumah daripada pelajaran. Ibu bapa melihat halaman yang sama.',
      '老师可以记下什么能帮到孩子、点名、布置课程作业，家长看到的是同一页。',
    ],
    more: [
      'The example school is open to everybody. Its people are made up.',
      'Sekolah contoh terbuka kepada semua. Orang di dalamnya hanya rekaan.',
      '示范学校人人都能看，里面的人物是虚构的。',
    ],
    go: 'school',
    button: ['Try the example school', 'Cuba sekolah contoh', '试试示范学校'],
  },
  {
    id: 'care',
    name: ['Finding help', 'Mencari bantuan', '寻找帮助'],
    shot: 'places',
    title: ['Hospitals and centres near you', 'Hospital dan pusat berdekatan anda', '您附近的医院和中心'],
    text: [
      'A list and a map of 278 real places in Malaysia, with filters for speech, hearing, movement and more.',
      'Senarai dan peta 278 tempat sebenar di Malaysia, dengan penapis untuk pertuturan, pendengaran, pergerakan dan lain-lain.',
      '马来西亚278个真实地点的名单和地图，可以按言语、听力、动作等筛选。',
    ],
    more: [
      'Families can also write to therapists here. We check every therapist first, and the first ones are still being found.',
      'Keluarga juga boleh menulis kepada ahli terapi di sini. Kami menyemak setiap ahli terapi dahulu, dan kami masih mencari yang pertama.',
      '家庭也可以在这里写信给治疗师。每位治疗师我们都会先核实，目前还在寻找第一批。',
    ],
    go: 'places',
    button: ['Look near you', 'Cari berdekatan anda', '看看附近'],
  },
];

export const PRIVATE: { icon: string; text: T3 }[] = [
  {
    icon: 'cam',
    text: [
      'The camera helpers are off until you switch them on. They work on your own device. No picture is sent or kept.',
      'Pembantu kamera ditutup sehingga anda membukanya. Ia berfungsi pada peranti anda sendiri. Tiada gambar dihantar atau disimpan.',
      '摄像头功能默认关闭，由您打开。它只在您的设备上运行，不发送也不保存画面。',
    ],
  },
  {
    icon: 'chat',
    text: [
      'Children cannot write to each other. When they play with a friend, they send small pictures.',
      'Kanak-kanak tidak boleh menulis kepada satu sama lain. Semasa bermain dengan kawan, mereka menghantar gambar kecil.',
      '孩子之间不能互相写信。和朋友一起玩时，只能发送小图片。',
    ],
  },
  {
    icon: 'shield',
    text: [
      'There are no adverts, and we do not sell anybody’s data.',
      'Tiada iklan, dan kami tidak menjual data sesiapa.',
      '没有广告，我们也不出售任何人的资料。',
    ],
  },
  {
    icon: 'nonet',
    text: [
      'Lessons, stories, games and hand signs can be packed for a trip and work without internet.',
      'Pelajaran, cerita, permainan dan bahasa isyarat boleh dibungkus untuk perjalanan dan berfungsi tanpa internet.',
      '课程、故事、游戏和手语可以先下载好，出门没有网络也能用。',
    ],
  },
];

export const FAQ: { q: T3; a: T3 }[] = [
  {
    q: ['Which children is it for?', 'Untuk kanak-kanak yang mana?', '适合哪些孩子？'],
    a: [
      'Children aged 3 to 8, and older children who learn at that level. We thought of children with autism, ADHD, dyslexia, speech delay or hearing loss when we built it. Every child can use it.',
      'Kanak-kanak berumur 3 hingga 8 tahun, dan kanak-kanak lebih besar yang belajar pada tahap itu. Kami memikirkan kanak-kanak dengan autisme, ADHD, disleksia, kelewatan pertuturan atau masalah pendengaran semasa membinanya. Semua kanak-kanak boleh menggunakannya.',
      '3到8岁的孩子，以及学习程度相近的大孩子。设计时我们想到自闭症、多动症、阅读障碍、语言发展迟缓和听力障碍的孩子。每个孩子都可以用。',
    ],
  },
  {
    q: ['Does it replace therapy or school?', 'Adakah ia menggantikan terapi atau sekolah?', '它能代替治疗或学校吗？'],
    a: [
      'No. It is practice for the time in between, and it does not diagnose anything. Please talk to a doctor or a therapist about your child’s health.',
      'Tidak. Ia latihan untuk masa di antaranya, dan ia tidak membuat diagnosis. Sila berbincang dengan doktor atau ahli terapi tentang kesihatan anak anda.',
      '不能。它是平时的练习，不做任何诊断。孩子的健康问题请咨询医生或治疗师。',
    ],
  },
  {
    q: ['Are there tests?', 'Adakah ujian?', '有考试吗？'],
    a: [
      'At the end of a class there are ten questions without a clock. A child can do them again as often as needed. You see the result in the Care Circle.',
      'Pada akhir setiap kelas ada sepuluh soalan tanpa had masa. Anak boleh mengulanginya seberapa kerap yang perlu. Anda melihat keputusannya dalam Bulatan Penjagaan.',
      '每个班级结束时有十道题，不限时间，可以重做很多次。您可以在关爱圈里看到结果。',
    ],
  },
  {
    q: ['What does it cost?', 'Berapakah harganya?', '要多少钱？'],
    a: [
      'Nothing at the moment. Every plan is free while we are building, and nobody has to enter a card. We will tell you before that changes.',
      'Percuma buat masa ini. Semua pelan percuma semasa kami masih membina, dan tiada sesiapa perlu memasukkan kad. Kami akan memberitahu anda sebelum itu berubah.',
      '目前免费。建设期间所有方案都不收费，也不用填银行卡。要改变时我们会先通知您。',
    ],
  },
  {
    q: ['Who makes it?', 'Siapakah yang membuatnya?', '是谁做的？'],
    a: [
      'Three students in Malaysia. We wrote the lessons ourselves and sorted them by the six areas of the national preschool curriculum of 2026. The ministry has not reviewed them.',
      'Tiga orang pelajar di Malaysia. Kami menulis pelajaran sendiri dan menyusunnya mengikut enam bidang kurikulum prasekolah kebangsaan 2026. Kementerian belum menyemaknya.',
      '马来西亚的三名大学生。课程是我们自己写的，按2026年国家学前课程的六个领域分类，教育部没有审核过。',
    ],
  },
  {
    q: ['Which device do I need?', 'Peranti apakah yang diperlukan?', '需要什么设备？'],
    a: [
      'A phone, tablet or computer with an up-to-date browser. There is nothing to install. The 3D games run better on a device from the last five years.',
      'Telefon, tablet atau komputer dengan pelayar yang dikemas kini. Tiada apa-apa perlu dipasang. Permainan 3D berjalan lebih lancar pada peranti yang dibuat dalam lima tahun kebelakangan ini.',
      '手机、平板或电脑，用较新的浏览器就行，不用安装。3D游戏在近五年的设备上更流畅。',
    ],
  },
];

export interface Person {
  id: string;
  full: string;
  role: T3;
  study: string;
  text: T3;
  ig: string;
  li: string;
}
export const TEAM: Person[] = [
  {
    id: 'thant',
    full: 'Thant Zaw Aung',
    role: ['Leader, web developer', 'Ketua, pembangun web', '队长、网页开发'],
    study: 'BSc IT (Networking & Security)',
    text: [
      'Thant has been writing code for six years and has taught children with special needs. He builds the app.',
      'Thant telah menulis kod selama enam tahun dan pernah mengajar kanak-kanak berkeperluan khas. Dia membina aplikasi ini.',
      'Thant写程序六年，也教过有特殊需要的孩子。这个应用由他开发。',
    ],
    ig: 'tzaa_za',
    li: 'thant-zaw-aung-5aa5192ab',
  },
  {
    id: 'fatima',
    full: 'Fatima Abdullah',
    role: ['Secretary, treasurer', 'Setiausaha, bendahari', '秘书、财务'],
    study: 'BSc Computer Science',
    text: [
      'Fatima has been writing code for three years and knows people with special needs well. She keeps the plan and the budget.',
      'Fatima telah menulis kod selama tiga tahun dan biasa bergaul dengan orang berkeperluan khas. Dia menjaga rancangan dan belanjawan.',
      'Fatima写程序三年，也熟悉有特殊需要的人。她负责计划和预算。',
    ],
    ig: '5ati3a',
    li: 'fatima-abdullah-24135667abc',
  },
  {
    id: 'chelsea',
    full: 'Chelsea Choo Minshe',
    role: ['Marketing lead', 'Ketua pemasaran', '市场负责人'],
    study: 'BSc Computer Science',
    text: [
      'Chelsea has been writing code for three years and has taught young learners. She talks to families and tries every new part first.',
      'Chelsea telah menulis kod selama tiga tahun dan pernah mengajar kanak-kanak kecil. Dia berhubung dengan keluarga dan mencuba setiap bahagian baharu dahulu.',
      'Chelsea写程序三年，也教过小朋友。她负责和家庭沟通，并最先试用每个新功能。',
    ],
    ig: '3helsea',
    li: 'chelsea-choo-981099366',
  },
];

/** Why the app exists; its translations are in strings.ts. */
export const WHY =
  'A sudden sound can end a lesson. Some children say what they want with pictures, some with their hands, and some need a short lesson and a long break. We are three students in Malaysia, two of us have taught children, and we are building an app that starts from there.';
/** The five parts of a lesson: picture, name, what happens; translated in strings.ts. */
export const STEPS: [pic: string, name: string, text: string][] = [
  ['rooms/calm', 'Warm up', 'One question from an earlier lesson.'],
  ['rooms/look', 'Look', 'Two to four pictures or short films, read aloud.'],
  ['rooms/practice', 'Together', 'The child counts, sorts and builds. Help comes after one wrong try.'],
  ['rooms/lessons', 'Your turn', 'Five questions. One that went wrong comes back at the end.'],
  ['scenes/tidy', 'At home', 'One small thing to do away from the screen.'],
];

/** What is still missing, said openly. */
export const NEXT: T3[] = [
  [
    'A Deaf signer goes through all 71 signs with us.',
    'Seorang pengguna bahasa isyarat yang pekak menyemak semua 71 isyarat bersama kami.',
    '请一位聋人手语使用者和我们一起核对全部71个手势。',
  ],
  [
    'A therapist and a teacher review the lessons, the guides and the calm corner.',
    'Seorang ahli terapi dan seorang guru menyemak pelajaran, panduan dan sudut tenang.',
    '请一位治疗师和一位老师审阅课程、指南和安静角。',
  ],
  [
    'The first therapists join, so that families can write to them.',
    'Ahli terapi yang pertama menyertai, supaya keluarga boleh menulis kepada mereka.',
    '第一批治疗师加入，家庭就能写信给他们。',
  ],
  ['Apps for the App Store and Google Play.', 'Aplikasi untuk App Store dan Google Play.', '推出App Store和Google Play的应用。'],
];
