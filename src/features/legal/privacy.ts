import type { Doc } from './types';

/* What the app really does with data. When something changes in the code, it has to change here too:
   the tables in supabase/migrations, the server functions, and the outside addresses in the content policy. */
export const PRIVACY: Doc = {
  id: 'privacy',
  name: ['Privacy policy', 'Dasar privasi', '隐私政策'],
  lead: [
    'What we keep about you and your child, why we keep it, and how you see, change or delete it.',
    'Apa yang kami simpan tentang anda dan anak anda, sebabnya, dan cara melihat, mengubah atau memadamnya.',
    '我们保存了您和孩子的哪些资料、为什么保存，以及怎样查看、更改或删除。',
  ],
  s: [
    {
      id: 'short',
      h: ['In short', 'Secara ringkas', '简单来说'],
      b: [
        {
          list: [
            [
              'A grown-up opens the account and decides what the app may use.',
              'Orang dewasa membuka akaun dan menentukan apa yang boleh digunakan oleh aplikasi.',
              '由大人开设账号，并决定应用可以使用什么。',
            ],
            [
              'We keep what the lessons need. There are no adverts, and we do not sell data.',
              'Kami menyimpan apa yang diperlukan oleh pelajaran. Tiada iklan, dan kami tidak menjual data.',
              '我们只保存课程需要的资料。没有广告，也不出售资料。',
            ],
            [
              'The camera helpers work on your own device. No picture or film of your child is sent to us or kept.',
              'Pembantu kamera berfungsi pada peranti anda sendiri. Tiada gambar atau video anak anda dihantar kepada kami atau disimpan.',
              '摄像头功能只在您的设备上运行。孩子的照片或影像不会发送给我们，也不会保存。',
            ],
            [
              'You can delete the account and everything in it yourself, in Settings.',
              'Anda boleh memadam akaun dan semua isinya sendiri, dalam Tetapan.',
              '您可以自己在“设置”里删除账号和里面的所有内容。',
            ],
          ],
        },
      ],
    },
    {
      id: 'who',
      h: ['Who we are', 'Siapa kami', '我们是谁'],
      b: [
        [
          'LahLahLearn is made by three students in Selangor, Malaysia. Under the Personal Data Protection Act 2010 (PDPA) we are the data controller, which means that we are responsible for your data. Write to [lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com) with any question.',
          'LahLahLearn dibuat oleh tiga orang pelajar di Selangor, Malaysia. Di bawah Akta Perlindungan Data Peribadi 2010 (PDPA), kami ialah pengawal data, iaitu kami bertanggungjawab atas data anda. Tulis kepada [lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com) jika ada soalan.',
          'LahLahLearn由马来西亚雪兰莪的三名大学生制作。根据《2010年个人资料保护法令》(PDPA)，我们是资料控制者，对您的资料负责。有任何问题请写信到[lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com)。',
        ],
        [
          'If it is about personal data, start your letter with “Data protection”. We read those letters first.',
          'Jika ia tentang data peribadi, mulakan surat anda dengan “Perlindungan data”. Kami membaca surat itu dahulu.',
          '如果与个人资料有关，来信请以“资料保护”开头，我们会优先阅读。',
        ],
      ],
    },
    {
      id: 'what',
      h: ['What we keep on our server', 'Apa yang kami simpan di pelayan', '我们在服务器上保存什么'],
      b: [
        {
          rows: [
            [
              ['Your account', 'Akaun anda', '您的账号'],
              [
                'Your email address, your name if you give one, and your password in a form that nobody can read.',
                'Alamat e-mel, nama jika anda memberikannya, dan kata laluan dalam bentuk yang tidak boleh dibaca oleh sesiapa.',
                '您的电邮地址、名字（如果您填写），以及任何人都无法读出的加密密码。',
              ],
            ],
            [
              ['Your child', 'Anak anda', '您的孩子'],
              [
                'Name (a nickname is fine), age, girl or boy if you tell us, language, what your child can do already, how your child plays, talks and reacts, what bothers or helps your child, and what your child loves. You can skip every question except the name. We do not ask for a diagnosis and do not guess one. The answers and the notes about what helps can still say something about health, so we keep them only with your clear consent.',
                'Nama (nama panggilan pun boleh), umur, perempuan atau lelaki jika anda beritahu, bahasa, apa yang anak sudah boleh buat, cara anak bermain, bercakap dan bertindak balas, apa yang mengganggu atau membantu anak, dan apa yang anak suka. Semua soalan boleh dilangkau kecuali nama. Kami tidak bertanya tentang diagnosis dan tidak menekanya. Jawapan dan nota tentang apa yang membantu masih boleh menceritakan sesuatu tentang kesihatan, jadi kami menyimpannya hanya dengan persetujuan jelas anda.',
                '名字（昵称也可以）、年龄、性别（如果您告诉我们）、语言、孩子已经会什么、孩子怎样玩、说话和反应、什么会困扰或帮到孩子，以及孩子喜欢什么。除了名字，其他问题都可以跳过。我们不询问诊断，也不猜测诊断。这些回答和笔记仍可能透露健康情况，所以只有您明确同意我们才会保存。',
              ],
            ],
            [
              ['Learning', 'Pembelajaran', '学习'],
              [
                'Lessons, answers, minutes, stars, strengths, and how many calm breaks there were.',
                'Pelajaran, jawapan, minit, bintang, kekuatan, dan bilangan rehat tenang.',
                '课程、答案、学习时间、星星、强项，以及安静休息的次数。',
              ],
            ],
            [
              ['What Pip remembers', 'Apa yang Pip ingat', 'Pip记住的事'],
              [
                'Small things a child tells Pip, such as a favourite colour or the name of a pet. The list is in Pip’s menu, and you can delete every line.',
                'Perkara kecil yang anak beritahu Pip, seperti warna kegemaran atau nama haiwan peliharaan. Senarainya ada dalam menu Pip, dan setiap baris boleh dipadam.',
                '孩子告诉Pip的小事，例如喜欢的颜色或宠物的名字。清单在Pip的菜单里，可以逐条删除。',
              ],
            ],
            [
              ['People around your child', 'Orang di sekeliling anak', '孩子身边的人'],
              [
                'The teachers, therapists and relatives you invite, the notes and goals you share with them, and appointments.',
                'Guru, ahli terapi dan saudara yang anda jemput, nota dan matlamat yang dikongsi, serta janji temu.',
                '您邀请的老师、治疗师和家人，与他们共享的笔记和目标，以及预约。',
              ],
            ],
            [
              ['Emergency contacts', 'Kenalan kecemasan', '紧急联系人'],
              [
                'Names, phone numbers and email addresses of up to three people, if you use Safety watch.',
                'Nama, nombor telefon dan alamat e-mel sehingga tiga orang, jika anda menggunakan Pemantau keselamatan.',
                '如果您使用安全守护：最多三个人的姓名、电话和电邮。',
              ],
            ],
            [
              ['When your child is hurt', 'Apabila anak sakit atau disakiti', '孩子受伤或被伤害时'],
              [
                'If your child tells Pip, or shows with a picture, that something or somebody hurts them: what kind of hurt it was, and when. The words your child used are not kept.',
                'Jika anak memberitahu Pip, atau menunjukkan dengan gambar, bahawa ada yang sakit atau seseorang menyakitinya: apa jenisnya, dan bila. Kata-kata anak tidak disimpan.',
                '如果孩子告诉Pip，或用图片表示哪里痛、有人伤害了自己：是哪一种情况，以及时间。孩子的原话不会保存。',
              ],
            ],
            [
              ['Friends and games', 'Kawan dan permainan', '朋友和游戏'],
              [
                'Which children are friends, and who is in a game together. Pictures and moves in a game are passed on and not kept.',
                'Siapa berkawan dengan siapa, dan siapa bermain bersama. Gambar dan pergerakan dalam permainan dihantar terus dan tidak disimpan.',
                '哪些孩子是朋友，谁在一起玩。游戏中的图片和动作只是传送，不会保存。',
              ],
            ],
            [
              ['World challenge', 'Cabaran dunia', '世界挑战'],
              [
                'An invented name such as Happy Otter, the country, the answers and the stars.',
                'Nama rekaan seperti Happy Otter, negara, jawapan dan bintang.',
                '一个虚构的名字（例如Happy Otter）、国家、答案和星星。',
              ],
            ],
            [
              ['School', 'Sekolah', '学校'],
              [
                'If a school uses LahLahLearn: classes, attendance, what helps a child, homework and notices.',
                'Jika sekolah menggunakan LahLahLearn: kelas, kehadiran, apa yang membantu anak, kerja rumah dan makluman.',
                '如果学校使用LahLahLearn：班级、出勤、什么能帮到孩子、作业和通知。',
              ],
            ],
            [
              ['Messages', 'Mesej', '消息'],
              [
                'What you and a therapist write to each other, and when it was read.',
                'Apa yang anda dan ahli terapi tulis, dan bila ia dibaca.',
                '您和治疗师互相写的内容，以及何时已读。',
              ],
            ],
            [
              ['Posts and letters to us', 'Hantaran dan surat kepada kami', '帖子和给我们的信'],
              [
                'Reviews by parents, what children share in Kids’ corner, reports about posts, and what you write to us. If you ask us to tell you when LahLahLearn launches: your email address, until we have sent that email.',
                'Ulasan ibu bapa, apa yang kanak-kanak kongsi di Sudut kanak-kanak, laporan tentang hantaran, dan apa yang anda tulis kepada kami. Jika anda minta diberitahu apabila LahLahLearn dilancarkan: alamat e-mel anda, sehingga e-mel itu dihantar.',
                '家长的评价、孩子在儿童角分享的内容、相关举报，以及您写给我们的内容。如果您请我们在LahLahLearn正式推出时通知您：您的电邮地址，保存到我们发出那封邮件为止。',
              ],
            ],
            [
              ['Keeping the service safe', 'Menjaga keselamatan perkhidmatan', '保障服务安全'],
              [
                'Counters that stop anybody from flooding the server, kept for two days, and a list of unusual events such as many wrong codes, kept for 180 days.',
                'Kiraan yang menghalang sesiapa daripada membanjiri pelayan, disimpan dua hari, dan senarai kejadian luar biasa seperti banyak kod salah, disimpan 180 hari.',
                '防止有人大量请求的计数器，保存两天；以及异常事件记录（例如多次输错代码），保存180天。',
              ],
            ],
          ],
        },
      ],
    },
    {
      id: 'from',
      h: [
        'Where it comes from, and what you have to give',
        'Dari mana datangnya, dan apa yang perlu diberikan',
        '资料从哪里来，哪些必须提供',
      ],
      b: [
        [
          'From you, when you open the account and answer our questions. From your child, while playing and learning. And from the teachers, therapists, relatives and schools you invite or join.',
          'Daripada anda, semasa membuka akaun dan menjawab soalan kami. Daripada anak anda, semasa bermain dan belajar. Dan daripada guru, ahli terapi, saudara dan sekolah yang anda jemput atau sertai.',
          '来自您：开设账号和回答问题时。来自孩子：玩耍和学习时。也来自您邀请或加入的老师、治疗师、家人和学校。',
        ],
        [
          'You must give an email address, a password and a name for your child (a nickname is enough). Without them we cannot open an account. Everything else is your choice. If you skip a question, the lessons fit your child a little less well, and nothing else changes.',
          'Anda mesti memberi alamat e-mel, kata laluan dan nama anak anda (nama panggilan sudah cukup). Tanpanya kami tidak dapat membuka akaun. Yang lain adalah pilihan anda. Jika satu soalan dilangkau, pelajaran mungkin kurang sesuai dengan anak anda, dan tiada perkara lain yang berubah.',
          '您必须提供电邮地址、密码和孩子的名字（昵称即可），否则无法开设账号。其他都由您决定。跳过某个问题，课程可能没那么贴合孩子，除此之外没有任何影响。',
        ],
      ],
    },
    {
      id: 'device',
      h: ['What stays on your device', 'Apa yang kekal pada peranti anda', '哪些只留在您的设备上'],
      b: [
        {
          list: [
            [
              'Camera: the calm corner, Safety watch, hand signs and move breaks look at the picture on the device itself and throw it away at once. They are off until you switch them on, and the browser asks you as well.',
              'Kamera: sudut tenang, Pemantau keselamatan, bahasa isyarat dan rehat bergerak melihat gambar pada peranti itu sendiri dan membuangnya serta-merta. Semuanya ditutup sehingga anda membukanya, dan pelayar juga akan bertanya.',
              '摄像头：安静角、安全守护、手语和活动休息只在设备上查看画面，看完立刻丢弃。它们默认关闭，由您打开，浏览器也会再问您一次。',
            ],
            [
              'Microphone: the calm helper listens for crying, fast breathing and loud voices. It is off until you switch it on. The device itself listens, second by second, and throws the sound away at once. When your child talks to Pip, the browser turns speech into text. Some browsers send the sound to the company that makes them, for example Google or Apple.',
              'Mikrofon: pembantu tenang mendengar tangisan, nafas laju dan suara kuat. Ia ditutup sehingga anda membukanya. Peranti itu sendiri yang mendengar, saat demi saat, dan membuang bunyi itu serta-merta. Apabila anak bercakap dengan Pip, pelayar menukar pertuturan kepada teks. Sesetengah pelayar menghantar bunyi itu kepada syarikat pembuatnya, contohnya Google atau Apple.',
              '麦克风：安静助手会留意哭声、急促的呼吸和很大的声音。它默认关闭，由您打开。声音只由设备自己一秒一秒地听，听完立刻丢弃。孩子和Pip说话时，由浏览器把语音转成文字。有些浏览器会把声音发送给它的开发公司，例如Google或Apple。',
            ],
            [
              'Drawings and saved pictures, and what the calm corner has learned about your child.',
              'Lukisan dan gambar yang disimpan, serta apa yang sudut tenang pelajari tentang anak anda.',
              '画作和保存的图片，以及安静角对孩子的了解。',
            ],
          ],
        },
      ],
    },
    {
      id: 'why',
      h: ['What we use it for', 'Untuk apa kami menggunakannya', '我们用来做什么'],
      b: [
        {
          list: [
            [
              'To run the lessons and remember how far your child has come.',
              'Untuk menjalankan pelajaran dan mengingati kemajuan anak anda.',
              '提供课程，并记住孩子的进度。',
            ],
            [
              'To show progress to the people you choose.',
              'Untuk menunjukkan kemajuan kepada orang yang anda pilih.',
              '让您选定的人看到进度。',
            ],
            [
              'To send the emails you expect: codes, the weekly report, alerts and invitations.',
              'Untuk menghantar e-mel yang anda jangkakan: kod, laporan mingguan, amaran dan jemputan.',
              '发送您需要的电邮：验证码、每周报告、提醒和邀请。',
            ],
            [
              'To keep the service safe and to repair faults.',
              'Untuk menjaga keselamatan perkhidmatan dan membaiki kerosakan.',
              '保障服务安全和修复故障。',
            ],
          ],
        },
        [
          'We never use a child’s data for advertising, and we build no profiles for anybody else. We may use your data because you agreed to it and because we need it to give you the service.',
          'Kami tidak sekali-kali menggunakan data kanak-kanak untuk iklan, dan kami tidak membina profil untuk orang lain. Kami boleh menggunakan data anda kerana anda bersetuju dan kerana ia diperlukan untuk memberi perkhidmatan ini.',
          '我们绝不把孩子的资料用于广告，也不为他人建立档案。我们使用您的资料，是因为您已同意，也因为提供服务需要它。',
        ],
      ],
    },
    {
      id: 'pip',
      h: ['Pip and artificial intelligence', 'Pip dan kecerdasan buatan', 'Pip与人工智能'],
      b: [
        [
          'Pip is a computer program and not a person. He says so when a child asks. He answers most questions on your device, from books we wrote.',
          'Pip ialah program komputer, bukan manusia. Dia akan memberitahu begitu apabila ditanya. Dia menjawab kebanyakan soalan pada peranti anda, daripada buku yang kami tulis.',
          'Pip是电脑程序，不是真人。孩子问起时，他会这样回答。大多数问题他都在您的设备上，用我们写的书来回答。',
        ],
        [
          'When his books have no answer, you are online and your plan has the AI helper, the question goes to Anthropic, a company in the United States. We send the question, the last few sentences of the talk, your child’s age, class and language, how to speak (for example in short sentences), what your child likes and what Pip remembers. We do not send your child’s name, school or diagnosis. Anthropic normally deletes this within 30 days and does not train its models with it.',
          'Apabila bukunya tiada jawapan, anda dalam talian dan pelan anda ada pembantu AI, soalan itu dihantar kepada Anthropic, sebuah syarikat di Amerika Syarikat. Kami menghantar soalan, beberapa ayat terakhir perbualan, umur, kelas dan bahasa anak, cara bercakap (contohnya ayat pendek), apa yang anak suka dan apa yang Pip ingat. Kami tidak menghantar nama, sekolah atau diagnosis anak. Anthropic biasanya memadamnya dalam 30 hari dan tidak melatih modelnya dengan data itu.',
          '书里没有答案、设备在线、而且您的方案包含AI助手时，问题会发送给美国公司Anthropic。我们会发送问题、对话的最后几句、孩子的年龄、班级和语言、说话方式（例如用短句）、孩子喜欢什么，以及Pip记住的事。我们不发送孩子的名字、学校或诊断。Anthropic通常在30天内删除，也不会用来训练模型。',
        ],
        [
          'Pip also notices when a child says that something hurts, or that somebody hurts them. This is worked out on the device, and by the AI helper when it answers. The parents then get an alert in the app and an email. When it is a grown-up in the family, no alert goes out by itself: it could put the child in more danger. Pip then shows the child who else can help, such as a teacher, or Talian Kasih on [15999](tel:15999). Pip can misunderstand, and he can miss something.',
          'Pip juga perasan apabila anak berkata ada yang sakit, atau seseorang menyakitinya. Ini dinilai pada peranti, dan oleh pembantu AI apabila ia menjawab. Ibu bapa kemudian menerima makluman dalam aplikasi dan e-mel. Jika orang itu ialah orang dewasa dalam keluarga, tiada makluman dihantar secara automatik kerana ia boleh menambah bahaya kepada anak. Pip kemudian menunjukkan siapa lagi yang boleh membantu, seperti cikgu, atau Talian Kasih di [15999](tel:15999). Pip boleh tersalah faham, dan boleh terlepas sesuatu.',
          'Pip也会留意孩子说哪里痛，或有人伤害自己。这在设备上判断；由AI助手回答时，也由它判断。之后家长会在应用里收到提醒，也会收到电邮。如果对方是家里的大人，就不会自动发出提醒，因为那可能让孩子更危险。Pip会告诉孩子还有谁能帮忙，例如老师，或拨打Talian Kasih [15999](tel:15999)。Pip可能误解，也可能漏掉。',
        ],
      ],
    },
    {
      id: 'auto',
      h: ['What the app decides by itself', 'Apa yang diputuskan sendiri oleh aplikasi', '哪些由应用自动决定'],
      b: [
        [
          'A program, and not a person, works out which lesson comes next and how hard it is, when the calm corner opens, and when Safety watch or Pip sends an alert. It uses the answers, the taps and, if you switched them on, the camera and the microphone.',
          'Program, bukan manusia, yang menentukan pelajaran seterusnya dan tahap kesukarannya, bila sudut tenang dibuka, dan bila Pemantau keselamatan atau Pip menghantar amaran. Ia menggunakan jawapan, ketikan dan, jika anda membukanya, kamera dan mikrofon.',
          '下一课学什么、有多难，安静角何时打开，安全守护或Pip何时发出提醒，都由程序而不是真人决定。它依据答案、点击，以及您打开后的摄像头和麦克风。',
        ],
        [
          'Nobody is refused anything, charged or judged because of this. You can change your child’s class yourself and switch off the calm corner and Safety watch. If you think a program got something wrong, write to us and a person will look at it.',
          'Tiada sesiapa ditolak, dikenakan bayaran atau dinilai kerananya. Anda boleh menukar kelas anak anda sendiri serta menutup sudut tenang dan Pemantau keselamatan. Jika anda rasa program itu tersilap, tulis kepada kami dan seorang manusia akan menyemaknya.',
          '没有人会因此被拒绝服务、被收费或被评判。您可以自己更改孩子的班级，也可以关闭安静角和安全守护。如果您认为程序判断有误，请写信给我们，会由真人查看。',
        ],
      ],
    },
    {
      id: 'help',
      h: ['Companies that help us', 'Syarikat yang membantu kami', '协助我们的公司'],
      b: [
        {
          rows: [
            [
              ['Supabase', 'Supabase', 'Supabase'],
              [
                'Stores everything listed under “What we keep on our server”. The server is in Singapore.',
                'Menyimpan semua yang disenaraikan di bawah “Apa yang kami simpan di pelayan”. Pelayannya di Singapura.',
                '保存“我们在服务器上保存什么”中列出的全部内容，服务器在新加坡。',
              ],
            ],
            [
              ['Google (Gmail)', 'Google (Gmail)', 'Google（Gmail）'],
              ['Delivers our emails.', 'Menghantar e-mel kami.', '发送我们的电邮。'],
            ],
            [
              ['Netlify and GitHub', 'Netlify dan GitHub', 'Netlify和GitHub'],
              [
                'Deliver the pages of the app. Like every website, they see your network address.',
                'Menghantar halaman aplikasi. Seperti semua laman web, mereka melihat alamat rangkaian anda.',
                '提供应用的网页。和所有网站一样，它们会看到您的网络地址。',
              ],
            ],
            [
              ['Anthropic', 'Anthropic', 'Anthropic'],
              ['Pip’s AI helper, as described above.', 'Pembantu AI Pip, seperti yang diterangkan di atas.', 'Pip的AI助手，见上文。'],
            ],
          ],
        },
        [
          'Three others are only asked when you open them. The map comes from OpenStreetMap, which sees the part of the map you look at; “Search for more places” sends your position rounded to about one kilometre. Films from partner channels come from YouTube, which can store data on your device. “Directions” opens Google Maps.',
          'Tiga lagi hanya dihubungi apabila anda membukanya. Peta datang daripada OpenStreetMap, yang melihat bahagian peta yang anda buka; carian tempat lain menghantar lokasi anda yang dibundarkan kepada kira-kira satu kilometer. Video daripada saluran rakan kongsi datang daripada YouTube, yang boleh menyimpan data pada peranti anda. “Arah” membuka Google Maps.',
          '另外三家只在您打开时才会连接。地图来自OpenStreetMap，它会知道您看的是哪一部分；搜索更多地点时，会发送您的大概位置（精确到约一公里）。合作频道的影片来自YouTube，它可能在您的设备上保存数据。“路线”会打开Google地图。',
        ],
      ],
    },
    {
      id: 'see',
      h: ['Who sees your child’s data', 'Siapa yang melihat data anak anda', '谁能看到孩子的资料'],
      b: [
        {
          list: [
            ['The parents on the account see everything.', 'Ibu bapa dalam akaun melihat semuanya.', '账号里的家长可以看到全部内容。'],
            [
              'Alerts that your child is hurt are for the parents only. People you invite do not see them.',
              'Makluman bahawa anak sakit atau disakiti hanya untuk ibu bapa. Orang yang anda jemput tidak melihatnya.',
              '孩子受伤或被伤害的提醒只给家长看，您邀请的人看不到。',
            ],
            [
              'People you invite see what you share with them, until you end it.',
              'Orang yang anda jemput melihat apa yang anda kongsi, sehingga anda menamatkannya.',
              '您邀请的人可以看到您共享的内容，直到您停止共享。',
            ],
            [
              'Another family sees your child’s first name, buddy and outfit, and only after both grown-ups have used a friend code.',
              'Keluarga lain melihat nama pertama, teman dan pakaian anak anda, hanya selepas kedua-dua orang dewasa menggunakan kod kawan.',
              '只有双方家长都用过朋友代码后，另一个家庭才能看到孩子的名字、伙伴和装扮。',
            ],
            [
              'Everybody can see the invented name, the country and the stars in the world challenge.',
              'Semua orang boleh melihat nama rekaan, negara dan bintang dalam cabaran dunia.',
              '世界挑战里，所有人都能看到虚构的名字、国家和星星。',
            ],
            [
              'A first name appears in the Hall of Fame, and as the finder of the crown in the 3D Journey, only if you switch the Hall of Fame on.',
              'Nama pertama muncul dalam Dewan Kemasyhuran, dan sebagai penemu mahkota dalam Pengembaraan 3D, hanya jika anda menghidupkan Dewan Kemasyhuran.',
              '只有您打开荣誉榜后，名字才会出现在荣誉榜，以及作为3D旅程中找到皇冠的人显示。',
            ],
            [
              'In Kids’ corner everybody sees the first letter of the name and the buddy, for example “A. with Pip”. Under a parent’s review stands a first name.',
              'Di Sudut kanak-kanak, semua orang melihat huruf pertama nama dan rakannya, contohnya “A. with Pip”. Di bawah ulasan ibu bapa ada nama pertama.',
              '在儿童角，所有人看到的是名字的第一个字母和小伙伴，例如“A. with Pip”。家长的评价下面会显示名字。',
            ],
            [
              'School staff see what belongs to their class, after you have joined it with a code.',
              'Kakitangan sekolah melihat apa yang berkaitan dengan kelas mereka, selepas anda menyertainya dengan kod.',
              '您用代码加入班级后，学校职员可以看到与该班有关的内容。',
            ],
            [
              'We open an account only when you ask us for help, or to protect somebody.',
              'Kami membuka akaun hanya apabila anda meminta bantuan, atau untuk melindungi seseorang.',
              '只有在您请我们帮忙，或需要保护他人时，我们才会查看账号。',
            ],
          ],
        },
        [
          'We give data to the police, a court or the Department of Social Welfare only when the law obliges us to, or when a child has to be protected, and then only what is needed. In Malaysia anybody who knows that a child is being sexually abused must tell the police.',
          'Kami memberikan data kepada polis, mahkamah atau Jabatan Kebajikan Masyarakat hanya apabila diwajibkan oleh undang-undang, atau apabila seorang kanak-kanak perlu dilindungi, dan hanya apa yang diperlukan. Di Malaysia, sesiapa yang mengetahui seorang kanak-kanak didera secara seksual mesti melaporkannya kepada polis.',
          '只有在法律要求，或必须保护孩子时，我们才会把资料交给警方、法院或社会福利局，并且只提供必要的部分。在马来西亚，任何人得知有儿童遭受性侵害，都必须向警方举报。',
        ],
      ],
    },
    {
      id: 'children',
      h: ['Children', 'Kanak-kanak', '儿童'],
      b: [
        [
          'Only a parent or guardian aged 18 or over can open an account and agree for a child. We never ask children for an email address, a phone number, an address or a photo. In Kids’ corner a child can share a picture and a short line that everybody can read. A filter stops phone numbers, links, addresses and unkind words, and there are no private messages for children.',
          'Hanya ibu bapa atau penjaga berumur 18 tahun ke atas boleh membuka akaun dan memberi persetujuan bagi pihak anak. Kami tidak sekali-kali meminta alamat e-mel, nombor telefon, alamat atau gambar daripada kanak-kanak. Di Sudut kanak-kanak, anak boleh berkongsi gambar dan satu ayat pendek yang boleh dibaca oleh semua orang. Penapis menghalang nombor telefon, pautan, alamat dan perkataan yang tidak baik, dan tiada mesej peribadi untuk kanak-kanak.',
          '只有年满18岁的家长或监护人可以开设账号并代孩子同意。我们从不向孩子索取电邮、电话、住址或照片。孩子可以在儿童角分享一张图片和一句简短的话，所有人都能看到。过滤器会挡住电话号码、链接、住址和不友善的话，孩子之间没有私信。',
        ],
        [
          'Malaysian law asks for the consent of a parent or guardian for everybody under 18. What you tell us about how your child reacts, and what helps, can say something about health. For that the law wants a clear yes, so you tick a box for it when you open the account. When your child turns 18, these rights pass to your child, who can then ask us for the data or delete it.',
          'Undang-undang Malaysia memerlukan persetujuan ibu bapa atau penjaga bagi sesiapa di bawah 18 tahun. Apa yang anda ceritakan tentang cara anak bertindak balas, dan apa yang membantunya, boleh menggambarkan kesihatan. Untuk itu undang-undang memerlukan persetujuan yang jelas, jadi anda menanda satu kotak semasa membuka akaun. Apabila anak anda berumur 18 tahun, hak ini berpindah kepadanya, dan dia boleh meminta data itu atau memadamnya.',
          '马来西亚法律规定，未满18岁者须由家长或监护人同意。您告诉我们孩子如何反应、什么能帮到孩子，这些可能透露健康情况。法律要求对此有明确的同意，所以开设账号时请您勾选。孩子满18岁后，这些权利归孩子本人，可以向我们索取或删除资料。',
        ],
        [
          'We built the app to follow the PDPA in Malaysia, and to do what COPPA in the United States and the GDPR in Europe ask for children: a parent agrees first, we collect little, and the parent can see and delete it. No outside body has checked this yet.',
          'Kami membina aplikasi ini mengikut PDPA di Malaysia, dan melakukan apa yang diminta oleh COPPA di Amerika Syarikat dan GDPR di Eropah untuk kanak-kanak: ibu bapa bersetuju dahulu, kami mengumpul sedikit sahaja, dan ibu bapa boleh melihat serta memadamnya. Belum ada badan luar yang menyemak perkara ini.',
          '我们按照马来西亚PDPA来设计应用，也做到美国COPPA和欧洲GDPR对儿童的要求：先由家长同意，只收集少量资料，家长可以查看和删除。目前还没有外部机构审查过。',
        ],
      ],
    },
    {
      id: 'time',
      h: ['How long we keep it', 'Berapa lama kami menyimpannya', '保存多久'],
      b: [
        {
          list: [
            [
              'Your account, your child’s profile and learning: until you delete them.',
              'Akaun, profil anak dan pembelajaran: sehingga anda memadamnya.',
              '您的账号、孩子的档案和学习记录：直到您删除为止。',
            ],
            [
              'After you delete the account: gone from the database at once, and from backups within 30 days.',
              'Selepas akaun dipadam: hilang daripada pangkalan data serta-merta, dan daripada sandaran dalam 30 hari.',
              '删除账号后：立刻从数据库中删除，并在30天内从备份中清除。',
            ],
            [
              'Alerts that your child is hurt: 90 days, or until you delete them.',
              'Makluman bahawa anak sakit atau disakiti: 90 hari, atau sehingga anda memadamnya.',
              '孩子受伤或被伤害的提醒：90天，或直到您删除为止。',
            ],
            [
              'The record of emails we sent: 90 days. Letters you wrote to us: two years.',
              'Rekod e-mel yang kami hantar: 90 hari. Surat anda kepada kami: dua tahun.',
              '我们发出电邮的记录：90天。您写给我们的信：两年。',
            ],
          ],
        },
      ],
    },
    {
      id: 'safe',
      h: ['How we protect it', 'Bagaimana kami melindunginya', '我们怎样保护资料'],
      b: [
        {
          list: [
            ['Every connection is encrypted.', 'Setiap sambungan disulitkan.', '所有连接都经过加密。'],
            [
              'The database checks with every request whether this person may see this family.',
              'Pangkalan data menyemak pada setiap permintaan sama ada orang ini boleh melihat keluarga ini.',
              '每次请求，数据库都会检查此人是否有权查看该家庭。',
            ],
            [
              'Passwords and PINs are kept as marks that cannot be turned back, and too many wrong tries make you wait.',
              'Kata laluan dan PIN disimpan sebagai tanda yang tidak boleh ditukar semula, dan terlalu banyak cubaan salah memerlukan anda menunggu.',
              '密码和PIN以无法还原的形式保存；输错太多次需要等待。',
            ],
            [
              'The app loads no program code from other websites.',
              'Aplikasi tidak memuatkan kod program daripada laman web lain.',
              '应用不会从其他网站加载程序代码。',
            ],
          ],
        },
        [
          'No service is completely safe. If your data is ever at risk, we tell the Personal Data Protection Commissioner within 72 hours. If it could do real harm to you or your child, we tell you as well, without delay and at the latest seven days after that.',
          'Tiada perkhidmatan yang selamat sepenuhnya. Jika data anda berisiko, kami memberitahu Pesuruhjaya Perlindungan Data Peribadi dalam 72 jam. Jika ia boleh benar-benar memudaratkan anda atau anak anda, kami memberitahu anda juga, tanpa berlengah dan selewat-lewatnya tujuh hari selepas itu.',
          '没有任何服务是绝对安全的。如果您的资料有风险，我们会在72小时内通知个人资料保护专员。如果可能对您或孩子造成实际伤害，我们也会尽快通知您，最迟在那之后七天内。',
        ],
      ],
    },
    {
      id: 'rights',
      h: ['Your rights', 'Hak anda', '您的权利'],
      b: [
        {
          list: [
            ['See your data and get a copy.', 'Melihat data anda dan mendapat salinannya.', '查看您的资料并取得副本。'],
            ['Correct it, or delete it.', 'Membetulkannya, atau memadamnya.', '更正或删除资料。'],
            [
              'Take back your consent at any time. An email is enough. We can then no longer offer the service.',
              'Menarik balik persetujuan pada bila-bila masa. Satu e-mel sudah cukup. Selepas itu kami tidak dapat lagi memberi perkhidmatan ini.',
              '随时撤回同意，发一封电邮即可。之后我们将无法继续提供服务。',
            ],
            [
              'Say no to one kind of use, if it would harm or distress you or your child.',
              'Membantah satu jenis penggunaan, jika ia boleh memudaratkan atau menyusahkan anda atau anak anda.',
              '如果某种使用方式会伤害您或孩子，或令你们困扰，您可以要求停止。',
            ],
            [
              'Say no to advertising. We send none.',
              'Menolak iklan. Kami tidak menghantar sebarang iklan.',
              '拒绝广告。我们不发送任何广告。',
            ],
            [
              'Have your data sent straight to another service, where that is technically possible.',
              'Meminta data anda dihantar terus ke perkhidmatan lain, jika boleh dilakukan secara teknikal.',
              '在技术可行时，要求把资料直接传送到其他服务。',
            ],
          ],
        },
        [
          'Most of this is in Settings, under Account. For anything else write to [lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com). We answer within 21 days. If we cannot, we tell you why within that time and answer at most 14 days later. If you are not happy with our answer, you can complain to the Personal Data Protection Commissioner of Malaysia ([pdp.gov.my](https://www.pdp.gov.my)).',
          'Kebanyakannya ada dalam Tetapan, di bawah Akaun. Untuk hal lain, tulis kepada [lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com). Kami membalas dalam 21 hari. Jika tidak dapat, kami memberitahu sebabnya dalam tempoh itu dan membalas selewat-lewatnya 14 hari kemudian. Jika tidak berpuas hati, anda boleh membuat aduan kepada Pesuruhjaya Perlindungan Data Peribadi Malaysia ([pdp.gov.my](https://www.pdp.gov.my)).',
          '大部分可以在“设置”的“账号”里完成。其他要求请写信到[lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com)，我们会在21天内回复。如果来不及，我们会在期限内说明原因，并最多再用14天回复。如不满意，您可以向马来西亚个人资料保护专员投诉（[pdp.gov.my](https://www.pdp.gov.my)）。',
        ],
      ],
    },
    {
      id: 'abroad',
      h: ['Data outside Malaysia', 'Data di luar Malaysia', '马来西亚境外的资料'],
      b: [
        [
          'Our database is in Singapore, and the companies above also work in the United States and other countries. The law allows this when you agree to it, which you do when you open an account.',
          'Pangkalan data kami di Singapura, dan syarikat di atas juga beroperasi di Amerika Syarikat dan negara lain. Undang-undang membenarkannya apabila anda bersetuju, dan anda bersetuju semasa membuka akaun.',
          '我们的数据库在新加坡，上述公司也在美国等国家运作。法律允许在您同意的情况下这样做，开设账号时您已表示同意。',
        ],
      ],
    },
    {
      id: 'changes',
      h: ['When this policy changes', 'Apabila dasar ini berubah', '政策变更'],
      b: [
        [
          'If something important changes, we tell you in the app and by email before it takes effect. The date at the top shows the version you are reading. The English text is the one that counts if the translations differ.',
          'Jika ada perubahan penting, kami memberitahu anda dalam aplikasi dan melalui e-mel sebelum ia berkuat kuasa. Tarikh di atas menunjukkan versi yang anda baca. Teks bahasa Inggeris diguna pakai jika terjemahan berbeza.',
          '如有重要变更，我们会在生效前通过应用和电邮通知您。页首日期是您正在阅读的版本。译文如有出入，以英文为准。',
        ],
      ],
    },
  ],
};
