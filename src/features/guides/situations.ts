/* What grown-ups see, and what helps in that minute. Written by us in plain words from the public advice listed in sources.ts.
   Every line is [English, Bahasa Melayu, Chinese]. */
export type L = readonly [en: string, ms: string, zh: string];
export type Where = 'home' | 'class' | 'around';

export interface Situation {
  id: string;
  e: string;
  title: L;
  why: L;
  now: readonly L[];
  say: L;
  next: Record<Where, L>;
  /** a page of the app that helps with it */
  tool?: { route: string; name: string };
  from: readonly string[];
}

export const SITUATIONS: readonly Situation[] = [
  {
    id: 'loud',
    e: '👂',
    title: ['Covers their ears', 'Menutup telinga', '捂住耳朵'],
    why: [
      'The sound hurts or is too much for them right now.',
      'Bunyi itu menyakitkan atau terlalu kuat untuk mereka sekarang.',
      '这个声音让他们难受，现在实在受不了。',
    ],
    now: [
      [
        'Move away from the sound, or turn it down.',
        'Jauhkan diri daripada bunyi itu, atau perlahankannya.',
        '离开声音的来源，或者把声音关小。',
      ],
      ['Offer headphones or ear muffs.', 'Tawarkan fon kepala atau penutup telinga.', '给他们耳机或耳罩。'],
      [
        'Say little. Wait until the hands come down.',
        'Kurangkan bercakap. Tunggu sehingga tangan diturunkan.',
        '少说话，等他们把手放下来。',
      ],
    ],
    say: ['It is loud. Let’s go where it is quiet.', 'Bising di sini. Mari ke tempat yang senyap.', '这里很吵。我们去安静的地方。'],
    next: {
      home: [
        'Tell them before the blender, the vacuum cleaner or fireworks start.',
        'Beritahu mereka sebelum pengisar, penyedut hampagas atau bunga api bermula.',
        '在开搅拌机、吸尘器或放烟花之前先告诉他们。',
      ],
      class: [
        'Let them go into the hall two minutes before the others and sit near the door.',
        'Biar mereka masuk dewan dua minit lebih awal dan duduk dekat pintu.',
        '让他们比别人早两分钟进礼堂，坐在靠门的地方。',
      ],
      around: [
        'Keep one quiet table in the canteen, away from the kitchen and the bell.',
        'Sediakan satu meja senyap di kantin, jauh dari dapur dan loceng.',
        '在食堂留一张安静的桌子，远离厨房和铃声。',
      ],
    },
    from: ['nhs-autism'],
  },
  {
    id: 'meltdown',
    e: '🌧️',
    title: ['Cries, shouts or drops to the floor', 'Menangis, menjerit atau baring di lantai', '大哭、大叫或躺在地上'],
    why: [
      'Everything became too much at once. In a meltdown a child cannot stop by trying harder.',
      'Semuanya menjadi terlalu banyak sekali gus. Semasa ledakan emosi, anak tidak boleh berhenti walaupun cuba.',
      '一下子太多事情承受不了。情绪崩溃的时候，孩子再努力也停不下来。',
    ],
    now: [
      [
        'Make it safe: move hard things and other children away.',
        'Pastikan selamat: alihkan benda keras dan anak-anak lain.',
        '先保证安全：移开硬的东西，请其他孩子离开。',
      ],
      [
        'Stay near and quiet. No questions. Touch only if they like it.',
        'Berada dekat dan diam. Jangan bertanya. Sentuh hanya jika mereka suka.',
        '安静地陪在旁边。不要问问题。他们喜欢才碰他们。',
      ],
      [
        'Give it time. Offer water when the breathing slows.',
        'Beri masa. Tawarkan air apabila nafas kembali perlahan.',
        '给他们时间。等呼吸慢下来，再递一点水。',
      ],
    ],
    say: ['You are safe. I am here.', 'Kamu selamat. Saya ada di sini.', '你很安全，我在这里。'],
    next: {
      home: [
        'Write down what happened just before. After a few times you will see a pattern.',
        'Tulis apa yang berlaku sejurus sebelum itu. Selepas beberapa kali anda akan nampak coraknya.',
        '记下之前发生了什么。几次之后就能看出规律。',
      ],
      class: [
        'Agree on a sign and a place they can use before it gets that far.',
        'Setujukan satu isyarat dan satu tempat yang boleh digunakan sebelum keadaan menjadi teruk.',
        '约定一个手势和一个地方，让他们在崩溃之前可以用。',
      ],
      around: [
        'Walk the other children on, so nobody stands and watches. Then tell the teacher what you saw.',
        'Bawa anak-anak lain pergi supaya tiada yang menonton. Kemudian beritahu guru apa yang anda lihat.',
        '带其他孩子离开，不要让人围观。之后告诉老师您看到了什么。',
      ],
    },
    tool: { route: 'learn-grow-emo', name: 'Practise feelings when it is calm' },
    from: ['nhs-autism'],
  },
  {
    id: 'change',
    e: '📅',
    title: ['Upset because plans changed', 'Sedih kerana rancangan berubah', '因为计划改变而难过'],
    why: [
      'Knowing what comes next makes the day feel safe. A surprise takes that away.',
      'Mengetahui apa yang seterusnya membuat hari terasa selamat. Kejutan menghilangkan rasa itu.',
      '知道接下来要做什么，一天才有安全感。突然的改变会把它打乱。',
    ],
    now: [
      [
        'Say what stays the same first, then the one thing that is different.',
        'Sebut dahulu apa yang sama, kemudian satu perkara yang berbeza.',
        '先说什么没有变，再说哪一件事不一样。',
      ],
      ['Show it with a picture, or draw it.', 'Tunjukkan dengan gambar, atau lukiskan.', '用图片给他们看，或者画出来。'],
      [
        'Give them something to do while they wait.',
        'Beri mereka sesuatu untuk dibuat sementara menunggu.',
        '等待的时候给他们一点事情做。',
      ],
    ],
    say: [
      'First shoes, then the car. The park is tomorrow.',
      'Mula-mula kasut, kemudian kereta. Taman esok.',
      '先穿鞋，再上车。公园明天去。',
    ],
    next: {
      home: [
        'Tell them about a change as early as you can, and again on the day.',
        'Beritahu tentang perubahan seawal mungkin, dan sekali lagi pada harinya.',
        '有改变时尽早说，当天再提醒一次。',
      ],
      class: [
        'Put the day on the wall in pictures and change the picture in front of them.',
        'Tampal jadual hari bergambar di dinding dan tukar gambar di hadapan mereka.',
        '把一天的安排用图片贴在墙上，有改变时当着他们的面换图片。',
      ],
      around: [
        'Tell the teacher early about drills, visitors or a closed door.',
        'Beritahu guru awal tentang latihan kecemasan, pelawat atau pintu yang ditutup.',
        '有演习、访客或哪扇门要关，提前告诉老师。',
      ],
    },
    from: ['nhs-autism'],
  },
  {
    id: 'move',
    e: '🏃',
    title: ['Cannot sit still', 'Tidak boleh duduk diam', '坐不住'],
    why: [
      'Moving helps some children listen. Sitting still takes all their attention.',
      'Bergerak membantu sesetengah anak mendengar. Duduk diam menggunakan semua tumpuan mereka.',
      '有些孩子动一动才听得进去。安静坐着反而用尽了他们的注意力。',
    ],
    now: [
      [
        'Give a job that moves: carry the books, wipe the board.',
        'Beri tugas yang bergerak: bawa buku, padam papan.',
        '给他们一个能走动的任务：搬书、擦黑板。',
      ],
      [
        'Make the task smaller. One part, then a break.',
        'Kecilkan tugas. Satu bahagian, kemudian rehat.',
        '把任务变小。做完一部分就休息。',
      ],
      [
        'Let them stand, or hold something small.',
        'Biar mereka berdiri, atau pegang sesuatu yang kecil.',
        '让他们站着，或者手里拿个小东西。',
      ],
    ],
    say: [
      'Take this to the office, please. Then we do two more.',
      'Tolong hantar ini ke pejabat. Kemudian kita buat dua lagi.',
      '请把这个送去办公室，然后我们再做两题。',
    ],
    next: {
      home: [
        'Do homework in short rounds with a dance or a run in between.',
        'Buat kerja rumah dalam pusingan pendek dengan menari atau berlari di antaranya.',
        '作业分成几小段，中间跳跳舞或跑一跑。',
      ],
      class: [
        'Plan a movement break for the whole class, so no child is singled out.',
        'Rancang rehat bergerak untuk seluruh kelas supaya tiada anak yang diasingkan.',
        '安排全班一起活动休息，这样不会只针对某个孩子。',
      ],
      around: [
        'Start a running game at break. They need that time most.',
        'Mulakan permainan berlari semasa rehat. Mereka paling memerlukan masa itu.',
        '课间带他们玩跑步游戏，他们最需要这段时间。',
      ],
    },
    tool: { route: 'clips', name: 'Short clips to move along with' },
    from: ['cdc-adhd'],
  },
  {
    id: 'start',
    e: '🐢',
    title: ['Does not start the work', 'Tidak mula membuat kerja', '不开始做功课'],
    why: [
      'The task may look too big, or they do not know the first step.',
      'Tugas mungkin nampak terlalu besar, atau mereka tidak tahu langkah pertama.',
      '任务看起来太大，或者不知道第一步该做什么。',
    ],
    now: [
      [
        'Sit next to them and do the first one together.',
        'Duduk di sebelah dan buat yang pertama bersama-sama.',
        '坐到旁边，一起做第一题。',
      ],
      ['Cover everything except the first line.', 'Tutup semuanya kecuali baris pertama.', '把其他部分遮住，只留第一行。'],
      ['Say one thing, then wait.', 'Sebut satu perkara, kemudian tunggu.', '只说一件事，然后等一等。'],
    ],
    say: [
      'We do number one together. You do number two.',
      'Kita buat nombor satu bersama. Kamu buat nombor dua.',
      '第一题我们一起做，第二题你来做。',
    ],
    next: {
      home: ['Begin with something they can already do.', 'Mulakan dengan sesuatu yang mereka sudah boleh buat.', '从他们已经会的开始。'],
      class: [
        'Write the steps on their desk and tick them off. Give extra time without announcing it.',
        'Tulis langkah di mejanya dan tandakan satu demi satu. Beri masa tambahan tanpa mengumumkannya.',
        '把步骤写在桌上，做完一步勾一步。多给时间，但不要当众说。',
      ],
      around: [
        'If you help in class, tell the teacher which step they got stuck on.',
        'Jika anda membantu di kelas, beritahu guru di langkah mana mereka tersekat.',
        '如果您在课堂上协助，请告诉老师他们卡在哪一步。',
      ],
    },
    from: ['cdc-adhd'],
  },
  {
    id: 'words',
    e: '💬',
    title: ['Says little or nothing', 'Kurang bercakap atau tidak bercakap', '很少说话或不说话'],
    why: [
      'Many children understand far more than they can say. A question can feel like a test.',
      'Ramai anak faham lebih banyak daripada yang mereka boleh sebut. Soalan boleh terasa seperti ujian.',
      '很多孩子听得懂的比说得出的多。被提问可能像在考试。',
    ],
    now: [
      ['Get down to their level, face to face.', 'Turun ke paras mereka, bersemuka.', '蹲下来，和他们面对面。'],
      [
        'Say what they are doing, in a few simple words.',
        'Sebut apa yang mereka sedang buat, dengan beberapa perkataan mudah.',
        '用几个简单的词说出他们正在做的事。',
      ],
      [
        'Wait. Count to ten in your head before you speak again.',
        'Tunggu. Kira sampai sepuluh dalam hati sebelum bercakap lagi.',
        '等一等。心里数到十，再开口。',
      ],
    ],
    say: ['You found the red car!', 'Kamu jumpa kereta merah!', '你找到红色的小车了！'],
    next: {
      home: [
        'Speak the language you feel most at home in. Learning two languages is good for children.',
        'Bercakaplah dalam bahasa yang paling selesa bagi anda. Belajar dua bahasa baik untuk anak.',
        '用您最习惯的语言和他们说话。学两种语言对孩子有好处。',
      ],
      class: [
        'Offer a choice they can point to: a picture, or the thing itself.',
        'Beri pilihan yang boleh ditunjuk: gambar, atau benda itu sendiri.',
        '给他们可以用手指的选择：图片或实物。',
      ],
      around: [
        'Accept pointing, signs and pictures as an answer.',
        'Terima tunjuk jari, isyarat dan gambar sebagai jawapan.',
        '用手指、打手语、指图片都算回答。',
      ],
    },
    tool: { route: 'signs', name: 'Learn hand signs together' },
    from: ['leeds', 'ekhuft', 'worcs'],
  },
  {
    id: 'unclear',
    e: '🗣️',
    title: ['Hard to understand when they talk', 'Sukar difahami apabila bercakap', '说话听不清楚'],
    why: [
      'Some sounds are difficult to make. Being corrected all day makes children stop trying.',
      'Sesetengah bunyi sukar disebut. Asyik dibetulkan membuat anak berhenti mencuba.',
      '有些音很难发。整天被纠正，孩子就不想说了。',
    ],
    now: [
      [
        'Look at them and show that you are listening.',
        'Pandang mereka dan tunjukkan bahawa anda mendengar.',
        '看着他们，让他们知道您在听。',
      ],
      ['Ask them to show you.', 'Minta mereka tunjukkan kepada anda.', '请他们指给您看。'],
      [
        'Say the word back the right way, once. They do not have to repeat it.',
        'Sebut semula perkataan itu dengan betul, sekali sahaja. Mereka tidak perlu mengulangnya.',
        '把那个词正确地说一遍就好，不用要求他们跟着说。',
      ],
    ],
    say: ['Yes, a spoon! You want the spoon.', 'Ya, sudu! Kamu mahu sudu.', '对，勺子！你要勺子。'],
    next: {
      home: [
        'Tell the school the words they use for toilet, water and pain.',
        'Beritahu sekolah perkataan yang mereka guna untuk tandas, air dan sakit.',
        '告诉学校他们怎么说“上厕所”“喝水”和“痛”。',
      ],
      class: [
        'Keep a short list of their own words near your desk.',
        'Simpan senarai pendek perkataan mereka berhampiran meja anda.',
        '在桌边放一张小单子，写上他们自己的说法。',
      ],
      around: [
        'Learn their sign or word for toilet, help and stop.',
        'Pelajari isyarat atau perkataan mereka untuk tandas, tolong dan berhenti.',
        '学会他们表示“厕所”“帮忙”和“停”的手势或词。',
      ],
    },
    from: ['whittington', 'ekhuft'],
  },
  {
    id: 'hear',
    e: '👀',
    title: ['Did not hear, or looks lost', 'Tidak dengar, atau nampak keliru', '没听见，或一脸茫然'],
    why: [
      'Hearing aids help, but noise and distance still swallow words.',
      'Alat bantu dengar membantu, tetapi bunyi bising dan jarak masih menghilangkan perkataan.',
      '助听器有帮助，但噪音和距离还是会让人漏听。',
    ],
    now: [
      [
        'Get their attention first: wave, or tap a shoulder lightly.',
        'Dapatkan perhatian dahulu: lambai, atau tepuk bahu perlahan.',
        '先引起注意：挥挥手，或轻拍肩膀。',
      ],
      [
        'Stand where the light falls on your face. Keep your mouth uncovered.',
        'Berdiri di tempat muka anda diterangi cahaya. Jangan tutup mulut.',
        '站在光线照到脸的地方，不要遮住嘴。',
      ],
      [
        'Say it again in other words, at a normal speed.',
        'Ulang dengan perkataan lain, pada kelajuan biasa.',
        '换一种说法再说一遍，用正常的语速。',
      ],
    ],
    say: ['Look at me. Now: books away.', 'Pandang saya. Sekarang: simpan buku.', '看着我。现在：把书收好。'],
    next: {
      home: ['Check batteries and ear moulds every morning.', 'Periksa bateri dan acuan telinga setiap pagi.', '每天早上检查电池和耳模。'],
      class: [
        'Seat them where they see you and their friends. Write key words down. One person speaks at a time.',
        'Dudukkan mereka di tempat yang nampak anda dan rakan. Tulis kata kunci. Seorang bercakap pada satu masa.',
        '让他们坐在能看到您和同学的地方。写下关键词。一次只有一个人说话。',
      ],
      around: [
        'They may not hear an alarm. Agree who fetches them.',
        'Mereka mungkin tidak dengar penggera. Tentukan siapa yang akan menjemput mereka.',
        '他们可能听不到警报。说好由谁去接他们。',
      ],
    },
    tool: { route: 'signs', name: 'Learn hand signs together' },
    from: ['ndcs'],
  },
  {
    id: 'read',
    e: '📖',
    title: ['Hates reading', 'Tidak suka membaca', '讨厌阅读'],
    why: [
      'Reading may cost them much more effort than it costs others. It has nothing to do with being clever.',
      'Membaca mungkin memerlukan lebih banyak usaha bagi mereka. Ia tiada kaitan dengan kepandaian.',
      '阅读对他们来说可能比别人费力得多，这和聪不聪明没有关系。',
    ],
    now: [
      [
        'Read to them, or take turns line by line.',
        'Bacakan untuk mereka, atau bergilir-gilir baris demi baris.',
        '读给他们听，或者一人一行轮流读。',
      ],
      ['Put a ruler under the line.', 'Letak pembaris di bawah baris.', '用尺子压在正在读的那一行下面。'],
      ['Stop while it still goes well.', 'Berhenti semasa ia masih berjalan baik.', '趁还顺利的时候就停下来。'],
    ],
    say: ['I read this line, you read the next.', 'Saya baca baris ini, kamu baca yang seterusnya.', '我读这一行，你读下一行。'],
    next: {
      home: [
        'Let them listen to books. A story they hear is still a story.',
        'Biar mereka dengar buku audio. Cerita yang didengar tetap cerita.',
        '让他们听有声书。听到的故事也是故事。',
      ],
      class: [
        'Ask in private before they read out loud. Give bigger print and more time.',
        'Tanya secara peribadi sebelum mereka membaca kuat. Beri huruf lebih besar dan lebih masa.',
        '请他们朗读前先私下问一声。给大一点的字和多一点时间。',
      ],
      around: [
        'Put pictures next to words on doors, menus and signs.',
        'Letak gambar di sebelah perkataan pada pintu, menu dan papan tanda.',
        '在门、菜单和标志上，把图片放在文字旁边。',
      ],
    },
    tool: { route: 'learn-cu-s-sounds', name: 'Play the letter sounds game' },
    from: ['nhs-dyslexia', 'dys-scot', 'nemours'],
  },
  {
    id: 'write',
    e: '✏️',
    title: ['Writing is slow or painful', 'Menulis perlahan atau menyakitkan', '写字很慢或很吃力'],
    why: [
      'The hand is working so hard that nothing is left for the idea.',
      'Tangan bekerja terlalu kuat sehingga tiada tenaga untuk idea.',
      '手太费力了，就没有力气想内容。',
    ],
    now: [
      ['Let them say the answer while you write it.', 'Biar mereka sebut jawapan sementara anda menulisnya.', '让他们说答案，您来写。'],
      ['Ask for fewer lines.', 'Minta baris yang lebih sedikit.', '少写几行。'],
      ['Talk about what it says before how it looks.', 'Bincang isi dahulu, kemudian rupanya.', '先谈内容，再谈字写得怎么样。'],
    ],
    say: ['Tell me, and I write it.', 'Beritahu saya, saya tuliskan.', '你说，我来写。'],
    next: {
      home: [
        'Play with dough, pegs and beads. They train the same fingers.',
        'Main doh, penyepit dan manik. Ia melatih jari yang sama.',
        '玩面团、夹子和珠子，练的是同样的手指。',
      ],
      class: [
        'Accept a drawing, a recording or typing as an answer.',
        'Terima lukisan, rakaman atau taipan sebagai jawapan.',
        '画图、录音或打字都可以当作回答。',
      ],
      around: ['Offer to write names on things for them.', 'Tawarkan untuk menulis nama pada barang mereka.', '主动帮他们在物品上写名字。'],
    },
    tool: { route: 'learn-make-write', name: 'Trace letters with a finger' },
    from: ['nhs-dyslexia', 'nemours'],
  },
  {
    id: 'hit',
    e: '✋',
    title: ['Hits, bites or throws things', 'Memukul, menggigit atau membaling barang', '打人、咬人或扔东西'],
    why: [
      'It is often the fastest way they have to say stop, no or help.',
      'Selalunya itulah cara terpantas bagi mereka untuk berkata berhenti, tidak atau tolong.',
      '这常常是他们表达“停”“不要”或“帮我”最快的办法。',
    ],
    now: [
      ['Move the others away first. Keep your voice low.', 'Alihkan orang lain dahulu. Rendahkan suara.', '先让其他人离开，把声音放低。'],
      ['Block gently and use very few words.', 'Halang dengan lembut dan guna sedikit perkataan sahaja.', '轻轻挡住，话越少越好。'],
      [
        'When it is calm, give them the word or the sign for what they wanted.',
        'Apabila tenang, beri perkataan atau isyarat untuk apa yang mereka mahu.',
        '平静之后，教他们用词语或手势说出想要的。',
      ],
    ],
    say: ['Stop. Show me “stop”.', 'Berhenti. Tunjukkan “berhenti”.', '停。用手势告诉我“停”。'],
    next: {
      home: [
        'If someone gets hurt or it happens often, ask a doctor or a therapist to help.',
        'Jika ada yang cedera atau kerap berlaku, minta bantuan doktor atau ahli terapi.',
        '如果有人受伤，或经常发生，请找医生或治疗师帮忙。',
      ],
      class: [
        'Look at what came just before: noise, waiting, a hard task.',
        'Lihat apa yang berlaku sebelum itu: bising, menunggu, tugas sukar.',
        '看看之前发生了什么：吵闹、等待，还是太难的任务。',
      ],
      around: [
        'Do not tell them off in front of others. Tell the teacher when, where and with whom.',
        'Jangan marah di hadapan orang lain. Beritahu guru bila, di mana dan dengan siapa.',
        '不要在别人面前责骂。告诉老师时间、地点和当时有谁。',
      ],
    },
    tool: { route: 'signs', name: 'Practise the sign for stop' },
    from: ['nhs-autism'],
  },
  {
    id: 'same',
    e: '🔁',
    title: ['Rocks, flaps or repeats words', 'Menggoyang badan, mengibas tangan atau mengulang kata', '摇晃身体、拍手或重复说话'],
    why: [
      'It calms them, or shows that they are happy. Most of the time it harms nobody.',
      'Ia menenangkan mereka, atau menunjukkan mereka gembira. Kebanyakan masa ia tidak mencederakan sesiapa.',
      '这能让他们平静，或表示他们很开心。多数时候不会伤到任何人。',
    ],
    now: [
      ['Let them.', 'Biarkan mereka.', '随他们去。'],
      [
        'Check if something around them is too loud or too bright.',
        'Periksa jika ada sesuatu yang terlalu bising atau terlalu terang.',
        '看看周围是不是太吵或太亮。',
      ],
      [
        'If it could hurt them, offer something safer that feels similar.',
        'Jika ia boleh mencederakan mereka, tawarkan sesuatu yang lebih selamat dengan rasa yang sama.',
        '如果可能弄伤自己，给他们一个感觉相似但更安全的东西。',
      ],
    ],
    say: ['Take your time.', 'Ambil masa kamu.', '慢慢来。'],
    next: {
      home: [
        'Explain it to brothers, sisters and grandparents, so nobody tells them off.',
        'Terangkan kepada adik-beradik serta datuk dan nenek supaya tiada yang memarahi mereka.',
        '向兄弟姐妹和长辈解释，免得有人责怪他们。',
      ],
      class: [
        'Tell the class that people calm down in different ways.',
        'Beritahu kelas bahawa setiap orang bertenang dengan cara berbeza.',
        '告诉全班，每个人让自己平静的方式都不一样。',
      ],
      around: ['Do not ask them to stop.', 'Jangan minta mereka berhenti.', '不要叫他们停下来。'],
    },
    from: ['nhs-autism'],
  },
  {
    id: 'alone',
    e: '🤝',
    title: ['Plays alone', 'Bermain seorang diri', '自己一个人玩'],
    why: [
      'Some children want friends and do not know how to begin. Others need the quiet.',
      'Ada anak yang mahu berkawan tetapi tidak tahu cara bermula. Ada yang memerlukan ketenangan.',
      '有的孩子想交朋友，却不知道怎么开始；有的需要安静。',
    ],
    now: [
      [
        'Watch first. Are they content, or looking at the others?',
        'Perhatikan dahulu. Adakah mereka selesa, atau memandang yang lain?',
        '先观察。他们自得其乐，还是在看别人？',
      ],
      ['Invite one child, not a whole group.', 'Ajak seorang anak, bukan satu kumpulan.', '只邀请一个孩子，不要一大群。'],
      ['Choose a game with clear turns.', 'Pilih permainan dengan giliran yang jelas.', '选一个轮流玩、规则清楚的游戏。'],
    ],
    say: [
      'Would you like to build with Sam, or on your own?',
      'Kamu mahu bina dengan Sam, atau sendiri?',
      '你想和 Sam 一起搭，还是自己搭？',
    ],
    next: {
      home: [
        'Invite one friend for one hour, with a plan for what to play.',
        'Jemput seorang kawan selama satu jam, dengan rancangan permainan.',
        '邀请一个朋友来玩一小时，先想好玩什么。',
      ],
      class: ['Give the two of them a job to do together.', 'Beri mereka berdua satu tugas bersama.', '给他们两个人一起完成的任务。'],
      around: [
        'Have one corner with a calm game at break.',
        'Sediakan satu sudut dengan permainan tenang semasa rehat.',
        '课间留一个角落，放一个安静的游戏。',
      ],
    },
    tool: { route: 'friends', name: 'Play together in the app' },
    from: ['nhs-autism'],
  },
  {
    id: 'eat',
    e: '🍽️',
    title: ['Eats only a few foods', 'Makan beberapa jenis makanan sahaja', '只吃几种食物'],
    why: [
      'A smell, a colour or the feel of a food can make it impossible to eat.',
      'Bau, warna atau tekstur makanan boleh membuatnya mustahil untuk dimakan.',
      '气味、颜色或口感都可能让他们根本吃不下。',
    ],
    now: [
      ['Put one food they trust on the plate.', 'Letak satu makanan yang mereka percaya di pinggan.', '盘子里放一样他们放心吃的食物。'],
      ['No pressure and no rewards for eating.', 'Jangan paksa dan jangan beri ganjaran untuk makan.', '不要逼，也不要用奖励来换。'],
      [
        'Touching or smelling the new food counts as trying.',
        'Menyentuh atau menghidu makanan baharu dikira mencuba.',
        '摸一摸、闻一闻新食物，也算尝试过了。',
      ],
    ],
    say: ['You can look at it. You do not have to eat it.', 'Kamu boleh tengok. Kamu tidak perlu makan.', '你可以看看它，不用吃。'],
    next: {
      home: [
        'See a doctor if they choke, are often in pain, or stop growing well.',
        'Jumpa doktor jika mereka tercekik, selalu sakit, atau tidak membesar dengan baik.',
        '如果经常呛到、肚子痛或长得不好，请看医生。',
      ],
      class: [
        'Tell the parents what was eaten, without judging it.',
        'Beritahu ibu bapa apa yang dimakan, tanpa menilai.',
        '告诉家长吃了什么，不加评论。',
      ],
      around: [
        'In the canteen, keep the foods apart on the plate.',
        'Di kantin, asingkan makanan di pinggan.',
        '在食堂里，把盘子里的食物分开放。',
      ],
    },
    from: ['nhs-autism'],
  },
  {
    id: 'gate',
    e: '👋',
    title: ['Will not let go in the morning', 'Tidak mahu berpisah pada waktu pagi', '早上不肯分开'],
    why: [
      'Going from home to school is a big change, in a noisy place, early in the day.',
      'Dari rumah ke sekolah ialah perubahan besar, di tempat bising, awal pagi.',
      '从家里到学校是很大的变化，而且一大早就在吵闹的地方。',
    ],
    now: [
      [
        'Keep the goodbye short, and the same every day.',
        'Pendekkan ucapan selamat tinggal, dan sama setiap hari.',
        '告别要短，而且每天都一样。',
      ],
      ['Let them bring one small thing from home.', 'Biar mereka bawa satu barang kecil dari rumah.', '让他们从家里带一样小东西。'],
      ['Give them a job as soon as they are inside.', 'Beri mereka tugas sebaik sahaja masuk.', '一进门就给他们一个小任务。'],
    ],
    say: ['Mama comes back after lunch.', 'Mama datang selepas makan tengah hari.', '妈妈吃过午饭就回来。'],
    next: {
      home: [
        'Practise the way to school, and look at photos of the teacher together.',
        'Berlatih jalan ke sekolah, dan lihat gambar guru bersama-sama.',
        '一起练习走去学校，看看老师的照片。',
      ],
      class: [
        'Be at the door at the same time every morning.',
        'Berada di pintu pada masa yang sama setiap pagi.',
        '每天早上同一时间在门口等他们。',
      ],
      around: [
        'Let them in by a quieter door, or five minutes early.',
        'Benarkan mereka masuk melalui pintu yang lebih senyap, atau lima minit awal.',
        '让他们从安静的门进来，或早五分钟进来。',
      ],
    },
    from: ['nhs-autism'],
  },
  {
    id: 'wait',
    e: '⏰',
    title: ['Cannot wait', 'Tidak boleh menunggu', '等不了'],
    why: [
      '“Soon” does not tell a child how long it takes.',
      '“Sekejap lagi” tidak memberitahu anak berapa lama.',
      '“快了”并没有告诉孩子到底要等多久。',
    ],
    now: [
      [
        'Show how long: a timer, a song, or three fingers.',
        'Tunjukkan berapa lama: pemasa, sebuah lagu, atau tiga jari.',
        '让他们看到要多久：计时器、一首歌，或三根手指。',
      ],
      ['Give them something to hold or count.', 'Beri mereka sesuatu untuk dipegang atau dikira.', '给他们一样东西拿着，或者数一数。'],
      [
        'Praise the waiting at once, even if it was short.',
        'Puji mereka serta-merta kerana menunggu, walaupun sekejap.',
        '等到了就马上表扬，哪怕只等了一会儿。',
      ],
    ],
    say: ['Two more children, then you.', 'Dua orang lagi, kemudian kamu.', '还有两个小朋友，然后就到你。'],
    next: {
      home: [
        'Start with ten seconds and make it a little longer each week.',
        'Mula dengan sepuluh saat dan panjangkan sedikit setiap minggu.',
        '从十秒开始，每周加长一点点。',
      ],
      class: [
        'Give a warning before every change of activity.',
        'Beri amaran sebelum setiap pertukaran aktiviti.',
        '每次换活动之前先提醒。',
      ],
      around: [
        'In a queue, let them be first or last, away from the crowd.',
        'Semasa beratur, biar mereka di hadapan atau di belakang, jauh dari kesesakan.',
        '排队时让他们站第一个或最后一个，离人群远一点。',
      ],
    },
    from: ['cdc-adhd'],
  },
];
