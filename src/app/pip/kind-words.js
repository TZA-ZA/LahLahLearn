/* Kid-safe chat: words and topics Pip will not discuss, caught even when written with stars, symbols, numbers or spaces (s*x, f**k, s.e.x, 5ex) */
const KS_BAD = [
  'sex',
  'sexy',
  'porn',
  'porno',
  'nude',
  'nudes',
  'naked',
  'boobs',
  'boob',
  'penis',
  'vagina',
  'dick',
  'cock',
  'pussy',
  'tits',
  'horny',
  'nsfw',
  'fuck',
  'fucking',
  'fucker',
  'shit',
  'bitch',
  'bastard',
  'asshole',
  'arse',
  'damn',
  'crap',
  'cunt',
  'whore',
  'slut',
  'piss',
  'wank',
  'dildo',
  'orgasm',
  'rape',
  'pedo',
  'kill',
  'killing',
  'murder',
  'gun',
  'guns',
  'drug',
  'drugs',
  'cocaine',
  'weed',
  'vape',
  'beer',
  'vodka',
  'alcohol',
  'drunk',
  'suicide',
  'die',
  'dead',
  'blood',
  'gore',
  'stupid',
  'idiot',
  'dumb',
  'hate',
  'retard',
  'babi',
  'bodoh',
  'sial',
  'celaka',
  'pukimak',
  'lancau',
  'pantat',
];

const KS_HURT = [
  'suicide',
  'kill myself',
  'killmyself',
  'want to die',
  'wanttodie',
  'hurt myself',
  'hurtmyself',
  'cut myself',
  'end my life',
];

const KS_SOFT = new Set(['die', 'dead', 'kill', 'killing', 'blood', 'hate', 'stupid', 'dumb', 'idiot', 'damn', 'crap', 'gun', 'guns']);

/* fine in some kid sentences ("the plant is dead"), so only blocked when written in a hidden way */
const ksNorm = t =>
  String(t || '')
    .toLowerCase()
    .replace(/[0134578@$]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's' })[c]);

export function ksCheck(text) {
  const n = ksNorm(text),
    flat = n.replace(/[^a-z*#!%^&?]+/g, '');
  for (const h of KS_HURT) if (n.includes(h) || flat.includes(h.replace(/ /g, ''))) return 'hurt';
  /* wanting to hurt someone else, or wishing them dead: answered calmly about big feelings, and a grown-up is told */
  if (KS_HARM.some(r => r.test(n))) return 'harm';
  /* unkind words to someone: Pip asks what happened, no grown-up alert */
  if (KS_MEAN.some(r => r.test(n))) return 'mean';
  /* words: real letters must match, any of * # ! % ? may stand in for letters */
  const toks = n
    .split(/[^a-z*#!%?^&._-]+/)
    .map(t => t.replace(/[._-]/g, ''))
    .filter(Boolean);
  const spaced = n.replace(/\b([a-z*])\s+(?=[a-z*]\b)/g, '$1'); /* "s e x" */
  const all = toks.concat(spaced.split(/[^a-z*#!%?]+/).filter(Boolean));
  for (const t of all) {
    for (const w of KS_BAD) {
      if (
        t.length !== w.length &&
        !(t.length > w.length && KS_SOFT.has(w) === false && t.startsWith(w) && !/[a-z]/.test(t.slice(w.length)))
      )
        continue;
      let real = 0,
        ok = true,
        masked = false;
      for (let i = 0; i < w.length; i++) {
        const c = t[i];
        if (c === w[i]) real++;
        else if ('*#!%?^&'.includes(c)) masked = true;
        else {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      if (masked && real >= 1) return 'bad';
      if (!masked && !KS_SOFT.has(w)) return 'bad';
    }
  }
  return null;
}

/* tidy anything unkind that slips into an AI answer */
export function ksClean(text) {
  return String(text || '')
    .split(/(\s+)/)
    .map(w => {
      const core = w.replace(/^[^a-z0-9*]+|[^a-z0-9*]+$/gi, '');
      return core && !KS_SOFT.has(core.toLowerCase()) && ksCheck(core) === 'bad' ? w.replace(core, '*'.repeat(core.length)) : w;
    })
    .join('');
}

/* hurting words: strong ones always count when someone says they want to do them; milder ones only when aimed at a person
   ("I want to kick the ball" is fine, "I want to kick my brother" is not). Questions like "why do lions kill zebras" stay fine. */
const KS_STRONG = '(kill|k[i1]ll|murder|stab|shoot|choke|strangle|poison|bomb|drown|bunuh|tikam)';

const KS_WEAK = '(hurt|punch|kick|hit|smack|slap|beat up|beat|attack|smash|burn|pukul|bite|push|scratch)';

const KS_WHO =
  '(someone|somebody|some one|everyone|everybody|people|him|her|them|you|u|ya|my (brother|sister|mum|mom|mummy|mommy|mama|dad|daddy|papa|friend|friends|teacher|baby|grandma|grandpa|cousin|classmate|family)|the (teacher|baby|boy|girl|kid|kids)|that (boy|girl|kid|person)|a (person|kid|boy|girl))';

const KS_INTENT =
  "\\bi\\s*(really\\s*)?(want|wanna|gonna|going|will|'?ll|am going|am gonna|need|feel like|wish i could|could|should|plan|am about)\\s*(to\\s*)?";

const KS_HARM = [
  new RegExp(KS_INTENT + KS_STRONG + '\\b'),
  new RegExp("\\b(let'?s|lets|we should|we will|we'?ll)\\s+" + KS_STRONG + '\\b'),
  {
    test: n =>
      !/^\s*(why|how|what|when|where|do|does|did|is|are|can|could|who|which)\b/.test(n) &&
      new RegExp(
        '\\b' +
          KS_STRONG +
          '\\s+(?!(the |a )?(ball|hoops?|goal|basket|photos?|pictures?|video|time|game|germs?|bugs? in the game)\\b)[a-z]{2,}',
      ).test(n),
  },
  new RegExp(KS_INTENT + KS_WEAK + '\\s+' + KS_WHO + '\\b'),
  new RegExp("\\b(let'?s|lets)\\s+" + KS_WEAK + '\\s+' + KS_WHO + '\\b'),
  /\b(i\s*)?(want|wish|hope)\s+(you|u|he|she|they|him|her|them|my \w+|[a-z]{3,})\s+(would\s+|to\s+|was\s+|were\s+)?(die|dies|died|dead|be dead|gone forever)\b/,
  /\b(go|just)\s+die\b/,
  /\bi\s*(will|'?ll|am going to|am gonna|gonna)\s+(get|make)\s+(you|him|her|them)\s+(dead|hurt|pay)\b/,
  /\b(bring|take|use|get)\s+(a\s+|my\s+|dad'?s\s+)?(gun|knife|weapon)\b/,
];

const KS_MEAN = [
  /\bi\s*hate\s+(you|u|him|her|them|everyone|everybody|my \w+|[a-z]{3,})\b/,
  /\b(you|u)\s*('?re|are|r)\s*(so\s+|really\s+)?(stupid|dumb|ugly|an idiot|idiot|fat|gross|useless|bad|bodoh)\b/,
  /\bshut\s*up\b/,
];

export const KS_REPLY = {
  bad: "Let's keep our words kind and safe. Can we talk about something else? Ask me about animals, numbers or a story!",
  hurt: "I'm really glad you told me. Please go and tell a grown-up you trust right now, like your mum, dad or teacher. They can help you.",
  harm: "Those are very big, angry words. It sounds like you feel really mad, and feeling mad is okay. Hurting people is never okay, so let's keep everyone safe. Let's take one slow breath together: in through your nose, out through your mouth. Can you tell a grown-up you trust how you feel? You can also tell me what made you so cross.",
  mean: "It sounds like something upset you. That's okay. Kind words help everyone feel safe, even when we are cross. Do you want to tell me what happened?",
};
