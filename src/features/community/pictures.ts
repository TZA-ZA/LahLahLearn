import type { T3 } from '../lesson/types';

/** What a child can tell everybody: a picture with one sentence, never typed words. The database knows the same list
    (community_check in supabase/migrations) and writes the English sentence itself. */
export const PICTURES: { id: string; pic: string; say: T3 }[] = [
  { id: 'star', pic: 'rooms/lessons', say: ['I finished a lesson!', 'Saya habis satu pelajaran!', '我上完一课了！'] },
  { id: 'book', pic: 'rooms/stories', say: ['I love story time!', 'Saya suka waktu cerita!', '我喜欢听故事！'] },
  { id: 'spark', pic: 'things/bulb', say: ['I learned something new', 'Saya belajar perkara baharu', '我学会了新东西'] },
  { id: 'heart', pic: 'faces/tiger-happy', say: ['I feel happy today', 'Saya rasa gembira hari ini', '我今天很开心'] },
  { id: 'draw', pic: 'rooms/draw', say: ['I drew a picture!', 'Saya melukis gambar!', '我画了一幅画！'] },
  { id: 'brave', pic: 'things/hero', say: ['I was brave today', 'Saya berani hari ini', '我今天很勇敢'] },
  { id: 'trophy', pic: 'rooms/fame', say: ['I passed my class test!', 'Saya lulus ujian kelas!', '我通过了班级测验！'] },
  { id: 'globe', pic: 'rooms/myworld', say: ['I played in 3D World', 'Saya bermain di Dunia 3D', '我在3D世界里玩'] },
];
