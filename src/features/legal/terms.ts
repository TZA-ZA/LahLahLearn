import type { Doc } from './types';

export const TERMS: Doc = {
  id: 'terms',
  name: ['Terms of service', 'Terma perkhidmatan', '服务条款'],
  lead: [
    'The rules for using LahLahLearn. By opening an account you agree to them.',
    'Peraturan untuk menggunakan LahLahLearn. Dengan membuka akaun, anda bersetuju dengannya.',
    '使用LahLahLearn的规则。开设账号即表示您同意。',
  ],
  s: [
    {
      id: 'who',
      h: ['Who can use it', 'Siapa yang boleh menggunakannya', '谁可以使用'],
      b: [
        {
          list: [
            [
              'A parent or legal guardian aged 18 or over opens the family’s account and is responsible for how the child uses it.',
              'Ibu bapa atau penjaga yang sah berumur 18 tahun ke atas membuka akaun keluarga dan bertanggungjawab atas penggunaannya oleh anak.',
              '年满18岁的家长或法定监护人开设家庭账号，并对孩子的使用负责。',
            ],
            [
              'Teachers, therapists and relatives join when a parent or a school invites them.',
              'Guru, ahli terapi dan saudara menyertai apabila dijemput oleh ibu bapa atau sekolah.',
              '老师、治疗师和亲属由家长或学校邀请加入。',
            ],
            [
              'One account is for one family, with up to three children.',
              'Satu akaun untuk satu keluarga, dengan sehingga tiga orang anak.',
              '一个账号供一个家庭使用，最多三个孩子。',
            ],
          ],
        },
      ],
    },
    {
      id: 'is',
      h: ['What it is, and what it is not', 'Apa ia, dan apa ia bukan', '它是什么，不是什么'],
      b: [
        [
          'LahLahLearn is practice for children at home and in class. It is not therapy, not a school and not medical advice, and nothing in it is a diagnosis. Please talk to a doctor or a therapist about your child’s health and development.',
          'LahLahLearn ialah latihan untuk kanak-kanak di rumah dan di kelas. Ia bukan terapi, bukan sekolah dan bukan nasihat perubatan, dan tiada apa-apa di dalamnya merupakan diagnosis. Sila berbincang dengan doktor atau ahli terapi tentang kesihatan dan perkembangan anak anda.',
          'LahLahLearn是孩子在家和课堂上的练习。它不是治疗、不是学校，也不是医疗建议，其中没有任何内容属于诊断。孩子的健康和发展问题请咨询医生或治疗师。',
        ],
        [
          'We do not promise a certain result. Children learn at very different speeds.',
          'Kami tidak menjanjikan hasil tertentu. Setiap kanak-kanak belajar pada kelajuan yang berbeza.',
          '我们不保证特定的学习效果，每个孩子的步伐都不一样。',
        ],
      ],
    },
    {
      id: 'wrong',
      h: ['Helpers that can be wrong', 'Pembantu yang boleh tersilap', '可能出错的功能'],
      b: [
        {
          rows: [
            [
              ['Safety watch', 'Pemantau keselamatan', '安全守护'],
              [
                'It can miss a fall or raise a false alarm. It is not an emergency service and does not replace a grown-up close by. In an emergency call 999, or the number of your country.',
                'Ia boleh terlepas kejadian jatuh atau memberi amaran palsu. Ia bukan perkhidmatan kecemasan dan tidak menggantikan orang dewasa yang berdekatan. Dalam kecemasan, hubungi 999 atau nombor di negara anda.',
                '它可能漏掉跌倒，也可能误报。它不是紧急服务，不能代替身边的大人。紧急时请拨打999或您所在国家的紧急电话。',
              ],
            ],
            [
              ['Calm corner', 'Sudut tenang', '安静角'],
              [
                'It guesses from signs such as quick taps when a child needs a rest. It can come too early, too late or not at all.',
                'Ia meneka daripada tanda seperti tekanan laju bila anak perlu berehat. Ia boleh datang terlalu awal, terlalu lewat atau tidak datang langsung.',
                '它根据快速点击等迹象猜测孩子是否需要休息，可能太早、太迟或没有出现。',
              ],
            ],
            [
              ['Pip', 'Pip', 'Pip'],
              [
                'Pip is a computer program. His answers can be wrong or incomplete. Please be near when your child talks to him.',
                'Pip ialah program komputer. Jawapannya boleh salah atau tidak lengkap. Sila berada berdekatan semasa anak bercakap dengannya.',
                'Pip是电脑程序，回答可能有错或不完整。孩子和他聊天时，请大人在旁边。',
              ],
            ],
            [
              ['Places near you', 'Tempat berdekatan', '附近的地点'],
              [
                'The list comes from public sources and can be out of date. Please call before you go. Being on the list is not a recommendation.',
                'Senarai ini daripada sumber awam dan mungkin sudah lapuk. Sila telefon sebelum pergi. Berada dalam senarai bukan bermaksud disyorkan.',
                '名单来自公开资料，可能已经过时。出发前请先打电话。列入名单并不代表推荐。',
              ],
            ],
          ],
        },
      ],
    },
    {
      id: 'account',
      h: ['Your account', 'Akaun anda', '您的账号'],
      b: [
        {
          list: [
            [
              'Keep your password and your PIN to yourself, and tell us at once if somebody else has used your account.',
              'Simpan kata laluan dan PIN anda sendiri, dan beritahu kami segera jika orang lain telah menggunakan akaun anda.',
              '请妥善保管密码和PIN。如果有人用过您的账号，请马上告诉我们。',
            ],
            [
              'What you tell us has to be true, and you must be allowed to agree for the child.',
              'Maklumat yang anda beri mestilah benar, dan anda mesti berhak memberi persetujuan bagi pihak anak.',
              '您提供的资料必须真实，并且您有权代孩子表示同意。',
            ],
            [
              'You can delete the account at any time in Settings.',
              'Anda boleh memadam akaun pada bila-bila masa dalam Tetapan.',
              '您可以随时在“设置”里删除账号。',
            ],
          ],
        },
      ],
    },
    {
      id: 'money',
      h: ['Plans and money', 'Pelan dan wang', '方案与费用'],
      b: [
        [
          'Every plan is free while we are building, and we do not ask for a card. The prices on the plans page are what we expect to charge later. We tell you by email at least 30 days before anything costs money, and nothing is charged unless you agree. If you do not want a paid plan then, you move to the free one and your child keeps all progress.',
          'Setiap pelan percuma semasa kami masih membina, dan kami tidak meminta kad. Harga di halaman pelan ialah anggaran untuk masa akan datang. Kami memberitahu anda melalui e-mel sekurang-kurangnya 30 hari sebelum apa-apa dikenakan bayaran, dan tiada caj tanpa persetujuan anda. Jika anda tidak mahu pelan berbayar, anda berpindah ke pelan percuma dan kemajuan anak kekal.',
          '建设期间所有方案都免费，我们也不索取银行卡。方案页上的价格是将来预计的收费。收费前至少30天，我们会用电邮通知您；没有您的同意，不会收取任何费用。如果您那时不想付费，会转到免费方案，孩子的进度全部保留。',
        ],
        [
          'Stars, coins, clothes and other things in the games have no money value and cannot be sold or exchanged for money.',
          'Bintang, syiling, pakaian dan benda lain dalam permainan tiada nilai wang dan tidak boleh dijual atau ditukar dengan wang.',
          '游戏里的星星、金币、衣服等没有金钱价值，不能出售或兑换成钱。',
        ],
      ],
    },
    {
      id: 'together',
      h: ['Friends, schools and therapists', 'Kawan, sekolah dan ahli terapi', '朋友、学校与治疗师'],
      b: [
        {
          list: [
            [
              'Give a friend code only to families you know.',
              'Beri kod kawan hanya kepada keluarga yang anda kenali.',
              '朋友代码只给您认识的家庭。',
            ],
            [
              'Whoever is invited to help a child uses what they see only for that child, and keeps it to themselves.',
              'Sesiapa yang dijemput untuk membantu anak menggunakan apa yang dilihat hanya untuk anak itu, dan merahsiakannya.',
              '受邀帮助孩子的人，看到的内容只能用于该孩子，并须保密。',
            ],
            [
              'A school asks the parents before it adds a child, and is responsible for what its staff write.',
              'Sekolah meminta izin ibu bapa sebelum menambah anak, dan bertanggungjawab atas apa yang ditulis oleh kakitangannya.',
              '学校在加入孩子之前要先征得家长同意，并对职员所写的内容负责。',
            ],
            [
              'We look at the papers of a therapist before families can write to them. Therapists work for themselves: what they advise, and any fee, is between you and them. Messages are not for emergencies.',
              'Kami menyemak dokumen ahli terapi sebelum keluarga boleh menulis kepada mereka. Ahli terapi bekerja sendiri: nasihat dan sebarang bayaran adalah antara anda dan mereka. Mesej bukan untuk kecemasan.',
              '家庭能写信给治疗师之前，我们会查看其证件。治疗师独立工作，他们的建议和任何费用由您与他们自行商定。消息功能不适用于紧急情况。',
            ],
          ],
        },
        [
          'Nothing here keeps anybody from protecting a child. In Malaysia whoever knows of a sexual offence against a child must report it to the police, and doctors and people who look after children for their work must also report when a child is hurt or neglected.',
          'Tiada apa-apa di sini yang menghalang sesiapa daripada melindungi seorang kanak-kanak. Di Malaysia, sesiapa yang mengetahui kesalahan seksual terhadap kanak-kanak mesti melaporkannya kepada polis, dan doktor serta orang yang menjaga kanak-kanak sebagai pekerjaan juga mesti melapor apabila seorang kanak-kanak dicederakan atau diabaikan.',
          '这里的任何规定都不妨碍任何人保护孩子。在马来西亚，任何人得知有针对儿童的性犯罪，都必须向警方举报；医生和以照顾儿童为职业的人，发现孩子受伤害或被忽视时也必须举报。',
        ],
      ],
    },
    {
      id: 'not',
      h: ['Please do not', 'Tolong jangan', '请不要'],
      b: [
        {
          list: [
            [
              'write or upload anything hurtful, sexual, violent or against the law',
              'menulis atau memuat naik apa-apa yang menyakitkan, lucah, ganas atau menyalahi undang-undang',
              '撰写或上传伤人、色情、暴力或违法的内容',
            ],
            [
              'pretend to be somebody else, or to have a right to a child that you do not have',
              'menyamar sebagai orang lain, atau mengaku mempunyai hak terhadap anak yang bukan hak anda',
              '冒充他人，或谎称对某个孩子拥有权利',
            ],
            [
              'try to reach accounts or data of others, or attack, overload or copy the service',
              'cuba mencapai akaun atau data orang lain, atau menyerang, membebankan atau menyalin perkhidmatan',
              '试图进入他人的账号或资料，或攻击、拖垮、复制本服务',
            ],
            [
              'cheat in the world challenge, for example with changed game data',
              'menipu dalam cabaran dunia, contohnya dengan mengubah data permainan',
              '在世界挑战中作弊，例如篡改游戏数据',
            ],
          ],
        },
        [
          'We can close an account that does this. Where it is fair, we write to you first.',
          'Kami boleh menutup akaun yang berbuat demikian. Jika wajar, kami menulis kepada anda dahulu.',
          '对这样的账号我们可以关闭。在合理的情况下，我们会先写信给您。',
        ],
      ],
    },
    {
      id: 'ours',
      h: ['What belongs to whom', 'Milik siapa', '内容归谁所有'],
      b: [
        [
          'The lessons, stories, characters, pictures and films belong to LahLahLearn or to the people who allowed us to use them. Your family may use them for learning, not for business. What you write and draw stays yours; we store and show it only to run the service.',
          'Pelajaran, cerita, watak, gambar dan filem ialah milik LahLahLearn atau orang yang membenarkan kami menggunakannya. Keluarga anda boleh menggunakannya untuk belajar, bukan untuk perniagaan. Apa yang anda tulis dan lukis kekal milik anda; kami menyimpan dan memaparkannya hanya untuk menjalankan perkhidmatan.',
          '课程、故事、角色、图片和影片属于LahLahLearn或授权我们使用的人。您的家庭可以用来学习，但不能用于商业。您写的和画的仍归您所有，我们只为提供服务而保存和显示。',
        ],
      ],
    },
    {
      id: 'stop',
      h: ['When something changes or stops', 'Apabila sesuatu berubah atau berhenti', '变更或停止'],
      b: [
        [
          'We add and change things often, and sometimes the service has to rest for repairs. If we ever have to close it, we tell you at least 30 days before, so that you can get a copy of your data.',
          'Kami kerap menambah dan mengubah, dan kadangkala perkhidmatan perlu berhenti untuk pembaikan. Jika kami terpaksa menutupnya, kami memberitahu anda sekurang-kurangnya 30 hari lebih awal supaya anda boleh mendapat salinan data anda.',
          '我们会经常增加和修改内容，有时需要停机维修。如果必须关闭服务，我们会至少提前30天通知您，让您取得资料副本。',
        ],
        [
          'If these rules change in an important way, we tell you at least 14 days before.',
          'Jika peraturan ini berubah dengan ketara, kami memberitahu anda sekurang-kurangnya 14 hari lebih awal.',
          '如果这些规则有重要变更，我们会至少提前14天通知您。',
        ],
      ],
    },
    {
      id: 'liability',
      h: ['What we are responsible for', 'Tanggungjawab kami', '我们的责任'],
      b: [
        [
          'We work carefully, but we offer the service as it is and cannot promise that it always works or has no faults. As far as the law allows, we do not pay for indirect loss, and while the service is free our total responsibility is limited to RM100.',
          'Kami bekerja dengan teliti, tetapi perkhidmatan diberi seadanya dan kami tidak dapat menjanjikan ia sentiasa berfungsi atau tiada kerosakan. Setakat yang dibenarkan undang-undang, kami tidak membayar kerugian tidak langsung, dan semasa perkhidmatan percuma jumlah tanggungjawab kami terhad kepada RM100.',
          '我们认真工作，但服务按现状提供，无法保证始终可用或毫无错误。在法律允许的范围内，我们不赔偿间接损失；在免费期间，我们的总责任以RM100为限。',
        ],
        [
          'This does not limit our responsibility for death or injury caused by carelessness, for fraud, or for anything else that the law does not allow us to limit. Your rights under the Consumer Protection Act 1999 stay as they are.',
          'Ini tidak mengehadkan tanggungjawab kami bagi kematian atau kecederaan akibat kecuaian, penipuan, atau apa-apa yang tidak boleh dihadkan di sisi undang-undang. Hak anda di bawah Akta Pelindungan Pengguna 1999 kekal.',
          '上述限制不适用于因疏忽造成的死亡或伤害、欺诈，或法律不允许限制的其他责任。您在《1999年消费者保护法令》下的权利不受影响。',
        ],
      ],
    },
    {
      id: 'law',
      h: ['The law', 'Undang-undang', '适用法律'],
      b: [
        [
          'The laws of Malaysia apply, and its courts decide. If you live elsewhere, you also keep the protection that the law there gives you. Please write to us first at [lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com); most things can be solved with a letter.',
          'Undang-undang Malaysia terpakai, dan mahkamahnya membuat keputusan. Jika anda tinggal di tempat lain, perlindungan undang-undang di sana kekal. Sila tulis kepada kami dahulu di [lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com); kebanyakan perkara boleh diselesaikan dengan sepucuk surat.',
          '适用马来西亚法律，由马来西亚法院管辖。如果您住在其他地方，当地法律给予您的保护仍然有效。请先写信到[lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com)，大多数问题都可以这样解决。',
        ],
        [
          'Consumers in Malaysia can also take a case to the Tribunal for Consumer Claims.',
          'Pengguna di Malaysia juga boleh membawa tuntutan ke Tribunal Tuntutan Pengguna.',
          '马来西亚的消费者也可以向消费者索赔仲裁庭提出申诉。',
        ],
      ],
    },
  ],
};

export const REFUNDS: Doc = {
  id: 'refunds',
  name: ['Refund policy', 'Dasar bayaran balik', '退款政策'],
  lead: [
    'LahLahLearn takes no payments at the moment, so there is nothing to refund.',
    'LahLahLearn tidak menerima bayaran buat masa ini, jadi tiada apa-apa untuk dibayar balik.',
    'LahLahLearn目前不收取任何费用，因此没有需要退款的项目。',
  ],
  s: [
    {
      id: 'now',
      h: ['Now', 'Sekarang', '目前'],
      b: [
        [
          'Every plan is free while we are building. We never ask for card details. If somebody asks you to pay for LahLahLearn, it is not us: please do not pay, and tell us at [lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com).',
          'Setiap pelan percuma semasa kami masih membina. Kami tidak sekali-kali meminta butiran kad. Jika seseorang meminta anda membayar untuk LahLahLearn, itu bukan kami: jangan bayar, dan beritahu kami di [lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com).',
          '建设期间所有方案都免费，我们从不索取银行卡资料。如果有人要您为LahLahLearn付钱，那不是我们：请不要付款，并写信到[lahlahlearn@gmail.com](mailto:lahlahlearn@gmail.com)告诉我们。',
        ],
      ],
    },
    {
      id: 'later',
      h: ['When paid plans start', 'Apabila pelan berbayar bermula', '开始收费时'],
      b: [
        [
          'We write to you at least 30 days before. The rules for cancelling and for refunds will be on this page by then, and nothing is charged unless you agree.',
          'Kami menulis kepada anda sekurang-kurangnya 30 hari lebih awal. Peraturan pembatalan dan bayaran balik akan ada di halaman ini, dan tiada caj tanpa persetujuan anda.',
          '我们会至少提前30天写信给您。届时本页会列出取消和退款规则，没有您的同意不会收费。',
        ],
        [
          'If you do not want a paid plan, you do not have to do anything. You move to the free plan and your child keeps all progress.',
          'Jika anda tidak mahu pelan berbayar, anda tidak perlu berbuat apa-apa. Anda berpindah ke pelan percuma dan kemajuan anak kekal.',
          '如果您不想付费，什么都不用做。您会转到免费方案，孩子的进度全部保留。',
        ],
      ],
    },
    {
      id: 'rights',
      h: ['Your rights', 'Hak anda', '您的权利'],
      b: [
        [
          'Your rights under the Consumer Protection Act 1999 of Malaysia stay as they are.',
          'Hak anda di bawah Akta Pelindungan Pengguna 1999 Malaysia kekal.',
          '您在马来西亚《1999年消费者保护法令》下的权利不受影响。',
        ],
      ],
    },
  ],
};

export const COOKIES: Doc = {
  id: 'cookies',
  name: ['Cookies and storage', 'Kuki dan storan', 'Cookie与本地存储'],
  lead: [
    'We use no cookies for adverts or for following you around. The app keeps a few things on your device, because it could not work without them.',
    'Kami tidak menggunakan kuki untuk iklan atau untuk menjejaki anda. Aplikasi menyimpan beberapa perkara pada peranti anda kerana ia tidak boleh berfungsi tanpanya.',
    '我们不使用广告或跟踪用的Cookie。应用会在您的设备上保存少量内容，因为没有它们就无法运行。',
  ],
  s: [
    {
      id: 'what',
      h: ['What is kept on this device', 'Apa yang disimpan pada peranti ini', '保存在本设备上的内容'],
      b: [
        {
          rows: [
            [
              ['Being logged in', 'Log masuk', '登录状态'],
              ['So that you do not have to log in every time.', 'Supaya anda tidak perlu log masuk setiap kali.', '让您不必每次重新登录。'],
            ],
            [
              ['Progress and settings', 'Kemajuan dan tetapan', '进度和设置'],
              [
                'Lessons, stars, language, colours and sounds, so that learning goes on without internet.',
                'Pelajaran, bintang, bahasa, warna dan bunyi, supaya pembelajaran diteruskan tanpa internet.',
                '课程、星星、语言、颜色和声音，没有网络也能继续学习。',
              ],
            ],
            [
              ['Your choice about statistics', 'Pilihan anda tentang statistik', '您对统计的选择'],
              [
                'Whether we may count, without names, which lessons are used. It is off unless you choose “Accept all”, and you can change it under “Cookie settings” at the bottom of every page. At the moment nothing is counted.',
                'Sama ada kami boleh mengira, tanpa nama, pelajaran mana yang digunakan. Ia dimatikan melainkan anda memilih “Terima semua”, dan anda boleh mengubahnya di “Tetapan kuki” di bawah setiap halaman. Buat masa ini tiada apa-apa yang dikira.',
                '我们是否可以不记名地统计哪些课程被使用。除非您选择“全部接受”，否则是关闭的；您可以在每个页面底部的“Cookie设置”里更改。目前没有进行任何统计。',
              ],
            ],
            [
              ['Drawings', 'Lukisan', '画作'],
              ['The last pictures your child has saved.', 'Gambar terakhir yang disimpan oleh anak anda.', '孩子最近保存的图画。'],
            ],
            [
              ['Lessons for a trip', 'Pelajaran untuk perjalanan', '出门用的课程'],
              [
                'Pictures, films and voices that you packed in Settings, and those that were used before.',
                'Gambar, filem dan suara yang anda simpan dalam Tetapan, dan yang pernah digunakan.',
                '您在“设置”里下载的图片、影片和语音，以及用过的内容。',
              ],
            ],
          ],
        },
      ],
    },
    {
      id: 'remove',
      h: ['How to remove it', 'Cara membuangnya', '怎样清除'],
      b: [
        [
          'Log out, and delete the data of this website in your browser. Drawings are then gone as well. What belongs to your account is still on our server and comes back when you log in.',
          'Log keluar, dan padam data laman web ini dalam pelayar anda. Lukisan juga akan hilang. Data akaun anda masih di pelayan kami dan kembali apabila anda log masuk.',
          '先退出登录，再在浏览器里删除本网站的数据，画作也会一起消失。属于账号的内容仍在我们的服务器上，重新登录后就会恢复。',
        ],
      ],
    },
    {
      id: 'others',
      h: ['Other companies', 'Syarikat lain', '其他公司'],
      b: [
        [
          'Films from partner channels come from YouTube and the map comes from OpenStreetMap. They load only when you open them, and YouTube can then store data on your device. More about this is in the [privacy policy](#privacy).',
          'Filem daripada saluran rakan kongsi datang daripada YouTube dan peta daripada OpenStreetMap. Ia dimuatkan hanya apabila anda membukanya, dan YouTube boleh menyimpan data pada peranti anda. Maklumat lanjut ada dalam [dasar privasi](#privacy).',
          '合作频道的影片来自YouTube，地图来自OpenStreetMap。只有您打开时才会加载，YouTube可能会在您的设备上保存数据。详情见[隐私政策](#privacy)。',
        ],
      ],
    },
  ],
};
