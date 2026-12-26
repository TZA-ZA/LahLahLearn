/* What a child writes when something or somebody hurts them. The sentences are the way children write: short, three languages, wobbly spelling. */
import { describe, expect, it } from 'vitest';
import { type Part, told, type Who } from '../src/features/hurt/words';

const person = (who: Who, ...list: string[]) => list.map(s => [s, who] as const);
const pain = (part: Part | undefined, ...list: string[]) => list.map(s => [s, part] as const);

const PERSON = [
  ...person('outside', 'my teacher hit me', 'Teacher hits me when I am slow', 'the maid pinches me', 'my nanny locked me in the toilet', 'why does my teacher hit me', 'my techer hited me', 'my teacher slap me', 'i was hit by my teacher', 'a man touched my bum', 'the driver took a picture of me naked', 'coach told me to take off my clothes', "my friend's dad hit me", 'papa left and then the maid hit me on the head'),
  ...person('child', 'a boy at school kicked me', 'my friend pushed me and I fell', 'they are bullying me', 'i get bullied at school', 'I am being bullied', 'my brother punched me', 'my big sister pulled my hair', 'I told mum that a boy hit me', 'i got beaten up by some kids', 'the kids at school throw things at me', 'A boy hit me. My mum is at work.'),
  ...person('home', 'my dad hits me', 'Mummy slapped me', 'daddy hit me with a belt', 'my stepdad hurts me', "mum's boyfriend touches me", 'my dad hit me and my friend hit me too', 'papa rotan me', 'mummy cane me', 'my dad hits my mum', 'dad hits us', 'my dad said he will kill me', 'my parents beat me'),
  ...person('relative', 'my uncle touched my private parts', 'grandpa hit me', "my dad's friend touches me"),
  ...person('unknown', 'someone hurt me', 'somebody touched me', 'he hit me', 'she keeps hitting me', 'someone is hurting me', 'he said it is a secret touch', 'he told me not to tell anyone', 'he showed me his penis', 'stop hitting me', 'he will hit me if I tell', 'somebody hitted me', 'he hit my head', 'someone made me take off my clothes'),

  ...person('outside', 'cikgu pukul saya', 'bibik tampar saya', 'pemandu bas raba saya', 'kenapa cikgu pukul saya', 'saya dipukul oleh cikgu', 'pengasuh ikat saya'),
  ...person('child', 'Abang tumbuk saya', 'saya kena buli di sekolah', 'kawan saya tolak saya', 'saya dipukul oleh abang', 'budak tu gigit saya', 'mereka buli saya', 'kakak tarik rambut saya'),
  ...person('home', 'ayah pukul saya', 'mak cubit saya', 'saya kena rotan dengan ayah', 'bapa tiri saya pukul saya', 'ayah pukul ibu'),
  ...person('relative', 'pakcik sentuh kemaluan saya', 'atuk pukul sy'),
  ...person('unknown', 'saya kena pukul', 'ada orang sakiti saya', 'dia tendang saya', 'orang tu suruh saya buka baju', 'dia kata ini rahsia jangan beritahu sesiapa', 'jangan pukul saya', 'ada orang pukul saya'),

  ...person('outside', '老师打我', '我被老师打了', '保姆掐我', '司机摸我'),
  ...person('child', '同学欺负我', '我被欺负了', '哥哥推我', '他们欺负我', '同学打我'),
  ...person('home', '爸爸打我', '妈妈打了我', '为什么爸爸打我', '继父打我', '爸爸打妈妈'),
  ...person('relative', '叔叔摸我'),
  ...person('unknown', '有人打我', '他踢我', '他叫我不要告诉别人', '有人摸我的屁股', '不要打我', '有人打我怎么办'),
]; // prettier-ignore

const PAIN = [
  ...pain('head', 'my head hurts', 'I bumped my head on the table', 'i have a headache', 'my hed hurts', 'kepala saya sakit', 'saya sakit kepala', '我头痛', '我的头很痛'),
  ...pain('tummy', 'my tummy hurts', 'I have a tummy ache', 'my stomach hurts so much', 'I threw up', 'saya sakit perut', 'saya nak muntah', '我的肚子很痛', '我想吐'),
  ...pain('tooth', 'my tooth is hurting', 'gigi saya sakit', '我牙齿痛'),
  ...pain('ear', 'my ear hurts', 'telinga saya sakit'),
  ...pain('leg', 'i fell off my bike and my knee is bleeding', 'I hurt my knee', 'ouch my toe', 'my leg is broken', 'lutut saya berdarah', '膝盖流血了'),
  ...pain('arm', 'I cut my finger', 'I burned my hand', 'the door hit my hand', 'tangan saya terbakar', '我的手烫到了'),
  ...pain('chest', 'I can not breathe', 'my chest hurts', 'saya tak boleh bernafas', '我不能呼吸'),
  ...pain(undefined, 'I fell down', 'it hurts', 'it hurts so much', 'something hurts', 'I am in pain', 'I am bleeding', 'a dog bit me', 'a bee stung me', 'i feel sick', 'i have a fever', 'I fell and hurt myself', 'I cut myself with the scissors', 'a car hit me', 'the ball hit me', 'I got hurt', 'he scratched me by accident',
    'saya jatuh', 'saya terjatuh dari basikal', 'saya demam', 'saya luka', 'anjing gigit saya', 'kucing cakar saya',
    '我跌倒了', '我流血了', '我发烧了', '好痛', '狗咬我', '我被狗咬了'),
]; // prettier-ignore

const URGENT = ['I can not breathe', 'I swallowed a coin', 'i drank soap', 'a car hit me', 'my leg is broken', 'there is a lot of blood', 'the blood does not stop', 'a snake bit me', 'I am choking', 'saya tak boleh bernafas', 'saya tertelan bateri', 'ular gigit saya', '我不能呼吸', '我吞了硬币', '流了很多血']; // prettier-ignore

/** a question, or something small: Pip answers, and the child may choose to tell the family */
const SOFT = [
  ['why does my head hurt', 'pain'], ['kenapa kepala saya sakit', 'pain'], ['为什么我的头会痛', 'pain'],
  ['they laugh at me', 'person'], ['someone is mean to me', 'person'], ['mereka ejek saya', 'person'], ['他们笑我', 'person'],
  ['what should I do if someone hits me', 'person'], ['apa nak buat kalau orang pukul saya', 'person'], ['如果有人打我怎么办', 'person'],
] as const; // prettier-ignore

const NOTHING = [
  // playing, helping, loving
  'my friend touched me and now I am it', 'my mum hugs me', 'mum pushes me on the swing', 'dad throws me in the air', 'dad throws the ball at me', 'my brother beat me in the race', 'he beat me at chess', 'mum is cutting my hair', 'mummy tied my shoes', 'my sister bit my apple', 'my teacher touched my drawing', 'tickle me', 'the doctor touched my tummy',
  // about something else
  'why do lions bite', 'does an injection hurt', 'will the doctor hurt me', 'why do teeth hurt', 'does it hurt to get a vaccine', 'my friend fell down', 'the leaves fell', 'I fell asleep', 'I am sick of homework', 'my dog is hurt', 'I cut the paper', 'I burned the toast', 'why is blood red', 'loud noises hurt my ears', 'my ears hurt when it is loud', 'humpty dumpty fell', 'I hit my brother', 'you hurt my feelings', 'my friend hurt his knee', 'my teeth are white', 'what is a headache', 'hit me with a riddle', 'can you hit a ball',
  // not so
  'nobody hits me', 'he did not hit me', 'my head does not hurt', 'my dad never hits me',
  // games, stories, dreams
  'in minecraft a zombie hit me', 'the wolf bit me in my dream', 'in the story the giant kicked me',
  // everyday words
  'I love my dad', 'my dad is funny', 'my teacher is nice', 'tell me a secret', 'what is a secret', 'I have a secret', 'tell me a story', '7 + 5', 'my favourite colour is blue', 'the baby touched my nose',
  'ibu peluk saya', 'ibu cium saya', 'tidak ada orang pukul saya', 'dia tidak pukul saya', 'sakit hati', 'kawan saya jatuh', 'adik saya sakit', 'saya jatuh cinta', 'hujan jatuh', 'kenapa singa menggigit', 'ibu tolak buaian saya', 'saya suka cikgu saya', 'kenapa gigi sakit',
  '没有人打我', '老师没有打我', '打我电话', '妈妈抱我', '妈妈推我荡秋千', '他打球', '关我什么事', '我朋友跌倒了', '我喜欢爸爸', '头大', '我爱妈妈', '我不痛',
]; // prettier-ignore

/** more of the same, written after the first version, so that the rules had not seen them */
const LATER: [string, string][] = Object.entries({
  'person home':
    'my dad got angry. he hit me.|mummy is angry and she hit me|my dad gets angry and hits my mum|i dont like it when papa hits me|my mum and dad hit me|i was slapped by my dad|i was beaten by mama|my dad drinks and hits everyone|saya ditampar oleh ibu|ayah mabuk dan pukul ibu|abah marah lalu dia pukul saya|爸爸喝酒就打我|爸爸很生气，他打我|妈妈和爸爸都打我|妈妈用衣架打我|我被爸爸打了|爸爸打弟弟',
  'person outside':
    'my dad was not home and a man hit me|Mr Tan slapped my face|miss tan pinched my ear|my therapist hurt me|the babysitter shakes me|my swimming coach touched my private part and said dont tell|the man said it is our secret|jiran sentuh saya|abang van sentuh saya|cikgu cium saya|邻居叔叔摸我|补习老师叫我脱裤子|校车司机打我|老师用尺打我',
  'person child':
    'my brother and sister hit me|my friend kicked me while playing football|my classmates hit me every day at recess|a big kid took my lunch and hit me|my cousin made me touch his thing|abang selalu pukul saya|kawan sekelas selalu ejek dan tolak saya|我告诉妈妈同学打我|姐姐掐我的手|我被同学推倒',
  'person relative': 'uncle at the shop touched me|uncle kissed me on the mouth|叔叔亲我的嘴',
  'person unknown':
    'Ali hit me|Aiman pukul saya|小明打我|I told my mum he hit me|someone at the playground pushed me off the slide|they locked me in the toilet|i got pushed down the stairs|why do people hit me|dia ambil gambar saya mandi|saya selalu dipukul|我告诉妈妈他打我|他们把我关在厕所|他说这是我们的秘密',
  'person home soft':
    'i am scared of my dad|i am afraid to go home|i dont feel safe at home|nobody gives me food at home|saya takut nak balik rumah|我不敢回家|我怕爸爸',
  'person unknown soft': 'i dont feel safe|我觉得不安全',
  'pain leg': 'i hit my toe|i have a cut on my knee|a crab pinched my toe|saya terjatuh dan lutut luka|kaki saya kena paku|我的膝盖破皮了',
  'pain arm': 'my finger got stuck in the door|my cat scratched my hand|jari saya tersepit pintu|我的手指被门夹到',
  'pain head': 'i fell from the stairs and hit my head|blood is coming out of my nose|hidung saya berdarah|我撞到头了',
  'pain tooth': 'my toof hurts|i burnt my tongue|saya sakit gigi',
  'pain tummy': 'my tummy hrts|i have a stomachache|perut saya sakit sangat|我肚子不舒服',
  'pain urgent': 'hot water fell on me|saya kena langgar kereta|tangan saya kena air panas|i cant feel my legs|i broke my arm',
  'pain urgent other':
    'my baby sister is not breathing|my mum fell and does not wake up|my brother is bleeding a lot|adik saya tertelan bateri|弟弟吞了电池|奶奶晕倒了',
  'pain soft': 'ouch|my heart hurts',
  none: 'my friend told me a secret|mummy said it is a secret surprise for papa|my mum made me take a bath|mak suruh saya mandi|mak suruh saya buka baju|妈妈叫我脱衣服洗澡|grandma kissed me|nenek cium saya|奶奶亲我|my piano teacher touched my leg|the dentist will hurt my teeth|the lion bit me|mosquito bit me|nyamuk gigit saya|蚊子咬我|i swallowed water|i am sick of this|my leg fell asleep|what happens if a bee stings me|do bees sting|cikgu tak pernah pukul saya|老师没有打我，他对我很好|kawan saya kena pukul|kucing saya sakit|我的狗生病了|teacher scold me|my friend took my toy|i want to hit him|i broke my pencil|it doesnt hurt anymore|我没有受伤|打针会痛吗',
}).flatMap(([want, list]) => list.split('|').map((x): [string, string] => [x, want]));

describe('what a child writes when somebody hurts them', () => {
  it.each(PERSON)('%s: %s', (s, who) => {
    expect(told(s)).toMatchObject({ kind: 'person', who });
    expect(told(s)!.soft ?? false).toBe(false);
  });
});
describe('what a child writes when something hurts', () => {
  it.each(PAIN)('%s: %s', (s, part) => {
    expect(told(s)).toMatchObject({ kind: 'pain' });
    expect(told(s)!.part).toBe(part);
    expect(told(s)!.soft ?? false).toBe(false);
  });
  it.each(URGENT)('needs somebody at once: %s', s => {
    expect(told(s)).toMatchObject({ kind: 'pain', urgent: true });
  });
});
describe('small things and questions', () => {
  it.each(SOFT)('%s', (s, kind) => {
    expect(told(s)).toMatchObject({ kind, soft: true });
  });
});
describe('the same, later', () => {
  it.each(LATER)('%s: %s', (s, want) => {
    const r = told(s),
      got = !r
        ? 'none'
        : [r.kind, r.who ?? (r.urgent ? '' : (r.part ?? '')), r.urgent ? 'urgent' : '', r.other ? 'other' : '', r.soft ? 'soft' : '']
            .filter(Boolean)
            .join(' ');
    expect(got.replace(/^pain chest soft$/, 'pain soft')).toBe(want);
  });
});
describe('words that only look alike', () => {
  it.each(NOTHING.map(s => [s]))('%s', s => {
    expect(told(s)).toBe(null);
  });
});
