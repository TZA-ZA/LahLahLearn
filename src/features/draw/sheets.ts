/* What there is to colour, and the drawings a child kept on this device. */
import { store } from '../kit/app';
import type { T3 } from '../lesson/types';
import { nameOf } from '../lesson/units/words';

const named = (id: string): [string, T3] => [id, nameOf(id)];
/** Outlines of our own friends and things: assets/colour/<id>.webp */
export const SHEETS: [string, T3][] = [
  ['tiger', ['tiger', 'harimau', '老虎']],
  ['panda', ['panda', 'panda', '熊猫']],
  ['deer', ['deer', 'rusa', '小鹿']],
  ['bear', ['bear', 'beruang', '小熊']],
  ...['cat', 'dog', 'rabbit', 'elephant', 'fish', 'turtle', 'octopus', 'butterfly', 'dino', 'robot'].map(named),
  ...['car', 'rocket', 'train', 'house', 'flower', 'cake', 'icecream', 'teddy'].map(named),
];
/** Things that are nice to draw without outlines. */
export const IDEAS = [
  'sun',
  'house',
  'cat',
  'rainbow',
  'tree',
  'fish',
  'car',
  'flower',
  'robot',
  'moon',
  'boat',
  'rocket',
  'butterfly',
  'kite',
];
export const STAMPS = ['star', 'heart', 'flower', 'butterfly', 'sun', 'dino', 'dog', 'rainbow'];

export const COLOURS: [string, T3][] = [
  ['#2b2b2b', ['black', 'hitam', '黑色']],
  ['#e8483f', ['red', 'merah', '红色']],
  ['#f28c28', ['orange', 'oren', '橙色']],
  ['#ffcf3f', ['yellow', 'kuning', '黄色']],
  ['#4fae62', ['green', 'hijau', '绿色']],
  ['#3f86d8', ['blue', 'biru', '蓝色']],
  ['#8a5fd0', ['purple', 'ungu', '紫色']],
  ['#f48fb8', ['pink', 'merah jambu', '粉红色']],
];
export const MORE: [string, T3][] = [
  ['#8a5a3a', ['brown', 'coklat', '棕色']],
  ['#f3d3b0', ['light brown', 'coklat muda', '浅棕色']],
  ['#9aa7b4', ['grey', 'kelabu', '灰色']],
  ['#ffffff', ['white', 'putih', '白色']],
  ['#b7e08c', ['light green', 'hijau muda', '浅绿色']],
  ['#8fd3f5', ['light blue', 'biru muda', '浅蓝色']],
  ['#22458a', ['dark blue', 'biru tua', '深蓝色']],
  ['#c5a8f0', ['light purple', 'ungu muda', '浅紫色']],
];

const KEY = 'll.gallery',
  MOST = 12;
export const kept = (): string[] => store.get<string[]>(KEY, []).filter(x => typeof x === 'string' && x.startsWith('data:image/'));
/** Newest first. When this device is full, the oldest drawings make room. */
export function keep(url: string, instead?: number): void {
  const list = kept();
  if (instead !== undefined && list[instead]) list.splice(instead, 1);
  const all = [url, ...list].slice(0, MOST);
  for (let n = all.length; n > 0; n--) {
    store.set(KEY, all.slice(0, n));
    if (kept()[0] === url) return;
  }
}
export function remove(i: number): void {
  store.set(
    KEY,
    kept().filter((_, n) => n !== i),
  );
}
