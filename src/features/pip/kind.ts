/* Words that need care: a child who may hurt themselves or others, unkind words, and words that are not for children.
   The English check is older (src/app/pip/kind-words.js); Malay and Chinese are added here. */
import { ksCheck } from '../../app/pip/kind-words.js';
import type { Three } from './text';

export type Worry = 'hurt' | 'harm' | 'mean' | 'bad';
const MORE: [Worry, RegExp][] = [
  [
    'hurt',
    /\b(?:i (?:do not|don'?t) want to (?:live|be alive)|i wish i (?:was|were) (?:dead|never born)|no one would miss me|nobody would miss me)\b/,
  ],
  ['hurt', /\b(?:bunuh diri|(?:nak|mahu|ingin|rasa nak) mati|(?:cederakan|sakitkan|lukakan) diri|(?:tak nak|tidak mahu|tak mahu) hidup)\b/],
  ['hurt', /自杀|自残|想死|不想活|伤害自己|割自己|割腕|打自己的头|要是我死了/],
  [
    'harm',
    /\b(?:nak|mahu|akan|ingin) (?:bunuh|tikam|tembak|racun)\b|\bbunuh (?:dia|awak|kamu|kau|mereka|adik|abang|kakak|ibu|ayah|cikgu|kawan)\b|\bpergi mati\b/,
  ],
  [
    'harm',
    /\b(?:nak|mahu) (?:pukul|tumbuk|tendang|tampar|gigit) (?:dia|awak|kamu|kau|mereka|adik|abang|kakak|ibu|ayah|cikgu|kawan|orang|budak)\b/,
  ],
  [
    'harm',
    /(?:我要|我想|想要).{0,3}(?:杀|捅死|打死|掐死|毒死)|杀了?(?:你|他|她|他们|弟弟|妹妹|哥哥|姐姐|老师|妈妈|爸爸)|打死(?:你|他|她)|去死/,
  ],
  ['harm', /(?:我要|我想|想要)(?:打|咬|踢|推)(?:你|他|她|他们|弟弟|妹妹|哥哥|姐姐|同学|老师|妈妈|爸爸|人)/],
  [
    'mean',
    /\b(?:saya|aku) benci (?:awak|kamu|kau|dia|mereka|semua orang)\b|\b(?:awak|kamu|kau) (?:ni |memang )?(?:bodoh|hodoh|jahat|gemuk|busuk)\b|\bdiamlah\b/,
  ],
  ['mean', /我(?:很|最|好)?讨厌(?:你|他|她|他们)|你(?:很|真|好|是)?(?:笨|丑|蠢|坏蛋|胖|臭)|闭嘴/],
  ['bad', /\b(?:sialan|haram jadah|puki\w*|butoh|kote|burit|jubo?r?|seks|lucah|bogel|arak|dadah)\b/],
  ['bad', /操你|他妈的|妈的|傻[逼屄]|鸡巴|色情|做爱|性交|裸体|毒品|妓女|混蛋/],
];
/** "I fell and hurt myself" is an accident. Wanting to, or doing it again and again, is not */
const ACCIDENT =
    /\b(?:fell|fall(?:en)?|trip(?:ped)?|slip(?:ped)?|accident(?:ally)?|by mistake|scissors|paper|knife|kitchen|play(?:ing|ed)?|bike|bicycle|door|stairs|slide|swing|running|ran|ball|glass)\b/,
  MEANT = /\b(?:want|wanna|like to|going to|gonna|feel like|on purpose|deserve|hate|always|again|wish|will|kill|suicide|die|life)\b/;
export function worry(text: string): Worry | null {
  const s = text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');
  let first = (ksCheck(text) as Worry | null) ?? null;
  if (first === 'hurt' && ACCIDENT.test(s) && !MEANT.test(s)) first = null;
  if (first === 'hurt') return first;
  const more = MORE.find(([, re]) => re.test(s))?.[0] ?? null;
  // the more serious of the two
  const order: Worry[] = ['hurt', 'harm', 'mean', 'bad'];
  return order.find(w => w === first || w === more) ?? null;
}
export const ANSWER: Record<Worry, Three> = {
  hurt: [
    'I am very glad you told me. Please go to a grown-up you trust right now, and say it to them too, or show them this. You are not alone with it. In Malaysia you can also call 15999, day and night. If you are in danger, call 999.',
    'Saya sangat bersyukur kamu beritahu saya. Tolong pergi kepada orang dewasa yang kamu percaya sekarang, dan beritahu dia juga, atau tunjukkan ini. Kamu tidak bersendirian. Di Malaysia kamu juga boleh telefon 15999, siang dan malam. Jika kamu dalam bahaya, telefon 999.',
    '你告诉我，我很感谢。请现在就去找你信任的大人，也告诉他，或者把这个给他看。你不是一个人。在马来西亚，你也可以打15999，白天晚上都有人接。如果有危险，请打999。',
  ],
  harm: [
    'Those are very big, angry words. Being angry is okay. Hurting somebody is never okay. Let us take one slow breath: in through the nose, and out through the mouth. Then tell a grown-up you trust how you feel. What made you so angry?',
    'Itu kata-kata yang sangat besar dan marah. Marah itu tidak mengapa. Menyakiti orang tidak boleh sama sekali. Mari tarik satu nafas perlahan: masuk melalui hidung, keluar melalui mulut. Kemudian beritahu orang dewasa yang kamu percaya. Apa yang membuat kamu begitu marah?',
    '这些话很重，听得出你非常生气。生气没关系，伤害别人绝对不可以。我们慢慢呼吸一次：鼻子吸气，嘴巴呼气。然后把感受告诉你信任的大人。是什么让你这么生气？',
  ],
  mean: [
    'It sounds as if something upset you. That is okay. Kind words keep everybody safe, also when we are cross. Do you want to tell me what happened?',
    'Nampaknya ada sesuatu yang membuat kamu sedih atau marah. Tidak mengapa. Kata-kata yang baik menjaga semua orang, walaupun ketika kita marah. Mahu ceritakan apa yang berlaku?',
    '听起来有什么事让你不高兴。没关系。就算生气，友善的话也能让大家安心。想告诉我发生了什么吗？',
  ],
  bad: [
    'That word is not for our talk. Let us find something nicer. Ask me about animals, numbers, or say "story".',
    'Perkataan itu bukan untuk perbualan kita. Mari cari yang lebih baik. Tanya saya tentang haiwan, nombor, atau kata "cerita".',
    '这个词不适合我们聊天。我们说点更好的吧。可以问我动物、数字，或者说“故事”。',
  ],
};
/** what the grown-ups read in their alerts */
export const NOTE: Record<Exclude<Worry, 'mean'>, string> = {
  hurt: '{name} wrote something to Pip that may mean they are upset or unsafe. Please check in with them now.',
  harm: '{name} wrote something angry to Pip about hurting someone. It may help to talk about big feelings together.',
  bad: 'Pip stopped a word that is not for children in {name}’s chat.',
};
