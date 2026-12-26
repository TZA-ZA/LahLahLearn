/* Somebody hurt the child. What Pip says then, what the child can answer, and when the family is told.
   The rule that matters most: when it may be somebody at home, nothing is sent. Those who look after the child read the alerts,
   so an alert could put the child in more danger. Pip then shows who else can help. */
import type { Three } from '../pip/text';
import type { Who } from './words';

/** who: Pip asks who it was. offer: he is going to tell the family. ask: he asks whether he may.
    home, unsaid, kept: the family is not told. sent, later, here: it is */
export type Step = 'who' | 'offer' | 'ask' | 'home' | 'unsaid' | 'kept' | 'sent' | 'later' | 'here';
export type Act = 'child' | 'outside' | 'home' | 'unsaid' | 'yes' | 'no';

const SORRY: Three = [
    'I am sorry. Nobody may do that to you, and it is not your fault.',
    'Saya simpati. Tiada sesiapa boleh buat begitu kepada kamu, dan ini bukan salah kamu.',
    '我很难过。谁都不可以这样对你，这也不是你的错。',
  ],
  // who else can help
  TRUST: Three = [
    'Please tell a grown-up you trust, like a teacher or a doctor. You can call 15999, day and night. In danger, call 999.',
    'Tolong beritahu orang dewasa yang kamu percaya, seperti cikgu atau doktor. Kamu boleh telefon 15999, siang dan malam. Jika bahaya, telefon 999.',
    '请告诉你信任的大人，比如老师或医生。你可以打15999，白天晚上都有人。有危险就打999。',
  ],
  NEAR: Three = [
    'Now go to a grown-up near you, and tell them too. In danger, call 999.',
    'Sekarang pergi kepada orang dewasa yang dekat, dan beritahu dia juga. Jika bahaya, telefon 999.',
    '现在去找身边的大人，也告诉他。有危险就打999。',
  ];
const both = (a: Three, b: Three): Three => [`${a[0]} ${b[0]}`, `${a[1]} ${b[1]}`, a[2] + b[2]];

export const TEXT: Record<Step, Three> = {
  who: [
    'I am sorry that this happened. It is not your fault. It is good that you told me. Who was it?',
    'Saya simpati perkara ini berlaku. Ini bukan salah kamu. Bagus kamu beritahu saya. Siapa orang itu?',
    '发生这样的事，我很难过。这不是你的错。你告诉我，做得很对。那个人是谁？',
  ],
  offer: both(SORRY, [
    'I will tell your family now, so that they can help you. Is that okay?',
    'Saya akan beritahu keluarga kamu sekarang supaya mereka boleh membantu. Boleh?',
    '我现在就告诉你的家人，让他们来帮你。可以吗？',
  ]),
  ask: both(SORRY, [
    'Shall I tell the grown-ups who look after you?',
    'Mahu saya beritahu orang dewasa yang menjaga kamu?',
    '要我告诉照顾你的大人吗？',
  ]),
  home: both(
    [
      'Thank you for telling me. It is not your fault. Nobody may hurt you, also not at home. I have not told anybody.',
      'Terima kasih kerana beritahu saya. Ini bukan salah kamu. Tiada sesiapa boleh menyakiti kamu, di rumah pun tidak boleh. Saya belum beritahu sesiapa.',
      '谢谢你告诉我。这不是你的错。谁都不可以伤害你，在家里也不可以。我没有告诉任何人。',
    ],
    TRUST,
  ),
  unsaid: both(
    [
      'That is okay. You do not have to say who it was. I have not told anybody.',
      'Tidak mengapa. Kamu tidak perlu beritahu siapa orang itu. Saya belum beritahu sesiapa.',
      '没关系，你不用说是谁。我没有告诉任何人。',
    ],
    TRUST,
  ),
  kept: both(['Okay, I will not tell them.', 'Baik, saya tidak akan beritahu mereka.', '好，我不告诉他们。'], TRUST),
  sent: both(['I have told your family.', 'Saya sudah beritahu keluarga kamu.', '我已经告诉你的家人了。'], NEAR),
  later: both(
    [
      'There is no internet right now. I will tell your family when it is back.',
      'Tiada internet sekarang. Saya akan beritahu keluarga kamu apabila ia kembali.',
      '现在没有网络。等网络恢复，我就告诉你的家人。',
    ],
    NEAR,
  ),
  here: both(
    [
      'I have left a note for your family in this app.',
      'Saya sudah tinggalkan nota untuk keluarga kamu dalam aplikasi ini.',
      '我在这个应用里给你的家人留了话。',
    ],
    NEAR,
  ),
};

const YES_NO: [Act, string, Three][] = [
  ['yes', 'scenes/sayhelp', ['Yes, tell them', 'Ya, beritahu mereka', '好，告诉他们']],
  ['no', 'scenes/no', ['No, do not tell them', 'Jangan beritahu mereka', '不要告诉他们']],
];
/** the answers, each with a picture */
export const CHOICES: Partial<Record<Step, [Act, string, Three][]>> = {
  who: [
    ['child', 'things/crowd', ['A child', 'Kanak-kanak', '小孩']],
    ['outside', 'scenes/tellhelp', ['A grown-up who is not family', 'Orang dewasa, bukan keluarga', '不是家人的大人']],
    ['home', 'things/house', ['A grown-up in my family', 'Orang dewasa dalam keluarga saya', '家里的大人']],
    ['unsaid', 'things/hush', ['I do not want to say', 'Saya tidak mahu beritahu', '我不想说']],
  ],
  offer: YES_NO,
  ask: YES_NO,
};
/** the phone numbers stand under these */
export const HELP = new Set<Step>(['home', 'unsaid', 'kept']);
/** not read out loud by itself: somebody in the room could be the one it is about */
export const QUIET = new Set<Step>(['who', 'ask', 'home', 'unsaid', 'kept']);

const BEGIN: Record<Who, Step> = { home: 'home', relative: 'ask', unknown: 'who', child: 'offer', outside: 'offer' };
export const first = (who: Who): Step => BEGIN[who];
export function after(step: Step, act: Act): Step | 'tell' | null {
  if (step === 'who') return act === 'child' || act === 'outside' ? 'offer' : act === 'home' || act === 'unsaid' ? act : null;
  if (step === 'offer' || step === 'ask') return act === 'yes' ? 'tell' : act === 'no' ? 'kept' : null;
  return null;
}
/** what happens when the child does not answer */
export const silent = (step: Step): 'tell' | null => (step === 'offer' ? 'tell' : null);
export const PATIENCE = 25_000;

/* ---------- something hurts ---------- */
export const PAIN: Three = [
  'Ouch, that does not feel good. Sit down, and tell a grown-up where it hurts.',
  'Aduh, tentu tidak selesa. Duduk, dan beritahu orang dewasa di mana yang sakit.',
  '哎呀，一定很不舒服。先坐下来，告诉大人哪里痛。',
];
export const URGENT: Three = [
  'This is important. Call a grown-up right now, as loud as you can. If nobody comes, call 999.',
  'Ini penting. Panggil orang dewasa sekarang, sekuat yang boleh. Jika tiada sesiapa datang, telefon 999.',
  '这很重要。现在就大声叫大人。没有人来，就打999。',
];
export const OTHER: Three = [
  'You are doing the right thing. Call a grown-up right now. If nobody comes, call 999 and say where you are.',
  'Kamu buat perkara yang betul. Panggil orang dewasa sekarang. Jika tiada sesiapa datang, telefon 999 dan beritahu di mana kamu berada.',
  '你做得对。现在就叫大人来。没有人来，就打999，告诉他们你在哪里。',
];
