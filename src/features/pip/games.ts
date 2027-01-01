/* Pip's quiz, riddles and number games. Every question can be answered by typing, by talking or by tapping. */
import { ANIMALS, nameOf } from './animals';
import { numberIn } from './numbers';
import { type L, type Three, meant, plain } from './text';
import { type Choice, type Game, type Reply, type Wait, fill, roll, take } from './types';
import { lexicon, opposites } from './words';
import { planets, shapeList } from './world';

interface Ask {
  id: string;
  ask: Three;
  wait: Wait;
  choices?: Choice[];
}
const mix = <T>(a: readonly T[]): T[] => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = roll(i + 1);
    [b[i], b[j]] = [b[j]!, b[i]!];
  }
  return b;
};
const some = <T>(a: readonly T[], n: number): T[] => mix(a).slice(0, n);
const near = (n: number, from = 0): number[] =>
  mix([
    n,
    ...some(
      [n - 2, n - 1, n + 1, n + 2, n + 3].filter(x => x >= from),
      2,
    ),
  ]);

/* pictures Pip can show, with their names */
const PIC: Record<string, Three> = {
  apple: ['apple', 'epal', '苹果'], ball: ['ball', 'bola', '球'], banana: ['banana', 'pisang', '香蕉'], bed: ['bed', 'katil', '床'], bee: ['bee', 'lebah', '蜜蜂'], bird: ['bird', 'burung', '鸟'], boat: ['boat', 'bot', '船'], book: ['book', 'buku', '书'],
  bus: ['bus', 'bas', '巴士'], butterfly: ['butterfly', 'rama-rama', '蝴蝶'], car: ['car', 'kereta', '汽车'], carrot: ['carrot', 'lobak merah', '胡萝卜'], cat: ['cat', 'kucing', '猫'], clock: ['clock', 'jam', '时钟'], cloud: ['cloud', 'awan', '云'], cow: ['cow', 'lembu', '牛'],
  crab: ['crab', 'ketam', '螃蟹'], cup: ['cup', 'cawan', '杯子'], dog: ['dog', 'anjing', '狗'], duck: ['duck', 'itik', '鸭子'], egg: ['egg', 'telur', '鸡蛋'], elephant: ['elephant', 'gajah', '大象'], fish: ['fish', 'ikan', '鱼'], flower: ['flower', 'bunga', '花'], frog: ['frog', 'katak', '青蛙'],
  hat: ['hat', 'topi', '帽子'], hen: ['hen', 'ayam', '母鸡'], house: ['house', 'rumah', '房子'], icecream: ['ice cream', 'aiskrim', '冰淇淋'], key: ['key', 'kunci', '钥匙'], kite: ['kite', 'layang-layang', '风筝'], lamp: ['lamp', 'lampu', '灯'], leaf: ['leaf', 'daun', '叶子'], lion: ['lion', 'singa', '狮子'],
  mango: ['mango', 'mangga', '芒果'], milk: ['milk', 'susu', '牛奶'], monkey: ['monkey', 'monyet', '猴子'], moon: ['moon', 'bulan', '月亮'], octopus: ['octopus', 'sotong kurita', '章鱼'], orange: ['orange', 'oren', '橙子'], pencil: ['pencil', 'pensel', '铅笔'], phone: ['phone', 'telefon', '电话'], pig: ['pig', 'khinzir', '猪'],
  rabbit: ['rabbit', 'arnab', '兔子'], rice: ['rice', 'nasi', '米饭'], rocket: ['rocket', 'roket', '火箭'], shirt: ['shirt', 'baju', '衬衫'], shoe: ['shoe', 'kasut', '鞋子'], soap: ['soap', 'sabun', '肥皂'], sock: ['sock', 'stokin', '袜子'], star: ['star', 'bintang', '星星'], sun: ['sun', 'matahari', '太阳'],
  toothbrush: ['toothbrush', 'berus gigi', '牙刷'], train: ['train', 'kereta api', '火车'], tree: ['tree', 'pokok', '树'], turtle: ['turtle', 'penyu', '海龟'], umbrella: ['umbrella', 'payung', '雨伞'], whale: ['whale', 'ikan paus', '鲸鱼'], durian: ['durian', 'durian', '榴莲'], chair: ['chair', 'kerusi', '椅子'], bottle: ['bottle', 'botol', '瓶子'],
}; // prettier-ignore
const pic = (id: string, l: L): Choice => ({ text: PIC[id]![l], pic: id });

/* in English the answer is a sentence of its own, so that its recording fits behind every cheer */
const YES: Three[] = [
  ['Yes! {a}.', 'Ya! {a}.', '对了！{a}。'],
  ['Right! {a}.', 'Betul, {a}.', '没错，{a}。'],
  ['You got it! {a}.', 'Tepat: {a}.', '答对了：{a}。'],
  ['Well thought! {a}.', '{a}, bagus fikiran kamu!', '{a}，想得真好！'],
];
const SOFT: Three[] = [
  ['Not this one. {h} Try once more.', 'Bukan yang ini. {h} Cuba sekali lagi.', '不是这个。{h}再试一次。'],
  ['Close! {h} Have another go.', 'Hampir! {h} Cuba lagi.', '差一点！{h}再想想。'],
];
const TELL: Three = ['The answer is {a}. Now you know it.', 'Jawapannya {a}. Sekarang kamu sudah tahu.', '答案是{a}。现在你知道了。'];

/* ---------- questions ---------- */
const word = (id: string, ask: Three, right: Choice, others: Choice[], help: Three, extra: string[] = []): Ask => ({
  id,
  ask,
  wait: { kind: 'word', answers: [right.text, ...extra], show: [right.text, right.text, right.text], help },
  choices: mix([right, ...others]),
});
const number = (id: string, ask: Three, answer: number, help: Three, choose = true): Ask => ({
  id,
  ask,
  wait: { kind: 'number', answer, help },
  choices: choose ? near(answer).map(n => ({ text: String(n) })) : undefined,
});

/* which of these: question, right picture, wrong pictures, hint */
const WHICH: [Three, string, string[], Three][] = [
  [['What do we wear on our feet?', 'Apa yang kita pakai di kaki?', '我们脚上穿什么？'], 'shoe', ['hat', 'cup', 'book', 'kite'], ['We tie the laces.', 'Kita ikat talinya.', '要系鞋带哦。']],
  [['What keeps us dry in the rain?', 'Apa yang melindungi kita daripada hujan?', '下雨时什么不让我们淋湿？'], 'umbrella', ['ball', 'banana', 'lamp', 'fish'], ['You open it over your head.', 'Kamu buka di atas kepala.', '在头上撑开。']],
  [['Which one can you eat?', 'Yang mana boleh dimakan?', '哪一个可以吃？'], 'apple', ['shoe', 'clock', 'car', 'key'], ['It is a fruit.', 'Ia sejenis buah.', '它是一种水果。']],
  [['Which one can fly?', 'Yang mana boleh terbang?', '哪一个会飞？'], 'bird', ['fish', 'pig', 'cow', 'crab'], ['It has feathers.', 'Ia ada bulu pelepah.', '它有羽毛。']],
  [['What shows us the time?', 'Apa yang menunjukkan masa?', '什么告诉我们时间？'], 'clock', ['cup', 'sock', 'tree', 'milk'], ['It goes tick, tock.', 'Ia berbunyi tik, tok.', '它会滴答滴答响。']],
  [['What do we use to clean our teeth?', 'Apa yang kita guna untuk gosok gigi?', '我们用什么刷牙？'], 'toothbrush', ['pencil', 'key', 'soap', 'carrot'], ['It has small, soft hairs.', 'Ia ada bulu yang halus.', '它有软软的小毛。']],
  [['What can we see in the sky at night?', 'Apa yang kita nampak di langit waktu malam?', '晚上天空中能看到什么？'], 'moon', ['flower', 'boat', 'egg', 'bus'], ['It is round and bright.', 'Ia bulat dan terang.', '它圆圆的，亮亮的。']],
  [['Which one lives in the water?', 'Yang mana tinggal di dalam air?', '哪一个住在水里？'], 'fish', ['cat', 'bird', 'rabbit', 'monkey'], ['It has fins.', 'Ia ada sirip.', '它有鱼鳍。']],
  [['What does a bee visit?', 'Lebah pergi ke mana?', '蜜蜂会去找什么？'], 'flower', ['car', 'shoe', 'phone', 'bed'], ['It smells nice and has petals.', 'Ia wangi dan ada kelopak.', '它香香的，有花瓣。']],
  [['What opens a locked door?', 'Apa yang membuka pintu berkunci?', '什么能打开锁着的门？'], 'key', ['egg', 'sock', 'banana', 'cloud'], ['It is small and made of metal.', 'Ia kecil dan dibuat daripada logam.', '它小小的，是金属做的。']],
  [['Where do we sleep?', 'Di mana kita tidur?', '我们在哪里睡觉？'], 'bed', ['boat', 'tree', 'cup', 'train'], ['It is soft and has a pillow.', 'Ia lembut dan ada bantal.', '它软软的，还有枕头。']],
  [['What goes up to space?', 'Apa yang naik ke angkasa?', '什么会飞上太空？'], 'rocket', ['bus', 'boat', 'train', 'kite'], ['Five, four, three, two, one!', 'Lima, empat, tiga, dua, satu!', '五、四、三、二、一！']],
  [['What washes germs off our hands?', 'Apa yang membasuh kuman di tangan?', '什么能洗掉手上的细菌？'], 'soap', ['milk', 'book', 'hat', 'leaf'], ['It makes bubbles.', 'Ia berbuih.', '它会起泡泡。']],
  [['What is cold and sweet?', 'Apa yang sejuk dan manis?', '什么又冷又甜？'], 'icecream', ['carrot', 'egg', 'rice', 'soap'], ['It melts in the sun.', 'Ia cair di bawah matahari.', '它在太阳下会融化。']],
]; // prettier-ignore
/* the colour of things: picture, colour in three languages, hex */
const COLOURS: Record<string, [Three, string]> = {
  red: [['red', 'merah', '红色'], '#e5484d'],
  yellow: [['yellow', 'kuning', '黄色'], '#f5c518'],
  green: [['green', 'hijau', '绿色'], '#3f9e4d'],
  blue: [['blue', 'biru', '蓝色'], '#3b82c4'],
  orange: [['orange', 'oren', '橙色'], '#f08a24'],
  white: [['white', 'putih', '白色'], '#ffffff'],
  brown: [['brown', 'coklat', '棕色'], '#8a5a3b'],
  pink: [['pink', 'merah jambu', '粉红色'], '#f29bb7'],
};
const HAS_COLOUR: [Three, string][] = [
  [['a banana', 'pisang', '香蕉'], 'yellow'],
  [['a leaf', 'daun', '叶子'], 'green'],
  [['a carrot', 'lobak merah', '胡萝卜'], 'orange'],
  [['milk', 'susu', '牛奶'], 'white'],
  [['a frog', 'katak', '青蛙'], 'green'],
  [['a pig', 'khinzir', '小猪'], 'pink'],
  [['chocolate', 'coklat', '巧克力'], 'brown'],
  [['the sky on a sunny day', 'langit pada hari cerah', '晴天的天空'], 'blue'],
  [['a strawberry', 'strawberi', '草莓'], 'red'],
];
const SAYS = ['cat', 'dog', 'cow', 'duck', 'lion', 'pig', 'frog', 'bee', 'hen', 'elephant'];

function quizAsk(level: number, l: L, used: string[]): Ask {
  const plans: (() => Ask)[] = [];
  const animal = (id: string) => ANIMALS.find(a => a.id === id || a.names[0].includes(id));
  if (level <= 1) {
    plans.push(() => {
      const w = take(mix(WHICH.filter(x => !used.includes('w.' + x[1]))).concat(WHICH));
      return word(
        'w.' + w[1],
        w[0],
        pic(w[1], l),
        some(w[2], 2).map(p => pic(p, l)),
        w[3],
      );
    });
    plans.push(() => {
      const list = SAYS.filter(x => !(l === 1 && x === 'pig')),
        id = take(mix(list)),
        s = (animal(id)!.sound ?? ['', '', '']).map(x => x.split(/, | dan |，/)[0]!);
      return word(
        's.' + id,
        [`Who says "${s[0]}"?`, `Siapa yang berbunyi "${s[1]!.replace(/"/g, '')}"?`, `谁会“${s[2]}”地叫？`],
        pic(id, l),
        some(
          list.filter(x => x !== id && !(x === 'lion' && id === 'elephant')),
          2,
        ).map(p => pic(p, l)),
        ['Make the sound with your mouth and listen.', 'Tiru bunyi itu dan dengar.', '用嘴巴学一学，听听看。'],
      );
    });
    plans.push(() => {
      const [n, c] = take(mix(HAS_COLOUR.filter(x => !(l === 1 && x[0][0] === 'a pig')))),
        dot = (k: string): Choice => ({ text: COLOURS[k]![0][l], dot: COLOURS[k]![1] });
      return word(
        'c.' + n[0],
        [`What colour is ${n[0]}?`, `Apa warna ${n[1]}?`, `${n[2]}是什么颜色？`],
        dot(c),
        some(
          Object.keys(COLOURS).filter(k => k !== c),
          2,
        ).map(dot),
        ['Close your eyes and see it in your head.', 'Tutup mata dan bayangkan.', '闭上眼睛，在脑子里看一看。'],
      );
    });
    plans.push(() => {
      const a = 1 + roll(level ? 6 : 3),
        b = 1 + roll(level ? 4 : 2);
      return number(`n.${a}+${b}`, [`What is ${a} + ${b}?`, `Berapa ${a} + ${b}?`, `${a} + ${b} 等于多少？`], a + b, [
        `Start at ${a} and count ${b} more.`,
        `Mula dari ${a} dan kira ${b} lagi.`,
        `从${a}开始，再数${b}个。`,
      ]);
    });
  }
  if (level >= 1) {
    plans.push(() => {
      const keys = opposites[l]!.filter(p => p[0] && p[1]),
        [a, b] = take(mix(keys)) as [string, string];
      return word(
        'o.' + a,
        [`What is the opposite of "${a}"?`, `Apa lawan bagi "${a}"?`, `“${a}”的反义词是什么？`],
        { text: b },
        some(
          keys.filter(p => p[0] !== a && p[1] !== b && p[0] !== b).map(p => p[1]),
          2,
        ).map(text => ({ text })),
        ['Think of the other end.', 'Fikirkan yang sebaliknya.', '想想相反的那一边。'],
      );
    });
    plans.push(() => {
      const f = take(mix(shapeList.filter(x => x.sides >= 3 && x.sides <= 8 && !/cube|star|diamond/.test(x.name[0]))));
      return number(
        'f.' + f.name[0],
        [`How many sides does a ${f.name[0]} have?`, `Berapa sisi ${f.name[1]}?`, `${f.name[2]}有几条边？`],
        f.sides,
        ['Draw it in the air and count the lines.', 'Lukis di udara dan kira garisannya.', '在空中画一画，数数有几条线。'],
      );
    });
    plans.push(() => {
      const list = ANIMALS.filter(a => a.legs && [2, 4, 6, 8].includes(a.legs) && a.id !== 'octopus' && a.id !== 'bat'),
        a = take(mix(list)),
        n = nameOf(a, l);
      return {
        id: 'l.' + a.id,
        ask: [`How many legs does ${/^[aeiou]/.test(n) ? 'an' : 'a'} ${n} have?`, `Berapa kaki ${n}?`, `${n}有几条腿？`],
        wait: {
          kind: 'number',
          answer: a.legs,
          help: ['Insects have 6 and spiders have 8.', 'Serangga ada 6 dan labah-labah ada 8.', '昆虫有六条，蜘蛛有八条。'],
        },
        choices: [2, 4, 6, 8]
          .filter((x, _, all) => x === a.legs || all.indexOf(x) !== (all.indexOf(a.legs) + 2) % 4)
          .map(x => ({ text: String(x) })),
      };
    });
  }
  if (level >= 1 && l !== 2)
    plans.push(() => {
      const list = Object.keys(PIC).filter(k => /^[a-z]+$/.test(PIC[k]![l]) && !(l === 1 && k === 'pig')),
        id = take(mix(list)),
        first = PIC[id]![l][0]!;
      return word(
        'b.' + id,
        [`Which one starts with the letter ${first.toUpperCase()}?`, `Yang mana bermula dengan huruf ${first.toUpperCase()}?`, ''],
        pic(id, l),
        some(
          list.filter(k => PIC[k]![l][0] !== first),
          2,
        ).map(p => pic(p, l)),
        ['Say each word slowly. What do you hear first?', 'Sebut setiap perkataan perlahan-lahan. Apa bunyi pertama?', ''],
      );
    });
  if (level >= 2) {
    plans.push(() => {
      const from = (l === 0 ? 1 : 0) as L,
        w = take(mix(lexicon.filter(x => x[from] !== x[l] && x[l]))),
        others = some(
          lexicon.filter(x => x[l] !== w[l]),
          2,
        );
      return word(
        't.' + w[0],
        [`What is "${w[1]}" in English?`, `Apa maksud "${w[0]}" dalam Bahasa Melayu?`, `“${w[0]}”用中文怎么说？`],
        { text: w[l] },
        others.map(o => ({ text: o[l] })),
        ['Say it out loud. Have you heard it before?', 'Sebut kuat-kuat. Pernah dengar?', '大声念一念，听过吗？'],
      );
    });
    plans.push(() => {
      const plus = roll(2) === 0,
        a = 6 + roll(12),
        b = 2 + roll(7);
      return plus
        ? number(`n.${a}+${b}`, [`What is ${a} + ${b}?`, `Berapa ${a} + ${b}?`, `${a} + ${b} 等于多少？`], a + b, [
            `Start at ${a} and count ${b} more.`,
            `Mula dari ${a} dan kira ${b} lagi.`,
            `从${a}开始，再数${b}个。`,
          ])
        : number(`n.${a + b}-${b}`, [`What is ${a + b} − ${b}?`, `Berapa ${a + b} − ${b}?`, `${a + b} − ${b} 等于多少？`], a, [
            `Start at ${a + b} and count back ${b}.`,
            `Mula dari ${a + b} dan kira ${b} ke belakang.`,
            `从${a + b}开始，倒着数${b}个。`,
          ]);
    });
    plans.push(() => {
      const f = take(mix(FACTS));
      return word(
        'q.' + f[1][0],
        f[0],
        { text: f[1][l] },
        f[2].map(t => ({ text: t[l] })),
        f[3],
        [f[1][0], f[1][1], f[1][2]],
      );
    });
  }
  if (level >= 3) {
    plans.push(() => {
      const a = 2 + roll(8),
        b = 2 + roll(8);
      return number(`n.${a}x${b}`, [`What is ${a} × ${b}?`, `Berapa ${a} × ${b}?`, `${a} × ${b} 等于多少？`], a * b, [
        `That is ${b} groups of ${a}.`,
        `Itu ${b} kumpulan ${a}.`,
        `就是${b}组，每组${a}个。`,
      ]);
    });
    plans.push(() => {
      const a = 3 + roll(9),
        b = 3 + roll(9);
      return number(
        `m.${a}.${b}`,
        [`Which number is missing? ${a} + ? = ${a + b}`, `Nombor apa yang hilang? ${a} + ? = ${a + b}`, `少了哪个数？${a} + ? = ${a + b}`],
        b,
        [`Count from ${a} up to ${a + b}.`, `Kira dari ${a} hingga ${a + b}.`, `从${a}数到${a + b}。`],
      );
    });
    plans.push(() => {
      const i = roll(planets.length - 1),
        p = planets[i]!,
        q = planets[i + 1]!;
      return word(
        'p.' + p.name[0],
        [
          `Which planet comes after ${p.name[0]}, going away from the Sun?`,
          `Planet apa selepas ${p.name[1]}, semakin jauh dari Matahari?`,
          `从太阳往外数，${p.name[2]}后面是哪颗行星？`,
        ],
        { text: q.name[l] },
        some(
          planets.filter(x => x !== p && x !== q),
          2,
        ).map(x => ({ text: x.name[l] })),
        [
          'Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus, Neptune.',
          'Utarid, Zuhrah, Bumi, Marikh, Musytari, Zuhal, Uranus, Neptun.',
          '水、金、地、火、木、土、天王、海王。',
        ],
      );
    });
  }
  for (let i = 0; i < 24; i++) {
    const a = plans[roll(plans.length)]!();
    if (!used.includes(a.id) || i > 20) return a;
  }
  return plans[0]!();
}
/* question, right answer, two wrong ones, hint */
const FACTS: [Three, Three, [Three, Three], Three][] = [
  [['What do bees make?', 'Apa yang lebah hasilkan?', '蜜蜂做什么？'], ['honey', 'madu', '蜂蜜'], [['milk', 'susu', '牛奶'], ['bread', 'roti', '面包']], ['It is sweet and golden.', 'Ia manis dan berwarna emas.', '它甜甜的，金黄色。']],
  [['What is frozen water called?', 'Apa nama air yang beku?', '冻住的水叫什么？'], ['ice', 'ais', '冰'], [['steam', 'wap', '蒸汽'], ['rain', 'hujan', '雨']], ['It is cold and hard.', 'Ia sejuk dan keras.', '它又冷又硬。']],
  [['How does a fish breathe?', 'Ikan bernafas dengan apa?', '鱼用什么呼吸？'], ['with gills', 'dengan insang', '用鳃'], [['with its tail', 'dengan ekor', '用尾巴'], ['with its eyes', 'dengan mata', '用眼睛']], ['They are on the sides of its head.', 'Ia di tepi kepala.', '在头的两边。']],
  [['What pulls things down to the ground?', 'Apa yang menarik benda ke bawah?', '什么把东西拉到地上？'], ['gravity', 'graviti', '重力'], [['wind', 'angin', '风'], ['light', 'cahaya', '光']], ['It keeps your feet on the floor.', 'Ia memastikan kaki kamu di lantai.', '它让你的脚留在地上。']],
  [['Which bin is for paper in Malaysia?', 'Kertas masuk ke tong warna apa?', '在马来西亚，纸放进哪种颜色的桶？'], ['blue', 'biru', '蓝色'], [['brown', 'coklat', '棕色'], ['orange', 'oren', '橙色']], ['It has the colour of the sea.', 'Warnanya macam laut.', '和大海一个颜色。']],
  [['What does a plant need to grow?', 'Apa yang pokok perlukan untuk membesar?', '植物长大需要什么？'], ['water and light', 'air dan cahaya', '水和阳光'], [['sugar and salt', 'gula dan garam', '糖和盐'], ['a blanket', 'selimut', '毯子']], ['Think of rain and sun.', 'Fikirkan hujan dan matahari.', '想想雨和太阳。']],
  [['What is the capital of Malaysia?', 'Apa ibu negara Malaysia?', '马来西亚的首都是哪里？'], ['Kuala Lumpur', 'Kuala Lumpur', '吉隆坡'], [['Penang', 'Pulau Pinang', '槟城'], ['Melaka', 'Melaka', '马六甲']], ['It has two very tall towers.', 'Ia ada dua menara yang tinggi.', '那里有两座很高的塔。']],
  [['What comes out of a cocoon?', 'Apa yang keluar dari kepompong?', '从蛹里会出来什么？'], ['a butterfly', 'rama-rama', '蝴蝶'], [['a bird', 'burung', '小鸟'], ['a frog', 'katak', '青蛙']], ['It has colourful wings.', 'Ia ada sayap berwarna-warni.', '它有彩色的翅膀。']],
  [['What number do we call in an emergency in Malaysia?', 'Nombor apa untuk kecemasan di Malaysia?', '在马来西亚，紧急时打什么号码？'], ['999', '999', '999'], [['123', '123', '123'], ['555', '555', '555']], ['The same number three times, a big one.', 'Nombor yang sama tiga kali, nombor besar.', '同一个数字重复三次，是个大数字。']],
  [['Why do we wash our hands?', 'Kenapa kita basuh tangan?', '我们为什么要洗手？'], ['to wash germs away', 'untuk buang kuman', '洗掉细菌'], [['to make them grow', 'supaya tangan membesar', '让手长大'], ['to make them cold', 'supaya sejuk', '让手变冷']], ['They are too small to see.', 'Ia terlalu kecil untuk dilihat.', '它们小得看不见。']],
  [['What gives the Earth light and warmth?', 'Apa yang memberi Bumi cahaya dan haba?', '什么给地球光和温暖？'], ['the Sun', 'Matahari', '太阳'], [['the Moon', 'Bulan', '月亮'], ['a lamp', 'lampu', '灯']], ['You see it in the day.', 'Kamu nampak pada waktu siang.', '白天能看到它。']],
  [['Which animal is the tallest?', 'Haiwan apa paling tinggi?', '最高的动物是什么？'], ['the giraffe', 'zirafah', '长颈鹿'], [['the elephant', 'gajah', '大象'], ['the horse', 'kuda', '马']], ['It has a very long neck.', 'Lehernya sangat panjang.', '它的脖子很长。']],
]; // prettier-ignore

/* ---------- riddles ---------- */
interface Riddle {
  id: string;
  ask: Three;
  help: Three;
  answers: [string[], string[], string[]];
  wrong: Three[];
}
const RIDDLES: Riddle[] = (
  [
    ['clock', 'I have two hands and I cannot clap. What am I?', 'Saya ada dua tangan tetapi tidak boleh bertepuk. Siapa saya?', '我有两只手，却不会拍手。我是什么？', 'I hang on the wall and go tick, tock.', 'Saya di dinding dan berbunyi tik, tok.', '我挂在墙上，滴答滴答。', 'a clock,clock,watch/jam,jam dinding/时钟,钟,手表,表', 'a door/pintu/门', 'a cup/cawan/杯子'],
    ['umbrella', 'I go up when the rain comes down. What am I?', 'Saya naik apabila hujan turun. Siapa saya?', '雨往下落，我往上开。我是什么？', 'You hold me over your head.', 'Kamu pegang saya di atas kepala.', '你把我举在头上。', 'an umbrella,umbrella/payung/雨伞,伞', 'a cloud/awan/云', 'a boat/bot/船'],
    ['hole', 'The more you take away, the bigger I get. What am I?', 'Semakin banyak diambil, semakin besar saya. Siapa saya?', '你拿走越多，我就越大。我是什么？', 'You make me with a spade.', 'Kamu buat saya dengan penyodok.', '用铲子就能挖出我。', 'a hole,hole/lubang/洞,坑,洞洞', 'a cake/kek/蛋糕', 'a tree/pokok/树'],
    ['shadow', 'I follow you all day and I hide in the dark. What am I?', 'Saya ikut kamu sepanjang hari dan hilang dalam gelap. Siapa saya?', '白天我一直跟着你，天黑我就不见了。我是什么？', 'The sun makes me.', 'Matahari membuat saya.', '太阳让我出现。', 'a shadow,shadow,my shadow/bayang,bayang-bayang/影子', 'a dog/anjing/狗', 'the wind/angin/风'],
    ['bottle', 'I have a neck and no head. What am I?', 'Saya ada leher tetapi tiada kepala. Siapa saya?', '我有脖子，没有头。我是什么？', 'You drink from me.', 'Kamu minum daripada saya.', '你用我喝水。', 'a bottle,bottle/botol/瓶子,水瓶,瓶', 'a giraffe/zirafah/长颈鹿', 'a shoe/kasut/鞋子'],
    ['chair', 'I have four legs and I cannot walk. What am I?', 'Saya ada empat kaki tetapi tidak boleh berjalan. Siapa saya?', '我有四条腿，却不会走路。我是什么？', 'You sit on me.', 'Kamu duduk di atas saya.', '你会坐在我上面。', 'a chair,chair,table,a table/kerusi,meja/椅子,桌子,凳子', 'a cat/kucing/猫', 'a bus/bas/巴士'],
    ['sponge', 'I am full of holes and I still hold water. What am I?', 'Saya penuh lubang tetapi boleh menyimpan air. Siapa saya?', '我全身是洞，却能装水。我是什么？', 'You wash the dishes with me.', 'Kamu basuh pinggan dengan saya.', '洗碗时会用到我。', 'a sponge,sponge/span/海绵', 'a bucket/baldi/水桶', 'a net/jaring/网'],
    ['book', 'I have many leaves and I am no tree. I tell you stories. What am I?', 'Saya ada banyak helaian dan bukan pokok. Saya bercerita. Siapa saya?', '我有很多页，会讲故事，却没有嘴巴。我是什么？', 'You open me and read.', 'Kamu buka saya dan baca.', '打开我就能读。', 'a book,book/buku/书,书本', 'a flower/bunga/花', 'a radio/radio/收音机'],
    ['banana', 'I wear a yellow coat. Take it off and eat me. What am I?', 'Saya pakai baju kuning. Buka dan makan saya. Siapa saya?', '我穿着黄色的外套，脱掉就能吃。我是什么？', 'Monkeys like me.', 'Monyet suka saya.', '猴子很喜欢我。', 'a banana,banana/pisang/香蕉', 'a duck/itik/鸭子', 'a lemon/lemon/柠檬'],
    ['sun', 'I get up every morning and I warm your face. What am I?', 'Saya bangun setiap pagi dan memanaskan muka kamu. Siapa saya?', '我每天早上起床，让你的脸暖暖的。我是什么？', 'Do not look straight at me.', 'Jangan pandang saya terus.', '不要直接看着我。', 'the sun,sun/matahari/太阳', 'the moon/bulan/月亮', 'a hen/ayam/母鸡'],
    ['cloud', 'I am white and soft and I cry when I turn grey. What am I?', 'Saya putih dan lembut, dan menangis apabila jadi kelabu. Siapa saya?', '我白白软软的，变灰了就会哭。我是什么？', 'I float in the sky.', 'Saya terapung di langit.', '我飘在天空中。', 'a cloud,cloud/awan/云,白云,云朵', 'a sheep/biri-biri/绵羊', 'a pillow/bantal/枕头'],
    ['towel', 'I get wet while I dry you. What am I?', 'Saya basah semasa mengeringkan kamu. Siapa saya?', '我把你擦干，自己却湿了。我是什么？', 'You need me after a bath.', 'Kamu perlukan saya selepas mandi.', '洗完澡你会用到我。', 'a towel,towel/tuala/毛巾,浴巾', 'soap/sabun/肥皂', 'a fish/ikan/鱼'],
    ['mirror', 'Smile at me and I smile back at you. What am I?', 'Senyum kepada saya dan saya senyum balik. Siapa saya?', '你对我笑，我就对你笑。我是什么？', 'You see yourself in me.', 'Kamu nampak diri kamu dalam saya.', '你能在我里面看到自己。', 'a mirror,mirror/cermin/镜子', 'a teacher/cikgu/老师', 'a window/tingkap/窗户'],
    ['durian', 'I wear a coat of spikes and everyone can smell me. I am a king. What am I?', 'Baju saya berduri dan semua orang boleh bau saya. Saya raja. Siapa saya?', '我穿着带刺的衣服，大家老远就闻到我。我是大王。我是什么？', 'I am a fruit that grows in Malaysia.', 'Saya buah yang tumbuh di Malaysia.', '我是马来西亚的水果。', 'a durian,durian/durian/榴莲', 'a hedgehog/landak/刺猬', 'a pineapple/nanas/菠萝'],
    ['octopus', 'I have eight arms and I live in the sea. What am I?', 'Saya ada lapan lengan dan tinggal di laut. Siapa saya?', '我有八只手臂，住在大海里。我是什么？', 'I can change my colour.', 'Saya boleh menukar warna.', '我会变颜色。', 'an octopus,octopus/sotong kurita,kurita,sotong/章鱼', 'a crab/ketam/螃蟹', 'a spider/labah-labah/蜘蛛'],
    ['egg', 'You have to break me before you can eat me. What am I?', 'Kamu mesti pecahkan saya sebelum makan. Siapa saya?', '要先打破我，才能吃我。我是什么？', 'A hen makes me.', 'Ayam yang menghasilkan saya.', '母鸡会生出我。', 'an egg,egg/telur/鸡蛋,蛋', 'an apple/epal/苹果', 'rice/nasi/米饭'],
    ['turtle', 'I am never in a hurry, because my house is always with me. What am I?', 'Saya tidak pernah tergesa-gesa, kerana rumah saya sentiasa bersama saya. Siapa saya?', '我从不着急，因为我的家一直背在身上。我是什么？', 'I have a hard shell.', 'Saya ada cangkerang yang keras.', '我有硬硬的壳。', 'a turtle,turtle,tortoise,a tortoise,snail,a snail/penyu,kura-kura,siput/乌龟,海龟,蜗牛', 'a rabbit/arnab/兔子', 'a bus/bas/巴士'],
    ['kite', 'I fly without wings and I hold on to a string. What am I?', 'Saya terbang tanpa sayap dan berpegang pada tali. Siapa saya?', '我没有翅膀也能飞，还牵着一根线。我是什么？', 'I need the wind. A wau is one of us.', 'Saya perlukan angin. Wau ialah salah satunya.', '我需要风。Wau 就是其中一种。', 'a kite,kite,wau/layang-layang,wau/风筝', 'a bird/burung/鸟', 'a bee/lebah/蜜蜂'],
  ] as string[][]
).map(r => {
  const three = (s: string): Three => s.split('/') as unknown as Three;
  return {
    id: r[0]!,
    ask: [r[1]!, r[2]!, r[3]!],
    help: [r[4]!, r[5]!, r[6]!],
    answers: r[7]!.split('/').map(x => x.split(',')) as Riddle['answers'],
    wrong: [three(r[8]!), three(r[9]!)],
  };
}); // prettier-ignore

function riddleAsk(l: L, used: string[]): Ask {
  const left = RIDDLES.filter(r => !used.includes(r.id)),
    r = take(mix(left.length ? left : RIDDLES)),
    a = r.answers;
  return {
    id: r.id,
    ask: r.ask,
    wait: {
      kind: 'word',
      answers: a.flat(),
      show: [a[0][0]!, a[1][0]!, a[2][0]!],
      help: r.help,
      // the choices come after the first try
      choices: mix([{ text: a[l][0]! }, ...r.wrong.map(w => ({ text: w[l] }))]),
    },
  };
}

function sumAsk(level: number): Ask {
  const kind = level <= 0 ? 0 : level === 1 ? roll(2) : level === 2 ? 1 + roll(2) : 2 + roll(3);
  if (kind === 0) {
    const a = 1 + roll(5),
      b = 1 + roll(4);
    return number(`${a}+${b}`, [`${a} + ${b} = ?`, `${a} + ${b} = ?`, `${a} + ${b} = ?`], a + b, [
      `Hold up ${a} fingers, then ${b} more.`,
      `Angkat ${a} jari, kemudian ${b} lagi.`,
      `先伸出${a}根手指，再加${b}根。`,
    ]);
  }
  if (kind === 1) {
    const a = 4 + roll(9),
      b = 1 + roll(Math.min(a, 8));
    return number(`${a}-${b}`, [`${a} − ${b} = ?`, `${a} − ${b} = ?`, `${a} − ${b} = ?`], a - b, [
      `Start at ${a} and hop back ${b} times.`,
      `Mula dari ${a} dan lompat ke belakang ${b} kali.`,
      `从${a}开始，往回跳${b}步。`,
    ]);
  }
  if (kind === 2) {
    const a = 7 + roll(18),
      b = 5 + roll(12),
      ten = 10 - (a % 10);
    return number(
      `${a}+${b}`,
      [`${a} + ${b} = ?`, `${a} + ${b} = ?`, `${a} + ${b} = ?`],
      a + b,
      ten < b && ten < 10
        ? [
            `Go to ${a + ten} first. That takes ${ten}. Then add ${b - ten}.`,
            `Pergi ke ${a + ten} dahulu. Itu ${ten}. Kemudian tambah ${b - ten}.`,
            `先凑到${a + ten}，用掉${ten}，再加${b - ten}。`,
          ]
        : ['Add the ones first, then the tens.', 'Tambah sa dahulu, kemudian puluh.', '先加个位，再加十位。'],
    );
  }
  if (kind === 3) {
    const a = 2 + roll(8),
      b = 2 + roll(8);
    return number(`${a}x${b}`, [`${a} × ${b} = ?`, `${a} × ${b} = ?`, `${a} × ${b} = ?`], a * b, [
      `Count in ${a}s, ${b} times.`,
      `Kira gandaan ${a}, ${b} kali.`,
      `${a}个${a}个地数，数${b}次。`,
    ]);
  }
  const b = 2 + roll(5),
    k = 2 + roll(6),
    x = 1 + roll(4);
  return number(
    `s${b}.${k}.${x}`,
    [
      `Pip has ${b * k} grapes and shares them with ${b} friends, the same for each. Then each friend gets ${x} more. How many does each one have?`,
      `Pip ada ${b * k} biji anggur dan berkongsi sama rata dengan ${b} kawan. Kemudian setiap kawan dapat ${x} lagi. Berapa setiap seorang?`,
      `Pip有${b * k}颗葡萄，平均分给${b}个朋友。然后每个朋友再得到${x}颗。每人有几颗？`,
    ],
    k + x,
    [
      `First share: ${b * k} ÷ ${b}. Then add ${x}.`,
      `Bahagi dahulu: ${b * k} ÷ ${b}. Kemudian tambah ${x}.`,
      `先平均分：${b * k} ÷ ${b}，再加${x}。`,
    ],
  );
}

/* ---------- playing ---------- */
export const ROUNDS = 5;
const OPEN: Record<'quiz' | 'riddle' | 'sums', Three> = {
  quiz: ['Quiz time! Five questions.', 'Masa kuiz! Lima soalan.', '问答时间！一共五题。'],
  riddle: ['Here is a riddle.', 'Ini teka-teki.', '来猜一个谜语。'],
  sums: ['Number time! Five to solve.', 'Masa nombor! Lima soalan.', '算术时间！一共五题。'],
};
function put(game: Game, l: L, before = ''): Reply {
  const a =
      game.name === 'riddle' ? riddleAsk(l, game.used) : game.name === 'sums' ? sumAsk(game.level) : quizAsk(game.level, l, game.used),
    g: Game = { ...game, used: [...game.used, a.id].slice(-40) };
  return {
    kind: 'game',
    sure: 1,
    text: (before + ' ' + a.ask[l]).trim(),
    wait: { ...a.wait, game: g } as Wait,
    choices: a.choices,
  };
}
export const start = (name: 'quiz' | 'riddle' | 'sums', l: L, level: number, used: string[] = []): Reply =>
  put({ name, round: 1, right: 0, level, row: 0, used }, l, fill(l, OPEN[name]));

/** did the child mean one of these words? */
export function same(text: string, answers: string[], choices?: Choice[]): boolean {
  const s = plain(text),
    at = /^(?:number |no |nombor |第)?([1-3])(?:个)?$/.exec(s);
  if (at && choices && !answers.some(a => /^\d+$/.test(a)))
    return answers.some(a => plain(a) === plain(choices[Number(at[1]) - 1]?.text ?? ''));
  const list = answers.map(plain);
  if (list.some(a => s === a)) return true;
  if (/\p{Script=Han}/u.test(s)) return list.some(a => /\p{Script=Han}/u.test(a) && s.includes(a));
  if (list.some(a => a.length > 1 && new RegExp(`(^| )${a.replace(/[^\p{L}\p{N} -]/gu, '')}(s|es)?( |$)`, 'u').test(s))) return true;
  return (
    s.split(' ').length <= 4 &&
    s.split(' ').some(
      w =>
        w.length > 3 &&
        !!meant(
          w,
          list.filter(a => !a.includes(' ')),
        ),
    )
  );
}

const DONE: Three[] = [
  ['You got {r} of {n}. All of them!', 'Kamu dapat {r} daripada {n}. Semuanya betul!', '答对了{r}题，一共{n}题，全对！'],
  [
    'You got {r} of {n}. That was good thinking.',
    'Kamu dapat {r} daripada {n}. Bagus cara kamu berfikir.',
    '{n}题里答对了{r}题，想得真认真。',
  ],
  [
    'You got {r} of {n}, and you kept going. We can practise the tricky ones.',
    'Kamu dapat {r} daripada {n}, dan kamu tidak berhenti. Kita boleh ulang yang susah.',
    '{n}题里答对了{r}题，你一直没有放弃。难的我们可以再练。',
  ],
];
const AGAIN: Record<Game['name'], Three> = {
  quiz: ['Another quiz', 'Kuiz lagi', '再来一轮问答'],
  riddle: ['Another riddle', 'Teka-teki lagi', '再猜一个谜语'],
  sums: ['More sums', 'Kira-kira lagi', '再算几题'],
  homework: ['Another question', 'Soalan lain', '下一题'],
};

/** is this one of the answers to choose from, or the right one? Then it belongs to the game and to nothing else */
export function fits(text: string, wait: Wait): boolean {
  if (wait.kind === 'number') return numberIn(text) !== null;
  if (wait.kind !== 'word') return false;
  const s = plain(text);
  return same(text, wait.answers, wait.choices) || !!wait.choices?.some(c => plain(c.text) === s) || /^[1-3]$/.test(s);
}
/** what the child answered in a game, or null when it was no answer at all */
export function answer(text: string, wait: Wait, l: L): Reply | null {
  if ((wait.kind !== 'number' && wait.kind !== 'word') || !wait.game) return null;
  const g = wait.game,
    show = wait.kind === 'number' ? String(wait.answer) : wait.show[l],
    idk =
      /\b(i do not know|dont know|no idea|give up|skip|next|tell me|hint|help|tak tahu|tidak tahu|saya tidak tahu|putus asa|langkau|bantu|petunjuk)\b|不知道|放弃|跳过|提示|告诉我|帮帮我/.test(
        plain(text),
      ),
    n = wait.kind === 'number' ? numberIn(text) : null;
  if (wait.kind === 'number' && n === null && !idk) return null;
  const ok = wait.kind === 'number' ? n === wait.answer : same(text, wait.answers, wait.choices),
    tries = (wait.tries ?? 0) + 1;
  if (!ok && tries < 2) {
    const help = wait.help[l],
      choices = wait.kind === 'word' ? wait.choices : undefined;
    return {
      kind: 'game',
      sure: 1,
      text: idk
        ? fill(l, ['Here is a hint. {h}', 'Ini petunjuk: {h}', '给你一个提示：{h}'], { h: help })
        : fill(l, take(SOFT), { h: help }),
      wait: { ...wait, tries },
      choices,
    };
  }
  const lead = ok ? fill(l, take(YES), { a: show.charAt(0).toUpperCase() + show.slice(1) }) : fill(l, TELL, { a: show }),
    right = g.right + (ok ? 1 : 0),
    first = ok && tries === 1,
    row = first ? Math.max(0, g.row) + 1 : ok ? 0 : Math.min(0, g.row) - 1,
    level = Math.max(0, Math.min(3, g.level + (row >= 2 ? 1 : row <= -1 ? -1 : 0))),
    next: Game = { ...g, right, row: row >= 2 ? 0 : row, level, round: g.round + 1 };
  if (g.name === 'homework') return { kind: 'game', sure: 1, right: ok, text: lead, next: [fill(l, AGAIN.homework)] };
  if (g.name === 'riddle')
    return {
      kind: 'game',
      sure: 1,
      right: ok,
      text: lead + ' ' + fill(l, ['Do you want another one?', 'Mahu satu lagi?', '还想再猜一个吗？']),
      wait: { kind: 'offer', yes: fill(l, AGAIN.riddle) },
      next: [fill(l, AGAIN.riddle)],
    };
  if (g.round >= ROUNDS)
    return {
      kind: 'game',
      sure: 1,
      right: ok,
      text: `${lead} ${fill(l, right === ROUNDS ? DONE[0]! : right >= 3 ? DONE[1]! : DONE[2]!, { r: right, n: ROUNDS })}`,
      next: [fill(l, AGAIN[g.name])],
    };
  return { ...put(next, l, lead), right: ok };
}
