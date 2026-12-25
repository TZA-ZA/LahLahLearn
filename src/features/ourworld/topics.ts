/* "Our world": 24 topics with a few cards to look at and three questions each.
   Every text is [English, Bahasa Melayu, Chinese]. A picture is a place with things in it:
   "🌍 50 50 56 float" is the thing, the middle of it (across, down), its width in % of the picture, and how it moves. */
import type { T3 } from '../lesson/types';
import { NAMES } from './names';

export type Place =
  | 'meadow'
  | 'sky'
  | 'sea'
  | 'beach'
  | 'night'
  | 'space'
  | 'room'
  | 'street'
  | 'forest'
  | 'field'
  | 'lemon'
  | 'mint'
  | 'blue'
  | 'rose'
  | 'lilac'
  | 'peach';
/** things in a place, a picture from assets/scenes ("s:brush") or a film from films/books ("f:rain-1") */
export type Art = readonly [Place, ...string[]] | `s:${string}` | `f:${string}`;
export interface Card {
  art: Art;
  text: T3;
}
/** an answer: its picture ("" for words alone) and its name */
export type Answer = readonly [pic: string, name: T3];
export interface Ask {
  /** what helps after a wrong answer: a sentence, or the card that says it */
  h: number | T3;
  q: T3;
  /** the first one is right */
  a: Answer[];
}
export type Group = 'planet' | 'people' | 'me' | 'things';
export interface Topic {
  id: string;
  g: Group;
  name: T3;
  /** which card is on the tile */
  cover?: number;
  cards: Card[];
  ask: Ask[];
}

/* answers that come up again and again */
const A = {
  sun: ['sun', ['the Sun', 'Matahari', '太阳']],
  moon: ['moon', ['the Moon', 'Bulan', '月亮']],
  cloud: ['cloud', ['a cloud', 'awan', '云']],
  tree: ['tree', ['a tree', 'pokok', '树']],
  car: ['car', ['a car', 'kereta', '汽车']],
  bus: ['bus', ['a bus', 'bas', '巴士']],
  bike: ['🚲', ['a bike', 'basikal', '自行车']],
  rock: ['🪨', ['a rock', 'batu', '石头']],
  ice: ['🧊', ['ice', 'ais', '冰']],
  key: ['key', ['a key', 'kunci', '钥匙']],
  factory: ['🏭', ['a factory', 'kilang', '工厂']],
  water: ['water', ['water', 'air kosong', '水']],
  fizzy: ['🥤', ['a fizzy drink', 'minuman bergas', '汽水']],
  lolly: ['lolly', ['a lolly', 'lolipop', '棒棒糖']],
  apple: ['apple', ['an apple', 'epal', '苹果']],
  book: ['book', ['a book', 'buku', '书']],
  bed: ['bed', ['a bed', 'katil', '床']],
  house: ['house', ['a house', 'rumah', '房子']],
  lamp: ['lamp', ['a lamp', 'lampu', '灯']],
  clock: ['clock', ['a clock', 'jam', '时钟']],
  robot: ['robot', ['a robot', 'robot', '机器人']],
  hat: ['hat', ['a hat', 'topi', '帽子']],
  bee: ['bee', ['a bee', 'lebah', '蜜蜂']],
  cow: ['cow', ['a cow', 'lembu', '牛']],
  lion: ['lion', ['a lion', 'singa', '狮子']],
  hen: ['hen', ['a hen', 'ayam', '母鸡']],
  fish: ['fish', ['a fish', 'ikan', '鱼']],
  whale: ['whale', ['a whale', 'paus', '鲸鱼']],
  cook: ['🧑‍🍳', ['a cook', 'tukang masak', '厨师']],
  farmer: ['👨‍🌾', ['a farmer', 'petani', '农夫']],
  doctor: ['🧑‍⚕️', ['a doctor', 'doktor', '医生']],
  tellGrown: ['s:tellhelp', ['Tell a grown-up.', 'Beritahu orang dewasa.', '告诉大人。']],
  secret: ['🤫', ['Keep it secret.', 'Rahsiakan.', '不告诉别人。']],
} satisfies Record<string, Answer>;
const ask = (h: number | T3, q: T3, ...a: Answer[]): Ask => ({ h, q, a });
const c = (art: Art, ...text: [string, string, string]): Card => ({ art, text });

export const GROUPS: { id: Group; icon: string; name: T3 }[] = [
  { id: 'planet', icon: 'planet', name: ['Our planet', 'Planet kita', '我们的地球'] },
  { id: 'people', icon: 'users', name: ['People', 'Manusia', '人们'] },
  { id: 'me', icon: 'heart', name: ['Me', 'Saya', '我'] },
  { id: 'things', icon: 'gear', name: ['How things work', 'Cara ia berfungsi', '事物的道理'] },
];

export const TOPICS: Topic[] = [
  {
    id: 'animals',
    g: 'planet',
    name: NAMES.animals,
    cards: [
      c(
        ['meadow', 'cat 20 66 26', 'dog 50 60 34 sway', '🐮 80 66 26'],
        'Animals have babies too: kittens, puppies and calves.',
        'Haiwan juga ada anak: anak kucing, anak anjing dan anak lembu.',
        '动物也有宝宝：小猫、小狗和小牛。',
      ),
      c(
        ['forest', '🪺 50 70 42', 'bird 70 36 26 float'],
        'A bird builds a nest. It keeps the eggs warm.',
        'Burung membina sarang. Ia memanaskan telurnya.',
        '鸟会做窝，还会让蛋暖暖的。',
      ),
      c(
        ['meadow', 'rabbit 24 56 28', 'carrot 34 80 16', 'lion 72 56 32', '🥩 60 82 17'],
        'Some animals eat plants. Some eat meat. Some eat both.',
        'Ada haiwan yang makan tumbuhan. Ada yang makan daging. Ada yang makan kedua-duanya.',
        '有的动物吃植物，有的吃肉，有的两样都吃。',
      ),
      c(
        'f:puppy-3',
        'Animals can be afraid, just like you. Be gentle.',
        'Haiwan pun boleh berasa takut, sama seperti kamu. Berlembutlah.',
        '动物也会害怕，和你一样。对它们要温柔。',
      ),
    ],
    ask: [
      ask(
        1,
        ['Where does a bird lay its eggs?', 'Di manakah burung bertelur?', '鸟在哪里下蛋？'],
        ['🪺', ['in a nest', 'di dalam sarang', '在鸟窝里']],
        ['shoe', ['in a shoe', 'di dalam kasut', '在鞋子里']],
        ['car', ['in a car', 'di dalam kereta', '在车子里']],
      ),
      ask(2, ['Which animal eats grass?', 'Haiwan manakah makan rumput?', '哪种动物吃草？'], A.cow, A.lion, [
        '🐊',
        ['a crocodile', 'buaya', '鳄鱼'],
      ]),
      ask(
        1,
        ['What comes out of an egg?', 'Apakah yang keluar dari telur?', '蛋里会出来什么？'],
        ['🐥', ['a chick', 'anak ayam', '小鸡']],
        ['dog', ['a puppy', 'anak anjing', '小狗']],
        ['cat', ['a kitten', 'anak kucing', '小猫']],
      ),
    ],
  },
  {
    id: 'nature',
    g: 'planet',
    name: NAMES.nature,
    cards: [
      c(
        ['forest', '🐿️ 34 70 30', '🦉 70 40 24 sway'],
        'Every animal needs a home. A squirrel lives in a tree.',
        'Setiap haiwan perlukan rumah. Tupai tinggal di atas pokok.',
        '每只动物都需要家。松鼠住在树上。',
      ),
      c(
        ['meadow', 'flower 32 66 36', 'bee 64 40 28 float', '🌸 84 74 20'],
        'Bees fly from flower to flower. That helps fruit to grow.',
        'Lebah terbang dari bunga ke bunga. Ini membantu buah tumbuh.',
        '蜜蜂在花丛里飞来飞去，这样才会结果子。',
      ),
      c(
        ['meadow', 'tree 50 48 60 sway', 'bird 78 32 18 float'],
        'Trees clean the air. They give us shade.',
        'Pokok membersihkan udara. Pokok memberi kita tempat teduh.',
        '树让空气变干净，还给我们树荫。',
      ),
      c(
        's:plant',
        'You can help. Plant something and give it water.',
        'Kamu boleh bantu. Tanam sesuatu dan siram dengan air.',
        '你可以帮忙：种一棵植物，给它浇水。',
      ),
    ],
    ask: [
      ask(
        0,
        ['Where does a squirrel live?', 'Di manakah tupai tinggal?', '松鼠住在哪里？'],
        ['tree', ['in a tree', 'di atas pokok', '在树上']],
        ['🌊', ['in the sea', 'di dalam laut', '在海里']],
        ['bed', ['in a bed', 'di atas katil', '在床上']],
      ),
      ask(1, ['Who helps fruit to grow?', 'Siapakah yang membantu buah tumbuh?', '谁帮忙结果子？'], A.bee, A.robot, A.fish),
      ask(2, ['What cleans the air?', 'Apakah yang membersihkan udara?', '什么让空气变干净？'], A.tree, A.factory, A.car),
    ],
  },
  {
    id: 'water',
    g: 'planet',
    name: NAMES.water,
    cards: [
      c(
        ['meadow', '🌻 22 62 30 sway', 'drop 50 44 28 float', 'cow 78 64 32'],
        'Plants, animals and people all need water.',
        'Tumbuhan, haiwan dan manusia semuanya memerlukan air.',
        '植物、动物和人都需要水。',
      ),
      c(
        'f:drop-2',
        'The sun warms the water. Tiny drops go up into the sky.',
        'Matahari memanaskan air. Titisan yang sangat kecil naik ke langit.',
        '太阳把水晒暖，很小很小的水珠升到天上。',
      ),
      c(
        'f:drop-3',
        'Up there they make a cloud. Then rain falls down.',
        'Di atas sana, titisan itu menjadi awan. Kemudian hujan turun.',
        '它们在天上变成云，然后下雨了。',
      ),
      c(
        's:tapoff',
        'Clean water is precious. Turn off the tap while you brush your teeth.',
        'Air bersih sangat berharga. Tutup paip semasa menggosok gigi.',
        '干净的水很宝贵。刷牙的时候要关水龙头。',
      ),
    ],
    ask: [
      ask(1, ['What warms the water?', 'Apakah yang memanaskan air?', '什么把水晒暖？'], A.sun, A.moon, A.tree),
      ask(
        2,
        ['What falls from a cloud?', 'Apakah yang turun dari awan?', '云里会落下什么？'],
        ['🌧️', ['rain', 'hujan', '雨']],
        ['ball', ['a ball', 'bola', '球']],
        ['key', ['a key', 'kunci', '钥匙']],
      ),
      ask(
        3,
        ['You brush your teeth. What about the tap?', 'Kamu menggosok gigi. Bagaimana dengan paip?', '刷牙的时候，水龙头怎么办？'],
        ['s:tapoff', ['I turn it off.', 'Saya tutup.', '关掉。']],
        ['s:tapon', ['I leave it on.', 'Saya biarkan terbuka.', '一直开着。']],
      ),
    ],
  },
  {
    id: 'weather',
    g: 'planet',
    name: NAMES.weather,
    cards: [
      c(
        ['sky', 'sun 26 32 30 pulse', '🌧️ 74 34 28', '🌬️ 28 74 26 drift', '⛈️ 74 76 28'],
        'Sun, rain, wind or storm: that is the weather.',
        'Panas, hujan, angin atau ribut petir: itulah cuaca.',
        '晴天、下雨、刮风、雷雨，这就是天气。',
      ),
      c(
        'f:drop-4',
        'Rain falls from clouds. It helps plants to grow.',
        'Hujan turun dari awan. Hujan membantu tumbuhan membesar.',
        '雨从云里落下来，帮助植物长大。',
      ),
      c(
        ['meadow', 'kite 66 36 36 sway', '🌬️ 22 38 28 drift', 'leaf 40 70 14 drift'],
        'Wind is air that moves. You cannot see it, but you can feel it.',
        'Angin ialah udara yang bergerak. Kamu tidak nampak angin, tetapi kamu boleh merasainya.',
        '风是会动的空气。你看不见它，但是能感觉到。',
      ),
      c(
        ['street', '🌩️ 50 26 36 pulse', 'house 50 72 42'],
        'A storm is loud, but it passes. Go inside and wait.',
        'Ribut petir bunyinya kuat, tetapi ia akan berlalu. Masuk ke dalam rumah dan tunggu.',
        '雷雨很大声，但是会过去的。进屋里等一等。',
      ),
    ],
    ask: [
      ask(
        1,
        ['It is raining. What do you take?', 'Hari hujan. Apakah yang kamu bawa?', '下雨了，带什么？'],
        ['umbrella', ['an umbrella', 'payung', '雨伞']],
        ['kite', ['a kite', 'layang-layang', '风筝']],
        ['🕶️', ['sunglasses', 'cermin mata hitam', '太阳眼镜']],
      ),
      ask(
        2,
        ['What flies in the wind?', 'Apakah yang terbang ditiup angin?', '什么会在风里飞？'],
        ['kite', ['a kite', 'layang-layang', '风筝']],
        A.rock,
        A.house,
      ),
      ask(
        3,
        ['There is thunder. Where do you go?', 'Ada petir. Ke manakah kamu pergi?', '打雷了，去哪里？'],
        ['house', ['into a house', 'ke dalam rumah', '进屋里']],
        ['tree', ['under a tree', 'ke bawah pokok', '到树下']],
        ['🏖️', ['to the beach', 'ke pantai', '去海滩']],
      ),
    ],
  },
  {
    id: 'space',
    g: 'planet',
    name: NAMES.space,
    cover: 3,
    cards: [
      c(
        ['space', 'sun 50 50 62 pulse'],
        'The Sun is a star. It gives us light and warmth.',
        'Matahari ialah bintang. Matahari memberi kita cahaya dan haba.',
        '太阳是一颗恒星，给我们光和温暖。',
      ),
      c(
        ['space', 'sun 50 50 30 pulse', '🌍 50 50 16 orbit'],
        'Earth is a planet. It goes around the Sun, and so do seven others.',
        'Bumi ialah planet. Bumi mengelilingi Matahari, bersama tujuh planet lain.',
        '地球是一颗行星。它和另外七颗行星都绕着太阳转。',
      ),
      c(
        ['space', '🌍 50 50 34', 'moon 50 50 14 orbit'],
        'The Moon goes around Earth. The Sun makes it shine.',
        'Bulan mengelilingi Bumi. Matahari membuat Bulan bersinar.',
        '月亮绕着地球转。太阳照着它，它才会亮。',
      ),
      c(
        ['space', 'rocket 40 50 44 float', '👩‍🚀 78 60 28 sway'],
        'People fly to space in a rocket. From up there, Earth looks small and blue.',
        'Manusia pergi ke angkasa dengan roket. Dari sana, Bumi nampak kecil dan biru.',
        '人坐火箭飞到太空。从那里看，地球又小又蓝。',
      ),
    ],
    ask: [
      ask(
        0,
        ['What gives us light in the day?', 'Apakah yang memberi kita cahaya pada waktu siang?', '白天是什么给我们光？'],
        A.sun,
        A.moon,
        A.cloud,
      ),
      ask(2, ['What goes around Earth?', 'Apakah yang mengelilingi Bumi?', '什么绕着地球转？'], A.moon, A.sun, A.tree),
      ask(
        3,
        ['How do people fly to space?', 'Bagaimanakah manusia pergi ke angkasa?', '人怎么去太空？'],
        ['rocket', ['in a rocket', 'dengan roket', '坐火箭']],
        ['bus', ['in a bus', 'dengan bas', '坐巴士']],
        ['🚲', ['on a bike', 'dengan basikal', '骑自行车']],
      ),
    ],
  },
  {
    id: 'ocean',
    g: 'planet',
    name: NAMES.ocean,
    cards: [
      c(
        ['beach', '🌊 28 62 34 sway', 'whale 66 50 48 float'],
        'The ocean is very big, and its water is salty.',
        'Lautan sangat luas, dan airnya masin.',
        '海洋非常大，海水是咸的。',
      ),
      c(
        ['sea', 'turtle 28 34 34 float', 'octopus 70 60 32 sway', '🐠 60 24 18 drift', 'fish 26 72 22 drift'],
        'Fish, turtles, octopuses and many other animals live there.',
        'Ikan, penyu, sotong kurita dan banyak lagi haiwan tinggal di sana.',
        '鱼、海龟、章鱼和很多动物都住在那里。',
      ),
      c(
        ['sea', 'turtle 32 46 42 float', '🛍️ 74 42 26 sway'],
        'A turtle can think that a plastic bag is food. Then it gets ill.',
        'Penyu boleh menyangka beg plastik ialah makanan. Kemudian penyu itu jatuh sakit.',
        '海龟会把塑料袋当成食物，吃了会生病。',
      ),
      c(
        's:beach',
        'So we take our rubbish home from the beach.',
        'Jadi, kita bawa balik sampah kita dari pantai.',
        '所以，去海边要把垃圾带回家。',
      ),
    ],
    ask: [
      ask(
        0,
        ['What does sea water taste like?', 'Bagaimanakah rasa air laut?', '海水是什么味道？'],
        ['🧂', ['salty', 'masin', '咸的']],
        ['🍬', ['sweet', 'manis', '甜的']],
        ['🍋', ['sour', 'masam', '酸的']],
      ),
      ask(1, ['Who lives in the ocean?', 'Siapakah yang tinggal di lautan?', '谁住在海里？'], A.whale, A.lion, A.hen),
      ask(
        3,
        ['What do we take home from the beach?', 'Apakah yang kita bawa balik dari pantai?', '从海边要把什么带回家？'],
        ['🛍️', ['our rubbish', 'sampah kita', '我们的垃圾']],
        ['turtle', ['a turtle', 'penyu', '海龟']],
        ['crab', ['a crab', 'ketam', '螃蟹']],
      ),
    ],
  },
  {
    id: 'rainforest',
    g: 'planet',
    name: NAMES.rainforest,
    cover: 1,
    cards: [
      c(
        ['forest', '🌧️ 50 24 34', '🌿 22 80 24 sway', '🌴 80 60 38 sway'],
        'A rainforest is warm, wet and full of tall trees.',
        'Hutan hujan panas, lembap dan penuh dengan pokok yang tinggi.',
        '雨林又暖又湿，长满高高的树。',
      ),
      c(
        ['forest', '🦧 26 62 34', '🐅 70 72 36', '🦋 54 30 18 float'],
        'Orangutans, tigers and butterflies live in the forests of Malaysia.',
        'Orang utan, harimau dan rama-rama tinggal di hutan Malaysia.',
        '马来西亚的雨林里住着红毛猩猩、老虎和蝴蝶。',
      ),
      c(
        ['meadow', '🪵 28 74 34', '🪵 62 80 26', '🦧 80 58 30'],
        'When people cut down too many trees, the animals lose their home.',
        'Apabila terlalu banyak pokok ditebang, haiwan kehilangan tempat tinggal.',
        '树被砍得太多，动物就没有家了。',
      ),
      c(
        ['lemon', 'paper 34 48 38', 'pencil 52 58 26', '🌱 80 66 26 sway'],
        'Paper is made from trees. So we draw on both sides of it.',
        'Kertas diperbuat daripada pokok. Jadi, kita lukis pada kedua-dua belah.',
        '纸是用树做的，所以我们两面都画。',
      ),
    ],
    ask: [
      ask(
        1,
        ['Who lives in the rainforest?', 'Siapakah yang tinggal di hutan hujan?', '谁住在雨林里？'],
        ['🦧', ['an orangutan', 'orang utan', '红毛猩猩']],
        ['🐧', ['a penguin', 'penguin', '企鹅']],
        ['🐪', ['a camel', 'unta', '骆驼']],
      ),
      ask(
        0,
        ['What is a rainforest like?', 'Bagaimanakah hutan hujan?', '雨林是什么样的？'],
        ['🌧️', ['warm and wet', 'panas dan lembap', '又暖又湿']],
        ['❄️', ['cold, with snow', 'sejuk dan bersalji', '又冷又有雪']],
        ['🏜️', ['dry sand', 'pasir yang kering', '干干的沙子']],
      ),
      ask(
        3,
        ['What is paper made from?', 'Kertas diperbuat daripada apa?', '纸是用什么做的？'],
        ['tree', ['trees', 'pokok', '树']],
        ['🪨', ['rocks', 'batu', '石头']],
        ['bread', ['bread', 'roti', '面包']],
      ),
    ],
  },
  {
    id: 'climate',
    g: 'planet',
    name: NAMES.climate,
    cards: [
      c(
        ['space', '🌍 50 52 58 float', 'cloud 24 34 24 drift', 'cloud 78 64 24 drift'],
        'Air is all around Earth, like a soft blanket. It keeps us warm.',
        'Udara mengelilingi Bumi seperti selimut yang lembut. Ia membuat kita rasa hangat.',
        '空气包着地球，像一条软软的毯子，让我们暖暖的。',
      ),
      c(
        ['street', '🏭 28 48 42', 'car 70 78 34 sway', '💨 60 30 24 drift'],
        'Cars and factories put smoke into the air. The blanket gets thicker.',
        'Kereta dan kilang mengeluarkan asap ke udara. Selimut itu menjadi lebih tebal.',
        '汽车和工厂把烟排到空气里，毯子就越来越厚。',
      ),
      c(
        ['blue', '🧊 34 66 40', '🐻‍❄️ 38 40 30', 'sun 80 26 30 pulse'],
        'So Earth gets warmer. Ice melts, and some days are very hot.',
        'Jadi, Bumi menjadi lebih panas. Ais mencair, dan ada hari yang sangat panas.',
        '所以地球变热了。冰会融化，有些日子特别热。',
      ),
      c(
        ['meadow', '🚲 28 70 40', 'tree 72 48 46 sway'],
        'We can help. Walk, ride a bike, and plant trees.',
        'Kita boleh bantu. Berjalan kaki, berbasikal dan tanam pokok.',
        '我们可以帮忙：走路、骑车、种树。',
      ),
    ],
    ask: [
      ask(2, ['What melts when it gets warm?', 'Apakah yang mencair apabila panas?', '天气变热，什么会融化？'], A.ice, A.rock, A.key),
      ask(1, ['Which one makes no smoke?', 'Yang manakah tidak mengeluarkan asap?', '哪一个不会冒烟？'], A.bike, A.car, A.factory),
      ask(3, ['What can we plant?', 'Apakah yang boleh kita tanam?', '我们可以种什么？'], A.tree, A.car, A.clock),
    ],
  },
  {
    id: 'waste',
    g: 'planet',
    name: NAMES.waste,
    cover: 3,
    cards: [
      c(
        ['beach', '🗑️ 74 62 32', 'can 24 76 18', 'bottle 44 72 20', '🍌 58 84 13'],
        'Rubbish does not disappear. It has to go somewhere.',
        'Sampah tidak hilang begitu sahaja. Sampah mesti pergi ke suatu tempat.',
        '垃圾不会自己不见，它总要去一个地方。',
      ),
      c(
        's:drinkbottle',
        'Use less. Take your own bottle and your own bag.',
        'Guna lebih sedikit. Bawa botol dan beg sendiri.',
        '少用一点：带自己的水瓶和袋子。',
      ),
      c(
        ['lemon', 'jar 25 54 34', 'penjar 70 48 52'],
        'Use things again. An old jar can hold your pencils.',
        'Guna semula. Balang lama boleh menjadi bekas pensel.',
        '再用一次：旧罐子可以放铅笔。',
      ),
      c(
        [
          'mint',
          'binblue 22 58 30',
          'binorange 50 58 30',
          'binbrown 78 58 30',
          'paper 22 20 14 float',
          'can 50 20 12 float',
          'jar 78 20 13 float',
        ],
        'Recycle. Paper goes in the blue bin, cans and plastic in the orange one, glass in the brown one.',
        'Kitar semula. Kertas ke tong biru, tin dan plastik ke tong oren, kaca ke tong coklat.',
        '循环再造：纸放蓝色桶，罐子和塑料放橙色桶，玻璃放棕色桶。',
      ),
    ],
    ask: [
      ask(
        3,
        ['Where does paper go?', 'Ke manakah kertas dibuang?', '纸放进哪个桶？'],
        ['binblue', ['the blue bin', 'tong biru', '蓝色桶']],
        ['binorange', ['the orange bin', 'tong oren', '橙色桶']],
        ['binbrown', ['the brown bin', 'tong coklat', '棕色桶']],
      ),
      ask(
        2,
        ['What can you do with an old jar?', 'Apakah yang boleh dibuat dengan balang lama?', '旧罐子可以怎么用？'],
        ['penjar', ['Put pencils in it.', 'Isi dengan pensel.', '用来放铅笔。']],
        ['🌊', ['Throw it into the sea.', 'Buang ke dalam laut.', '扔进海里。']],
      ),
      ask(
        3,
        ['Which one goes in the orange bin?', 'Yang manakah masuk ke tong oren?', '哪一个放进橙色桶？'],
        ['can', ['a can', 'tin', '罐子']],
        ['paper', ['paper', 'kertas', '纸']],
        ['banana', ['a banana', 'pisang', '香蕉']],
      ),
    ],
  },
  {
    id: 'energy',
    g: 'planet',
    name: NAMES.energy,
    cards: [
      c(
        ['room', 'lamp 24 62 36 pulse', 'phone 52 70 20', 'train 80 74 32'],
        'Energy makes lamps shine and trains move.',
        'Tenaga membuat lampu menyala dan kereta api bergerak.',
        '有了能量，灯会亮，火车会走。',
      ),
      c(
        ['meadow', 'sun 24 30 30 pulse', '🌬️ 56 38 26 drift', '🌊 80 72 32 sway'],
        'The sun, the wind and moving water give us clean energy.',
        'Matahari, angin dan air yang mengalir memberi kita tenaga bersih.',
        '太阳、风和流动的水给我们干净的能量。',
      ),
      c(
        ['street', '🏭 40 50 54', '💨 74 28 28 drift'],
        'Burning coal, oil or gas gives energy too. But it makes smoke.',
        'Arang batu, minyak dan gas yang dibakar juga memberi tenaga. Tetapi ia mengeluarkan asap.',
        '烧煤、石油或天然气也有能量，但是会冒烟。',
      ),
      c(
        's:lampoff',
        'Switch off the light when you leave the room.',
        'Tutup lampu apabila kamu keluar dari bilik.',
        '离开房间时，记得关灯。',
      ),
    ],
    ask: [
      ask(1, ['What gives us clean energy?', 'Apakah yang memberi kita tenaga bersih?', '什么给我们干净的能量？'], A.sun, A.factory, [
        '🔥',
        ['fire', 'api', '火'],
      ]),
      ask(
        0,
        ['What needs energy to shine?', 'Apakah yang memerlukan tenaga untuk menyala?', '什么要有能量才会亮？'],
        A.lamp,
        A.apple,
        A.book,
      ),
      ask(
        3,
        ['You leave the room. What about the light?', 'Kamu keluar dari bilik. Bagaimana dengan lampu?', '你离开房间，灯怎么办？'],
        ['s:lampoff', ['I switch it off.', 'Saya tutup lampu.', '关掉。']],
        ['bulb', ['I leave it on.', 'Saya biarkan menyala.', '一直开着。']],
      ),
    ],
  },
  {
    id: 'community',
    g: 'people',
    name: NAMES.community,
    cards: [
      c(
        ['street', 'house 26 68 36', '🏘️ 72 66 42'],
        'People who live near each other are neighbours.',
        'Orang yang tinggal berdekatan ialah jiran.',
        '住得很近的人就是邻居。',
      ),
      c(
        ['street', '👩‍🏫 15 64 26', '🧑‍⚕️ 38 64 26', 'bus 65 72 32 sway', '🧹 89 62 18'],
        'Teachers, doctors, bus drivers and cleaners help us all.',
        'Guru, doktor, pemandu bas dan pekerja pembersihan membantu kita semua.',
        '老师、医生、巴士司机和清洁工人帮助我们大家。',
      ),
      c(
        's:bin',
        'You can help too. Put rubbish in the bin.',
        'Kamu juga boleh bantu. Buang sampah ke dalam tong.',
        '你也可以帮忙：把垃圾放进垃圾桶。',
      ),
      c(
        ['street', '🚦 34 56 26', 'car 72 76 38'],
        'Rules keep us safe. At a red light, every car stops.',
        'Peraturan menjaga keselamatan kita. Apabila lampu merah, semua kereta berhenti.',
        '规则让我们安全。红灯亮了，车子都要停。',
      ),
    ],
    ask: [
      ask(
        1,
        ['You are ill. Who helps you?', 'Kamu sakit. Siapakah yang membantu kamu?', '你生病了，谁来帮你？'],
        A.doctor,
        A.cook,
        A.farmer,
      ),
      ask(
        3,
        ['What do cars do at a red light?', 'Apakah yang kereta buat apabila lampu merah?', '红灯亮了，车子要怎样？'],
        ['🛑', ['They stop.', 'Berhenti.', '停下来。']],
        ['🏁', ['They drive fast.', 'Memandu laju.', '开得很快。']],
      ),
      ask(
        2,
        ['Where does rubbish go?', 'Ke manakah sampah dibuang?', '垃圾放在哪里？'],
        ['🗑️', ['in the bin', 'ke dalam tong', '垃圾桶里']],
        ['flower', ['next to the flowers', 'di sebelah bunga', '花的旁边']],
        ['bed', ['in the bed', 'di atas katil', '床上']],
      ),
    ],
  },
  {
    id: 'kind',
    g: 'people',
    name: NAMES.kind,
    cards: [
      c(
        ['mint', 'tiger-happy 26 34 34', 'panda-happy 72 32 34', 'bear-happy 28 76 34', 'deer-happy 73 75 34'],
        'We look different, and we learn in different ways. That is good.',
        'Rupa kita berbeza, dan cara kita belajar juga berbeza. Itu bagus.',
        '我们长得不一样，学习的方法也不一样。这样很好。',
      ),
      c(
        ['lilac', '👓 24 34 34', 'headphones 74 34 34', '📖 26 76 32', 'hush 74 76 32'],
        'One child needs glasses, another one needs quiet. It is fair when everybody gets what helps.',
        'Ada yang perlukan cermin mata, ada yang perlukan suasana senyap. Adil jika semua dapat apa yang membantu.',
        '有的孩子需要眼镜，有的需要安静。每个人都得到需要的帮助，这才公平。',
      ),
      c(
        ['room', 'book 22 74 26', 'football 48 78 22', 'teddy 74 70 28'],
        'Every child may learn, play, rest and be safe.',
        'Setiap kanak-kanak berhak belajar, bermain, berehat dan berasa selamat.',
        '每个孩子都可以学习、玩耍和休息，都应该安全。',
      ),
      c(
        's:t-join',
        'Is somebody alone? Ask them to play with you.',
        'Ada kawan yang bersendirian? Ajak dia bermain.',
        '有人自己一个人吗？请他一起玩。',
      ),
    ],
    ask: [
      ask(
        3,
        ['Somebody is alone. What do you say?', 'Ada kawan yang bersendirian. Apakah yang kamu kata?', '有人自己一个人，你说什么？'],
        ['', ['Do you want to play?', 'Kamu mahu main?', '你想一起玩吗？']],
        ['', ['Go away.', 'Pergi dari sini.', '走开。']],
        ['', ['That is mine.', 'Itu saya punya.', '那是我的。']],
      ),
      ask(
        1,
        ['Lina cannot see well. What helps her?', 'Lina tidak nampak dengan jelas. Apakah yang membantunya?', 'Lina看不清楚，什么能帮她？'],
        ['👓', ['glasses', 'cermin mata', '眼镜']],
        A.hat,
        ['shoe', ['a shoe', 'kasut', '鞋子']],
      ),
      ask(
        2,
        ['Who may play and learn?', 'Siapakah yang boleh bermain dan belajar?', '谁可以玩和学习？'],
        ['', ['Every child', 'Setiap kanak-kanak', '每个孩子']],
        ['', ['Only the fastest', 'Yang paling laju sahaja', '只有跑得最快的']],
        ['', ['Nobody', 'Tiada sesiapa', '没有人']],
      ),
    ],
  },
  {
    id: 'peace',
    g: 'people',
    name: NAMES.peace,
    cards: [
      c(
        ['meadow', '🕊️ 50 28 32 float', 'crowd 50 70 46'],
        'Peace means that people live together and nobody is afraid.',
        'Aman bermaksud orang hidup bersama dan tiada sesiapa yang takut.',
        '和平就是大家住在一起，没有人害怕。',
      ),
      c(
        's:t-listen',
        'Sometimes two people want different things. Then they talk, and they listen.',
        'Kadang-kadang dua orang mahu perkara yang berbeza. Jadi, mereka bercakap dan mendengar.',
        '有时候两个人想要的不一样，那就好好说，好好听。',
      ),
      c(
        ['blue', '🤝 50 40 42', '📦 26 78 24', '💛 76 76 22 pulse'],
        'In some places there is war, and people lose their homes. Many others help them.',
        'Di sesetengah tempat ada perang, dan orang kehilangan rumah. Ramai orang lain membantu mereka.',
        '有些地方有战争，有人失去了家。很多人在帮助他们。',
      ),
      c(
        's:share',
        'You can make peace too. Share, take turns and say sorry.',
        'Kamu juga boleh berdamai. Berkongsi, bergilir-gilir dan minta maaf.',
        '你也可以带来和平：分享、轮流、说对不起。',
      ),
      c(
        's:tellhelp',
        'Do you worry about the news? Tell a grown-up.',
        'Kamu risau tentang berita? Beritahu orang dewasa.',
        '看了新闻会担心吗？告诉大人。',
      ),
    ],
    ask: [
      ask(
        3,
        [
          'Two children want the same swing. What helps?',
          'Dua orang kanak-kanak mahu buaian yang sama. Apakah yang membantu?',
          '两个孩子都想玩同一个秋千，怎么办？',
        ],
        ['s:t-turn', ['Take turns.', 'Bergilir-gilir.', '轮流玩。']],
        ['📢', ['Shout.', 'Menjerit.', '大喊大叫。']],
      ),
      ask(
        3,
        [
          'You bump into a friend by accident. What do you say?',
          'Kamu terlanggar kawan. Apakah yang kamu kata?',
          '你不小心撞到了朋友，说什么？',
        ],
        ['', ['Sorry. Are you okay?', 'Maaf. Kamu okey?', '对不起，你还好吗？']],
        ['', ['That is funny.', 'Lucunya.', '真好笑。']],
        ['', ['Go away.', 'Pergi dari sini.', '走开。']],
      ),
      ask(
        4,
        ['The news makes you worry. What do you do?', 'Berita membuat kamu risau. Apakah yang kamu buat?', '新闻让你担心，怎么办？'],
        A.tellGrown,
        A.secret,
      ),
    ],
  },
  {
    id: 'places',
    g: 'people',
    name: NAMES.places,
    cards: [
      c(
        ['blue', '🌍 50 50 64 sway'],
        'Earth has seven continents and five oceans.',
        'Bumi mempunyai tujuh benua dan lima lautan.',
        '地球有七大洲和五大洋。',
      ),
      c(
        ['peach', '🗺️ 50 52 66'],
        'This map shows almost 200 countries. Malaysia is one of them.',
        'Peta ini menunjukkan hampir 200 buah negara. Malaysia ialah salah satu daripadanya.',
        '这张地图上有将近200个国家，马来西亚是其中一个。',
      ),
      c(
        [
          'lilac',
          '"Hola" 24 26 30 float',
          '"Bonjour" 70 22 36 float',
          '"Salam" 26 62 30 float',
          '"你好" 72 56 26 float',
          '"வணக்கம்" 50 86 38 float',
        ],
        'People say hello in many languages.',
        'Orang menyapa dalam banyak bahasa.',
        '人们用很多不同的语言打招呼。',
      ),
      c(
        ['rose', '🎸 22 40 30', '🌮 52 74 26', '🕌 80 38 30', '🏮 50 26 20 sway'],
        'Every country has its own food, clothes and music.',
        'Setiap negara ada makanan, pakaian dan muziknya sendiri.',
        '每个国家都有自己的食物、衣服和音乐。',
      ),
    ],
    ask: [
      ask(
        0,
        ['How many oceans are there?', 'Ada berapa lautan?', '世界上有几大洋？'],
        ['', ['5', '5', '5']],
        ['', ['2', '2', '2']],
        ['', ['20', '20', '20']],
      ),
      ask(
        2,
        ['Somebody says "Bonjour". What does it mean?', 'Seseorang berkata "Bonjour". Apakah maksudnya?', '有人说“Bonjour”，是什么意思？'],
        ['', ['Hello', 'Helo', '你好']],
        ['', ['I am tired', 'Saya penat', '我累了']],
        ['', ['An apple', 'Epal', '苹果']],
      ),
      ask(1, ['Which one is a map?', 'Yang manakah peta?', '哪一个是地图？'], ['🗺️', ['a map', 'peta', '地图']], A.book, [
        'kite',
        ['a kite', 'layang-layang', '风筝'],
      ]),
    ],
  },
  {
    id: 'food',
    g: 'people',
    name: NAMES.food,
    cover: 1,
    cards: [
      c(
        ['peach', 'rice 26 34 36', '🍝 74 34 32', 'bread 26 76 32', '🌮 74 76 30'],
        'People eat different things. In many countries they eat rice.',
        'Orang makan makanan yang berbeza. Di banyak negara, orang makan nasi.',
        '大家吃的东西不一样。很多国家的人吃米饭。',
      ),
      c(
        ['lemon', 'nasilemak 28 34 48', 'roticanai 74 32 46', 'satay 50 78 50'],
        'In Malaysia you can eat nasi lemak, roti canai and satay.',
        'Di Malaysia, kamu boleh makan nasi lemak, roti canai dan satay.',
        '在马来西亚，可以吃椰浆饭、印度煎饼和沙爹。',
      ),
      c(
        ['field', '👨‍🌾 28 60 34', '🚜 66 74 34'],
        'Farmers grow our food. It needs sun, rain and time.',
        'Petani menanam makanan kita. Tanaman perlukan matahari, hujan dan masa.',
        '农夫种出我们的食物。食物需要阳光、雨水和时间。',
      ),
      c(
        's:eat',
        'Take as much as you can eat. Then nothing is wasted.',
        'Ambil sebanyak yang kamu boleh makan. Jadi, tiada yang dibazirkan.',
        '吃多少，拿多少，就不会浪费。',
      ),
    ],
    ask: [
      ask(
        2,
        ['Who grows our food?', 'Siapakah yang menanam makanan kita?', '谁种出我们的食物？'],
        A.farmer,
        ['👩‍🚀', ['an astronaut', 'angkasawan', '宇航员']],
        A.robot,
      ),
      ask(
        0,
        ['Which one is rice?', 'Yang manakah nasi?', '哪一个是米饭？'],
        ['rice', ['rice', 'nasi', '米饭']],
        ['bread', ['bread', 'roti', '面包']],
        ['egg', ['an egg', 'telur', '鸡蛋']],
      ),
      ask(
        2,
        ['What does a plant need to grow?', 'Apakah yang tumbuhan perlukan untuk membesar?', '植物长大需要什么？'],
        ['🌧️', ['rain', 'hujan', '雨水']],
        ['cookie', ['a cookie', 'biskut', '饼干']],
        ['sock', ['a sock', 'stokin', '袜子']],
      ),
    ],
  },
  {
    id: 'festivals',
    g: 'people',
    name: NAMES.festivals,
    cards: [
      c(
        'f:parade-1',
        'At a festival people celebrate together.',
        'Semasa perayaan, orang meraikan bersama-sama.',
        '过节的时候，大家一起庆祝。',
      ),
      c(
        ['night', '🌙 24 28 24', '🏮 52 34 24 sway', '🪔 28 76 26 pulse', '🎄 76 62 36'],
        'Malaysia has Hari Raya, Chinese New Year, Deepavali, Gawai, Christmas and more.',
        'Malaysia ada Hari Raya, Tahun Baru Cina, Deepavali, Gawai, Krismas dan banyak lagi.',
        '马来西亚有开斋节、农历新年、屠妖节、丰收节、圣诞节，还有很多节日。',
      ),
      c(
        ['room', 'pot 24 74 30', 'cake 52 72 26', 'gift 78 74 26'],
        'Families cook, put on beautiful clothes and visit each other.',
        'Keluarga memasak, memakai baju yang cantik dan saling berkunjung.',
        '一家人做好吃的，穿上漂亮的衣服，互相拜访。',
      ),
      c('s:t-ask', 'Ask your friends about their festival.', 'Tanya kawan tentang perayaan mereka.', '问问朋友，他们过什么节。'),
    ],
    ask: [
      ask(
        ['It has a small flame.', 'Ia ada api yang kecil.', '它有一朵小小的火苗。'],
        ['What do people light at Deepavali?', 'Apakah yang dinyalakan semasa Deepavali?', '屠妖节的时候点亮什么？'],
        ['🪔', ['an oil lamp', 'pelita', '油灯']],
        ['umbrella', ['an umbrella', 'payung', '雨伞']],
        ['cup', ['a cup', 'cawan', '杯子']],
      ),
      ask(
        ['It is red and round.', 'Ia merah dan bulat.', '它红红的、圆圆的。'],
        ['What do people hang up at Chinese New Year?', 'Apakah yang digantung semasa Tahun Baru Cina?', '农历新年的时候挂什么？'],
        ['🏮', ['a red lantern', 'tanglung merah', '红灯笼']],
        ['sock', ['a sock', 'stokin', '袜子']],
        ['fish', ['a real fish', 'ikan hidup', '一条活鱼']],
      ),
      ask(
        0,
        ['What do families do at a festival?', 'Apakah yang keluarga buat semasa perayaan?', '过节的时候，一家人做什么？'],
        ['', ['They celebrate together.', 'Mereka meraikan bersama.', '一起庆祝。']],
        ['', ['They go to school.', 'Mereka pergi ke sekolah.', '去上学。']],
        ['', ['They sleep all day.', 'Mereka tidur sepanjang hari.', '睡一整天。']],
      ),
    ],
  },
  {
    id: 'body',
    g: 'me',
    name: NAMES.body,
    cards: [
      c(
        ['meadow', 'runner 44 58 54 sway', 'heart 78 34 20 pulse'],
        'Your body works for you all day long.',
        'Badan kamu bekerja untuk kamu sepanjang hari.',
        '你的身体一整天都在为你工作。',
      ),
      c(
        ['mint', 'apple 24 36 28', 'carrot 72 34 28', 'banana 26 76 28', 'water 74 74 26'],
        'Fruit, vegetables and water are good for you.',
        'Buah, sayur dan air kosong baik untuk kamu.',
        '水果、蔬菜和水对你有好处。',
      ),
      c(
        ['meadow', 'dancer 28 60 42 sway', 'football 60 78 22', 'kite 78 34 30 sway'],
        'Move and play every day. It feels good.',
        'Bergerak dan bermain setiap hari. Rasanya seronok.',
        '每天动一动，玩一玩，感觉真好。',
      ),
      c(
        's:sleep',
        'At night you sleep. Then your body can rest and grow.',
        'Pada waktu malam kamu tidur. Badan kamu berehat dan membesar.',
        '晚上睡觉，身体可以休息和长大。',
      ),
    ],
    ask: [
      ask(1, ['What is good to drink every day?', 'Apakah minuman yang baik setiap hari?', '每天喝什么好？'], A.water, A.fizzy, [
        '🌊',
        ['sea water', 'air laut', '海水'],
      ]),
      ask(
        3,
        ['What helps your body to rest?', 'Apakah yang membantu badan kamu berehat?', '什么能让身体休息？'],
        ['s:sleep', ['sleeping', 'tidur', '睡觉']],
        ['🥁', ['a loud drum', 'gendang yang kuat', '很响的鼓']],
      ),
      ask(1, ['Which one is fruit?', 'Yang manakah buah?', '哪一个是水果？'], A.apple, A.lolly, ['cake', ['cake', 'kek', '蛋糕']]),
    ],
  },
  {
    id: 'teeth',
    g: 'me',
    name: NAMES.teeth,
    cards: [
      c(
        ['rose', '🦷 28 46 36 float', 'tiger-happy 70 52 44'],
        'Teeth help you to eat, to talk and to smile.',
        'Gigi membantu kamu makan, bercakap dan tersenyum.',
        '牙齿帮你吃东西、说话和微笑。',
      ),
      c(
        ['blue', 'lolly 22 36 26', '🍬 24 76 22', '🦷 52 52 30', 'water 80 54 30'],
        'Sugar can make holes in teeth. Water is good for them.',
        'Gula boleh merosakkan gigi. Air kosong baik untuk gigi.',
        '糖会让牙齿蛀掉。喝水对牙齿好。',
      ),
      c(
        's:front',
        'Brush two times a day, for two minutes.',
        'Gosok gigi dua kali sehari, selama dua minit.',
        '一天刷两次牙，每次两分钟。',
      ),
      c(
        ['mint', '🧑‍⚕️ 32 52 46', '🦷 68 40 24', 'toothbrush 76 74 28'],
        'A dentist looks at your teeth and helps them to stay strong.',
        'Doktor gigi memeriksa gigi kamu supaya gigi kekal kuat.',
        '牙医会看看你的牙齿，让它们保持健康。',
      ),
    ],
    ask: [
      ask(
        2,
        ['How often do we brush our teeth?', 'Berapa kerapkah kita menggosok gigi?', '多久刷一次牙？'],
        ['', ['Two times a day', 'Dua kali sehari', '一天两次']],
        ['', ['Once a week', 'Sekali seminggu', '一个星期一次']],
        ['', ['Never', 'Tidak pernah', '从来不刷']],
      ),
      ask(1, ['What is good for your teeth?', 'Apakah yang baik untuk gigi kamu?', '什么对牙齿好？'], A.water, A.lolly, A.fizzy),
      ask(
        3,
        ['Who looks at your teeth?', 'Siapakah yang memeriksa gigi kamu?', '谁会看你的牙齿？'],
        ['🧑‍⚕️', ['a dentist', 'doktor gigi', '牙医']],
        A.cook,
        A.farmer,
      ),
    ],
  },
  {
    id: 'safe',
    g: 'me',
    name: NAMES.safe,
    cards: [
      c(
        's:holdhand',
        'Near a road, hold the hand of a grown-up. Stop, look and listen.',
        'Di tepi jalan, pegang tangan orang dewasa. Berhenti, lihat dan dengar.',
        '在马路边要牵着大人的手。停一停，看一看，听一听。',
      ),
      c(
        's:bike',
        'Wear a helmet on a bike and a seat belt in a car.',
        'Pakai topi keledar semasa berbasikal dan tali pinggang keledar di dalam kereta.',
        '骑车戴头盔，坐车系安全带。',
      ),
      c(
        's:no',
        'Your body belongs to you. You may say no.',
        'Badan kamu milik kamu. Kamu boleh kata tidak.',
        '你的身体属于你，你可以说不。',
      ),
      c(
        's:tellhelp',
        'Does something feel wrong? Tell a grown-up you trust. It is not your fault.',
        'Ada sesuatu yang terasa tidak kena? Beritahu orang dewasa yang kamu percaya. Itu bukan salah kamu.',
        '觉得哪里不对劲？告诉你信任的大人。那不是你的错。',
      ),
    ],
    ask: [
      ask(
        1,
        ['What do you wear on a bike?', 'Apakah yang kamu pakai semasa berbasikal?', '骑车要戴什么？'],
        ['helmet', ['a helmet', 'topi keledar', '头盔']],
        ['👑', ['a crown', 'mahkota', '皇冠']],
        ['🧣', ['a scarf', 'selendang', '围巾']],
      ),
      ask(
        ['Red means stop.', 'Merah bermaksud berhenti.', '红灯要停下来。'],
        ['Which light means: you may walk?', 'Lampu manakah bermaksud: boleh berjalan?', '哪种灯亮了可以走？'],
        ['🟢', ['green', 'hijau', '绿灯']],
        ['🔴', ['red', 'merah', '红灯']],
      ),
      ask(
        3,
        ['Something feels wrong. What do you do?', 'Ada sesuatu yang terasa tidak kena. Apakah yang kamu buat?', '觉得不对劲，怎么办？'],
        A.tellGrown,
        A.secret,
      ),
    ],
  },
  {
    id: 'online',
    g: 'me',
    name: NAMES.online,
    cards: [
      c(
        ['blue', '🌍 50 46 44', '💻 20 74 30', 'phone 82 70 22'],
        'The internet joins computers and phones all over the world.',
        'Internet menghubungkan komputer dan telefon di seluruh dunia.',
        '互联网把全世界的电脑和手机连在一起。',
      ),
      c(
        ['lilac', '🔒 50 44 38', 'key 22 74 24', '🏫 80 72 28'],
        'Your name, your school and your password are private.',
        'Nama, sekolah dan kata laluan kamu adalah peribadi.',
        '你的名字、学校和密码不要告诉陌生人。',
      ),
      c(
        's:tellwrong',
        'Does something on the screen scare you? Close it and tell a grown-up.',
        'Ada sesuatu pada skrin yang menakutkan? Tutup dan beritahu orang dewasa.',
        '屏幕上有可怕的东西？关掉它，告诉大人。',
      ),
      c(
        ['meadow', 'football 26 74 26', 'tree 70 46 50 sway'],
        'Take breaks. Look far away, move and play.',
        'Berehatlah. Pandang jauh, bergerak dan bermain.',
        '记得休息：看看远处，动一动，玩一玩。',
      ),
    ],
    ask: [
      ask(
        1,
        ['What do you not tell a stranger?', 'Apakah yang kamu tidak beritahu orang yang tidak dikenali?', '什么不能告诉陌生人？'],
        ['🔑', ['my password', 'kata laluan saya', '我的密码']],
        ['palette', ['my favourite colour', 'warna kegemaran saya', '我最喜欢的颜色']],
      ),
      ask(
        2,
        [
          'The screen shows something scary. What do you do?',
          'Skrin menunjukkan sesuatu yang menakutkan. Apakah yang kamu buat?',
          '屏幕上有可怕的东西，怎么办？',
        ],
        A.tellGrown,
        ['📺', ['Keep watching.', 'Terus menonton.', '继续看。']],
      ),
      ask(
        3,
        ['Your eyes are tired. What helps?', 'Mata kamu penat. Apakah yang membantu?', '眼睛累了，怎么办？'],
        ['tree', ['looking far away', 'pandang jauh', '看看远处']],
        ['phone', ['one more video', 'satu video lagi', '再看一个视频']],
      ),
    ],
  },
  {
    id: 'senses',
    g: 'me',
    name: NAMES.senses,
    cards: [
      c(
        ['peach', '👁️ 20 34 26', '👂 50 30 24', '👃 80 34 24', '👅 34 74 24', '✋ 68 74 26'],
        'You see, hear, smell, taste and feel. Those are your five senses.',
        'Kamu melihat, mendengar, menghidu, merasa dan menyentuh. Itulah lima deria kamu.',
        '你会看、听、闻、尝，还会摸。这就是五种感官。',
      ),
      c(
        ['sky', '👁️ 24 74 26', 'rainbow 28 32 38', '👂 76 74 24', 'bird 74 32 28 sway'],
        'Your eyes see a rainbow. Your ears hear a bird.',
        'Mata kamu melihat pelangi. Telinga kamu mendengar burung.',
        '眼睛看见彩虹，耳朵听见小鸟。',
      ),
      c(
        ['meadow', '👃 24 34 22', 'flower 26 74 30', '👅 76 34 22', 'mango 74 76 28'],
        'Your nose smells a flower. Your tongue tastes a mango.',
        'Hidung kamu menghidu bunga. Lidah kamu merasa mangga.',
        '鼻子闻到花香，舌头尝到芒果。',
      ),
      c(
        ['lilac', 'headphones 26 40 36', '🕶️ 74 38 34', 'jumper 50 78 30'],
        'Too loud, too bright, too scratchy? Say what helps you.',
        'Terlalu bising, terlalu terang, terlalu gatal? Beritahu apa yang membantu kamu.',
        '太吵、太亮、太扎人？说出什么能帮到你。',
      ),
      c(
        ['mint', '✋ 30 50 36 sway', '🤟 70 50 36 sway'],
        'Some people talk with their hands. That is sign language.',
        'Ada orang bercakap dengan tangan. Itulah bahasa isyarat.',
        '有的人用手说话，这就是手语。',
      ),
    ],
    ask: [
      ask(
        1,
        ['What do you hear with?', 'Kamu mendengar dengan apa?', '你用什么听？'],
        ['👂', ['my ears', 'telinga', '耳朵']],
        ['👁️', ['my eyes', 'mata', '眼睛']],
        ['👃', ['my nose', 'hidung', '鼻子']],
      ),
      ask(
        2,
        ['What do you smell with?', 'Kamu menghidu dengan apa?', '你用什么闻？'],
        ['👃', ['my nose', 'hidung', '鼻子']],
        ['✋', ['my hand', 'tangan', '手']],
        ['👂', ['my ears', 'telinga', '耳朵']],
      ),
      ask(
        3,
        ['It is too loud. What can help?', 'Terlalu bising. Apakah yang boleh membantu?', '太吵了，什么能帮忙？'],
        ['headphones', ['ear defenders', 'pelindung telinga', '隔音耳罩']],
        ['🥁', ['a drum', 'gendang', '鼓']],
        ['📢', ['a loudspeaker', 'pembesar suara', '喇叭']],
      ),
    ],
  },
  {
    id: 'plants',
    g: 'things',
    name: NAMES.plants,
    cards: [
      c(
        ['field', '🫘 40 80 16', '🌱 66 78 24 sway'],
        'A plant begins as a seed in the soil.',
        'Tumbuhan bermula sebagai biji benih di dalam tanah.',
        '植物是从土里的一颗种子开始的。',
      ),
      c(
        'f:drop-5',
        'It needs water, light and air. Then it grows.',
        'Ia memerlukan air, cahaya dan udara. Kemudian ia membesar.',
        '它需要水、阳光和空气，然后慢慢长大。',
      ),
      c(
        ['meadow', '🌻 50 54 58 sway', 'sun 84 24 24 pulse', 'drop 24 82 14 float'],
        'The roots drink water. The leaves catch the light.',
        'Akar menyerap air. Daun menangkap cahaya.',
        '根喝水，叶子吸收阳光。',
      ),
      c(
        ['lemon', '🌸 20 50 28', 'apple 52 50 30', '🍉 82 50 28'],
        'A flower can become a fruit. New seeds are inside.',
        'Bunga boleh menjadi buah. Di dalamnya ada biji benih baharu.',
        '花会变成果实，里面有新的种子。',
      ),
    ],
    ask: [
      ask(
        1,
        ['What does a plant need?', 'Apakah yang tumbuhan perlukan?', '植物需要什么？'],
        ['drop', ['water', 'air', '水']],
        ['🍫', ['chocolate', 'coklat', '巧克力']],
        ['sock', ['a sock', 'stokin', '袜子']],
      ),
      ask(
        0,
        ['What do we put into the soil?', 'Apakah yang kita letak di dalam tanah?', '我们把什么放进土里？'],
        ['🫘', ['a seed', 'biji benih', '种子']],
        ['cup', ['a cup', 'cawan', '杯子']],
        A.key,
      ),
      ask(
        3,
        ['Where are the new seeds?', 'Di manakah biji benih baharu?', '新的种子在哪里？'],
        ['🍉', ['in the fruit', 'di dalam buah', '在果实里']],
        ['cloud', ['in a cloud', 'di dalam awan', '在云里']],
        ['🪨', ['in a rock', 'di dalam batu', '在石头里']],
      ),
    ],
  },
  {
    id: 'daynight',
    g: 'things',
    name: NAMES.daynight,
    cards: [
      c(
        ['space', '🌍 50 50 56 spin'],
        'Earth turns slowly, all the time. One turn is one day and one night.',
        'Bumi berputar perlahan-lahan sepanjang masa. Satu putaran ialah satu siang dan satu malam.',
        '地球一直慢慢地转。转一圈，就是一个白天和一个黑夜。',
      ),
      c(
        ['meadow', 'sun 50 34 38 pulse'],
        'When our side looks at the Sun, it is day.',
        'Apabila bahagian kita menghadap Matahari, hari siang.',
        '我们这一边对着太阳，就是白天。',
      ),
      c(
        ['night', 'moon 50 30 28 float'],
        'When our side looks away, it is night. We can see the Moon and the stars.',
        'Apabila bahagian kita membelakangi Matahari, hari malam. Kita boleh nampak Bulan dan bintang.',
        '我们这一边背对太阳，就是黑夜，能看见月亮和星星。',
      ),
      c(
        ['night', '🦉 32 58 34 sway', '🦇 72 36 28 float'],
        'Some animals wake up at night: owls and bats.',
        'Ada haiwan yang berjaga pada waktu malam: burung hantu dan kelawar.',
        '有些动物晚上才醒来，比如猫头鹰和蝙蝠。',
      ),
    ],
    ask: [
      ask(2, ['What do we see at night?', 'Apakah yang kita nampak pada waktu malam?', '晚上能看见什么？'], A.moon, A.sun, [
        'rainbow',
        ['a rainbow', 'pelangi', '彩虹'],
      ]),
      ask(
        3,
        ['Who wakes up at night?', 'Siapakah yang berjaga pada waktu malam?', '谁在晚上醒来？'],
        ['🦉', ['an owl', 'burung hantu', '猫头鹰']],
        A.hen,
        ['butterfly', ['a butterfly', 'rama-rama', '蝴蝶']],
      ),
      ask(
        0,
        ['What does Earth do all the time?', 'Apakah yang Bumi buat sepanjang masa?', '地球一直在做什么？'],
        ['', ['It turns.', 'Ia berputar.', '慢慢地转。']],
        ['', ['It sleeps.', 'Ia tidur.', '睡觉。']],
        ['', ['It jumps.', 'Ia melompat.', '跳来跳去。']],
      ),
    ],
  },
  {
    id: 'machines',
    g: 'things',
    name: NAMES.machines,
    cards: [
      c(
        ['mint', '⚙️ 30 44 40 spin', '🚜 72 60 40'],
        'A machine helps us to do hard work.',
        'Mesin membantu kita membuat kerja yang berat.',
        '机器帮我们做费力的事。',
      ),
      c(
        ['street', '🚲 36 74 40 sway', 'bus 78 66 38'],
        'Wheels roll. So a bike is faster than walking.',
        'Roda bergolek. Jadi, basikal lebih laju daripada berjalan kaki.',
        '轮子会滚动，所以骑车比走路快。',
      ),
      c(
        ['lemon', 'pencil 24 36 26', 'clock 72 34 32', 'phone 26 76 24', 'bulb 74 76 28 pulse'],
        'Somebody had an idea for each of these things.',
        'Setiap benda ini bermula dengan idea seseorang.',
        '这些东西，每一样都是有人想出来的。',
      ),
      c(
        ['room', 'blocks 28 72 34', 'robot 70 60 38 sway'],
        'What would you like to make? Ask questions and try.',
        'Apakah yang kamu mahu cipta? Tanya soalan dan cuba.',
        '你想做什么？多问问题，动手试一试。',
      ),
    ],
    ask: [
      ask(1, ['Which one has wheels?', 'Yang manakah ada roda?', '哪一个有轮子？'], A.car, A.bed, A.cloud),
      ask(
        ['It has two hands and twelve numbers.', 'Ia ada dua jarum dan dua belas nombor.', '它有两根针和十二个数字。'],
        ['What tells us the time?', 'Apakah yang menunjukkan masa?', '什么告诉我们时间？'],
        A.clock,
        ['cup', ['a cup', 'cawan', '杯子']],
        ['sock', ['a sock', 'stokin', '袜子']],
      ),
      ask(
        ['You can sharpen it.', 'Kamu boleh mengasahnya.', '它可以削尖。'],
        ['What do you write with?', 'Kamu menulis dengan apa?', '你用什么写字？'],
        ['pencil', ['a pencil', 'pensel', '铅笔']],
        ['ball', ['a ball', 'bola', '球']],
        ['egg', ['an egg', 'telur', '鸡蛋']],
      ),
    ],
  },
];
