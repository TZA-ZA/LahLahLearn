/* Spelling, letters, rhymes, opposites and small words in four languages. */
import { type L, type Three, plain } from './text';
import { type Reply, fill, take } from './types';

/* English, Malay, Chinese, how to say the Chinese, Tamil, how to say the Tamil */
const LEXICON = `
cat|kucing|猫|māo|பூனை|poonai
dog|anjing|狗|gǒu|நாய்|naai
bird|burung|鸟|niǎo|பறவை|paravai
fish|ikan|鱼|yú|மீன்|meen
rabbit|arnab|兔子|tùzi|முயல்|muyal
cow|lembu|牛|niú|பசு|pasu
horse|kuda|马|mǎ|குதிரை|kuthirai
goat|kambing|山羊|shānyáng|ஆடு|aadu
chicken|ayam|鸡|jī|கோழி|kozhi
duck|itik|鸭子|yāzi|வாத்து|vaathu
elephant|gajah|大象|dàxiàng|யானை|yaanai
tiger|harimau|老虎|lǎohǔ|புலி|puli
lion|singa|狮子|shīzi|சிங்கம்|singam
monkey|monyet|猴子|hóuzi|குரங்கு|kurangu
snake|ular|蛇|shé|பாம்பு|paambu
bee|lebah|蜜蜂|mìfēng|தேனீ|theni
butterfly|rama-rama|蝴蝶|húdié|வண்ணத்துப்பூச்சி|vannathupoochi
ant|semut|蚂蚁|mǎyǐ|எறும்பு|erumbu
frog|katak|青蛙|qīngwā|தவளை|thavalai
turtle|kura-kura|乌龟|wūguī|ஆமை|aamai
mother|ibu|妈妈|māma|அம்மா|amma
father|bapa|爸爸|bàba|அப்பா|appa
grandmother|nenek|奶奶|nǎinai|பாட்டி|paatti
grandfather|datuk|爷爷|yéye|தாத்தா|thaathaa
baby|bayi|宝宝|bǎobao|குழந்தை|kuzhandhai
friend|kawan|朋友|péngyou|நண்பர்|nanbar
teacher|cikgu|老师|lǎoshī|ஆசிரியர்|aasiriyar
hello|helo|你好|nǐ hǎo|வணக்கம்|vanakkam
thank you|terima kasih|谢谢|xièxie|நன்றி|nandri
good morning|selamat pagi|早安|zǎo ān|காலை வணக்கம்|kaalai vanakkam
good night|selamat malam|晚安|wǎn ān|இனிய இரவு|iniya iravu
goodbye|selamat tinggal|再见|zàijiàn|போய் வருகிறேன்|poi varugiren
yes|ya|是|shì|ஆம்|aam
no|tidak|不是|bú shì|இல்லை|illai
please|tolong|请|qǐng|தயவு செய்து|thayavu seidhu
sorry|maaf|对不起|duìbuqǐ|மன்னிக்கவும்|mannikkavum
love|sayang|爱|ài|அன்பு|anbu
i love you|saya sayang awak|我爱你|wǒ ài nǐ|நான் உன்னை நேசிக்கிறேன்|naan unnai nesikkiren
happy|gembira|开心|kāixīn|மகிழ்ச்சி|magizhchi
sad|sedih|难过|nánguò|சோகம்|sogam
angry|marah|生气|shēngqì|கோபம்|kobam
water|air|水|shuǐ|தண்ணீர்|thanneer
milk|susu|牛奶|niúnǎi|பால்|paal
rice|nasi|饭|fàn|சோறு|soru
bread|roti|面包|miànbāo|ரொட்டி|rotti
egg|telur|鸡蛋|jīdàn|முட்டை|muttai
apple|epal|苹果|píngguǒ|ஆப்பிள்|aappil
banana|pisang|香蕉|xiāngjiāo|வாழைப்பழம்|vaazhaippazham
orange|oren|橙子|chéngzi|ஆரஞ்சு|aaranju
mango|mangga|芒果|mángguǒ|மாம்பழம்|maambazham
food|makanan|食物|shíwù|உணவு|unavu
eat|makan|吃|chī|சாப்பிடு|saappidu
drink|minum|喝|hē|குடி|kudi
sleep|tidur|睡觉|shuìjiào|தூங்கு|thoongu
play|main|玩|wán|விளையாடு|vilaiyaadu
house|rumah|房子|fángzi|வீடு|veedu
school|sekolah|学校|xuéxiào|பள்ளி|palli
book|buku|书|shū|புத்தகம்|puthagam
ball|bola|球|qiú|பந்து|panthu
car|kereta|汽车|qìchē|கார்|kaar
toy|mainan|玩具|wánjù|பொம்மை|bommai
sun|matahari|太阳|tàiyáng|சூரியன்|sooriyan
moon|bulan|月亮|yuèliang|நிலா|nilaa
star|bintang|星星|xīngxing|நட்சத்திரம்|natchathiram
rain|hujan|雨|yǔ|மழை|mazhai
sky|langit|天空|tiānkōng|வானம்|vaanam
sea|laut|海|hǎi|கடல்|kadal
tree|pokok|树|shù|மரம்|maram
flower|bunga|花|huā|பூ|poo
fire|api|火|huǒ|தீ|thee
red|merah|红色|hóngsè|சிவப்பு|sivappu
blue|biru|蓝色|lánsè|நீலம்|neelam
green|hijau|绿色|lǜsè|பச்சை|pachai
yellow|kuning|黄色|huángsè|மஞ்சள்|manjal
black|hitam|黑色|hēisè|கருப்பு|karuppu
white|putih|白色|báisè|வெள்ளை|vellai
pink|merah jambu|粉红色|fěnhóngsè|இளஞ்சிவப்பு|ilanjivappu
purple|ungu|紫色|zǐsè|ஊதா|oothaa
brown|coklat|棕色|zōngsè|பழுப்பு|pazhuppu
big|besar|大|dà|பெரிய|periya
small|kecil|小|xiǎo|சிறிய|siriya
hot|panas|热|rè|சூடு|soodu
cold|sejuk|冷|lěng|குளிர்|kulir
good|bagus|好|hǎo|நல்ல|nalla
beautiful|cantik|漂亮|piàoliang|அழகு|azhagu
eye|mata|眼睛|yǎnjing|கண்|kan
nose|hidung|鼻子|bízi|மூக்கு|mookku
mouth|mulut|嘴巴|zuǐba|வாய்|vaai
ear|telinga|耳朵|ěrduo|காது|kaadhu
hand|tangan|手|shǒu|கை|kai
foot|kaki|脚|jiǎo|கால்|kaal
hair|rambut|头发|tóufa|முடி|mudi
tooth|gigi|牙齿|yáchǐ|பல்|pal
one|satu|一|yī|ஒன்று|ondru
two|dua|二|èr|இரண்டு|irandu
three|tiga|三|sān|மூன்று|moondru
four|empat|四|sì|நான்கு|naangu
five|lima|五|wǔ|ஐந்து|aindhu
six|enam|六|liù|ஆறு|aaru
seven|tujuh|七|qī|ஏழு|ezhu
eight|lapan|八|bā|எட்டு|ettu
nine|sembilan|九|jiǔ|ஒன்பது|onbadhu
ten|sepuluh|十|shí|பத்து|pathu
day|hari|天|tiān|நாள்|naal
night|malam|晚上|wǎnshang|இரவு|iravu
today|hari ini|今天|jīntiān|இன்று|indru
tomorrow|esok|明天|míngtiān|நாளை|naalai
name|nama|名字|míngzi|பெயர்|peyar
story|cerita|故事|gùshi|கதை|kadhai
song|lagu|歌|gē|பாட்டு|paattu
dinosaur|dinosaur|恐龙|kǒnglóng|டைனோசர்|dinosaur
aeroplane|kapal terbang|飞机|fēijī|விமானம்|vimaanam
bus|bas|巴士|bāshì|பேருந்து|perundhu
train|kereta api|火车|huǒchē|ரயில்|rayil
bicycle|basikal|脚踏车|jiǎotàchē|மிதிவண்டி|midhivandi
`
  .trim()
  .split('\n')
  .map(l => l.split('|') as [string, string, string, string, string, string]);
const ALSO: Record<string, string> = {
  mum: 'mother',
  dad: 'father',
  grandma: 'grandmother',
  grandpa: 'grandfather',
  thanks: 'thank you',
  bye: 'goodbye',
  bunny: 'rabbit',
  plane: 'aeroplane',
  bike: 'bicycle',
  kitty: 'cat',
  puppy: 'dog',
  hi: 'hello',
  pretty: 'beautiful',
  mak: 'ibu',
  emak: 'ibu',
  ayah: 'bapa',
  abah: 'bapa',
  atuk: 'datuk',
  tok: 'datuk',
  ais: 'air',
  妈: '妈妈',
  爸: '爸爸',
  单车: '脚踏车',
  树木: '树',
  米饭: '饭',
  老师们: '老师',
};

const LANG: [RegExp, 0 | 1 | 2 | 4, Three][] = [
  [/\bmalay\b|\bbm\b|\bbahasa melayu\b|\bmelayu\b|\bbahasa malaysia\b|马来语|马来文|国语/, 1, ['Malay', 'Bahasa Melayu', '马来语']],
  [/\bchinese\b|\bmandarin\b|\bbahasa cina\b|\bcina\b|华语|中文|汉语/, 2, ['Chinese', 'Bahasa Cina', '华语']],
  [/\btamil\b|淡米尔语|泰米尔语|淡米尔文/, 4, ['Tamil', 'Bahasa Tamil', '淡米尔语']],
  [/\benglish\b|\bbahasa inggeris\b|\binggeris\b|\bbi\b|英文|英语/, 0, ['English', 'Bahasa Inggeris', '英语']],
];

function translate(s: string, l: L): Reply | null {
  const to = LANG.find(x => x[0].test(s));
  if (!to) return null;
  let w = s;
  for (const [re] of LANG) w = w.replace(new RegExp(re.source, 'g'), ' ');
  w = w
    .replace(
      /\b(how do you|how do i|how to|how can i|can you|what is|what are|what does|say|the word for|word for|the|a|an|in|mean|means|translate|to|please|tell me|call|called|apa|itu|ialah|dalam|bahasa|perkataan|sebut|maksud|cakap|bagaimana|nak|macam mana|tolong|terjemah|ke)\b/g,
      ' ',
    )
    .replace(/用|怎么说|怎么讲|怎么念|的|是什么|翻译成|叫什么|意思/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!w || w.length > 30) return null;
  w = ALSO[w] ?? w;
  const single = (x: string): string => (x.length > 3 && x.endsWith('s') && !x.endsWith('ss') ? x.slice(0, -1) : x);
  const row = LEXICON.find(r => r[0] === w || r[1] === w || r[2] === w) ?? LEXICON.find(r => r[0] === single(w));
  if (!row) return null;
  const k = to[1],
    out = k === 2 ? `${row[2]} (${row[3]})` : k === 4 ? `${row[4]} (${row[5]})` : row[k];
  const from = row[1] === w && row[0] !== w ? row[1] : row[2] === w ? row[2] : row[0];
  return {
    kind: 'word',
    sure: 1,
    text: fill(
      l,
      [
        '“{w}” in {n} is {o}. Can you say it with me?',
        '“{w}” dalam {n} ialah {o}. Boleh sebut bersama saya?',
        '“{w}”用{n}说是{o}。跟我一起说说看？',
      ],
      { w: from, n: to[2][l], o: out },
    ),
  };
}

/* ---------- opposites ---------- */
const OPPOSITE: [string, string][][] = [
  'big small|hot cold|up down|day night|happy sad|fast slow|open closed|in out|on off|tall short|long short|full empty|wet dry|loud quiet|hard soft|heavy light|new old|young old|clean dirty|good bad|early late|near far|high low|left right|front back|first last|yes no|push pull|awake asleep|black white|dark bright|thick thin|strong weak|same different|begin end|start stop|inside outside|above below|before after|sweet sour|rough smooth|rich poor|win lose|give take|laugh cry|come go|sit stand|kind mean|safe dangerous|easy difficult|float sink|noisy quiet|top bottom|over under|always never|more less|find lose|buy sell|remember forget|brave scared|deep shallow|wide narrow|straight bent',
  'besar kecil|panas sejuk|atas bawah|siang malam|gembira sedih|laju perlahan|buka tutup|masuk keluar|tinggi rendah|panjang pendek|penuh kosong|basah kering|bising senyap|keras lembut|berat ringan|baru lama|muda tua|bersih kotor|baik jahat|awal lewat|dekat jauh|kiri kanan|depan belakang|pertama terakhir|ya tidak|tolak tarik|hitam putih|gelap terang|tebal nipis|kuat lemah|sama berbeza|mula tamat|dalam luar|sebelum selepas|manis masam|kasar halus|kaya miskin|menang kalah|beri ambil|ketawa menangis|datang pergi|duduk berdiri|selamat bahaya|senang susah|timbul tenggelam|banyak sedikit|jumpa hilang|beli jual|ingat lupa|berani takut|cetek dalam|luas sempit|lurus bengkok',
  '大 小|热 冷|上 下|白天 黑夜|开心 难过|快 慢|开 关|里面 外面|进 出|高 矮|长 短|满 空|湿 干|吵 安静|硬 软|重 轻|新 旧|年轻 老|干净 肮脏|好 坏|早 晚|近 远|高 低|左 右|前 后|第一 最后|是 不是|推 拉|黑 白|黑暗 明亮|厚 薄|粗 细|强 弱|一样 不同|开始 结束|甜 酸|粗糙 光滑|胖 瘦|赢 输|给 拿|笑 哭|来 去|坐 站|安全 危险|容易 难|浮 沉|多 少|买 卖|记得 忘记|勇敢 害怕|深 浅|宽 窄|直 弯',
].map(l => l.split('|').map(p => p.split(' ') as [string, string]));

function opposite(s: string, l: L): Reply | null {
  const m =
    /\b(?:opposite|antonym)\b(?: of| to| for)?\s+(?:the word )?([a-z]+)/.exec(s) ??
    /\b(?:lawan|berlawanan)(?: kata| bagi| dengan| perkataan| kepada| untuk| daripada)*\s+([a-z]+)/.exec(s) ??
    /([\p{Script=Han}]{1,3}?)的(?:反义词|相反)/u.exec(s) ??
    /(?:反义词|相反).*?([\p{Script=Han}]{1,2})$/u.exec(s);
  if (!m) return null;
  const w = m[1]!;
  for (const k of [l, 0, 1, 2] as L[]) {
    const p = OPPOSITE[k]!.filter(x => x.includes(w));
    if (p.length) {
      const other = [...new Set(p.map(x => (x[0] === w ? x[1] : x[0])))];
      return {
        kind: 'word',
        sure: 1,
        text:
          fill(l, ['The opposite of {w} is {o}.', 'Lawan bagi {w} ialah {o}.', '{w}的相反是{o}。'], {
            w,
            o: other.join(l === 2 ? '、' : l ? ' atau ' : ' or '),
          }) +
          ' ' +
          fill(
            l,
            take([
              ['Can you act it out?', 'Boleh kamu lakonkan?', '你能演出来吗？'],
              [
                'Can you find something like that near you?',
                'Boleh cari benda seperti itu berhampiran kamu?',
                '你能在身边找到这样的东西吗？',
              ],
            ]),
          ),
      };
    }
  }
  return null;
}

/* ---------- rhymes ---------- */
const RHYMES =
  'cat hat bat mat rat sat|dog frog log fog jog|sun fun run bun one|bee tree see me knee three sea key|star car jar far|cake snake lake rake make|moon spoon balloon soon tune|ball wall tall call small fall|king ring sing wing swing|night light kite bright white bite|boat goat coat float|bear chair hair pear care|house mouse|bed red head bread|pig wig big dig|hen pen ten men|fish dish wish|duck truck luck|cow now how|shoe blue two zoo moo you|box fox socks|bug hug mug rug|day play say way hay|train rain plane chain|clock sock rock block|book look cook hook|hand sand band stand|nose rose toes grows|sky fly high my pie eye|hop top mop pop stop|sheep sleep jeep deep|seed read feed need|door four more floor|tail snail whale mail|bell shell well smell|flower tower shower hour|farm arm charm|heart start smart|snow go toe slow|lamp stamp camp|nest best rest|win pin fin chin|cap map nap tap clap|pan man can van fan|net pet wet jet|hill pill will|toy boy joy|egg leg peg|cold gold old hold|mouth south|green queen bean|brown crown town down|pink drink think|juice goose moose|money honey funny bunny sunny|kitten mitten|table able|bump jump pump|fire tyre|water daughter|light night|friend end send|love glove dove'
    .split('|')
    .map(x => x.split(' '));
const RIMA =
  'kucing kancing cacing pancing|ikan bukan makan papan|buku kuku suku saku|meja saja kerja raja|bulan jalan makanan hutan|bintang datang petang pisang|gajah wajah sejarah|rumah ramah lemah|mata kata kota bata|kaki lelaki|gigi pagi lagi|bunga telinga singa|kuda muda pemuda|topi kopi sapi|tahu bahu perahu|kasut rambut lembut perut|roti hati mati|awan kawan|pokok kokok'
    .split('|')
    .map(x => x.split(' '));
function rhyme(s: string, l: L): Reply | null {
  const m =
    /\brhymes? (?:with|for|of)\s+([a-z]+)/.exec(s) ??
    /\bwords? like\s+([a-z]+)/.exec(s) ??
    /\b(?:berima|rima|sebunyi)(?: dengan| untuk| bagi)?\s+([a-z]+)/.exec(s);
  if (!m) return null;
  const w = m[1]!,
    set = [...RHYMES, ...RIMA].find(x => x.includes(w));
  if (!set) return null;
  const o = set.filter(x => x !== w).slice(0, 4);
  if (!o.length) return null;
  return {
    kind: 'word',
    sure: 1,
    text: fill(
      l,
      [
        'These rhyme with {w}: {o}. Listen to how they end!',
        'Yang berima dengan {w}: {o}. Dengar bunyi hujungnya!',
        '和{w}押韵的词：{o}。听听它们的结尾！',
      ],
      { w, o: o.join(', ') },
    ),
  };
}

/* ---------- letters ---------- */
const SOUND: Record<string, string> = {
  a: 'a as in apple',
  b: 'b as in ball',
  c: 'c as in cat',
  d: 'd as in dog',
  e: 'e as in egg',
  f: 'f as in fish',
  g: 'g as in goat',
  h: 'h as in hat',
  i: 'i as in insect',
  j: 'j as in jam',
  k: 'k as in kite',
  l: 'l as in lion',
  m: 'm as in moon',
  n: 'n as in nose',
  o: 'o as in orange',
  p: 'p as in pig',
  q: 'q as in queen',
  r: 'r as in rain',
  s: 's as in sun',
  t: 't as in tree',
  u: 'u as in umbrella',
  v: 'v as in van',
  w: 'w as in water',
  x: 'x as in box',
  y: 'y as in yellow',
  z: 'z as in zoo',
};
const START: Record<string, [string, string]> = {
  a: ['apple, ant, aeroplane', 'ayam, api, awan'], b: ['ball, bear, banana', 'bola, buku, burung'], c: ['cat, car, cake', 'cawan, cicak, cacing'], d: ['dog, duck, drum', 'daun, duit, dapur'], e: ['egg, elephant, elbow', 'epal, emas, ekor'], f: ['fish, frog, flower', 'filem, foto, fikir'],
  g: ['goat, game, grape', 'gajah, gigi, gunung'], h: ['hat, horse, house', 'harimau, hujan, hidung'], i: ['ice, insect, island', 'ikan, itik, ibu'], j: ['jam, jump, jelly', 'jam, jari, jambatan'], k: ['kite, king, key', 'kucing, kuda, kaki'], l: ['lion, lemon, lamp', 'lembu, laut, lampu'],
  m: ['moon, mouse, milk', 'mata, meja, monyet'], n: ['nose, nest, net', 'nasi, nanas, nama'], o: ['orange, octopus, owl', 'otak, oren, orang'], p: ['pig, pen, pizza', 'pokok, pisang, pintu'], q: ['queen, quiet, quilt', 'Quran, qari'], r: ['rain, rabbit, robot', 'rumah, roti, rusa'],
  s: ['sun, snake, star', 'susu, sudu, singa'], t: ['tree, tiger, train', 'tangan, topi, telur'], u: ['umbrella, up, under', 'ular, udang, ubi'], v: ['van, violin, vest', 'van, vitamin'], w: ['water, whale, window', 'wau, wang, warna'], x: ['x-ray, xylophone', 'x-ray, xilofon'],
  y: ['yellow, yo-yo, yogurt', 'yoyo, yogurt'], z: ['zoo, zebra, zip', 'zoo, zirafah, zebra'],
}; // prettier-ignore

/** Malay words split into their beats: ku-cing, ma-ta-ha-ri */
export function beats(w: string): string {
  const v = 'aeiou',
    pairs = ['ng', 'ny', 'sy', 'kh', 'gh'],
    units: string[] = [];
  for (let i = 0; i < w.length; i++) {
    const two = w.slice(i, i + 2);
    if (pairs.includes(two)) {
      units.push(two);
      i++;
    } else units.push(w[i]!);
  }
  const is = (u: string | undefined): boolean => !!u && v.includes(u),
    out: string[] = [];
  let now = '';
  for (let i = 0; i < units.length; i++) {
    now += units[i];
    if (!is(units[i]) && !(out.length + 1 && /[aeiou]/.test(now))) continue;
    const next = units.slice(i + 1);
    if (!next.some(u => is(u))) {
      now += next.join('');
      break;
    }
    if (!is(units[i])) {
      out.push(now);
      now = '';
      continue;
    }
    const gap = next.findIndex(u => is(u));
    if (gap === 0) {
      // two vowels: ai and au at the end stay together
      if (next.length === 1 && /[ai]$|[au]$/.test(now + next[0]) && ['ai', 'au'].includes(units[i]! + next[0]!)) continue;
      out.push(now);
      now = '';
    } else if (gap === 1) {
      out.push(now);
      now = '';
    } else {
      now += next[0];
      i++;
      out.push(now);
      now = '';
    }
  }
  if (now) out.push(now);
  return out.join('-');
}

const NOT_A_WORD = /^(it|this|that|a|the|word|words|to|me|something|my|name|ini|itu|perkataan|nama)$/;
export function words(text: string, l: L): Reply | null {
  const s = plain(text),
    r = (t: string): Reply => ({ kind: 'word', sure: 1, text: t });
  const other = translate(s, l) ?? opposite(s, l) ?? rhyme(s, l);
  if (other) return other;

  let m =
    /\bspell(?:ing)?(?: of| for)?(?: the word)?\s+([a-z]{2,14})\b/.exec(s) ??
    /\bhow (?:do you|do i|to|can i) spell\s+([a-z]{2,14})\b/.exec(s) ??
    /\beja(?:kan|an)?(?: perkataan| untuk| bagi)?\s+([a-z]{2,14})\b/.exec(s);
  if (m && !NOT_A_WORD.test(m[1]!)) {
    const w = m[1]!,
      malay = LEXICON.some(x => x[1] === w && x[0] !== w) || l === 1;
    return r(
      fill(
        l,
        malay
          ? ['{u}. In beats: {b}.', '{u}. Suku katanya: {b}. Cuba tepuk tangan ikut suku kata!', '{u}。分成音节是：{b}。']
          : [
              '{u}. Say it slowly, letter by letter, then all together: {w}!',
              '{u}. Sebut satu demi satu, kemudian semuanya: {w}!',
              '{u}。先一个一个字母念，再一起念：{w}！',
            ],
        { u: w.toUpperCase().split('').join('-'), b: beats(w), w },
      ),
    );
  }
  m =
    /\b(?:first letter|start(?:s)? with|begin(?:s)? with|huruf pertama|bermula dengan huruf apa)\b.*?\b(?:of |in |does |bagi |untuk )?([a-z]{3,14})$/.exec(
      s,
    ) ??
    /what (?:letter|sound) does (?:an? |the )?([a-z]{2,14}) (?:start|begin)/.exec(s) ??
    /([a-z]{2,14}) (?:starts?|begins?) with what/.exec(s) ??
    /\b([a-z]{2,14}) (?:ber)?mula (?:dengan )?huruf apa/.exec(s);
  if (m && !NOT_A_WORD.test(m[1]!) && !/letter$|huruf$/.test(m[1]!)) {
    const w = m[1]!,
      a = w[0]!;
    return r(
      fill(
        l,
        [
          '{w} starts with {A}. {A} says {s}.',
          '{w} bermula dengan huruf {A}. Perkataan lain dengan {A}: {o}.',
          '{w}的第一个字母是{A}。{A}的声音是 {s}。',
        ],
        { w, A: a.toUpperCase(), s: SOUND[a] ?? a, o: START[a]?.[1] ?? '' },
      ),
    );
  }
  m =
    /\b(?:word|words|things?|something|perkataan|benda)\b.*\b(?:start(?:s|ing)?|begin(?:s|ning)?|bermula|mula|with|dengan)\b.*\b(?:letter |huruf )?([a-z])$/.exec(
      s,
    ) ?? /([a-z])\s*(?:开头|开始)/.exec(s);
  if (m)
    return r(
      fill(
        l,
        [
          'Words that start with {A}: {o}. Can you think of one more?',
          'Perkataan yang bermula dengan {A}: {p}. Boleh fikirkan satu lagi?',
          '用{A}开头的词：{o}。你还能想到一个吗？',
        ],
        { A: m[1]!.toUpperCase(), o: START[m[1]!]![0], p: START[m[1]!]![1] },
      ),
    );
  m =
    /\b(?:what|which|apa|huruf)\b.*\b(after|before|selepas|sebelum)\b(?: the)?(?: letter| huruf)?\s+([a-z])$/.exec(s) ??
    /字母\s*([a-z])\s*(后面|前面)/.exec(s);
  if (m) {
    const [dir, a] = /[a-z]{2}/.test(m[1]!) ? [m[1]!, m[2]!] : [m[2]!, m[1]!],
      back = /before|sebelum|前/.test(dir),
      i = a.charCodeAt(0) - 97 + (back ? -1 : 1);
    if (i < 0 || i > 25)
      return r(
        back
          ? fill(l, [
              'A is the very first letter. Nothing comes before it!',
              'A ialah huruf yang pertama. Tiada huruf sebelumnya!',
              'A是第一个字母，前面没有别的字母了！',
            ])
          : fill(l, [
              'Z is the very last letter. You reached the end!',
              'Z ialah huruf yang terakhir. Kamu sudah sampai ke penghujung!',
              'Z是最后一个字母，到终点了！',
            ]),
      );
    return r(
      fill(
        l,
        back
          ? ['{B} comes before {A}.', '{B} datang sebelum {A}.', '{A}前面是{B}。']
          : ['{B} comes after {A}.', '{B} datang selepas {A}.', '{A}后面是{B}。'],
        { A: a.toUpperCase(), B: String.fromCharCode(65 + i) },
      ),
    );
  }
  m =
    /\bhow many letters (?:are |are there )?(?:in |does )?(?:the word |the name )?([a-z]{2,14})/.exec(s) ??
    /\bberapa huruf (?:dalam |ada dalam |pada )?(?:perkataan )?([a-z]{2,14})/.exec(s);
  if (m && !/^(alphabet|abjad|the|there|are)$/.test(m[1]!))
    return r(
      fill(l, ['{w} has {n} letters: {u}.', '{w} ada {n} huruf: {u}.', '{w}有{n}个字母：{u}。'], {
        w: m[1]!,
        n: m[1]!.length,
        u: m[1]!.toUpperCase().split('').join('-'),
      }),
    );
  if (/\bhow many letters\b|\bletters in the alphabet\b|\bberapa huruf\b|多少个字母|几个字母/.test(s))
    return r(
      fill(l, [
        'The alphabet has 26 letters. Five of them are vowels: A, E, I, O and U.',
        'Abjad ada 26 huruf. Lima daripadanya vokal: A, E, I, O dan U.',
        '英文字母有26个，其中五个是元音：A、E、I、O、U。',
      ]),
    );
  if (/\bvowels?\b|\bvokal\b|元音/.test(s))
    return r(
      fill(l, [
        'The vowels are A, E, I, O and U. Almost every word needs at least one.',
        'Vokal ialah A, E, I, O dan U. Hampir setiap perkataan memerlukan sekurang-kurangnya satu.',
        '元音是A、E、I、O和U。几乎每个英文单词都要有一个。',
      ]),
    );
  if (/\b(say|sing|tell|recite|sebut|baca)\b.*\b(alphabet|abc|abjad)\b|^(alphabet|abc|abjad)$|念字母/.test(s))
    return r(
      'A B C D E F G, H I J K L M N, O P Q, R S T, U V W, X Y Z. ' + fill(l, ['Now you try!', 'Sekarang giliran kamu!', '现在轮到你了！']),
    );
  m = /\bwhat (?:sound|noise) does (?:the )?(?:letter )?([a-z]) (?:make|say)/.exec(s) ?? /\bbunyi huruf ([a-z])\b/.exec(s);
  if (m)
    return r(
      fill(l, ['{A} says {s}.', 'Huruf {A} berbunyi seperti dalam {o}.', '{A}的声音是 {s}。'], {
        A: m[1]!.toUpperCase(),
        s: SOUND[m[1]!]!,
        o: START[m[1]!]![1].split(',')[0]!,
      }),
    );
  return null;
}
/** for the quiz: a few words with their Malay and Chinese */
export const lexicon = LEXICON;
export const opposites = OPPOSITE;
