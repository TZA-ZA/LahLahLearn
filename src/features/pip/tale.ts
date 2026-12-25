/* An adventure the child steers. What they take along in the beginning is what helps them later,
   the friend they meet comes back at the end, and one small sum opens the gate. Nobody gets hurt and nobody is bad. */
import { type L, type Three, plain } from './text';
import { type Choice, type Kid, type Reply, type Tale, fill, roll } from './types';

interface Place {
  pic: string;
  name: Three;
  begin: Three;
  /** the friend you meet, a picture and what is wrong */
  friends: { pic: string; who: Three; trouble: Three; thanks: Three }[];
  /** what gets in the way: light, dry, high */
  way: Three;
}
const PLACES: Place[] = [
  {
    pic: 'tree',
    name: ['Forest', 'Hutan', '森林'],
    begin: [
      '{name} walks into the forest. The trees are tall and the leaves whisper. A small path goes on between the roots.',
      '{name} masuk ke hutan. Pokok-pokok tinggi dan daun berbisik. Ada laluan kecil di celah akar.',
      '{name}走进森林。树很高，叶子沙沙响。树根中间有一条小路。',
    ],
    friends: [
      {
        pic: 'rabbit',
        who: ['a rabbit', 'seekor arnab', '一只兔子'],
        trouble: [
          'Under a fern sits a rabbit with wet eyes. "I dropped my carrot basket," it says, "and I am too tired to look."',
          'Di bawah paku-pakis ada seekor arnab yang bersedih. "Bakul lobak saya jatuh," katanya, "dan saya terlalu letih untuk mencarinya."',
          '蕨叶下面坐着一只眼睛湿湿的兔子。它说：“我的胡萝卜篮子掉了，我太累了，找不动。”',
        ],
        thanks: ['The rabbit waves with both ears.', 'Arnab itu melambai dengan kedua-dua telinganya.', '兔子用两只耳朵向你挥手。'],
      },
      {
        pic: 'bird',
        who: ['a little bird', 'seekor burung kecil', '一只小鸟'],
        trouble: [
          'On a low branch sits a little bird. "It is my first day of flying," it says, "and I have forgotten how to begin."',
          'Di dahan rendah ada seekor burung kecil. "Hari ini hari pertama saya terbang," katanya, "dan saya lupa macam mana nak mula."',
          '矮树枝上坐着一只小鸟。它说：“今天我第一次飞，可是我忘了怎么开始。”',
        ],
        thanks: [
          'The little bird flies a circle above you and sings.',
          'Burung kecil itu terbang berpusing di atas dan menyanyi.',
          '小鸟在你头上飞了一圈，唱着歌。',
        ],
      },
    ],
    way: ['Then the path goes into a cave.', 'Kemudian laluan itu masuk ke dalam gua.', '接着小路通进一个山洞。'],
  },
  {
    pic: 'boat',
    name: ['Sea', 'Laut', '大海'],
    begin: [
      '{name} climbs into a small wooden boat. The water is flat and shiny, and an island is waiting far away.',
      '{name} naik ke dalam bot kayu yang kecil. Air tenang dan berkilat, dan sebuah pulau menunggu di kejauhan.',
      '{name}坐上一只小木船。水面平平的，亮亮的，远处有一座小岛在等你。',
    ],
    friends: [
      {
        pic: 'turtle',
        who: ['a turtle', 'seekor penyu', '一只海龟'],
        trouble: [
          'A turtle looks out of the water. "I want to go back to my beach," it says, "and all the waves look the same."',
          'Seekor penyu menjenguk dari air. "Saya mahu balik ke pantai saya," katanya, "tetapi semua ombak nampak sama."',
          '一只海龟从水里探出头来。它说：“我想回我的沙滩，可是海浪看起来都一样。”',
        ],
        thanks: [
          'The turtle swims next to the boat for a while and nods.',
          'Penyu itu berenang di sebelah bot sekejap dan mengangguk.',
          '海龟在船边游了一会儿，点了点头。',
        ],
      },
      {
        pic: 'crab',
        who: ['a crab', 'seekor ketam', '一只螃蟹'],
        trouble: [
          'On a rock sits a crab with a sad face. "My friends are playing over there," it says, "and I am too shy to ask."',
          'Di atas batu ada seekor ketam yang sugul. "Kawan-kawan saya main di sana," katanya, "dan saya malu nak tanya."',
          '石头上坐着一只愁眉苦脸的螃蟹。它说：“我的朋友在那边玩，我不好意思开口。”',
        ],
        thanks: [
          'The crab clicks its claws like a tiny drum.',
          'Ketam itu mengetuk sepitnya macam gendang kecil.',
          '螃蟹像打小鼓一样敲着钳子。',
        ],
      },
    ],
    way: ['Then thick fog comes over the sea.', 'Kemudian kabus tebal menyelubungi laut.', '接着海上起了浓雾。'],
  },
  {
    pic: 'rocket',
    name: ['Space', 'Angkasa', '太空'],
    begin: [
      '{name} sits down in a rocket and presses the green button. Five, four, three, two, one! The Earth gets as small as a marble.',
      '{name} duduk di dalam roket dan menekan butang hijau. Lima, empat, tiga, dua, satu! Bumi jadi sekecil guli.',
      '{name}坐进火箭，按下绿色按钮。五、四、三、二、一！地球变得像弹珠一样小。',
    ],
    friends: [
      {
        pic: 'star',
        who: ['a small star', 'sebutir bintang kecil', '一颗小星星'],
        trouble: [
          'A small star floats by, pale and quiet. "I am new," it says, "and I do not know where my place in the sky is."',
          'Sebutir bintang kecil terapung, pucat dan senyap. "Saya baharu di sini," katanya, "dan saya tidak tahu di mana tempat saya di langit."',
          '一颗小星星飘过来，淡淡的，很安静。它说：“我是新来的，不知道我在天空的哪个位置。”',
        ],
        thanks: [
          'The star blinks twice. That means thank you.',
          'Bintang itu berkelip dua kali. Itu maksudnya terima kasih.',
          '星星眨了两下眼睛，意思是谢谢。',
        ],
      },
      {
        pic: 'moon',
        who: ['the Moon', 'Bulan', '月亮'],
        trouble: [
          'The Moon opens one eye. "I hum the children to sleep," it says, "and today I have lost my tune."',
          'Bulan membuka sebelah mata. "Saya bersenandung supaya kanak-kanak tidur," katanya, "dan hari ini lagu saya hilang."',
          '月亮睁开一只眼睛。它说：“我每晚哼歌哄孩子睡觉，可是今天我忘了调子。”',
        ],
        thanks: ['The Moon hums, very low and very soft.', 'Bulan bersenandung, sangat perlahan dan lembut.', '月亮轻轻地哼着歌。'],
      },
    ],
    way: [
      'Then the rocket flies behind a planet, where no light comes.',
      'Kemudian roket terbang ke belakang sebuah planet, tempat tiada cahaya.',
      '接着火箭飞到一颗行星后面，那里没有光。',
    ],
  },
];
const THINGS: { pic: string; name: Three; helps: [Three, Three, Three] }[] = [
  {
    pic: 'lamp',
    name: ['Lamp', 'Lampu', '灯'],
    helps: [
      [
        '{name} switches on the lamp. The walls glitter like sugar, and the way out is easy to see.',
        '{name} menghidupkan lampu. Dinding gua berkilau macam gula, dan jalan keluar mudah dilihat.',
        '{name}打开灯。洞壁像糖一样闪闪发亮，出口一下子就看见了。',
      ],
      [
        '{name} holds the lamp up high. A lighthouse sees it and blinks back: this way!',
        '{name} mengangkat lampu tinggi-tinggi. Rumah api nampak dan berkelip balik: ke sini!',
        '{name}把灯举得高高的。灯塔看见了，也闪了闪：往这边！',
      ],
      [
        '{name} puts the lamp in the window. Now you can read the map of the stars.',
        '{name} meletakkan lampu di tingkap. Sekarang peta bintang boleh dibaca.',
        '{name}把灯放在窗边，现在看得清星星地图了。',
      ],
    ],
  },
  {
    pic: 'umbrella',
    name: ['Umbrella', 'Payung', '雨伞'],
    helps: [
      [
        'Water drips from the roof of the cave, drip, drip. {name} opens the umbrella and walks through dry.',
        'Air menitis dari bumbung gua, tik, tik. {name} membuka payung dan berjalan tanpa basah.',
        '洞顶滴答滴答地滴水。{name}撑开雨伞，一点也没淋湿地走了过去。',
      ],
      [
        '{name} opens the umbrella like a sail. The wind takes it and pulls the boat out of the fog.',
        '{name} membuka payung macam layar. Angin menangkapnya dan menarik bot keluar dari kabus.',
        '{name}把雨伞撑开当船帆。风吹着它，把船带出了浓雾。',
      ],
      [
        'Tiny stones patter on the rocket. {name} holds the umbrella out, and they bounce off, ping, ping.',
        'Batu-batu kecil mengetuk roket. {name} menghulurkan payung, dan batu itu melantun, ping, ping.',
        '小石子噼里啪啦地打在火箭上。{name}伸出雨伞，石子叮叮地弹开了。',
      ],
    ],
  },
  {
    pic: 'kite',
    name: ['Kite', 'Layang-layang', '风筝'],
    helps: [
      [
        '{name} ties the kite string to a rock at the entrance and holds the end. Nobody can get lost now.',
        '{name} mengikat tali layang-layang pada batu di pintu gua dan memegang hujungnya. Kini tiada siapa boleh sesat.',
        '{name}把风筝线绑在洞口的石头上，手里牵着另一头，这样谁也不会迷路。',
      ],
      [
        '{name} lets the kite rise above the fog. It turns towards the island and shows the way.',
        '{name} menerbangkan layang-layang ke atas kabus. Ia menghala ke pulau dan menunjukkan jalan.',
        '{name}让风筝飞到雾的上面。它朝着小岛飘，指出了方向。',
      ],
      [
        '{name} ties the kite to the rocket. It catches the sunlight and pulls you round the planet.',
        '{name} mengikat layang-layang pada roket. Ia menangkap cahaya matahari dan menarik roket mengelilingi planet.',
        '{name}把风筝绑在火箭上。它接住阳光，拉着火箭绕过了行星。',
      ],
    ],
  },
];
const KIND: [Three, Three][] = [
  [
    ['Ask what would help', 'Tanya apa yang boleh membantu', '问问怎样能帮忙'],
    [
      '{name} sits down and asks: "What would help you?" {Who} thinks for a moment and tells everything. Together you find a way.',
      '{name} duduk dan bertanya: "Apa yang boleh membantu?" Kawan itu berfikir sekejap dan menceritakan semuanya. Bersama-sama kamu menemui caranya.',
      '{name}坐下来问：“怎样才能帮到你？”它想了想，把事情都说了。你们一起想出了办法。',
    ],
  ],
  [
    ['Share a snack first', 'Kongsi makanan dahulu', '先分享点心'],
    [
      '{name} breaks a cookie in two. After the last crumb everything looks easier, and together you find a way.',
      '{name} mematahkan biskut kepada dua. Selepas serbuk terakhir, semuanya nampak lebih mudah, dan bersama-sama kamu menemui caranya.',
      '{name}把饼干分成两半。吃完最后一点碎屑，事情好像容易多了，你们一起想出了办法。',
    ],
  ],
  [
    ['Sit quietly together', 'Duduk senyap bersama', '安静地坐在一起'],
    [
      '{name} says nothing and stays close by. After a while {who} breathes slowly again, and together you find a way.',
      '{name} tidak berkata apa-apa dan duduk dekat. Selepas seketika kawan itu bernafas perlahan semula, dan bersama-sama kamu menemui caranya.',
      '{name}什么也没说，只是陪在旁边。过了一会儿，它慢慢平静下来，你们一起想出了办法。',
    ],
  ],
];

const pics = (l: L, list: { pic: string; name: Three }[]): Choice[] => list.map(x => ({ text: x.name[l], pic: x.pic }));
const which = (text: string, list: { text: string }[]): number => {
  const s = plain(text),
    n = /^(?:number |nombor |第)?([1-3])/.exec(s);
  if (n && Number(n[1]) <= list.length) return Number(n[1]) - 1;
  const i = list.findIndex(x => {
    const o = plain(x.text);
    return (
      s === o ||
      o.split(' ').some(w => w.length > 3 && s.includes(w)) ||
      (/\p{Script=Han}/u.test(o) && [...o].filter(c => s.includes(c)).length >= Math.ceil(o.length / 2))
    );
  });
  // whatever a child says, the story goes on
  return i < 0 ? roll(list.length) : i;
};

export function tale(text: string, l: L, t: Tale | null, kid: Kid): Reply {
  const name = kid.name || (['You', 'Kamu', '你'] as const)[l],
    r = (say: string, tale: Tale | null, more: Partial<Reply> = {}): Reply => ({
      kind: 'story',
      sure: 1,
      about: 'story',
      text: say,
      tale,
      ...more,
    });
  if (!t || t.step === 0)
    return r(
      fill(l, [
        'Let us make a story, and you decide. Where does it begin?',
        'Mari buat cerita, dan kamu yang memilih. Di mana ia bermula?',
        '我们来编个故事，由你决定。从哪里开始？',
      ]),
      { step: 1, place: 0, thing: 0, friend: 0, sum: [0, 0] },
      { choices: pics(l, PLACES) },
    );
  if (t.step === 1) {
    const place = which(text, pics(l, PLACES));
    return r(
      fill(l, PLACES[place]!.begin, { name }) + ' ' + fill(l, ['What is in the backpack?', 'Apa yang ada dalam beg?', '背包里装着什么？']),
      { ...t, step: 2, place },
      { choices: pics(l, THINGS) },
    );
  }
  const place = PLACES[t.place]!;
  if (t.step === 2) {
    const thing = which(text, pics(l, THINGS)),
      friend = roll(2);
    return r(
      fill(l, place.friends[friend]!.trouble) +
        ' ' +
        fill(l, ['What does {name} do?', 'Apa yang {name} buat?', '{name}会怎么做？'], { name }),
      { ...t, step: 3, thing, friend },
      { choices: KIND.map(k => ({ text: k[0][l] })) },
    );
  }
  const f = place.friends[t.friend]!,
    who = f.who[l];
  if (t.step === 3) {
    const k = which(
        text,
        KIND.map(x => ({ text: x[0][l] })),
      ),
      top = kid.level >= 2 ? 9 : kid.level === 1 ? 6 : 3,
      a = 2 + roll(top),
      b = 1 + roll(kid.level >= 1 ? 5 : 2),
      n = a + b;
    return r(
      [
        fill(l, KIND[k]![1], { name, who, Who: who.charAt(0).toUpperCase() + who.slice(1) }),
        place.way[l],
        fill(l, THINGS[t.thing]!.helps[t.place]!, { name }),
        fill(
          l,
          [
            'At the end stands a gate with {a} gold buttons and {b} blue ones. It opens when somebody says how many there are.',
            'Di hujungnya ada pintu pagar dengan {a} butang emas dan {b} butang biru. Ia terbuka apabila seseorang menyebut jumlahnya.',
            '尽头有一扇门，上面有{a}颗金色按钮和{b}颗蓝色按钮。说出一共有几颗，门就会打开。',
          ],
          { a, b },
        ),
      ].join(l === 2 ? '' : ' '),
      { ...t, step: 4, sum: [a, b] },
      {
        wait: {
          kind: 'number',
          answer: n,
          help: [`Start at ${a} and count ${b} more.`, `Mula dari ${a} dan kira ${b} lagi.`, `从${a}开始，再数${b}颗。`],
        },
        choices: [...new Set([n, n + 1, Math.max(1, n - 1)])].sort((x, y) => x - y).map(x => ({ text: String(x) })),
      },
    );
  }
  if (t.step === 4)
    return r(
      [
        fill(l, ['{n}! The gate swings open.', '{n}! Pintu itu terbuka.', '{n}！门打开了。'], { n: t.sum[0] + t.sum[1] }),
        fill(
          l,
          t.place === 0
            ? [
                'Behind it lies a clearing full of light, and in the middle stands a table with your favourite food.',
                'Di sebaliknya ada kawasan lapang yang terang, dan di tengahnya sebuah meja dengan makanan kegemaran kamu.',
                '门后是一片洒满阳光的空地，中间的桌子上摆着你最爱吃的东西。',
              ]
            : t.place === 1
              ? [
                  'Behind it lies the island: warm sand, a swing on a palm tree and nobody in a hurry.',
                  'Di sebaliknya ialah pulau itu: pasir hangat, buaian di pokok kelapa dan tiada siapa tergesa-gesa.',
                  '门后就是小岛：暖暖的沙子，椰树上的秋千，谁也不着急。',
                ]
              : [
                  'Behind it a hundred stars are dancing slowly, and there is still one place free next to them.',
                  'Di sebaliknya seratus bintang menari perlahan, dan masih ada satu tempat di sebelah mereka.',
                  '门后有一百颗星星在慢慢跳舞，旁边还留着一个位置。',
                ],
        ),
        f.thanks[l],
        fill(l, ['Then it is time to go home. The end.', 'Kemudian tiba masa untuk pulang. Tamat.', '然后该回家了。故事讲完了。']),
        fill(l, ['Do you remember who needed help?', 'Kamu ingat siapa yang perlukan bantuan?', '你还记得是谁需要帮忙吗？']),
      ].join(l === 2 ? '' : ' '),
      { ...t, step: 5 },
      {
        choices: [place.friends[t.friend]!, PLACES[(t.place + 1) % 3]!.friends[0]!]
          .sort((a, b) => (a.pic < b.pic ? -1 : 1))
          .map(x => ({ text: x.who[l], pic: x.pic })),
      },
    );
  const right =
    plain(text).includes(plain(who)) ||
    plain(who)
      .split(' ')
      .some(w => w.length > 3 && plain(text).includes(w));
  return r(
    right
      ? fill(l, ['Yes, {who}. You listened well!', 'Ya, {who}. Kamu mendengar dengan baik!', '对，是{who}。你听得很认真！'], { who })
      : fill(l, ['It was {who}. I liked how you helped.', 'Ia {who}. Saya suka cara kamu membantu.', '是{who}。我喜欢你帮忙的样子。'], {
          who,
        }),
    null,
    { about: undefined, next: [fill(l, ['Another story', 'Cerita lagi', '再编一个故事'])] },
  );
}
