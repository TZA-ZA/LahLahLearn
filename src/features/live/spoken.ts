/* How a text is said: numbers, signs and names of letters written out, for the voice that is made on the device.
   The recordings use the same rules (tools/voice/record.py). */
export type Tongue = 'en' | 'ms';

const EN = [
    'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
      ' ',
    ),
    'zero ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' '),
  ] as const,
  MS = 'kosong satu dua tiga empat lima enam tujuh lapan sembilan sepuluh sebelas'.split(' ');

/** A whole number in words, up to 999 999. */
export function inWords(n: number, l: Tongue): string {
  const part = (head: string, rest: number, glue = ' '): string => head + (rest ? glue + inWords(rest, l) : '');
  if (l === 'ms') {
    if (n < 12) return MS[n]!;
    if (n < 20) return MS[n - 10]! + ' belas';
    if (n < 100) return part(MS[Math.floor(n / 10)]! + ' puluh', n % 10);
    if (n < 200) return part('seratus', n - 100);
    if (n < 1000) return part(MS[Math.floor(n / 100)]! + ' ratus', n % 100);
    if (n < 2000) return part('seribu', n - 1000);
    return part(inWords(Math.floor(n / 1000), l) + ' ribu', n % 1000);
  }
  if (n < 20) return EN[0][n]!;
  if (n < 100) return EN[1][Math.floor(n / 10)]! + (n % 10 ? '-' + EN[0][n % 10]! : '');
  if (n < 1000) return part(EN[0][Math.floor(n / 100)]! + ' hundred', n % 100, ' and ');
  return part(inWords(Math.floor(n / 1000), l) + ' thousand', n % 1000);
}

const SIGNS: Record<Tongue, [RegExp, string][]> = {
  en: [
    [/\s*\+\s*/g, ' plus '],
    [/(\d)\s*[−–-]\s*(?=\d)/g, '$1 take away '],
    [/\s*×\s*/g, ' times '],
    [/\s*÷\s*/g, ' divided by '],
    [/\s*=\s*\?/g, ' makes what?'],
    [/\s*=\s*/g, ' makes '],
    [/\s*%/g, ' percent'],
    [/km\/h/g, 'kilometres an hour'],
    [/\bRM ?(\d+)\.00\b/g, '$1 ringgit'],
    [/\bRM ?(\d+)\.(\d\d)\b/g, '$1 ringgit $2 sen'],
    [/\bRM ?(\d+)/g, '$1 ringgit'],
  ],
  ms: [
    [/\s*\+\s*/g, ' tambah '],
    [/(\d)\s*[−–-]\s*(?=\d)/g, '$1 tolak '],
    [/\s*×\s*/g, ' darab '],
    [/\s*÷\s*/g, ' bahagi '],
    [/\s*=\s*\?/g, ' sama dengan berapa?'],
    [/\s*=\s*/g, ' sama dengan '],
    [/\s*%/g, ' peratus'],
    [/km\/j/g, 'kilometer sejam'],
    [/\bRM ?(\d+)\.00\b/g, '$1 ringgit'],
    [/\bRM ?(\d+)\.(\d\d)\b/g, '$1 ringgit $2 sen'],
    [/\bRM ?(\d+)/g, '$1 ringgit'],
  ],
};
/** names and Malay words, the way an English reader says them right */
const SAY: Record<string, string> = {
  aisyah: 'Eye-sha',
  danial: 'Dan-yal',
  kavi: 'Kah-vee',
  arun: 'Aroon',
  mei: 'May',
  cicak: 'chee-chuck',
  kuih: 'kwei',
  ketupat: 'keh-too-paht',
  lahlahlearn: 'Lah Lah Learn',
};
const NAMES = new RegExp(`(?<![A-Za-z'])(${Object.keys(SAY).join('|')})(?![A-Za-z])`, 'gi');

export function spokenAs(text: string, l: Tongue): string {
  let t = text
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/…/g, '...')
    .replace(/,\s*\?$/, ', ...');
  // "C-A-T." is spelled: one letter, and then the next
  t = t.replace(/\b(?:[A-Z]-){1,20}[A-Z]\b/g, m => m.split('-').join(', '));
  // a clock: 8:56 is "eight fifty-six", 8:05 "eight oh five"
  t = t.replace(/\b(\d{1,2}):(\d\d)\b/g, (_, h: string, m: string) =>
    l === 'ms' ? `${h} ${+m ? +m + ' minit' : ''}` : +m ? `${h} ${+m < 10 ? 'oh ' : ''}${+m}` : `${h} o'clock`,
  );
  for (const [from, to] of SIGNS[l]) t = t.replace(from, to);
  t = t.replace(/\b(?:999|15999|112)\b/g, m => [...m].map(c => inWords(+c, l)).join(' '));
  if (l === 'en')
    // years are said in two halves
    t = t.replace(
      /\b(1[89]|20)(\d\d)\b/g,
      (_, a: string, b: string) => `${inWords(+a, l)} ${+b ? (+b < 10 ? 'oh ' : '') + inWords(+b, l) : 'hundred'}`,
    );
  t = t.replace(/(\d) (?=\d{3}\b)/g, '$1').replace(/(\d),(?=\d{3}\b)/g, '$1');
  t = t.replace(/(\d+)\.(\d+)/g, (_, a: string, b: string) => `${a} ${l === 'ms' ? 'perpuluhan' : 'point'} ${[...b].join(' ')}`);
  t = t.replace(/\d+/g, m => (+m < 1e6 ? inWords(+m, l) : [...m].map(c => inWords(+c, l)).join(' ')));
  if (l === 'en') t = t.replace(NAMES, m => SAY[m.toLowerCase()]!);
  t = t.replace(/\s+/g, ' ').trim();
  return /[.!?;:,'")]$/.test(t) ? t : t + '.';
}
