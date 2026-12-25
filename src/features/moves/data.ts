/* Dances and move breaks. Every step has a short film of a friend doing it, made in the studio (tools/studio).
   Texts are [English, Bahasa Melayu, Chinese]. */
import { language } from '../kit/app';

export type T3 = readonly [string, string, string];
export const say3 = (x: T3): string => x[{ en: 0, ms: 1, zh: 2 }[language()]]!;

/** One beat of every film lasts two thirds of a second: 90 beats a minute, a calm walking pace. */
export const BEAT = 2 / 3;

/** How long each film is, in beats, and how many beats one go takes. */
export const FILMS = {
  stand: [8, 0],
  rest: [8, 0],
  clap: [4, 1],
  jump: [4, 2],
  sway: [4, 4],
  spin: [8, 8],
  freeze: [8, 0],
  wave: [4, 2],
  flap: [4, 1],
  reach: [8, 8],
  heart: [8, 0],
  breathe: [12, 12],
  robot: [4, 1],
  march: [4, 1],
  stomp: [4, 1],
  elephant: [8, 2],
  star: [4, 2],
  kangaroo: [4, 2],
  bunny: [4, 1],
  penguin: [4, 1],
  cross: [4, 2],
  flamingo: [8, 0],
  tree: [12, 0],
  wiggle: [8, 4],
  hug: [8, 8],
  rocket: [8, 8],
  frog: [4, 4],
  toes: [8, 8],
  bear: [8, 1],
  puppy: [8, 1],
  stretch: [8, 8],
  curl: [12, 0],
  superman: [8, 8],
  wallpush: [8, 8],
  'a-happy': [8, 0],
  'a-sad': [8, 0],
  'a-angry': [12, 0],
  'a-sleepy': [12, 0],
  'a-ice': [8, 0],
  'a-car': [8, 0],
  'a-chef': [8, 0],
  'a-hero': [8, 0],
  'a-sing': [8, 0],
} as const satisfies Record<string, readonly [number, number]>;
export type FilmId = keyof typeof FILMS;

export interface Step {
  film: FilmId;
  text: T3;
  /** count this many goes, then move on */
  count?: number;
  /** seconds to do it when there is nothing to count */
  secs?: number;
  /** start counting at 1 again after this many */
  cycle?: number;
}
export type Feel = 'calm' | 'wake' | 'balance' | 'strong' | 'focus';
export interface Routine {
  id: string;
  name: T3;
  steps: Step[];
  /** which kind of music */
  tune: 'happy' | 'animal' | 'calm' | 'robot' | 'jungle';
  feel?: Feel;
}

const s = (film: FilmId, en: string, ms: string, zh: string, count?: number, secs?: number): Step => ({
  film,
  text: [en, ms, zh],
  count,
  secs,
  cycle: film === 'clap' ? 4 : undefined,
});

export const FEELS: { id: Feel; name: T3; pic: FilmId }[] = [
  { id: 'calm', name: ['Calm', 'Tenang', '平静'], pic: 'hug' },
  { id: 'wake', name: ['Wake up', 'Cergas', '提神'], pic: 'star' },
  { id: 'balance', name: ['Balance', 'Imbangan', '平衡'], pic: 'flamingo' },
  { id: 'strong', name: ['Strong', 'Kuat', '力量'], pic: 'bear' },
  { id: 'focus', name: ['Focus', 'Fokus', '专注'], pic: 'cross' },
];

export const DANCES: Routine[] = [
  {
    id: 'happy',
    name: ['The Happy Dance', 'Tarian Gembira', '开心舞'],
    tune: 'happy',
    steps: [
      s(
        'clap',
        'Clap your hands. Count with me: 1, 2, 3, 4!',
        'Tepuk tangan. Kira bersama saya: 1, 2, 3, 4!',
        '拍拍手，跟我一起数：1、2、3、4！',
        12,
      ),
      s('jump', 'Bend your knees, then jump up high!', 'Bengkokkan lutut, kemudian lompat tinggi!', '先弯弯膝盖，再高高跳起来！', 6),
      s(
        'sway',
        'Arms up. Sway one way, then the other.',
        'Angkat tangan. Hayun ke sini, kemudian ke sana.',
        '举起双手，往这边摇，再往那边摇。',
        4,
      ),
      s(
        'spin',
        'Arms out. Turn around slowly, step by step.',
        'Depakan tangan. Pusing perlahan-lahan, selangkah demi selangkah.',
        '张开双臂，一步一步慢慢转一圈。',
        2,
      ),
      s(
        'freeze',
        'Dance a little… then freeze like a statue!',
        'Menari sedikit… kemudian kaku seperti patung!',
        '先跳一跳……然后像雕像一样不动！',
        0,
        11,
      ),
      s('wave', 'Wave both arms up high. Well done!', 'Lambai kedua-dua tangan tinggi-tinggi. Syabas!', '双手举高挥一挥。真棒！', 6),
    ],
  },
  {
    id: 'animal',
    name: ['The Animal Dance', 'Tarian Haiwan', '动物舞'],
    tune: 'animal',
    steps: [
      s(
        'frog',
        'Squat down low, then leap like a frog.',
        'Cangkung rendah-rendah, kemudian lompat seperti katak.',
        '蹲得低低的，然后像青蛙一样跳起来。',
        4,
      ),
      s(
        'elephant',
        'One arm is your trunk. Stomp slowly like an elephant.',
        'Sebelah tangan jadi belalai. Hentak kaki perlahan seperti gajah.',
        '一只手当鼻子，像大象一样慢慢踏步。',
        8,
      ),
      s('flap', 'Flap your arms like a bird.', 'Kepakkan tangan seperti burung.', '像小鸟一样拍动双臂。', 12),
      s(
        'wiggle',
        'Hands together. Wiggle like a snake, slow and low.',
        'Rapatkan tangan. Meliuk seperti ular, perlahan dan rendah.',
        '双手合在一起，像蛇一样慢慢扭，越扭越低。',
        4,
      ),
      s(
        'stretch',
        'Hands and knees on the floor. Stretch long like a cat.',
        'Tangan dan lutut di lantai. Regangkan badan seperti kucing.',
        '双手和膝盖着地，像猫一样伸个长长的懒腰。',
        2,
      ),
      s(
        'curl',
        'Curl up small like a sleepy bear.',
        'Meringkuk kecil seperti beruang yang mengantuk.',
        '缩成小小一团，像困了的小熊。',
        0,
        12,
      ),
    ],
  },
  {
    id: 'calm',
    name: ['The Calm Stretch', 'Regangan Tenang', '安静伸展'],
    tune: 'calm',
    steps: [
      s(
        'reach',
        'Reach both arms up to the sky. Stand on your toes.',
        'Capai langit dengan kedua-dua tangan. Jengket sedikit.',
        '双手伸向天空，踮起脚尖。',
        3,
      ),
      s('heart', 'Bring your hands together at your heart.', 'Rapatkan kedua-dua tangan di dada.', '双手合十，放在胸前。', 0, 12),
      s('toes', 'Slowly bend down and touch your toes.', 'Tunduk perlahan-lahan dan sentuh jari kaki.', '慢慢弯下腰，碰碰脚趾。', 3),
      s(
        'tree',
        'Stand on one leg. Your arms are branches.',
        'Berdiri dengan sebelah kaki. Tangan kamu ialah dahan.',
        '单脚站立，手臂就是树枝。',
        0,
        16,
      ),
      s(
        'breathe',
        'Arms float up: breathe in. Arms float down: breathe out.',
        'Tangan naik: tarik nafas. Tangan turun: hembus nafas.',
        '手臂慢慢升起：吸气。手臂慢慢放下：呼气。',
        3,
      ),
    ],
  },
  {
    id: 'robot',
    name: ['The Robot Dance', 'Tarian Robot', '机器人舞'],
    tune: 'robot',
    steps: [
      s(
        'robot',
        'Robot arms! One up, one down. Beep, boop.',
        'Tangan robot! Satu ke atas, satu ke bawah. Bip, bup.',
        '机器人手臂！一上一下。哔，啵。',
        12,
      ),
      s(
        'march',
        'March like a robot. Knees up high.',
        'Berkawat seperti robot. Angkat lutut tinggi-tinggi.',
        '像机器人一样踏步，膝盖抬高。',
        12,
      ),
      s('spin', 'Turn all the way around. Whirr!', 'Pusing satu bulatan penuh. Wirr!', '转一整圈。呜呜！', 2),
      s(
        'star',
        'Star jumps! Arms and legs out, then in.',
        'Lompat bintang! Tangan dan kaki buka, kemudian tutup.',
        '开合跳！手脚张开，再收回来。',
        6,
      ),
      s('freeze', 'Battery low… freeze!', 'Bateri lemah… kaku!', '电量不足……停住！', 0, 11),
    ],
  },
  {
    id: 'jungle',
    name: ['The Jungle Dance', 'Tarian Rimba', '丛林舞'],
    tune: 'jungle',
    steps: [
      s(
        'kangaroo',
        'Paws up. Jump like a kangaroo. Boing!',
        'Angkat tangan. Lompat seperti kanggaru. Boing!',
        '举起小爪子，像袋鼠一样跳。蹦！',
        6,
      ),
      s(
        'penguin',
        'Arms down. Waddle like a penguin.',
        'Tangan ke bawah. Berjalan terkedek-kedek seperti penguin.',
        '手臂放下，像企鹅一样摇摇摆摆地走。',
        12,
      ),
      s(
        'flamingo',
        'Stand on one leg like a flamingo. Arms out.',
        'Berdiri dengan sebelah kaki seperti flamingo. Depakan tangan.',
        '像火烈鸟一样单脚站，双臂张开。',
        0,
        11,
      ),
      s(
        'bunny',
        'Hop like a bunny. Small, soft hops.',
        'Lompat seperti arnab. Lompatan kecil dan lembut.',
        '像小兔子一样跳，小小的、轻轻的。',
        10,
      ),
      s('wave', 'Wave goodbye to the jungle!', 'Lambai selamat tinggal kepada rimba!', '向丛林挥手说再见！', 6),
    ],
  },
];

export const MOVES: Routine[] = [
  {
    id: 'hug',
    name: ['Big squeeze hug', 'Peluk erat', '大大的拥抱'],
    feel: 'calm',
    tune: 'calm',
    steps: [
      s('hug', 'Cross your arms over your chest.', 'Silangkan tangan di dada.', '双臂在胸前交叉。', 1),
      s('hug', 'Squeeze tight, then let go. Three times.', 'Peluk erat, kemudian lepaskan. Tiga kali.', '抱紧自己，再放开。做三次。', 3),
      s('breathe', 'Breathe in. Breathe out slowly.', 'Tarik nafas. Hembus perlahan-lahan.', '吸气，慢慢呼气。', 2),
    ],
  },
  {
    id: 'turtle',
    name: ['Turtle rest', 'Rehat kura-kura', '乌龟休息'],
    feel: 'calm',
    tune: 'calm',
    steps: [
      s('curl', 'Kneel down and curl up small.', 'Melutut dan meringkuk kecil.', '跪下来，缩成小小一团。', 0, 10),
      s(
        'curl',
        'You are safe in your shell. Breathe slowly.',
        'Kamu selamat dalam cangkerang. Bernafas perlahan-lahan.',
        '你在壳里很安全，慢慢呼吸。',
        0,
        16,
      ),
      s('rest', 'Come out slowly when you are ready.', 'Keluar perlahan-lahan apabila kamu bersedia.', '准备好了，就慢慢出来。', 0, 9),
    ],
  },
  {
    id: 'wall',
    name: ['Wall push', 'Tolak dinding', '推墙'],
    feel: 'calm',
    tune: 'calm',
    steps: [
      s(
        'wallpush',
        'Stand facing a wall. Hands flat on it.',
        'Berdiri menghadap dinding. Letak tapak tangan padanya.',
        '面对墙站好，手掌贴在墙上。',
        1,
      ),
      s(
        'wallpush',
        'Push hard, then rest. Do it four times.',
        'Tolak kuat-kuat, kemudian rehat. Buat empat kali.',
        '用力推，再休息。做四次。',
        4,
      ),
      s('rest', 'Let go. Shake your arms. Feel calm.', 'Lepaskan. Goyangkan tangan. Rasa tenang.', '放开，甩甩手，感觉平静。', 0, 9),
    ],
  },
  {
    id: 'star',
    name: ['Starfish jumps', 'Lompat bintang', '海星跳'],
    feel: 'wake',
    tune: 'happy',
    steps: [
      s('stand', 'Feet together, arms down.', 'Rapatkan kaki, tangan di sisi.', '双脚并拢，双手放下。', 0, 6),
      s(
        'star',
        'Jump! Arms and legs out like a star. Do 10.',
        'Lompat! Buka tangan dan kaki seperti bintang. Buat 10 kali.',
        '跳！手脚张开像星星。做10次。',
        10,
      ),
      s('breathe', 'Slow breath. Well done!', 'Tarik nafas perlahan. Syabas!', '慢慢呼吸。真棒！', 1),
    ],
  },
  {
    id: 'frog',
    name: ['Frog jumps', 'Lompat katak', '青蛙跳'],
    feel: 'wake',
    tune: 'animal',
    steps: [
      s('frog', 'Squat down low. Hands touch the floor.', 'Cangkung rendah-rendah. Tangan menyentuh lantai.', '蹲得低低的，双手碰地。', 1),
      s('frog', 'Jump up high like a frog. Do 5.', 'Lompat tinggi seperti katak. Buat 5 kali.', '像青蛙一样高高跳起。做5次。', 5),
      s('breathe', 'Stand still. Breathe in and out.', 'Berdiri diam. Tarik dan hembus nafas.', '站好，吸气，呼气。', 1),
    ],
  },
  {
    id: 'bunny',
    name: ['Bunny hops', 'Lompat arnab', '兔子跳'],
    feel: 'wake',
    tune: 'jungle',
    steps: [
      s(
        'bunny',
        'Hold your hands up like bunny paws. Small hops.',
        'Angkat tangan seperti arnab. Lompatan kecil.',
        '把手举起来像兔子，小小地跳。',
        8,
      ),
      s('bunny', 'Hop 10 more. Land softly.', 'Lompat 10 kali lagi. Mendarat dengan lembut.', '再跳10次，轻轻落地。', 10),
      s('rest', 'Stop. Stand still and rest.', 'Berhenti. Berdiri diam dan berehat.', '停下来，站好休息。', 0, 9),
    ],
  },
  {
    id: 'rocket',
    name: ['Rocket blast-off', 'Roket berlepas', '火箭发射'],
    feel: 'wake',
    tune: 'robot',
    steps: [
      s('rocket', 'Crouch down small. 3, 2, 1… blast off!', 'Cangkung kecil-kecil. 3, 2, 1… berlepas!', '缩小蹲下。3、2、1……发射！', 1),
      s('rocket', 'Do 4 rocket jumps. Arms up high!', 'Buat 4 lompatan roket. Angkat tangan tinggi!', '做4次火箭跳，手举高！', 4),
      s('breathe', 'Float back down. Slow breath.', 'Terapung turun semula. Tarik nafas perlahan.', '慢慢飘下来，深呼吸。', 1),
    ],
  },
  {
    id: 'flamingo',
    name: ['Flamingo stand', 'Berdiri flamingo', '火烈鸟站'],
    feel: 'balance',
    tune: 'jungle',
    steps: [
      s(
        'flamingo',
        'Stand on one leg. Arms out to help you balance.',
        'Berdiri dengan sebelah kaki. Depakan tangan untuk imbangan.',
        '单脚站立，张开双臂帮助平衡。',
        0,
        11,
      ),
      s('flamingo', 'Now the other leg. Count to 5.', 'Sekarang kaki sebelah lagi. Kira sampai 5.', '换另一只脚，数到5。', 0, 11),
      s('rest', 'Both feet down. Great balance!', 'Kedua-dua kaki di lantai. Imbangan yang hebat!', '双脚放下。平衡得真好！', 0, 9),
    ],
  },
  {
    id: 'tree',
    name: ['Tree pose', 'Gaya pokok', '大树式'],
    feel: 'balance',
    tune: 'calm',
    steps: [
      s(
        'tree',
        'Put one foot on your other leg. Arms up like branches.',
        'Letak satu tapak kaki pada kaki yang satu lagi. Angkat tangan seperti dahan.',
        '把一只脚放在另一条腿上，手臂像树枝一样举起。',
        0,
        16,
      ),
      s(
        'tree',
        'Now the other side. Sway a little in the wind.',
        'Sekarang sebelah lagi. Hayun sedikit ditiup angin.',
        '换另一边，在风里轻轻摇一摇。',
        0,
        16,
      ),
      s('breathe', 'Slowly come back. Breathe.', 'Kembali perlahan-lahan. Bernafas.', '慢慢回来，呼吸。', 1),
    ],
  },
  {
    id: 'penguin',
    name: ['Penguin waddle', 'Jalan penguin', '企鹅走'],
    feel: 'balance',
    tune: 'jungle',
    steps: [
      s('penguin', 'Arms down by your sides. Toes out.', 'Tangan di sisi. Jari kaki ke luar.', '手臂放两边，脚尖向外。', 8),
      s(
        'penguin',
        'Tiny steps. Waddle across the room.',
        'Langkah kecil. Terkedek-kedek merentasi bilik.',
        '小步走，摇摇摆摆走过房间。',
        16,
      ),
      s('flap', 'Flap your wings. Well done!', 'Kepakkan sayap. Syabas!', '拍拍翅膀。真棒！', 8),
    ],
  },
  {
    id: 'bear',
    name: ['Bear walk', 'Jalan beruang', '熊走'],
    feel: 'strong',
    tune: 'animal',
    steps: [
      s(
        'bear',
        'Hands and feet on the floor. Bottom up high.',
        'Tangan dan kaki di lantai. Punggung tinggi ke atas.',
        '手和脚着地，屁股抬高。',
        4,
      ),
      s('bear', 'Walk slowly. Take 12 bear steps.', 'Jalan perlahan. Ambil 12 langkah beruang.', '慢慢走，走12步熊步。', 12),
      s('rest', 'Stand up slowly. Shake out your hands.', 'Bangun perlahan-lahan. Goyangkan tangan.', '慢慢站起来，甩甩手。', 0, 9),
    ],
  },
  {
    id: 'puppy',
    name: ['Kitten crawl', 'Merangkak anak kucing', '小猫爬'],
    feel: 'strong',
    tune: 'animal',
    steps: [
      s(
        'puppy',
        'Hands and knees on the floor. Keep your back flat.',
        'Tangan dan lutut di lantai. Luruskan belakang.',
        '手和膝盖着地，背要平平的。',
        4,
      ),
      s('puppy', 'Crawl to the door and back.', 'Merangkak ke pintu dan balik semula.', '爬到门口，再爬回来。', 16),
      s('stretch', 'Now stretch long like a cat.', 'Sekarang regangkan badan seperti kucing.', '像猫一样伸个长长的懒腰。', 2),
    ],
  },
  {
    id: 'elephant',
    name: ['Elephant stomp', 'Hentak gajah', '大象踏步'],
    feel: 'strong',
    tune: 'animal',
    steps: [
      s(
        'elephant',
        'Make a trunk with your arm. Big heavy steps.',
        'Jadikan tangan kamu belalai. Langkah besar dan berat.',
        '用手臂做大象鼻子，又大又重地踏步。',
        8,
      ),
      s(
        'stomp',
        'Hands on your hips. Stomp and feel your feet.',
        'Cekak pinggang. Hentak dan rasakan kaki kamu.',
        '双手叉腰，踏一踏，感觉你的脚。',
        12,
      ),
      s('rest', 'Stand still. Quiet elephant.', 'Berdiri diam. Gajah senyap.', '站好，安静的大象。', 0, 9),
    ],
  },
  {
    id: 'superman',
    name: ['Super flyer', 'Jaguh terbang', '超级飞人'],
    feel: 'strong',
    tune: 'happy',
    steps: [
      s('superman', 'Lie on your tummy. Arms out in front.', 'Meniarap. Luruskan tangan ke depan.', '趴下来，双臂往前伸。', 1),
      s(
        'superman',
        'Lift your arms and legs. You are flying! Do 4.',
        'Angkat tangan dan kaki. Kamu terbang! Buat 4 kali.',
        '抬起手和脚，你在飞！做4次。',
        4,
      ),
      s('curl', 'Curl up and relax.', 'Meringkuk dan berehat.', '缩成一团，放松。', 0, 10),
    ],
  },
  {
    id: 'cross',
    name: ['Cross crawl', 'Sentuh lutut silang', '交叉碰膝'],
    feel: 'focus',
    tune: 'happy',
    steps: [
      s(
        'cross',
        'Lift one knee. Touch it with your other hand.',
        'Angkat satu lutut. Sentuh dengan tangan sebelah lagi.',
        '抬起一边膝盖，用另一边的手碰一碰。',
        4,
      ),
      s(
        'cross',
        'Now the other side. Do 10 slow touches.',
        'Sekarang sebelah lagi. Buat 10 sentuhan perlahan.',
        '换另一边，慢慢碰10次。',
        10,
      ),
      s('rest', 'Stand still and rest.', 'Berdiri diam dan berehat.', '站好，休息一下。', 0, 9),
    ],
  },
  {
    id: 'march',
    name: ['Marching band', 'Pancaragam', '踏步乐队'],
    feel: 'focus',
    tune: 'happy',
    steps: [
      s('march', 'Stand tall. Lift your knees high.', 'Berdiri tegak. Angkat lutut tinggi.', '站直，膝盖抬高。', 8),
      s(
        'march',
        'Swing your arms as you march. 16 steps!',
        'Hayun tangan semasa berkawat. 16 langkah!',
        '一边踏步一边摆动手臂。走16步！',
        16,
      ),
      s(
        'freeze',
        'March a little… then stop like a statue!',
        'Berkawat sedikit… kemudian kaku seperti patung!',
        '再动一动……然后像雕像一样停住！',
        0,
        11,
      ),
    ],
  },
];

const act = (id: string, film: FilmId, name: T3, text: T3): Routine => ({
  id,
  name,
  tune: ['sad', 'angry', 'bear', 'tree'].includes(id) ? 'calm' : 'happy',
  steps: [{ film, text, secs: 12 }],
});
/** Pretend play: one idea at a time, first the friend, then the child. */
export const ACTS: Routine[] = [
  act(
    'happy',
    'a-happy',
    ['A happy face', 'Muka gembira', '开心的脸'],
    ['Smile big. Show your teeth. Clap your hands.', 'Senyum lebar. Tunjukkan gigi. Tepuk tangan.', '大大地笑，露出牙齿，拍拍手。'],
  ),
  act(
    'sad',
    'a-sad',
    ['A sad face', 'Muka sedih', '难过的脸'],
    ['Turn your mouth down. Rub your eyes.', 'Lengkungkan mulut ke bawah. Gosok mata.', '嘴角往下，揉揉眼睛。'],
  ),
  act(
    'angry',
    'a-angry',
    ['An angry face', 'Muka marah', '生气的脸'],
    [
      'Frown and squeeze your fists. Then breathe slowly.',
      'Kerutkan dahi dan genggam tangan. Kemudian tarik nafas perlahan.',
      '皱眉头，握紧拳头。然后慢慢呼吸。',
    ],
  ),
  act(
    'bear',
    'a-sleepy',
    ['A sleepy bear', 'Beruang mengantuk', '困困的小熊'],
    [
      'Yawn. Stretch up. Rest your head on your hands.',
      'Menguap. Regangkan badan. Letak kepala di atas tangan.',
      '打个哈欠，伸伸懒腰，把头靠在手上。',
    ],
  ),
  act(
    'elephant',
    'elephant',
    ['A big elephant', 'Gajah besar', '大大的象'],
    [
      'Swing your arm like a trunk. Stomp slowly.',
      'Ayunkan lengan macam belalai. Hentak kaki perlahan-lahan.',
      '手臂像象鼻一样甩，慢慢踏步。',
    ],
  ),
  act(
    'tree',
    'tree',
    ['A tall tree', 'Pokok tinggi', '高高的树'],
    ['Stand tall. Reach your branches up.', 'Berdiri tegak. Angkat dahan kamu ke atas.', '站得高高的，把树枝伸上去。'],
  ),
  act(
    'ice',
    'a-ice',
    ['Pretend ice cream', 'Aiskrim olok-olok', '假装吃冰淇淋'],
    ['Lick it. Oh, it is cold! Say, "Yum!"', 'Jilat. Oh, sejuknya! Sebut, "Sedap!"', '舔一舔。哇，好冰！说：“真好吃！”'],
  ),
  act(
    'hello',
    'wave',
    ['Meet a new friend', 'Jumpa kawan baharu', '认识新朋友'],
    ['Wave. Say hello. Say your name.', 'Lambai tangan. Sebut helo. Sebut nama kamu.', '挥挥手，说你好，说出你的名字。'],
  ),
  act(
    'car',
    'a-car',
    ['Drive a car', 'Pandu kereta', '开车'],
    ['Hold the wheel and turn it. Beep, beep!', 'Pegang stereng dan pusingkan. Pin, pin!', '握住方向盘，转一转。嘀嘀！'],
  ),
  act(
    'chef',
    'a-chef',
    ['Be a chef', 'Jadi tukang masak', '当厨师'],
    ['Stir the pot. Taste it. Say, "Delicious!"', 'Kacau periuk. Rasa. Sebut, "Lazat!"', '搅一搅锅，尝一口。说：“真香！”'],
  ),
  act(
    'hero',
    'a-hero',
    ['A kind superhero', 'Adiwira yang baik hati', '善良的超级英雄'],
    [
      'Stand strong. Hold out a hand. Say, "Can I help you?"',
      'Berdiri gagah. Hulurkan tangan. Sebut, "Boleh saya tolong?"',
      '站稳，伸出手。说：“需要帮忙吗？”',
    ],
  ),
  act(
    'singer',
    'a-sing',
    ['Be a singer', 'Jadi penyanyi', '当歌手'],
    [
      'Hold a pretend microphone. Sing a song you like.',
      'Pegang mikrofon olok-olok. Nyanyi lagu kesukaan kamu.',
      '拿起假装的麦克风，唱一首你喜欢的歌。',
    ],
  ),
];

/** Which friend is in each film; the page takes on the colour of the film. */
const WHO: Record<'tiger' | 'panda' | 'deer' | 'bear', FilmId[]> = {
  tiger: ['a-happy', 'a-angry', 'a-car', 'clap', 'jump', 'freeze', 'march', 'bunny', 'cross', 'wiggle', 'stretch'],
  panda: ['a-sad', 'a-chef', 'wave', 'flap', 'breathe', 'star', 'penguin', 'hug', 'superman'],
  deer: ['a-ice', 'a-sing', 'stand', 'rest', 'spin', 'reach', 'heart', 'robot', 'kangaroo', 'flamingo', 'tree', 'frog', 'toes', 'puppy'],
  bear: ['a-sleepy', 'a-hero', 'sway', 'stomp', 'elephant', 'rocket', 'bear', 'curl', 'wallpush'],
};
export const friendOf = (f: FilmId): string => Object.entries(WHO).find(([, l]) => l.includes(f))?.[0] ?? 'deer';
/** The picture on a card: the first film that shows the move itself. */
export const coverOf = (r: Routine): FilmId => r.steps.find(x => x.film !== 'stand' && x.film !== 'rest')?.film ?? 'stand';

export type Kind = 'dance' | 'move' | 'act';
export const routine = (kind: Kind, id: string): Routine | undefined =>
  ({ dance: DANCES, move: MOVES, act: ACTS })[kind].find(r => r.id === id);
/** How many beats a step lasts after the friend has shown it once. */
export function beatsFor(step: Step): number {
  const [loop, go] = FILMS[step.film];
  if (step.count && go) return step.count * go;
  return Math.ceil((step.secs ?? 10) / BEAT / loop) * loop;
}
