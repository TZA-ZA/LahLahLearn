/* What a sentence feels like. Pip's recordings were made with these moods (tools/voice/record.py), and a voice that is
   made on the spot, the one of the device or of a service, follows them too. Works for English, Malay and Chinese. */
import { sentences } from './sentences';

export type Mood = 'wow' | 'cheer' | 'gentle' | 'calm' | 'care' | 'ask' | 'tell' | 'plain';

const has = (words: string, more = ''): RegExp => new RegExp(`\\b(?:${words})\\b${more ? '|' + more : ''}`, 'i');
const CALM = has(
    'breathe (?:in|out|slowly|with|together|now)|breathe,|(?:let us|and|stop,?) breathe|(?:deep|slow|slow,? big|big) breaths?|slow down|let us rest|we rest|rest a (?:moment|little|bit)|shall we rest|take a rest|be calm|calm (?:break|corner|down|breaths?)|quietly|softly|close your eyes|take your time|let it go|relax|tarik nafas|hembus|bernafas|bertenang|perlahan-lahan|berehat',
    '吸气|呼气|慢慢来|休息一下|放松|闭上眼睛',
  ),
  GENTLE = has(
    "sorry|do not worry|don't worry|never mind|no problem|not quite|almost there|nearly there|so close|try again|(?:it|that) (?:is|was) (?:okay|ok|all right|hard|tricky)|it's (?:okay|ok)|i am here|you are (?:safe|not alone)|not your fault|sad|scared|afraid|worried|lonely|upset|hurts?|cry|crying|cries|miss(?:es|ed)? (?:you|him|her|them)|poorly|maaf|jangan risau|tidak mengapa|tak apa|hampir|cuba lagi|sedih|takut|risau|sakit|menangis",
    '对不起|别担心|没关系|差一点|再试|难过|伤心|害怕|担心|疼|哭',
  ),
  WOW = has(
    'wow|hooray|hurray|yay|woohoo|amazing|fantastic|brilliant|incredible|you did it|you made it|all done|boom|bang|crash|splash|surprise|hore|hebat|syabas|wah|kejutan',
    '哇|太棒|好极了|你做到了|万岁|惊喜',
  ),
  CHEER = has(
    "you (?:get|got|earned) \\d+|well done|great|good (?:job|work|try|idea|morning)|nice (?:one|work|to)|lovely|wonderful|super|perfect|correct|that is right|that's right|you are right|thank you|thanks|happy|glad|proud|fun|love|loves|hello|hi|welcome|let's go|let us (?:play|go|start|dance)|birthday|party|bagus|betul|gembira|terima kasih|selamat|helo|hai|jom|seronok|sayang",
    '很好|做得好|真棒|对了|答对|高兴|开心|谢谢|你好|欢迎|出发|生日|喜欢',
  );

/** something can hurt or go wrong: said slowly and seriously, but kindly */
const CARE = has(
  'careful(?:ly)?|danger(?:ous)?|never|burns?|sharp|poison(?:ous)?|emergency|999|fire(?: brigade)?|smoke|stay away|keep away|do not (?:touch|open|run|go|eat|drink|play with)|stranger|bahaya|berhati-hati|jangan|kecemasan|api|asap',
  '小心|危险|千万|紧急|着火|冒烟|烫|不要(?:碰|摸|开|吃|喝)',
);

/** `story`: somebody is telling a story, so even a quiet sentence has a melody. */
export function moodOf(sentence: string, story = false): Mood {
  const s = sentence.trim(),
    asks = /[?？]["'”’)]*$/.test(s);
  // a question about a feeling is asked kindly, every other question with curiosity
  if (CALM.test(s)) return 'calm';
  if (GENTLE.test(s)) return 'gentle';
  if (asks) return 'ask';
  if (!story && CARE.test(s)) return 'care';
  if (WOW.test(s)) return 'wow';
  if (CHEER.test(s) || /[!！]["'”’)]*$/.test(s)) return 'cheer';
  return story ? 'tell' : 'plain';
}

/** How the voice of a device follows a mood: its pace, its height, and how loud it is. */
export const SPEAK: Record<Mood, { rate: number; pitch: number; loud: number }> = {
  wow: { rate: 1.08, pitch: 1.38, loud: 1 },
  cheer: { rate: 1.02, pitch: 1.26, loud: 1 },
  gentle: { rate: 0.84, pitch: 1.0, loud: 0.86 },
  calm: { rate: 0.74, pitch: 0.92, loud: 0.72 },
  care: { rate: 0.86, pitch: 1.02, loud: 1 },
  ask: { rate: 0.94, pitch: 1.22, loud: 1 },
  tell: { rate: 0.92, pitch: 1.14, loud: 1 },
  plain: { rate: 0.94, pitch: 1.1, loud: 1 },
};

/** One mood for a text of several sentences, for a service that is asked once. Comfort wins over a cheer. */
export function moodOfAll(text: string, story = false): Mood {
  const all = sentences(text).map(x => moodOf(x, story));
  for (const m of ['calm', 'gentle', 'care', 'wow', 'cheer'] as const) if (all.includes(m)) return m;
  return all.at(-1) ?? 'plain';
}

/** Words for the services that can be told how to speak. */
export const MANNER: Record<Mood, string> = {
  wow: 'very excited and delighted, with a big smile',
  cheer: 'cheerful and proud, with a smile',
  gentle: 'soft and comforting, like holding a hand',
  calm: 'very slow, quiet and peaceful, almost a whisper',
  care: 'serious and caring, a little slower, never frightening',
  ask: 'curious and friendly, the voice rises at the end',
  tell: 'like reading a bedtime story, with a lively melody',
  plain: 'warm and clear',
};
/** What such a service is asked. Only the text itself is read aloud. */
export const orderFor = (mood: Mood, text: string): string =>
  ['You are a kind friend talking to a young child. Speak slowly and clearly. Sound', MANNER[mood] + ':', text].join(' ');
