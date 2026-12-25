/* Planets, countries, shapes, colours, days and the clock. */
import { type L, type Three, plain, stem } from './text';
import { type Reply, fill } from './types';

const three = (s: string): Three => s.split('/').map(x => x.trim()) as unknown as Three;
const rows = (t: string, n: number): string[][] =>
  t
    .trim()
    .split('\n')
    .map(l => {
      const c = l.split('|');
      if (c.length !== n) throw new Error(`"${l.slice(0, 40)}" has ${c.length} parts and not ${n}`);
      return c;
    });

/* ---------- space ---------- */
const PLANETS = rows(
  `
mercury|Mercury/Utarid/水星|0|It is the smallest planet and the closest to the sun. A year there is only 88 days./Ia planet paling kecil dan paling dekat dengan matahari. Setahun di sana hanya 88 hari./它是最小的行星，离太阳最近，那里的一年只有八十八天。
venus|Venus/Zuhrah/金星|0|It is the hottest planet, hot enough to melt some metals. We can see it as a bright star in the evening./Ia planet paling panas. Kita boleh nampak ia macam bintang terang waktu petang./它是最热的行星，傍晚时看起来像一颗很亮的星星。
earth|Earth/Bumi/地球|1|It is our home, and the only planet we know with trees, animals and people. Most of it is covered with water./Ia rumah kita, satu-satunya planet yang kita tahu ada pokok, haiwan dan manusia. Kebanyakannya dilitupi air./它是我们的家，是我们知道的唯一有树、动物和人的行星，大部分都是水。
mars|Mars/Marikh/火星|2|It is red because of rust in its dust. Robots called rovers drive around there and take pictures./Ia merah kerana debunya berkarat. Robot bernama rover bergerak di sana dan mengambil gambar./它是红色的，因为尘土里有铁锈。有一些叫探测车的机器人在那里拍照。
jupiter|Jupiter/Musytari/木星|0|It is the biggest planet. More than a thousand Earths could fit inside. Its Great Red Spot is a giant storm./Ia planet paling besar. Lebih seribu Bumi boleh muat di dalamnya. Tompok Merahnya ialah ribut gergasi./它是最大的行星，里面能装下一千多个地球，那个大红斑是一场巨大的风暴。
saturn|Saturn/Zuhal/土星|0|It has beautiful rings made of ice and rock./Ia ada cincin cantik daripada ais dan batu./它有漂亮的光环，是冰和石头组成的。
uranus|Uranus/Uranus/天王星|0|It is very cold and it spins lying on its side, like a rolling ball./Ia sangat sejuk dan berputar secara mengiring, macam bola bergolek./它非常冷，而且是躺着转的，像滚动的球。
neptune|Neptune/Neptun/海王星|0|It is the farthest planet from the sun. It is blue, and its winds are the fastest of all./Ia planet paling jauh dari matahari. Warnanya biru dan anginnya paling laju./它离太阳最远，是蓝色的，那里的风最快。
`,
  4,
).map(c => ({ id: c[0]!, name: three(c[1]!), moons: +c[2]!, fact: three(c[3]!) }));

function space(s: string, l: L): Reply | null {
  const p = PLANETS.find(
    x =>
      x.name.some((n, i) => (i === 2 ? s.includes(n) : new RegExp(`\\b${n.toLowerCase()}\\b`).test(s))) ||
      (x.id === 'earth' && /\bearth\b/.test(s)),
  );
  const r = (t: Three, v = {}, about = p && 'space.' + p.id): Reply => ({
    kind: 'space',
    sure: 1,
    about: about || 'space',
    text: fill(l, t, v),
  });
  const many = PLANETS.map(x => x.name[l]).join(l === 2 ? '、' : ', ');
  if (/\b(planets?|planet-planet)\b|行星/.test(s)) {
    if (/\b(how many|all|name|names|list|order|berapa|senarai|nama|semua|susunan)\b|几|多少|哪些|所有|顺序/.test(s))
      return r(
        [
          'There are 8 planets. From the sun outwards: {x}.',
          'Ada 8 planet. Dari matahari ke luar: {x}.',
          '一共有八颗行星，从太阳往外数：{x}。',
        ],
        { x: many },
      );
    const ask: [RegExp, string][] = [
      [/biggest|largest|paling besar|terbesar|最大/, 'jupiter'],
      [/smallest|paling kecil|terkecil|最小/, 'mercury'],
      [/hottest|paling panas|terpanas|最热/, 'venus'],
      [/ring|cincin|光环/, 'saturn'],
      [/\bred\b|merah|红/, 'mars'],
      [/closest|nearest|paling dekat|最近/, 'mercury'],
      [/farthest|furthest|coldest|paling jauh|paling sejuk|最远|最冷/, 'neptune'],
      [/we live|our|home|rumah kita|kita tinggal|我们住|我们的家/, 'earth'],
    ];
    const m = ask.find(([re]) => re.test(s));
    if (m) {
      const x = PLANETS.find(q => q.id === m[1])!;
      return r(['It is {n}. {f}', 'Planet itu {n}. {f}', '是{n}。{f}'], { n: x.name[l], f: x.fact[l] }, 'space.' + x.id);
    }
  }
  if (!p) return null;
  if (/\bmoons?\b|\bbulan\b|卫星|月亮/.test(s) && /\b(how many|does|have|has|berapa|ada)\b|几|多少|有/.test(s) && p.moons)
    return r(['{n} has {k}.', '{n} ada {k}.', '{n}有{k}。'], {
      n: p.name[l],
      k: fill(
        l,
        p.moons === 1
          ? ['one moon, our own', 'satu bulan, bulan kita', '一颗卫星，就是月亮']
          : ['two small moons', 'dua bulan kecil', '两颗小卫星'],
      ),
    });
  if (/\bwhy|\bhow\b|kenapa|bagaimana|为什么|怎么|spin|round|day|earthquake|gempa|地震/.test(s)) return null;
  if (p.id === 'earth' && s.split(' ').length > 4) return null;
  const i = PLANETS.indexOf(p) + 1;
  return r(
    ['{n} is planet number {i} from the sun. {f}', '{n} ialah planet nombor {i} dari matahari. {f}', '{n}是离太阳第{i}近的行星。{f}'],
    { n: p.name[l], i, f: p.fact[l] },
  );
}

/* ---------- places ---------- */
const PLACES = rows(
  `
malaysia|Malaysia/Malaysia/马来西亚|Kuala Lumpur/Kuala Lumpur/吉隆坡|Selamat sejahtera/Selamat sejahtera/Selamat sejahtera|It has 13 states and 3 federal territories, and forests that are 130 million years old./Ada 13 negeri dan 3 wilayah persekutuan, serta hutan berusia 130 juta tahun./有十三个州和三个联邦直辖区，还有一亿三千万年的老森林。
singapore|Singapore/Singapura/新加坡|Singapore/Singapura/新加坡|Hello/Helo/你好|It is a city and a country at the same time. Its sign is the Merlion, half lion and half fish./Ia bandar dan juga negara. Lambangnya Merlion, separuh singa separuh ikan./它既是城市也是国家，标志是鱼尾狮，一半是狮子一半是鱼。
thailand|Thailand/Thailand/泰国|Bangkok/Bangkok/曼谷|Sawasdee/Sawasdee/Sawasdee（萨瓦迪）|It is famous for elephants and golden temples./Terkenal dengan gajah dan kuil emas./以大象和金色的寺庙闻名。
indonesia|Indonesia/Indonesia/印度尼西亚|Jakarta/Jakarta/雅加达|Halo/Halo/Halo|It is made of more than 17,000 islands, and Komodo dragons live there./Ada lebih 17,000 pulau, dan komodo tinggal di sana./由一万七千多个岛屿组成，那里住着科莫多巨蜥。
philippines|the Philippines/Filipina/菲律宾|Manila/Manila/马尼拉|Kumusta/Kumusta/Kumusta|It has more than 7,000 islands and a tiny animal with huge eyes, the tarsier./Ada lebih 7,000 pulau dan haiwan kecil bermata besar, tarsier./有七千多个岛，还有一种大眼睛的小动物叫眼镜猴。
vietnam|Vietnam/Vietnam/越南|Hanoi/Hanoi/河内|Xin chào/Xin chào/Xin chào|People there love noodle soup called pho./Orang di sana suka sup mi bernama pho./那里的人爱喝一种叫河粉的汤面。
myanmar|Myanmar/Myanmar/缅甸|Naypyidaw/Naypyidaw/内比都|Mingalaba/Mingalaba/Mingalaba|Bagan has more than 2,000 old temples, and people fly over them in hot-air balloons./Bagan ada lebih 2,000 kuil lama, dan orang terbang di atasnya dengan belon udara panas./蒲甘有两千多座古老的寺庙，人们会坐热气球从上面飞过。
brunei|Brunei/Brunei/文莱|Bandar Seri Begawan/Bandar Seri Begawan/斯里巴加湾市|Selamat datang/Selamat datang/Selamat datang|Many families there live in a village built on the water./Banyak keluarga di sana tinggal di kampung atas air./那里有很多家庭住在水上的村子里。
china|China/China/中国|Beijing/Beijing/北京|Nǐ hǎo/Nǐ hǎo/你好|It has the Great Wall, which is thousands of kilometres long, and giant pandas./Ada Tembok Besar yang panjangnya beribu-ribu kilometer, dan panda gergasi./有几千公里长的长城，还有大熊猫。
japan|Japan/Jepun/日本|Tokyo/Tokyo/东京|Konnichiwa/Konnichiwa/Konnichiwa（你好）|It has very fast trains and pink cherry blossoms in spring./Ada kereta api yang sangat laju dan bunga sakura merah jambu pada musim bunga./有很快的火车，春天有粉红色的樱花。
korea|South Korea/Korea Selatan/韩国|Seoul/Seoul/首尔|Annyeong/Annyeong/Annyeong（你好）|Children there wear colourful hanbok on New Year's Day./Kanak-kanak di sana memakai hanbok berwarna-warni pada Tahun Baharu./那里的小朋友过年时会穿漂亮的韩服。
india|India/India/印度|New Delhi/New Delhi/新德里|Namaste/Namaste/Namaste|It has the Taj Mahal, and tigers and peacocks live there./Ada Taj Mahal, dan harimau serta merak tinggal di sana./有泰姬陵，那里还有老虎和孔雀。
australia|Australia/Australia/澳大利亚|Canberra/Canberra/堪培拉|G'day/G'day/G'day|It is a country and a continent, the home of kangaroos and koalas./Ia negara dan juga benua, rumah kanggaru dan koala./它是国家也是大洲，是袋鼠和考拉的家。
newzealand|New Zealand/New Zealand/新西兰|Wellington/Wellington/惠灵顿|Kia ora/Kia ora/Kia ora|There are more sheep than people, and a bird called kiwi that cannot fly./Ada lebih banyak biri-biri daripada orang, dan burung kiwi yang tidak boleh terbang./那里的羊比人还多，还有不会飞的奇异鸟。
uk|the United Kingdom/United Kingdom/英国|London/London/伦敦|Hello/Helo/Hello|It has red double-decker buses and a big clock tower called Big Ben./Ada bas dua tingkat merah dan menara jam bernama Big Ben./有红色的双层巴士，还有一座叫大本钟的钟楼。
france|France/Perancis/法国|Paris/Paris/巴黎|Bonjour/Bonjour/Bonjour|The Eiffel Tower is there. It is 330 metres tall./Menara Eiffel ada di sana. Tingginya 330 meter./埃菲尔铁塔就在那里，有三百三十米高。
egypt|Egypt/Mesir/埃及|Cairo/Kaherah/开罗|Marhaba/Marhaba/Marhaba|It has pyramids that are more than 4,500 years old, and the long river Nile./Ada piramid berusia lebih 4,500 tahun dan Sungai Nil yang panjang./有四千五百多年的金字塔，还有很长的尼罗河。
kenya|Kenya/Kenya/肯尼亚|Nairobi/Nairobi/内罗毕|Jambo/Jambo/Jambo|Lions, elephants and giraffes walk around in its big parks./Singa, gajah dan zirafah berjalan-jalan di taman besarnya./狮子、大象和长颈鹿在大公园里走来走去。
usa|the United States/Amerika Syarikat/美国|Washington, D.C./Washington, D.C./华盛顿|Hi/Hi/Hi|It has the Grand Canyon, and people there sent the first astronauts to the moon./Ada Grand Canyon, dan orang di sana menghantar angkasawan pertama ke bulan./有大峡谷，那里的人把第一批宇航员送上了月球。
brazil|Brazil/Brazil/巴西|Brasília/Brasília/巴西利亚|Olá/Olá/Olá|It has the Amazon, the biggest rainforest in the world./Ada Amazon, hutan hujan terbesar di dunia./有亚马孙，世界上最大的雨林。
kl|Kuala Lumpur/Kuala Lumpur/吉隆坡|-/-/-|-/-/-|It is the capital of Malaysia. The Petronas Twin Towers there are 452 metres tall, with a bridge between them./Ia ibu negara Malaysia. Menara Berkembar Petronas setinggi 452 meter, dengan jambatan di antaranya./它是马来西亚的首都。那里的国油双峰塔高四百五十二米，中间还有一座桥。
penang|Penang/Pulau Pinang/槟城|-/-/-|-/-/-|It is an island with wall paintings, a hill train and very tasty food./Ia sebuah pulau dengan lukisan dinding, kereta api bukit dan makanan yang sedap./它是一个岛，有壁画、上山的小火车，还有很好吃的东西。
sabah|Sabah/Sabah/沙巴|Kota Kinabalu/Kota Kinabalu/亚庇|-/-/-|It has Mount Kinabalu, the highest mountain in Malaysia, 4,095 metres tall./Ada Gunung Kinabalu, gunung tertinggi di Malaysia, 4,095 meter./有京那巴鲁山，是马来西亚最高的山，四千零九十五米。
sarawak|Sarawak/Sarawak/砂拉越|Kuching/Kuching/古晋|-/-/-|It is the biggest state in Malaysia, with huge caves and hornbills. Kuching is called the city of cats./Ia negeri terbesar di Malaysia, dengan gua besar dan burung enggang. Kuching dipanggil bandar kucing./它是马来西亚最大的州，有巨大的山洞和犀鸟。古晋被叫做猫城。
langkawi|Langkawi/Langkawi/浮罗交怡|-/-/-|-/-/-|It is a group of 99 islands with eagles, beaches and a bridge high in the sky./Ia kumpulan 99 pulau dengan helang, pantai dan jambatan di atas langit./它由九十九个岛组成，有老鹰、沙滩和一座天空之桥。
melaka|Melaka/Melaka/马六甲|-/-/-|-/-/-|It is a very old port town with red buildings and river boats./Ia bandar pelabuhan lama dengan bangunan merah dan bot sungai./它是一座很老的港口城市，有红色的房子和河上的小船。
`,
  5,
).map(c => ({ id: c[0]!, name: three(c[1]!), capital: three(c[2]!), hello: three(c[3]!), fact: three(c[4]!) }));
const NICK: Record<string, string> = {
  england: 'uk',
  britain: 'uk',
  america: 'usa',
  'amerika syarikat': 'usa',
  usa: 'usa',
  korea: 'korea',
  filipina: 'philippines',
  kuala: 'kl',
  'pulau pinang': 'penang',
  台湾: '',
};

function places(s: string, l: L): Reply | null {
  const at = (x: (typeof PLACES)[number]): number =>
    Math.min(
      ...x.name.map((n, i) =>
        i === 2 ? s.indexOf(n) + 1 || 999 : (new RegExp(`\\b${n.toLowerCase().replace(/^the /, '')}\\b`).exec(s)?.index ?? 999),
      ),
    );
  let p = PLACES.map(x => ({ x, i: at(x) }))
    .filter(q => q.i < 999)
    .sort((a, b) => a.i - b.i)[0]?.x;
  if (!p) {
    const k = Object.keys(NICK).find(n => NICK[n] && new RegExp(`\\b${n}\\b`).test(s));
    p = PLACES.find(x => k && x.id === NICK[k]);
  }
  if (!p || (s.split(' ').length > 9 && l !== 2)) return null;
  const r = (t: Three, v = {}): Reply => ({
    kind: 'place',
    sure: 1,
    about: 'place.' + p!.id,
    text: fill(l, t, { n: p!.name[l], N: p!.name[l].charAt(0).toUpperCase() + p!.name[l].slice(1), ...v }),
  });
  if (/\bcapital\b|\bibu negara\b|\bibu negeri\b|首都|首府/.test(s) && p.capital[0] !== '-')
    return r(['The capital of {n} is {c}.', 'Ibu {k} {n} ialah {c}.', '{n}的{k}是{c}。'], {
      c: p.capital[l],
      k: ['sabah', 'sarawak'].includes(p.id) ? ['', 'negeri', '首府'][l]! : ['', 'negara', '首都'][l]!,
    });
  if (/\b(hello|hi|say|helo|sebut)\b|你好|打招呼/.test(s) && p.hello[0] !== '-')
    return r(['In {n} people say “{h}”.', 'Di {n}, orang kata “{h}”.', '在{n}，人们说“{h}”。'], { h: p.hello[l] });
  if (
    /\b(why|when|how|flag|kenapa|bila|bendera|merdeka|day|hari|food|makanan|animal|haiwan|king|raja)\b|国旗|为什么|国庆|食物|动物/.test(s)
  )
    return null;
  return r(['{N}: {f} Would you like to go there?', '{N}: {f} Kamu nak pergi ke sana?', '{n}：{f}你想去那里吗？'], { f: p.fact[l] });
}

/* ---------- shapes ---------- */
const SHAPES = rows(
  `
circle/bulatan/圆形|0|0|a coin or a plate/syiling atau pinggan/硬币或盘子
oval/bujur/椭圆形|0|0|an egg/telur/鸡蛋
triangle/segi tiga/三角形|3|3|a slice of pizza/sepotong piza/一片比萨
square/segi empat sama/正方形|4|4|a chessboard/papan catur/棋盘
rectangle/segi empat tepat/长方形|4|4|a door or a book/pintu atau buku/门或书
diamond/berlian/菱形|4|4|a kite/layang-layang/风筝
pentagon/pentagon/五边形|5|5|a little drawn house/rumah kecil yang dilukis/画出来的小房子
hexagon/heksagon/六边形|6|6|a cell in a honeycomb/sel sarang lebah/蜂巢的小格子
octagon/oktagon/八边形|8|8|a red stop sign/papan tanda berhenti/红色的停车标志
star/bintang/星形|10|10|a starfish/tapak sulaiman/海星
cube/kubus/正方体|6|8|a dice or an ice cube/dadu atau kiub ais/骰子或冰块
sphere/sfera/球体|0|0|a ball/bola/球
cone/kon/圆锥体|0|1|an ice cream cone/kon ais krim/冰淇淋甜筒
cylinder/silinder/圆柱体|0|0|a tin of milk/tin susu/牛奶罐
`,
  4,
).map(c => ({ name: three(c[0]!), sides: +c[1]!, corners: +c[2]!, like: three(c[3]!) }));
function shapes(s: string, l: L): Reply | null {
  const about = (t: Three, v = {}): Reply => ({ kind: 'shape', sure: 1, about: 'shape', text: fill(l, t, v) });
  const n = /\b(\d+|three|four|five|six|eight|tiga|empat|lima|enam|lapan)\b (sides|corners|sisi|bucu)|([三四五六八\d]+)(条边|个角)/.exec(s);
  const p = SHAPES.find(x =>
    l === 2
      ? s.includes(x.name[2]) || s.includes(x.name[2].slice(0, -1))
      : new RegExp(`\\b${x.name[l].toLowerCase()}s?\\b`).test(s) || new RegExp(`\\b${x.name[0]}s?\\b`).test(s),
  );
  if (n && /\b(shape|which|what|bentuk|apa)\b|什么|形/.test(s) && !p) {
    const k =
      (
        {
          three: 3,
          four: 4,
          five: 5,
          six: 6,
          eight: 8,
          tiga: 3,
          empat: 4,
          lima: 5,
          enam: 6,
          lapan: 8,
          三: 3,
          四: 4,
          五: 5,
          六: 6,
          八: 8,
        } as Record<string, number>
      )[n[1] ?? n[3]!] ?? Number(n[1] ?? n[3]);
    const f = SHAPES.filter(x => x.sides === k && !/cube/.test(x.name[0]));
    if (f.length)
      return about(['A shape with {k} sides is a {x}.', 'Bentuk dengan {k} sisi ialah {x}.', '有{k}条边的是{x}。'], {
        k,
        x: f.map(q => q.name[l]).join(l === 2 ? '或' : l ? ' atau ' : ' or a '),
      });
  }
  if (
    !p ||
    (p.name[0] === 'star' && !/\b(shape|sides|corners|points|bentuk|bucu)\b|形|角/.test(s)) ||
    (p.name[0] === 'diamond' && /ring|gem|stone/.test(s))
  )
    return null;
  if (/cube|kubus|正方体/.test(p.name[l]))
    return about(
      [
        'A cube has 6 faces, 8 corners and 12 edges. {x} is like that.',
        'Kubus ada 6 permukaan, 8 bucu dan 12 tepi. Contohnya {x}.',
        '正方体有六个面、八个角和十二条边，比如{x}。',
      ],
      { x: l ? p.like[l] : p.like[0].charAt(0).toUpperCase() + p.like[0].slice(1) },
    );
  const same =
    p.name[0] === 'square'
      ? fill(l, [' All four sides are the same length.', ' Keempat-empat sisinya sama panjang.', '四条边都一样长。'])
      : p.name[0] === 'rectangle'
        ? fill(l, [' Two sides are long and two are short.', ' Dua sisi panjang dan dua sisi pendek.', '两条边长，两条边短。'])
        : '';
  return about(p.sides ? ['A {n} has {k} sides and {c} corners.{s} Look at {x}!', '{N} ada {k} sisi dan {c} bucu.{s} Lihat {x}!', '{n}有{k}条边和{c}个角。{s}看看{x}！'] : ['A {n} is round, with no straight sides. Look at {x}!', '{N} melengkung, tanpa sisi lurus. Lihat {x}!', '{n}是圆圆的，没有直直的边。看看{x}！'], { n: p.name[l], N: p.name[l].charAt(0).toUpperCase() + p.name[l].slice(1), k: p.sides, c: p.corners, s: same, x: p.like[l] }); // prettier-ignore
}

/* ---------- colours ---------- */
const COLOUR: Record<string, Three> = {
  red: ['red', 'merah', '红色'],
  blue: ['blue', 'biru', '蓝色'],
  yellow: ['yellow', 'kuning', '黄色'],
  white: ['white', 'putih', '白色'],
  black: ['black', 'hitam', '黑色'],
  green: ['green', 'hijau', '绿色'],
  orange: ['orange', 'oren', '橙色'],
  purple: ['purple', 'ungu', '紫色'],
  pink: ['pink', 'merah jambu', '粉红色'],
  grey: ['grey', 'kelabu', '灰色'],
  brown: ['brown', 'coklat', '棕色'],
};
const MIX: [string, string, string][] = [
  ['red', 'yellow', 'orange'],
  ['red', 'blue', 'purple'],
  ['blue', 'yellow', 'green'],
  ['red', 'white', 'pink'],
  ['black', 'white', 'grey'],
  ['red', 'green', 'brown'],
  ['blue', 'orange', 'brown'],
  ['yellow', 'purple', 'brown'],
];
const THINGS: Record<string, Three> = {
  red: ['strawberries and hibiscus flowers', 'strawberi dan bunga raya', '草莓和大红花'],
  blue: ['the sea and the sky', 'laut dan langit', '大海和天空'],
  yellow: ['bananas and the sun', 'pisang dan matahari', '香蕉和太阳'],
  white: ['clouds and milk', 'awan dan susu', '白云和牛奶'],
  black: ['the night sky and ants', 'langit malam dan semut', '夜空和蚂蚁'],
  green: ['grass and frogs', 'rumput dan katak', '草和青蛙'],
  orange: ['oranges and papaya', 'oren dan betik', '橙子和木瓜'],
  purple: ['grapes and mangosteens', 'anggur dan manggis', '葡萄和山竹'],
  pink: ['flamingos and dragon fruit skin', 'flamingo dan kulit buah naga', '火烈鸟和火龙果皮'],
  grey: ['elephants and rain clouds', 'gajah dan awan hujan', '大象和雨云'],
  brown: ['chocolate and soil', 'coklat dan tanah', '巧克力和泥土'],
};
function colours(s: string, l: L): Reply | null {
  const has = Object.keys(COLOUR)
    .map(k => ({
      k,
      at: Math.min(
        ...COLOUR[k]!.map((n, i) => (i === 2 ? s.indexOf(n.slice(0, -1)) + 1 || 999 : (new RegExp(`\\b${n}\\b`).exec(s)?.index ?? 999))),
      ),
    }))
    .filter(x => x.at < 999)
    .sort((a, b) => a.at - b.at)
    .map(x => x.k)
    .filter(k => !(k === 'red' && /merah jambu|粉红/.test(s) && !/\bred\b/.test(s)));
  const r = (t: Three, v = {}): Reply => ({ kind: 'shape', sure: 1, about: 'colour', text: fill(l, t, v) });
  if (/\b(mix|mixed|mixing|make|makes|combine|campur|campuran|hasil|and|dan|plus)\b|混|加|调/.test(s)) {
    if (has.length >= 2) {
      const m = MIX.find(x => (x[0] === has[0] && x[1] === has[1]) || (x[1] === has[0] && x[0] === has[1]));
      if (m && !/\b(like|love|suka)\b|喜欢/.test(s))
        return r(
          [
            '{a} and {b} paint make {c}. Do you want to try it with real paint?',
            'Cat {a} dan {b} jadi {c}. Nak cuba dengan cat betul?',
            '{a}和{b}颜料混在一起变成{c}。想用真的颜料试试吗？',
          ],
          { a: l ? COLOUR[m[0]]![l] : m[0].charAt(0).toUpperCase() + m[0].slice(1), b: COLOUR[m[1]]![l], c: COLOUR[m[2]]![l] },
        );
    } else if (has.length === 1 && /\b(how|make|get|buat|dapat|bagaimana)\b|怎么|调出/.test(s)) {
      const m = MIX.find(x => x[2] === has[0]);
      if (m)
        return r(['Mix {a} and {b} to make {c}.', 'Campurkan {a} dan {b} untuk dapat {c}.', '把{a}和{b}混在一起就是{c}。'], {
          a: COLOUR[m[0]]![l],
          b: COLOUR[m[1]]![l],
          c: COLOUR[m[2]]![l],
        });
      if (['red', 'blue', 'yellow'].includes(has[0]!))
        return r(
          [
            '{c} is a primary colour. You cannot mix it from other paints.',
            '{c} ialah warna asas. Kita tidak boleh dapatkannya dengan mencampur cat lain.',
            '{c}是原色，不能用别的颜料调出来。',
          ],
          { c: l ? COLOUR[has[0]!]![l] : has[0]!.charAt(0).toUpperCase() + has[0]!.slice(1) },
        );
    }
  }
  if (/\bprimary\b|\bwarna asas\b|原色/.test(s))
    return r([
      'Red, blue and yellow are the primary colours. You can mix lots of other colours from them.',
      'Merah, biru dan kuning ialah warna asas. Banyak warna lain boleh dicampur daripadanya.',
      '红、蓝、黄是三原色，可以调出很多别的颜色。',
    ]);
  if (
    has.length === 1 &&
    /\b(what is|what|things?|something|which|apa|benda|yang)\b|什么/.test(s) &&
    /\b(things?|something|benda|are|is|berwarna)\b|东西/.test(s) &&
    s.split(' ').length <= 6 &&
    !/\bcolou?r (is|are)\b/.test(s)
  )
    return r(['{x} are {c}. What else can you find?', '{x} berwarna {c}. Apa lagi yang kamu jumpa?', '{x}都是{c}的。你还能找到什么？'], {
      x: l ? THINGS[has[0]!]![l] : THINGS[has[0]!]![0].charAt(0).toUpperCase() + THINGS[has[0]!]![0].slice(1),
      c: COLOUR[has[0]!]![l].replace(/色$/, ''),
    });
  return null;
}

/* ---------- days and the clock ---------- */
const DAYS: [string[], string[], string[]] = [
  ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu'],
  ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'],
];
const MONTHS: [string[], string[], string[]] = [
  ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
  ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember'],
  ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月'],
];
function time(s: string, l: L, now: Date): Reply | null {
  const r = (t: Three, v = {}): Reply => ({ kind: 'time', sure: 1, about: 'time', text: fill(l, t, v) });
  const which = (list: [string[], string[], string[]]): number => {
    for (const k of [l, 0, 1, 2] as L[]) {
      const at = list[k]
        .map((n, i) => ({ i, at: k === 2 ? s.indexOf(n) : (new RegExp(`\\b${n.toLowerCase()}\\b`).exec(s)?.index ?? -1) }))
        .filter(x => x.at >= 0);
      if (at.length) return at.sort((a, b) => b.at - a.at)[0]!.i;
    }
    return -1;
  };
  const day = (n: number): string => DAYS[l][(now.getDay() + n + 70) % 7]!,
    d = which(DAYS),
    m = /\bmay\b/.test(s) && !/month|before|after|birthday/.test(s) ? -1 : which(MONTHS),
    after = /\b(after|next|selepas)\b|后面|之后|下一/.test(s),
    before = /\b(before|sebelum)\b|前面|之前|上一/.test(s);
  if (d >= 0 && (after || before))
    return r(
      after
        ? ['After {a} comes {b}.', 'Selepas {a} ialah {b}.', '{a}后面是{b}。']
        : ['Before {a} comes {b}.', 'Sebelum {a} ialah {b}.', '{a}前面是{b}。'],
      { a: DAYS[l][d]!, b: DAYS[l][(d + (after ? 1 : 6)) % 7]! },
    );
  if (m >= 0 && (after || before))
    return r(
      after
        ? ['After {a} comes {b}.', 'Selepas {a} ialah {b}.', '{a}后面是{b}。']
        : ['Before {a} comes {b}.', 'Sebelum {a} ialah {b}.', '{a}前面是{b}。'],
      { a: MONTHS[l][m]!, b: MONTHS[l][(m + (after ? 1 : 11)) % 12]! },
    );
  if (/\bdays?\b.*\bweek\b|\bseminggu\b.*\bhari\b|\bhari\b.*\bseminggu\b|\bhari dalam minggu\b|一个?星期.*天|星期有几天/.test(s))
    return r(['A week has 7 days: {x}.', 'Seminggu ada 7 hari: {x}.', '一个星期有七天：{x}。'], {
      x: [1, 2, 3, 4, 5, 6, 0].map(i => DAYS[l][i]).join(l === 2 ? '、' : ', '),
    });
  if (/\bmonths?\b.*\byear\b|\bsetahun\b.*\bbulan\b|\bbulan\b.*\bsetahun\b|一年.*月/.test(s))
    return r(['A year has 12 months: {x}.', 'Setahun ada 12 bulan: {x}.', '一年有十二个月：{x}。'], {
      x: MONTHS[l].join(l === 2 ? '、' : ', '),
    });
  if (/\bdays?\b.*\byear\b|\bhari\b.*\bsetahun\b|\bsetahun\b.*\bhari\b|一年.*天/.test(s))
    return r([
      'A year has 365 days. Every four years there is one day more, in February. That is a leap year.',
      'Setahun ada 365 hari. Setiap empat tahun ada satu hari lebih, pada bulan Februari. Itu tahun lompat.',
      '一年有三百六十五天，每四年会在二月多一天，叫闰年。',
    ]);
  if (/\bhours?\b.*\bday\b|\bsehari\b.*\bjam\b|一天.*小时/.test(s))
    return r(['A day has 24 hours.', 'Sehari ada 24 jam.', '一天有二十四个小时。']);
  if (/\bminutes?\b.*\bhour\b|\bsejam\b.*\bminit\b|一个?小时.*分钟/.test(s))
    return r([
      'An hour has 60 minutes, and a minute has 60 seconds.',
      'Sejam ada 60 minit, dan seminit ada 60 saat.',
      '一小时有六十分钟，一分钟有六十秒。',
    ]);
  const what = /\b(what|which|today|tomorrow|yesterday|apa|hari ini|esok|semalam|is it|it is)\b|今天|明天|昨天|几号|几月|星期几|几点/.test(
    s,
  );
  if (what && /\btomorrow\b|\besok\b|明天/.test(s) && s.split(' ').length <= 6)
    return r(['Tomorrow is {d}.', 'Esok hari {d}.', '明天是{d}。'], { d: day(1) });
  if (what && /\byesterday\b|\bsemalam\b|昨天/.test(s) && s.split(' ').length <= 6)
    return r(['Yesterday was {d}.', 'Semalam hari {d}.', '昨天是{d}。'], { d: day(-1) });
  if (/\bwhat(?: is the)? time\b|\bpukul berapa\b|几点/.test(s)) {
    const h = now.getHours(),
      part = fill(
        l,
        h < 5
          ? ['in the night', 'malam', '夜里']
          : h < 12
            ? ['in the morning', 'pagi', '早上']
            : h < 14
              ? ['at noon time', 'tengah hari', '中午']
              : h < 19
                ? ['in the afternoon', 'petang', '下午']
                : ['in the evening', 'malam', '晚上'],
      );
    return r(['It is {h}:{m} {p}.', 'Sekarang pukul {h}:{m} {p}.', '现在是{p}{h}点{m}分。'], {
      h: h % 12 || 12,
      m: l === 2 ? now.getMinutes() : String(now.getMinutes()).padStart(2, '0'),
      p: part,
    });
  }
  if (
    /\bwhat(?: is the)? (day|date)\b|\bwhat.*\b(day|date)\b.*\b(today|it)\b|\bhari ini hari apa\b|\bhari apa\b|\btarikh\b|今天.*(星期|几号|日期)|星期几/.test(
      s,
    )
  )
    return r(['Today is {d}, {n} {m} {y}.', 'Hari ini {d}, {n} {m} {y}.', '今天是{y}年{m}{n}日，{d}。'], {
      d: day(0),
      n: now.getDate(),
      m: MONTHS[l][now.getMonth()]!,
      y: now.getFullYear(),
    });
  return null;
}

export function world(text: string, l: L, now: Date): Reply | null {
  const s = plain(text);
  return time(s, l, now) ?? space(s, l) ?? shapes(s, l) ?? colours(s, l) ?? places(s, l);
}
export const planets = PLANETS;
export const countries = PLACES;
export const shapeList = SHAPES;
export const colourMix = MIX;
export const colourName = COLOUR;
export { stem };
