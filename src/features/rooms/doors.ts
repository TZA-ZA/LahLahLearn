/* Every place a child can go, sorted into four rooms: learn, play, make and calm. */
import { feat } from '../../app/billing/prices.js';
import { playLocked } from '../../app/world/my-world.js';
import { child, language } from '../kit/app';

export type T3 = readonly [string, string, string];
export type RoomId = 'learn' | 'play' | 'make' | 'calm' | 'look' | 'practice';
export interface Door {
  id: string;
  /** where it leads; "calm!" starts a calm break right away */
  to: string;
  name: T3;
  line: T3;
  /** the part of the plan it belongs to */
  needs?: string;
  /** opens after the first lesson of the day */
  after?: boolean;
}
const d = (id: string, to: string, name: T3, line: T3, more: Partial<Door> = {}): Door => ({ id, to, name, line, ...more });

export const ROOMS: Record<RoomId, { name: T3; line: T3; back?: RoomId; doors: Door[] }> = {
  learn: {
    name: ['Learn', 'Belajar', '学习'],
    line: ['What would you like to learn?', 'Kamu mahu belajar apa?', '你想学什么？'],
    doors: [
      d(
        'lessons',
        'learn',
        ['My class', 'Kelas saya', '我的班级'],
        ['Your lessons, one step at a time.', 'Pelajaran kamu, satu demi satu.', '一步一步上课。'],
      ),
      d(
        'look',
        'room-look',
        ['Look and learn', 'Tengok dan belajar', '看一看，学一学'],
        ['Letters, colours, animals and more.', 'Huruf, warna, haiwan dan lain-lain.', '字母、颜色、动物等等。'],
      ),
      d(
        'practice',
        'room-practice',
        ['Practice', 'Latihan', '练习'],
        ['Short questions at your level.', 'Soalan pendek mengikut tahap kamu.', '适合你的小问题。'],
      ),
      d(
        'stories',
        'learn-make-story',
        ['Stories', 'Cerita', '故事'],
        ['The pictures move and Pip reads.', 'Gambar bergerak dan Pip membaca.', '图画会动，Pip读给你听。'],
      ),
      d('signs', 'signs', ['Hand signs', 'Bahasa isyarat', '手语'], ['Talk with your hands.', 'Bercakap dengan tangan.', '用手说话。'], {
        needs: 'signs',
      }),
      d(
        'world',
        'world',
        ['Our world', 'Dunia kita', '我们的世界'],
        ['Animals, food, water and safety.', 'Haiwan, makanan, air dan keselamatan.', '动物、食物、水和安全。'],
      ),
      d('clips', 'clips', ['Clips', 'Klip', '短片'], ['Short videos to learn from.', 'Video pendek untuk belajar.', '可以学习的短视频。']),
      d(
        'pip',
        'study',
        ['Ask Pip', 'Tanya Pip', '问Pip'],
        ['Pip answers your questions.', 'Pip menjawab soalan kamu.', 'Pip回答你的问题。'],
        { needs: 'ai' },
      ),
    ],
  },
  look: {
    name: ['Look and learn', 'Tengok dan belajar', '看一看，学一学'],
    line: ['Tap a picture to hear it.', 'Tekan gambar untuk mendengarnya.', '点图画，听一听。'],
    back: 'learn',
    doors: [
      d(
        'abc',
        'learn-discover-abc',
        ['Letters', 'Huruf', '字母'],
        ['Say each letter and its word.', 'Sebut setiap huruf dan perkataannya.', '说出每个字母和单词。'],
      ),
      d('num', 'learn-discover-num', ['Numbers', 'Nombor', '数字'], ['Count from 1 to 20.', 'Kira dari 1 hingga 20.', '从1数到20。']),
      d(
        'col',
        'learn-discover-col',
        ['Colours', 'Warna', '颜色'],
        ['Find colours all around you.', 'Cari warna di sekeliling kamu.', '找找身边的颜色。'],
      ),
      d(
        'shp',
        'learn-discover-shp',
        ['Shapes', 'Bentuk', '形状'],
        ['Circles, squares and more.', 'Bulatan, segi empat dan lain-lain.', '圆形、正方形等等。'],
      ),
      d('ani', 'learn-discover-ani', ['Animals', 'Haiwan', '动物'], ['Hear what animals say.', 'Dengar bunyi haiwan.', '听听动物的叫声。']),
      d(
        'feelings',
        'learn-discover-fee',
        ['Feelings', 'Perasaan', '感受'],
        ['Name how you feel.', 'Namakan perasaan kamu.', '说出你的感受。'],
      ),
    ],
  },
  practice: {
    name: ['Practice', 'Latihan', '练习'],
    line: ['Pick one. You can try as often as you like.', 'Pilih satu. Kamu boleh cuba banyak kali.', '选一个，想试几次都可以。'],
    back: 'learn',
    doors: [
      d(
        'practice',
        'learn-num',
        ['Numbers', 'Nombor', '数字'],
        ['Count, add and take away.', 'Kira, tambah dan tolak.', '数数、加法和减法。'],
      ),
      d(
        'read',
        'learn-read',
        ['Words', 'Perkataan', '词语'],
        ['Match pictures, letters and rhymes.', 'Padankan gambar, huruf dan rima.', '配对图片、字母和押韵。'],
      ),
      d('pat', 'learn-pat', ['Patterns', 'Corak', '规律'], ['Spot what comes next.', 'Cari apa yang seterusnya.', '找出下一个是什么。']),
      d(
        'feelings',
        'learn-feel',
        ['Feelings', 'Perasaan', '感受'],
        ['Name feelings and find calm ideas.', 'Namakan perasaan dan cari idea tenang.', '说出感受，找到平静的办法。'],
      ),
    ],
  },
  play: {
    name: ['Play', 'Main', '玩'],
    line: ['What would you like to play?', 'Kamu mahu main apa?', '你想玩什么？'],
    doors: [
      d(
        'myworld',
        'explore-island',
        ['3D World', 'Dunia 3D', '3D世界'],
        ['Walk around with your buddy.', 'Berjalan-jalan bersama kawan kamu.', '和小伙伴到处走走。'],
        { needs: 'world', after: true },
      ),
      d(
        'journey',
        'journey',
        ['3D Journey', 'Pengembaraan 3D', '3D旅程'],
        ['Drive, row and fly to new islands.', 'Pandu, dayung dan terbang ke pulau baharu.', '开车、划船、飞到新岛屿。'],
        { needs: 'world', after: true },
      ),
      d(
        'friends',
        'friends',
        ['Play together', 'Main bersama', '一起玩'],
        ['Play or learn with a friend.', 'Main atau belajar bersama kawan.', '和朋友一起玩或学习。'],
      ),
      d('memory', 'play', ['Memory', 'Ingatan', '记忆游戏'], ['Find two that are the same.', 'Cari dua yang sama.', '找出两张一样的。'], {
        needs: 'games',
      }),
      d(
        'games3d',
        'explore',
        ['3D games', 'Permainan 3D', '3D游戏'],
        ['Count, match and find things.', 'Kira, padankan dan cari benda.', '数一数、配一配、找一找。'],
        { needs: 'world', after: true },
      ),
      d(
        'quest',
        'learn-quest',
        ['Lantern Quest', 'Pencarian Tanglung', '灯笼探险'],
        ['Help Pip find her light.', 'Bantu Pip cari cahayanya.', '帮Pip找到她的光。'],
      ),
      d(
        'challenge',
        'challenge',
        ['World challenge', 'Cabaran dunia', '世界挑战'],
        ['Ten questions every week.', 'Sepuluh soalan setiap minggu.', '每周十个问题。'],
      ),
      d('fame', 'together', ['Hall of Fame', 'Dewan Kemasyhuran', '荣誉榜'], ['Stars this month.', 'Bintang bulan ini.', '本月的星星。']),
    ],
  },
  make: {
    name: ['Make and move', 'Buat dan bergerak', '动手动身体'],
    line: ['Use your hands, your voice and your body.', 'Guna tangan, suara dan badan kamu.', '用你的手、声音和身体。'],
    doors: [
      d(
        'draw',
        'learn-make-draw',
        ['Draw', 'Lukis', '画画'],
        ['Draw anything and keep it.', 'Lukis apa sahaja dan simpan.', '画什么都可以，还能保存。'],
        { needs: 'draw' },
      ),
      d(
        'write',
        'learn-make-write',
        ['Write letters', 'Tulis huruf', '写字母'],
        ['Trace a letter. Pip checks it.', 'Surih huruf. Pip menyemaknya.', '描字母，Pip来检查。'],
        { needs: 'draw' },
      ),
      d(
        'dance',
        'learn-make-dance',
        ['Dance', 'Menari', '跳舞'],
        ['A friend shows you every move.', 'Kawan tunjukkan setiap gerakan.', '小伙伴教你每个动作。'],
      ),
      d(
        'moves',
        'learn-make-move',
        ['Move breaks', 'Rehat bergerak', '活动休息'],
        ['Bear walks, frog jumps and more.', 'Jalan beruang, lompat katak dan lain-lain.', '熊走、青蛙跳等等。'],
      ),
      d(
        'act',
        'learn-make-act',
        ['Act it out', 'Lakonkan', '演一演'],
        ['Pretend to be a chef or a bear.', 'Berpura-pura jadi tukang masak atau beruang.', '假装当厨师或小熊。'],
      ),
      d('dress', 'wardrobe', ['Dress up', 'Berhias', '换装'], ['Clothes for your buddy.', 'Baju untuk kawan kamu.', '给小伙伴穿衣服。']),
    ],
  },
  calm: {
    name: ['Calm', 'Tenang', '平静'],
    line: ['Take your time. What would help?', 'Ambil masa kamu. Apa yang boleh membantu?', '慢慢来。什么能帮到你？'],
    doors: [
      d(
        'calm',
        'calm!',
        ['Calm break', 'Rehat tenang', '安静休息'],
        ['Breathe with a friend.', 'Bernafas bersama kawan.', '和小伙伴一起呼吸。'],
        { needs: 'calm' },
      ),
      d(
        'talk',
        'talk',
        ['Talk with pictures', 'Bercakap dengan gambar', '用图片说话'],
        ['Tap pictures to say what you need.', 'Tekan gambar untuk beritahu apa yang kamu perlu.', '点图片，说出你需要什么。'],
        { needs: 'signs' },
      ),
      d(
        'feelings',
        'learn-make-story-feel',
        ['Feelings', 'Perasaan', '感受'],
        ['Stories about how people feel.', 'Cerita tentang perasaan.', '关于感受的故事。'],
      ),
      d(
        'daily',
        'learn-grow-life',
        ['Daily life', 'Kehidupan harian', '日常生活'],
        ['Brushing, dressing and mealtimes.', 'Memberus gigi, berpakaian dan waktu makan.', '刷牙、穿衣和吃饭。'],
      ),
      d(
        'chat',
        'learn-grow-talk',
        ['Let us talk', 'Mari berbual', '我们来聊天'],
        ['How to start and keep talking.', 'Cara mula dan terus berbual.', '怎样开始聊天、继续聊天。'],
      ),
      d(
        'about',
        'learn-grow-int',
        ['All about me', 'Tentang saya', '关于我'],
        ['Tell Pip what you love.', 'Beritahu Pip apa yang kamu suka.', '告诉Pip你喜欢什么。'],
      ),
      d(
        'treasure',
        'room-treasures',
        ['My treasures', 'Harta saya', '我的宝贝'],
        ['Stars, days and prizes.', 'Bintang, hari dan hadiah.', '星星、天数和奖品。'],
      ),
    ],
  },
};
export const say3 = (x: T3): string => x[{ en: 0, ms: 1, zh: 2 }[language()]]!;
/** In the plan of this family. Doors that are not are left out of a child's view. */
export const open = (x: Door): boolean => !x.needs || !!feat(x.needs);
export const waiting = (x: Door): boolean => !!x.after && !!playLocked();

/** Three things to choose from after the lesson. They change every day; the 3D World stays first. A child who tells things
    with pictures or with signs always finds them here too. */
export function choices(day: number): Door[] {
  const all = [
    ...ROOMS.play.doors.filter(x => ['myworld', 'friends', 'memory'].includes(x.id)),
    ...ROOMS.make.doors,
    ...ROOMS.learn.doors.filter(x => ['stories', 'signs', 'clips'].includes(x.id)),
  ].filter(open);
  const tells = child()?.comm,
    own = tells === 'sign' ? 'signs' : tells === 'cards' || tells === 'point' ? 'talk' : '';
  const first = all.find(x => x.id === 'myworld'),
    mine = [...all, ...ROOMS.calm.doors.filter(open)].find(x => x.id === own),
    rest = all.filter(x => x !== first && x !== mine),
    from = (day * 2) % rest.length;
  return [first, mine, rest[from], rest[(from + 1) % rest.length], rest[(from + 2) % rest.length]]
    .filter((x): x is Door => !!x)
    .slice(0, 3);
}
