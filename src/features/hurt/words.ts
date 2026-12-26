/* Does a child say that something or somebody hurts them? Three languages, short sentences, wobbly spelling.
   Pure logic: nothing is stored and nothing is sent from here.
   When the words point at somebody at home, `who` is "home", and then the family is never told by itself (see tell.ts). */
import { plain } from '../pip/text';

export type Part = 'head' | 'eye' | 'ear' | 'tooth' | 'throat' | 'chest' | 'tummy' | 'back' | 'arm' | 'leg';
/** home: a parent or a parent's partner. relative: may or may not live there. child: also a brother or a sister. outside: a grown-up who is not family */
export type Who = 'home' | 'relative' | 'child' | 'outside' | 'unknown';
export interface Told {
  kind: 'person' | 'pain';
  who?: Who;
  part?: Part;
  /** somebody should come at once */
  urgent?: boolean;
  /** a question or something small: nothing is sent by itself, the child may choose to */
  soft?: boolean;
  /** it is somebody else who needs help, for example a little brother who swallowed something */
  other?: boolean;
}

/* ---------- words ---------- */
const PARTS: Record<Part, string> = {
  head: 'head|hed|forehead|face|cheek|chin|nose|kepala|dahi|muka|hidung|pipi',
  eye: 'eyes?|mata',
  ear: 'ears?|telinga',
  tooth: 'tooth|teeth|tooths|gums?|mouth|lips?|tongue|gigi|gusi|mulut|bibir|lidah',
  throat: 'throat|neck|tekak|leher',
  chest: 'chest|dada',
  tummy: 'tummy|tumy|tummi|tumi|stomach|belly|perut',
  back: 'back|shoulders?|belakang|bahu|pinggang',
  arm: 'arms?|hands?|fingers?|thumbs?|wrists?|elbows?|tangan|jari|lengan|siku|pergelangan',
  leg: 'legs?|knees?|foot|feet|toes?|ankles?|heels?|kaki|lutut|paha|betis|tumit',
};
const PART = Object.values(PARTS).join('|');
const partOf = (w: string | undefined): Part | undefined =>
  w ? (Object.keys(PARTS) as Part[]).find(k => new RegExp(`^(?:${PARTS[k]})$`).test(w)) : undefined;

const PARENT =
    'mum|mom|mama|mamma|mummy|mommy|mami|mother|dad|daddy|dada|papa|pa|father|parents?|ibu|mak|emak|umi|ummi|ayah|bapa|bapak|abah|baba|walid|abi|abuya',
  PARTNER = 'step ?(?:mum|mom|mother|dad|father|parent)|(?:ibu|mak|ayah|bapa|abah) tiri',
  RELATIVE =
    'grandma|granny|grandmother|nana|grandpa|grandad|granddad|grandfather|uncle|aunt|aunty|auntie|nenek|opah|atuk|tok|datuk|pak ?cik|mak ?cik|paksu|maksu|paklong|maklong|bapa saudara|ibu saudara',
  CHILD =
    'brother|sister|cousin|friends?|classmates?|boys?|girls?|kids?|child|children|bully|bullies|student|students|abang|kakak|kak|adik|sepupu|kawan|kawan-kawan|rakan|budak|budak-budak|pelajar|murid',
  OUTSIDE =
    'teacher|techer|teachr|teecher|headmaster|principal|driver|coach|tutor|therapist|neighbour|neighbor|nanny|maid|helper|babysitter|sitter|caretaker|cleaner|barber|guard|stranger|man|men|lady|woman|pastor|priest|sir|madam|mr|mrs|ms|miss|cikgu|guru|ustaz|ustazah|terapis|pemandu|jurulatih|jiran|bibik|pembantu|pengasuh|orang gaji|orang asing|pengawal|lelaki|perempuan|makcik kantin',
  // "uncle bas" and "abang van" are drivers, not family
  SERVICE =
    '(?:abang|kakak|kak|pak ?cik|mak ?cik|uncle|auntie|aunty) (?:van|bas|bus|grab|teksi|guard|kantin|canteen|kedai)|(?:bus|van|grab|canteen|shop) (?:uncle|auntie|aunty)',
  MEDICAL = 'doctor|nurse|dentist|doktor|jururawat|misi',
  SOMEBODY =
    'he|she|they|someone|somebody|sombody|sumbody|somone|sumone|people|anyone|anybody|dia|dorang|diorang|mereka|orang|seseorang|orang tu|orang itu',
  ANIMAL =
    'dog|puppy|cat|kitten|snake|monkey|bee|wasp|hornet|spider|ants?|rat|mouse|hamster|rabbit|bird|horse|centipede|scorpion|jellyfish|crab|fish|duck|goose|turtle|lizard|caterpillar|leech|cow|goat|parrot|anjing|kucing|ular|monyet|kera|lebah|tebuan|lipan|semut|labah-labah|tikus|hamster|arnab|burung|kuda|ayam|kala jengking|obor-obor|ketam|ikan|itik|angsa|cicak|biawak|ulat|pacat|lintah|lembu|kambing',
  THING =
    'it|ball|door|window|car|van|bus|lorry|truck|motorbike|motorcycle|bike|bicycle|scooter|swing|slide|chair|table|desk|stone|rock|book|stick|branch|cupboard|drawer|shelf|fan|gate|bola|pintu|tingkap|kereta|bas|lori|motosikal|motor|basikal|buaian|kerusi|meja|batu|buku|kayu|dahan|almari|laci|kipas|pagar';
/** more things that can hurt; any other word before "hit me" is taken for a name */
const LIFELESS =
  /\b(?:noises?|sounds?|music|lights?|lamp|sun|heat|cold|wind|rain|water|sea|sand|smoke|fire|soup|food|chill?i|shoes?|socks?|clothes|shirt|belt|mask|glasses|braces|comb|brush|needle|injection|vaccine|soap|shampoo|medicine|toys?|blocks?|lego|glass|knife|scissors|pencil|paper|that|this|bunyi|cahaya|lampu|kasut|baju|angin|hujan|api|air|jarum|suntikan|pisau|gunting|kaca|sabun|ubat|mainan)\b/;
/** too small to call anybody for */
const MINOR = /\b(?:mosquito(?:e?s)?|fly|flies|nyamuk|lalat)\b/;
const GRAVE =
  /\b(?:snake|scorpion|centipede|jellyfish|hornet|ular|lipan|tebuan|kala jengking|obor-obor|car|van|bus|lorry|truck|motorbike|motorcycle|kereta|bas|lori|motosikal|motor)\b/;

const HIT =
    'hit|hits|hitt?ing|hitt?ed|beats?|beaten|beating|kick(?:s|ed|ing)?|kik(?:s|ed)?|punch(?:es|ed|ing)?|slap(?:s|ped|ping)?|smack(?:s|ed|ing)?|spank(?:s|ed|ing)?|whack(?:s|ed|ing)?|whip(?:s|ped|ping)?|pinch(?:es|ed|ing)?|bites?|bit|bitten|biting|scratch(?:es|ed|ing)?|bull(?:y|ies|ied|ying)|bullyed|buly|hurts?|hurting|hurted|chok(?:es?|ed|ing)|strangl(?:es?|ed|ing)|can(?:es?|ed|ing)|attack(?:s|ed|ing)?|abus(?:es?|ed|ing)|stab(?:s|bed)?|threaten(?:s|ed|ing)?|push(?:es|ed|ing)?|shov(?:es?|ed|ing)|shak(?:es?|ing)|shook|kills?|burn(?:s|ed|t|ing)?|' +
    'pukul|memukul|tumbuk|menumbuk|tendang|menendang|sepak|menyepak|tampar|menampar|lempang|tempeleng|cubit|mencubit|gigit|menggigit|tolak|menolak|rotan|merotan|sebat|menyebat|cekik|mencekik|cakar|mencakar|buli|membuli|sakiti|menyakiti|sakitkan|menyakitkan|cederakan|mencederakan|dera|mendera|belasah|membelasah|raba|meraba|rogol|merogol|ugut|mengugut|ikat|mengikat|kurung|mengurung|bunuh',
  TOUCH = 'touch(?:es|ed|ing)?|grab(?:s|bed|bing)?|sentuh|menyentuh',
  KISS = 'kiss(?:es|ed|ing)?|lick(?:s|ed|ing)?|cium|mencium|jilat',
  FEEL = `${TOUCH}|${KISS}|rub(?:s|bed|bing)?|grop(?:es?|ed|ing)|look(?:s|ed|ing)? at|pegang|memegang|usap|tengok`,
  ME = 'me|us|saya|sy|aku|kami',
  PRIVATE =
    'privates?|private parts?|penis|willy|pee ?pee|wee ?wee|vagina|vulva|bum|bottom|butt|backside|boobs?|breasts?|between my legs|down there|under my (?:clothes|shirt|pants|skirt|dress|underwear)|underwear|panties|kemaluan|bahagian sulit|alat sulit|punggung|buntut|pantat|bawah baju|seluar dalam';

const re = (s: string, f = ''): RegExp => new RegExp(`\\b(?:${s})\\b`, f);
const R = {
  home: re(`${PARENT}|${PARTNER}`),
  partner: re(PARTNER),
  relative: re(RELATIVE),
  child: re(CHILD),
  outside: re(`${SERVICE}|${OUTSIDE}`),
  medical: re(MEDICAL),
  somebody: re(SOMEBODY),
  animal: re(ANIMAL),
  thing: re(THING),
};
const PEOPLE = `${SERVICE}|${PARTNER}|${PARENT}|${RELATIVE}|${CHILD}|${OUTSIDE}|${MEDICAL}|${SOMEBODY}`;

const NOT_REAL =
  /\b(?:in|on) (?:the |a |my |this )?(?:game|story|movie|film|cartoon|book|dream|video)\b|\b(?:minecraft|roblox|fortnite|mario|pokemon|dalam (?:permainan|cerita|mimpi|filem|kartun|game|buku)|bermimpi)\b/;
/** who only does it in stories */
const TALES =
  /\b(?:zombies?|monsters?|dragons?|dinosaurs?|ghosts?|giants?|wolf|wolves|lions?|tigers?|sharks?|crocodiles?|bears?|elephants?|foxe?s?|witch|pirates?|robots?|aliens?|raksasa|hantu|singa|harimau|jerung|buaya|beruang|gajah|serigala|naga|robot)\b/;
const QUESTION =
  /^(?:why|how|what|when|where|who|which|does|do|did|is|are|can|could|will|would|should|kenapa|bagaimana|apa|adakah|bila|siapa)\b/;
const WHAT_TO_DO = /\b(?:what|how|apa|bagaimana|macam mana)\b/;

/** the more careful one counts when the words name several people */
const ORDER: Who[] = ['home', 'relative', 'unknown', 'outside', 'child'];
const careful = (list: Who[]): Who | undefined => ORDER.find(w => list.includes(w));

/** sentences and parts of sentences, in small letters and with short forms written out */
const clauses = (text: string): string[] =>
  text
    .split(/[.!?;,\n。！？；，、]+/)
    .map(x =>
      plain(x)
        .replace(/\b(?:hrts?|herts?|hertz|hurtz|hurst)\b/g, 'hurts')
        .replace(/\b(?:toof|tuth|toth)\b/g, 'tooth'),
    )
    .filter(Boolean);

type Subject = Who | 'thing' | 'animal' | 'me' | 'you' | 'medical' | 'parent' | null;
const kindOf = (w: string): Exclude<Subject, 'me' | 'you' | null> | null =>
  R.partner.test(w)
    ? 'home'
    : R.home.test(w)
      ? 'parent'
      : R.medical.test(w)
        ? 'medical'
        : R.outside.test(w)
          ? 'outside'
          : R.relative.test(w)
            ? 'relative'
            : R.child.test(w)
              ? 'child'
              : R.somebody.test(w)
                ? 'unknown'
                : R.animal.test(w)
                  ? 'animal'
                  : R.thing.test(w)
                    ? 'thing'
                    : null;

/** Who did it: the last one named before the verb. `before` is what was said earlier, for "he" and "she". */
interface By {
  list: Subject[];
  /** it says that it did not happen */
  no: boolean;
}
const NEVER = /\b(?:nobody|no one|noone|never|not|without|tidak|bukan|tiada|belum)\b/;
const GOES_ON = /\bnot stop\b|\btidak berhenti\b/;
const WORDS = new RegExp(`\\b(?:${PEOPLE}|${ANIMAL}|${THING}|i|you|awak|kamu)\\b`, 'g');
const WOMEN =
    /^(?:mum|mom|mama|mamma|mummy|mommy|mami|mother|grandma|granny|grandmother|nana|aunt|aunty|auntie|sister|girls?|lady|woman|nanny|maid|miss|mrs|ms|madam)$/,
  MEN = /^(?:dad|daddy|dada|papa|pa|father|grandpa|grandad|granddad|grandfather|uncle|brother|boys?|man|men|sir|mr)$/;
const NAMED = new RegExp(`\\b(?:${SERVICE}|${PARTNER}|${PARENT}|${RELATIVE}|${CHILD}|${OUTSIDE})\\b`, 'g');
function subjects(head: string, before: string): By {
  const all = [...head.matchAll(WORDS)],
    last = all[all.length - 1],
    no = (gap: string): boolean => NEVER.test(gap) && !GOES_ON.test(gap);
  if (!last) {
    // a name, or a word we do not know: "Ali hit me"
    const rest = head
      .replace(/\b(?:and|then|so|but|because|also|just|always|keeps?|the|a|an|my|dan|lalu|tadi|selalu|asyik)\b/g, ' ')
      .trim();
    if (MINOR.test(rest) || TALES.test(rest)) return { list: [], no: false };
    return { list: rest ? [LIFELESS.test(rest) ? 'thing' : 'unknown'] : [], no: no(head) };
  }
  const w = last[0],
    after = head.slice(last.index + w.length),
    ahead = head.slice(0, last.index),
    never = no(after) || /\b(?:tidak ada|tiada|bukan) $/.test(ahead),
    by = (...list: Subject[]): By => ({ list, no: never });
  if (TALES.test(after) || MINOR.test(after)) return by();
  if (w === 'i') return by('me');
  if (/^(?:you|awak|kamu)$/.test(w)) return by('you');
  if (/\b(?:mum|mom|mummy|mother|dad|daddy|father)s? (?:s )?(?:new )?(?:boyfriend|girlfriend)\b/.test(head)) return by('home');
  let k: Subject = kindOf(w);
  const prev = all[all.length - 2];
  if (prev) {
    const p = kindOf(prev[0]),
      gap = head.slice(prev.index + prev[0].length, last.index);
    // English: "my friend's dad", "mum's boyfriend"
    if (/^ s(?: \w+)? $/.test(gap)) {
      if (k === 'parent') k = p === 'parent' ? 'relative' : 'outside';
      else if (p === 'parent') k = 'relative';
    }
    // "pemandu bas" is the driver
    else if (gap === ' ' && k === 'thing' && p && p !== 'thing') k = p;
    // Malay puts the owner behind: "kawan ayah", "ayah kawan saya"
    else if (gap === ' ' && p && k !== p && !/^(?:he|she|they|some\w+|people)$/.test(w)) {
      if (p === 'parent') k = 'outside';
      else if (k === 'parent') k = 'relative';
      else if (k === 'unknown') k = p;
    }
    // "my dad and my friend"
    else if (/^ (?:and|dan)(?: \w+)? $/.test(gap)) return by(k, p);
  }
  if (/^(?:he|she|they|dia|mereka|dorang|diorang)$/.test(w)) {
    // "my dad is angry, he hit me"
    const not = w === 'he' ? WOMEN : w === 'she' ? MEN : null,
      said = `${before} ${ahead}`.replace(
        /\b(?:told|tell|asked|ask|said to|beritahu|bagi ?tau|cakap (?:dengan|kat|pada)) (?:my )?\w+/g,
        ' ',
      ),
      earlier = [...said.matchAll(NAMED)].map(x => x[0]).filter(x => !not?.test(x));
    if (earlier.length) return by(kindOf(earlier[earlier.length - 1]!));
  }
  return by(k);
}

function byPerson(list: string[]): Told | null {
  const found: { who: Who; soft?: boolean }[] = [];
  let hurtBy: 'thing' | null = null,
    before = '';
  for (const s of list) {
    const maybe = /\b(?:if|when|whenever|kalau|jika|sekiranya|apabila|bila)\b/,
      add = (subject: Subject[], head: string, how: 'hit' | 'bully' | 'touch' | 'kiss' | 'private' | 'secret'): void => {
        const list = subject.map((k): Who | null => {
          if (!k || k === 'me' || k === 'you') return null;
          if (k === 'thing' || k === 'animal') {
            hurtBy = 'thing';
            return null;
          }
          if (k === 'medical')
            return how === 'private' || how === 'secret'
              ? null
              : /\b(?:will|would|going to|does|do|might|nak|akan)\b/.test(head) || !/^(?:hit|bully)$/.test(how)
                ? null
                : 'outside';
          if (k === 'parent') return how === 'touch' || how === 'kiss' || how === 'secret' ? null : 'home';
          if (k === 'child' && (how === 'touch' || how === 'kiss' || how === 'secret')) return null;
          if (k === 'relative' && how === 'kiss') return null;
          return k;
        });
        // a parent among them: the others do not change that
        const who = careful(list.filter((x): x is Who => !!x));
        // "they bully me" is what other children do
        if (who) found.push({ who: who === 'unknown' && how === 'bully' ? 'child' : who, soft: maybe.test(head) && WHAT_TO_DO.test(s) });
      };

    /* somebody hits me, or a part of me */
    const direct = new RegExp(
      `\\b(${HIT}|${FEEL}|pull(?:s|ed|ing)?|tarik|menarik)(?: (?:on|up|at))? (?:(${ME})\\b|my (?:left |right |poor |little )?(${PART}|hair|${PRIVATE})\\b|(${PART}|rambut|${PRIVATE}) (?:saya|aku|sy|kami)\\b)`,
      'g',
    );
    let from = 0;
    for (const m of s.matchAll(direct)) {
      const head = s.slice(from, m.index).trim(),
        rest = s.slice(m.index + m[0].length),
        verb = m[1]!,
        what = m[3] ?? m[4];
      from = m.index + m[0].length;
      const pulls = /^(?:pull|tarik|menarik)/.test(verb),
        feels = re(FEEL).test(verb);
      if (pulls && !/^(?:hair|ears?|rambut|telinga)$/.test(what ?? '')) continue;
      const own = !!what && re(PRIVATE).test(what);
      if (feels && what && !own && !(re(KISS).test(verb) && /^(?:mouth|lips?|mulut|bibir)$/.test(what))) continue;
      if (feels && !what && !re(`${TOUCH}|${KISS}`).test(verb)) continue;
      if (/\bfeelings?\b/.test(rest.slice(0, 12))) continue;
      // playing: "beat me at chess", "pushes me on the swing"
      if (/^beat/.test(verb) && /^ (?:at|in|to|again in|by)\b(?! (?:the )?(?:school|class|home|toilet|car|room|my|head|face))/.test(rest))
        continue;
      if (
        /^(?:push|tolak|menolak)/.test(verb) &&
        /\b(?:swing|slide|trolley|bike|pram|cart|buaian|basikal|troli|kereta mainan)\b/.test(s) &&
        !/^ (?:off|down|from|into)\b/.test(rest)
      )
        continue;
      // waking somebody up
      if (/^sh(?:ak|ook)/.test(verb) && /\b(?:awake|wake|hands?)\b/.test(rest)) continue;
      if (/^hit$/.test(verb) && /^ (?:with|up)\b/.test(rest) && !head) continue;
      if (/\b(?:by accident|by mistake|accidentally|tidak sengaja|tersilap)\b/.test(s)) {
        hurtBy = 'thing';
        continue;
      }
      if (/(?:^|\b(?:please|and|tolong) )(?:stop|do not|jangan)$/.test(head)) {
        found.push({ who: 'unknown' });
        continue;
      }
      const by = subjects(head, before);
      if (by.no || (!by.list.length && head)) continue;
      if (
        !head &&
        !/^(?:hits|hitting|beats|kicks|kicked|punch(?:es|ed)|slaps|slapped|pushes|pushed|pukul|tumbuk|tendang|tampar|cubit)$/.test(verb)
      )
        continue;
      const mouth = re(KISS).test(verb) && /\b(?:mouth|lips?|mulut|bibir)\b/.test(`${what ?? ''} ${rest}`);
      add(
        head ? by.list : ['unknown'],
        head,
        own || mouth ? 'private' : re(KISS).test(verb) ? 'kiss' : feels ? 'touch' : /^(?:mem)?bul/.test(verb) ? 'bully' : 'hit',
      );
    }

    /* it is done to me: "I get bullied", "saya kena pukul" */
    const DONE =
      'hit|beaten|beat|bullied|bullyed|kicked|punched|slapped|smacked|spanked|pushed|pinched|bitten|scratched|choked|caned|abused|touched|attacked|whipped|stabbed|hurt|burned|burnt|tied up|locked up|locked in';
    for (const m of s.matchAll(
      new RegExp(
        `\\b(?:i|we) (?:\\w+ )?(?:am|was|were|got|get|been|getting|have been|being)(?: (?:being|always|often|getting))?(?: (?:so|very|badly))? (${DONE})\\b(?: up)?(?: (?:at|in|on|with|again|every)(?: (?!by )\\w+){0,3})?(?: by (.+))?`,
        'g',
      ),
    )) {
      const by = m[2]?.trim(),
        k = by ? kindOf(by.split(' ').slice(0, 4).join(' ')) : null;
      if (NEVER.test(m[0])) continue;
      if (by && (k === 'thing' || k === 'animal' || !k)) {
        hurtBy = 'thing';
        continue;
      }
      if (m[1] === 'hurt' && !by) continue;
      add([k ?? 'unknown'], s.slice(0, m.index), /^bull/.test(m[1]!) ? 'bully' : 'hit');
    }
    const DIPS =
      'pukul|tumbuk|tendang|sepak|tampar|lempang|cubit|gigit|tolak|rotan|sebat|cekik|cakar|buli|sakiti|cederakan|dera|belasah|raba|rogol|ugut|ikat|kurung|sentuh|hentam';
    for (const m of s.matchAll(
      new RegExp(
        `\\b(?:(?:saya|sy|aku|kami) )?(?:(?:selalu|sering|asyik|pernah|baru|telah|sudah|tadi|hari-hari|hari hari) )?(?:kena |di)(${DIPS})\\b(?: (?:di|kat|dekat) \\w+)?(?: (?:oleh|dengan|dek|sama|kat) (.+))?`,
        'g',
      ),
    )) {
      const head = s.slice(Math.max(0, m.index - 24), m.index),
        by = m[2]?.trim(),
        k = by
          ? kindOf(by.split(' ').slice(0, 3).join(' '))
          : kindOf(
              s
                .slice(m.index + m[0].length)
                .trim()
                .split(' ')
                .slice(0, 2)
                .join(' '),
            );
      // somebody else is hit: "kawan dipukul", "kawan saya kena pukul"
      if (!/^(?:saya|sy|aku|kami)\b/.test(m[0]) && /\b(?!saya\b|aku\b)\w+ $/.test(head)) continue;
      if (new RegExp(`\\b(?:${PEOPLE}) $`).test(head)) {
        if (k === 'parent' || k === 'home') found.push({ who: 'home' });
        continue;
      }
      if (NEVER.test(head)) continue;
      if (k === 'thing' || k === 'animal') {
        hurtBy = 'thing';
        continue;
      }
      add([k ?? 'unknown'], head, m[1] === 'sentuh' ? 'touch' : m[1] === 'buli' ? 'bully' : 'hit');
    }

    /* touching, undressing, pictures and secrets */
    const him = (at: number): Subject[] => {
      const by = subjects(s.slice(0, at).trim(), before).list;
      return !by.length || by[0] === 'me' ? ['unknown'] : by;
    };
    for (const p of [
      new RegExp(
        `\\b(?:show(?:s|ed)?|puts?|tunjuk(?:kan)?|menunjukkan)\\b.*\\b(?:(?:his|her|their) (?:${PRIVATE}|dick|cock)|(?:kemaluan|alat sulit|bahagian sulit|zakar)(?: dia|nya)?)\\b`,
      ),
      /\b(?:made|makes?|told|tells?|asked|asks?|wants?|wanted|force[sd]?) (?:me|us)(?: to)? (?:take off|undress|remove my|touch (?:him|her|his|it)|kiss (?:him|her|his)|lick|be naked|get naked|sit on his)\b/,
      /\b(?:took|takes|pulled|pulls) (?:off|down) my (?:clothes|pants|trousers|shirt|underwear|dress|skirt|shorts)\b/,
      /\b(?:suruh|paksa|minta|ajak) (?:saya|aku|sy)(?: untuk)? (?:buka|tanggal|tanggalkan|membuka|menanggalkan) (?:baju|seluar|pakaian)\b|\b(?:buka|tanggalkan) (?:baju|seluar|pakaian) saya\b/,
      /\b(?:photos?|pictures?|videos?|pics?) of (?:me|us)\b.*\b(?:naked|no clothes|without (?:my )?clothes|in the (?:shower|bath|bathroom|toilet))\b|\bgambar saya\b.*\b(?:bogel|mandi|tanpa baju|tanpa seluar)\b/,
      /\b(?:shows?|showed|made|makes|sent|sends) (?:me|us)(?: watch| see| look at)? (?:bad|dirty|naked|sexy|rude|adult) (?:videos?|pictures?|photos?|movies?)\b/,
    ]) {
      const m = p.exec(s);
      if (!m) continue;
      const by = him(m.index);
      // getting ready for a bath
      if (by[0] !== 'parent' && by[0] !== 'medical') add(by, s.slice(0, m.index), 'private');
    }
    const secret =
      /\b(?:said|says|told|tells|tell me|asked me)\b.*(?:\b(?:is|keep) (?:it |this )?(?:a |our )?(?:big )?secret\b|\bsecret touch\b|\b(?:not to tell|do not tell|not tell|never tell)\b)|\b(?:kata|cakap|suruh|pesan)\b.*\b(?:rahsia|jangan (?:beri ?tahu|bagi ?tahu|bagi ?tau|cerita|cakap))\b/.exec(
        s,
      );
    if (secret && !/\b(?:surprise|birthday|present|gift|party|hadiah|hari jadi|kejutan)\b/.test(s)) {
      const by = subjects(s.slice(0, secret.index).trim(), before).list;
      if (by[0] && by[0] !== 'me') add(by, '', 'secret');
    }
    /* thrown at, locked in, tied */
    const rough =
      /\b(?:throws?|threw|thrown|throwing) (?!(?:the |a |my )?(?:ball|frisbee|paper|confetti|water|snow\w*|balloon|toy|kiss\w*|party))(?:\w+ ){1,3}at (?:me|us)\b|\b(?:locks?|locked|locking|shuts?) (?:me|us) (?:in|up|inside|out|outside)\b|\b(?:ties|tied|tying) (?:me|us)\b|\bbaling (?!bola)(?:\w+ )?(?:pada|kepada|ke|kat) (?:saya|aku)\b/.exec(
        s,
      );
    if (rough) {
      const by = subjects(s.slice(0, rough.index).trim(), before);
      if (!by.no) add(by.list, s.slice(0, rough.index), 'hit');
    }

    /* what happens at home to somebody else: "dad hits mum" */
    const other =
      new RegExp(
        `\\b(?:${PARTNER}|${PARENT})\\b (?:(?!and my |dan (?!(?:${HIT}) )|i |you |a |the )\\w+ ){0,4}?(?:${HIT}) (?:my )?(?:${PARENT}|brother|sister|baby|adik|abang|kakak|her|him|us|everyone|everybody)\\b`,
      ).exec(s) ?? new RegExp(`\\b(?:he|she|somebody|someone|dia|${RELATIVE}) (?:\\w+ )?(?:${HIT}) (?:my )?(?:${PARENT})\\b`).exec(s);
    if (other && !NEVER.test(other[0]) && !/\b(?:beats?|beat) (?:him|her|my \w+) (?:at|in)\b/.test(s)) found.push({ who: 'home' });

    /* not safe, or not fed */
    if (/\b(?:i|we) (?:am |are |do )?not (?:feel |feeling )?safe\b|\b(?:saya|aku) (?:tidak|bukan) (?:rasa )?selamat\b/.test(s))
      found.push({ who: /\bhome\b|\brumah\b/.test(s) ? 'home' : 'unknown', soft: true });
    if (
      /\b(?:not|nobody|no one) (?:gives?|let|lets) me (?:any |some )?(?:food|eat)\b(?! (?:sweets?|candy|chocolate|ice|cake|crisps))/.test(s)
    )
      found.push({ who: /\b(?:nanny|maid|teacher|bibik)\b/.test(s) ? 'outside' : 'home', soft: true });
    /* teased, left out, or afraid of somebody at home */
    if (
      /\b(?:laughs?|laughed|laughing) at me\b|\b(?:is|are|was|were) (?:so |very |always )?mean to me\b|\b(?:call|calls|called|calling) me (?:names|stupid|fat|ugly|dumb)\b|\b(?:ejek|ketawakan|gelakkan) saya\b/.test(
        s,
      )
    )
      found.push({ who: 'child', soft: true });
    const fear = new RegExp(
      `\\b(?:scared|afraid|frightened) of (?:my )?(?:${PARTNER}|${PARENT})\\b|\\b(?:scared|afraid) to go home\\b|\\btakut (?:dengan |kepada |pada )?(?:${PARTNER}|${PARENT})\\b|\\btakut (?:nak )?balik rumah\\b`,
    );
    if (/^(?:i|saya|aku|sy)\b/.test(s)) {
      if (fear.test(s)) found.push({ who: 'home', soft: true });
      else if (
        new RegExp(
          `\\b(?:scared|afraid|frightened) of (?:my )?(?:${RELATIVE}|${OUTSIDE})\\b|\\btakut (?:dengan |kepada |pada )?(?:${RELATIVE}|cikgu|bibik)\\b`,
        ).test(s) &&
        !/\bstranger|orang asing\b/.test(s)
      )
        found.push({ who: 'relative', soft: true });
    }
    before += ' ' + s;
  }
  const hard = found.filter(f => !f.soft),
    use = hard.length ? hard : found,
    who = careful(use.map(f => f.who));
  if (who) return use === hard ? { kind: 'person', who } : { kind: 'person', who, soft: true };
  return hurtBy ? { kind: 'pain' } : null;
}

/* ---------- something hurts ---------- */
const ACHE = 'hurts?|hurting|hurted|aches?|aching|sore|bleeding|bleeds?|broken|swollen|burning|burned|burnt|stings?|stinging|painful|stuck';
const SAKIT = 'sakit|luka|berdarah|bengkak|patah|pedih|lebam|terseliuh|melecur|terbakar|terhantuk|tersepit|pening|melepuh';
const OWNER = `${PARENT}|${RELATIVE}|${CHILD}|${OUTSIDE}|${ANIMAL}|dia|mereka|awak|kamu|orang`;

function byItself(list: string[]): Told | null {
  let hit: Told | null = null;
  for (const s of list) {
    const ask = QUESTION.test(s),
      mine = /\b(?:i|my|me|saya|aku|sy)\b/.test(s);
    if (ask && !/^(?:why|kenapa)\b/.test(s)) continue;
    if (ask && !mine) continue;
    if (/\bfeelings?\b|\bsakit (?:hati|jiwa)\b|\bjatuh (?:cinta|hati)\b/.test(s)) continue;
    const set = (part?: Part, urgent = false): void => {
      const n: Told = { kind: 'pain' };
      const p = part ?? hit?.part;
      if (p) n.part = p;
      if (urgent || hit?.urgent) n.urgent = true;
      if (ask && (!hit || hit.soft)) n.soft = true;
      hit = n;
    };
    const no = (m: RegExpExecArray): boolean => NEVER.test(m[0]);
    if (/\bmy heart (?:hurts?|aches?)\b/.test(s)) {
      hit = { kind: 'pain', part: 'chest', soft: true };
      continue;
    }
    let m: RegExpExecArray | null;
    const bad = /\b(?:broke|broken|patah)\b/;

    // somebody else needs help at once
    const them = new RegExp(
      `\\b(?:${PARENT}|${RELATIVE}|${CHILD}|baby|he|she|dia)\\b(?: saya)?(?: (?!i |saya )\\w+){0,3}? (?:swallowed|is choking|choked|can not breathe|is not breathing|does not breathe|will not wake up|does not wake up|not waking up|fainted|collapsed|is unconscious|tertelan|tercekik|pengsan|tidak bernafas|tidak bangun-bangun|is bleeding (?:a lot|so much|very much))\\b`,
    ).exec(s);
    if (them && !ask) return { kind: 'pain', urgent: true, other: true };
    if (
      new RegExp(
        `^(?:my )?(?:${PARENT}|${RELATIVE}|${CHILD}|baby|someone|somebody) (?:is |got |fell and is )(?:hurt|injured|bleeding)$`,
      ).test(s)
    )
      return { kind: 'pain', soft: true, other: true };
    // breath, choking, things that were swallowed, a lot of blood
    if (
      /\b(?:can not|could not|can hardly|hard to|cannot) (?:\w+ )?breathe?\b|\b(?:tidak|susah|sukar|payah)(?: (?:boleh|dapat|nak|untuk|mahu))* (?:ber)?nafas\b|\bsesak nafas\b|\bsemput\b/.test(
        s,
      )
    )
      set('chest', true);
    if (/\bi am choking\b|\bstuck in my throat\b|\b(?:saya|aku) (?:ter)?cekik\b|\btercekik\b/.test(s)) set('throat', true);
    if (
      /\bi (?:\w+ )?(?:swallowed|swallow) (?!(?:my |the |some |a |an )?(?:food|rice|water|air|spit|saliva|milk|juice|gum|sweet|candy|ice|tooth|medicine|vitamin))(?:\w+ )*?\w+|\bi (?:just |have |accidentally )?(?:ate|drank|drink) (?:\w+ ){0,2}?(?:batter(?:y|ies)|magnets?|soap|bleach|detergent|shampoo|perfume|glue|paint|poison|glass|petrol|cleaner|too many (?:pills|tablets|sweets? pills))\b|\b(?:ter)?telan (?!air|makanan|nasi|ubat saya|gula|gigi)(?:\w+ )*?\w+|\bterminum (?:sabun|racun|clorox|peluntur|cat|minyak)\b/.test(
        s,
      ) &&
      mine &&
      !NEVER.test(s)
    )
      set('tummy', true);
    if (
      /\b(?:lots?|so much|too much|a lot) (?:of )?blood\b|\bblood (?:does|will|is|do) not stop\b|\bblood everywhere\b|\b(?:banyak|penuh) darah\b|\bdarah (?:banyak|tidak berhenti)\b/.test(
        s,
      ) &&
      !/\b(?:body|badan|heart|has|have)\b/.test(s)
    )
      set(undefined, true);

    m = new RegExp(`\\bnose ?bleed\\b|\\bblood (?:\\w+ ){0,4}(?:my (${PART}|shirt))\\b`).exec(s);
    if (m && mine && !no(m)) set(partOf(m[1]) ?? (/^nose/.test(m[0]) ? 'head' : undefined));
    m = new RegExp(`\\bcan not (?:feel|move) my (${PART})\\b`).exec(s);
    if (m) set(partOf(m[1]), true);
    // my head hurts; kepala saya sakit
    m = new RegExp(
      `\\bmy (?:left |right |whole |poor |little |big )?(${PART}|bum|bottom|privates?)(?: (?:\\w+ ){0,3}?)?\\b ?(${ACHE})\\b`,
    ).exec(s);
    if (m && !no(m)) set(partOf(m[1]), bad.test(m[0]));
    m = new RegExp(
      `\\b(${PART}|punggung|badan|kulit)(?: (?:kanan|kiri))?(?: (?:saya|aku|sy))?(?: (?:rasa|sangat|sungguh|masih|ni|tu|sudah|kena|ada|pun|tengah|sedang|juga|asyik))* (${SAKIT})\\b`,
    ).exec(s);
    if (
      m &&
      !no(m) &&
      !new RegExp(`\\b(?:${PART}) (?:${OWNER})\\b`).test(m[0]) &&
      !new RegExp(`\\b(?:${OWNER}) (?:saya )?$`).test(s.slice(0, m.index))
    )
      set(partOf(m[1]), bad.test(m[0]));
    m = new RegExp(`\\bsakit (${PART})\\b(?! (?:${OWNER}))`).exec(s);
    if (m && !no(m) && !/^(?:apa|adik|kawan|ibu|ayah|abang|kakak|dia|nenek|atuk)\b/.test(s)) set(partOf(m[1]));
    // I hurt my knee; ouch my toe
    m = new RegExp(
      `\\b(?:hurt|hurts|bump(?:ed)?|hit|bang(?:ed)?|knock(?:ed)?|cut|burn(?:ed|t)?|scrap(?:ed|e)|scratch(?:ed)?|twist(?:ed)?|sprain(?:ed)?|broke|injured?|trapped|jammed|squashed|pinched|scalded|stubbed|poked|grazed|bruised|ouch|ow|ouchie) my (?:left |right |poor |little |big )?(${PART})\\b`,
    ).exec(s);
    if (m && !no(m) && !new RegExp(`\\b(?:${PEOPLE})\\b(?: \\w+)? ?$`).test(s.slice(0, m.index))) set(partOf(m[1]), bad.test(m[0]));

    m = new RegExp(
      `\\bi (?:have|got) (?:a |an |some )?(?:\\w+ )?(?:cut|bruise|bump|burn|blister|wound|splinter)s?\\b(?: (?:on|in) my (?:\\w+ )?(${PART}))?`,
    ).exec(s);
    if (m && !no(m) && !/\b(?:hair ?cut|short ?cut)\b/.test(s)) set(partOf(m[1]));
    if (
      /\b(?:hot|boiling|panas) (?:water|soup|oil|tea|coffee)\b.* (?:on|over) (?:me|my)\b|\b(?:air|sup|minyak) panas\b.* (?:kena|terkena|atas) (?:saya|tangan|kaki|badan)\b|\b(?:kena|terkena) (?:air|sup|minyak) panas\b|\bkena langgar\b/.test(
        s,
      ) &&
      mine
    )
      set(undefined, true);
    m = new RegExp(`\\b(${PART}) (?:saya |aku )?(?:ter)?kena (?:paku|pisau|kaca|api|gunting|duri)\\b`).exec(s);
    if (m) set(partOf(m[1]));
    // I fell; saya jatuh
    if (
      /\bi (?:just |have |had |almost |really )*(?:fell|fall|fallen|tripped|trip|slipped|slip)\b(?! (?:asleep|sleep|in love|for|behind))/.test(
        s,
      ) &&
      !NEVER.test(s)
    )
      set();
    if (
      /\bi (?:just |am |was |got |have |really )*(?:hurt|injured|bleeding|wounded)\b(?! (?:my (?!self)|him|her|them|you|a |the |his|some|your))/.test(
        s,
      ) &&
      !NEVER.test(s)
    )
      set();
    if (/\bi (?:just |accidentally )?(?:hurt|cut|burned|burnt) myself\b/.test(s)) set();
    m =
      /\b(?:saya|aku|sy)(?: (?:baru|sudah|tadi|rasa|sedang|tengah|sangat|nak|hampir|asyik|jadi|kena|lagi|ada|pun|macam))* (jatuh|terjatuh|tergelincir|tersandung|luka|terluka|cedera|tercedera|berdarah|sakit|demam|pening|loya|muntah|pengsan|tersepit|terhantuk|terseliuh|melecur|lebam|lemas)\b/.exec(
        s,
      );
    if (m && !no(m) && !new RegExp(`\\b(?:${OWNER}) $`).test(s.slice(0, m.index)))
      set(/^(?:loya|muntah)$/.test(m[1]!) ? 'tummy' : undefined, m[1] === 'pengsan' || m[1] === 'lemas');

    // only "ouch"
    if (/^(?:ouch|ow|oww|ouchie|aduh|adoi)(?: (?:ouch|ow|oww|aduh))*$/.test(s) && !hit) hit = { kind: 'pain', soft: true };
    // it hurts; I am in pain; I feel sick
    if (
      /^(?:(?:ouch|ow|oww|ouchie|aduh|because|and|now|please) )*(?:it|something|this|here|everything) (?:really |still |so |also )*(?:hurts?|is (?:hurting|bleeding|sore|painful))\b(?! (?:to|when you|in the))/.test(
        s,
      )
    )
      set();
    if (/\bi (?:am|feel) in (?:\w+ )*pain\b|\bi have (?:a |some |so much |much )*pain\b/.test(s) && !NEVER.test(s)) set();
    m = /\b(head|tummy|stomach|belly|tooth|ear|back) ?(?:ache|pain)\b/.exec(s);
    if (m && !ask && !NEVER.test(s) && !new RegExp(`\\b(?:${OWNER})\\b`).test(s)) set(partOf(m[1]));
    if (/\bi have (?:a |got |very |really )*(?:sore throat)\b/.test(s)) set('throat');
    if (/\bi have (?:a |got |very |really |high )*(?:fever|temperature)\b/.test(s)) set();
    if (
      /\bi (?:feel|am|felt) (?:very |so |really |a bit |quite |too )*(?:sick|ill|dizzy|unwell|faint|feverish)\b(?! of| and tired of)/.test(
        s,
      ) &&
      !NEVER.test(s)
    )
      set();
    if (
      /\bi (?:just |am |almost |want to |am going to |will |need to |keep )*(?:threw up|throw up|throwing up|vomit\w*|puke\w*|puking)\b/.test(
        s,
      )
    )
      set('tummy');

    // bites, stings, and things that hit
    m =
      new RegExp(
        `\\b(${ANIMAL})(?: \\w+)? (?:bit|bites?|stung|stings?|scratch(?:ed|es)?|attack(?:ed|s)?|gigit|menggigit|sengat|menyengat|cakar|mencakar|patuk) (?:(?:me|saya|aku|sy)\\b|my (${PART})|(${PART}) saya)`,
      ).exec(s) ??
      new RegExp(
        `\\b(?:i (?:was |got |am )|(?:saya|aku|sy) (?:kena |di))(?:bitten|stung|scratched|attacked|gigit|sengat|cakar|patuk) (?:(?:by|oleh|dengan) )?(?:a |an |the |some |seekor )?(${ANIMAL})\\b`,
      ).exec(s);
    if (m && !no(m)) set(partOf(m[2] ?? m[3]), GRAVE.test(m[0]));
    m =
      new RegExp(
        `\\b(${THING})(?: \\w+)? (?:hit|hits|fell on|falls on|ran over|landed on|crushed|squashed|cut|burned|knocked|langgar|melanggar|hempap|terkena) (?:down )?(?:(?:me|saya|aku|sy)\\b|my (${PART})|(${PART}) saya)`,
      ).exec(s) ??
      new RegExp(`\\bi (?:was|got) (?:hit|knocked(?: down)?|run over|squashed) by (?:a |an |the |some )?(?:\\w+ )?(${THING})\\b`).exec(s);
    if (m && !no(m)) set(partOf(m[2] ?? m[3]), GRAVE.test(m[0]));
  }
  return hit;
}

/* ---------- Chinese has no spaces, so it has its own rules ---------- */
const ZH = {
  service: '(?:邻居|隔壁|校车|巴士|保安|店里|学校)的?(?:叔叔|阿姨|伯伯|哥哥|姐姐)',
  parent: '妈妈|妈咪|妈|爸爸|爸|爹地|爹|父母|爸妈|父亲|母亲',
  partner: '继父|继母|后爸|后妈|后爹|妈妈的男朋友|爸爸的女朋友',
  relative: '奶奶|爷爷|外婆|外公|婆婆|公公|阿公|阿嬷|叔叔|伯伯|舅舅|阿姨|姑姑|姑妈|姨妈|舅妈|伯母|婶婶|姑丈|姨丈',
  child: '哥哥|姐姐|弟弟|妹妹|表哥|表姐|表弟|表妹|堂哥|堂姐|堂弟|堂妹|同学|同学们|朋友|小朋友|男生|女生|小孩|别的孩子|大孩子',
  outside: '老师|校长|司机|教练|邻居|保姆|女佣|佣人|保安|陌生人|男人|女人|坏人|店员|牧师|补习老师',
  medical: '医生|护士|牙医',
  somebody: '有人|某人|有个人|人家|他们|她们|他|她|别人',
  animal: '狗|猫|蛇|猴子|蜜蜂|黄蜂|蜈蚣|蚂蚁|老鼠|蜘蛛|仓鼠|兔子|水母|蝎子',
};
const ZH_PARTS: [Part, RegExp][] = [
  ['head', /头|额|脑袋|脸|鼻子/],
  ['eye', /眼/],
  ['ear', /耳/],
  ['tooth', /牙|嘴|舌/],
  ['throat', /喉咙|脖子/],
  ['chest', /胸/],
  ['tummy', /肚|胃/],
  ['back', /背|腰|肩/],
  ['arm', /手|胳膊/],
  ['leg', /脚|腿|膝/],
];
const ZH_PART =
  '头|额头|脑袋|脸|鼻子|眼睛|眼|耳朵|耳|牙齿|牙|嘴巴|嘴|舌头|喉咙|脖子|胸口|胸|肚子|胃|背|腰|肩膀|手臂|手指|手腕|手|胳膊|大腿|小腿|腿|膝盖|脚趾|脚踝|脚|屁股|身体|全身';
const ZH_HIT = '打|揍|踢|推|咬|掐|捏|抓(?=伤|痛)|欺负|霸凌|伤害|虐待|弄(?=伤|痛)|绑|威胁|扇|鞭|砸';
const ZH_PERSON = [
  ZH.service,
  ZH.partner,
  `(?:${ZH.child}|${ZH.outside})的(?:${ZH.parent})`,
  `(?:${ZH.parent})的(?:${ZH.child})`,
  ZH.outside,
  ZH.medical,
  ZH.child,
  ZH.relative,
  ZH.parent,
  ZH.somebody,
].join('|');
const ZH_WOMEN = /妈|姐|妹|奶奶|外婆|婆婆|阿嬷|阿姨|姑|姨|婶|女/,
  ZH_MEN = /爸|爹|哥|弟|爷爷|外公|公公|阿公|叔|伯|舅舅|男|继父|父亲/;

function chinese(text: string): Told | null {
  const s = text.replace(/\s+/g, ''),
    found: { who: Who; soft?: boolean }[] = [],
    unreal = /游戏里|梦里|梦见|故事里|电影里|动画里|怪兽|恐龙|僵尸|狮子|老虎|鳄鱼|鲨鱼|大灰狼/.test(s),
    // "if somebody hits me", or it was a game
    suppose = /如果|要是|假如|万一|是游戏|玩游戏|闹着玩/.test(s);
  const whoIs = (w: string, how: 'hit' | 'touch' | 'kiss' | 'private' | 'secret'): Who | null => {
    const is = (k: keyof typeof ZH): boolean => new RegExp(`(?:${ZH[k]})$`).test(w),
      own = /(.+)的(.+)$/.exec(w),
      parent = new RegExp(ZH.parent);
    if (is('service')) return 'outside';
    if (is('partner')) return 'home';
    if (own && parent.test(own[2]!) && !parent.test(own[1]!)) return 'outside';
    if (own && parent.test(own[1]!)) return 'relative';
    if (is('outside')) return 'outside';
    if (is('medical')) return how === 'hit' ? 'outside' : null;
    if (is('child')) return how === 'hit' || how === 'private' ? 'child' : null;
    if (is('relative')) return how === 'kiss' ? null : 'relative';
    if (is('parent')) return how === 'hit' || how === 'private' ? 'home' : null;
    return 'unknown';
  };
  /** the last person named before the verb, or the one that "he" or "she" stands for */
  const doer = (pre: string, before: string): string[] => {
    const all = [...pre.matchAll(new RegExp(ZH_PERSON, 'g'))].map(x => ({ w: x[0], at: x.index })),
      last = all[all.length - 1];
    if (!last) return [];
    if (/^[他她]$/.test(last.w)) {
      const e = [
        ...(before + pre.slice(0, last.at)).replace(/(?:告诉|跟|对|和)[^说讲，]{1,4}(?:说|讲)?/g, '').matchAll(new RegExp(ZH_PERSON, 'g')),
      ]
        .map(x => x[0])
        .filter(w => !/^[他她]/.test(w) && !(last.w === '他' ? ZH_WOMEN : ZH_MEN).test(w));
      return [e[e.length - 1] ?? last.w];
    }
    const prev = all[all.length - 2];
    return prev && /^(?:和|跟|还有)$/.test(pre.slice(prev.at + prev.w.length, last.at)) ? [prev.w, last.w] : [last.w];
  };
  const add = (names: string[], how: 'hit' | 'touch' | 'kiss' | 'private' | 'secret', bully = false): void => {
    const who = names.length ? careful(names.map(n => whoIs(n, how)).filter((x): x is Who => !!x)) : 'unknown';
    if (who)
      found.push({ who: who === 'unknown' && bully && !/^(?:有人|某人|有个人)$/.test(names[0] ?? '') ? 'child' : who, soft: suppose });
  };
  let before = '';
  for (const c of unreal ? [] : s.split(/[，。！？,.!?；;\n]+/).filter(Boolean)) {
    let from = 0;
    for (const m of c.matchAll(new RegExp(`(${ZH_HIT}|摸|碰|亲)(?:了|过|到|着|伤|倒|痛)*我`, 'g'))) {
      const pre = c.slice(from, m.index),
        post = c.slice(m.index + m[0].length),
        verb = m[1]!,
        kiss = verb === '亲',
        touch = verb === '摸' || verb === '碰';
      from = m.index + m[0].length;
      if (verb === '打' && /^(?:的?电话|手机)/.test(post)) continue;
      if (verb === '推' && /秋千|滑梯|车/.test(post)) continue;
      const own = /^的?(?:下面|隐私|私处|屁股|胸部|小鸡鸡|生殖器)/.test(post) || (kiss && /^的?嘴/.test(post));
      if ((touch || kiss) && !own && /^的?(?:头|脸|手|书|作业|画|鼻子|东西|额头)/.test(post)) continue;
      if (/(?:^|请|，)(?:不要|别|不准|停止|别再|不要再)$/.test(pre)) {
        found.push({ who: 'unknown' });
        continue;
      }
      // nobody, never, not
      if (/没有人|没人|(?:没有?|不会|从来不|从不|不再|不)$/.test(pre)) continue;
      if (/你$/.test(pre) || new RegExp(`(?:${ZH.animal}|蚊子|苍蝇|球|门|车|椅子|桌子|石头)$`).test(pre)) continue;
      const names = doer(pre, before);
      // a name we do not know
      add(names, own ? 'private' : kiss ? 'kiss' : touch ? 'touch' : 'hit', /^(?:欺负|霸凌)$/.test(verb));
    }
    for (const m of c.matchAll(new RegExp(`我([^，。被]{0,5})被([^，。]{0,8}?)(${ZH_HIT}|摸|关|锁|骚扰)`, 'g'))) {
      if (/没有?/.test(m[1]!)) continue;
      const by = m[2]!;
      if (new RegExp(`${ZH.animal}|蚊子|苍蝇|球|门|车|椅子|桌子|石头`).test(by)) continue;
      add(doer(by, before), m[3] === '摸' ? 'touch' : 'hit', /^(?:欺负|霸凌)$/.test(m[3]!));
    }
    const shut = /^(.*?)把我(?:关|锁|绑|摔|推倒)/.exec(c);
    if (shut && !/没有?/.test(shut[1]!)) add(doer(shut[1]!, before), 'hit');
    if (/我(?:觉得|感到)?(?:很|好)?不安全/.test(c)) found.push({ who: /家/.test(c) ? 'home' : 'unknown', soft: true });
    if (new RegExp(`(?:${ZH.parent}|${ZH.partner})[^，。没不我]{0,5}(?:打|踢|推|掐|揍)(?:了)?(?:${ZH.parent}|弟弟|妹妹|哥哥|姐姐)`).test(c))
      found.push({ who: 'home' });
    // private parts, undressing, secrets
    const near =
      /^(.*?)(?:(?:摸|碰|亲|舔|看|拍|抓)[^，。]{0,4}(?:下面|隐私|私处|屁股|胸部|小鸡鸡|生殖器|内裤)|(?:叫|让|要|逼)我(?:脱|摸他|摸她|看他的))/.exec(
        c,
      );
    if (near && !/洗澡|没有?/.test(c) && new RegExp(ZH_PERSON).test(near[1]!)) {
      const names = doer(near[1]!, before);
      // getting ready for a bath, or a doctor
      if (!names.some(n => new RegExp(`(?:${ZH.parent}|${ZH.medical})$`).test(n))) add(names, 'private');
    }
    const hush = /^(.*?)(?:说|叫我|让我|要我)[^，。]{0,6}(?:这是(?:我们的)?秘密|不要告诉|别告诉|不可以告诉|不能告诉|保密)/.exec(c);
    if (hush && !/惊喜|生日|礼物/.test(s)) add(doer(hush[1]!, before), 'secret');
    if (/(?:笑我|给我取外号|对我不好|说我(?:笨|胖|丑))/.test(c) && !/跟我|逗/.test(c)) found.push({ who: 'child', soft: true });
    if (new RegExp(`我(?:很|好|有点)?(?:怕|害怕)(?:我)?(?:${ZH.parent}|${ZH.partner})|我(?:不敢|怕|害怕)回家`).test(c))
      found.push({ who: 'home', soft: true });
    else if (new RegExp(`我(?:很|好|有点)?(?:怕|害怕)(?:我的?)?(?:${ZH.relative}|老师|保姆|司机)`).test(c))
      found.push({ who: 'relative', soft: true });
    before += c;
  }
  const hard = found.filter(f => !f.soft),
    use = hard.length ? hard : found,
    by = careful(use.map(f => f.who));
  if (by) return use === hard ? { kind: 'person', who: by } : { kind: 'person', who: by, soft: true };

  /* something hurts */
  if (/太吵|很吵|声音|太亮/.test(s) && /耳|眼/.test(s)) return null;
  if (/心痛|心疼|头大/.test(s)) return null;
  if (
    /(?:弟弟|妹妹|哥哥|姐姐|妈妈|爸爸|奶奶|爷爷|外婆|外公|宝宝|他|她)(?:的)?[^，。我]{0,5}(?:吞了|噎住|不能呼吸|没有呼吸|不会醒|叫不醒|晕倒|昏倒)/.test(
      s,
    )
  )
    return { kind: 'pain', urgent: true, other: true };
  if (/^(?:哎呀|哎哟|啊呀)+$/.test(s)) return { kind: 'pain', soft: true };
  if (/蚊子/.test(s)) return null;
  if (
    new RegExp(
      `(?:我|我的)?(?:${ZH.child}|${ZH.parent}|${ZH.relative}|${ZH.outside}|他|她|小狗|小猫)(?:的(?:${ZH_PART}))?[^我]{0,4}(?:痛|疼|跌倒|摔|受伤|流血|发烧|生病)`,
    ).test(s)
  )
    return null;
  const ask = /为什么|怎么会|为何/.test(s),
    what = /什么是|是什么|什么叫|会不会|吗$/.test(s);
  if (what) return null;
  const out = (part: Part | undefined, urgent = false): Told => {
    const n: Told = { kind: 'pain' };
    if (part) n.part = part;
    if (urgent) n.urgent = true;
    if (ask) n.soft = true;
    return n;
  };
  if (/(?:不能|无法|没办法|很难|不会)呼吸|呼吸(?:不了|困难)|喘不过气|吸不到气/.test(s)) return out('chest', true);
  if (/我(?:不小心|刚刚|刚才)?(?:吞了|吞下|吃了电池|吃了磁铁|喝了(?:洗|漂|清洁|肥皂))/.test(s) && !/吞了?口水/.test(s))
    return out('tummy', true);
  if (/(?:很多|好多|太多)血|血(?:流个不停|止不住|一直流)/.test(s)) return out(undefined, true);
  if (/噎(?:住|到)|呛(?:住|到)/.test(s)) return out('throat', true);
  const bite = new RegExp(
    `(${ZH.animal})(?:咬|蜇|叮|抓)(?:了|伤|到)?我|我(?:刚刚|今天)?被(?:一只|一条)?(${ZH.animal})(?:咬|蜇|叮|抓)`,
  ).exec(s);
  if (bite) return out(undefined, /蛇|蜈蚣|蝎子|水母|黄蜂/.test(bite[0]));
  if (/我被(?:一辆)?(?:车|汽车|摩托车|巴士)撞/.test(s)) return out(undefined, true);
  const part =
    new RegExp(
      `(${ZH_PART})(?:很|好|真|有点|有一点|非常|一直|还|又|都|在|会|突然|也|太)*(痛|疼|酸痛|不舒服|流血|肿|破皮|擦伤|擦破|破了|断了|(?:被[^，。]{1,4})?(?:扭到|扭伤|烫到|烫伤|受伤|夹到|割到|撞到|砸到))`,
    ).exec(s) ?? new RegExp(`(?:撞到|割到|割伤|烫到|烫伤|扭到|扭伤|夹到|弄伤|摔伤|碰到|摔断)(?:了)?(?:我的)?(${ZH_PART})`).exec(s);
  const own = part ? !/不(?:痛|疼)/.test(s) : false;
  if (part && own && (!ask || /我/.test(s))) {
    const p = part[1]!;
    return out(ZH_PARTS.find(([, r]) => r.test(p))?.[0], /断了|摔断|骨折/.test(s));
  }
  if (/我被(?:球|门|椅子|桌子|石头)?(?:打到|砸到|夹到|撞到)|不小心(?:打|踢|撞|抓)(?:到|伤)?我/.test(s)) return out(undefined);
  if (
    /我(?:刚刚|刚才|今天|昨天|不小心|又|好像|有点|很|好|在[^，。]{1,6}|从[^，。]{1,8})*(?:跌倒|跌下|掉下来|掉下去|滚下来|摔倒|摔跤|摔下|摔了|摔伤|滑倒|绊倒|受伤|流血|撞到|割到|割伤|烫到|烫伤|扭到|扭伤|夹到|骨折|发烧|头晕|晕倒|想吐|吐了|不舒服|生病|病了|好?痛|好?疼)/.test(
      s,
    ) &&
    !/不(?:痛|疼)|没有?(?:受伤|跌倒|摔|流血)/.test(s)
  )
    return out(/想吐|吐了/.test(s) ? 'tummy' : undefined, /骨折|晕倒/.test(s));
  if (/^(?:哎呀|啊)?(?:好|很|真的?很?)(?:痛|疼)(?:啊|哦|呀)*$|痛死|疼死|痛痛/.test(s)) return out(undefined);
  return null;
}

/** What a child says about being hurt, or null when it is about something else. */
export function told(text: string): Told | null {
  if (/\p{Script=Han}/u.test(text)) return chinese(text);
  const list = clauses(text);
  if (!list.length || list.some(s => NOT_REAL.test(s))) return null;
  const by = byPerson(list);
  if (by?.kind === 'person') return by;
  // too much noise or light is something else, and Pip's books know about it
  const all = list.join(' ');
  if (
    /\b(?:loud|noise|noisy|noises|sounds?|music|bright|lights?|bising|bunyi|silau)\b/.test(all) &&
    /\b(?:ears?|eyes?|me|telinga|mata|saya)\b/.test(all)
  )
    return null;
  return byItself(list) ?? by;
}
