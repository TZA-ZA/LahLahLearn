/* Reading what a child types: three languages, wobbly spelling, short words. No screen and no server in here. */

/** English, Malay, Chinese */
export type L = 0 | 1 | 2;
export type Three = readonly [en: string, ms: string, zh: string];

const SHORT: [RegExp, string][] = [
  // the way children (and phones) write
  [/\b(wat|wot|wut|whut|waht)(?='?s?\b)/g, 'what'],
  [/^\s*y\b(?=\s)/g, 'why'],
  [/\b(wy|whi|wai|whyy+)\b/g, 'why'],
  [/\b(hw|haw)\b/g, 'how'],
  [/\bu\b/g, 'you'],
  [/\bur\b/g, 'your'],
  [/\b(cuz|coz|bcoz|bcos|becos|becuz)\b/g, 'because'],
  [/\b(pls|plz|plis)\b/g, 'please'],
  [/\b(thx|tq|tqvm|tanks|thankyou)\b/g, 'thank you'],
  [/\b(wanna)\b/g, 'want to'],
  [/\b(gonna)\b/g, 'going to'],
  [/\b(gimme)\b/g, 'give me'],
  [/\b(favorite|favrite|favourit|faverite|fav)\b/g, 'favourite'],
  [/\b(color|coler|culur|colur)\b/g, 'colour'],
  [/\bwhat'?s\b/g, 'what is'],
  [/\bwho'?s\b/g, 'who is'],
  [/\bwhere'?s\b/g, 'where is'],
  [/\bhow'?s\b/g, 'how is'],
  [/\bwhen'?s\b/g, 'when is'],
  [/\bit'?s\b/g, 'it is'],
  [/\bthat'?s\b/g, 'that is'],
  [/\bthere'?s\b/g, 'there is'],
  [/\blet'?s\b/g, 'let us'],
  [/\bi'?m\b/g, 'i am'],
  [/\b(you|they|we)'re\b/g, '$1 are'],
  [/\bcan'?t\b/g, 'can not'],
  [/\bwon'?t\b/g, 'will not'],
  [/\b(do|does|did|is|are|was|were|has|have|could|would|should)n'?t\b/g, '$1 not'],
  [/\b(i|you|we|they|he|she)'(ll|ve|d)\b/g, '$1'],
  // short Malay
  [/\b(x|tak|tk|xde|takde)\b(?=\s+[a-z])/g, 'tidak'],
  [/\b(sy|sya)\b/g, 'saya'],
  [/\b(ape|apakah|apa kah)\b/g, 'apa'],
  [/\b(knp|knapa|npa|asal|napa|pasal apa)\b/g, 'kenapa'],
  [/\b(mengapa|kenapakah)\b/g, 'kenapa'],
  [/\b(mcm ?mana|macam ?mana|mcmne|camne|cemana|bagaimanakah)\b/g, 'bagaimana'],
  [/\b(yg)\b/g, 'yang'],
  [/\b(dgn)\b/g, 'dengan'],
  [/\b(awk|kau|ko)\b/g, 'awak'],
  [/\b(nk|mau)\b/g, 'nak'],
  [/\b(berape|brapa|brp)\b/g, 'berapa'],
  [/\b(bile|bilakah)\b/g, 'bila'],
  [/\b(kat mana|dkt mana|dekat mana|di manakah|dimana|mane)\b/g, 'di mana'],
];

/** small letters, no signs, short forms written out */
export function plain(text: string): string {
  let s = String(text ?? '')
    .toLowerCase()
    .replace(/[’‘`´]/g, "'")
    .replace(/[？?！!。，、；;：:"“”()[\]{}<>~…]/g, ' ')
    .replace(/(\d),(\d{3})\b/g, '$1$2')
    .replace(/[,.](?!\d)/g, ' ')
    .replace(/([a-z])\1{2,}/g, '$1');
  for (const [a, b] of SHORT) s = s.replace(a, b);
  return s.replace(/'/g, ' ').replace(/\s+/g, ' ').trim();
}

const MALAY = new Set(
  'apa kenapa bagaimana siapa bila mana berapa saya awak kamu aku tidak boleh nak ini itu yang dan dengan untuk ialah adalah ada jom cerita haiwan warna nombor tolong ajar eja lawan tambah campur tolak darab bahagi hari esok semalam bulan bintang matahari hujan langit laut kucing anjing ikan burung gajah harimau makan minum tidur suka sayang takut sedih marah gembira penat kawan cikgu ibu bapa mak ayah abang kakak adik terima kasih selamat pagi petang malam hai helo dalam bahasa inggeris melayu cina maksud perkataan mula huruf besar kecil banyak sedikit lagi satu dua tiga empat lima enam tujuh lapan sembilan sepuluh puluh belas ratus sama lebih sebelum selepas antara gelap panas sejuk manusia bumi planet pokok bunga daun gigi mata telinga hidung tangan kaki perut sekolah rumah buat jadi mati hidup tinggal bunyi anak teka teki lawak kira kali ganda separuh genap ganjil'.split(
    ' ',
  ),
);
const ENGLISH = new Set(
  'what why how who where when which is are am do does did can could the a an you i my me tell say of to in and not it they we he she has have had was were will would should made make from about love like hello hi please thank day want know talk sing play'.split(
    ' ',
  ),
);
/** small everyday words that must not be read as a misspelled animal: "from" is no frog */
export const everyday = (w: string): boolean => ENGLISH.has(w) || MALAY.has(w) || QUIET.has(w) || ASK.has(w);
/** Which language is this? When it could be any, the app's own language. */
export function langOf(text: string, app: L): L {
  if (/\p{Script=Han}/u.test(text)) return 2;
  let ms = 0,
    en = 0;
  for (const w of plain(text).split(' ')) {
    if (MALAY.has(w)) ms++;
    if (ENGLISH.has(w)) en++;
  }
  return ms > en ? 1 : en > ms ? 0 : app === 2 ? 0 : app;
}

/** words that say little by themselves */
const QUIET = new Set(
  'a an the is are am was were be been do does did can could will would should has have had of to in on at for with and or so it its this that these those there they them their we our you your i my me he she his her please pip tell say know want about some any very really just up out as by from if then than when into over under more much not no go get got give let us one thing things yang ini itu dan dengan untuk di ke dari pada ialah adalah ada saya awak kamu aku kami kita dia mereka tolong boleh nak mahu tidak tak lah kah pun juga sangat lagi jadi buat ya sahaja saja oleh atau kalau bila dalam cakap tahu tentang cerita beritahu'.split(
    ' ',
  ),
);
/** what kind of question it is; worth a little, so that "why do cats purr" and "what do cats eat" stay apart */
const ASK = new Set('what why how who where when which many big long far kenapa apa bagaimana siapa mana bila berapa'.split(' '));

/** bring forms of a word together: cats and cat, bintang-bintang and bintang */
export function stem(w: string): string {
  const same = /^(.+)-\1$/.exec(w);
  if (same) w = same[1]!;
  const odd = ODD[w];
  if (odd) return odd;
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.length > 4 && /(ches|shes|sses|xes|zes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith('s') && !/(ss|us|is|as)$/.test(w)) w = w.slice(0, -1);
  if (w.length > 5 && w.endsWith('ing')) {
    const b = w.slice(0, -3);
    return /([^aeiou])\1$/.test(b) && !/(ll|ss)$/.test(b) ? b.slice(0, -1) : b;
  }
  if (w.length > 6 && /(nya|lah|kah)$/.test(w)) return w.slice(0, -3);
  return w;
}
const ODD: Record<string, string> = {
  teeth: 'tooth', feet: 'foot', mice: 'mouse', geese: 'goose', children: 'child', people: 'person', leaves: 'leaf', wolves: 'wolf', knives: 'knife', fell: 'fall', fallen: 'fall', flew: 'fly',
  flies: 'fly', flying: 'fly', died: 'die', dying: 'die', dead: 'die', dies: 'die', made: 'make', making: 'make', grew: 'grow', slept: 'sleep', ate: 'eat', eating: 'eat', broke: 'break', broken: 'break', hurts: 'hurt', shy: 'shy',
  breath: 'breathe', breathing: 'breathe', poop: 'poo', pooping: 'poo', pee: 'wee', peeing: 'wee', mom: 'mum', mommy: 'mum', mummy: 'mum', daddy: 'dad', bunny: 'rabbit', kitty: 'cat', kitten: 'kitten', puppy: 'puppy', doggy: 'dog', tummies: 'tummy', stomach: 'tummy', belly: 'tummy',
  plane: 'aeroplane', planes: 'aeroplane', airplane: 'aeroplane', airplanes: 'aeroplane', dinos: 'dinosaur', dino: 'dinosaur', trex: 'dinosaur', tv: 'television', ladybug: 'ladybird', bugs: 'insect', bug: 'insect', scary: 'scared', afraid: 'scared', frightened: 'scared', mad: 'angry', cross: 'angry', furious: 'angry',
  tahi: 'poo', kencing: 'wee', kapal: 'kapal', binatang: 'haiwan', mentari: 'matahari', bisikel: 'basikal',
}; // prettier-ignore

/* Chinese has no spaces. Question words and small words are taken out first; what is left is compared two signs at a time */
const ZH_ASK: [RegExp, string][] = [
  [/为什么|为何|怎么会|干嘛|干吗/g, ' ?why '],
  [/怎么样|怎么|怎样|如何/g, ' ?how '],
  [/是什么|什么|啥/g, ' ?what '],
  [/在哪里|在哪儿|在哪|哪里|哪儿/g, ' ?where '],
  [/多少|几(?=[个只条颗岁天位种座次块])/g, ' ?many '],
  [/谁/g, ' ?who '],
  [/我们|咱们|你们|他们|她们|它们|人们|大家/g, ' '],
  [
    /可以|能不能|会不会|是不是|有没有|告诉我|告诉|知道|觉得|一个|这个|那个|这些|那些|一下|一点|时候|因为|所以|但是|可是|非常|真的|特别/g,
    ' ',
  ],
  [
    /会(?![议合])|能(?![量够])|太(?![阳空极])|好(?![朋看吃玩处听])|有(?![趣名])|要(?![求])|是|的|了|吗|呢|啊|呀|吧|嘛|哦|很|都(?!市)|也|还|就|在|把|被|和|跟|与|请|这|那|她|他|它/g,
    ' ',
  ],
];
/** pieces of a sentence that can be compared */
export function pieces(text: string, l: L): string[] {
  let s = plain(text);
  if (l === 2 || /\p{Script=Han}/u.test(s)) {
    const out: string[] = [];
    for (const [a, b] of ZH_ASK) s = s.replace(a, b);
    // "I" and "you" say who it is about, and little more
    s = s.replace(/[我你]/g, ' $& ');
    for (const run of s.match(/\?[a-z]+|\p{Script=Han}+|[a-z0-9]+/gu) ?? []) {
      if (!/\p{Script=Han}/u.test(run)) out.push(run.startsWith('?') ? run : stem(run));
      else {
        // the single signs count a little too: 船 and 轮船 are both about a ship
        for (const c of run) out.push('·' + c);
        if (run.length === 1) out.push(run);
        else for (let i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2));
      }
    }
    return out;
  }
  return s.split(' ').filter(Boolean).map(stem);
}
const ZH_QUIET = new Set('我 你 说 去 来 想 不 没 做 人 用 到 从 对 给 让 叫 看 上 下 大 小 多'.split(' '));
export const weightOf = (piece: string): number =>
  piece.startsWith('·')
    ? ZH_QUIET.has(piece[1]!)
      ? 0.06
      : 0.25
    : piece.startsWith('?') || ASK.has(piece)
      ? 0.3
      : piece === '我' || piece === '你'
        ? 0.12
        : ZH_QUIET.has(piece)
          ? 0.35
          : QUIET.has(piece)
            ? 0.1
            : 1;

/** letters that have to change to get from one word to the other; stops counting above 2 */
export function apart(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;
  let before = Array.from({ length: b.length + 1 }, (_, i) => i),
    last: number[] = [];
  for (let i = 1; i <= a.length; i++) {
    const now = [i];
    let low = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(before[j]! + 1, now[j - 1]! + 1, before[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
      // two letters the wrong way round is one mistake
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, last[j - 2]! + 1);
      now.push(v);
      low = Math.min(low, v);
    }
    if (low > 2) return 3;
    last = before;
    before = now;
  }
  return before[b.length]!;
}
/** how a word sounds, without its vowels: dinasor and dinosaur are both dnsr */
const bones = (w: string): string =>
  w
    .replace(/ph/g, 'f')
    .replace(/ck|c|q/g, 'k')
    .replace(/z/g, 's')
    .replace(/[aeiouyhw]/g, '')
    .replace(/(.)\1+/g, '$1');

/** The word a child most likely meant, out of the words Pip knows. */
export function meant(w: string, known: Iterable<string>): string | null {
  if (w.length < 4) return null;
  const room = w.length < 7 ? 1 : 2,
    mine = bones(w);
  let best: string | null = null,
    by = 3;
  for (const k of known) {
    if (k.length < 3 || Math.abs(k.length - w.length) > 2) continue;
    let d = apart(w, k);
    if (d > 1 && mine.length > 2 && k[0] === w[0] && bones(k) === mine) d = 1;
    d += k[0] === w[0] ? 0 : 0.6;
    if (d <= room && d < by) {
      by = d;
      best = k;
    }
  }
  return best;
}
