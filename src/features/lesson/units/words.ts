/* The things in assets/things, with their names, the colour they are known by and what kind of thing they are. */
import { one } from '../make';
import type { Opt, T3 } from '../types';

type Kind = 'fruit' | 'food' | 'sweet' | 'animal' | 'sea' | 'wear' | 'home' | 'go' | 'nature' | 'school';
type Hue = 'red' | 'yellow' | 'green' | 'blue' | 'orange' | 'purple' | 'pink' | 'brown' | 'white';
export interface Thing {
  id: string;
  name: T3;
  kind: Kind;
  hue?: Hue;
}
const w = (id: string, en: string, ms: string, zh: string, kind: Kind, hue?: Hue): Thing => ({ id, name: [en, ms, zh], kind, hue });
export const THINGS: Thing[] = [
  w('apple', 'apple', 'epal', '苹果', 'fruit', 'red'),
  w('banana', 'banana', 'pisang', '香蕉', 'fruit', 'yellow'),
  w('orange', 'orange', 'oren', '橙子', 'fruit', 'orange'),
  w('durian', 'durian', 'durian', '榴莲', 'fruit', 'green'),
  w('mango', 'mango', 'mangga', '芒果', 'fruit'),
  w('carrot', 'carrot', 'lobak merah', '胡萝卜', 'food', 'orange'),
  w('bread', 'bread', 'roti', '面包', 'food'),
  w('milk', 'milk', 'susu', '牛奶', 'food'),
  w('egg', 'egg', 'telur', '鸡蛋', 'food', 'white'),
  w('rice', 'rice', 'nasi', '米饭', 'food'),
  w('water', 'water', 'air', '水', 'food'),
  w('cookie', 'biscuit', 'biskut', '饼干', 'sweet', 'brown'),
  w('lolly', 'lollipop', 'lolipop', '棒棒糖', 'sweet', 'pink'),
  w('icecream', 'ice cream', 'aiskrim', '冰淇淋', 'sweet'),
  w('cake', 'cake', 'kek', '蛋糕', 'sweet'),
  w('ball', 'ball', 'bola', '球', 'home', 'red'),
  w('hat', 'hat', 'topi', '帽子', 'wear', 'yellow'),
  w('cup', 'cup', 'cawan', '杯子', 'home', 'red'),
  w('book', 'book', 'buku', '书', 'school', 'blue'),
  w('pencil', 'pencil', 'pensel', '铅笔', 'school', 'yellow'),
  w('bag', 'bag', 'beg', '书包', 'school', 'pink'),
  w('shoe', 'shoe', 'kasut', '鞋子', 'wear', 'red'),
  w('sock', 'sock', 'stokin', '袜子', 'wear', 'blue'),
  w('shirt', 'shirt', 'baju', '衣服', 'wear', 'green'),
  w('teddy', 'teddy', 'patung beruang', '泰迪熊', 'home', 'brown'),
  w('car', 'car', 'kereta', '汽车', 'go', 'red'),
  w('bus', 'bus', 'bas', '巴士', 'go', 'yellow'),
  w('train', 'train', 'kereta api', '火车', 'go'),
  w('boat', 'boat', 'bot', '小船', 'go', 'red'),
  w('rocket', 'rocket', 'roket', '火箭', 'go'),
  w('key', 'key', 'kunci', '钥匙', 'home', 'yellow'),
  w('box', 'box', 'kotak', '箱子', 'home', 'brown'),
  w('bed', 'bed', 'katil', '床', 'home'),
  w('chair', 'chair', 'kerusi', '椅子', 'home', 'orange'),
  w('clock', 'clock', 'jam', '时钟', 'home', 'blue'),
  w('soap', 'soap', 'sabun', '肥皂', 'home', 'pink'),
  w('toothbrush', 'toothbrush', 'berus gigi', '牙刷', 'home', 'blue'),
  w('umbrella', 'umbrella', 'payung', '雨伞', 'home', 'purple'),
  w('house', 'house', 'rumah', '房子', 'home'),
  w('kite', 'kite', 'layang-layang', '风筝', 'home', 'red'),
  w('lamp', 'lamp', 'lampu', '台灯', 'home', 'yellow'),
  w('robot', 'robot', 'robot', '机器人', 'home', 'blue'),
  w('dino', 'dinosaur', 'dinosaur', '恐龙', 'home', 'green'),
  w('gift', 'gift', 'hadiah', '礼物', 'home', 'purple'),
  w('football', 'football', 'bola sepak', '足球', 'home'),
  w('bulb', 'light bulb', 'mentol', '灯泡', 'home', 'yellow'),
  w('note', 'music note', 'not muzik', '音符', 'home', 'purple'),
  w('jumper', 'jumper', 'baju panas', '毛衣', 'wear'),
  w('sun', 'sun', 'matahari', '太阳', 'nature', 'yellow'),
  w('moon', 'moon', 'bulan', '月亮', 'nature'),
  w('star', 'star', 'bintang', '星星', 'nature', 'yellow'),
  w('heart', 'heart', 'hati', '爱心', 'home', 'red'),
  w('tree', 'tree', 'pokok', '树', 'nature', 'green'),
  w('flower', 'flower', 'bunga', '花', 'nature', 'pink'),
  w('leaf', 'leaf', 'daun', '叶子', 'nature', 'green'),
  w('cloud', 'cloud', 'awan', '云', 'nature', 'white'),
  w('rainbow', 'rainbow', 'pelangi', '彩虹', 'nature'),
  w('drop', 'drop of water', 'titisan air', '水滴', 'nature', 'blue'),
  w('rock', 'rock', 'batu', '石头', 'nature'),
  w('dog', 'dog', 'anjing', '狗', 'animal', 'brown'),
  w('cat', 'cat', 'kucing', '猫', 'animal', 'orange'),
  w('duck', 'duck', 'itik', '鸭子', 'animal', 'yellow'),
  w('cow', 'cow', 'lembu', '牛', 'animal', 'white'),
  w('pig', 'pig', 'khinzir', '猪', 'animal', 'pink'),
  w('rabbit', 'rabbit', 'arnab', '兔子', 'animal', 'white'),
  w('lion', 'lion', 'singa', '狮子', 'animal'),
  w('monkey', 'monkey', 'monyet', '猴子', 'animal', 'brown'),
  w('elephant', 'elephant', 'gajah', '大象', 'animal'),
  w('bird', 'bird', 'burung', '鸟', 'animal', 'blue'),
  w('hen', 'hen', 'ayam', '母鸡', 'animal', 'white'),
  w('frog', 'frog', 'katak', '青蛙', 'animal', 'green'),
  w('bee', 'bee', 'lebah', '蜜蜂', 'animal', 'yellow'),
  w('butterfly', 'butterfly', 'rama-rama', '蝴蝶', 'animal', 'orange'),
  w('fish', 'fish', 'ikan', '鱼', 'sea', 'orange'),
  w('turtle', 'turtle', 'penyu', '海龟', 'sea', 'green'),
  w('crab', 'crab', 'ketam', '螃蟹', 'sea', 'red'),
  w('whale', 'whale', 'ikan paus', '鲸鱼', 'sea', 'blue'),
  w('octopus', 'octopus', 'sotong kurita', '章鱼', 'sea', 'purple'),
];
export const HUES: Record<Hue, { name: T3; css: string }> = {
  red: { name: ['red', 'merah', '红色'], css: '#e8483f' },
  yellow: { name: ['yellow', 'kuning', '黄色'], css: '#ffcf3f' },
  green: { name: ['green', 'hijau', '绿色'], css: '#4fae62' },
  blue: { name: ['blue', 'biru', '蓝色'], css: '#3f86d8' },
  orange: { name: ['orange', 'oren', '橙色'], css: '#f0872b' },
  purple: { name: ['purple', 'ungu', '紫色'], css: '#8a5fd0' },
  pink: { name: ['pink', 'merah jambu', '粉红色'], css: '#f48fb8' },
  brown: { name: ['brown', 'coklat', '棕色'], css: '#8a5a3a' },
  white: { name: ['white', 'putih', '白色'], css: '#ffffff' },
};
export type { Hue, Kind };
const byId = new Map(THINGS.map(x => [x.id, x]));
export const thing = (id: string): Thing => byId.get(id)!;
export const nameOf = (id: string): T3 => thing(id).name;
/** a picture that says its name when it is tapped */
export const P = (id: string, more: Opt = {}): Opt => ({ pic: id, say: byId.get(id)?.name, ...more });
export const kinds = (...k: Kind[]): Thing[] => THINGS.filter(x => k.includes(x.kind));

/* ---- things to count: about half of the time something the child loves (from "All about me") ---- */
const COUNT = ['apple', 'banana', 'orange', 'star', 'duck', 'fish', 'cookie', 'ball', 'flower', 'butterfly', 'mango', 'egg'];
export const LOVED: Record<string, string[]> = {
  animals: ['dog', 'cat', 'rabbit', 'elephant'],
  dinosaurs: ['dino'],
  space: ['rocket', 'star', 'moon'],
  vehicles: ['car', 'bus'],
  sea: ['fish', 'whale', 'crab', 'octopus', 'turtle'],
  music: ['note'],
  trains: ['train'],
  robots: ['robot'],
  art: ['pencil', 'palette'],
  building: ['blocks'],
  football: ['football'],
  cooking: ['cake', 'cookie', 'egg'],
  nature: ['flower', 'tree', 'butterfly'],
  heroes: ['hero'],
  dancing: ['dancer'],
  games: ['gamepad'],
};
let loves = (): string[] => [];
/** The lessons ask for the child's interests here, so these lists stay free of the rest of the app. */
export const setLoves = (f: () => string[]): void => void (loves = f);
export function countable(): string {
  const mine = loves().flatMap(x => LOVED[x] ?? []);
  return one(mine.length && Math.random() < 0.5 ? mine : COUNT);
}
