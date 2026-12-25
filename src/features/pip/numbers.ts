/* Sums, counting and comparing, in words or in digits, worked out step by step. */
import { type L, type Three, plain } from './text';
import { type Reply, fill } from './types';

const EN: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fourty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
}; // prettier-ignore
const MS: Record<string, number> = {
  kosong: 0,
  sifar: 0,
  satu: 1,
  dua: 2,
  tiga: 3,
  empat: 4,
  lima: 5,
  enam: 6,
  tujuh: 7,
  lapan: 8,
  delapan: 8,
  sembilan: 9,
  sepuluh: 10,
  sebelas: 11,
};
const ZH: Record<string, number> = { 零: 0, 〇: 0, 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };

/** number words become digits: "twenty five" 25, "dua puluh lima" 25, "二十五" 25 */
export function digits(text: string): string {
  // an empty place in a sum: 5 + ? = 9
  const gaps = text
    .replace(/([+\-−×*÷/=]\s*)(\?|_+|□)(?=\s*[=+\-−×*÷/]|\s*$)/g, '$1 what ')
    .replace(/(^|\s)(\?|_+|□)(?=\s*[+\-−×*÷/])/g, '$1what ');
  let s = plain(gaps).replace(/[−–]/g, '-');
  s = s.replace(/[零〇一二两三四五六七八九十百千]+/g, z => {
    let sum = 0,
      n = -1;
    for (const c of z) {
      if (c in ZH) n = ZH[c]!;
      else {
        sum += (n < 0 ? 1 : n) * { 十: 10, 百: 100, 千: 1000 }[c]!;
        n = -1;
      }
    }
    return ` ${sum + Math.max(0, n)} `;
  });
  const w = s.replace(/-/g, ' - ').split(/\s+/).filter(Boolean),
    out: string[] = [];
  for (let i = 0; i < w.length;) {
    let j = i,
      sum = 0,
      part = -1;
    // English: (a|n) hundred (and) n, tens and ones
    for (; j < w.length; j++) {
      const x = w[j]!;
      if (x in EN) {
        const n = EN[x]!;
        if (part >= 0 && !(part % 100 >= 20 && part % 10 === 0 && n > 0 && n < 10) && !(part >= 100 && part % 100 === 0)) break;
        part = Math.max(0, part) + n;
      } else if (x === 'hundred' && (part > 0 || (w[j - 1] === 'a' && j === i + 1))) part = Math.max(1, part) * 100;
      else if (x === 'thousand' && (part > 0 || (w[j - 1] === 'a' && j === i + 1))) {
        sum += Math.max(1, part) * 1000;
        part = 0;
      } else if (x === 'and' && part >= 100 && part % 100 === 0 && w[j + 1]! in EN) continue;
      else if (x === 'a' && j === i && (w[j + 1] === 'hundred' || w[j + 1] === 'thousand')) continue;
      else break;
    }
    if (part >= 0) {
      out.push(String(sum + part));
      i = j;
      continue;
    }
    // Malay: n belas, n puluh, seratus, n ratus, seribu
    sum = 0;
    part = -1;
    for (j = i; j < w.length; j++) {
      const x = w[j]!;
      if (x in MS) {
        if (part >= 0) break;
        part = MS[x]!;
      } else if (x === 'belas' && part > 0) {
        sum += part + 10;
        part = -1;
        j++;
        break;
      } else if (x === 'puluh' && part > 0) {
        sum += part * 10;
        part = -1;
      } else if (x === 'seratus') sum += 100;
      else if (x === 'ratus' && part > 0) {
        sum += part * 100;
        part = -1;
      } else if (x === 'seribu') sum += 1000;
      else break;
    }
    if (j > i) {
      out.push(String(sum + Math.max(0, part)));
      i = j;
      continue;
    }
    out.push(w[i++]!);
  }
  return out.join(' ');
}

const LAST: Three = ['Want to try one yourself?', 'Nak cuba satu sendiri?', '你想自己试一题吗？'];
const list = (n: number, f: (i: number) => number): string => Array.from({ length: n }, (_, i) => f(i)).join(', ');

type Op = '+' | '-' | '×' | '÷';
function oneStep(a: number, op: Op, b: number, l: L): string {
  if (op === '+' && a + b <= 30 && b > 0 && b <= 12)
    return fill(l, ['Start at {a} and count on {b}: {s}.', 'Mula dari {a} dan kira {b} lagi: {s}.', '从{a}开始，再往后数{b}个：{s}。'], {
      a,
      b,
      s: list(b, i => a + i + 1),
    });
  if (op === '+' && a < 100 && b < 100 && a > 9 && b > 9)
    return fill(l, ['Tens first: {x} and {y} make {t}. Then the ones: {p} and {q} make {r}.', 'Puluh dahulu: {x} dan {y} jadi {t}. Kemudian sa: {p} dan {q} jadi {r}.', '先加十位：{x}加{y}是{t}。再加个位：{p}加{q}是{r}。'], {
      x: a - (a % 10), y: b - (b % 10), t: a - (a % 10) + b - (b % 10), p: a % 10, q: b % 10, r: (a % 10) + (b % 10),
    }); // prettier-ignore
  if (op === '-' && a >= b && a <= 30 && b > 0 && b <= 12)
    return fill(
      l,
      ['Start at {a} and count back {b}: {s}.', 'Mula dari {a} dan kira ke belakang {b}: {s}.', '从{a}开始，往回数{b}个：{s}。'],
      { a, b, s: list(b, i => a - i - 1) },
    );
  if (op === '-' && a < b)
    return fill(
      l,
      [
        '{b} is more than {a}, so we go below zero.',
        '{b} lebih besar daripada {a}, jadi kita pergi bawah sifar.',
        '{b}比{a}大，所以会比零还小。',
      ],
      { a, b },
    );
  if (op === '×' && b > 0 && b <= 12 && a <= 20)
    return fill(l, ['That is {b} groups of {a}: {s}.', 'Itu {b} kumpulan, setiap satu ada {a}: {s}.', '就是{b}组，每组{a}个：{s}。'], {
      a,
      b,
      s: list(b, i => a * (i + 1)),
    });
  if (op === '÷' && Number.isInteger(a / b))
    return fill(
      l,
      [
        'Share {a} fairly between {b}. Each one gets {r}.',
        'Kongsi {a} sama rata antara {b}. Setiap satu dapat {r}.',
        '把{a}平均分给{b}个，每个得到{r}。',
      ],
      { a, b, r: a / b },
    );
  if (op === '÷')
    return fill(
      l,
      [
        'Share {a} between {b}: each one gets {r}, and {m} are left over.',
        'Kongsi {a} antara {b}: setiap satu dapat {r}, dan baki {m}.',
        '把{a}分给{b}个：每个得到{r}，还剩{m}。',
      ],
      { a, b, r: Math.floor(a / b), m: a % b },
    );
  return '';
}
const work = (a: number, op: Op, b: number): number => (op === '+' ? a + b : op === '-' ? a - b : op === '×' ? a * b : Math.floor(a / b));

const OPS: [RegExp, Op][] = [
  [/\+|\bplus\b|\badd(?:ed to)?\b|\btambah\b|\bcampur\b|加上|加/g, '+'],
  [/\bminus\b|\btake ?away\b|\bsubtract\b|\bless\b|\btolak\b|减去|减/g, '-'],
  [/×|\*|\btimes\b|\bmultiplied by\b|\bmultiply by\b|\bdarab\b|\bkali\b|乘以|乘/g, '×'],
  [/÷|\/|\bdivided by\b|\bshared (?:by|between)\b|\bbahagi\b|除以/g, '÷'],
];

/** "7 + 5", "what is 3 plus 4 minus 2", "tiga tambah dua" */
function sum(s: string, l: L): Reply | null {
  let t = s;
  t = t.replace(/(\d\s?)x(?=\s?\d)/g, '$1×'); // 6 x 4
  for (const [re, op] of OPS) t = t.replace(re, ` ${op} `);
  t = t.replace(/\band\b(?=\s*\d)/g, /\b(add|plus|together|altogether|sum)\b/.test(s) ? '+' : 'and').replace(/\s+/g, ' ');
  // a missing number: 3 + ? = 10, what plus 3 is 7
  const gap =
    /(?:(\d+)|what|apa|berapa|多少|几)\s*([+×-])\s*(?:(\d+)|what|apa|berapa|多少|几)\s*(?:=|is|equals|makes|jadi|sama dengan|等于|是)\s*(\d+)/.exec(
      t,
    );
  if (gap && !gap[1] !== !gap[3]) {
    const x = Number(gap[1] ?? gap[3]),
      z = Number(gap[4]),
      op = gap[2] as Op;
    const n = op === '+' ? z - x : op === '×' ? z / x : gap[1] ? x - z : z + x;
    if (Number.isInteger(n) && n >= 0)
      return {
        kind: 'sum',
        sure: 1,
        text: fill(
          l,
          [
            'The missing number is {n}. Check it: {a} {o} {b} = {z}.',
            'Nombor yang hilang ialah {n}. Mari semak: {a} {o} {b} = {z}.',
            '缺少的数字是{n}。检查一下：{a} {o} {b} = {z}。',
          ],
          { n, a: gap[1] ?? n, o: op === '-' ? '−' : op, b: gap[3] ?? n, z },
        ),
      };
  }
  const m = /-?\d+(?:\.\d+)?(?:\s*[+×÷-]\s*\d+(?:\.\d+)?)+/.exec(t);
  if (!m) return null;
  const bits = m[0].match(/\d+(?:\.\d+)?|[+×÷-]/g)!;
  const nums = bits.filter(b => /\d/.test(b)).map(Number),
    ops = bits.filter(b => !/\d/.test(b)) as Op[];
  if (nums.length !== ops.length + 1 || nums.length > 6 || nums.some(n => n > 10_000 || !Number.isInteger(n))) return null;
  for (let i = 0; i < ops.length; i++)
    if (ops[i] === '÷' && nums[i + 1] === 0)
      return {
        kind: 'sum',
        sure: 1,
        text: fill(l, [
          'We cannot share things between nobody, so dividing by zero has no answer.',
          'Kita tidak boleh berkongsi dengan tiada sesiapa, jadi bahagi dengan sifar tiada jawapan.',
          '不能把东西分给零个人，所以除以零没有答案。',
        ]),
      };
  const whole = m[0].replace(/\s+/g, ' ').replace(/-/g, '−'),
    steps: string[] = [];
  if (nums.length === 2) {
    const [a, b] = nums as [number, number],
      op = ops[0]!,
      r = work(a, op, b),
      left = op === '÷' ? a % b : 0;
    const res = left ? fill(l, ['{r} with {m} left over', '{r}, baki {m}', '{r}余{m}'], { r, m: left }) : String(r);
    return { kind: 'sum', sure: 1, text: `${whole} = ${res}. ${oneStep(a, op, b, l)} ${LAST[l]}`.replace(/\s+/g, ' ') };
  }
  // times and share come before plus and minus
  for (const first of [true, false])
    for (let i = 0; i < ops.length;)
      if ((ops[i] === '×' || ops[i] === '÷') === first) {
        const r = ops[i] === '÷' ? nums[i]! / nums[i + 1]! : work(nums[i]!, ops[i]!, nums[i + 1]!);
        if (!Number.isInteger(r)) return null;
        steps.push(`${nums[i]} ${ops[i] === '-' ? '−' : ops[i]} ${nums[i + 1]} = ${r}`);
        nums.splice(i, 2, r);
        ops.splice(i, 1);
      } else i++;
  return {
    kind: 'sum',
    sure: 1,
    text:
      `${whole} = ${nums[0]}. ` +
      fill(l, ['One step at a time: {s}.', 'Satu langkah demi satu langkah: {s}.', '一步一步来：{s}。'], { s: steps.join(', ') }),
  };
}

/** "I have 5 apples and eat 2. How many are left?" */
function tale(s: string, l: L): Reply | null {
  if (!/\bhow many\b|\bhow much\b|\bberapa\b|多少|几/.test(s)) return null;
  const n = (s.match(/\d+/g) ?? []).map(Number);
  if (n.length < 2 || n.length > 4 || n.some(x => x > 1000)) return null;
  const share = /\b(share|shares|shared|split|divide|kongsi|bahagi|agih)\b|分给|平分/.test(s),
    each = /\b(each|every|per|setiap|tiap)\b|每/.test(s),
    less =
      /\b(eat|eats|ate|lose|loses|lost|give|gives|gave|away|left|spend|spent|break|breaks|broke|pop|pops|popped|fly|flew|run|ran|drop|dropped|fall|fell|used|took|takes|take|sold|makan|hilang|beri|bagi|tinggal|baki|pecah|terbang|lari|jatuh|jual|guna)\b|吃|丢|送给|飞走|剩|还有|破|用掉|走了/.test(
        s,
      ),
    more =
      /\b(more|get|gets|got|buy|buys|bought|find|finds|found|come|comes|came|join|joins|gives me|gave me|altogether|together|total|in all|and|lagi|beli|dapat|jumpa|datang|semua|jumlah)\b|又|再|买|一共|得到|来了/.test(
        s,
      );
  let r: number, op: Op;
  if (share && n.length === 2) [r, op] = [n[0]! / n[1]!, '÷'];
  else if (each && n.length === 2) [r, op] = [n[0]! * n[1]!, '×'];
  else if (less && !/gives? me|gave me|beri saya|bagi saya|给我/.test(s)) [r, op] = [n.slice(1).reduce((a, b) => a - b, n[0]!), '-'];
  else if (more) [r, op] = [n.reduce((a, b) => a + b, 0), '+'];
  else return null;
  if (r < 0 || !Number.isInteger(r)) return null;
  const how = n.join(` ${op === '-' ? '−' : op} `);
  return {
    kind: 'sum',
    sure: 0.9,
    text:
      fill(
        l,
        [
          'The answer is {r}. We can write it as {h} = {r}.',
          'Jawapannya {r}. Kita boleh tulis {h} = {r}.',
          '答案是{r}。可以写成 {h} = {r}。',
        ],
        { r, h: how },
      ) +
      ' ' +
      (n.length === 2 ? oneStep(n[0]!, op, n[1]!, l) : ''),
  };
}

const say = (kind: Reply['kind'], text: string): Reply => ({ kind, sure: 1, text: text.trim() });

export function numbers(text: string, l: L): Reply | null {
  const s = digits(text);
  if (!/\d/.test(s) && !/biggest number|largest number|nombor paling besar|最大的数/.test(s)) return null;
  const n = (s.match(/\d+/g) ?? []).map(Number),
    a = n[0]!,
    b = n[1]!;

  const word = tale(s, l);
  const straight = sum(s, l);
  if (straight) return straight;
  if (word) return word;

  /* bigger or smaller */
  if (
    n.length === 2 &&
    /\b(bigger|larger|greater|more|smaller|less|fewer|lebih besar|lebih kecil|lebih banyak|besar|kecil)\b|更大|比较大|大还是|哪个大|更小|哪个小|比较小/.test(
      s,
    )
  ) {
    const small = /smaller|less|fewer|kecil|小/.test(s),
      big = Math.max(a, b),
      low = Math.min(a, b);
    if (a === b)
      return say(
        'sum',
        fill(l, ['They are the same: {a} is equal to {a}.', 'Kedua-duanya sama: {a} sama dengan {a}.', '它们一样大：{a}等于{a}。'], { a }),
      );
    return say(
      'sum',
      fill(
        l,
        small
          ? [
              '{x} is smaller. When you count, you say {x} before {y}.',
              '{x} lebih kecil. Bila mengira, kita sebut {x} sebelum {y}.',
              '{x}比较小。数数的时候，先数到{x}，再数到{y}。',
            ]
          : [
              '{y} is bigger. When you count, you reach {x} first, and {y} later.',
              '{y} lebih besar. Bila mengira, kita sampai {x} dahulu, kemudian {y}.',
              '{y}比较大。数数的时候，先数到{x}，后来才到{y}。',
            ],
        { x: low, y: big },
      ),
    );
  }
  /* before, after, between */
  if (n.length >= 2 && /\b(between|antara)\b|之间|中间/.test(s) && Math.abs(a - b) > 1 && Math.abs(a - b) <= 12) {
    const lo = Math.min(a, b),
      k = Math.abs(a - b) - 1;
    return say(
      'sum',
      fill(
        l,
        k === 1
          ? ['{s} is between {a} and {b}.', '{s} berada antara {a} dan {b}.', '{a}和{b}之间是{s}。']
          : ['Between {a} and {b} we find {s}.', 'Antara {a} dan {b} ada {s}.', '{a}和{b}之间有{s}。'],
        { a, b, s: list(k, i => lo + i + 1) },
      ),
    );
  }
  if (n.length === 1 && /\b(after|next|selepas|seterusnya)\b|后面|之后|下一个/.test(s))
    return say(
      'sum',
      fill(
        l,
        [
          'After {a} comes {b}. Then {c}. Can you say the next one?',
          'Selepas {a} ialah {b}. Kemudian {c}. Boleh sebut yang seterusnya?',
          '{a}后面是{b}，然后是{c}。你能说出下一个吗？',
        ],
        { a, b: a + 1, c: a + 2 },
      ),
    );
  if (n.length === 1 && a > 0 && /\b(before|sebelum)\b|前面|之前|上一个/.test(s))
    return say('sum', fill(l, ['Before {a} comes {b}.', 'Sebelum {a} ialah {b}.', '{a}前面是{b}。'], { a, b: a - 1 }));
  /* half and double */
  if (n.length === 1 && /\b(half|separuh|setengah)\b|一半/.test(s))
    return say(
      'sum',
      a % 2
        ? fill(
            l,
            [
              'Half of {a} is {b} and a half, because {a} cannot be shared evenly by two.',
              'Separuh daripada {a} ialah {b} setengah, kerana {a} tidak boleh dibahagi dua sama rata.',
              '{a}的一半是{b}个半，因为{a}不能平均分成两份。',
            ],
            { a, b: Math.floor(a / 2) },
          )
        : fill(
            l,
            [
              'Half of {a} is {b}. Two groups of {b} make {a}.',
              'Separuh daripada {a} ialah {b}. Dua kumpulan {b} jadi {a}.',
              '{a}的一半是{b}。两个{b}合起来就是{a}。',
            ],
            { a, b: a / 2 },
          ),
    );
  if (n.length === 1 && /\b(double|twice|gandakan|ganda|dua kali)\b|两倍|双倍/.test(s))
    return say(
      'sum',
      fill(
        l,
        [
          'Double {a} is {b}, because {a} + {a} = {b}.',
          'Dua kali ganda {a} ialah {b}, kerana {a} + {a} = {b}.',
          '{a}的两倍是{b}，因为 {a} + {a} = {b}。',
        ],
        { a, b: a * 2 },
      ),
    );
  if (n.length === 1 && /\b(odd|even|genap|ganjil)\b|单数|双数|奇数|偶数/.test(s))
    return say(
      'sum',
      a % 2
        ? fill(
            l,
            [
              '{a} is odd. When you make pairs, one is left alone.',
              '{a} ialah nombor ganjil. Bila dibuat pasangan, tinggal satu bersendirian.',
              '{a}是单数。两个两个分，会剩下一个。',
            ],
            { a },
          )
        : fill(
            l,
            [
              '{a} is even. You can make pairs and nobody is left alone.',
              '{a} ialah nombor genap. Kita boleh buat pasangan dan tiada yang tertinggal.',
              '{a}是双数。两个两个分，刚好分完。',
            ],
            { a },
          ),
    );
  /* times tables */
  if (n.length === 1 && a > 0 && a <= 20 && /\b(times ?tables?|table|sifir)\b|乘法表|口诀/.test(s))
    return say(
      'sum',
      fill(
        l,
        ['The {a} times table: {s}. Can you hear the pattern?', 'Sifir {a}: {s}. Nampak coraknya?', '{a}的乘法：{s}。你听出规律了吗？'],
        { a, s: list(10, i => a * (i + 1)) },
      ),
    );
  /* counting */
  if (/\b(count|kira|bilang)\b|数到|数数|从.*数/.test(s) && n.length) {
    const step = /\b(?:in|by|skip|gandaan|langkau)\s+(\d+)s?\b/.exec(s) ?? /\b(\d+)s\b/.exec(s) ?? /每次(\d+)|(\d+)个(\d+)个/.exec(s),
      by = Math.max(1, Math.min(100, Number(step?.[1] ?? step?.[2] ?? 1))),
      back = /\b(back|backwards|down|mundur|belakang)\b|倒数|倒着/.test(s),
      rest = step ? n.filter((_, i) => i !== n.indexOf(by)) : n;
    let from = rest.length > 1 ? rest[0]! : back ? (rest[0] ?? 10) : by,
      to = rest.length > 1 ? rest[1]! : back ? 0 : (rest[0] ?? by * 10);
    if (back && from < to) [from, to] = [to, from];
    const len = Math.floor(Math.abs(to - from) / by) + 1,
      dir = to < from ? -by : by;
    if (len <= 40)
      return say(
        'sum',
        list(len, i => from + dir * i) +
          (back && to === 0
            ? fill(l, ['. Lift off!', '. Berlepas!', '。发射！'])
            : fill(l, ['. Now you try!', '. Sekarang giliran kamu!', '。现在轮到你了！'])),
      );
    return say(
      'sum',
      fill(
        l,
        [
          'That is a long way! Let us start: {s}. You go on from there.',
          'Jauhnya! Mari mula: {s}. Kamu sambung dari situ.',
          '好长哦！我们先开始：{s}。接下来你来数。',
        ],
        { s: list(15, i => from + dir * i) },
      ),
    );
  }
  /* what kind of number is it */
  if (
    n.length === 1 &&
    a >= 10 &&
    a < 1000 &&
    s.split(' ').length <= 6 &&
    /\b(what|tell|about|number|nombor|apa|tens|ones|puluh|sa)\b|是什么|数字/.test(s)
  ) {
    const h = Math.floor(a / 100),
      t = Math.floor((a % 100) / 10),
      o = a % 10;
    return say(
      'sum',
      fill(
        l,
        h
          ? [
              '{a} is made of {h} hundreds, {t} tens and {o} ones.',
              '{a} terdiri daripada {h} ratus, {t} puluh dan {o} sa.',
              '{a}是由{h}个百、{t}个十和{o}个一组成的。',
            ]
          : ['{a} is made of {t} tens and {o} ones.', '{a} terdiri daripada {t} puluh dan {o} sa.', '{a}是由{t}个十和{o}个一组成的。'],
        { a, h, t, o },
      ),
    );
  }
  return null;
}

/** the number in an answer, however it is written */
export function numberIn(text: string): number | null {
  const m = /-?\d+/.exec(digits(text));
  return m ? Number(m[0]) : null;
}
