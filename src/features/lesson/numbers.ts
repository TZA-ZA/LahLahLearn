import type { T3 } from './types';

const EN = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
];
const MS = [
  'sifar',
  'satu',
  'dua',
  'tiga',
  'empat',
  'lima',
  'enam',
  'tujuh',
  'lapan',
  'sembilan',
  'sepuluh',
  'sebelas',
  'dua belas',
  'tiga belas',
  'empat belas',
  'lima belas',
  'enam belas',
  'tujuh belas',
  'lapan belas',
  'sembilan belas',
  'dua puluh',
];
const ZH = [
  '零',
  '一',
  '二',
  '三',
  '四',
  '五',
  '六',
  '七',
  '八',
  '九',
  '十',
  '十一',
  '十二',
  '十三',
  '十四',
  '十五',
  '十六',
  '十七',
  '十八',
  '十九',
  '二十',
];
/** A number as a word, so it is read in the child's own language. */
export const numberWord = (n: number): T3 => (n > 20 ? [String(n), String(n), String(n)] : [EN[n]!, MS[n]!, ZH[n]!]);

/** How a sum or a price is said: "5 − 2 = ?" becomes "5 take away 2 makes what". */
export function spoken(text: string, l: 0 | 1 | 2): string {
  let s = text.replace(/RM(\d+)(?:\.(\d\d))?/g, (_, a: string, b?: string) => {
    const r = [' ringgit', ' ringgit', '令吉'][l]!,
      sen = b && +b ? `${+b}${[' sen', ' sen', '仙'][l]!}` : '';
    return (+a ? a + r + (sen ? ' ' : '') : '') + sen;
  });
  if (/\d\s*[+−=]|[+−=]\s*[?\d]/.test(s))
    s = s
      .replace(/\s*\+\s*/g, [' plus ', ' tambah ', '加'][l]!)
      .replace(/\s*−\s*/g, [' take away ', ' tolak ', '减'][l]!)
      .replace(/\s*=\s*/g, [' makes ', ' sama dengan ', '等于'][l]!)
      .replace(/\?/g, [' what?', ' berapa?', '几？'][l]!);
  return s.replace(/_{2,}/g, ', ').replace(/→/g, ', ').replace(/\s+/g, ' ').trim();
}
