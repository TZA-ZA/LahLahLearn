// What the family reads in an alert, in their own language. Everything is written here: words of a child or from a request never get in.
export type Lang = 'en' | 'ms' | 'zh';
type T3 = readonly [en: string, ms: string, zh: string];
export const langOf = (v: unknown): Lang => (v === 'ms' || v === 'zh' ? v : 'en');
const say = (t: T3, l: Lang, name: string): string => t[l === 'ms' ? 1 : l === 'zh' ? 2 : 0].replaceAll('{n}', name);

/** What Safety watch saw. Told to the parents and to the emergency contacts, except "hits", which is for the parents.
    The app shows the same sentences, so what a parent reads in the email is what the alert in the app says. */
export const SAW = {
  fall: ['{n} may have fallen', '{n} mungkin terjatuh', '{n}可能摔倒了'],
  cries: ['{n} may have fallen and is crying', '{n} mungkin terjatuh dan sedang menangis', '{n}可能摔倒了，正在哭'],
  still: ['{n} has been lying very still', '{n} sudah lama terbaring tanpa bergerak', '{n}躺着很久没有动'],
  slump: ['{n} has been slumped over without moving', '{n} terkulai tanpa bergerak', '{n}趴着或歪着，很久没有动'],
  away: ["{n} has been out of the camera's view for a while", '{n} sudah lama tidak kelihatan dalam kamera', '{n}离开镜头已经有一段时间'],
  help: ['{n} pressed the Help button', '{n} menekan butang Tolong', '{n}按了求助按钮'],
  hits: ['{n} hit their own head several times', '{n} memukul kepala sendiri beberapa kali', '{n}打了自己的头好几下'],
} satisfies Record<string, T3>;
export type Saw = keyof typeof SAW;

/** What a child told Pip or showed with a picture. For the parents only. */
export const HURT = ['pain', 'person', 'words'] as const;
export type Hurt = (typeof HURT)[number];
const PART: Record<string, T3> = {
  head: ['head', 'kepala', '头'],
  eye: ['eye', 'mata', '眼睛'],
  ear: ['ear', 'telinga', '耳朵'],
  tooth: ['teeth or mouth', 'gigi atau mulut', '牙齿或嘴巴'],
  throat: ['throat', 'tekak', '喉咙'],
  chest: ['chest or breathing', 'dada atau pernafasan', '胸口或呼吸'],
  tummy: ['tummy', 'perut', '肚子'],
  back: ['back or shoulder', 'belakang atau bahu', '背或肩膀'],
  arm: ['arm or hand', 'lengan atau tangan', '手臂或手'],
  leg: ['leg or foot', 'kaki', '腿或脚'],
};
const BY: Record<string, T3> = {
  child: ['another child', 'kanak-kanak lain', '别的孩子'],
  outside: ['a grown-up who is not family', 'orang dewasa yang bukan keluarga', '不是家人的大人'],
  relative: ['a relative', 'saudara-mara', '亲戚'],
};
const DETAIL: Record<Hurt, string[]> = { pain: [...Object.keys(PART), 'other'], person: Object.keys(BY), words: [] };
export const detailOf = (kind: Hurt, v: unknown): string => (typeof v === 'string' && DETAIL[kind].includes(v) ? v : '');

const TX = {
  needs: ['⚠ {n} needs you now', '⚠ {n} memerlukan anda sekarang', '⚠ {n}现在需要您'],
  hurts: ['{n} says that something hurts', '{n} berkata ada yang sakit', '{n}说有地方痛'],
  pain: ['{n} told Pip that something hurts.', '{n} memberitahu Pip bahawa ada yang sakit.', '{n}告诉Pip有地方痛。'],
  where: ['Where: {x}.', 'Di mana: {x}.', '哪里：{x}。'],
  other: [
    '{n} told Pip that somebody near them needs help.',
    '{n} memberitahu Pip bahawa seseorang berdekatan memerlukan bantuan.',
    '{n}告诉Pip身边有人需要帮助。',
  ],
  urgent: [
    'It sounds serious. Go to them now, or call somebody who is close by. In danger, call 999.',
    'Ia kedengaran serius. Pergi kepadanya sekarang, atau hubungi seseorang yang berdekatan. Jika bahaya, telefon 999.',
    '听起来很严重。请现在就过去，或打电话给附近的人。有危险请打999。',
  ],
  look: [
    'Please look after {n} now, and ask where it hurts. If it is serious, call 999.',
    'Sila jaga {n} sekarang dan tanya di mana yang sakit. Jika serius, telefon 999.',
    '请现在照顾{n}，问问哪里痛。严重的话请打999。',
  ],
  person: [
    '{n} told Pip that somebody hurt them.',
    '{n} memberitahu Pip bahawa seseorang telah menyakitinya.',
    '{n}告诉Pip有人伤害了孩子。',
  ],
  by: ['As Pip understood it: {x}.', 'Menurut apa yang Pip faham: {x}.', 'Pip的理解是：{x}。'],
  words: [
    '{n} wrote something to Pip that may mean they are upset or unsafe.',
    '{n} menulis sesuatu kepada Pip yang mungkin bermaksud dia sedih atau tidak selamat.',
    '{n}对Pip写的话，可能表示孩子很难过或不安全。',
  ],
  read: [
    'Pip reads words and can misunderstand. The words themselves are not kept and not sent.',
    'Pip membaca perkataan dan boleh tersalah faham. Perkataan itu sendiri tidak disimpan dan tidak dihantar.',
    'Pip靠读文字来判断，可能会误解。孩子写的原话不会保存，也不会发送。',
  ],
  time: ['Time: {x}', 'Masa: {x}', '时间：{x}'],
  watch: [
    "Safety watch runs on the child's device. No video or pictures are recorded or sent; only this alert. It can miss a fall or raise a false alarm, so it does not replace a grown-up nearby.",
    'Pemantau keselamatan berjalan pada peranti anak. Tiada video atau gambar dirakam atau dihantar; hanya makluman ini. Ia boleh terlepas kejadian jatuh atau memberi amaran palsu, jadi ia tidak menggantikan orang dewasa yang berada dekat.',
    '安全守护在孩子的设备上运行，不会录制或发送视频和照片，只发送这条提醒。它可能漏掉跌倒，也可能误报，所以不能代替身边的大人。',
  ],
  silent: [' and did not answer "Are you okay?"', ' dan tidak menjawab "Kamu okey?"', '，而且没有回答“你还好吗？”'],
  check: [
    'Please check on {n} now. If anyone is hurt, call 999 (Malaysia) or your local emergency number.',
    'Sila jenguk {n} sekarang. Jika ada yang cedera, telefon 999 (Malaysia) atau nombor kecemasan tempatan anda.',
    '请现在去看看{n}。如果有人受伤，请拨打999（马来西亚）或当地的紧急电话。',
  ],
  calm: [
    'Go to {n} and stay close. Speak softly, put something soft between the hand and the head, and make it quiet and dim. If it happens often or leaves marks, ask a doctor or a therapist.',
    'Pergi kepada {n} dan berada dekat. Bercakap perlahan, letak sesuatu yang lembut antara tangan dan kepala, dan jadikan bilik senyap dan malap. Jika kerap berlaku atau meninggalkan kesan, tanya doktor atau ahli terapi.',
    '请到{n}身边陪着。轻声说话，在手和头之间垫上软的东西，让环境安静、昏暗一点。如果经常发生或留下伤痕，请咨询医生或治疗师。',
  ],
  okay: ['{n} says they are okay now', '{n} berkata dia sudah okey', '{n}说现在没事了'],
  tapped: [
    '{n} tapped "I\'m okay" after the Safety watch alert.',
    '{n} menekan "Saya okey" selepas makluman Pemantau keselamatan.',
    '安全守护发出提醒后，{n}按了“我没事”。',
  ],
  contacts: ['Emergency contacts:', 'Hubungan kecemasan:', '紧急联系人：'],
} satisfies Record<string, T3>;
/** What to do when a child says that somebody hurt them. After the advice of child protection services such as the NSPCC. */
const LISTEN: T3[] = [
  [
    'Stay calm and listen. Let {n} tell it in their own words, without question after question.',
    'Bertenang dan dengar. Biar {n} bercerita dengan kata-katanya sendiri, tanpa soalan bertubi-tubi.',
    '保持冷静，好好听。让{n}用自己的话说，不要一直追问。',
  ],
  [
    'Say that it is not their fault, and that it was right to tell.',
    'Katakan bahawa ini bukan salahnya, dan dia betul kerana memberitahu.',
    '告诉孩子这不是他的错，说出来是对的。',
  ],
  [
    'Write down what was said, with the day and the time.',
    'Catat apa yang dikatakan, dengan hari dan masanya.',
    '把孩子说的话记下来，写上日期和时间。',
  ],
  [
    'Do not question the other person yourself. Leave that to those who are trained for it.',
    'Jangan soal orang itu sendiri. Serahkan kepada mereka yang terlatih.',
    '不要自己去质问对方，交给受过训练的人处理。',
  ],
  [
    'Did a grown-up hurt or touch {n}? Call Talian Kasih on 15999 or write on WhatsApp to 019-261 5999, day and night. In danger, call the police on 999. See a doctor if {n} is injured.',
    'Adakah orang dewasa menyakiti atau menyentuh {n}? Hubungi Talian Kasih di 15999 atau WhatsApp 019-261 5999, siang dan malam. Jika bahaya, telefon polis di 999. Jumpa doktor jika {n} cedera.',
    '是大人伤害或触碰了{n}吗？请拨打Talian Kasih 15999，或用WhatsApp联系019-261 5999，日夜都有人。有危险请打999报警。{n}受伤了就去看医生。',
  ],
];
const STAY: T3[] = [
  [
    'Go to {n} now and stay together. Ask calmly how they feel, and listen.',
    'Pergi kepada {n} sekarang dan temani dia. Tanya perasaannya dengan tenang, dan dengar.',
    '现在就去{n}身边陪着。平静地问孩子的感受，好好听。',
  ],
  [
    'Put away anything that could be used to get hurt.',
    'Simpan apa-apa yang boleh digunakan untuk mencederakan diri.',
    '把可能弄伤自己的东西收好。',
  ],
  [
    'You can talk to somebody too: Talian HEAL 15555 or Befrienders KL 03-7627 2929. In danger, call 999.',
    'Anda juga boleh bercakap dengan seseorang: Talian HEAL 15555 atau Befrienders KL 03-7627 2929. Jika bahaya, telefon 999.',
    '您也可以找人谈谈：Talian HEAL 15555，或Befrienders KL 03-7627 2929。有危险请打999。',
  ],
];

export interface Letter {
  subject: string;
  /** the first line, bold */
  line: string;
  /** more lines under it */
  more: string[];
  /** steps, as a numbered list */
  steps: string[];
  foot: string;
}
export function hurtLetter(kind: Hurt, detail: string, urgent: boolean, l: Lang, name: string): Letter {
  const s = (t: T3): string => say(t, l, name),
    foot = s(TX.read);
  if (kind === 'person')
    return {
      subject: s(TX.needs),
      line: s(TX.person),
      more: BY[detail] ? [s(TX.by).replace('{x}', s(BY[detail]!))] : [],
      steps: LISTEN.map(s),
      foot,
    };
  if (kind === 'words') return { subject: s(TX.needs), line: s(TX.words), more: [], steps: STAY.map(s), foot };
  const other = detail === 'other';
  return {
    subject: urgent ? s(TX.needs) : s(TX.hurts),
    line: s(other ? TX.other : TX.pain),
    more: [...(PART[detail] ? [s(TX.where).replace('{x}', s(PART[detail]!))] : []), s(urgent || other ? TX.urgent : TX.look)],
    steps: [],
    foot,
  };
}
export function watchLetter(kind: Saw | 'okay', answered: boolean | undefined, l: Lang, name: string): Letter {
  const s = (t: T3): string => say(t, l, name),
    foot = s(TX.watch);
  if (kind === 'okay') return { subject: s(TX.okay), line: s(TX.tapped), more: [], steps: [], foot };
  const end = l === 'zh' ? '。' : '.';
  return {
    subject: s(TX.needs),
    line: s(SAW[kind]) + (answered === false ? s(TX.silent) : '') + end,
    more: [s(kind === 'hits' ? TX.calm : TX.check)],
    steps: [],
    foot,
  };
}
export const timeLine = (l: Lang, at: Date, zone: string): string =>
  say(TX.time, l, '').replace(
    '{x}',
    new Intl.DateTimeFormat(l === 'ms' ? 'ms-MY' : l === 'zh' ? 'zh-CN' : 'en-GB', {
      timeZone: zone,
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(at),
  );
export const contactsLine = (l: Lang): string => say(TX.contacts, l, '');
