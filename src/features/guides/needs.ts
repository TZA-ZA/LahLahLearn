/* One guide for each kind of need: what it is like, and what to do at home, in class and around the school.
   Every line is [English, Bahasa Melayu, Chinese]. */
import type { L, Where } from './situations';

export interface Need {
  id: string;
  e: string;
  title: L;
  intro: L;
  tips: Record<Where, readonly L[]>;
  ask: L;
  /** situations that often come with it */
  see: readonly string[];
  from: readonly string[];
}

export const NEEDS: readonly Need[] = [
  {
    id: 'unsure',
    e: '❓',
    title: ['Not sure yet', 'Belum pasti', '还不确定'],
    intro: [
      'You do not need a diagnosis to start helping. If something worries you, write it down and ask. Asking early does no harm.',
      'Anda tidak perlu diagnosis untuk mula membantu. Jika ada yang membimbangkan, tulis dan tanya. Bertanya awal tidak mendatangkan mudarat.',
      '不需要诊断结果也可以开始帮忙。有担心就记下来，去问一问。早一点问没有坏处。',
    ],
    tips: {
      home: [
        [
          'For two weeks, write down what you see, when, and what helped.',
          'Selama dua minggu, tulis apa yang anda lihat, bila, dan apa yang membantu.',
          '用两周时间记下：看到什么、什么时候、什么有帮助。',
        ],
        ['Ask the teacher if they see the same.', 'Tanya guru sama ada mereka nampak perkara yang sama.', '问问老师是否也注意到。'],
        ['Have hearing and eyes checked early on.', 'Periksa pendengaran dan penglihatan lebih awal.', '早点检查听力和视力。'],
        [
          'Take your notes to a doctor or a children’s clinic.',
          'Bawa nota anda kepada doktor atau klinik kanak-kanak.',
          '把记录带给医生或儿科诊所。',
        ],
      ],
      class: [
        [
          'Tell parents what you see, with examples. Do not name a condition.',
          'Beritahu ibu bapa apa yang anda lihat, dengan contoh. Jangan namakan sebarang keadaan.',
          '把看到的情况举例告诉家长，不要自己下诊断。',
        ],
        [
          'Try one idea for two weeks and write down what changed.',
          'Cuba satu idea selama dua minggu dan tulis apa yang berubah.',
          '一个办法试两周，记下有什么变化。',
        ],
        ['Ask the parents what works at home.', 'Tanya ibu bapa apa yang berkesan di rumah.', '问家长在家里什么办法有用。'],
        [
          'Offer to write a short note for the doctor.',
          'Tawarkan untuk menulis nota ringkas kepada doktor.',
          '主动提出给医生写一张简短的说明。',
        ],
      ],
      around: [
        [
          'Tell the teacher what you see at the gate, in the canteen or on the bus.',
          'Beritahu guru apa yang anda lihat di pintu pagar, kantin atau bas.',
          '把在校门口、食堂或校车上看到的告诉老师。',
        ],
        [
          'Talk about it in private, never in front of children.',
          'Bincang secara peribadi, jangan di hadapan anak-anak.',
          '私下谈，不要在孩子面前说。',
        ],
        ['Be the same friendly face every day.', 'Jadilah wajah mesra yang sama setiap hari.', '每天都做那张熟悉又亲切的脸。'],
      ],
    },
    ask: [
      'Any doctor or government clinic can send you on to a children’s specialist.',
      'Mana-mana doktor atau klinik kerajaan boleh merujuk anda kepada pakar kanak-kanak.',
      '任何医生或政府诊所都可以把您转介给儿童专科医生。',
    ],
    see: ['meltdown', 'words', 'move', 'read'],
    from: ['nhs-autism', 'cdc-adhd', 'nhs-dyslexia'],
  },
  {
    id: 'autism',
    e: '🧩',
    title: ['Autism', 'Autisme', '自闭症'],
    intro: [
      'Autistic children take in the world in their own way. Sounds, light, touch and sudden changes can be much stronger for them, and things other people only hint at need to be said clearly.',
      'Anak autistik menerima dunia dengan cara tersendiri. Bunyi, cahaya, sentuhan dan perubahan mendadak boleh terasa jauh lebih kuat, dan perkara yang orang lain hanya beri bayangan perlu disebut dengan jelas.',
      '自闭症孩子用自己的方式感受世界。声音、光线、触碰和突然的变化对他们可能强烈得多；别人只是暗示的事情，需要对他们清楚地说出来。',
    ],
    tips: {
      home: [
        ['Keep mornings and evenings in the same order.', 'Kekalkan susunan yang sama setiap pagi dan malam.', '早晚的顺序每天保持一样。'],
        ['Say early what will change, and when.', 'Beritahu awal apa yang akan berubah, dan bila.', '提前说明什么会改变、什么时候改变。'],
        ['Turn down light and noise where you can.', 'Kurangkan cahaya dan bunyi bising di mana boleh.', '尽量把灯光和噪音调低。'],
        [
          'Plan time to rest every day, most of all after school.',
          'Sediakan masa rehat setiap hari, terutama selepas sekolah.',
          '每天安排休息时间，放学后尤其需要。',
        ],
      ],
      class: [
        ['Put the day on the wall in pictures.', 'Tampal jadual hari bergambar di dinding.', '把一天的安排用图片贴在墙上。'],
        [
          'Say what you mean in short, clear words.',
          'Sebut maksud anda dengan perkataan yang pendek dan jelas.',
          '用简短清楚的话说出您的意思。',
        ],
        [
          'Let them rock, flap or hum if it calms them.',
          'Biar mereka bergoyang, mengibas tangan atau berdengung jika ia menenangkan.',
          '如果摇晃、拍手或哼声能让他们平静，就随他们。',
        ],
        [
          'Give them a place to go when it is too much.',
          'Beri mereka tempat untuk pergi apabila terlalu banyak.',
          '受不了的时候，让他们有个地方可以去。',
        ],
      ],
      around: [
        [
          'Warn them before alarms and loud days.',
          'Beri amaran sebelum penggera dan hari yang bising.',
          '警报响之前和吵闹的日子，提前告诉他们。',
        ],
        [
          'Use the same words and pictures as the teacher.',
          'Guna perkataan dan gambar yang sama seperti guru.',
          '和老师用同样的词语和图片。',
        ],
        ['Ask once, then give them time to answer.', 'Tanya sekali, kemudian beri masa untuk menjawab.', '问一次，然后给他们时间回答。'],
      ],
    },
    ask: [
      'Talk to a doctor or a therapist if someone gets hurt, or if sleep, food or getting to school have become very hard.',
      'Berbincang dengan doktor atau ahli terapi jika ada yang cedera, atau jika tidur, makan atau ke sekolah menjadi sangat sukar.',
      '如果有人受伤，或睡觉、吃饭、上学变得非常困难，请找医生或治疗师谈谈。',
    ],
    see: ['loud', 'change', 'meltdown', 'same'],
    from: ['nhs-autism'],
  },
  {
    id: 'adhd',
    e: '⚡',
    title: ['ADHD', 'ADHD', '多动症（ADHD）'],
    intro: [
      'Children with ADHD often know what to do and find it hard to do it at the right moment. Clear steps, quick praise and room to move help them show what they can do.',
      'Anak dengan ADHD selalunya tahu apa yang perlu dibuat tetapi sukar melakukannya pada masa yang tepat. Langkah yang jelas, pujian segera dan ruang untuk bergerak membantu mereka menunjukkan kebolehan.',
      '多动症孩子常常知道该做什么，却很难在对的时候做到。清楚的步骤、及时的表扬和活动的空间，能让他们展现能力。',
    ],
    tips: {
      home: [
        [
          'Go to them and give one instruction at a time.',
          'Pergi kepada mereka dan beri satu arahan pada satu masa.',
          '走到他们身边，一次只说一个指令。',
        ],
        [
          'Praise at once, and say exactly what was good.',
          'Puji serta-merta dan sebut dengan tepat apa yang baik.',
          '马上表扬，说清楚哪里做得好。',
        ],
        [
          'Give bag, shoes and homework a fixed place.',
          'Tetapkan tempat untuk beg, kasut dan kerja rumah.',
          '书包、鞋子和作业都放在固定的地方。',
        ],
        [
          'Keep work short, and let them move between the parts.',
          'Pendekkan kerja, dan biar mereka bergerak di antara bahagian.',
          '功课分成小段，中间让他们动一动。',
        ],
      ],
      class: [
        [
          'Say what you expect, and say it again before each change.',
          'Beritahu apa yang anda harapkan, dan ulang sebelum setiap pertukaran.',
          '说清楚您的要求，每次转换活动前再说一遍。',
        ],
        [
          'Make tasks shorter, offer a choice and give extra time.',
          'Pendekkan tugas, beri pilihan dan masa tambahan.',
          '把任务缩短，给选择，也给多一点时间。',
        ],
        ['Seat them away from the door and the window.', 'Dudukkan mereka jauh dari pintu dan tingkap.', '让他们坐得离门和窗远一点。'],
        [
          'Send home a small card each day: one goal and how it went.',
          'Hantar kad kecil ke rumah setiap hari: satu matlamat dan hasilnya.',
          '每天带一张小卡片回家：一个目标，以及做得怎么样。',
        ],
      ],
      around: [
        [
          'Give them jobs with a clear beginning and end.',
          'Beri tugas dengan permulaan dan penghujung yang jelas.',
          '给他们有明确开始和结束的任务。',
        ],
        ['Say what to do: “walk, please”.', 'Sebut apa yang perlu dibuat: “sila berjalan”.', '直接说该怎么做：“请慢慢走”。'],
        ['Let them run at break.', 'Biar mereka berlari semasa rehat.', '课间让他们跑一跑。'],
      ],
    },
    ask: [
      'A doctor can check for ADHD. Bring notes from home and from school.',
      'Doktor boleh memeriksa ADHD. Bawa nota dari rumah dan sekolah.',
      '医生可以检查是否有多动症。请带上家里和学校的记录。',
    ],
    see: ['move', 'start', 'wait', 'hit'],
    from: ['cdc-adhd'],
  },
  {
    id: 'dyslexia',
    e: '📖',
    title: ['Dyslexia', 'Disleksia', '阅读障碍'],
    intro: [
      'Dyslexia makes reading, writing and spelling hard work. It does not affect how clever a child is.',
      'Disleksia menyukarkan membaca, menulis dan mengeja. Ia tidak menjejaskan kepandaian anak.',
      '阅读障碍会让读、写和拼写变得很费力，但不影响孩子的聪明程度。',
    ],
    tips: {
      home: [
        [
          'Read to them every day, even when they can read.',
          'Bacakan untuk mereka setiap hari, walaupun mereka sudah boleh membaca.',
          '每天读给他们听，就算他们已经会读。',
        ],
        [
          'Help them find things they are good at and enjoy.',
          'Bantu mereka mencari perkara yang mereka mahir dan suka.',
          '帮他们找到自己擅长又喜欢的事。',
        ],
        [
          'Use audiobooks, and let them say their answers.',
          'Guna buku audio, dan biar mereka sebut jawapan.',
          '用有声书，让他们用说的来回答。',
        ],
        [
          'Practise a little every day and stop before they are tired.',
          'Berlatih sedikit setiap hari dan berhenti sebelum mereka letih.',
          '每天练一点，在累之前就停。',
        ],
      ],
      class: [
        [
          'Teach sounds and letters in small steps, and come back to them often.',
          'Ajar bunyi dan huruf dalam langkah kecil, dan ulang selalu.',
          '把发音和字母分成小步骤教，并经常复习。',
        ],
        [
          'Give clear, bigger print. Try coloured paper and ask what is easiest.',
          'Beri cetakan yang jelas dan besar. Cuba kertas berwarna dan tanya yang mana paling mudah.',
          '用清楚的大字。试试彩色纸，问他们哪种最好读。',
        ],
        [
          'Give more time, and mark what they know before how they spell.',
          'Beri lebih masa, dan nilai apa yang mereka tahu sebelum ejaan.',
          '多给时间。先看他们懂了什么，再看拼写。',
        ],
        ['Ask in private before they read out loud.', 'Tanya secara peribadi sebelum mereka membaca kuat.', '请他们朗读前先私下问一声。'],
      ],
      around: [
        [
          'Put pictures next to words on doors, menus and lists.',
          'Letak gambar di sebelah perkataan pada pintu, menu dan senarai.',
          '在门、菜单和清单上，把图片放在文字旁边。',
        ],
        [
          'Read a letter out loud when someone looks unsure. Parents can have dyslexia too.',
          'Bacakan surat jika seseorang nampak tidak pasti. Ibu bapa juga boleh ada disleksia.',
          '看到有人不确定时，把信读出来。家长也可能有阅读障碍。',
        ],
        ['Never joke about reading or spelling.', 'Jangan bergurau tentang membaca atau mengeja.', '绝不拿阅读或拼写开玩笑。'],
      ],
    },
    ask: [
      'If reading stays hard after extra help, ask the school or a dyslexia centre about an assessment.',
      'Jika membaca masih sukar selepas bantuan tambahan, tanya sekolah atau pusat disleksia tentang penilaian.',
      '如果加强辅导后阅读仍然困难，请向学校或阅读障碍中心询问评估。',
    ],
    see: ['read', 'write', 'start'],
    from: ['nhs-dyslexia', 'dys-scot', 'nemours'],
  },
  {
    id: 'speech',
    e: '💬',
    title: ['Talking and understanding', 'Bercakap dan memahami', '说话与理解'],
    intro: [
      'Children start talking at different ages, and some find it harder than others. It is nobody’s fault. Playing and talking with you is the best practice there is.',
      'Anak-anak mula bercakap pada umur berbeza, dan ada yang lebih sukar. Ia bukan salah sesiapa. Bermain dan berbual dengan anda ialah latihan terbaik.',
      '每个孩子开口说话的年龄不同，有些孩子会比较难，这不是谁的错。和您一起玩、一起说话就是最好的练习。',
    ],
    tips: {
      home: [
        [
          'Play for ten minutes a day with the television and phone off.',
          'Main sepuluh minit sehari dengan televisyen dan telefon ditutup.',
          '每天玩十分钟，关掉电视和手机。',
        ],
        [
          'Talk about what they look at. Ask fewer questions.',
          'Bercakap tentang apa yang mereka lihat. Kurangkan soalan.',
          '说他们正在看的东西，少问问题。',
        ],
        [
          'Add a word or two to what they say: “car”, “fast red car”.',
          'Tambah satu dua perkataan: “kereta”, “kereta merah laju”.',
          '在他们说的话上加一两个词：“车”，“红色的车，好快”。',
        ],
        ['Speak the language you know best.', 'Bercakap dalam bahasa yang paling anda kuasai.', '用您最熟悉的语言说话。'],
      ],
      class: [
        ['Say their name first, then what you want.', 'Sebut nama mereka dahulu, kemudian apa yang anda mahu.', '先叫名字，再说要做什么。'],
        [
          'Say it and show it: pictures, objects and signs.',
          'Sebut dan tunjukkan: gambar, objek dan isyarat.',
          '一边说一边展示：图片、实物和手势。',
        ],
        ['Wait longer for an answer than feels normal.', 'Tunggu jawapan lebih lama daripada biasa.', '等回答的时间比平常再长一点。'],
        [
          'Say the word back correctly, and go on with the talk.',
          'Sebut semula perkataan dengan betul, dan teruskan perbualan.',
          '把词正确地说一遍，然后继续聊。',
        ],
      ],
      around: [
        ['Point, show and use short sentences.', 'Tunjuk dan guna ayat pendek.', '用手指、用动作，说短句。'],
        ['Accept a picture or a sign as an answer.', 'Terima gambar atau isyarat sebagai jawapan.', '图片或手势都可以当作回答。'],
        ['Do not finish their sentences.', 'Jangan habiskan ayat mereka.', '不要替他们把话说完。'],
      ],
    },
    ask: [
      'A speech and language therapist can help at any age. A hearing test is a good first step.',
      'Ahli terapi pertuturan boleh membantu pada sebarang umur. Ujian pendengaran ialah langkah pertama yang baik.',
      '任何年龄都可以找言语治疗师。先做听力检查是很好的第一步。',
    ],
    see: ['words', 'unclear', 'hear'],
    from: ['leeds', 'ekhuft', 'whittington', 'worcs'],
  },
  {
    id: 'hearing',
    e: '👂',
    title: ['Hearing', 'Pendengaran', '听力'],
    intro: [
      'Deaf children, and children who hear only part of what is said, listen with their eyes as well. Where you stand, the light, and the noise in the room decide how much reaches them.',
      'Anak pekak, dan anak yang mendengar sebahagian sahaja, turut “mendengar” dengan mata. Tempat anda berdiri, cahaya dan bunyi bising menentukan berapa banyak yang sampai kepada mereka.',
      '听障孩子也用眼睛来“听”。您站的位置、光线和房间里的噪音，决定他们能接收到多少。',
    ],
    tips: {
      home: [
        ['Get their attention before you speak.', 'Dapatkan perhatian mereka sebelum bercakap.', '说话之前先引起他们注意。'],
        [
          'Keep your face in the light and your mouth uncovered.',
          'Pastikan muka anda diterangi cahaya dan mulut tidak ditutup.',
          '脸要在光线里，不要遮住嘴。',
        ],
        [
          'Learn signs together, starting with the ones you need most.',
          'Belajar isyarat bersama, bermula dengan yang paling diperlukan.',
          '一起学手语，从最常用的开始。',
        ],
        [
          'Check hearing aids or implants every morning.',
          'Periksa alat bantu dengar atau implan setiap pagi.',
          '每天早上检查助听器或人工耳蜗。',
        ],
      ],
      class: [
        [
          'Seat them where they see you and their friends.',
          'Dudukkan mereka di tempat yang nampak anda dan rakan.',
          '让他们坐在能看到您和同学的地方。',
        ],
        [
          'One person speaks at a time. Point to who is talking.',
          'Seorang bercakap pada satu masa. Tunjuk siapa yang bercakap.',
          '一次只有一个人说话，并指出谁在说。',
        ],
        [
          'Write new words and names down, and check they understood.',
          'Tulis perkataan dan nama baharu, dan semak kefahaman.',
          '把新词和名字写下来，确认他们听懂了。',
        ],
        [
          'Close the door on noise, and plan breaks. Listening is tiring.',
          'Tutup pintu untuk kurangkan bising, dan rancang rehat. Mendengar itu memenatkan.',
          '关上门挡住噪音，安排休息。专心听是很累的。',
        ],
      ],
      around: [
        [
          'Wave or tap a shoulder gently. Do not call from behind.',
          'Lambai atau tepuk bahu perlahan. Jangan panggil dari belakang.',
          '挥手或轻拍肩膀，不要从背后叫。',
        ],
        [
          'Agree who fetches them when there is an alarm.',
          'Tentukan siapa yang menjemput mereka apabila ada penggera.',
          '说好警报响时由谁去接他们。',
        ],
        [
          'Learn four signs: hello, help, toilet and stop.',
          'Belajar empat isyarat: helo, tolong, tandas dan berhenti.',
          '学会四个手势：你好、帮忙、厕所和停。',
        ],
      ],
    },
    ask: [
      'Ask for a hearing test whenever you are in doubt. An audiologist checks and fits hearing aids.',
      'Minta ujian pendengaran bila-bila masa anda ragu. Audiologi memeriksa dan memasang alat bantu dengar.',
      '只要有疑问就去做听力检查。听力师会检查并配戴助听器。',
    ],
    see: ['hear', 'words', 'loud'],
    from: ['ndcs'],
  },
];

/** Public advice we used as our guide */
export const SOURCES: Record<string, { who: string; url: string }> = {
  'nhs-autism': {
    who: 'NHS (UK), autism: help with behaviour',
    url: 'https://www.nhs.uk/conditions/autism/autism-and-everyday-life/help-with-behaviour/',
  },
  'cdc-adhd': { who: 'CDC (USA), ADHD in the classroom', url: 'https://www.cdc.gov/adhd/treatment/classroom.html' },
  'nhs-dyslexia': { who: 'NHS (UK), dyslexia', url: 'https://www.nhs.uk/conditions/dyslexia/' },
  'dys-scot': { who: 'Dyslexia Scotland, information for teachers', url: 'https://dyslexiascotland.org.uk/?p=21526' },
  nemours: { who: 'Nemours KidsHealth, dyslexia factsheet for schools', url: 'https://kidshealth.org/en/parents/dyslexia-factsheet.html' },
  leeds: {
    who: 'Leeds Community Healthcare NHS, early communication',
    url: 'https://leedscommunityhealthcare.nhs.uk/our-services-a-z/child-speech-and-language-therapy/speech-and-language-therapy-toolkit/early-communication/',
  },
  ekhuft: {
    who: 'East Kent Hospitals NHS, helping communication at home',
    url: 'https://leaflets.ekhuft.nhs.uk/how-to-help-your-child-s-communication-skills-at-home/html',
  },
  whittington: { who: 'Whittington Health NHS, speech sounds at home', url: 'https://www.whittington.nhs.uk/default.asp?c=46114' },
  worcs: {
    who: 'Worcestershire Speech and Language Service, top tips',
    url: 'https://www.worcestershire.gov.uk/sites/default/files/2022-09/Top_Tips_for_Expressive_Language.pdf',
  },
  ndcs: { who: 'National Deaf Children’s Society (UK)', url: 'https://www.ndcs.org.uk/node/73' },
};
